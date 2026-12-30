"""lab-kit trailer recorder (usage: record-lk-lab.py <workdir> <en|es> <lab>), frame-exact (virtual clock, see record-food-tests.py).
Writes <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64, functools, threading, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lk_trailers import LABS
LAB = LABS[sys.argv[3]]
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
    await PG.evaluate(f"(()=>{{window.__adv&&window.__adv({DT});document.querySelectorAll('iframe').forEach(f=>{{f.contentWindow&&f.contentWindow.__adv&&f.contentWindow.__adv({DT})}})}})()")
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
      st.textContent='.tr-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;z-index:2147483000!important;background:#06101f}.tr-full canvas{width:100%!important;height:100%!important}.tr-clear{transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.dl-unlock,.recfab,.dl-toast-host,[class^=a11y],[id^=a11y],[class^=dl-a11y],[id^=dl-a11y]{display:none!important}.site-head{visibility:hidden!important}';
      document.head.append(st);}
      document.querySelectorAll('.tr-full').forEach(e=>e.classList.remove('tr-full'));
      if(!on)return; const el=document.querySelector('.lk-view')||document.querySelector('#lab-root iframe'); el.classList.add('tr-full'); for(let p=el.parentElement;p;p=p.parentElement)p.classList.add('tr-clear'); window.dispatchEvent(new Event('resize'));}""", on)
    await tick(500)

async def solve(n, gap):
    for _ in range(n):
        ok = await js(r"""()=>{const q=document.querySelector('.ls-panel .ls-opt[data-r="1"]:not(:disabled)');if(q){q.click();return true}
          const c=document.querySelector('.ls-panel .ls-card[data-k]');if(c&&c.querySelector('small')){const b=document.querySelector('.ls-panel .ls-bin[data-b="'+c.dataset.k+'"]');if(b&&b.offsetParent!==null){b.click();return true}}return false}""")
        if not ok: break
        await tick(gap)


HELP = r"""window.c=(en,es)=>{const w=localStorage.getItem('dl-lang')==='es'?es:en;const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===w);if(!b){console.log('MISS '+w);return}b.click()};
window.rng=(i,v)=>{const e=document.querySelectorAll('.lk input[type=range]')[i];if(e){e.value=v;e.dispatchEvent(new Event('input'))}};
window.keys=s=>[...s].forEach((k,n)=>setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})),n*220));
window.spec=i=>{const rows=document.querySelectorAll('.lk-dock .lk-btn');rows[i]&&rows[i].click()};
window.ladder=()=>{const en=['Organelle','Cell','Tissue','Organ','Organ system','Organism'],es=['Orgánulo','Célula','Tejido','Órgano','Sistema de órganos','Organismo'];en.forEach((e,n)=>setTimeout(()=>window.c(e,es[n]),300+n*330))};
"""

async def act(a):
    if isinstance(a, (int, float)): await tick(a)
    elif isinstance(a, tuple): await orbit(a[1], a[2], a[3])
    else: await js("(s)=>{(0,eval)(s)}", a); await tick(260)

async def stage(n):
    await js("(n)=>{const b=[...document.querySelectorAll('button')].find(b=>new RegExp('^'+n+'[^0-9]').test(b.textContent.trim()));b&&b.click()}", n); await tick(900)

async def main():
    global PG, CDP
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    cfg = json.load(open(os.path.join(ROOT, SIM, "config.json"), encoding="utf-8"))
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"window.__trailer=true;localStorage.setItem('dl-lang','{LANG}');" + CLOCK + HELP)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(f"http://127.0.0.1:{srv.server_port}/{SIM}/activity.html", wait_until="domcontentloaded", timeout=60000)
        PG.on("dialog", lambda d: asyncio.ensure_future(d.accept()))  # assessed Labs confirm before submitting
        await tick(3000)
        for _ in range(600):
            if await js("(full)=>!!document.querySelector(full?'#student-name':'.lk-view, #lab-root iframe')", LAB["full"]): break
            await asyncio.sleep(0.1); await frame()
        await tick(1000)
        PG.on("console", lambda m: print(m.text, flush=True) if m.text.startswith("MISS") else None)
        if LAB["full"]: await stage(5)
        for i, (_, _, acts) in enumerate(LAB["seg"]):
            await cinema(True)
            CAP[0] = True; mark(f"m{i+1}")
            for a in acts: await act(a)
            await tick(600)
            CAP[0] = False
        await cinema(False)
        # quiz: answer every question correctly from config
        if LAB["full"]: await stage(9)
        await js("()=>{const r=document.querySelector('input[type=radio]');r&&(r.closest('.card')||r.closest('fieldset')||r).scrollIntoView({block:'start'})}"); await tick(500)
        CAP[0] = True; mark("quiz")
        for q in cfg["knowledgeCheck"]:
            ans = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
            for v in ans:
                y = await js("([n,v])=>{const e=document.querySelector(`input[name=\"${n}\"][value=\"${v}\"]`)||[...document.querySelectorAll('input')].find(x=>x.name.includes(n)&&x.value===v);if(!e)return null;window.__e=e;return (e.closest('label')||e).getBoundingClientRect().top-innerHeight*0.55}", [q["id"], v])
                if y is None: print("miss", q["id"], flush=True); continue
                for k in range(6): await js("(d)=>scrollBy(0,d)", y / 6); await frame()
                await js("window.__e.click()"); await tick(200)
        await click(L("Check my answers", "Comprobar"), 300); mark("check"); await tick(1500 if not LAB["full"] else 4500); CAP[0] = False
        await js("document.querySelectorAll('.dl-unlock').forEach(e=>e.remove())")
        if LAB["full"]: await stage(10)
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.fill("#student-name", "Alex Rivera"); await tick(300)
        got = []
        PG.on("download", lambda d: got.append(d))
        await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>/Generate Learning|Generar/i.test(b.textContent))||document.querySelector('#student-name').closest('.card').querySelector('.btn--signal');b.click()}")
        for _ in range(300):
            if got: break
            await frame()
        if not got: raise SystemExit("no PDF downloaded")
        await got[0].save_as(os.path.join(OUT, "evidence.pdf"))
        mark("pdf"); marks.append(("end", round(N[0] / FPS + 3, 3)))
        CAP[0] = True
        try: await tick(2500)
        except Exception as e: print("tail skipped:", str(e)[:80], flush=True)  # submitting can reload the page
        open(os.path.join(OUT, "marks.txt"), "w").write("\n".join(f"{n} {t}" for n, t in marks))
        await b.close()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", os.path.join(OUT, "raw.mp4")], check=True)
    print("frames", N[0], flush=True)
    os._exit(0)

asyncio.run(main())
