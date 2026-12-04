#!/usr/bin/env bash
set -euo pipefail

version=$(node -p "require('@playwright/test/package.json').version")
port=${PW_BROWSER_PORT:-3333}
name="wandr-visual-$$"

docker run --detach --rm --init --name "$name" --publish "127.0.0.1:$port:$port" \
  --workdir /home/pwuser --user pwuser "mcr.microsoft.com/playwright:v$version-noble" \
  /bin/sh -c "npx -y playwright@$version run-server --port $port --host 0.0.0.0" >/dev/null
trap 'docker stop "$name" >/dev/null' EXIT

for _ in $(seq 60); do
  if curl -s "http://127.0.0.1:$port/" >/dev/null 2>&1; then break; fi
  sleep 1
done

PW_BROWSER_WS="ws://127.0.0.1:$port/" bunx playwright test "$@"
