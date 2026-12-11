"""Sports Day Judge trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-sports-day.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "http://localhost:8099/primary/maths/primary-2-maths/module-10-measurement-and-volume/sim-sports-day-length-conversions/activity.html"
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
    await js("document.querySelector('#stage').scrollIntoView({block:'center'})")
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine #stage>div{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important}.tr-cine *:has(#stage){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine .a11y-fab,.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host,.tr-cine .recfab,.tr-cine [class*=records]{visibility:hidden!important}';
      document.head.append(st);}document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await tick(500)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()

async def rail(i, wait=1500):
    await js("(i)=>{document.querySelectorAll('.rail__step')[i].click();scrollTo(0,0)}", i); await tick(wait)

async def ramp(target, frames=70, mx=None):
    """glide the slider from its current value to target over `frames` frames (visible motion)"""
    cur = await js("+document.querySelector('#sl').value")
    for i in range(1, frames + 1):
        f = i / frames; e = f * f * (3 - 2 * f)
        await js("(v)=>{const s=document.querySelector('#sl');s.value=v;s.dispatchEvent(new Event('input'))}", cur + (target - cur) * e); await frame()

async def nodialog():
    await js(r"""()=>{const d=document.querySelector('.dl-unlock');if(d){const b=[...d.querySelectorAll('button')].find(b=>/later|luego|despu/i.test(b.innerText));b?b.click():d.remove();}}"""); await tick(300)

async def quiz():
    for _ in range(7):
        await js(r"""()=>{const q=[...document.querySelectorAll('.q')].pop();if(!q)return;q.scrollIntoView({block:'center'});
          const r=q.querySelector('input[type=radio]');if(r){(r.closest('label')||r).click();return}
          const n=q.querySelector('input:not([type=radio])');if(n){n.value='60';n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))}}"""); await tick(700)
        ok = await js(r"""()=>{const b=[...document.querySelectorAll('#stage-check button, section.stage button')].filter(b=>b.offsetParent&&!b.disabled&&/next question|siguiente pregunta|check my answers|comprobar/i.test(b.innerText));if(!b.length)return false;b[b.length-1].click();return true}"""); await tick(900)
        if not ok: break

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(3500)
        CAP[0] = True
        # ---- observe: the real ruler ----
        await js("document.querySelector('#ph').scrollIntoView({block:'center'})"); await tick(900)
        mark("ruler")
        for i in (0, 2, 3):
            await js("(i)=>document.querySelectorAll('.sd-spot')[i].click()", i); await tick(1100)
        await tick(900)
        # ---- experiment: tape bench ----
        await rail(2, 2200); await nodialog()
        await cinema(True); await tick(600)
        mark("tape")
        await orbit(-170, -35, 2500)
        await ramp(35, 80)
        await orbit(260, 25, 3400)
        await cinema(False)
        await js("document.querySelector('#lock').click()"); await tick(1300)
        await js("document.querySelector('#stage').scrollIntoView({block:'center'})")
        await PG.focus("#num"); await PG.keyboard.type("3.5" if not ES else "3,5"); await tick(400)
        await js("document.querySelector('#chk').click()"); await tick(1500)
        mark("tapeok"); await nodialog(); await tick(900)
        # ---- hypothesis & test: flag road ----
        await js("document.querySelectorAll('.sd-tab')[1].click()"); await tick(2200)
        await cinema(True)
        mark("road")
        await orbit(120, -30, 2200)
        await ramp(1500, 50)
        await cinema(False); await js("document.querySelector('#go').click()"); await tick(600)       # wrong flag first: feedback
        await js("document.querySelector('#stage').scrollIntoView({block:'center'})"); await tick(900)
        await cinema(True); await ramp(2000, 40)
        await cinema(False); await js("document.querySelector('#go').click()"); await cinema(True)
        mark("finish"); await orbit(-200, 25, 3200); await tick(900)
        await cinema(False)
        # ---- analyse: order desk ----
        await js("document.querySelectorAll('.sd-tab')[2].click()"); await tick(900)
        mark("desk")
        await js(r"""()=>{const o=[...document.querySelectorAll('#opts button')];o.find(b=>b.dataset.o!=='4,850 cm').click()}"""); await tick(1500)
        await js(r"""()=>{[...document.querySelectorAll('#opts button')].find(b=>b.dataset.o==='4,850 cm').click()}"""); await tick(2200)
        # ---- conclude: adaptive quiz ----
        await rail(6, 1500)
        mark("quiz"); await quiz()
        mark("check"); await tick(1800)
        CAP[0] = False
        await rail(7, 1500)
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
