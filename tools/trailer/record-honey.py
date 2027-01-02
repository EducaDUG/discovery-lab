"""Honey Valley trailer recorder (usage: record-honey.py <workdir> <en|es>), frame-exact (virtual clock, see record-food-tests.py).
Writes <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64, functools, threading, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ls6_trailers import LABS
LAB = LABS["honey"]
SIM = LAB["path"]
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


def L(en, es): return es if ES else en

async def cinema(on):
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;z-index:2147483000!important;background:#06101f}.tr-full canvas{width:100%!important;height:100%!important}.tr-clear{transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.dl-unlock,.recfab,.dl-toast-host,[class^=a11y],[id^=a11y],[class^=dl-a11y],[id^=dl-a11y],.gk-mute{display:none!important}.site-head{visibility:hidden!important}';
      document.head.append(st);}
      document.querySelectorAll('.tr-full').forEach(e=>e.classList.remove('tr-full'));
      if(!on)return; const el=document.querySelector('.hv-stage'); el.classList.add('tr-full'); Object.defineProperty(el,'offsetParent',{configurable:true,get:()=>document.body}); for(let p=el.parentElement;p;p=p.parentElement)p.classList.add('tr-clear'); window.dispatchEvent(new Event('resize'));}""", on)
    await tick(500)

async def solve(n, gap):
    for _ in range(n):
        ok = await js(r"""()=>{const q=document.querySelector('.ls-panel .ls-opt[data-r="1"]:not(:disabled)');if(q){q.click();return true}
          const c=document.querySelector('.ls-panel .ls-card[data-k]');if(c&&c.querySelector('small')){const b=document.querySelector('.ls-panel .ls-bin[data-b="'+c.dataset.k+'"]');if(b&&b.offsetParent!==null){b.click();return true}}return false}""")
        if not ok: break
        await tick(gap)

async def act(a):
    kind = a[0]
    if kind == "w": await tick(a[1])
    elif kind == "solve": await solve(a[1], a[2])
    elif kind == "txt":
        ok = await js(r"""(t)=>{const w=t.split('|');const b=[...document.querySelectorAll('.ls-panel button')].find(b=>!b.disabled&&w.some(x=>b.textContent.trim().startsWith(x)));if(!b)return false;b.click();return true}""", a[1])
        if not ok: print("miss", a[1], flush=True)
        await tick(a[2])
    elif kind == "sl":
        _, i, v0, v1, ms = a; steps = max(2, round(ms / DT))
        for k in range(steps + 1):
            await js("([i,v])=>{const e=document.querySelectorAll('.ls-panel input[type=range]')[i];if(e){e.value=v;e.dispatchEvent(new Event('input'))}}", [i, round(v0 + (v1 - v0) * k / steps)])
            await frame()
    elif kind == "sel":
        ok = await js("(q)=>{const b=document.querySelector(q);if(!b)return false;b.click();return true}", a[1])
        if not ok: print("miss", a[1], flush=True)
        await tick(a[2])
    elif kind == "orbit":
        _, dx, dy, ms = a
        await orbit(dx, dy, ms)

async def main():
    global PG, CDP
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    cfg = json.load(open(os.path.join(ROOT, SIM, "config.json"), encoding="utf-8"))
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"window.__trailer=true;localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(f"http://127.0.0.1:{srv.server_port}/{SIM}/activity.html", wait_until="domcontentloaded", timeout=60000)
        await tick(3000)
        async def sel(q, ms):
            ok = await js("(q)=>{const b=document.querySelector(q);if(!b)return false;b.click();return true}", q)
            if not ok: print("miss", q, flush=True)
            await tick(ms)
        async def nth(q, i, ms):
            await js("([q,i])=>{const b=document.querySelectorAll(q)[i];if(b)b.click()}", [q, i]); await tick(ms)
        async def setv(q, v, ev="input"):
            await js("([q,v,ev])=>{const e=document.querySelector(q);if(e){e.value=v;e.dispatchEvent(new Event(ev))}}", [q, v, ev]); await frame()
        async def station(tab, m):
            await cinema(False); await sel(f'.hv-tab[data-id="{tab}"]', 1200); await cinema(True)
            CAP[0] = True; mark(m)
        for _ in range(100):
            if await js("()=>document.querySelectorAll('.rail__step').length"): break
            await asyncio.sleep(0.3); await tick(500)
        await sel('.rail__step[data-stage="investigate"]', 1500)
        await station("hive", "m1")
        await orbit(160, 0, 1000); await click(L("Puff the smoker", "Echar humo"), 1200)
        for i in (0, 1, 3, 5): await nth(".hv-grid .hv-card", i, 900)
        await orbit(-220, 20, 1200); CAP[0] = False
        await click(L("Finish the harvest", "Terminar la cosecha"), 500)
        await station("extract", "m2")
        for _ in range(6): await click(L("Slice", "Cortar"), 260)
        for k in range(21): await setv("#hv-rpm", 4 * k)
        await tick(7200)
        await click(L("Strain it", "Colar"), 900); await click(L("Pour", "Verter"), 3400); await click(L("Stop", "Parar"), 700)
        await click(L("Seal the jar", "Cerrar el frasco"), 1500); CAP[0] = False
        await station("valley", "m3")
        for k in range(1, 5):
            await setv("#hv-plots", 1 + k)
        await setv("#hv-plots", 5, "change"); await tick(900)
        await setv("#hv-nests", 5); await setv("#hv-nests", 5, "change"); await tick(900)
        await click(L("Run the season", "Jugar la temporada"), 2200); await orbit(240, 0, 1400)
        CAP[0] = False
        await station("stall", "m4")
        await tick(900); await click(L("Open the stall", "Abrir el puesto"), 6800); await orbit(150, 0, 900)
        CAP[0] = False
        await cinema(False)
        await sel('.rail__step[data-stage="check"]', 1200)
        await js("()=>document.querySelector('#stage-check').scrollIntoView({block:'start'})"); await tick(500)
        CAP[0] = True; mark("quiz")
        for n in range(12):
            y = await js("()=>{const e=[...document.querySelectorAll('#stage-check input[value=a]')].find(e=>e.offsetParent&&!e.checked);if(!e)return null;window.__e=e;return e.closest('label').getBoundingClientRect().top-innerHeight*0.55}")
            if y is not None:
                for k in range(6): await js("(d)=>scrollBy(0,d)", y / 6); await frame()
                await js("window.__e.click()"); await tick(450)
            more = await js("()=>{if(document.querySelector('#kc-result'))return false;const b=[...document.querySelectorAll('#stage-check button.btn')].find(b=>b.offsetParent&&!b.disabled);if(!b)return false;b.click();return true}")
            await tick(500)
            if not more: break
        await js("()=>{const r=document.querySelector('#kc-result');const b=r&&r.previousElementSibling.querySelector('button');if(b)b.click()}"); await tick(300); mark("check")
        await js("document.querySelectorAll('.dl-unlock').forEach(e=>e.remove())")
        await sel('.rail__step[data-stage="evidence"]', 900)
        PG.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.fill("#student-name", "Alex Rivera"); await tick(300)
        got = []
        PG.on("download", lambda d: got.append(d))
        await js("document.querySelector('#stage-evidence .btn--lg.btn--signal').click()")
        for _ in range(300):
            if got: break
            await frame()
        if not got: raise SystemExit("no PDF downloaded")
        await got[0].save_as(os.path.join(OUT, "evidence.pdf"))
        mark("pdf"); marks.append(("end", round(N[0] / FPS + 3, 3)))
        CAP[0] = True; await tick(2500)
        open(os.path.join(OUT, "marks.txt"), "w").write("\n".join(f"{n} {t}" for n, t in marks))
        await b.close()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", os.path.join(OUT, "raw.mp4")], check=True)
    print("frames", N[0], flush=True)
    os._exit(0)

asyncio.run(main())
