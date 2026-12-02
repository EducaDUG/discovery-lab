#!/usr/bin/env python3
"""Build the downloadable Renewable Energy revision guides (module-N-study-guide.pdf) in the new Discovery Lab
hub look: gradient cover with the module's hero photo, one coloured section per lesson (photo, notes, check-yourself
questions with options), a labs/games page, a practice-exam page and an answer key.
Source = the generated hub pages + _hub/data/mN.js. Printed by headless Edge. Usage: python tools/make-re-booklets.py [1..6]"""
import json, re, os, sys, pathlib, subprocess, tempfile, time, html as H
sys.stdout.reconfigure(encoding="utf8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
RE = ROOT / "secondary/us-pathway/high-school/renewable-energy"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
LAB_NAMES = {"wind": "Wind Wake Lab", "greenhouse": "Greenhouse Earth", "dam": "Dam Power", "tide": "Tidal Barrage", "grid": "Grid Balance", "home": "Efficient Home",
             "commons": "Commons Pond", "pop": "Population Pressure", "corridor": "Wildlife Corridors", "city": "City Planner"}

CSS = """
@page{size:A4;margin:14mm 13mm 16mm}@page cover{size:A4;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:'Segoe UI','Helvetica Neue',Arial,sans-serif;color:#15231f;font-size:10.6pt;line-height:1.45}
h1,h2,h3{font-family:Georgia,'Times New Roman',serif;margin:0}
.cover{page:cover;width:210mm;height:297mm;position:relative;overflow:hidden;color:#fff;break-after:page;background:#0b1f18}
.cover .ph{position:absolute;inset:0;background-size:cover;background-position:center}
.cover .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,19,15,.35) 0,rgba(7,19,15,.55) 38%,rgba(7,19,15,.93) 78%),linear-gradient(120deg,var(--a) -40%,transparent 60%)}
.cover .in{position:absolute;left:18mm;right:18mm;top:18mm;bottom:18mm;display:flex;flex-direction:column}
.cover .brand{font-family:Georgia,serif;font-size:16pt}.cover .pill{margin-top:auto;display:inline-block;align-self:flex-start;padding:2.6mm 5mm;border-radius:99px;background:#ffffff26;font-weight:700;font-size:10.5pt}
.cover h1{font-size:42pt;line-height:1.03;margin:5mm 0 4mm}.cover h1 em{font-style:normal;color:var(--c)}
.cover p.sub{font-size:13pt;max-width:150mm;color:#e3f1ea;margin:0 0 7mm}.cover .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:9mm}
.cover .chips span{padding:1.8mm 3.6mm;border-radius:99px;border:1.5px solid var(--c);font-weight:700;font-size:9.4pt}
.cover .who{display:grid;grid-template-columns:1fr 1fr .7fr;gap:8mm;font-size:10pt;color:#c4dccf}.cover .who div{border-bottom:1.5px solid #ffffff66;padding-bottom:2mm}
.cover .cr{position:absolute;right:6mm;bottom:3mm;font-size:6.5pt;color:#ffffff99}
.sec{break-before:page;--c:var(--ca)}
.band{display:flex;align-items:center;gap:5mm;padding:4.5mm 7mm;border-radius:6mm;color:#fff;background:linear-gradient(110deg,var(--c),#0b1f18 150%);margin-bottom:4mm;break-inside:avoid}
.band .num{width:14mm;height:14mm;border-radius:4.5mm;background:#ffffff2e;display:grid;place-items:center;font-family:Georgia,serif;font-size:19pt;font-weight:700;flex:none}
.band small{display:block;font-size:9pt;letter-spacing:.08em;text-transform:uppercase;opacity:.85}.band h2{font-size:17pt;line-height:1.08}.band p{margin:1mm 0 0;font-size:9.4pt;opacity:.93}
.fig{margin:0 0 4mm;border-radius:4mm;overflow:hidden;border:1.4px solid #d9e6df;break-inside:avoid}.fig img{display:block;width:100%;height:62mm;object-fit:cover}
.fig figcaption{font-size:7.4pt;color:#64766e;padding:1.2mm 3mm;background:#f4f8f6}
.notes p{margin:0 0 2mm}.notes ul{margin:0 0 3mm;padding:0;list-style:none;display:grid;gap:1.4mm}
.notes li{padding:1.7mm 3.2mm;border-radius:3mm;border:1.4px solid color-mix(in srgb,var(--c) 40%,#fff);background:color-mix(in srgb,var(--c) 6%,#fff);break-inside:avoid}
.notes p:has(+ul), .notes p.h{font-weight:800;color:var(--c);margin-top:3mm}
.notes strong{color:var(--c)}.notes table{width:100%;border-collapse:collapse;font-size:9.4pt;margin:2mm 0}.notes td,.notes th{border:1px solid #d5e2db;padding:1mm 2mm}
.notes .callout,.notes div{margin:2mm 0;padding:2mm 3.5mm;border-radius:3mm;background:#fff6dc;border-left:2mm solid #f0b429;break-inside:avoid}
h3.q{color:var(--c);font-size:12pt;margin:5mm 0 2mm;display:flex;gap:2.5mm;align-items:center}h3.q i{display:inline-block;width:5mm;height:5mm;border-radius:2mm;background:var(--c)}
.qs{margin:0;padding:0;list-style:none;display:grid;gap:2mm;counter-reset:q}.qs>li{counter-increment:q;break-inside:avoid;padding:2mm 3.4mm;border-radius:3mm;background:#f2f7f4}
.qs>li>b:before{content:counter(q) ". "}.qs ol{margin:1mm 0 0;padding-left:7mm;list-style:upper-alpha;font-size:9.6pt}
.live{break-before:page;--c:#2f7dd1}.live .box{padding:3.5mm 5mm;border-radius:4mm;background:#0b1f18;color:#cfe6dc;margin:3mm 0;break-inside:avoid}.live .box b{color:#7dffd0}
.live ul{margin:2mm 0;padding-left:5mm}.live li{margin-bottom:1.4mm}
.ans{break-before:page;--c:#12998a}.ans h4{margin:3mm 0 1mm;font-family:Georgia,serif;color:var(--c);font-size:11.5pt}.ans ol{margin:0;padding-left:6mm;columns:2;font-size:9pt}.ans li{break-inside:avoid}
.cr2{font-size:7.5pt;color:#64766e;columns:2;margin-top:3mm}.cr2 p{margin:0 0 1mm;break-inside:avoid}
.mk{display:inline-block;width:4.6mm;height:4.6mm;border:1.8px solid var(--c);border-radius:1.4mm;vertical-align:middle;margin-right:2mm}
"""
LET = "ABCD"

def cfg_of(n):
    d = next(RE.glob(f"module-{n}-*")); h = (d / "guide-revision-guide/index.html").read_text(encoding="utf8")
    m = re.search(r"const cfg = (\{.*\});\nmountHub", h, re.S); return json.loads(m.group(1)), d.name
def data_of(n):
    s = (RE / "_hub/data" / f"m{n}.js").read_text(encoding="utf8"); return json.loads(s[s.index("{"):s.rindex("}") + 1])
def pth(p): return (RE / "module-x/guide-revision-guide" / p).resolve().as_uri() if False else (RE / "_hub" / "photos" / os.path.basename(p)).resolve().as_uri()
def strip(t): return re.sub(r"<[^>]+>", "", t)
def clean(hh):
    hh = re.sub(r"<p>\s*(SECTION|Lesson|Module Part)\s*\d+[^<]*</p>", "", hh, flags=re.I)
    return hh
def build(n):
    cfg, folder = cfg_of(n); data = data_of(n); a, b, c = cfg["theme"]
    hero = pth(cfg["hero"]["photo"]); lessons = data["lessons"]; bank = data["bank"]; lp = cfg["lessonPhotos"]
    cols = [a, b, c, "#8a4fc0", "#c43a52", "#12998a", "#c9791b", "#2f7dd1", "#16a06f", "#b5532f"]
    chips = "".join(f'<span style="--c:{cols[i % len(cols)]}">{i + 1}. {H.escape(re.sub(r"^\d+\.\s*", "", L["title"]))}</span>' for i, L in enumerate(lessons))
    parts = [f'''<section class="cover" style="--a:{a};--c:{c}"><div class="ph" style="background-image:url('{hero}')"></div><div class="sh"></div>
<div class="in"><div class="brand">Discovery&nbsp;Lab</div><div class="pill">Renewable Energy · {H.escape(cfg["kicker"].split(" · ")[0])}</div>
<h1>{H.escape(cfg["title"])}<br><em>Revision Guide</em></h1><p class="sub">{H.escape(re.sub(r"<[^>]+>", "", cfg["hero"]["lede"]))}</p><div class="chips">{chips}</div>
<div class="who"><div>Name:</div><div>Class:</div><div>Date:</div></div></div><div class="cr">Cover photo: {strip(cfg["hero"]["credit"])}</div></section>''']
    used_q = set(); keyrows = []
    for i, L in enumerate(lessons):
        col = cols[i % len(cols)]; title = re.sub(r"^\d+\.\s*", "", L["title"])
        phs = lp[i] if i < len(lp) else []; fig = ""
        if phs:
            fig = f'<figure class="fig"><img src="{pth(phs[0]["src"])}"><figcaption>{strip(phs[0]["credit"])}</figcaption></figure>'
        body = "".join(clean(lv["html"]) for lv in L["levels"])
        qs = [q for q in bank if q["lesson"] == i][:5]
        qh = ""; ak = []
        for q in qs:
            # fixed option order for print; put correct answer in a rotating slot so print copies are not all "A"
            opts = list(q["options"]); corr = opts.pop(q["a"]); slot = (len(keyrows) + len(ak) * 3) % (len(opts) + 1); opts.insert(slot, corr)
            qh += f'<li><b>{H.escape(q["q"])}</b><ol>' + "".join(f"<li>{H.escape(o)}</li>" for o in opts) + "</ol></li>"
            ak.append(f'<li>{LET[slot]}. {H.escape(corr)}. <i>{H.escape(q.get("why") or "")}</i></li>')
        keyrows.append((i + 1, title, ak))
        parts.append(f'''<section class="sec" style="--ca:{col}"><div class="band"><div class="num">{i + 1}</div><div><small>Lesson {i + 1}</small><h2>{H.escape(title)}</h2><p>{H.escape(L.get("sub") or "")}</p></div></div>
{fig}<div class="notes">{body}</div><h3 class="q"><i></i>Check yourself</h3><ol class="qs">{qh}</ol></section>''')
    labs = "".join(f"<li><b>{LAB_NAMES.get(x, x)}</b></li>" for x in cfg["labs"]) + (f'<li><b>{H.escape(cfg["sorter"]["title"])}</b> (3D sorting conveyor)</li>' if cfg.get("sorter") else "")
    url = f"morehumaned.com/discovery-lab/secondary/us-pathway/high-school/renewable-energy/{folder}/guide-revision-guide/"
    parts.append(f'''<section class="live"><div class="band" style="--c:#2f7dd1"><div class="num">3D</div><div><small>Go further</small><h2>Practise it live</h2><p>This guide is the paper version of the interactive Revision Hub.</p></div></div>
<div class="box"><b>Open the Revision Hub</b><br>{url}</div>
<h3 class="q" style="--c:#2f7dd1"><i></i>Inside the hub</h3><ul><li><b>Photo Lab:</b> tap the named part on real photographs.</li><li><b>3D labs:</b> {len(cfg["labs"]) + (1 if cfg.get("sorter") else 0)} simulations with missions:<ul>{labs}</ul></li>
<li><b>Mystery game:</b> a different 3D game each time, built from this module's questions.</li><li><b>Practice exam:</b> 20 questions drawn from a bank of {len(bank)}, with a "lessons to revise" report.</li><li><b>Badges and XP</b> for finishing everything.</li></ul>
<h3 class="q" style="--c:#2f7dd1"><i></i>Revision checklist</h3><ul style="list-style:none;padding:0">{"".join(f'<li><span class="mk"></span>I can explain Lesson {i + 1}: {H.escape(re.sub(r"^\\d+\\.\\s*", "", L["title"]))}</li>' for i, L in enumerate(lessons))}</ul></section>''')
    ans = "".join(f"<h4>Lesson {k}: {H.escape(t)}</h4><ol>{''.join(r)}</ol>" for k, t, r in keyrows)
    credits = "".join(f"<p>{x}</p>" for x in cfg["credits"])
    parts.append(f'<section class="ans"><div class="band" style="--c:#12998a"><div class="num">✔</div><div><small>Answer key</small><h2>Check your answers</h2><p>If one is hard, go back to the lesson.</p></div></div>{ans}<h3 class="q" style="--c:#12998a"><i></i>Photo credits</h3><div class="cr2">{credits}</div></section>')
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{H.escape(cfg["title"])} Revision Guide</title><style>{CSS}</style></head><body>{"".join(parts)}</body></html>', folder

def main():
    for n in [int(a) for a in sys.argv[1:]] or range(1, 7):
        h, folder = build(n); tmp = pathlib.Path(tempfile.gettempdir()) / f"dl-re-guide-{n}.html"; tmp.write_text(h, encoding="utf8")
        out = RE / folder / "guide-revision-guide" / f"module-{n}-study-guide.pdf"
        if out.exists(): out.unlink()
        subprocess.run([EDGE, "--headless=new", f"--user-data-dir={tempfile.mkdtemp(prefix='dl-edge-')}", "--no-first-run", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer", f"--print-to-pdf={out}", tmp.as_uri()], check=True, capture_output=True, timeout=180)
        for _ in range(80):
            if out.exists() and out.stat().st_size > 1000: break
            time.sleep(0.5)
        print(out.name, out.stat().st_size // 1024, "KB")
if __name__ == "__main__": main()
