"""Premium trailer builder (v3).
usage: python build2.py <workdir> <lang> <out.mp4>
workdir: raw.webm, marks.txt (from sync-markers.py), evidence.pdf (from the recorder)."""
import sys, os, subprocess, asyncio, wave, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import edge_tts, pymupdf

W, LANG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ES = LANG == "es"
FB = "C:/Windows/Fonts/segoeuib.ttf"; FR = "C:/Windows/Fonts/segoeui.ttf"; FX = "C:/Windows/Fonts/seguibl.ttf"
if not os.path.exists(FX): FX = FB
VOICE = "es-ES-AlvaroNeural" if ES else "en-GB-RyanNeural"
TITLE = "Símbolos de circuitos: el apagón de la casa antigua" if ES else "Circuit Symbols: The Old House Blackout"
GOLD = (242, 178, 36)
FPS = 30
XF = 0.35  # transition length

# key, kicker, headline, voice line, min seconds
SEG = [
 ("hook", "DISCOVERY LAB", "¡APAGÓN!" if ES else "LIGHTS OUT!",
  "Se apagan las luces. Tus alumnos son los electricistas." if ES else "Lights out in the old house. Your students are the electricians.", 0),
 ("house", "1 · OBSERVA" if ES else "1 · OBSERVE", "UNA CASA EN 3D" if ES else "A 3D HOUSE TO EXPLORE",
  "Exploran una casa en 3D desde todos los ángulos," if ES else "They explore a detailed 3D house from every angle,", 3.6),
 ("lounge", "1 · OBSERVA" if ES else "1 · OBSERVE", "EL SALÓN" if ES else "THE LOUNGE",
  "desde el salón," if ES else "from the old lounge,", 3.0),
 ("kitchen", "1 · OBSERVA" if ES else "1 · OBSERVE", "LA COCINA" if ES else "THE KITCHEN",
  "hasta la cocina." if ES else "to the kitchen.", 3.0),
 ("spot", "2 · PREGÚNTATE" if ES else "2 · QUESTION", "DETECTIVE DE CIRCUITOS" if ES else "SPOT THE CIRCUIT",
  "La gran pregunta: ¿serie o paralelo?" if ES else "The big question: series or parallel?", 0),
 ("wire", "3 · EXPERIMENTA" if ES else "3 · EXPERIMENT", "CONECTA LA CASA" if ES else "WIRE THE HOUSE",
  "Conectan seis ramas a una sola pila." if ES else "They wire six branches from one battery.", 0),
 ("compare", "4 · HIPÓTESIS Y PRUEBA" if ES else "4 · HYPOTHESIS & TEST", "SERIE O PARALELO" if ES else "SERIES VS PARALLEL",
  "Predicen, quitan una bombilla y comparan." if ES else "They predict, unscrew a bulb, and compare.", 0),
 ("fix", "5 · ANALIZA" if ES else "5 · ANALYSE", "ARREGLA EL APAGÓN" if ES else "FIX THE BLACKOUT",
  "Y usan las pruebas para arreglar los apagones." if ES else "Then they use evidence to fix the blackouts.", 0),
 ("quiz", "6 · CONCLUYE" if ES else "6 · CONCLUDE", "CUESTIONARIO" if ES else "QUICK QUIZ",
  "Un cuestionario rápido comprueba lo aprendido," if ES else "A quick quiz checks what they learned,", 5.5),
 ("pdf", "6 · COMPARTE" if ES else "6 · SHARE", "INFORME DE LABORATORIO" if ES else "PDF LAB REPORT",
  "y genera un informe en PDF para el colegio y las familias. Ciencia y matemáticas jugando, en inglés y en español." if ES else "and builds a PDF lab report for school and families. Science and maths, all while playing, in English and Spanish.", 6.0),
 ("end", "", "", "Discovery Lab.", 1.9),
]

marks = {}
for l in open(f"{W}/marks.txt"):
    if l.strip(): n, t = l.split(); marks[n] = float(t)
if "end" not in marks: marks["end"] = marks["pdf"] + 3
times = sorted(marks.values())
def nxt(k): return min([v for v in times if v > marks[k] + 0.2] or [marks[k] + 8])

def run(cmd): subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode().strip())
ENC = ["-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS), "-an"]

VOICE_ENGINE = os.environ.get("TRAILER_VOICE", "elevenlabs")
if VOICE_ENGINE == "elevenlabs":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import el
    for k, _, _, line, _ in SEG:
        el.tts(line, LANG, f"{W}/v_{k}.mp3")
else:
    async def tts():
        for k, _, _, line, _ in SEG:
            await edge_tts.Communicate(line, VOICE, rate="+6%").save(f"{W}/v_{k}.mp3")
    asyncio.run(tts())

def overlay(kicker, head, path, big=False):
    im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    sh = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.rectangle([0, 500, 1280, 720], fill=(0, 0, 0, 170)); sh = sh.filter(ImageFilter.GaussianBlur(45))
    im.alpha_composite(sh); d = ImageDraw.Draw(im)
    fk = ImageFont.truetype(FB, 24); fh = ImageFont.truetype(FX, 96 if big else 66)
    tw = d.textlength(kicker, font=fk)
    y0 = 520 if big else 560
    d.rounded_rectangle([56, y0, 56 + tw + 36, y0 + 40], radius=20, fill=GOLD + (255,))
    d.text((74, y0 + 5), kicker, font=fk, fill=(25, 20, 10))
    d.rectangle([56, y0 + 56, 62, y0 + 56 + (104 if big else 72)], fill=GOLD + (255,))
    d.text((80, y0 + 52), head, font=fh, fill=(0, 0, 0, 150))
    d.text((76, y0 + 48), head, font=fh, fill=(255, 255, 255))
    im.save(path)

def clip(st, L, out, speed=1.0, ov=None, punch=False):
    """cut L seconds of raw footage starting at st, optionally sped up, with a sliding headline overlay"""
    sp = f"setpts=(PTS-STARTPTS)/{speed:.3f}," if speed > 1 else "setpts=PTS-STARTPTS,"
    zoom = "scale=1344:756,crop=1280:720:(in_w-1280)/2:(in_h-720)/2," if punch else ""
    if ov:
        fc = (f"[0:v]{sp}fps={FPS},{zoom}scale=1280:720,tpad=stop_mode=clone:stop_duration=30[b];"
              f"[1:v]format=rgba,fade=t=in:st=0.12:d=0.3:alpha=1[o];"
              f"[b][o]overlay=x='-220*pow(max(0\\,1-(t-0.12)/0.45)\\,3)':y=0,trim=duration={L}[v]")
        run(["ffmpeg", "-y", "-ss", f"{st:.2f}", "-i", f"{W}/raw.webm", "-loop", "1", "-i", ov, "-filter_complex", fc, "-map", "[v]", "-t", f"{L:.2f}"] + ENC + [out])
    else:
        run(["ffmpeg", "-y", "-ss", f"{st:.2f}", "-i", f"{W}/raw.webm", "-vf", f"{sp}fps={FPS},{zoom}scale=1280:720,tpad=stop_mode=clone:stop_duration=30,trim=duration={L}", "-t", f"{L:.2f}"] + ENC + [out])

def pdf_scroll(L, out, ov):
    doc = pymupdf.open(f"{W}/evidence.pdf")
    pw = 700; pages = []
    for pg in doc:
        z = pw / pg.rect.width
        pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z))
        pages.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
    gap = 28
    H = sum(p.height for p in pages) + gap * (len(pages) - 1)
    strip = Image.new("RGB", (pw, H), (30, 30, 40)); y = 0
    for p in pages: strip.paste(p, (0, y)); y += p.height + gap
    bg = Image.new("RGB", (1280, 720)); px = np.zeros((720, 1280, 3), np.uint8)
    yy = np.linspace(0, 1, 720)[:, None]; xx = np.linspace(0, 1, 1280)[None, :]
    px[..., 0] = 16 + 26 * xx; px[..., 1] = 18 + 10 * yy; px[..., 2] = 42 + 48 * (1 - yy) * xx
    bg = Image.fromarray(px)
    shadow = Image.new("RGBA", (pw + 80, 720 + 80), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rectangle([40, 0, pw + 40, 760], fill=(0, 0, 0, 170))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    ovl = Image.open(ov)
    x0 = (1280 - pw) // 2 + 180
    travel = H - 720 + 60
    n = int(L * FPS)
    proc = subprocess.Popen(["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", str(FPS), "-i", "-"] + ENC + [out],
                            stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for i in range(n):
        t = i / FPS
        f = min(1, max(0, (t - 0.6) / (L - 1.4)))
        e = f * f * (3 - 2 * f)
        off = int(e * travel)
        # slide in from right during first 0.5 s
        slide = int(600 * (1 - min(1, t / 0.5)) ** 3)
        fr = bg.copy().convert("RGBA")
        fr.alpha_composite(shadow, (x0 - 40 + slide, -20))
        fr.paste(strip.crop((0, off, pw, off + 720)), (x0 + slide, 0))
        a = min(1, max(0, (t - 0.12) / 0.3))
        o2 = ovl.copy(); o2.putalpha(o2.getchannel("A").point(lambda v: int(v * a)))
        dx = int(-220 * max(0, 1 - (t - 0.12) / 0.45) ** 3)
        fr.alpha_composite(o2, (dx, 0) if dx >= 0 else (0, 0)) if dx >= 0 else fr.alpha_composite(o2.crop((-dx, 0, 1280, 720)), (0, 0))
        proc.stdin.write(fr.convert("RGB").tobytes())
    proc.stdin.close(); proc.wait()

def endcard(L, out):
    px = np.zeros((720, 1280, 3), np.uint8)
    yy = np.linspace(0, 1, 720)[:, None]; xx = np.linspace(0, 1, 1280)[None, :]
    px[..., 0] = 14 + 30 * xx + 10 * yy; px[..., 1] = 18 + 14 * yy; px[..., 2] = 40 + 50 * (1 - yy) * xx
    base = Image.fromarray(px)
    f1 = ImageFont.truetype(FX, 52); f2 = ImageFont.truetype(FX, 104); f3 = ImageFont.truetype(FR, 28); f4 = ImageFont.truetype(FB, 40)
    d0 = ImageDraw.Draw(base)
    words, lines, cur = TITLE.split(), [], ""
    for w in words:
        tt = (cur + " " + w).strip()
        if d0.textlength(tt, font=f1) > 1100: lines.append(cur); cur = w
        else: cur = tt
    lines.append(cur)
    n = int(L * FPS)
    proc = subprocess.Popen(["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", str(FPS), "-i", "-"] + ENC + [out],
                            stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for i in range(n):
        t = i / FPS
        fr = base.copy(); d = ImageDraw.Draw(fr)
        r = 240 + 30 * math.sin(t * 2.2)
        glow = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
        g.ellipse([1000 - r, 170 - r, 1000 + r, 170 + r], fill=(242, 140, 36, 70)); glow = glow.filter(ImageFilter.GaussianBlur(60))
        fr = Image.alpha_composite(fr.convert("RGBA"), glow).convert("RGB"); d = ImageDraw.Draw(fr)
        def ease(t0): return 1 - (1 - min(1, max(0, (t - t0) / 0.3))) ** 3
        bar = int(90 * ease(0.0)); d.rectangle([80, 190, 80 + bar, 198], fill=GOLD)
        y = 222
        for j, l in enumerate(lines):
            e = ease(0.04 * j); d.text((80 - int(60 * (1 - e)), y), l, font=f1, fill=tuple(int(255 * e) for _ in range(3))); y += 64
        e = ease(0.12); d.text((80 - int(80 * (1 - e)), y + 6), "Discovery Lab", font=f2, fill=tuple(int(c * e) for c in GOLD))
        e = ease(0.25); d.text((84, y + 128), ("por " if ES else "by ") + "Diego Urrutia Guevara", font=f4, fill=tuple(int(255 * e) for _ in range(3)))
        e = ease(0.35); d.text((84, y + 178), "English · Español   |   morehumaned.com/discovery-lab", font=f3, fill=tuple(int(c * e) for c in (200, 205, 220)))
        proc.stdin.write(fr.tobytes())
    proc.stdin.close(); proc.wait()

# ---- build segments (video only) ----
vids, lens = [], []
for k, kick, head, _, mn in SEG:
    vd = dur(f"{W}/v_{k}.mp3"); L = round(max(vd + (0.2 if k == 'end' else 0.5), mn), 2)
    out = f"{W}/s_{k}.mp4"
    if k == "hook":
        # cold open: 5 rapid cuts of the most striking moments, big title
        cuts = []
        picks = [("house2", 0.35), ("power", 0.4), ("lounge2", 0.35), ("kitchen2", 0.4), ("compare", 0.45)]
        per = L / len(picks)
        for j, (src, frac) in enumerate(picks):
            a = marks[src]; b = nxt(src)
            st = a + (b - a) * frac
            cf = f"{W}/h{j}.mp4"; clip(st, per, cf, speed=2.2 if src in ("house2", "power", "lounge2", "kitchen2") else 1.0, punch=True); cuts.append(cf)
        with open(f"{W}/hl.txt", "w") as f:
            for c in cuts: f.write(f"file '{c}'\n")
        run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", f"{W}/hl.txt", "-c", "copy", f"{W}/hook_raw.mp4"])
        overlay(kick, head, f"{W}/o_{k}.png", big=True)
        run(["ffmpeg", "-y", "-i", f"{W}/hook_raw.mp4", "-loop", "1", "-i", f"{W}/o_{k}.png", "-filter_complex",
             f"[1:v]format=rgba,fade=t=in:st=0.1:d=0.3:alpha=1[o];[0:v][o]overlay=x='-260*pow(max(0\\,1-(t-0.1)/0.5)\\,3)':y=0,trim=duration={L},fade=t=in:d=0.3[v]",
             "-map", "[v]"] + ENC + [out])
    elif k == "pdf":
        overlay(kick, head, f"{W}/o_{k}.png"); pdf_scroll(L, out, f"{W}/o_{k}.png")
    elif k == "end":
        endcard(L, out)
    else:
        overlay(kick, head, f"{W}/o_{k}.png")
        st = marks[k] + 0.1; win = nxt(k) - st
        speed = 1.0
        if k in ("house", "lounge", "kitchen"):
            win -= 0.3; st += win * 0.12; win *= 0.88; speed = max(1.0, win / L)
        elif k == "quiz":
            speed = max(1.0, (win - 0.3) / L)  # fit the whole quiz scroll into the voice line
        clip(st, L, out, speed=speed, ov=f"{W}/o_{k}.png")
        print(k, "speed", round(speed, 2))
    vids.append(out); lens.append(L)

# ---- join with transitions ----
TRANS = ["fade", "slideleft", "smoothleft", "slideup", "circleopen", "smoothleft", "slideleft", "wipeleft", "smoothup", "fadeblack"]
inputs = sum([["-i", v] for v in vids], [])
fc, prev, off, starts = [], "[0:v]", 0.0, [0.0]
for i in range(1, len(vids)):
    off += lens[i - 1] - XF
    starts.append(off)
    lab = f"[x{i}]"
    fc.append(f"{prev}[{i}:v]xfade=transition={TRANS[(i - 1) % len(TRANS)]}:duration={XF}:offset={off:.3f}{lab}")
    prev = lab
total = starts[-1] + lens[-1]
run(["ffmpeg", "-y"] + inputs + ["-filter_complex", ";".join(fc), "-map", prev] + ENC + [f"{W}/cut.mp4"])

# ---- music: energetic 124 bpm loop with whooshes at each cut ----
sr = 48000; n = int(sr * (total + 0.5)); t = np.arange(n) / sr; beat = 60 / 124; bar = beat * 4
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 67]]
mus = np.zeros(n); rng = np.random.default_rng(3)
def add(a, sig):
    if a >= n: return
    e = min(n, a + len(sig)); mus[a:e] += sig[:e - a]
for i in range(int(total / bar) + 2):
    ch = chords[i % 4]; s0 = int(i * bar * sr)
    if s0 >= n: break
    Lb = int(bar * sr); tt = np.arange(Lb) / sr
    env = np.minimum(1, tt / 0.05) * np.exp(-tt * 0.7)
    pad = sum(np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.003 * tt) for m in ch)
    add(s0, 0.035 * env * pad)
    bass = hz(ch[0] - 12)
    for j in range(8):  # driving 8th-note bass
        a = s0 + int(j * beat / 2 * sr); L = int(0.2 * sr); t2 = np.arange(L) / sr
        add(a, 0.16 * np.exp(-t2 * 9) * np.tanh(3 * np.sin(2 * np.pi * bass * t2)))
    for j in range(16):  # arp
        a = s0 + int(j * beat / 4 * sr); L = int(0.12 * sr); t2 = np.arange(L) / sr
        note = ch[[0, 1, 2, 3, 2, 1, 3, 2][j % 8]] + 12
        add(a, 0.045 * np.exp(-t2 * 22) * np.sign(np.sin(2 * np.pi * hz(note) * t2)))
    for j in range(4):  # kick + snare + hats
        a = s0 + int(j * beat * sr); L = int(0.3 * sr); t2 = np.arange(L) / sr
        add(a, 0.5 * np.exp(-t2 * 16) * np.sin(2 * np.pi * (48 + 110 * np.exp(-t2 * 35)) * t2))
        if j % 2 == 1:
            Ls = int(0.18 * sr); add(a, 0.18 * np.exp(-np.arange(Ls) / sr * 22) * rng.standard_normal(Ls))
        for h in (0, 0.5):
            ah = a + int(h * beat * sr); Lh = int(0.04 * sr)
            add(ah, 0.05 * np.exp(-np.arange(Lh) / sr * 90) * rng.standard_normal(Lh))
# whoosh on each transition
for s in starts[1:]:
    L = int(0.6 * sr); t2 = np.arange(L) / sr; a = int((s - 0.35) * sr)
    nz = rng.standard_normal(L); nz = np.convolve(nz, np.ones(6) / 6, "same")
    add(max(0, a), 0.22 * np.sin(np.pi * t2 / 0.6) ** 2 * nz)
fade = np.ones(n); fl = int(2.5 * sr); fade[-fl:] = np.linspace(1, 0, fl); fade[:int(0.3 * sr)] = np.linspace(0, 1, int(0.3 * sr))
mus = mus * fade; mus = mus / (np.abs(mus).max() + 1e-9) * 0.9
with wave.open(f"{W}/music.wav", "w") as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(sr); wv.writeframes((mus * 32000).astype(np.int16).tobytes())

# ---- voice track placed on the timeline ----
vin, vfc, vl = [], [], []
for i, (k, *_ ) in enumerate(SEG):
    vin += ["-i", f"{W}/v_{k}.mp3"]
    d = int((starts[i] + (0.15 if i == 0 else 0.25)) * 1000)
    vfc.append(f"[{i}:a]aformat=channel_layouts=stereo:sample_rates=48000,adelay={d}|{d}[a{i}]"); vl.append(f"[a{i}]")
vfc.append("".join(vl) + f"amix=inputs={len(vl)}:normalize=0,apad,atrim=duration={total:.2f}[v]")
run(["ffmpeg", "-y"] + vin + ["-filter_complex", ";".join(vfc), "-map", "[v]", f"{W}/voice.wav"])

import debreath; debreath.process(f"{W}/voice.wav")  # quieten breaths/mic blows (student feedback 2026-12-07)
SLOW = 0.95  # whole trailer at 0.95x speed, voice kept in sync (student feedback 2026-12-07: cuts felt too fast)
run(["ffmpeg", "-y", "-i", f"{W}/cut.mp4", "-i", f"{W}/voice.wav", "-i", f"{W}/music.wav", "-filter_complex",
     f"[0:v]setpts=PTS/{SLOW}[vs];[1:a]atempo={SLOW}[vo];[2:a]atempo={SLOW}[mu];"
     "[mu]aformat=channel_layouts=stereo,volume=0.42[m];[vo]asplit[v1][v2];[m][v2]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=450[dm];"
     "[v1][dm]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.2[a]",
     "-map", "[vs]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT])
print("done", OUT, round(dur(OUT), 1))
