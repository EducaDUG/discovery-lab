"""Cell Voyager trailer recorder, frame-exact (virtual clock, see record-food-tests.py).
usage: python record-cell-voyager.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64, functools, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SIM = "secondary/us-pathway/junior-high/usdp-junior-high-life-science-6/term-1/module-6-cell/sim-cell-voyager"
OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else "en"; ES = LANG == "es"
class Q(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json"}
    def log_message(self, *a): pass
FPS = 30; DT = 1000 / FPS
FR = os.path.join(OUT, "frames"); os.makedirs(FR, exist_ok=True)
N = [0]; marks = []; PG = None; CDP = None; CAP = [False]

CLOCK = r"""(()=>{let now=0;const t0=Date.now();const q=[];let id=1;let raf=[];
performance.now=()=>now;Date.now=()=>t0+now;
const add=(f,d,a,iv)=>{const i=id++;q.push({i,t:now+Math.max(iv?1:0,+d||0),f,a,iv:iv?Math.max(1,+d||0):0});return i};
window.setTimeout=(f,d,...a)=>add(f,d,a,false);window.setInterval=(f,d,...a)=>add(f,d,a,true);
window.clearTimeout=window.clearInterval=i=>{const k=q.findIndex(x=>x.i===i);if(k>=0)q.splice(k,1)};
window.requestAnimationFrame=f=>{const i=id++;raf.push({i,f});return i};
window.cancelAnimationFrame=i=>{raf=raf.filter(x=>x.i!==i)};
window.__adv=(ms)=>{const end=now+ms;for(let g=0;g<5000;g++){let n=null;for(const x of q)if(x.t<=end&&(!n||x.t<n.t))n=x;if(!n)break;now=n.t;
 if(n.iv)n.t+=n.iv;else q.splice(q.indexOf(n),1);try{typeof n.f==='function'?n.f(...n.a):(0,eval)(n.f)}catch(e){console.error(e)}}
 now=end;const r=raf;raf=[];r.forEach(x=>{try{x.f(now)}catch(e){console.error(e)}})};
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}::-webkit-scrollbar{display:none}';document.head.append(s)});
})();"""

async def frame():
    await PG.evaluate(f"window.__adv&&window.__adv({DT})")
    if CAP[0]:
        r = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92})
        open(os.path.join(FR, f"{N[0]:06d}.jpg"), "wb").write(base64.b64decode(r["data"])); N[0] += 1
    else:
        await asyncio.sleep(0.01)

async def tick(ms):
    for _ in range(max(1, round(ms / DT))): await frame()

def mark(name):
    marks.append((name, round(N[0] / FPS, 3))); print(name, marks[-1][1], flush=True)

async def js(code, arg=None):
    return await PG.evaluate(code, arg)

async def click(text, wait=1500):
    ok = await js(r"""(t)=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true}""", text)
    if not ok: print("miss", text, flush=True)
    await tick(wait)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()


async def cinema(n, sel=".cyc-stage"):
    """pin one station's picture to the whole frame (n=None to restore)"""
    await js(r"""([n,sel])=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;z-index:2147483000!important;background:#06101f}.tr-full canvas{object-fit:contain;width:100%!important;height:100%!important}.tr-clear{transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-full .cyc-hint-drag{display:none}.dl-unlock,.recfab,.dl-toast-host{display:none!important}.site-head{visibility:hidden!important}';
      document.head.append(st);}
      document.querySelectorAll('.tr-full').forEach(e=>e.classList.remove('tr-full'));
      if(n===null)return; const el=document.querySelectorAll('.cyc-station')[n].querySelector(sel); el.scrollIntoView({block:'center'}); el.classList.add('tr-full');
      for(let p=el.parentElement;p;p=p.parentElement)p.classList.add('tr-clear');}""", [n, sel])
    await tick(500)

async def chip(n, text, wait=700):
    ok = await js("([n,t])=>{const b=[...document.querySelectorAll('.cyc-station')[n].querySelectorAll('button')].find(b=>b.textContent.trim()===t);if(!b)return false;b.click();return true}", [n, text])
    if not ok: print("miss", text, flush=True)
    await tick(wait)

async def slide(n, i, a, b, ms):
    steps = max(2, round(ms / DT))
    for k in range(steps + 1):
        await js("([n,i,v])=>{const e=document.querySelectorAll('.cyc-station')[n].querySelectorAll('input[type=range]')[i];e.value=v;e.dispatchEvent(new Event('input'))}", [n, i, round(a + (b - a) * k / steps)])
        await frame()

def L(en, es): return es if ES else en

async def main():
    global PG, CDP
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(f"http://127.0.0.1:{srv.server_port}/{SIM}/activity.html", wait_until="domcontentloaded", timeout=60000)
        await tick(3000)
        await js("document.querySelectorAll('.rail__step')[4].click()"); await tick(2500)
        # 1 microscope
        await chip(0, L("Cheek cells", "Células de la mejilla"), 100); await cinema(0)
        CAP[0] = True; mark("scope")
        await slide(0, 0, 10, 70, 2600); await tick(500); await slide(0, 1, 1, 3, 1400); await tick(500)
        CAP[0] = False
        # 2 cell city
        await cinema(1); await tick(600)
        CAP[0] = True; mark("cell"); await orbit(260, 30, 1600)
        for x in [("Cell wall", "Pared celular"), ("Chloroplasts", "Cloroplastos"), ("Central vacuole", "Vacuola central")]:
            await chip(1, L("Add: " + x[0], "Añadir: " + x[1]), 700)
        await orbit(-320, -60, 2000); CAP[0] = False
        # 3 body
        await cinema(2); await tick(400)
        CAP[0] = True; mark("organ")
        for x in [("Tissue", "Tejido"), ("Organ", "Órgano"), ("Organ system", "Sistema de órganos"), ("Organism", "Organismo")]:
            await chip(2, L("Add: " + x[0], "Añadir: " + x[1]), 1100)
        await tick(600); CAP[0] = False
        # 4 division
        await cinema(3); await chip(3, L("Copy the DNA", "Copiar el ADN"), 600)
        CAP[0] = True; mark("meta"); await slide(3, 0, 1, 5, 4200); await tick(900); CAP[0] = False
        await chip(3, L("Fertilisation", "Fecundación"), 800)
        CAP[0] = True; mark("zygote"); await slide(3, 0, 0, 3, 3200); await tick(1100); CAP[0] = False
        await cinema(None)
        for x in [("Nucleus", "Núcleo"), ("Ribosomes", "Ribosomas"), ("Mitochondria", "Mitocondrias")]:
            await chip(1, L(*x), 200); await chip(1, L("Lock it in", "Fijar lectura"), 300)
        await js("document.querySelector('[data-game-play]').click()"); await tick(400)
        await js("()=>{const el=document.querySelector('.cv-city');el.scrollIntoView({block:'center'});el.classList.add('tr-full');for(let p=el.parentElement;p;p=p.parentElement)p.classList.add('tr-clear')}"); await tick(500)
        CAP[0] = True; mark("game")
        for k in "1212342134213455621":
            await PG.keyboard.press(k); await tick(300)
        CAP[0] = False; await cinema(None)
        # quiz
        await js("document.querySelectorAll('.rail__step')[8].click()"); await tick(1500)
        await js("()=>{const s=[...document.querySelectorAll('section')].find(x=>!x.hidden);s.scrollIntoView({block:'start'})}"); await tick(300)
        CAP[0] = True; mark("quiz")
        for i in range(7):
            y = await js("()=>{const r=[...document.querySelectorAll('input[type=radio]')].filter(r=>r.offsetParent&&!r.disabled&&r.value==='a'&&/^[a-e][0-9]-/.test(r.name));const e=r[r.length-1];return e?(e.closest('label')||e).getBoundingClientRect().top-innerHeight*0.55:null}")
            if y is None: break
            for k in range(10): await js("(d)=>scrollBy(0,d)", y / 10); await frame()
            await js("()=>{const r=[...document.querySelectorAll('input[type=radio]')].filter(r=>r.offsetParent&&!r.disabled&&r.value==='a'&&/^[a-e][0-9]-/.test(r.name));const e=r[r.length-1];e&&e.click()}"); await tick(250)
            await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/next question|siguiente pregunta/i.test(b.textContent));b&&b.click()}"); await tick(250)
        await click(L("Check my answers", "Comprobar mis"), 300); mark("check"); await tick(1500); CAP[0] = False
        await js("document.querySelectorAll('.rail__step')[9].click()"); await tick(1200)
        await js("document.querySelectorAll('.dl-unlock').forEach(e=>e.remove())")
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.fill("#student-name", "Alex Rivera"); await tick(300)
        got = []
        PG.on("download", lambda d: got.append(d))
        await click(L("Generate Learning Evidence", "Generar evidencia"), 300)
        for _ in range(300):
            if got: break
            await frame()
        if not got: raise SystemExit("no PDF downloaded")
        await got[0].save_as(os.path.join(OUT, "evidence.pdf"))
        mark("pdf"); mark_t = N[0] / FPS; marks.append(("end", round(mark_t + 3, 3)))
        CAP[0] = True; await tick(2500)
        open(os.path.join(OUT, "marks.txt"), "w").write("\n".join(f"{n} {t}" for n, t in marks))
        await b.close()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", os.path.join(OUT, "raw.mp4")], check=True)
    print("frames", N[0], flush=True)
    os._exit(0)

asyncio.run(main())
