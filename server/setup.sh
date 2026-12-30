#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"

fail() {
  echo "$1" >&2
  exit 1
}

docker compose version >/dev/null 2>&1 || fail 'Install Docker first: https://docs.docker.com/engine/install/'
docker info >/dev/null 2>&1 || fail 'Docker is not running, or you may not use it. Try: sudo ./setup.sh'

printf 'Tunnel token, or the whole install command from Cloudflare (Enter keeps the current one): '
read -r answer
tunnel_token=$(printf '%s' "$answer" | grep -Eo 'eyJ[A-Za-z0-9+/=_-]+' | head -n 1)
[ -n "$answer" ] || tunnel_token=$(sed -n 's/^TUNNEL_TOKEN=//p' .env 2>/dev/null || true)
[ -n "$tunnel_token" ] || fail 'No tunnel token found. It starts with eyJ.'

# Running the setup again must not disconnect the phones.
sync_token=$(sed -n 's/^SYNC_TOKEN=//p' .env 2>/dev/null || true)
[ -n "$sync_token" ] || sync_token=$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')

printf 'SYNC_TOKEN=%s\nTUNNEL_TOKEN=%s\n' "$sync_token" "$tunnel_token" >.env
docker compose up -d --build

# Cloudflare only lets you add the address once the tunnel is connected.
echo 'The tunnel is starting. In Cloudflare, wait until it is connected, then add your address with the service http://sync:8080'
printf 'Address you added in Cloudflare (for example gym.example.com): '
read -r answer
host=$(printf '%s' "$answer" | sed -E 's#^ *https?://##; s#[/ ].*$##')
printf '%s' "$host" | grep -Eq '^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$' || fail 'This is not a valid address.'

echo "Checking https://$host (up to a minute)..."
docker compose exec -T sync node -e '
  const check = async () => {
    const headers = { Authorization: `Bearer ${process.env.SYNC_TOKEN}` };
    const response = await fetch(`https://${process.argv[1]}/data`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok || !response.headers.has("x-revision")) {
      throw new Error(`status ${response.status}`);
    }
  };
  const deadline = Date.now() + 60000;
  const retry = () => check().catch((error) => {
    if (Date.now() > deadline) {
      console.error(`Not reachable: ${error.cause?.code ?? error.message}`);
      process.exit(1);
    }
    return new Promise((resolve) => setTimeout(resolve, 2000)).then(retry);
  });
  retry();
' "$host" || fail 'Check that the address in Cloudflare points to http://sync:8080, then run ./setup.sh again.
To see what the tunnel says: docker compose logs tunnel'

link="https://$host/#$sync_token"
docker compose exec -T sync qrencode -t ANSIUTF8 "$link"
echo 'Scan this with your phone, or paste this link in the app, in Settings > Sync:'
echo "$link"
echo 'Keep it private: it gives access to your data.'
