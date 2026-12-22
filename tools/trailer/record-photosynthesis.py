"""Photosynthesis Lab (Core Practical 5) trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-photosynthesis.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8792/secondary/a-level-pathway/igcse-biology/module-practicals/sim-photosynthesis-lab/activity.html"
OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else "en"; ES = LANG == "es"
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
        await asyncio.sleep(0.004)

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

async def cinema(on):
    await js("document.querySelector('.cc-view').scrollIntoView({block:'center'})")
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .cc-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;aspect-ratio:auto!important;max-height:none!important}.tr-cine .cc-stage3d{height:100vh!important;width:100vw!important;aspect-ratio:auto!important}.tr-cine *:has(.cc-view){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine header,.tr-cine .recfab,.tr-cine .a11y-fab,.tr-cine [class*=records],.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host,.tr-cine .cc-photo,.tr-cine .cc-view>*:not(.cc-stage3d){visibility:hidden!important}';
      document.head.append(st);}document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await tick(400)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()

async def wheel(dy, n=5, gap=200):
    await PG.mouse.move(640, 360)
    for _ in range(n): await PG.mouse.wheel(0, dy); await tick(gap)

async def rail(i, wait=1500):
    await js("(i)=>{document.querySelectorAll('.rail__step')[i].click();scrollTo(0,0)}", i); await tick(wait)

async def a(act, wait=400):
    await js("(a)=>document.querySelector(`.cc-panel [data-act=${a}]`).click()", act); await tick(wait)

async def until(expr, step=200, cap=900):
    for _ in range(cap):
        if await js(expr): return True
        await tick(step)
    print("timeout", expr[:60], flush=True); return False

PAT = {"light": "Blue-black all over", "dark": "Orange-brown", "stencil": "Blue-black only in the star", "soda": "Orange-brown", "vari": "Blue-black in the green"}
PATES = {"light": "Azul-negro por todas", "dark": "Marrón anaranjado", "stencil": "Azul-negro solo en la estrella", "soda": "Marrón anaranjado", "vari": "Azul-negro en el centro"}
async def starch(cond, cam=False):
    await js("(c)=>document.querySelector(`[data-cond=${c}]`).click()", cond); await tick(250)
    for act in ("pick", "kill", "flameoff", "ethanol", "rinse", "iodine"):
        await until(f"!!document.querySelector('.cc-panel [data-act={act}]:not([disabled])')", 150, 900)
        await a(act, 300)
        if cam and act == "kill": await tick(1800)
    await tick(1500)
    p = (PATES if ES else PAT)[cond]
    await js("(p)=>{const b=[...document.querySelectorAll('[data-pat]')].find(b=>b.textContent.startsWith(p));b&&b.click()}", p); await tick(600)

async def weed(d, cap=False):
    await js("(d)=>document.querySelector(`.cc-panel [data-d='${d}']`).click()", d); await tick(250)
    await a("assist", 150); await a("settle", 250); await a("start", 300)
    if cap:
        await tick(4500); await orbit(-80, 10, 1200)
    await until("!!document.querySelector('.cc-next')", 200, 900)

async def nxt_btn():
    await js("()=>{const n=document.querySelector('.cc-next');n&&n.click()}"); await tick(300)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(4000)
        await rail(4, 2500)
        await js("document.querySelector('.et-goggles').click()"); await tick(300)
        await js("document.querySelector('[data-tab=run]').click()"); await tick(600)
        await cinema(True); await tick(800)
        CAP[0] = True
        mark("whole"); await orbit(-240, 30, 4200); await wheel(-100, 3)
        await js("document.querySelector('[data-cam=starch]').click()"); await tick(1500)
        mark("starch")
        await starch("vari", cam=True)
        mark("iodine")
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        await tick(2200); await orbit(100, 15, 1500)
        CAP[0] = False
        await cinema(False)
        for c in ("light", "dark", "stencil", "soda"):
            await nxt_btn(); await starch(c)
        await nxt_btn()
        await js("document.querySelector('[data-st=weed]').click()"); await tick(400)
        await cinema(True)
        await js("document.querySelector('[data-cam=weed]').click()"); await tick(900)
        CAP[0] = True; mark("weed")
        await weed(10, cap=True)
        CAP[0] = False
        await cinema(False)
        for d in (20, 30, 40, 50):
            await nxt_btn(); await weed(d)
        await js("document.querySelector('[data-tab=graph]').click()"); await tick(500)
        await js("document.querySelector('.cc-panel canvas').scrollIntoView({block:'start'})"); CAP[0] = True; await tick(500)
        mark("graph")
        await js("""async()=>{for(const b of document.querySelectorAll('.cc-panel [data-pd]')) b.click()}"""); await tick(900)
        await js("document.querySelector('.cc-panel [data-curve]').click()"); await tick(1800)
        await js("document.querySelector('.cc-panel [data-inv=a]').click()"); await tick(1500)
        await js("""()=>{const W={light:0,dark:1,stencil:1,vari:2,soda:3};for(const r of document.querySelectorAll('.et-var[data-c]')){const m=r.querySelectorAll('[data-m]')[W[r.dataset.c]];m&&m.click()}}"""); await tick(1500)
        mark("curve"); await tick(800)
        await rail(8, 1200)
        mark("quiz")
        for nm in ("kc1", "kc2", "kc3", "kc4"):
            target = await js("(nm)=>{const e=document.querySelector(`input[name^='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for _ in range(18): await js(f"window.scrollBy(0,{target/18})"); await frame()
            await js("(nm)=>{const i=document.querySelector(`input[name^='${nm}'][value='a']`);i&&(i.closest('label')||i).click()}", nm); await tick(500)
        await click("Comprobar mis" if ES else "Check my answers", 300)
        mark("check"); await tick(2200)
        CAP[0] = False
        await rail(9, 1500)
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.focus("#student-name"); await PG.keyboard.type("Alex Rivera"); await tick(300)
        async with PG.expect_download(timeout=120000) as dl:
            await js(r"""(t)=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));b.click()}""", "Generar evidencia" if ES else "Generate Learning Evidence")
            for _ in range(600):
                await frame()
                if dl.is_done(): break
        d = await dl.value; await d.save_as(OUT + "/evidence.pdf")
        CAP[0] = True; mark("pdf"); await tick(300); mark("end"); await tick(300)
        await ctx.close(); await b.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
