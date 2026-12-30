"""The Spain clips (engine/spanish/audio/) in Diego's ElevenLabs voice. Each phrase is recorded once
and both speeds are made from it, so it costs about one credit per character once. diego.json lists
what is done, so nothing is paid for twice. make-audio.py calls this for any new phrase.
    python tools/spanish/diego_audio.py [--only "text|text"]"""
import json, subprocess, sys, tempfile, time, pathlib
from concurrent.futures import ThreadPoolExecutor, as_completed
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "trailer"))
import el
OUT = ROOT / "engine" / "spanish" / "audio"
DONE = OUT / "diego.json"
SPEED = {"n": 0.92, "s": 0.68}  # tempo only, pitch unchanged

def one(stem, text):
    raw = str(pathlib.Path(tempfile.gettempdir()) / f"dl-es-{stem}.mp3")
    for attempt in range(8):
        try: el.tts(text, "es", raw); break
        except SystemExit as e:
            if "429" not in str(e) or attempt == 7: raise
            time.sleep(15 * (attempt + 1))  # the account is shared with other work
    for v, rate in SPEED.items():
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"atempo={rate}", "-ac", "1", "-b:a", "64k",
                        str(OUT / f"{stem}-{v}.mp3")], check=True)
    pathlib.Path(raw).unlink()

def record(only=None):
    spoken = json.loads((OUT / "spoken.json").read_text(encoding="utf-8"))
    done = set(json.loads(DONE.read_text())) if DONE.exists() else set()
    jobs = {s: t for s, t in spoken.items() if s not in done and (only is None or t in only)}
    print(len(jobs), "to record,", sum(map(len, jobs.values())), "characters", flush=True)
    failed = []
    with ThreadPoolExecutor(2) as pool:
        futures = {pool.submit(one, s, t): s for s, t in jobs.items()}
        for f in as_completed(futures):
            try: f.result()
            except BaseException as e:
                failed.append(str(e)[:200])
                if "quota" in str(e):
                    for g in futures: g.cancel()
                continue
            done.add(futures[f])
            DONE.write_text(json.dumps(sorted(done)), encoding="utf-8")
    print("recorded", len(jobs) - len(failed), "failed", len(failed), failed[:2])

if __name__ == "__main__":
    record(set(sys.argv[sys.argv.index("--only") + 1].split("|")) if "--only" in sys.argv else None)
