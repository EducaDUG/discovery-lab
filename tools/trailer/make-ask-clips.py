"""Record the Ask Mr Guevara answers (engine/ask/clips.json) in Diego's ElevenLabs voice -> engine/ask/<id>-<lang>.mp3.
Only missing clips are recorded (delete an mp3 to re-record it after editing its text). ~1 credit per character."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import el
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "engine", "ask")
clips = json.load(open(os.path.join(D, "clips.json"), encoding="utf8"))
for cid, c in clips.items():
    if cid.startswith("_"): continue
    for lang in ("en", "es"):
        out = os.path.join(D, f"{cid}-{lang}.mp3")
        if os.path.exists(out): continue
        el.tts(c[lang], lang, out); print("recorded", cid, lang, len(c[lang]), "chars")
