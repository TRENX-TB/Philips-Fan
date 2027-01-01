#!/usr/bin/env python3
"""Philips fan bridge: keeps a live, encrypted CoAP link to each fan and talks to the Node server in JSON lines.

It uses aioairctrl, the library the Home Assistant integration uses, and works around how the AMF870 really behaves
(firmware 0.9.1, Wi-Fi AWS_Philips_AIR_Combo@86):
- it never answers a request for its status. It only sends one when a value changes, and in standby that can be two hours
  apart. So silence doesn't mean it's gone: every 45 quiet seconds the helper asks for its plain identity instead, which it
  always answers, and the link stays up;
- to get a first status from a quiet fan, the helper flips the display light's switch and puts it straight back (a nudge);
- its Wi-Fi naps and misses some messages, and nothing repeats them: every request here is short and is sent again;
- every command is confirmed against the status the fan reports straight afterwards.

stdin  (one JSON object per line):
  {"op": "watch", "id": "unit1", "host": "192.168.1.50", "lamp": 0}   start the link to a fan; host may be host:port; lamp is
                                                              the light switch (D0312D) as last seen, if known
  {"op": "set", "id": "unit1", "data": {"D03102": 1}, "req": 7}
  {"op": "probe", "host": "192.168.1.50", "req": 8}            one-off: is there a fan, and which one?
  {"op": "scan", "subnet": "192.168.1", "req": 9}               look for Philips fans on x.x.x.1–254
stdout:
  {"ev": "status", "id": "unit1", "status": {...}, "via": "observe|set"}
  {"ev": "link", "id": "unit1", "state": "online|connecting|offline", "message": "..."}
  {"ev": "reply", "req": 7, "ok": true, "data": {...}} / {"ev": "reply", "req": 7, "ok": false, "error": "..."}
  {"ev": "log", "level": "info|warn|debug", "msg": "..."}
"""
import asyncio
import json
import logging
import os
import sys

from aioairctrl import CoAPClient
from aioairctrl.coap.encryption import DigestMismatchException

QUIET_S = float(os.environ.get('PHILIPS_QUIET_S', 45))     # no push for this long: check that the fan is still there
FIRST_S = 4                                                # after connecting, how long to wait for a status before a nudge
TRIES_S = (3, 4, 5, 8)                                     # one request: how long to wait each time before sending it again
SET_S = (2, 3, 5, 10, 15)                                  # a command: the first repeat soon, the last wait long, for a slow fan
MAX_BACKOFF_S = 10
LAMP = 'D0312D'                                            # the display light's switch: 0, 10 or 100

GARBLED = (DigestMismatchException, ValueError)              # a message that arrived damaged: its checksum, its hex or its JSON is wrong

logging.basicConfig(level=logging.CRITICAL)                  # aiocoap is chatty; our own log goes to the Node server


def out(obj):
    sys.stdout.write(json.dumps(obj, separators=(',', ':')) + '\n')
    sys.stdout.flush()


def log(level, msg):
    out({'ev': 'log', 'level': level, 'msg': msg})


def split_host(host):
    host = str(host).strip()
    if host.count(':') == 1:
        h, p = host.split(':')
        return h, int(p)
    return host, 5683


def plain(e):
    """A short, plain-English reason for an error."""
    if isinstance(e, asyncio.TimeoutError):
        return "The fan didn't answer"
    s = str(e) or e.__class__.__name__
    if 'shutdown' in s.lower() or 'LibraryShutdown' in e.__class__.__name__:
        return 'The connection to the fan restarted, try again in a moment'
    if 'Network is unreachable' in s or 'No route' in s:
        return "Can't reach that address from the server"
    if 'Name or service not known' in s or 'getaddrinfo' in s:
        return "That address can't be found"
    if e.__class__.__name__ in ('NetworkError', 'ConnectionRefusedError', 'OSError') or 'NetworkError' in s:
        return "The fan isn't answering (is it plugged in and on the Wi-Fi?)"
    if 'DigestMismatch' in e.__class__.__name__:
        return 'The fan sent a garbled reply'
    return s[:160]


async def again(waits, request):
    """Send a request, and send it again if no answer comes: a lost message never arrives late."""
    for wait in waits:
        try:
            return await asyncio.wait_for(request(), wait)
        except asyncio.TimeoutError:
            pass
    raise asyncio.TimeoutError


async def connect(host):
    h, p = split_host(host)
    return await again(TRIES_S, lambda: CoAPClient.create(host=h, port=p))


async def disconnect(client):
    try:
        await asyncio.wait_for(client.shutdown(), 3)
    except Exception:
        pass


class Fan:
    def __init__(self, fid, host, lamp=None):
        self.id, self.host = fid, host
        self.client = None
        self.task = None
        self.lock = asyncio.Lock()
        self.stopped = False
        self.state = None
        self.status = None        # the last one the fan sent
        self.lamp = lamp          # the light's switch as it was left; None: not known yet
        self.nudging = False
        self.ears = set()         # queues of whoever is waiting for a status

    def link(self, state, message=''):
        if self.state != (state, message):
            self.state = (state, message)
            out({'ev': 'link', 'id': self.id, 'state': state, 'message': message})

    async def close(self):
        c, self.client = self.client, None
        if c:
            await disconnect(c)

    def report(self, via):
        out({'ev': 'status', 'id': self.id, 'status': self.status, 'via': via})

    def heard(self, status):
        self.status = status
        if not self.nudging:      # a nudge reports once, when the light is back as it was
            self.lamp = status.get(LAMP, self.lamp)
            self.report('observe')
        for q in self.ears:
            q.put_nowait(status)

    async def after(self, data, waits, ok=lambda s: True, wait=2.0):
        """Send values and listen for the status that follows: (accepted, the last status heard or None). Stops
        listening at the first status that passes `ok`."""
        q = asyncio.Queue()
        self.ears.add(q)
        try:
            if data and not await again(waits, lambda: self.sender().set_control_values(data=data, retry_count=1)):
                return False, None
            last, end = None, asyncio.get_running_loop().time() + wait
            while True:
                try:
                    last = await asyncio.wait_for(q.get(), max(0, end - asyncio.get_running_loop().time()))
                except asyncio.TimeoutError:
                    return True, last
                if ok(last):
                    return True, last
        finally:
            self.ears.discard(q)

    def sender(self):
        if not self.client:
            raise RuntimeError("The fan isn't connected right now")
        return self.client

    async def nudge(self):
        """Make a quiet fan report: flip the light's switch and put it straight back. Returns the status, or None."""
        async with self.lock:
            self.nudging = True
            try:
                heard = None
                if self.lamp is None:     # never seen: switching it on makes the fan report only if it was off
                    _, heard = await self.after({LAMP: 100}, TRIES_S)
                    self.lamp = 0 if heard else 100
                if not heard:
                    _, heard = await self.after({LAMP: 0 if self.lamp else 100}, TRIES_S)
                ok, back = await self.after({LAMP: self.lamp}, TRIES_S, lambda s: s.get(LAMP) == self.lamp)
                if not ok and self.lamp:  # it won't take its own in-between value back: never leave the light off
                    self.lamp = 100
                    _, back = await self.after({LAMP: self.lamp}, TRIES_S, lambda s: s.get(LAMP) == self.lamp)
                if back or heard:
                    self.status = {**(back or heard), LAMP: self.lamp}
                    self.report('set')
                return self.status if back or heard else None
            finally:
                self.nudging = False

    async def run(self):
        backoff = 2
        while not self.stopped:
            follow = None
            try:
                self.link('connecting', 'Connecting…')
                self.client = await connect(self.host)
                follow = asyncio.create_task(self.follow())
                _, first = await self.after({}, (), wait=FIRST_S)
                if not (first or await self.nudge() or await self.nudge()):
                    raise asyncio.TimeoutError
                self.link('online')
                backoff = 2
                await follow
            except asyncio.CancelledError:
                break
            except Exception as e:  # noqa: BLE001 — any failure means: drop the link and try again later
                if self.stopped:
                    break
                self.link('offline', f'{plain(e)} · retrying in {int(backoff)} s')
            finally:
                if follow:
                    follow.cancel()
                    await asyncio.gather(follow, return_exceptions=True)
                await self.close()
            await asyncio.sleep(backoff)
            backoff = min(MAX_BACKOFF_S, backoff * 2)

    async def follow(self):
        """Follow the fan's pushed updates. When they go quiet, check it's still there and subscribe again; no answer at
        all means the link is gone (the caller reconnects)."""
        while True:
            gen = self.client.observe_status()
            damaged = False
            try:
                while True:
                    self.heard(await asyncio.wait_for(gen.__anext__(), QUIET_S))
            except (asyncio.TimeoutError, StopAsyncIteration):
                pass
            except GARBLED:       # what it said is lost, and it won't repeat it by itself
                damaged = True
            finally:
                try:
                    await asyncio.wait_for(gen.aclose(), 2)
                except Exception:
                    pass
            await again(TRIES_S, lambda: info(self.host, 30))
            if damaged:
                asyncio.get_running_loop().call_later(1, lambda: spawn(self.nudge()))

    async def set(self, data):
        def done(s):
            return all(str(s.get(k)) == str(v) for k, v in data.items())
        self.sender()
        async with self.lock:
            same = self.status and done(self.status)      # nothing to change: the fan won't report anything
            ok, status = await self.after(data, SET_S, done, 0 if same else 3)
            if not ok:
                raise RuntimeError("The fan didn't accept that")
            self.lamp = data.get(LAMP, self.lamp)
        if not status:
            try:
                status = self.status if same else await self.nudge()
            except Exception:  # noqa: BLE001 — the fan took the command; only the check afterwards failed
                pass
        return {'confirmed': bool(status and done(status)), 'status': status}

    async def stop(self):
        self.stopped = True
        if self.task:
            self.task.cancel()
            try:
                await self.task
            except BaseException:
                pass
        await self.close()


fans = {}
tasks = set()


def spawn(coro):
    """Run something on the side: kept until it's done, and a failure is only worth a debug line."""
    def done(t):
        tasks.discard(t)
        if not t.cancelled() and t.exception():
            log('debug', plain(t.exception()))
    t = asyncio.create_task(coro)
    tasks.add(t)
    t.add_done_callback(done)


# the fan's plain, unencrypted identity: a CoAP GET /sys/dev/info. It answers at once, even while its status is slow
def info_request():
    # a new number each time: a repeated one counts as the same question, which isn't answered twice
    return bytes([0x40, 0x01]) + os.urandom(2) + bytes([0xB3]) + b'sys' + bytes([0x03]) + b'dev' + bytes([0x04]) + b'info'


async def info(host, wait=2.5, every=None):
    """Ask a fan who it is; with `every`, ask again after that many seconds: one that naps misses some questions."""
    loop = asyncio.get_running_loop()
    got = loop.create_future()

    class Reply(asyncio.DatagramProtocol):
        def datagram_received(self, data, addr):
            if b'\xff' in data and not got.done():     # not a bare "received, wait for it"
                got.set_result(data)

        def error_received(self, exc):
            if not got.done():
                got.set_exception(exc)

    h, p = split_host(host)
    tr, _ = await loop.create_datagram_endpoint(Reply, remote_addr=(h, p))
    try:
        end = loop.time() + wait
        while not got.done():
            left = end - loop.time()
            if left <= 0:
                raise asyncio.TimeoutError
            tr.sendto(info_request())
            await asyncio.wait([got], timeout=min(left, every or left))
        data = got.result()
    finally:
        tr.close()
    return json.loads(data[data.index(b'\xff') + 1:])


async def probe(host):
    """Is there a fan, and which one? Its plain identity is enough, and asking doesn't disturb the live link."""
    d = await again(TRIES_S, lambda: info(host, 30))
    return {'D01S03': d.get('name'), 'D01S05': d.get('modelid')}


async def scan(subnet):
    subnet = '.'.join(str(subnet).strip().split('.')[:3])
    sem = asyncio.Semaphore(64)
    found = []

    async def one(i):
        host = f'{subnet}.{i}'
        async with sem:
            try:
                d = await info(host, every=0.8)
                if d.get('modelid'):
                    found.append({'host': host, 'name': d.get('name'), 'model': d['modelid'], 'id': d.get('device_id')})
            except BaseException:
                pass

    await asyncio.gather(*(one(i) for i in range(1, 255)))
    return sorted(found, key=lambda f: [int(x) for x in f['host'].split('.')])


async def handle(msg):
    op, req = msg.get('op'), msg.get('req')
    try:
        if op == 'watch':
            f = Fan(str(msg['id']), str(msg['host']), msg.get('lamp'))
            fans[f.id] = f
            f.task = asyncio.create_task(f.run())
        elif op == 'set':
            f = fans.get(str(msg['id']))
            if not f:
                raise RuntimeError('No fan at that address')
            data = await f.set(msg.get('data') or {})
            out({'ev': 'reply', 'req': req, 'ok': True, 'data': {'confirmed': data['confirmed'], 'status': data['status']}})
        elif op == 'probe':
            st = await probe(msg['host'])
            out({'ev': 'reply', 'req': req, 'ok': True, 'data': st})
        elif op == 'scan':
            out({'ev': 'reply', 'req': req, 'ok': True, 'data': await scan(msg.get('subnet') or '192.168.1')})
    except Exception as e:  # noqa: BLE001
        if req is not None:
            out({'ev': 'reply', 'req': req, 'ok': False, 'error': plain(e)})
        else:
            log('warn', f'{op}: {plain(e)}')


async def main():
    loop = asyncio.get_running_loop()
    reader = asyncio.StreamReader()
    await loop.connect_read_pipe(lambda: asyncio.StreamReaderProtocol(reader), sys.stdin)
    out({'ev': 'ready'})
    while True:
        line = await reader.readline()
        if not line:
            break   # the Node server went away
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        spawn(handle(msg))
    for f in fans.values():
        await f.stop()


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
