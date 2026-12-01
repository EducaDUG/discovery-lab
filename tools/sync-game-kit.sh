#!/usr/bin/env bash
# Publishes engine/game + the vendor files it needs to github.com/EducaDUG/game-kit (the portable copy). Run after any kit change.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
git clone --depth 1 https://github.com/EducaDUG/game-kit.git "$TMP/k" >/dev/null 2>&1
cd "$TMP/k"
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
mkdir -p engine/vendor
cp -r "$ROOT/engine/game" engine/game
cp -r "$ROOT/engine/vendor/three-addons" "$ROOT/engine/vendor/cannon" engine/vendor/
cp "$ROOT/engine/vendor/three.min.js" engine/vendor/
cp "$ROOT/tools/game-kit-files/README.md" "$ROOT/tools/game-kit-files/install.sh" "$ROOT/tools/game-kit-files/CLAUDE-BLOCK.md" .
git add -A
if git diff --cached --quiet; then echo "game-kit already up to date"; exit 0; fi
git -c user.name="EducaDUG" -c user.email="EducaDUG@users.noreply.github.com" commit -qm "Sync from Discovery Lab $(git -C "$ROOT" rev-parse --short HEAD)"
git push -q origin HEAD:main
echo "Published game kit @ $(git -C "$ROOT" rev-parse --short HEAD) to github.com/EducaDUG/game-kit"
