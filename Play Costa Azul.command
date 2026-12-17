#!/bin/zsh -f
set -eu
cd -- "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
url=http://localhost:5173/

# A second click should open the game already running on this Mac.
if curl --noproxy '*' -fs --max-time 2 "$url" | grep -q '<title>Costa Azul'; then
  exec open "$url"
fi

if ! command -v node >/dev/null; then
  print -u2 'Costa Azul needs Node.js 22.12 or newer to start. See README.md.'
  exit 1
fi
if [[ ! -x node_modules/.bin/vite ]]; then
  npm ci --no-fund --no-audit
fi
if [[ ! -f dist/index.html ]]; then
  npm run build
fi
print 'Keep this window open while you play. Press Control-C here to stop the server.'
exec node node_modules/vite/bin/vite.js preview --host localhost --port 5173 --open
