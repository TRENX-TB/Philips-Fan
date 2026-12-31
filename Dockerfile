# One container: the Node server with the web page on one port, and a small Python helper that talks to the fans over the
# local network (encrypted CoAP, UDP 5683). The base image is named here once; Dependabot keeps it current.
FROM node:26-alpine3.25 AS base
WORKDIR /app

# ---- the server's packages (better-sqlite3 comes ready-built for Alpine) and the helper's
FROM base AS deps
RUN apk add --no-cache python3 py3-pip
COPY .npmrc package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund \
 && cd node_modules/better-sqlite3 && rm -rf deps src && find prebuilds -type f ! -name 'linuxmusl-*' -delete
COPY helper/requirements.txt ./
RUN pip3 install --no-cache-dir --break-system-packages --target /opt/pylib -r requirements.txt

# ---- the web page, built into one file
FROM base AS web
RUN apk add --no-cache python3
WORKDIR /app/web-src
COPY web-src/package.json web-src/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY public /app/public
COPY web-src ./
RUN npm run build

# ---- what runs: no compilers, no build tools
FROM base AS app
LABEL org.opencontainers.image.title="Philips Fan" \
      org.opencontainers.image.description="Self-hosted remote, air-quality monitor and energy tracker for Philips Air Performer fans" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.source="https://github.com/TRENX-TB/philips-fan" \
      net.unraid.docker.webui="http://[IP]:[PORT:27339]/" \
      net.unraid.docker.icon="https://raw.githubusercontent.com/TRENX-TB/philips-fan/main/public/icon-512.png"

# tini passes signals on, tzdata makes TZ work, python3 runs the helper, su-exec is for starting as root (docker/entrypoint.sh).
# npm isn't needed to run, and leaving it out takes its own packages' security notices with it. apk upgrade: Alpine's security
# fixes that are newer than the base image
RUN apk upgrade --no-cache \
 && apk add --no-cache tini su-exec tzdata python3 \
 && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn*

ENV NODE_ENV=production \
    CONFIG_DIR=/config \
    TZ=Etc/UTC \
    PYTHONPATH=/opt/pylib

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /opt/pylib /opt/pylib
COPY package.json LICENSE THIRD_PARTY.md ./
COPY helper/philips_bridge.py ./helper/
COPY server ./server
COPY --from=web /app/public ./public
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod 755 /entrypoint.sh && mkdir -p /config && chown 99:100 /config \
 && node -e "new (require('better-sqlite3'))(':memory:')" \
 && python3 -c "import aioairctrl"

# not root: 99:100 is "nobody:users", the owner of app data on Unraid
USER 99:100
VOLUME ["/config"]
EXPOSE 27339

# the port it was given, the one Unraid passes on br0, or the one from before 2.2
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD for p in ${PORT:-27339} $TCP_PORT_27339 3001; do wget -qO /dev/null "http://127.0.0.1:$p/api/health" && exit 0; done; exit 1

ENTRYPOINT ["/sbin/tini", "--", "/entrypoint.sh"]
CMD ["node", "server/index.js"]
