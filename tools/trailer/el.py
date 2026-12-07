"""ElevenLabs TTS helper. Voice style "fuller" (closest to Diego's real voice, chosen 2026-12-07) + puff clean-up. Key read from the user's Windows environment (never printed)."""
import os, sys, json, urllib.request, winreg, subprocess, shutil
def key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: k = winreg.QueryValueEx(h, "ELEVENLABS_API_KEY")[0]
    return k
VOICES = {"en": "ZafywTmbasA7EILfXk7R", "es": "6nTBU1DOjvtJ5OIe9W4l"}
def clean(out):
    """Remove microphone puffs/breath pops (low rumble) and soften the first instant (Diego, 2026-12-07)."""
    tmp = out + ".raw.mp3"; shutil.move(out, tmp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                    "highpass=f=120:poles=2,highpass=f=120:poles=2,afade=t=in:d=0.04,alimiter=limit=0.9",
                    "-b:a", "192k", out], check=True)
    os.remove(tmp)
    import debreath; debreath.process(out)  # breaths/mic blows + harsh 's' (student feedback 2026-12-07)

def tts(text, lang, out, model="eleven_multilingual_v2"):
    _tts(text, lang, out, model); clean(out)

def _tts(text, lang, out, model="eleven_multilingual_v2"):
    body = json.dumps({"text": text, "model_id": model, "language_code": lang,
                       "voice_settings": {"stability": 0.50, "similarity_boost": 1.0, "style": 0.25, "use_speaker_boost": True}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[lang]}?output_format=mp3_44100_128",
                                 data=body, headers={"xi-api-key": key(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: open(out, "wb").write(r.read())
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:300]
        if "language_code" in msg and model == "eleven_multilingual_v2":
            body2 = json.loads(body); body2.pop("language_code")
            req = urllib.request.Request(req.full_url, data=json.dumps(body2).encode(), headers=req.headers)
            with urllib.request.urlopen(req, timeout=60) as r: open(out, "wb").write(r.read()); return
        raise SystemExit(f"ElevenLabs error {e.code}: {msg}")
if __name__ == "__main__":
    tts(sys.argv[2], sys.argv[1], sys.argv[3])
