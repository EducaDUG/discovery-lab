"""Transcribe every clip with faster-whisper and list the ones that do not come back as written."""
import json, pathlib, re, subprocess, sys, unicodedata
import numpy as np
from faster_whisper import WhisperModel

OUT = pathlib.Path(__file__).resolve().parents[2] / "engine" / "spanish" / "audio"

def plain(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())

model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)
spoken = json.loads((OUT / "spoken.json").read_text(encoding="utf-8"))
if "mx" in sys.argv:
    sys.argv.remove("mx"); OUT = OUT.parent / "audio-mx"
spoken = json.loads((OUT / "spoken.json").read_text(encoding="utf-8"))
variant = sys.argv[1] if len(sys.argv) > 1 else "n"
bad = []
def load(path):  # decode with ffmpeg (the bundled decoder does not match the installed av package)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    return np.concatenate([np.zeros(8000, np.float32), np.frombuffer(raw, np.int16).astype(np.float32) / 32768, np.zeros(8000, np.float32)])

i, n = (int(x) for x in sys.argv[2].split("/")) if len(sys.argv) > 2 else (0, 1)  # e.g. "n 0/3" checks one third
spoken = dict(list(spoken.items())[i::n])
for stem, text in spoken.items():
    segs, _ = model.transcribe(load(OUT / f"{stem}-{variant}.mp3"), language="es", beam_size=2, condition_on_previous_text=False)
    heard = " ".join(x.text for x in segs).strip()
    if plain(heard).replace(" ", "") != plain(text).replace(" ", ""):
        bad.append((text, heard))
        print(f"  said {text!r} | heard {heard!r}", flush=True)
print(variant, len(spoken), "clips,", len(spoken) - len(bad), "heard exactly")
