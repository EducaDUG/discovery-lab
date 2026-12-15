"""Diffusion in Action trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-sports-day.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "http://localhost:8099/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-3-moving-substances/sim-diffusion-in-action/activity.html"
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


async def clickSel(sel, wait=900):
    ok = await js("(s)=>{const b=document.querySelector(s);if(!b)return false;b.click();return true}", sel)
    if not ok: print("miss", sel, flush=True)
    await tick(wait)
async def view(sel, pos="start"):
    await js("(s)=>{const e=document.querySelector(s);if(e)window.scrollTo(0,e.getBoundingClientRect().top+scrollY-14)}", sel); await tick(300)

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
        await tick(3000)
        await js("()=>{const st=document.createElement('style');st.textContent='.site-head,.a11y-fab,.dl-fab,.eng-fab,[class*=records-btn],[class*=my-records],.sc-hud{display:none!important}button[aria-label*=\\\"records\\\" i]{display:none!important}';document.head.append(st)}")
        print(await js("[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim().slice(0,24)).join(' | ')"), flush=True)
        # go to Experiment stage
        await click("Experiment" if not ES else "Experimento", 1500)
        CAP[0] = True
        await tick(800)
        mark("theatre")
        await clickSel('.df-tabs button:nth-child(1)', 500); await view('#s1-pre')
        await clickSel('#s1-pre [data-k=drop]', 600); await clickSel('#s1-pred [data-id=right]', 700); await clickSel('#s1-open', 300)
        await tick(5200)
        await clickSel('#s1-pre [data-k=even]', 900); await clickSel('#s1-pred [data-id=none]', 600); await clickSel('#s1-open', 300)
        await tick(4200)
        mark("bath")
        await clickSel('.df-tabs button:nth-child(2)', 1500)
        await view('#s2-cv')
        await clickSel('#s2-sub [data-id=oxygen]', 400)
        await clickSel('#s2-pred [data-id=in]', 500)
        await js("()=>{const r=document.querySelector('#s2-o');r.value=400;r.dispatchEvent(new Event('input',{bubbles:true}))}"); await tick(500)
        await js("()=>{const r=document.querySelector('#s2-s');r.value=1;r.dispatchEvent(new Event('input',{bubbles:true}))}"); await tick(700)
        await clickSel('#s2-run', 200)
        for _ in range(3): await clickSel('[data-r="1"]', 1100)
        await tick(3500)
        mark("bathdone"); await tick(1500)
        await clickSel('#s2-sub [data-id=protein]', 500); await clickSel('#s2-pred [data-id=none]', 500); await clickSel('#s2-run', 200)
        await tick(2500)
        mark("photos")
        await clickSel('.df-tabs button:nth-child(3)', 1200)
        await view('.sc-lbl')
        pins = await js("document.querySelectorAll('.sc-pin').length")
        for i in (0, 1):
            await js("(i)=>document.querySelectorAll('.sc-pin')[i].click()", i); await tick(700)
            await js("()=>document.querySelector('#s3-q .df-chip')?.click()"); await tick(700)
            await js("()=>document.querySelector('#s3-q .df-chip')?.click()"); await tick(900)
        mark("race")
        await clickSel('.df-tabs button:nth-child(4)', 1200)
        await view('.df-lane')
        await clickSel('#s4-pred [data-id=gas]', 500); await clickSel('#s4-go', 200)
        await tick(10500); mark("racedone"); await tick(1800)
        CAP[0] = False
        await js("document.querySelector('#student-name')?.scrollIntoView()")
        CAP[0] = True; mark("end"); await tick(300)
        await ctx.close(); await b.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
