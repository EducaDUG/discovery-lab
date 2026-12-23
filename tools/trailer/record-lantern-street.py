"""Lantern Street Run trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-sports-day.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "http://localhost:8531/primary/science/primary-2-science/term-1/motion-speed-and-velocity/sim-lantern-street-run/activity.html"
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
    await js(r"""(on)=>{let st=document.getElementById('trc'); if(!st){st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .ls-view{position:fixed!important;inset:0!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}.tr-cine *:has(.ls-view){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine .a11y-fab,.tr-cine .ls-tools{visibility:hidden!important}';document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on); if(!on)document.querySelector('.ls-view').scrollIntoView({block:'center'})}""", on)
    await tick(500)

async def k(x): await js("(x)=>document.querySelector(`[data-k=\"${x}\"]`).click()", x)
async def cam(n): await js("(n)=>document.querySelector(`[data-cam=\"${n}\"]`).click()", n)
async def pos():
    return await js("""()=>{const t=document.querySelector('[data-d="pos"]').textContent;return parseInt(t)*(/ S/.test(t)?-1:1)}""")
async def until(cond, limit=20000):
    for _ in range(int(limit / DT)):
        if await js(cond): return
        await frame()
NORTH = "parseInt(document.querySelector('[data-d=pos]').textContent)>=%d"
async def orbit(dx, dy, ms):
    b = await js("(()=>{const r=document.querySelector('.ls-canvas').getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.4]})()")
    steps = max(2, round(ms / DT))
    await PG.mouse.move(b[0], b[1]); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(b[0] + dx * e, b[1] + dy * e); await frame()
    await PG.mouse.up()
async def job(i): await js("(i)=>document.querySelectorAll('.ls-chips button')[i].click()", i); await tick(400)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');localStorage.setItem('dl-sfx','off');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        PG.on('console', lambda m: print('console', m.text, flush=True) if m.type in ('error','warning') else None)
        PG.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(3500); await cinema(True); await tick(1500)
        CAP[0] = True
        mark("drive")
        await k("up"); await k("up"); await k("up")
        await until(NORTH % 30); await k("stop"); await tick(900)
        await orbit(230, 20, 1600); await orbit(-230, -20, 900)
        mark("speed")
        await k("home"); await tick(300); await job(1); await k("up"); await k("up"); await k("up"); await cam("driver")
        await until(NORTH % 82, 15000); await k("stop"); await tick(800)
        mark("fuel")
        await cam("chase"); await job(2); await k("home"); await tick(300); await k("up"); await k("up")
        await until(NORTH % 14); await k("horn"); await until(NORTH % 55, 15000); await k("horn"); await tick(900); await k("stop"); await tick(500)
        mark("turn")
        await job(3); await cam("chase"); await k("home"); await tick(300); await k("up"); await k("up"); await k("up")
        await until(NORTH % 78); await k("r"); await tick(5200); await k("stop"); await tick(600)
        mark("drone")
        await cam("drone"); await tick(900); await orbit(300, 0, 2400)
        mark("graph")
        await cam("chase"); await job(4)
        await js("[...document.querySelectorAll('.ls-panel button')].find(b=>/Start|Empezar/.test(b.textContent)).click()")
        phase = ""
        for _ in range(int(21000 / DT)):
            g = await js("document.querySelector('.ls-goal').textContent")
            if g != phase:
                phase = g
                if "5 m/s" in g: await k("up"); await k("up")
                elif "STOP" in g or "PARA" in g: await k("stop")
                elif "10 m/s" in g: await k("up"); await k("up"); await k("up")
                if "★" in g or "☆" in g: break
            await frame()
        await tick(1200); mark("graphok")
        await cinema(False)
        await js("document.querySelector('.q').scrollIntoView({block:'center'})"); await tick(500)
        mark("quiz")
        ids = await js("document.querySelectorAll('.q').length")
        for i in range(ids):
            await js("(i)=>{const q=document.querySelectorAll('.q')[i];q.scrollIntoView({block:'center'});const r=q.querySelectorAll('input[type=radio]');if(r.length)r[i%r.length].click()}", i); await tick(380)
        await js("[...document.querySelectorAll('button')].find(b=>/check|comprobar/i.test(b.innerText)&&b.offsetParent)?.click()"); await tick(1600)
        mark("check"); await tick(600)
        CAP[0] = False
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.focus("#student-name"); await PG.keyboard.type("Alex Rivera"); await tick(300)
        await asyncio.to_thread(subprocess.run, [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "pdf-lantern-street.py"), OUT, LANG], check=True)
        CAP[0] = True; mark("pdf"); await tick(300); mark("end"); await tick(300)
        await ctx.close(); await b.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
