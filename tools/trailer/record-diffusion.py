"""Diffusion and Osmosis Lab (Core Practical 4) trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-enzyme-temp.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8792/secondary/a-level-pathway/igcse-biology/module-practicals/sim-diffusion-osmosis-lab/activity.html"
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

async def cube(size, assist=True):
    await js("(s)=>document.querySelector(`.cc-panel [data-size='${s}']`).click()", size); await tick(250)
    await a("cut", 500)
    if assist: await a("assist", 150)
    await a("start", 300)

async def pot_setup(c):
    await js("(c)=>document.querySelector(`.cc-panel [data-c='${c}']`).click()", c); await tick(250)
    await a("cut", 500); await a("w0", 400); await a("in", 300)

async def pot_finish():
    await until("!!document.querySelector('.cc-panel [data-act=blot]:not([disabled])')", 150, 900)
    await a("blot", 300); await a("w1", 600)
    await js("""async()=>{for(const ch of [...document.querySelectorAll('.cc-panel [data-pc]')]){ch.click();if(document.querySelector('.cc-next'))return}}""")
    await tick(400)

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
        for i in range(200):   # wait in real time for the page to build; only nudge the virtual clock if it stalls
            if await js("!!document.querySelector('.rail__step') && !!window.THREE"): break
            await asyncio.sleep(0.3)
            if i > 20: await tick(33)
        await tick(4000)
        await rail(4, 2500)
        await js("document.querySelector('.et-goggles').click()"); await tick(300)
        await js("document.querySelector('[data-tab=run]').click()"); await tick(600)
        await cinema(True); await tick(800)
        CAP[0] = True
        mark("whole"); await orbit(-240, 30, 4200); await wheel(-100, 3)
        await js("document.querySelector('[data-cam=agar]').click()"); await tick(2000)
        mark("agar")
        await cinema(False); CAP[0] = False
        await js("document.querySelector('[data-cam=agar]').click()")
        await js("(s)=>document.querySelector(`.cc-panel [data-size='${s}']`).click()", 3); await tick(250)
        await a("cut", 500); await a("assist", 150)
        await cinema(True); CAP[0] = True
        await a("start", 300); mark("acid")
        await tick(2800); await orbit(120, 15, 1500)
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        await until("!!document.querySelector('.cc-next')", 150, 900)
        await tick(600)
        await cinema(False); CAP[0] = False
        for sz in (1, 2):
            await nxt_btn(); await cube(sz)
            await until("!!document.querySelector('.cc-next')", 150, 900)
        await nxt_btn()
        await js("document.querySelector('[data-st=pot]').click()"); await tick(400)
        await js("(c)=>document.querySelector(`.cc-panel [data-c='${c}']`).click()", 1); await tick(250)
        await a("cut", 500); await a("w0", 400)
        await cinema(True); CAP[0] = True
        await js("document.querySelector('[data-cam=potato]').click()"); await tick(900)
        await a("in", 300); mark("potato")
        await tick(1800); await orbit(-140, 20, 1500)
        await cinema(False); CAP[0] = False
        await pot_finish()
        for c in (0, 0.2, 0.4, 0.6):
            await nxt_btn(); await pot_setup(c); await pot_finish()
        await js("document.querySelector('[data-tab=graph]').click()"); await tick(500)
        await js("document.querySelector('.cc-panel canvas').scrollIntoView({block:'start'})"); CAP[0] = True; await tick(500)
        mark("graph")
        await js("""()=>{for(const b of document.querySelectorAll('.cc-panel [data-pc]')) b.click()}"""); await tick(500)
        await js("document.querySelector('.cc-panel [data-sv=\"3 : 1\"]').click()"); await tick(500)
        await js("""()=>{for(const b of document.querySelectorAll('.cc-panel [data-pp]')) b.click()}"""); await tick(500)
        await js("document.querySelectorAll('.cc-panel canvas')[1].scrollIntoView({block:'center'})"); await tick(300)
        await js("document.querySelector('.cc-panel [data-curve]').click()"); await tick(1800)
        await js("document.querySelector('.cc-panel [data-iso=a]').click()"); await tick(1800)
        mark("curve"); await tick(1000)
        await rail(8, 1200)
        mark("quiz")
        for nm in ("kc5", "kc6", "kc7", "kc8"):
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
