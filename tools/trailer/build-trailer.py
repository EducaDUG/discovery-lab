"""Build a ~45 s trailer from a recorded play-through.
usage: python build.py <workdir> <lang> <out.mp4>
workdir holds raw.webm + marks.txt (from record.py)."""
import sys, os, subprocess, asyncio, json, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import edge_tts

W, LANG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
FB = "C:/Windows/Fonts/segoeuib.ttf"; FR = "C:/Windows/Fonts/segoeui.ttf"; FX = "C:/Windows/Fonts/seguibl.ttf"
if not os.path.exists(FX): FX = FB
VOICE = {"en": "en-GB-RyanNeural", "es": "es-ES-AlvaroNeural"}[LANG]
TITLE = {"en": "Circuit Symbols: The Old House Blackout", "es": "Símbolos de circuitos: el apagón de la casa antigua"}[LANG]

# key, kicker, headline, voice line
SEG = {
 "en": [
  ("title", "DISCOVERY LAB", "LIGHTS OUT!", "Lights out in the old house. Your students are the electricians."),
  ("house", "1 · OBSERVE", "A 3D HOUSE TO EXPLORE", "They explore a detailed 3D house from every angle,"),
  ("lounge", "1 · OBSERVE", "THE LOUNGE", "from the old lounge,"),
  ("kitchen", "1 · OBSERVE", "THE KITCHEN", "to the kitchen, finding every real part."),
  ("spot", "2 · QUESTION", "SPOT THE CIRCUIT", "Then the big question: series or parallel?"),
  ("wire", "3 · EXPERIMENT", "WIRE THE HOUSE", "They wire six branches from one battery."),
  ("compare", "4 · HYPOTHESIS & TEST", "SERIES VS PARALLEL", "Like real scientists, they predict, unscrew a bulb, and compare."),
  ("fix", "5 · ANALYSE", "FIX THE BLACKOUT", "Then they use evidence to fix four blackouts."),
  ("quiz", "6 · CONCLUDE & SHARE", "QUIZ + PDF EVIDENCE", "A quick quiz builds a PDF report for any LMS, or for families."),
  ("end", "", "", "Science, problem solving and maths, all while playing. In English and Spanish. Discovery Lab."),
 ],
 "es": [
  ("title", "DISCOVERY LAB", "¡APAGÓN!", "Se apagan las luces de la casa antigua. Tus alumnos son los electricistas."),
  ("house", "1 · OBSERVA", "UNA CASA EN 3D", "Exploran una casa en 3D desde todos los ángulos,"),
  ("lounge", "1 · OBSERVA", "EL SALÓN", "desde el salón antiguo,"),
  ("kitchen", "1 · OBSERVA", "LA COCINA", "hasta la cocina, buscando cada pieza real."),
  ("spot", "2 · PREGÚNTATE", "DETECTIVE DE CIRCUITOS", "Y la gran pregunta: ¿en serie o en paralelo?"),
  ("wire", "3 · EXPERIMENTA", "CONECTA LA CASA", "Conectan seis ramas a una sola pila."),
  ("compare", "4 · HIPÓTESIS Y PRUEBA", "SERIE O PARALELO", "Como científicos, predicen, quitan una bombilla y comparan."),
  ("fix", "5 · ANALIZA", "ARREGLA EL APAGÓN", "Usan las pruebas para arreglar cuatro apagones."),
  ("quiz", "6 · CONCLUYE Y COMPARTE", "CUESTIONARIO + PDF", "Un cuestionario rápido genera un informe PDF para cualquier plataforma o para las familias."),
  ("end", "", "", "Ciencia, resolución de problemas y matemáticas, mientras juegan. En inglés y en español. Discovery Lab."),
 ]}[LANG]

marks = dict((l.split()[0], float(l.split()[1])) for l in open(f"{W}/marks.txt"))
order = ["title", "house", "lounge", "kitchen", "spot", "wire", "compare", "fix", "quiz", "end"]
SKIP = {}

def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode().strip())

async def tts():
    for k, _, _, line in SEG:
        await edge_tts.Communicate(line, VOICE, rate="+4%").save(f"{W}/v_{k}.mp3")
asyncio.run(tts())

def overlay(kicker, head, path):
    im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    sh = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.rectangle([0, 520, 1280, 720], fill=(0, 0, 0, 150)); sh = sh.filter(ImageFilter.GaussianBlur(40))
    im.alpha_composite(sh); d = ImageDraw.Draw(im)
    fk = ImageFont.truetype(FB, 24); fh = ImageFont.truetype(FX, 64)
    tw = d.textlength(kicker, font=fk)
    d.rounded_rectangle([56, 560, 56 + tw + 36, 600], radius=20, fill=(242, 178, 36, 255))
    d.text((74, 565), kicker, font=fk, fill=(25, 20, 10))
    d.text((59, 613), head, font=fh, fill=(0, 0, 0, 160))
    d.text((56, 610), head, font=fh, fill=(255, 255, 255))
    im.save(path)

def endcard(path):
    im = Image.new("RGB", (1280, 720)); px = np.zeros((720, 1280, 3), np.uint8)
    y = np.linspace(0, 1, 720)[:, None]; x = np.linspace(0, 1, 1280)[None, :]
    px[..., 0] = (14 + 30 * x + 10 * y); px[..., 1] = (18 + 14 * y); px[..., 2] = (40 + 50 * (1 - y) * x)
    im = Image.fromarray(px); d = ImageDraw.Draw(im)
    for r in range(260, 0, -4):
        a = int(70 * (1 - r / 260)); d.ellipse([980 - r, 160 - r, 980 + r, 160 + r], fill=(14 + a, 18 + a // 2, 40))
    d.rectangle([80, 200, 150, 207], fill=(242, 178, 36))
    f1 = ImageFont.truetype(FX, 54); f2 = ImageFont.truetype(FB, 88); f3 = ImageFont.truetype(FR, 30)
    words, lines, cur = TITLE.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f1) > 1100: lines.append(cur); cur = w
        else: cur = t
    lines.append(cur)
    yy = 230
    for l in lines: d.text((80, yy), l, font=f1, fill=(255, 255, 255)); yy += 66
    d.text((80, yy + 10), "Discovery Lab", font=f2, fill=(242, 178, 36))
    d.text((80, yy + 130), "English · Español   |   morehumaned.com/discovery-lab", font=f3, fill=(200, 205, 220))
    im.save(path)

parts = []
for k, kick, head, _ in SEG:
    vd = dur(f"{W}/v_{k}.mp3"); L = round(max(vd + 0.6, {'house': 4.8, 'lounge': 4.2, 'kitchen': 4.5}.get(k, 0)), 2)
    out = f"{W}/s_{k}.mp4"
    if k == "end":
        endcard(f"{W}/end.png"); L = max(L, 5.5)
        run(["ffmpeg", "-y", "-loop", "1", "-t", str(L), "-i", f"{W}/end.png", "-i", f"{W}/v_{k}.mp3",
             "-filter_complex", f"[0:v]scale=1280:720,fps=30,fade=t=in:d=0.4[v];[1:a]adelay=300|300,apad[a]",
             "-map", "[v]", "-map", "[a]", "-t", str(L), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "48000", out])
    else:
        st = marks[k] + 0.1
        nxt = sorted(v for v in marks.values() if v > marks[k] + 0.2)
        if nxt and k not in ('house','lounge','kitchen') and L > nxt[0] - st: print('WARN voice longer than shot', k, L, round(nxt[0]-st,1))
        SPEED = ""
        if k in ("house", "lounge", "kitchen") and nxt:
            win = nxt[0] - st - 3.0
            st += win * 0.45; win *= 0.55
            sp = max(1.0, win / L)
            SPEED = f"setpts=(PTS-STARTPTS)/{sp:.3f},"
            print("speed", k, round(sp, 2))
        overlay(kick, head, f"{W}/o_{k}.png")
        run(["ffmpeg", "-y", "-ss", str(st), "-i", f"{W}/raw.webm", "-loop", "1", "-i", f"{W}/o_{k}.png", "-i", f"{W}/v_{k}.mp3",
             "-filter_complex",
             f"[0:v]{SPEED}fps=30,scale=1280:720,tpad=stop_mode=clone:stop_duration=20[b];"
             f"[1:v]format=rgba,fade=t=in:st=0.15:d=0.35:alpha=1[o];[b][o]overlay=0:0:shortest=0,fade=t=in:d=0.25,trim=duration={L}[v];[2:a]adelay=250|250,apad[a]",
             "-map", "[v]", "-map", "[a]", "-t", str(L), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-ar", "48000", out])
    parts.append(out)

with open(f"{W}/list.txt", "w") as f:
    for p in parts: f.write(f"file '{p}'\n")
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", f"{W}/list.txt", "-c", "copy", f"{W}/cut.mp4"])
total = dur(f"{W}/cut.mp4")

# music: upbeat soft synth loop, 112 bpm
sr = 48000; n = int(sr * (total + 1)); t = np.arange(n) / sr; beat = 60 / 112
chords = [[57, 61, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]]
mus = np.zeros(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
bar = beat * 4
for i in range(int(total / bar) + 2):
    ch = chords[i % 4]; s0 = int(i * bar * sr); s1 = min(n, int((i + 1) * bar * sr))
    if s0 >= n: break
    tt = t[s0:s1] - t[s0]; env = np.minimum(1, tt / 0.3) * np.exp(-tt * 0.4)
    for m in ch: mus[s0:s1] += 0.05 * env * np.sin(2 * np.pi * hz(m) * tt) * (1 + 0.3 * np.sin(2 * np.pi * 5 * tt))
    for j in range(8):
        a = int((i * bar + j * beat / 2) * sr)
        if a >= n: break
        L = min(n - a, int(0.18 * sr)); tt2 = np.arange(L) / sr
        note = ch[[0, 2, 1, 3, 2, 0, 3, 1][j]] + 12
        mus[a:a + L] += 0.06 * np.exp(-tt2 * 14) * np.sign(np.sin(2 * np.pi * hz(note) * tt2)) * 0.5
    for j in range(4):
        a = int((i * bar + j * beat) * sr)
        if a >= n: break
        L = min(n - a, int(0.25 * sr)); tt2 = np.arange(L) / sr
        mus[a:a + L] += 0.35 * np.exp(-tt2 * 18) * np.sin(2 * np.pi * (50 + 90 * np.exp(-tt2 * 30)) * tt2)
fade = np.ones(n); fl = int(2.5 * sr); fade[-fl:] = np.linspace(1, 0, fl); fade[:int(0.5 * sr)] = np.linspace(0, 1, int(0.5 * sr))
mus = mus * fade / (np.abs(mus).max() + 1e-9) * 0.9
with wave.open(f"{W}/music.wav", "w") as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(sr); wv.writeframes((mus * 32000).astype(np.int16).tobytes())

run(["ffmpeg", "-y", "-i", f"{W}/cut.mp4", "-i", f"{W}/music.wav", "-filter_complex",
     "[1:a]aformat=channel_layouts=stereo,volume=0.35[m];[0:a]aformat=channel_layouts=stereo,asplit[v1][v2];[m][v2]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=500[dm];[v1][dm]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5[a]",
     "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", OUT])
print("done", OUT, round(dur(OUT), 1))
