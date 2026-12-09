"""Food Tests Lab trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-food-tests.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/igcse-biology/module-practicals/sim-food-tests-lab/activity.html"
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

async def act(a, wait=900):
    await js("(a)=>document.querySelector(`.ft-steps [data-act=${a}]`).click()", a); await tick(wait)

async def tab(t, food):
    await js("(t)=>document.querySelector(`[data-tab=${t}]`).click()", t); await tick(400)
    await js("(f)=>document.querySelector(`.cc-panel [data-food=${f}]`).click()", food); await tick(1200)

async def decide(col):
    await js("(c)=>document.querySelector(`[data-col='${c}']`).click()", col); await tick(400)
    await js("()=>document.querySelector(`[data-yn='1']`).click()"); await tick(1200)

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
        await js("document.querySelector('.ft-goggles').click()"); await tick(300)
        await tab("starch", "bread")
        await cinema(True); await tick(1200)
        CAP[0] = True
        # ---- starch ----
        mark("whole"); await orbit(-300, 30, 5000); await wheel(-100, 5)
        await act("sample", 1200); await act("drop", 1300); await act("drop", 1000)
        mark("starch"); await orbit(140, 10, 3000); await wheel(100, 5)
        await cinema(False); await decide(1)
        # ---- glucose ----
        await tab("glucose", "juice")
        await act("pourS", 900); await act("pourR", 900)
        await js("document.querySelector('[data-tset=\"80\"]').click()"); await tick(300)
        await cinema(True)
        mark("bath"); await orbit(220, 60, 5000)
        for _ in range(400):
            if await js("!document.querySelector('.ft-steps [data-act=heat]').disabled"): break
            await orbit(40, 0, 300)
        await act("heat", 200); await wheel(-100, 5)
        mark("heat"); await orbit(-200, -40, 6000); await orbit(160, 30, 5000)
        mark("brick"); await orbit(100, 0, 3000); await wheel(100, 5)
        await cinema(False); await decide(3)
        # ---- protein ----
        await tab("protein", "milk")
        await act("pourS", 800); await act("pourR", 800)
        await cinema(True); await wheel(-100, 4)
        await act("swirl", 200)
        mark("biuret"); await orbit(240, 30, 5000); await wheel(100, 4)
        await cinema(False); await decide(1)
        # ---- lipid ----
        await tab("lipid", "oil")
        await act("pourS", 700)
        await cinema(True); await wheel(-100, 4)
        mark("shake")
        for _ in range(4): await act("shake", 900)
        await act("shakeDone", 500); await act("pourR", 300)
        mark("emulsion"); await orbit(-220, 50, 5000); await wheel(100, 4)
        await cinema(False); await decide(1)
        await js("document.querySelector('.ft-gridwrap').scrollIntoView({block:'center'})"); await tick(400)
        mark("table"); await tick(2500)
        # ---- quiz ----
        await rail(8, 1200)
        mark("quiz")
        for nm, v in [("kc1", "a"), ("kc3", "b"), ("kc4", "a"), ("kc4", "b")]:
            target = await js("(nm)=>{const e=document.querySelector(`input[name^='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for _ in range(18): await js(f"window.scrollBy(0,{target/18})"); await frame()
            await js("([nm,v])=>{const i=document.querySelector(`input[name^='${nm}'][value='${v}']`);i&&(i.closest('label')||i).click()}", [nm, v]); await tick(500)
        await click("Comprobar mis" if ES else "Check my answers", 300)
        mark("check"); await tick(2200)
        await js("document.querySelector('.dl-unlock [data-u=go]')?.click()"); await tick(1200)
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
