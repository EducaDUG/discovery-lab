"""One Breath trailer recorder (virtual clock). usage: python record-one-breath.py <workdir> <en|es>"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = f"https://morehumaned.com/discovery-lab/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/breathing-and-respiration/sim-one-breath/activity.html"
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
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.dl-unlock{display:none!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}';document.head.append(s)});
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

async def cine(mode):
    await js(r"""(m)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent=`html[data-tr] *:has(.ob-stage){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important;position:static!important}
      html[data-tr] .site-head,html[data-tr] .a11y-fab,html[data-tr] .dl-toast-host,html[data-tr] .dl-weather{visibility:hidden!important}
      html[data-tr=split] .ob-main{position:fixed!important;inset:0!important;z-index:2147483000!important;display:grid!important;grid-template-columns:720px 560px!important;background:#030e1e}
      html[data-tr=split] .ob-stage{width:720px!important;height:720px!important;max-height:none!important}
      html[data-tr=split] .ob-panel{padding:12px 20px!important;gap:9px!important;zoom:.93}
      html[data-tr=full] .ob-stage{position:fixed!important;inset:0!important;width:1280px!important;height:720px!important;max-height:none!important;aspect-ratio:auto!important;object-fit:cover!important;z-index:2147483000!important}`;
      document.head.append(st);} m?document.documentElement.dataset.tr=m:delete document.documentElement.dataset.tr;}""", mode)
    await tick(200)

async def pan(y0, y1, ms, z=1.0):
    n = max(2, round(ms / DT))
    for i in range(n + 1):
        f = i / n; e = f * f * (3 - 2 * f)
        await js("([y,z])=>{const c=document.querySelector('.ob-stage');c.style.objectPosition='50% '+y+'%';c.style.transform='scale('+z+')'}", [y0 + (y1 - y0) * e, 1 + (z - 1) * e]); await frame()
    await js("()=>{const c=document.querySelector('.ob-stage');c.style.objectPosition='';c.style.transform=''}")

async def q(sel, wait=600):
    ok = await js("(s)=>{const b=document.querySelector('.simonly '+s);if(b)b.click();return !!b}", sel)
    if not ok: print("miss", sel, flush=True)
    await tick(wait)

async def tab(i):
    await js("(i)=>document.querySelectorAll('.ob-tab')[i].click()", i); await tick(700)

async def slide(a, b, ms):
    n = max(2, round(ms / DT))
    for i in range(n + 1):
        f = i / n; e = f * f * (3 - 2 * f)
        await js("(v)=>{const r=document.getElementById('obB');r.value=v;r.dispatchEvent(new Event('input'))}", a + (b - a) * e); await frame()

async def main():
    global PG, CDP
    T = (lambda en, es: es if ES else en)
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for _ in range(900):
            await tick(100); await asyncio.sleep(0.05)
            if await js("()=>!!document.querySelector('.ob-stage')"): break
        await tick(3000); await asyncio.sleep(3)
        await tab(0); await cine("split"); CAP[0] = True; mark("breathe")
        await slide(0, 100, 1500); await slide(100, 0, 700)
        for i in (0, 1, 2): await q(f'[data-r="{i}"]', 450)
        await cine("full"); await slide(0, 100, 1400); await pan(10, 70, 1400, 1.12)
        CAP[0] = False; await cine(""); await tab(1); await cine("split"); CAP[0] = True; mark("swap")
        for i in range(3): await q('[data-x="O2,down"]', 500); await q('[data-x="CO2,up"]', 500)
        await cine("full"); await q('[data-x="O2,down"]', 200); await q('[data-x="CO2,up"]', 200); await pan(30, 65, 2000, 1.15)
        CAP[0] = False; await cine(""); await tab(2); await cine("split"); CAP[0] = True; mark("blood")
        for i in range(6): await q('[data-a="pump"]', 380)
        for i in range(3): await q('[data-a="rel"]', 450)
        await cine("full"); await q('[data-a="rel"]', 300); await pan(75, 35, 1900, 1.1)
        CAP[0] = False; await cine(""); await tab(3); await cine("split"); CAP[0] = True; mark("energy")
        await q('[data-a="glu"]', 400)
        for i in range(6): await q('[data-a="oxy"]', 230)
        await q('[data-a="react"]', 1200)
        for w in ("glucose", "oxygen", "co2", "water"): await q(f'[data-w="{w}"]', 350)
        await q('[data-a="glu"]', 150)
        for i in range(6): await q('[data-a="oxy"]', 100)
        await cine("full"); await q('[data-a="react"]', 100); await pan(60, 45, 2600, 1.18)
        CAP[0] = False; await cine(""); await tab(4); await cine("full"); CAP[0] = True; mark("out")
        await slide(100, 0, 1600); await pan(65, 25, 900); await cine("split"); await slide(100, 0, 1200)
        for k in "brrb": await q(f'[data-k="{k}"]', 550)
        CAP[0] = False; await cine("")
        await js("()=>document.querySelector('main .q').scrollIntoView({block:'center'})"); await tick(600)
        CAP[0] = True; mark("quiz")
        for i in range(10):
            d = await js("async(i)=>{const c=await (await fetch('config.json')).json();const q=c.knowledgeCheck[i];const inp=[].concat(q.answer).map(a=>document.querySelector(`input[name='${q.id}-${i}'][value='${a}']`));window.__q=inp;return inp[0].closest('.q').getBoundingClientRect().top-innerHeight*0.2}", i)
            for _ in range(7): await js(f"window.scrollBy(0,{d/7})"); await frame()
            await js("()=>window.__q.forEach(x=>x.click())"); await tick(220)
        await js("()=>[...document.querySelectorAll('main button')].find(b=>/check|comprobar/i.test(b.textContent)).click()"); await tick(600)
        mark("check"); await tick(1800)
        CAP[0] = False
        await js("document.querySelector('.dl-unlock [data-u=go]')?.click()"); await tick(1200)
        await js("()=>{const n=document.getElementById('student-name');n.value='Alex Rivera';n.dispatchEvent(new Event('input'))}")
        async with PG.expect_download(timeout=120000) as dl:
            await js("()=>[...document.querySelectorAll('main button')].find(b=>/generat|generar/i.test(b.textContent)&&b.classList.contains('btn--signal')).click()")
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
