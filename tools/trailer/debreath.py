"""Quieten breaths/mic blows between phrases (no de-esser: it made 's' sound lispy) in a voice file, in place (no ElevenLabs credits).
Breath = hissy (energy mostly above 3.5 kHz), soft, >=80 ms, right after a pause. Those are cut by ~24 dB with
short fades; then ffmpeg deesser + highpass. Student feedback 2026-12-07."""
import subprocess, sys, os, numpy as np
def process(path):
    sr = 44100
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    w = int(sr * 0.02); n = len(x) // w; fr = np.fft.rfftfreq(w, 1 / sr); win = np.hanning(w)
    hf = np.zeros(n); db = np.zeros(n)
    for i in range(n):
        s = x[i*w:(i+1)*w]; S = np.abs(np.fft.rfft(s * win)) ** 2
        hf[i] = S[fr > 3500].sum() / (S.sum() + 1e-12); db[i] = 10 * np.log10((s ** 2).mean() + 1e-12)
    lo = np.zeros(n)
    for i in range(n):
        S = np.abs(np.fft.rfft(x[i*w:(i+1)*w] * win)) ** 2; lo[i] = S[fr < 300].sum() / (S.sum() + 1e-12)
    gain = np.ones(n); i = 0; cut = 0
    for i in range(n):
        if lo[i] > 0.85 and db[i] > -50: gain[i] = 0.1; cut += 1
    i = 0
    while i < n:
        if hf[i] > 0.5 and db[i] > -55:
            j = i
            while j < n and hf[j] > 0.4 and db[j] > -58: j += 1
            pre = db[max(0, i - 15):i]
            after_pause = i < 3 or (len(pre) and pre.min() < -48)
            if (j - i) >= 4 and db[i:j].mean() < -24 and after_pause:
                gain[max(0, i - 1):j + 1] = 0.06; cut += 1
            i = j
        else: i += 1
    g = np.repeat(gain, w); g = np.concatenate([g, np.ones(len(x) - len(g))])
    k = int(sr * 0.015); g = np.convolve(g, np.ones(k) / k, mode="same")
    y = (x * g).astype(np.float32)
    tmp = path + ".tmp.f32"; y.tofile(tmp)
    ext = os.path.splitext(path)[1]; out = path + ".new" + ext
    br = ["-b:a", "64k"] if "engine" + os.sep + "ask" in os.path.abspath(path) else ["-b:a", "192k"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", tmp, "-af",
                    "highpass=f=170:poles=2,highpass=f=170:poles=2,volume=1.2,alimiter=limit=0.9"] + br + [out], check=True)
    os.remove(tmp); os.replace(out, path)
    return cut
if __name__ == "__main__":
    for p in sys.argv[1:]: print(p, "breaths cut:", process(p))
