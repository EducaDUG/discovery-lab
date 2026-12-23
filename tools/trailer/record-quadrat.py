"""Quadrat Sampling Lab (Core Practical 12) trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-germination.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8793/secondary/a-level-pathway/igcse-biology/module-practicals/sim-quadrat-sampling-lab/activity.html"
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

async def nxt_run():
    if await js("()=>!!document.querySelector('.cc-next')"):
        await js("()=>document.querySelector('.cc-next').click()"); await tick(300)

async def skip(ms):
    for _ in range(ms // 150): await PG.evaluate("window.__adv&&window.__adv(150)")

async def setup(wait1=700):
    for k in ("seedsok", "woolok", "coverok"):
        await a_setup(k, wait1)

async def a_setup(k, w):
    await js("(k)=>{const b=document.querySelector(`[data-setup=${k}]`);b&&b.click()}", k); await tick(w)

async def trial(f, lv, show=1500, wait1=500):
    await nxt_run()
    await js("(m)=>document.querySelector(`[data-f=${m}]`).click()", f); await tick(250)
    await js("(m)=>document.querySelector(`[data-lv='${m}']`).click()", lv); await tick(show)
    await a("one", wait1); await a("d5", wait1); await a("rad", 300)
    await skip(9000)
    await until("()=>!!document.querySelector('.cc-next')", 200, 200); await tick(900)

async def place(n, ms=1500):
    for _ in range(n):
        await js("()=>document.querySelector('.et-rand').click()"); await tick(ms)
        await js("""async()=>{const M=await import('./bench.js?v=2');const m=document.querySelector('.cc-panel').innerText.match(/x = ([\\d.]+) m, y = ([\\d.]+) m/);
          const loc=document.querySelector('.cc-panel').innerText.includes('Location B')||document.querySelector('.cc-panel').innerText.includes('Zona B')?'B':'A';
          const i=document.querySelector('#qn');i.value=M.countIn(loc,+m[1],+m[2]);document.querySelector('.et-check').click();}"""); await tick(500)

async def finish_survey():
    await js("()=>document.querySelector('.et-auto').click()"); await tick(300)
    await js("""()=>{const sum=[...document.querySelectorAll('.cc-steps .cc-chip')].filter(c=>/^\\d+: \\d+$/.test(c.textContent.trim())).map(c=>+c.textContent.split(': ')[1]).reduce((a,b)=>a+b,0);
      document.querySelector('.et-mean').value=(sum/10).toFixed(1);document.querySelector('.et-est').value=Math.round(sum*10);document.querySelector('.et-calc').click();}"""); await tick(400)

async def setup3():
    for k in ("tapeok", "randok", "countok"):
        await js("(k)=>{const b=document.querySelector(`[data-setup=${k}]`);b&&b.click()}", k); await tick(500)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(9000)
        await rail(4, 2500)
        await js("document.querySelector('.et-goggles').click()"); await tick(300)
        await js("document.querySelector('[data-tab=survey]').click()"); await tick(600)
        await cinema(True); await tick(800)
        CAP[0] = True
        mark("whole"); await orbit(-240, 30, 3600); await wheel(-100, 3)
        mark("rate")
        await setup3()
        await js("document.querySelector('[data-cam=top]').click()"); await tick(1200)
        await place(1, 1500)
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        await place(4, 1000)
        mark("flask")
        await finish_survey(); await tick(500)
        await js("()=>document.querySelector('.cc-next').click()"); await tick(300)
        await js("()=>document.querySelector('[data-loc=B]').click()"); await tick(1500)
        await orbit(80, 10, 1400)
        await setup3()
        await place(5, 900); await js("document.querySelector('[data-cam=field]').click()"); await tick(1500); await orbit(-70, 8, 1400)
        CAP[0] = False
        await cinema(False)
        await finish_survey()
        await js("document.querySelector('[data-tab=graph]').click()"); await tick(500)
        await js("document.querySelector('.cc-panel canvas').scrollIntoView({block:'start'})"); CAP[0] = True; await tick(500)
        mark("graph")
        await js("""async()=>{for(const b of document.querySelectorAll('.cc-panel [data-pd]')) b.click()}"""); await tick(1200)
        await js("()=>document.querySelector('.cc-panel [data-rk=light]').click()"); await tick(1600)
        await js("()=>document.querySelector('.cc-panel [data-ev1=a]').click()"); await tick(1500)
        await js("()=>document.querySelector('.cc-panel [data-ev2=a]').click()"); await tick(1300)
        await js("()=>document.querySelector('.cc-panel [data-ev3=a]').click()"); await tick(1300)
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
