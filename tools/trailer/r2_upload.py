"""Upload trailer videos to Cloudflare R2 (bucket discovery-lab-media), so they are not published with the site.
    python tools/trailer/r2_upload.py            # new or changed trailers only
    python tools/trailer/r2_upload.py --only X   # paths containing X
    python tools/trailer/r2_upload.py --prune D  # used by publishing: delete from copy D the trailers R2 is serving
Needs `npx wrangler login` once. What is already there: tools/trailer/r2-manifest.json (path -> git blob id)."""
import json, shutil, subprocess, sys, threading
import urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "tools/trailer/r2-manifest.json"
BUCKET = "discovery-lab-media"
FREE_GB, WARN_GB = 10, 7
MEDIA = "https://media.morehumaned.com/"  # same address as engine/trailer.js

def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True).stdout

def trailers():
    """committed trailers: path -> (blob id, bytes). The committed version is what the site publishes."""
    out = {}
    for line in git("ls-tree", "-r", "-l", "HEAD").splitlines():
        meta, path = line.split("\t", 1)
        name = path.rsplit("/", 1)[-1]
        if name.startswith("trailer") and name.endswith(".mp4"):
            _, _, blob, size = meta.split()
            out[path] = (blob, int(size))
    return out

def served(path, size):
    """True only if the public address answers with a file of exactly this size."""
    req = urllib.request.Request(MEDIA + urllib.parse.quote(path), method="HEAD", headers={"User-Agent": "discovery-lab-publisher"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status == 200 and int(r.headers.get("Content-Length", -1)) == size
    except (OSError, ValueError):
        return False

def prune(dest):
    """Delete from the publishing copy only trailers that R2 holds (same blob) and is serving. Prints the count."""
    done = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    all_ = trailers()
    cand = [p for p, (blob, _) in all_.items() if done.get(p) == blob and (dest / p).is_file()]
    with ThreadPoolExecutor(16) as ex:
        ok = list(ex.map(lambda p: served(p, all_[p][1]), cand))
    gone = [p for p, good in zip(cand, ok) if good]
    for p in gone:
        (dest / p).unlink()
    print(f"left out {len(gone)} trailers served from R2, {len(all_) - len(gone)} still published with the site", file=sys.stderr)
    print(len(gone))

def main():
    if "--prune" in sys.argv:
        return prune(Path(sys.argv[sys.argv.index("--prune") + 1]).resolve())
    done = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    all_ = trailers()
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
    todo = [p for p, (blob, _) in all_.items() if done.get(p) != blob and only in p]
    dirty = set(git("diff", "--name-only", "HEAD").split())  # half-written or uncommitted: leave for the next run
    todo = [p for p in todo if p not in dirty]
    gb = sum(s for _, s in all_.values()) / 1e9
    print(f"trailers {len(all_)} ({gb:.2f} GB of {FREE_GB} GB free), to upload {len(todo)}", flush=True)
    if gb > WARN_GB:
        print(f"WARNING: trailers are over {WARN_GB} GB. Tell Diego before uploading more: R2 charges above {FREE_GB} GB.")
    npx, lock, bad = shutil.which("npx"), threading.Lock(), []

    def put(path):
        for attempt in (1, 2, 3):
            r = subprocess.run([npx, "-y", "wrangler", "r2", "object", "put", f"{BUCKET}/{path}", "--file", str(ROOT / path),
                                "--content-type", "video/mp4", "--cache-control", "public, max-age=3600", "--remote"],
                               cwd=ROOT / "tools/trailer", capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode == 0:
                with lock:
                    done[path] = all_[path][0]
                    MANIFEST.write_text(json.dumps(done, indent=1, sort_keys=True), encoding="utf-8")
                    print("ok", len(done), path, flush=True)
                return
        with lock:
            bad.append(path)
            print("FAILED", path, (r.stderr or r.stdout).strip()[-200:], flush=True)

    with ThreadPoolExecutor(3) as ex:
        list(ex.map(put, todo))
    print("uploaded", len(todo) - len(bad), "failed", len(bad))
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
