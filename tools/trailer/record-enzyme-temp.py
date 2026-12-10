"""Enzyme Temperature Lab (Core Practical 2) trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-enzyme-temp.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/igcse-biology/module-practicals/sim-enzyme-temperature-lab/activity.html"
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
    print("timeout", expr[:60], "|", await js("()=>(document.querySelector('.cc-fb')||{}).textContent+' T='+(document.querySelector('[data-r=T]')||{}).value+' dis='+[...document.querySelectorAll('.cc-panel [data-act]')].map(b=>b.dataset.act+(b.disabled?'-':'+')).join(',')"), flush=True); return False

async def setT(T):
    await js("(T)=>{const t=document.querySelector('[data-r=T]');t.value=T;t.dispatchEvent(new Event('input'))}", T); await tick(200)

async def prep(T, ctrl=False, cine=False, iv="1"):
    """bath to T, tubes in, wait 10 minutes, iodine in wells, starch alone, mix"""
    await setT(T)
    if ctrl: await a("ctrl", 200)
    for _ in range(4):
        await a("bath", 200)
        if await until("/(The bath is at|El ba.o est. a)/.test(document.querySelector('.cc-fb').textContent)", 200, 120): break
    if cine: mark("bath"); await orbit(200, 40, 3500)
    await a("tubes", 1400)
    await a("wait", 200)
    await until("/(now at the test|ya est.n a la temperatura)/.test(document.querySelector('.cc-fb').textContent)", 200, 1200)
    await a("iodine", 200); await until("!document.querySelector('[data-act=starch0]').disabled")
    await a("starch0", 200); await until("!document.querySelector('[data-act=mix]').disabled")
    await js("(v)=>document.querySelector(`[data-iv=\"${v}\"]`).click()", iv); await tick(150)
    await a("mix", 500); await a("rock", 300)

async def sample(cine=False):
    first = -1
    for i in range(11):
        await a("drop", 200); await until("!document.querySelector('[data-act=drop]').disabled||document.querySelectorAll('.et-w')[11].style.background", 150, 80)
        if cine and i == 1: await orbit(-60, 0, 800)
        first = await js("()=>[...document.querySelectorAll('.et-w')].findIndex((b,i)=>i>0&&b.style.background==='rgb(201, 138, 42)')")
        if first > 0: break
    if first > 0:
        await js("(k)=>document.querySelector(`[data-w=\"${k}\"]`).click()", first)
    else:
        await a("none", 300)
    await tick(500)

async def run_quick(T, ctrl=False):
    await js("()=>{const n=document.querySelector('.cc-next');n&&n.click()}"); await tick(300)
    await prep(T, ctrl, False, '0.5' if T in (40, 50) else '1'); await sample()
    print('RUN', T, await js("()=>document.querySelector('.cc-fb').textContent.slice(0,260)"), flush=True)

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
        mark("whole"); await orbit(-260, 30, 4500); await wheel(-100, 4)
        await cinema(False)
        CAP[0] = False
        # first run at 80 C only to show the steam
        await setT(80); await a("bath", 200)
        await until("document.querySelector('.cc-fb').textContent.includes('80')", 200, 900)
        await cinema(True); CAP[0] = True
        mark("bath"); await orbit(220, 50, 5000)
        CAP[0] = False; await cinema(False)
        # real captured run at 40 C
        await setT(40); await a("bath", 200)
        await until("document.querySelector('.cc-fb').textContent.includes('40')", 200, 900)
        await a("tubes", 1000); await a("wait", 200)
        await until("/(now at the test|ya est.n a la temperatura)/.test(document.querySelector('.cc-fb').textContent)", 200, 1200)
        await cinema(True); CAP[0] = True
        await a("iodine", 200); mark("iodine")
        await orbit(120, 20, 3500)
        await js("document.querySelector('[data-cam=tile]').click()"); await tick(1500)
        await until("!document.querySelector('[data-act=starch0]').disabled")
        await a("starch0", 200); await until("!document.querySelector('[data-act=mix]').disabled")
        await js("()=>document.querySelector('[data-iv=\"0.5\"]').click()"); await tick(150)
        await a("mix", 500); await a("rock", 300)
        mark("samples")
        for i in range(5):
            await a("drop", 200); await until("!document.querySelector('[data-act=drop]').disabled", 150, 80)
            if i == 3:
                s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        mark("brown"); await orbit(-120, 10, 3000)
        await cinema(False)
        await sample(); CAP[0] = False
        # uncaptured runs to fill the graph
        for T in (10, 20, 30, 50, 60):
            await run_quick(T)
        await run_quick(70)
        await js("()=>{const n=document.querySelector('.cc-next');n&&n.click()}"); await prep(40, True); await sample()
        print("GRID", await js("()=>(document.querySelector('.ft-gridwrap')||{}).innerText"), flush=True)
        await js("document.querySelector('[data-tab=graph]').click()"); await tick(500)
        await js("document.querySelector('.cc-panel canvas').scrollIntoView({block:'center'})"); CAP[0] = True; await tick(500)
        mark("graph")
        for T in (10, 20, 30, 40, 50, 60, 70):
            await js("(T)=>document.querySelector(`[data-p=\"${T}\"]`).click()", T); await tick(450)
        await js("document.querySelector('[data-g=curve]').click()"); await tick(1800)
        await js("document.querySelector('[data-o=\"40\"]').click()"); await tick(1500)
        mark("curve"); await tick(1200)
        # ---- quiz ----
        await rail(8, 1200)
        mark("quiz")
        for nm, v in [("kc1", "a"), ("kc2", "a"), ("kc3", "a"), ("kc4", "a")]:
            target = await js("(nm)=>{const e=document.querySelector(`input[name^='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for _ in range(18): await js(f"window.scrollBy(0,{target/18})"); await frame()
            await js("([nm,v])=>{const i=document.querySelector(`input[name^='${nm}'][value='${v}']`);i&&(i.closest('label')||i).click()}", [nm, v]); await tick(500)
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
