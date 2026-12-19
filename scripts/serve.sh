#!/usr/bin/env bash
# Serve the site locally at http://localhost:8080
cd "$(dirname "$0")/.."
PORT="${PORT:-8080}"
echo "Taraban Farms running at http://localhost:$PORT  (Ctrl+C to stop)"
( sleep 1; command -v open >/dev/null && open "http://localhost:$PORT" || xdg-open "http://localhost:$PORT" 2>/dev/null ) &
python3 -m http.server "$PORT"
