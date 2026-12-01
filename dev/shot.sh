#!/bin/sh
# dev/shot.sh "<path?query>" out.png [width] [height] — screenshot a page from the local server on :8765
# Start the server first:  python3 -m http.server 8765  (from the repo root)
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --virtual-time-budget=4000 --window-size="${3:-1600},${4:-1300}" --screenshot="$2" "http://localhost:8765/$1" >/dev/null 2>&1
echo "wrote $2"
