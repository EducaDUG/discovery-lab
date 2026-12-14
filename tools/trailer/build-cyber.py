"""Cyber Cadet / Cyber Chief trailer builder (from build-sports-day.py).
usage: python build-cyber.py <workdir> <lang> <out.mp4> <cadet|chief>"""
import sys, os, subprocess, asyncio, wave, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import edge_tts, pymupdf

W, LANG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ES = LANG == "es"
FB = "C:/Windows/Fonts/segoeuib.ttf"; FR = "C:/Windows/Fonts/segoeui.ttf"; FX = "C:/Windows/Fonts/seguibl.ttf"
if not os.path.exists(FX): FX = FB
VOICE = "es-ES-AlvaroNeural" if ES else "en-GB-RyanNeural"
SIM = sys.argv[4]
TITLE = {"cadet": ("Cyber Cadet: Shield Up!", "Cadete Cibernético: ¡Escudos arriba!"), "chief": ("Cyber Chief: Defend the Headquarters", "Comandante Cibernético: Defiende el cuartel")}[SIM][ES]
GOLD = (242, 178, 36)
FPS = 30
XF = 0.35  # transition length

# key, kicker(en, es), headline(en, es), voice(en, es), min seconds
QUIZ = ("quiz", ("CONCLUDE", "CONCLUYE"), ("ADAPTIVE QUIZ", "CUESTIONARIO ADAPTATIVO"), ("An adaptive quiz meets every level,", "Un cuestionario se adapta a cada nivel,"), 3.0)
PDF = ("pdf", ("SHARE", "COMPARTE"), ("PDF REPORT", "INFORME PDF"), ("and a PDF report is ready to share.", "y hay un informe PDF para compartir."), 4.2)
END = ("end", ("", ""), ("", ""), ("", ""), 1.9)
SEGS = {"cadet": [
 ("hook", ("DISCOVERY LAB", "DISCOVERY LAB"), ("DEFEND THE CASTLE", "DEFIENDE EL CASTILLO"), ("Could you defend a digital castle?", "¿Defenderías un castillo digital?"), 2.6),
 ("photo", ("OBSERVE", "OBSERVA"), ("A REAL CASTLE", "UN CASTILLO REAL"), ("Spot what keeps a real castle safe,", "Descubre qué protege un castillo real,"), 3.0),
 ("trail", ("EXPERIMENT", "EXPERIMENTA"), ("DIGITAL FOOTPRINTS", "TU HUELLA DIGITAL"), ("follow your own digital footprints,", "sigue tu propia huella digital,"), 3.2),
 ("zoo", ("ANALYSE", "ANALIZA"), ("THREAT ZOO", "ZOO DE AMENAZAS"), ("unmask sneaky threats,", "desenmascara amenazas,"), 3.0),
 ("gate", ("QUESTION", "PREGUNTA"), ("WHO GOES THERE?", "¿QUIÉN VA AHÍ?"), ("guard the gate,", "vigila la puerta"), 2.8),
 ("fort", ("HYPOTHESIS & TEST", "HIPÓTESIS Y PRUEBA"), ("LAYER THE SHIELDS", "CAPAS DE ESCUDOS"), ("then test how many security layers it takes to stop twelve attacks.", "y prueba cuántas capas detienen doce ataques."), 5.5), QUIZ, PDF, END],
"chief": [
 ("hook", ("DISCOVERY LAB", "DISCOVERY LAB"), ("RUN CYBER HQ", "DIRIGE EL CUARTEL"), ("Ready to run cyber headquarters?", "¿Listos para dirigir el cuartel?"), 2.6),
 ("photo", ("OBSERVE", "OBSERVA"), ("A REAL LOCK", "UNA PUERTA REAL"), ("Study a real fingerprint lock,", "Estudia un lector de huellas real,"), 3.0),
 ("forge", ("HYPOTHESIS & TEST", "HIPÓTESIS Y PRUEBA"), ("BEAT THE HACKER BOT", "VENCE AL ROBOT"), ("build pretend passwords and let a hacker bot attack,", "crea contraseñas de mentira contra un robot hacker,"), 4.6),
 ("code", ("EXPERIMENT", "EXPERIMENTA"), ("SECRET CODES", "CÓDIGOS SECRETOS"), ("send secret codes past a spy,", "envía códigos secretos ante un espía,"), 3.6),
 ("storm", ("ANALYSE", "ANALIZA"), ("DISASTER DAY", "EL DÍA DEL DESASTRE"), ("survive disaster day,", "sobrevive al desastre"), 3.6),
 ("breach", ("INVESTIGATE", "INVESTIGA"), ("A REAL DATA BREACH", "UNA FILTRACIÓN REAL"), ("and investigate a real data breach.", "e investiga una filtración real."), 3.6), QUIZ, PDF, END]}
SEG = [(k, kk[ES], h[ES], v[ES], m) for k, kk, h, v, m in SEGS[SIM]]
print("chars", sum(len(x[3]) for x in SEG))
if "--count" in sys.argv: sys.exit()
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
        if line and not os.path.exists(f"{W}/v_{k}.mp3"): el.tts(line, LANG, f"{W}/v_{k}.mp3")  # never pay twice for unchanged audio
else:
    async def tts():
        for k, _, _, line, _ in SEG:
            if line: await edge_tts.Communicate(line, VOICE, rate="+6%").save(f"{W}/v_{k}.mp3")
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

def clip(st, L, out, speed=1.0, ov=None, punch=False, smooth=False):
    """cut L seconds of raw footage starting at st, optionally sped up, with a sliding headline overlay"""
    sp = f"setpts=(PTS-STARTPTS)/{speed:.3f}," if speed > 1 else "setpts=PTS-STARTPTS,"
    if smooth:  # drop the recorder's duplicate frames, then re-time with motion interpolation (no stutter)
        sp = "mpdecimate=hi=64*6:lo=64*2:frac=0.33," + sp + f"minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,"
    zoom = "scale=1344:756,crop=1280:720:(in_w-1280)/2:(in_h-720)/2," if punch else ""
    if ov:
        fc = (f"[0:v]{sp}fps={FPS},{zoom}scale=1280:720,tpad=stop_mode=clone:stop_duration=30[b];"
              f"[1:v]format=rgba,fade=t=in:st=0.12:d=0.3:alpha=1[o];"
              f"[b][o]overlay=x='-220*pow(max(0\\,1-(t-0.12)/0.45)\\,3)':y=0,trim=duration={L}[v]")
        run(["ffmpeg", "-y", "-ss", f"{st:.2f}", "-i", f"{W}/raw.mp4", "-loop", "1", "-i", ov, "-filter_complex", fc, "-map", "[v]", "-t", f"{L:.2f}"] + ENC + [out])
    else:
        run(["ffmpeg", "-y", "-ss", f"{st:.2f}", "-i", f"{W}/raw.mp4", "-vf", f"{sp}fps={FPS},{zoom}scale=1280:720,tpad=stop_mode=clone:stop_duration=30,trim=duration={L}", "-t", f"{L:.2f}"] + ENC + [out])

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
        e = ease(0.35); d.text((84, y + 178), "morehumaned.com/dl/cyber-" + SIM, font=f3, fill=tuple(int(c * e) for c in (200, 205, 220)))
        proc.stdin.write(fr.tobytes())
    proc.stdin.close(); proc.wait()

# ---- build segments (video only) ----
vids, lens = [], []
for k, kick, head, _, mn in SEG:
    vd = dur(f"{W}/v_{k}.mp3") if k != 'end' else 0; L = round(max(vd + (0.2 if k == 'end' else 0.5), mn), 2)
    out = f"{W}/s_{k}.mp4"
    if k == "hook":
        # cold open: 5 rapid cuts of the most striking moments, big title
        cuts = []
        picks = [("fort", 0.75), ("zoo", 0.15), ("trail", 0.8), ("gate", 0.3), ("fort", 0.45)] if SIM == "cadet" else [("forge", 0.85), ("storm", 0.5), ("code", 0.7), ("breach", 0.3), ("storm", 0.75)]
        per = L / len(picks)
        for j, (src, frac) in enumerate(picks):
            a = marks[src]; b = nxt(src)
            st = a + (b - a) * frac
            cf = f"{W}/h{j}.mp4"; clip(st, per, cf, speed=1.0, punch=True); cuts.append(cf)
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
        st = marks[k] + 0.1; win = (marks["check"] + 1.5 if k == "quiz" else nxt(k)) - st
        speed = min(4.0 if k == "quiz" else 1.3, max(1.0, win / L))
        if k not in ("quiz", "photo"): st += max(0, win - L * speed - 0.2)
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

# ---- music: a style matched to this sim, never one of the last 3 trailers (tools/trailer/music.py) ----
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import music
music.render("sim-cyber-" + SIM, ["cyber-pulse" if SIM == "cadet" else "hero-quest"], total, starts, f"{W}/music.wav")

# ---- voice track placed on the timeline ----
vin, vfc, vl = [], [], []
j = 0
for i, (k, *_ ) in enumerate(SEG):
    if not os.path.exists(f"{W}/v_{k}.mp3"): continue
    vin += ["-i", f"{W}/v_{k}.mp3"]
    d = int((starts[i] + (0.15 if i == 0 else 0.25)) * 1000)
    vfc.append(f"[{j}:a]aformat=channel_layouts=stereo:sample_rates=48000,adelay={d}|{d}[a{j}]"); vl.append(f"[a{j}]"); j += 1
vfc.append("".join(vl) + f"amix=inputs={len(vl)}:normalize=0,apad,atrim=duration={total:.2f}[v]")
run(["ffmpeg", "-y"] + vin + ["-filter_complex", ";".join(vfc), "-map", "[v]", f"{W}/voice.wav"])

SLOW = 0.95  # whole trailer at 0.95x speed, voice kept in sync (student feedback 2026-12-07: cuts felt too fast)
run(["ffmpeg", "-y", "-i", f"{W}/cut.mp4", "-i", f"{W}/voice.wav", "-i", f"{W}/music.wav", "-filter_complex",
     f"[0:v]setpts=PTS/{SLOW}[vs];[1:a]atempo={SLOW}[vo];[2:a]atempo={SLOW}[mu];"
     "[mu]aformat=channel_layouts=stereo,volume=0.42[m];[vo]asplit[v1][v2];[m][v2]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=450[dm];"
     "[v1][dm]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.2[a]",
     "-map", "[vs]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT])
print("done", OUT, round(dur(OUT), 1))
