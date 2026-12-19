#!/bin/sh
# Build the site and run it locally with Cloudflare D1 + R2 simulated (for testing imports safely).
# Usage: sh tools/results-import/local-server.sh <state-dir> [port=8811]
#   <state-dir>  folder for the local D1/R2 data (keep it OUTSIDE the repo, e.g. /tmp/cbt-state)
# Local admin: http://localhost:<port>/admin/login   user "admin"  password "testpass123"
# (test-only values passed below as bindings; the live site uses its own Cloudflare secrets)
set -e
STATE="${1:?state dir required}"
PORT="${2:-8811}"
cd "$(dirname "$0")/../.."
# the project declares pnpm as its package manager; next-on-pages needs a `pnpm` command
SHIM="$(mktemp -d)"
printf '#!/bin/sh\nexec npx -y pnpm@9.15.0 "$@"\n' > "$SHIM/pnpm"; chmod +x "$SHIM/pnpm"
export PATH="$SHIM:$PATH"
[ -d node_modules ] || npx -y pnpm@9.15.0 install --frozen-lockfile
npx @cloudflare/next-on-pages
# polling watcher: avoids "EMFILE: too many open files" when other dev servers use the inotify limit
export CHOKIDAR_USEPOLLING=1 CHOKIDAR_INTERVAL=5000
exec npx wrangler pages dev .vercel/output/static --port "$PORT" --ip 127.0.0.1 \
  --persist-to "$STATE" \
  --binding ADMIN_USERNAME=admin --binding ADMIN_PASSWORD=testpass123 \
  --binding ADMIN_API_KEY=testkey --binding ADMIN_EXTRA_HOSTS=localhost
