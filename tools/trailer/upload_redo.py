"""Upload the re-voiced trailers to YouTube and put the new links in each Lab's config.json (2026-12-30).
    python tools/trailer/upload_redo.py --dry     # what would go up
    python tools/trailer/upload_redo.py --links   # only clear the old stand-in-voice links
    python tools/trailer/upload_redo.py           # upload; stops at the first YouTube limit, safe to run again
Title, description and tags come from the existing tools/trailer/upload-*.ps1 lines.
Uploaded links: tools/trailer/youtube-redo.json. Still waiting: tools/trailer/youtube-pending.md."""
import json, re, shlex, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
T = ROOT / "tools/trailer"
DONE = T / "youtube-redo.json"
PENDING = T / "youtube-pending.md"
sys.path.insert(0, str(T))
import redo_voice

def commands():
    """video path (from the repo root) -> argument list for youtube_upload.py"""
    found = {}
    for ps in sorted(T.glob("upload-*.ps1"), key=lambda p: p.stat().st_mtime):
        var = {}
        for line in ps.read_text(encoding="utf-8-sig").splitlines():
            m = re.match(r'\s*\$(\w+)\s*=\s*"([^"]*)"', line)
            if m:
                for k, v in var.items(): m = re.match(r'\s*\$(\w+)\s*=\s*"([^"]*)"', line.replace(f"${k}", v))
                var[m[1]] = m[2]; continue
            if "youtube_upload.py" not in line or "--title" not in line: continue
            for k, v in sorted(var.items(), key=lambda kv: -len(kv[0])): line = line.replace(f"${{{k}}}", v).replace(f"${k}", v)
            a = shlex.split(line.strip(), posix=True)
            a = a[a.index(next(x for x in a if x.endswith("youtube_upload.py"))) + 1:]
            found[a[0].replace("\\", "/")] = a
    return found

def set_link(path, lang, url):
    f = ROOT / path / "config.json"
    s = f.read_text(encoding="utf-8")
    pat = re.compile(rf'("youtube_{lang}"\s*:\s*)"[^"]*"')
    if pat.search(s): s = pat.sub(lambda m: m[1] + f'"{url}"', s)
    else:
        s, n = re.subn(r'("trailer"\s*:\s*\{)', lambda m: m[1] + f'"youtube_{lang}": "{url}", ', s, count=1)
        if not n: raise SystemExit(f"no trailer block in {f}")
    json.loads(s)
    f.write_bytes(s.encode("utf-8"))

def jobs():
    status = json.load(open(redo_voice.STATUS))
    done = json.load(open(DONE)) if DONE.exists() else {}
    out = []
    for sim, path in redo_voice.PATHS.items():
        for l in ("en", "es"):
            if sim == "sim-greenhouse-shift": continue  # already uploaded by the session that made it
            if status.get(f"{sim}:{l}") == "ok": out.append((sim, path, l, f"{path}/trailer-{l}.mp4"))
    return out, done

def write_pending(todo, why):
    PENDING.write_text("# Trailers in Diego's voice that are not on YouTube yet\n\n"
        + (f"Last stop: {why}\n\n" if why else "") + "Run again with: python tools/trailer/upload_redo.py\n\n"
        + "".join(f"- {v}\n" for v in todo), encoding="utf-8")

if __name__ == "__main__":
    cmd, (ready, done) = commands(), jobs()
    missing = [v for *_, v in ready if v not in cmd]
    print("ready", len(ready), "uploaded", sum(v in done for *_, v in ready), "no upload details", len(missing))
    for v in missing: print("  no details:", v)
    if "--dry" in sys.argv: sys.exit()
    for sim, path, l, v in ready:  # never leave a link to a stand-in-voice video
        f = (ROOT / path / "config.json").read_text(encoding="utf-8")
        if v not in done and re.search(rf'"youtube_{l}"\s*:\s*"http', f): set_link(path, l, "")
        elif v in done: set_link(path, l, done[v])
    why = ""
    if "--links" not in sys.argv:
        for sim, path, l, v in ready:
            if v in done or v not in cmd: continue
            r = subprocess.run([sys.executable, str(T / "youtube_upload.py")] + cmd[v], cwd=ROOT,
                               capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=900)
            m = re.search(r"https://www\.youtube\.com/watch\?v=[\w-]+", r.stdout)
            if r.returncode or not m:
                why = ((r.stderr or r.stdout).strip().splitlines() or ["unknown error"])[-1][:300]
                print("STOPPED", v, why, flush=True); break
            done[v] = m[0]
            json.dump(done, open(DONE, "w"), indent=1)
            set_link(path, l, m[0])
            print(v, m[0], flush=True)
    todo = [v for *_, v in ready if v not in done]
    write_pending(todo, why)
    print("on YouTube", len(done), "waiting", len(todo))
