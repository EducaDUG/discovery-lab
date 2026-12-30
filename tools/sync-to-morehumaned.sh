#!/usr/bin/env bash
# Publish the committed state of discovery-lab to https://morehumaned.com/discovery-lab/
# by copying it into EducaDUG/morehumaned-site and pushing straight to main.
# Run AFTER committing/pushing discovery-lab. Uses a short path (C:/dlmh2) because of
# Windows long-path limits. Standing authorization from Diego (2026-10-19): no PR, no merge click.
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST=/c/dlmh2
# Trailer videos live on Cloudflare R2, not in the published site: send new or changed ones there first.
# If this fails they are simply published with the site as before.
PYTHONUTF8=1 python "$SRC/tools/trailer/r2_upload.py" || echo "R2 upload had problems; those trailers are published with the site."
# One publish at a time: every session shares $DEST, and two runs at once once published an empty site (2026-12-26).
LOCK=/c/dlmh2.lock
for i in $(seq 1 90); do mkdir "$LOCK" 2>/dev/null && break; [ "$i" = 90 ] && { echo "Another publish holds $LOCK. Nothing published."; exit 1; }; sleep 5; done
trap 'rmdir "$LOCK"' EXIT
if [ ! -d "$DEST/.git" ]; then (cd /c && gh repo clone EducaDUG/morehumaned-site dlmh2 -- -q); fi
cd "$DEST"
git config core.longpaths true; git config core.autocrlf false
git checkout -q main; git pull -q --ff-only
git rm -r -q --ignore-unmatch discovery-lab dl
rm -rf dl
mkdir -p discovery-lab
(cd "$SRC" && git archive HEAD) | tar -x -C discovery-lab
( cd discovery-lab
  git rm -r -q --cached --ignore-unmatch .claude docs/policy robots.txt sitemap.xml .nojekyll 2>/dev/null || true
  rm -rf .claude docs/policy; rm -f robots.txt sitemap.xml .nojekyll
  grep -rlI "educadug.github.io/discovery-lab" . | xargs -r sed -i 's#educadug.github.io/discovery-lab#morehumaned.com/discovery-lab#g' )
# Leave out the trailers that media.morehumaned.com is confirmed to be serving
PRUNED=$(PYTHONUTF8=1 python "$SRC/tools/trailer/r2_upload.py" --prune discovery-lab | tr -d '\r') || PRUNED=0
# Copyright line on every page, including hand-built ones that use no shared script
python "$SRC/tools/add-copyright.py" discovery-lab
# Short links live at the site root as /dl/<slug> (Diego approved this one folder, 2026-12-07; tools/make-short-links.py)
if [ -d discovery-lab/dl ]; then mv discovery-lab/dl dl; fi
git add -A 2>/dev/null || { echo "git add failed. Nothing published."; exit 1; }
WANT=$(( $(cd "$SRC" && git ls-files | wc -l) - PRUNED )); GOT=$(git ls-files discovery-lab dl | wc -l)
[ "$GOT" -ge $((WANT * 9 / 10)) ] || { echo "Only $GOT of $WANT files staged. Nothing published."; exit 1; }
if git diff --cached --quiet; then echo "morehumaned.com already up to date"; exit 0; fi
SHA=$(cd "$SRC" && git rev-parse --short HEAD)
git -c user.name="Diego Urrutia Guevara" -c user.email=duguevara@gmail.com commit -q -m "Sync Discovery Lab @ $SHA

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push -q origin main
echo "Published Discovery Lab @ $SHA to morehumaned.com/discovery-lab/"
