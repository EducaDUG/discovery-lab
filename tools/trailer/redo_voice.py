"""Rebuild the stand-in-voice trailers in Diego's ElevenLabs voice from the saved recordings (2026-12-30).
    python tools/trailer/redo_voice.py [--only sim,sim] [--workers 2]
Saved recordings: docs/private/trailer-work/<session>__<folder> (kept by hand, never committed).
Status per sim and language: docs/private/trailer-redo/status.json. Finished ones are skipped, voice files are reused."""
import json, os, re, shutil, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SAVED = ROOT / "docs/private/trailer-work"
OUT = ROOT / "docs/private/trailer-redo"
STATUS = OUT / "status.json"
SKIP = re.compile(r"^(v_.*|s_.*\.mp4|o_.*\.png|h\d\.mp4|hook_raw\.mp4|cut\.mp4|music\.wav|voice\.wav|hl\.txt|trailer.*\.mp4|.*\.log|.*\.jpg|_source\.json)$")

def pair(session, name, es=None):
    """work folders for (en, es)"""
    return {"en": SAVED / f"{session}__{name.format('en')}", "es": SAVED / f"{session}__{(es or name).format('es')}"}

A, B = "047677543403", "383863865061"
JOBS = {}  # sim folder name: (build script, extra argument, {lang: recording folder})
for sim, script, src in [
    ("sim-squirrel-year", "squirrel-year", pair(A, "sqt_{}")), ("sim-world-shaper", "world-shaper", pair(A, "wst_{}")),
    ("sim-tiny-sub", "tiny-sub", pair(A, "tst_{}")), ("sim-weather-yard", "weather-yard", pair(A, "wyt_{}")),
    ("sim-sky-machine", "sky-machine", pair(A, "smt_{}")), ("sim-splash-works", "splash-works", pair(A, "swt_{}")),
    ("sim-valley-rain", "valley-rain", pair(A, "vrt_{}")), ("sim-critter-island", "critter-island", pair(A, "cit_{}")),
    ("sim-animal-games", "animal-games", pair(A, "agt_{}")), ("sim-night-forager", "night-forager", pair(B, "nf-{}")),
    ("sim-shape-shifter", "shape-shifter", pair(B, "ss-{}2", es="ss-{}")), ("sim-leaf-and-bean", "leaf-bean", pair(B, "lb-{}")),
    ("sim-seed-flyer", "seed-flyer", pair(B, "sf-{}")), ("sim-sprout-lab", "sprout-lab", pair(B, "sl2-{}")),
    ("sim-energy-copter", "energy-copter", pair(B, "ec2-{}")), ("sim-resource-railway", "resource-railway", pair(B, "rr-{}")),
    ("sim-gadget-workshop", "gadget-workshop", pair(B, "gw3-{}")), ("sim-bay-rescue", "bay-rescue", pair(B, "bay34b-{}")),
    ("sim-pollinator-patch", "pollinator-patch", pair(B, "pp35d-{}")), ("sim-year-voyage", "year-voyage", pair(B, "yv36d-{}")),
    ("sim-transect-distribution-lab", "transect", pair("200242527222", "tr-{}")),
    ("sim-fermentation-lab", "fermentation", pair("200242527222", "fm-{}")),
    ("sim-nature-positive", "nature", pair("052550138415", "{}")),
    ("sim-cell-voyager", "cell-voyager", {l: ROOT / f"_ls6-decks/tr-{l}" for l in ("en", "es")}),
]:
    JOBS[sim] = (f"build-{script}.py", None, src)

sys.path.insert(0, str(ROOT / "tools/trailer"))
import lk_trailers, ls6_trailers, sp_trailers
for key, lab in lk_trailers.LABS.items():
    sim = lab["path"].split("/")[-1]
    if key == "greenhouse-shift": continue  # another session is re-doing this one
    if key == "perfume-classroom": src = pair("466405976947", "perf_{}")
    elif key == "renewable-resources": src = pair("670129561988", "tr2b_renewable-resources-{}")
    else:
        tr2 = SAVED / f"670129561988__tr2_{key}-en"
        src = pair("670129561988", ("tr2_" if tr2.exists() else "tr_") + key + "-{}")
    JOBS[sim] = ("build-lk-lab.py", key, src)
for key, lab in ls6_trailers.LABS.items():
    JOBS[lab["path"].split("/")[-1]] = ("build-ls6-lab.py", key, pair("092197370354", f"tr-{key}-{{}}"))
for key, lab in sp_trailers.LABS.items():
    old = (SAVED / f"537882085384__tr_{key}-en").exists()
    JOBS[lab["path"].split("/")[-1]] = ("build-sp-lab.py", key, pair("537882085384", ("tr_" if old else "tr-") + key + "-{}"))

REG = json.load(open(ROOT / "tools/trailer/stand-in-voice.json", encoding="utf-8"))
PATHS = {e["path"].split("/")[-1]: e["path"] for e in REG["trailers"] + [x for x in REG["also_record_once"] if "path" in x]}

def probe(f, what):
    return subprocess.run(["ffprobe", "-v", "error", "-show_entries", what, "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout.strip()

lock, stop = threading.Lock(), threading.Event()
status = json.load(open(STATUS)) if STATUS.exists() else {}

def note(k, v):
    with lock:
        status[k] = v
        OUT.mkdir(parents=True, exist_ok=True)
        json.dump(status, open(STATUS, "w"), indent=1)
    print(k, v, flush=True)

def one(job):
    sim, lang = job
    k = f"{sim}:{lang}"
    if stop.is_set() or status.get(k) == "ok": return
    script, arg, src = JOBS[sim]
    src = src[lang]
    if not src.exists(): return note(k, f"NO RECORDING {src.name}")
    w = OUT / sim / lang
    w.mkdir(parents=True, exist_ok=True)
    for f in src.iterdir():
        if f.is_file() and not SKIP.match(f.name) and not f.name.startswith("page@") and not (w / f.name).exists():
            shutil.copy2(f, w / f.name)
    out = w / f"trailer-{lang}.mp4"
    env = dict(os.environ, PYTHONIOENCODING="utf-8"); env.pop("TRAILER_VOICE", None)
    cmd = [sys.executable, str(ROOT / "tools/trailer" / script), str(w), lang, str(out)] + ([arg] if arg else [])
    for attempt in range(8):
        r = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1800)
        if "ElevenLabs error 429" not in r.stderr: break
        print(k, "ElevenLabs busy, waiting", flush=True); time.sleep(45 * (attempt + 1))  # other work may be using the account
    (w / "redo.log").write_text(r.stdout + r.stderr, encoding="utf-8")
    if r.returncode or not out.exists():
        tail = (r.stderr or r.stdout).strip().splitlines()[-3:]
        if "ElevenLabs error" in r.stderr: stop.set()
        return note(k, "FAILED " + " | ".join(tail)[:300])
    if probe(w / "v_hook.mp3", "stream=sample_rate") != "44100": return note(k, "FAILED voice is not ElevenLabs")
    old = ROOT / PATHS[sim] / f"trailer-{lang}.mp4"
    a, b = float(probe(old, "format=duration")), float(probe(out, "format=duration"))
    if not 0.75 < b / a < 1.35: return note(k, f"CHECK length {a:.1f}s -> {b:.1f}s (not copied)")
    shutil.copy2(out, old)
    note(k, "ok")

if __name__ == "__main__":
    args = sys.argv[1:]
    only = args[args.index("--only") + 1].split(",") if "--only" in args else list(JOBS)
    workers = int(args[args.index("--workers") + 1]) if "--workers" in args else 2
    missing = set(PATHS) - set(JOBS) - {"sim-greenhouse-shift"}
    print("jobs", len(JOBS), "not covered:", missing, flush=True)
    if "--dry" in args:
        for s in only:
            for l, p in JOBS[s][2].items():
                if not p.exists(): print("NO RECORDING", s, l, p.name)
        sys.exit()
    with ThreadPoolExecutor(workers) as ex:
        list(ex.map(one, [(s, l) for s in only for l in ("en", "es")]))
    bad = {k: v for k, v in status.items() if v != "ok"}
    print("ok", sum(v == "ok" for v in status.values()), "problems", len(bad), "STOPPED (ElevenLabs)" if stop.is_set() else "")
