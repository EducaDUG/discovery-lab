"""Bones in Motion trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-bones.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import re, sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8103/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-bones-in-motion/activity.html"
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


async def rail(i, wait=1500):
    await js("(i)=>{document.querySelectorAll('nav button')[i].click();scrollTo(0,0)}", i); await tick(wait)

async def tab(i, wait=800):
    await js("(i)=>document.querySelectorAll('.bm-tab,[role=tab]')[i].click()", i); await tick(wait)

async def scroll_to(sel, block="start", off=-70):
    await js("(a)=>{const e=[...document.querySelectorAll(a[0])].find(x=>x.offsetParent&&x.getBoundingClientRect().height>50);if(!e)return;const r=e.getBoundingClientRect();const y=r.top+scrollY+r.height/2-innerHeight/2+a[1]/4;scrollTo(0,y)}", [sel, off]); await tick(600)

async def smooth(sel, off=-70, frames=18):
    y = await js("(a)=>document.querySelector(a[0]).getBoundingClientRect().top+a[1]", [sel, off])
    for _ in range(frames): await js(f"window.scrollBy(0,{y/frames})"); await frame()

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(3000)
        await scroll_to(".bm-grid", off=0); CAP[0] = True
        mark("whole")
        for k in range(6):
            await js("(i)=>document.querySelectorAll('.bm-pin')[i]&&document.querySelectorAll('.bm-pin')[i].click()", k); await tick(900)
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        CAP[0] = False
        await rail(4, 1200); await tab(0, 600)
        await scroll_to(".bm-grid", off=0); CAP[0] = True
        mark("stand")
        names = ["Spine", "Pelvis", "Femur", "Tibia", "Feet"] if not ES else ["Columna", "Pelvis", "Fémur", "Tibia", "Pies"]
        for n in names:
            await js(r"""(t)=>{const b=[...document.querySelectorAll('main button')].find(x=>x.offsetParent&&x.innerText.trim().toLowerCase()===t.toLowerCase());b&&b.click()}""", n); await tick(1100)
        CAP[0] = False
        await tab(2, 700)
        await js("(t)=>{const b=[...document.querySelectorAll('.bm-ask__opts button')].find(x=>x.innerText.trim()===t);b&&b.click()}", 'se acorta' if ES else 'get shorter'); await tick(1500)
        await scroll_to("canvas", off=0); CAP[0] = True
        mark("elbow"); await tick(600)
        await js("(t)=>{const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&x.innerText.includes(t));b&&b.click()}", "Reproducir" if ES else "Play bend"); await tick(300)
        await tick(5200)
        await js("()=>{const s=document.querySelector('input[type=range]');s.value=108;s.dispatchEvent(new Event('input',{bubbles:true}))}"); await tick(1500)
        CAP[0] = False
        await rail(8, 1200)
        CAP[0] = True; mark("quiz")
        for _ in range(12):
            ok = await js("()=>{const ins=[...document.querySelectorAll('#stage-check input')].filter(x=>x.offsetParent);const i=ins.find(x=>!ins.some(y=>y.name===x.name&&y.checked));if(!i)return false;i.scrollIntoView({block:'center'});(i.closest('label')||i).click();return true}")
            await tick(600)
            nx = await js(r"""()=>{const b=[...document.querySelectorAll('#stage-check button')].find(b=>b.offsetParent&&/next question|siguiente pregunta|check my answers|comprobar mis/i.test(b.innerText));if(!b)return '';const t=b.innerText;b.click();return t}""")
            await tick(700)
            if not nx or re.search(r"check my|comprobar", nx, re.I): break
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
