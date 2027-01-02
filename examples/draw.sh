#!/bin/sh
# Draws every example again, in light and dark, and fails on any drawing fault. Usage: examples/draw.sh [PELE]
set -eu
PELE=$(realpath "${1:-$(dirname "$0")/../pele}")
cd "$(dirname "$0")"
for file in *.mmd; do
  name=${file%.mmd}
  "$PELE" "$file" --check --theme light -o "$name.svg"
  "$PELE" "$file" --check --theme dark -o "$name-dark.svg"
done
