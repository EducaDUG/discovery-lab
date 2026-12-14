"""Computer Security (Cyber Cadet / Cyber Chief) trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-cyber.py <workdir> <en|es> <cadet|chief>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
SIM = sys.argv[3]
URL = f"https://morehumaned.com/discovery-lab/primary/computer-skills/primary-2-computer-skills/term-2/chapter-8-computer-security/sim-cyber-{SIM}/activity.html"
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

async def cinema(on):
    await js("document.querySelector('.cy-view').scrollIntoView({block:'center'})")
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .cy-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important}.tr-cine *:has(.cy-view){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .cy-hint,.tr-cine .cy-msg,.tr-cine .gk-mute{display:none!important}.tr-cine .site-head,.tr-cine .recfab,.tr-cine .a11y-fab,.tr-cine [class*=records],.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host{visibility:hidden!important}';
      document.head.append(st);}document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await tick(400)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()

async def wheel(dy, n=4, gap=200):
    await PG.mouse.move(640, 360)
    for _ in range(n): await PG.mouse.wheel(0, dy); await tick(gap)

async def rail(i, wait=1500):
    await js("(i)=>{document.querySelectorAll('.rail__step')[i].click();scrollTo(0,0)}", i); await tick(wait)

async def tab(t, wait=1500):
    await js("(t)=>document.querySelector(`.cy-tab[data-id=${t}]`).click()", t); await tick(wait)

async def press(sel, i=0, wait=500):
    ok = await js("([s,i])=>{const b=document.querySelectorAll(s)[i];if(!b)return false;b.click();return true}", [sel, i])
    if not ok: print("miss", sel, i, flush=True)
    await tick(wait)

async def solve(wait=900):
    """answer the last open multiple choice in the lab (wrong picks are retried)"""
    await js("()=>{const c=[...document.querySelectorAll('.cy-dock .cy-ask:not(.solved)')].pop();if(!c)return;for(const b of c.querySelectorAll('button')){if(c.classList.contains('solved'))break;b.click()}}")
    await tick(wait)

async def photo(src, n):
    await js("(s)=>{const i=[...document.querySelectorAll('img')].find(i=>i.offsetParent&&i.src.includes(s));i&&i.scrollIntoView({block:'center'})}", src)
    await tick(600); mark("photo")
    for k in range(n):
        await js("(k)=>{const b=[...document.querySelectorAll('button[aria-label]')].filter(b=>/^(Part|Parte) /.test(b.getAttribute('aria-label')));b[k]&&b[k].click()}", k)
        await tick(1300)

async def cadet():
    await rail(0, 2000); CAP[0] = True
    await photo("castle", 3)
    CAP[0] = False; await rail(4, 2500)
    await tab("trail"); await cinema(True); CAP[0] = True; mark("trail")
    for i in range(4): await press(".cy-dock .cy-opts button", i, 1100); await orbit(60, 0, 700)
    CAP[0] = False; await cinema(False); await tab("threats"); await cinema(True); CAP[0] = True; mark("zoo")
    await orbit(-200, 20, 3000); await solve(600); await solve(1800); await orbit(180, 0, 2500)
    CAP[0] = False; await cinema(False); await tab("gate"); await cinema(True); CAP[0] = True; mark("gate")
    await orbit(120, 20, 1800)
    for _ in range(2):
        await js("()=>{for(const b of document.querySelectorAll('.cy-dock .cy-card .cy-opts button')){if(b.disabled)break;b.click()}}"); await tick(2300)
    await orbit(-200, 0, 1500)
    CAP[0] = False; await cinema(False); await tab("fort"); await cinema(True); CAP[0] = True; mark("fort")
    await orbit(200, -20, 2000)
    for i in range(5): await press(".cy-dock .cy-opts button", i, 500)
    await press(".cy-dock .cy-go", 0, 100)
    await orbit(-320, 60, 7000); await wheel(-100, 4); await orbit(140, -30, 4000)
    CAP[0] = False; await cinema(False)

async def chief():
    await rail(0, 2000); CAP[0] = True
    await photo("fingerprint", 3)
    CAP[0] = False; await rail(4, 2500)
    await tab("pass"); await cinema(True); CAP[0] = True; mark("forge")
    for v in (6, 9, 12, 14):
        await js("(v)=>{const r=document.querySelector('.cy-dock input[type=range]');r.value=v;r.dispatchEvent(new Event('input'))}", v); await tick(450)
    for i in (0, 1, 2): await press(".cy-dock .cy-opts button", i, 500)
    await press(".cy-dock .cy-go", 0, 100); await orbit(220, 20, 3500)
    CAP[0] = False; await cinema(False); await tab("code"); await cinema(True); CAP[0] = True; mark("code")
    for v in (2, 5, 8, 11):
        await js("(v)=>{const r=document.querySelector('.cy-dock input[type=range]');r.value=v;r.dispatchEvent(new Event('input'))}", v); await tick(450)
    await press(".cy-dock .cy-card .cy-opts button", 0, 1700); await press(".cy-dock .cy-card .cy-opts button", 1, 1900)
    CAP[0] = False; await cinema(False); await tab("storm"); await cinema(True)
    await press(".cy-dock .cy-opts button", 0, 200); await press(".cy-dock .cy-opts button", 1, 200)
    CAP[0] = True; mark("storm"); await press(".cy-dock .cy-go", 0, 100); await orbit(-200, 20, 6000)
    CAP[0] = False; await tick(2500); await cinema(False); await tab("breach"); await cinema(True); CAP[0] = True; mark("breach")
    await orbit(260, 10, 3000)
    for _ in range(3): await solve(1400)
    await orbit(-180, 0, 2000)
    CAP[0] = False; await cinema(False)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for _ in range(900):
            await tick(100); await asyncio.sleep(0.05)
            if await js("()=>document.querySelectorAll('.rail__step').length>=10&&!!window.THREE"): break
        await tick(4000); await asyncio.sleep(3)
        await (cadet() if SIM == "cadet" else chief())
        # ---- quiz ----
        await rail(8, 1500)
        CAP[0] = True; mark("quiz")
        for _round in range(14):
            for _ in range(3):
                target = await js(r"""async()=>{const cfg=await (await fetch('config.json')).json();const all=[...(cfg.knowledgeCheckBank||[]),...(cfg.knowledgeCheck||[])].sort((a,b)=>b.id.length-a.id.length);
                  for(const i of document.querySelectorAll('main input[type=radio],main input[type=checkbox]')){if(i.disabled||i.dataset.tr||!i.closest('label')?.offsetParent)continue;const it=all.find(x=>i.name.includes(x.id));if(it&&[].concat(it.answer).includes(i.value)){document.querySelectorAll(`input[name='${i.name}']`).forEach(x=>x.dataset.tr=1);window.__q=i;return i.getBoundingClientRect().top-innerHeight*0.45}}return null}""")
                if target is None: break
                for _ in range(10): await js(f"window.scrollBy(0,{target/10})"); await frame()
                await js("()=>(window.__q.closest('label')||window.__q).click()"); await tick(350)
            done = await js(r"""()=>{const b=[...document.querySelectorAll('main button')].find(x=>x.offsetParent&&!x.disabled&&!x.closest('.rail')&&/check my|comprobar|next question|siguiente pregunta/i.test(x.textContent));if(!b)return true;b.click();return false}""")
            await tick(500)
            if done: break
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
