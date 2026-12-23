"""Bone Budget trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-bones.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import re, sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8103/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-bone-budget/activity.html"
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



DEF = {"skull":20,"ribs":20,"legs":20,"spine":20,"joints":20}
async def view_top(off=95):
    await js("(o)=>{const e=document.querySelector('.bb-stage');scrollTo(0,e.getBoundingClientRect().top+scrollY-o)}", off); await tick(500)
async def sliders(vals):
    await js(r"""(v)=>{for(const [k,x] of Object.entries(v)){const i=document.getElementById('bb-'+k);i.value=x;i.dispatchEvent(new Event('input',{bubbles:true}))}}""", vals)
async def reg(k, a, b, steps=14):
    for i in range(steps+1):
        await sliders({k: round(a+(b-a)*i/steps)}); await tick(60)
async def drag(dx, dy=0, n=14):
    box = await PG.evaluate("()=>{const r=document.querySelector('.bb-stage canvas').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
    await PG.mouse.move(box[0], box[1]); await PG.mouse.down()
    for i in range(1, n+1):
        await PG.mouse.move(box[0]+dx*i/n, box[1]+dy*i/n); await tick(33)
    await PG.mouse.up()
async def hab(h):
    await js("(h)=>document.querySelector(`.bb-hab [data-h=${h}]`).click()", h); await tick(500)
async def run_day(cap_ms):
    await js("()=>document.querySelector('.run').click()")
    await tick(cap_ms)
async def finish_busy():
    prev = CAP[0]; CAP[0] = False
    for _ in range(3000):
        d = await js("()=>document.querySelector('.run').disabled")
        if not d: break
        await frame()
    CAP[0] = prev
async def at(sel, off=95):
    await js("(a)=>{const e=document.querySelector(a[0]);scrollTo(0,e.getBoundingClientRect().top+scrollY-a[1])}", [sel, off]); await tick(500)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        PG.on("console", lambda m: print("console", m.text) if m.type == "error" else None)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(4000)
        await view_top(); CAP[0] = True
        mark("whole")
        await drag(260, 0); await tick(300); await drag(-420, 40); await tick(300); await drag(200, -30)
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        mark("design")
        await at(".bb-sec", 95); await tick(300)
        await js("()=>document.getElementById('bb-design').scrollIntoView({block:'start'});scrollBy(0,-80)"); await tick(400)
        await reg("legs", 20, 34); await reg("skull", 20, 10, 8); await reg("ribs", 20, 12, 6)
        await view_top(); await tick(400); await drag(180, 0, 10); await tick(500)
        await js("()=>document.getElementById('bb-design').scrollIntoView({block:'start'});scrollBy(0,-80)"); await tick(300)
        await sliders(DEF)
        await view_top(); await tick(300)
        mark("rock")
        await hab("cliffs"); await view_top(); await run_day(11000)
        mark("chase")
        await finish_busy(); await view_top()
        await hab("plains"); await view_top(); await sliders({"legs":34,"skull":12,"ribs":14,"spine":20,"joints":20}); await tick(300)
        await run_day(12000)
        await finish_busy()
        mark("herd")
        await sliders(DEF); await hab("cliffs")
        await js("()=>document.querySelector('.rel').click()"); await tick(2200)
        await drag(-200, 0, 10); await tick(300)
        await js("()=>document.querySelector('.gen5').click()"); await tick(3000)
        mark("chart")
        await js("()=>{const e=document.querySelector('.bb-chart');scrollTo(0,e.getBoundingClientRect().top+scrollY-300)}"); await tick(9000)
        mark("herd2"); await view_top(); await tick(2500)
        CAP[0] = False
        await js("()=>{const h=[...document.querySelectorAll('h2,h3,.eyebrow')].find(x=>/check|comprob/i.test(x.innerText));(h||document.querySelector('input[type=radio]')).scrollIntoView({block:'start'});scrollBy(0,-90)}"); await tick(600)
        CAP[0] = True; mark("quiz")
        names = await js("()=>[...new Set([...document.querySelectorAll('input[type=radio],input[type=checkbox]')].map(i=>i.name))]")
        for n in names[:10]:
            await js(r"""(n)=>{const i=[...document.querySelectorAll('input')].find(x=>x.name===n&&x.offsetParent);if(i){i.scrollIntoView({block:'center'});(i.closest('label')||i).click()}}""", n); await tick(480)
        await js(r"""()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/check my|comprobar mis/i.test(b.innerText));b&&(b.scrollIntoView({block:'center'}),b.click())}"""); await tick(500)
        mark("check"); await tick(2000)
        CAP[0] = False
        await js("()=>{const i=document.getElementById('student-name')||[...document.querySelectorAll('input')].filter(x=>x.offsetParent&&!/radio|checkbox/.test(x.type)).pop();i.scrollIntoView({block:'center'});i.focus()}"); await tick(300)
        await PG.keyboard.type("Alex Rivera"); await tick(300)
        async with PG.expect_download(timeout=120000) as dl:
            await js(r"""(t)=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));b.click()}""", "Generar evidencia" if ES else "Generate Evidence")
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
