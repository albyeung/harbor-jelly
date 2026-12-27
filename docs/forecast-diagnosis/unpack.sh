#!/bin/sh
# sh docs/forecast-diagnosis/unpack.sh <empty folder>: sets the scripts beside a copy of the game as it was, with the forecast that can be switched.
# Nothing in the repository is touched. It wants `npm install` to have been run here.
set -e
here=$(cd "$(dirname "$0")" && pwd); top=$(cd "$here/../.." && pwd); mkdir -p "$1/game"; to=$(cd "$1" && pwd)
git -C "$top" archive 9956175 | tar -x -C "$to/game"
ln -s "$top/node_modules" "$to/game/node_modules"
(cd "$to/game" && patch -sp1 < "$here/outlook.patch")
cp "$here"/*.ts "$here"/*.mjs "$to"
for one in "$here"/runs/*.gz; do gunzip -c "$one" > "$to/$(basename "$one" .gz)"; done
