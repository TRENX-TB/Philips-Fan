#!/usr/bin/env python3
"""A stand-in Philips AMF870 for testing: a real encrypted-CoAP server that answers like the real one.

It starts from a real fan's status (status.json, without its IDs) and behaves the way the real one did:
- the key exchange (/sys/dev/sync), the encrypted status with pushed updates (observe) and encrypted control;
- it pushes a fresh status every 1–8 s even when nothing changes (Runtime, free memory and Wi-Fi signal move);
- the speed it runs at (D0310D) follows the manual speed in Fan and Circulation, a step every 0.4 s; in Heating it
  keeps its own airflow (as the real fan did when sent Manual 3); Sleep runs at 1, Turbo at 10 in Circulation;
- the room warms while it heats towards the target, and cools slowly otherwise; PM2.5, gas and allergens drift;
- the timer counts down and turns it off; filter hours tick down while it runs.

--push-only is how the real AMF870 behaves (firmware 0.9.1, Wi-Fi AWS_Philips_AIR_Combo@86): it never answers a request for
its status, it only sends one when a value changes, and in standby that can be two hours apart. --still keeps the room's
readings from moving; `kill -USR1` moves the temperature by 0.1°, which is what ends such a silence.

Flakiness, to test the app's recovery (the real devices are known to drop out):
  --drop 0.2        ignore 20 % of requests
  --stall 40:20     every 40 s, stop answering for 20 s

  python3 fake_fan.py --port 5684 [--host 127.0.0.1] [--drop 0.1] [--stall 60:20] [--speedup 60]
"""
import argparse
import asyncio
import json
import os
import random
import signal
import time

import aiocoap
import aiocoap.resource as resource
from aioairctrl.coap.encryption import EncryptionContext

HERE = os.path.dirname(os.path.abspath(__file__))
CONTROL_KEYS = {'D03102', 'D0310A', 'D0310C', 'D0310E', 'D0320F', 'D03110', 'D0312D', 'D0312F', 'D03103', 'D03130', 'D0312A', 'D03134', 'D03180'}
VALID = {
    'D03102': {0, 1}, 'D0310A': {1, 2, 3}, 'D0310C': set(range(0, 11)) | {17, 18}, 'D0320F': {0, 45, 90, 180, 270, 350} | set(range(30, 351, 5)),
    'D03110': set(range(0, 14)), 'D0312D': {0, 10, 100}, 'D0312F': set(range(0, 101, 10)), 'D03103': {0, 1}, 'D03130': {0, 100}, 'D0312A': {0, 1, 2}, 'D03134': {0, 1}, 'D03180': {0, 1},
}
TIMER_MIN = {1: 30, 2: 60, 3: 120, 4: 180, 5: 240, 6: 300, 7: 360, 8: 420, 9: 480, 10: 540, 11: 600, 12: 660, 13: 720}


class Fan:
    def __init__(self, a):
        self.a = a
        with open(os.path.join(HERE, 'status.json')) as f:
            self.raw = json.load(f)
        self.raw['StatusType'] = 'status'
        self.room = self.raw['D03224'] / 10
        self.timer_ends = None
        self.enc = EncryptionContext()
        self.enc.set_client_key('%08X' % random.randrange(1 << 32))
        self.status_res = None
        self.t0 = time.monotonic()
        self.stall_until = 0
        self.lag = a.lag
        self.requests = 0
        self.pushed = asyncio.Event()   # push-only: set while a status is going out

    def sig(self):
        return json.dumps({k: v for k, v in self.raw.items() if k not in ('Runtime', 'free_memory', 'rssi', 'StatusType', 'D0520D', 'D0540E')})

    # ---- flakiness ----
    def flaky(self):
        self.requests += 1
        now = time.monotonic()
        if self.a.stall:
            every, length = self.a.stall
            ph = (now - self.t0) % every
            if ph > every - length:
                return True
        return random.random() < self.a.drop

    # ---- the simulation ----
    def step(self, dt):
        r, sp = self.raw, self.a.speedup
        dth = dt * sp / 3600
        on = r['D03102'] == 1
        fn, mode = r['D0310A'], r['D0310C']
        want = r['D0310D']
        if on:
            if mode == 18:
                want = 10
            elif mode == 17:
                want = 1
            elif 1 <= mode <= 10 and fn != 3:
                want = mode
            elif mode == 0 and fn != 3:
                want = max(1, min(10, 2 + r['D03221'] // 6))
        if want != r['D0310D'] and random.random() < min(1, dt / 0.4):
            r['D0310D'] += 1 if want > r['D0310D'] else -1
        if self.a.still:
            return
        # the room
        target = r['D0310E']
        heating = on and fn == 3 and self.room < target - 0.2
        ambient = 17.5
        self.room += ((1.4 if heating else 0) + (ambient - self.room) * 0.15) * dth
        r['D03224'] = int(round(self.room * 10 + random.uniform(-0.6, 0.6)))
        r['D03125'] = max(30, min(75, r['D03125'] + random.choice([0, 0, 0, -1, 1]) * (1 if random.random() < dt / 20 else 0)))
        if random.random() < dt / 15:
            r['D03221'] = max(0, min(80, r['D03221'] + random.choice([-1, 1]) * (2 if not on else 1) + (-1 if on and r['D03221'] > 3 else 0)))
            r['D03120'] = max(1, min(12, 1 + r['D03221'] // 10))
            r['D03122'] = max(1, min(4, r['D03122'] + random.choice([0, 0, 0, -1, 1])))
        if on:
            for k in ('D0520D', 'D0540E'):
                r[k] = max(0, r[k] - dth)
        # the timer
        if self.timer_ends and time.monotonic() >= self.timer_ends:
            r['D03102'] = 0
            r['D03110'] = 0
            self.timer_ends = None
        r['Runtime'] += int(dt * 1000)
        r['free_memory'] = 89000 + random.randrange(2500)
        r['rssi'] = -38 + random.choice([0, 0, 1, -1])

    def apply(self, desired):
        r = self.raw
        for k, v in desired.items():
            if k in ('CommandType', 'DeviceId', 'EnduserId'):
                continue
            if k in ('D0520D', 'D0540E'):   # a filter reset: the real fan's answer isn't known yet, so it's a switch
                full = r['D05207'] if k == 'D0520D' else r['D05408']
                if self.a.filter_reset == 'reject' or int(v) != full:
                    return False
                if self.a.filter_reset == 'accept':
                    r[k] = full
                continue
            if self.a.no_level and (k == 'D0312F' or (k == 'D0312D' and int(v) == 10)):
                return False
            if k not in CONTROL_KEYS and k != 'D0310E':
                return False
            v = int(v)
            if k == 'D0310E':
                if not 1 <= v <= 37:
                    return False
            elif v not in VALID[k]:
                return False
            r[k] = v
            if k == 'D03110':
                self.timer_ends = time.monotonic() + TIMER_MIN[v] * 60 / self.a.speedup if v else None
            if k == 'D0310C' and v == 18:
                r['D0310A'] = 2           # Turbo runs in Circulation, every outlet open (user manual)
            if k == 'D0310C' and v == 17:
                r['D0312D'] = 0           # Sleep turns the screen light off
        for k in ('D0520D', 'D0540E'):
            r[k] = int(r[k])
        return True

    def payload(self):
        body = json.dumps({'state': {'reported': {**self.raw, 'D0520D': int(self.raw['D0520D']), 'D0540E': int(self.raw['D0540E'])}}})
        s = self.enc.encrypt(body)
        return (s[:200] + '\0\0' + s[202:] if random.random() < self.a.garble else s).encode()


class Sync(resource.Resource):
    def __init__(self, fan):
        super().__init__()
        self.fan = fan

    async def render_post(self, request):
        if self.fan.flaky():
            await asyncio.sleep(30)
        return aiocoap.Message(payload=('%08X' % random.randrange(1 << 32)).encode())


class Info(resource.Resource):
    """The fan's plain identity, unencrypted: it answers at once, even when its status is slow."""
    def __init__(self, fan):
        super().__init__()
        self.fan = fan

    async def render_get(self, request):
        if self.fan.flaky():
            await asyncio.sleep(30)
        info = {'product_id': '0' * 32, 'device_id': '0' * 32, 'name': 'Bedroom',
                'type': 'Pegasus', 'modelid': 'AMF870/35', 'swversion': '0.0.0', 'option': '119'}
        return aiocoap.Message(payload=json.dumps(info, separators=(',', ':')).encode(), content_format=50)


class Status(resource.ObservableResource):
    def __init__(self, fan):
        super().__init__()
        self.fan = fan

    async def render_get(self, request):
        if self.fan.flaky():
            await asyncio.sleep(30)
        await asyncio.sleep(self.fan.lag)
        if self.fan.a.push_only:
            await self.fan.pushed.wait()
        m = aiocoap.Message(payload=self.fan.payload())
        m.opt.max_age = 60
        return m

    def push(self):
        if self.fan.a.push_only:
            sig = self.fan.sig()
            if sig == self.fan.last_sig:
                return
            self.fan.last_sig = sig
            print('push', {k: self.fan.raw[k] for k in ('D03102', 'D0312D', 'D0312F', 'D03224')}, flush=True)
            self.fan.pushed.set()
            asyncio.get_running_loop().call_later(0.05, self.fan.pushed.clear)
        self.updated_state()


class Control(resource.Resource):
    def __init__(self, fan):
        super().__init__()
        self.fan = fan

    async def render_post(self, request):
        if self.fan.flaky():
            await asyncio.sleep(30)
        await asyncio.sleep(self.fan.lag)
        try:
            desired = json.loads(self.fan.enc.decrypt(request.payload.decode()))['state']['desired']
            ok = self.fan.apply(desired)
        except Exception as e:  # noqa: BLE001
            print('bad control message:', e)
            ok = False
        if ok:
            print('control:', {k: v for k, v in desired.items() if k not in ('CommandType', 'DeviceId', 'EnduserId')}, flush=True)
            asyncio.get_running_loop().call_later(0.05, self.fan.status_res.push)
        return aiocoap.Message(payload=json.dumps({'status': 'success' if ok else 'failed'}).encode())


async def main():
    p = argparse.ArgumentParser()
    p.add_argument('--host', default='127.0.0.1')
    p.add_argument('--port', type=int, default=5684)
    p.add_argument('--drop', type=float, default=0.0)
    p.add_argument('--garble', type=float, default=0.0, help='damage this share of its statuses')
    p.add_argument('--stall', default='')
    p.add_argument('--lag', type=float, default=0.0, help='seconds the fan takes to answer a status or control request (a slow fan)')
    p.add_argument('--push-only', action='store_true', help='like the real fan: a status only when a value changes')
    p.add_argument('--still', action='store_true', help="the room's readings don't move")
    p.add_argument('--standby', action='store_true', help='start switched off')
    p.add_argument('--light', default='', help='start with this light, as switch:level, for example 100:60')
    p.add_argument('--no-level', action='store_true', help='refuse a brightness: the light only goes on and off')
    p.add_argument('--speedup', type=float, default=1.0, help='simulated seconds per real second (room, filters, timer)')
    p.add_argument('--filter-reset', default='accept', choices=['accept', 'ignore', 'reject'],
                   help='what the fan does with a filter reset (D0520D / D0540E at their full hours): take it, say yes but change nothing, or refuse it')
    a = p.parse_args()
    a.stall = tuple(float(x) for x in a.stall.split(':')) if a.stall else None
    fan = Fan(a)
    if a.standby:
        fan.raw['D03102'] = 0
    if a.light:
        fan.raw['D0312D'], fan.raw['D0312F'] = (int(x) for x in a.light.split(':'))
    fan.last_sig = fan.sig()
    asyncio.get_running_loop().add_signal_handler(signal.SIGUSR1, lambda: fan.raw.update(D03224=fan.raw['D03224'] + 1))
    root = resource.Site()
    root.add_resource(['sys', 'dev', 'sync'], Sync(fan))
    root.add_resource(['sys', 'dev', 'info'], Info(fan))
    fan.status_res = Status(fan)
    root.add_resource(['sys', 'dev', 'status'], fan.status_res)
    root.add_resource(['sys', 'dev', 'control'], Control(fan))
    await aiocoap.Context.create_server_context(root, bind=(a.host, a.port), transports=['simplesocketserver'])
    print(f'fake AMF870 listening on {a.host}:{a.port} (drop {a.drop}, stall {a.stall}, speed-up ×{a.speedup})', flush=True)
    last = time.monotonic()
    next_push = last + random.uniform(1, 8)
    while True:
        await asyncio.sleep(0.2)
        now = time.monotonic()
        fan.step(now - last)
        last = now
        if a.push_only:
            fan.status_res.push()
        elif now >= next_push:
            fan.status_res.push()
            next_push = now + random.uniform(1, 8)


if __name__ == '__main__':
    asyncio.run(main())
