#!/usr/bin/env bash
# Installs or updates the game kit in a project. Usage: install.sh [project-dir]  (default: current directory)
set -euo pipefail
DEST="${1:-.}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || true)"
if [ -z "$SRC" ] || [ ! -d "$SRC/engine/game" ]; then
  TMP="$(mktemp -d)"; git clone --depth 1 https://github.com/EducaDUG/game-kit.git "$TMP/game-kit" >/dev/null 2>&1
  SRC="$TMP/game-kit"
fi
mkdir -p "$DEST/engine/vendor"
rm -rf "$DEST/engine/game"; cp -r "$SRC/engine/game" "$DEST/engine/game"
for d in three-addons cannon; do rm -rf "$DEST/engine/vendor/$d"; cp -r "$SRC/engine/vendor/$d" "$DEST/engine/vendor/$d"; done
cp "$SRC/engine/vendor/three.min.js" "$DEST/engine/vendor/three.min.js"
echo "Game kit installed in $DEST/engine (game/ + vendor/). Remember to bump the ?v= stamp on kit imports."
