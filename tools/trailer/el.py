"""ElevenLabs TTS helper. Voice settings "B" (speaker boost off, style 0: no mic-blow puffs; chosen by Diego 2026-12-07 after student feedback) + puff clean-up. Key read from the user's Windows environment (never printed)."""
import os, sys, json, urllib.request, winreg, subprocess, shutil
def key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: k = winreg.QueryValueEx(h, "ELEVENLABS_API_KEY")[0]
    return k
VOICES = {"en": "ZafywTmbasA7EILfXk7R", "es": "mpOl78HfpOjaMe8SRX6a"}
def depuff(path):
    """Mute pure low-frequency air bursts (mic blows): 20 ms frames with >85% of their energy below 300 Hz.
    Voice always has harmonics above 300 Hz, so speech is untouched. No de-esser (it made 's' lispy)."""
    import numpy as np
    sr = 44100
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                                     capture_output=True, check=True).stdout, np.float32).copy()
    w = int(sr * 0.02); n = len(x) // w; fr = np.fft.rfftfreq(w, 1 / sr); win = np.hanning(w); g = np.ones(n)
    for i in range(n):
        seg = x[i*w:(i+1)*w]; S = np.abs(np.fft.rfft(seg * win)) ** 2
        if S[fr < 300].sum() / (S.sum() + 1e-12) > 0.85 and (seg ** 2).mean() > 1e-6: g[i] = 0.1
    g = np.concatenate([np.repeat(g, w), np.ones(len(x) - n * w)])
    k = int(sr * 0.01); g = np.convolve(g, np.ones(k) / k, mode="same")
    tmp = path + ".f32"; (x * g).astype(np.float32).tofile(tmp); return tmp

def clean(out, lang="en"):
    """English: +1 semitone (Diego chose +1). Spanish: no pitch change and no bass cut (keeps Diego's own tone).
    Then mic-blow removal, highpass, short fade-in, limiter."""
    tmp = depuff(out)
    pitch = "asetrate=44100*1.0595,aresample=44100,atempo=1/1.0595," if lang == "en" else ""
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", tmp, "-af",
                    pitch + ("" if lang == "es" else "highpass=f=120:poles=2,highpass=f=120:poles=2,") + "afade=t=in:d=0.04,alimiter=limit=0.9",
                    "-b:a", "192k", out], check=True)
    os.remove(tmp)

def tts(text, lang, out, model="eleven_multilingual_v2"):
    if lang == "es":  # new Spanish voice "Diego - Spanish 2" (Peninsular) + Eleven v4, no accent tag: Diego chose this 2026-12-07
        model = "eleven_v4"
    _tts(text, lang, out, model); clean(out, lang)

def _tts(text, lang, out, model="eleven_multilingual_v2"):
    body = json.dumps({"text": text, "model_id": model, "language_code": lang,
                       "voice_settings": ({"stability": 0.5, "similarity_boost": 1.0, "style": 0.0, "use_speaker_boost": True} if lang == "es" else {"stability": 0.50, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": False})}).encode()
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
