"""Muscle Pairs trailer recorder, frame-exact (virtual clock), same method as record-food-tests.py.
usage: python record-bones.py <workdir> <en|es> [url]   -> <workdir>/raw.mp4, marks.txt, evidence.pdf, thumb.jpg"""
import re, sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8103/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/biology/bones-and-the-skeleton/sim-muscle-pairs/activity.html"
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


HOLD = r"""(a)=>{const b=document.querySelectorAll('.mp-hold')[a[0]]; b.dispatchEvent(new PointerEvent(a[1]?'pointerdown':'pointerup',{bubbles:true,pointerId:1}))}"""
async def hold(i, on): await js(HOLD, [i, on])
async def tool(t, wait=600):
    ok = await js(r"""(t)=>{const b=[...document.querySelectorAll('.mp-tool')].find(x=>x.textContent.trim().toLowerCase().includes(t.toLowerCase()));if(!b)return false;b.click();return true}""", t)
    if not ok: print("tool miss", t, flush=True)
    await tick(wait)
async def orbit(dx, frames=40, dy=0):
    await js("(a)=>{window.__o=a}", [dx, dy])
    for i in range(frames):
        await js("""(a)=>{const c=document.querySelector('.mp-view canvas');const b=c.getBoundingClientRect();const x=b.left+b.width/2+(window.__ox||0);window.__ox=(window.__ox||0)+a[0]/%d;}""" % frames, [dx, dy]) if False else None
    return
async def drag(x0, y0, x1, y1, frames=24):
    x1 = x0 + (x1 - x0) * 0.28; y1 = y0 + (y1 - y0) * 0.2
    for ev, x, y in [("pointerdown", x0, y0)] + [("pointermove", x0 + (x1 - x0) * i / frames, y0 + (y1 - y0) * i / frames) for i in range(1, frames + 1)] + [("pointerup", x1, y1)]:
        await js("(a)=>{const c=document.querySelector('.mp-view canvas');c.dispatchEvent(new PointerEvent(a[0],{bubbles:true,pointerId:3,clientX:a[1],clientY:a[2]}))}", [ev, x, y])
        if ev == "pointermove": await frame()
async def view_top():
    await js("()=>{const e=document.querySelector('.mp-view');scrollTo(0,e.getBoundingClientRect().top+scrollY-95)}"); await tick(500)
async def answer_quick(rx):
    await js(r"""(rx)=>{const q=document.querySelector('.mp-q');if(!q||q.hidden)return;const b=[...q.querySelectorAll('button')].find(x=>new RegExp(rx,'i').test(x.innerText));b&&b.click()}""", rx); await tick(700)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(3500)
        await js("""()=>{const st=document.createElement('style');st.id='fs';st.textContent='body *{visibility:hidden!important}.mp-view,.mp-view *{visibility:visible!important}.mp-msg,.mp-hint,.mp-pop{display:none!important}.mp-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:9999}.mp-view canvas{width:100vw!important;height:100vh!important}.mp-dock{left:-9999px!important}';document.head.append(st);scrollTo(0,0)}""")
        await tick(800); CAP[0] = True
        mark("whole")
        # cold-open material: one bend seen from three camera angles
        await tool("Front" if not ES else "frontal", 500); await hold(0, True); await tick(1400); await hold(0, False); await tick(600)
        await tool("Front" if not ES else "frontal", 700); await hold(1, True); await drag(500, 300, 760, 340, 40); await hold(1, False); await tick(300)
        await tool("Side" if not ES else "lateral", 700); await hold(0, True); await drag(800, 320, 520, 280, 44); await hold(0, False); await tick(500)
        s = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92}); open(OUT + "/thumb.jpg", "wb").write(base64.b64decode(s["data"]))
        mark("bend"); await hold(1, True); await drag(560, 300, 700, 330, 36); await hold(1, False); await tick(300)
        await hold(0, True); await drag(700, 330, 520, 300, 40); await hold(0, False); await tick(600)
        mark("straight"); await tool("Front" if not ES else "frontal", 500); await hold(1, True); await tick(1800); await hold(1, False); await tick(700)
        mark("lock"); await tool("Pull both" if not ES else "Tirar de los dos", 400); await hold(0, True); await tick(1500); await hold(0, False); await drag(520, 340, 760, 300, 50); await tick(900)
        await tool("Pull both" if not ES else "Tirar de los dos", 300)
        await tool("Light up" if not ES else "Iluminar", 900)
        mark("tendon"); await tick(900)
        await drag(520, 330, 800, 300, 60); await tick(600)
        await tool("Light up" if not ES else "Iluminar", 300)
        await js("()=>document.querySelectorAll('.mp-limb')[1].click()"); await tick(700)
        mark("leg"); await tool("Side" if not ES else "lateral", 500); await hold(0, True); await drag(560, 300, 700, 320, 40); await hold(0, False); await tick(300); await hold(1, True); await tick(1700); await hold(1, False); await tick(800)
        await js("()=>document.querySelectorAll('.mp-limb')[0].click()"); await tick(600)
        await tool("Robot Arm" if not ES else "brazo robot", 700)
        mark("robot")
        for _ in range(520):
            st = await js(r"""()=>{const c=document.querySelector('.mp-cmd');if(!c||c.hidden)return 'done';const t=c.querySelector('b').textContent;const a=Number(document.querySelector('[data-r=ang]').textContent.replace('\u00b0',''));const H=i=>document.querySelectorAll('.mp-hold')[i];const set=(i,on)=>H(i).dispatchEvent(new PointerEvent(on?'pointerdown':'pointerup',{bubbles:true,pointerId:1}));
              const f=/BICEPS|B\u00cdCEPS/.test(t)&&!/TRI/.test(t), e=/TRICEPS|TR\u00cdCEPS/.test(t);
              if(f){set(1,false);set(0,true)}else if(e){set(0,false);set(1,true)}else{if(a<86){set(1,false);set(0,true)}else if(a>94){set(0,false);set(1,true)}else{set(0,true);set(1,true)}} return 'run'}""")
            await frame()
            if st == 'done': break
        await js("()=>{[0,1].forEach(i=>document.querySelectorAll('.mp-hold')[i].dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1})))}"); await tick(1400)
        mark("robotend"); await js("()=>{const b=document.querySelector('.mp-banner button');b&&b.click()}"); await tick(300)
        CAP[0] = False
        await js("()=>document.getElementById('fs').remove()")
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
