"""Cell Kingdoms trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-prokaryotes.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "http://localhost:8099/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-prokaryotes-eukaryotes-lab/activity.html"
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
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}.dl-toast-host,.dl-toast{display:none!important}::-webkit-scrollbar{display:none}';document.head.append(s)});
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
      st.textContent='.tr-cine .sc-stage{position:fixed!important;left:50%!important;top:0!important;transform:translateX(-50%)!important;height:100vh!important;width:auto!important;max-width:none!important;z-index:2147483000!important;border-radius:0!important;box-shadow:0 0 0 100vmax #040b17!important}.tr-cine .sc-stage--wide,.tr-cine .sc-stage--dive{aspect-ratio:16/9!important}.tr-cine *:has(.sc-stage){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important;backdrop-filter:none!important}.tr-cine .site-head,.tr-cine .recfab,.tr-cine [aria-label=\"Reading and accessibility settings\"]{visibility:hidden!important}';document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on); if(!on)document.querySelector('.sc-stage')?.scrollIntoView({block:'center'})}""", on)
    await tick(600)

IX = {'Orient': 0, 'Observation': 1, 'Question': 2, 'Hypothesis': 3, 'Experiment': 4, 'Record': 5, 'Explain': 6, 'Apply': 7, 'Check': 8, 'Evidence': 9}
async def stage(name):
    await js("(i)=>document.querySelectorAll('nav button[type=button]')[i].click()", IX[name]); await tick(700)
async def station(i):
    await js("(i)=>{const b=[...document.querySelectorAll('button')].filter(b=>/^(station|estaci)/i.test(b.innerText.trim()))[i];b.click()}", i); await tick(900)
async def pill(label):
    await js("(t)=>{const b=[...document.querySelectorAll('.sc-pill')].find(b=>b.offsetParent&&b.innerText.toLowerCase().includes(t.toLowerCase()));b&&b.click()}", label); await tick(700)
async def hots(n, gap=500):
    for _ in range(n):
        await js("()=>{const h=[...document.querySelectorAll('.sc-hot:not(.seen)')].find(x=>x.offsetParent);h&&h.click()}"); await tick(gap)
async def drag(dx, steps=14):
    r = await js("()=>{const c=document.querySelector('.sc-dive canvas');const r=c.getBoundingClientRect();return [r.left+r.width*.5,r.top+r.height*.5]}")
    x, y = r; await PG.mouse.move(x - dx / 2, y); await PG.mouse.down()
    for i in range(steps): await PG.mouse.move(x - dx / 2 + dx * (i + 1) / steps, y + 6 * (i % 3)); await tick(33)
    await PG.mouse.up(); await tick(300)
async def scan(k):
    await js("(k)=>document.querySelector(`.sc-scan[data-k=${k}]`)?.click()", k); await tick(800)
async def verdict(v):
    await js("(v)=>document.querySelector(`.sc-verdict .sc-opt[data-v=${v}]`)?.click()", v); await tick(1500)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');localStorage.setItem('dl-sfx','off');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        PG.on('console', lambda m: print('console', m.text, flush=True) if m.type in ('error',) else None)
        PG.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(3000)
        await stage("Experiment"); await tick(600)
        await js("document.querySelector('.sc-pill').scrollIntoView({block:'start'})"); await tick(500)
        await cinema(True); CAP[0] = True; await tick(400)
        mark("watch")
        await hots(2); await tick(400)
        await pill("Bacterium"); await hots(3); await tick(300)
        await pill("Animal cell"); await hots(3); await tick(300)
        await pill("Plant cell"); await hots(3); await tick(900)
        await cinema(False)
        await station(1); await js("document.querySelector('.sc-stage--dive').scrollIntoView({block:'start'})"); await tick(500)
        await cinema(True); mark("dive"); await tick(900)
        await drag(380); await tick(400); await drag(-260)
        await cinema(False); await pill("Animal cell"); await js("document.querySelector('.sc-stage--dive').scrollIntoView({block:'start'})"); await tick(500)
        await cinema(True); await tick(900); await drag(420); await tick(400); await drag(-300); await tick(500)
        await cinema(False); await pill("Plant cell"); await js("document.querySelector('.sc-stage--dive').scrollIntoView({block:'start'})"); await tick(500)
        await cinema(True); await tick(900); await drag(360); await tick(1200)
        await cinema(False)
        await station(2); await js("document.querySelector('.sc-specimg').scrollIntoView({block:'center'})"); await tick(600)
        mark("scan")
        await scan("dna"); await tick(500); await scan("size"); await tick(500); await verdict("pro"); await tick(600)
        await pill("cheek"); await scan("dna"); await tick(400); await scan("wall"); await tick(400); await verdict("euk"); await tick(500)
        await pill("Anabaena"); await scan("dna"); await tick(500); await verdict("pro"); await tick(500)
        mark("scale")
        await station(3); await js("document.querySelector('.sc-stage, svg, .sc-lede')?.scrollIntoView({block:'start'})"); await tick(700)
        for lab_ in ("Animal", "Euglena", "Plant"):
            await pill(lab_)
            await js("()=>{const r=document.querySelector('input[type=range]');if(r){r.value=Math.round(+r.max*.5);r.dispatchEvent(new Event('input',{bubbles:true}))}}"); await tick(300)
            await js("()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/release|suelta/i.test(b.innerText))?.click()"); await tick(2800)
        await stage("Check"); await js("document.querySelector('.q')?.scrollIntoView({block:'center'})"); await tick(500)
        mark("quiz")
        for i in range(4):
            await js("()=>{const l=[...document.querySelectorAll('label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled);l&&l.click()}"); await tick(450)
            await js("()=>[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/next question|siguiente/i.test(b.innerText)&&!b.disabled)?.click()"); await tick(500)
        await js("()=>[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/check my answers|comprobar/i.test(b.innerText))?.click()"); await tick(1600)
        mark("check"); await tick(700)
        for _ in range(12):
            await js("()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(later|m.s tarde)/i.test(b.innerText.trim()))?.click()"); await tick(250)
        CAP[0] = False
        await stage("Evidence")
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.focus("#student-name"); await PG.keyboard.type("Alex Rivera"); await tick(300)
        await asyncio.to_thread(subprocess.run, [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "pdf-prokaryotes.py"), OUT, LANG], check=True)
        CAP[0] = True; mark("pdf"); await tick(300); mark("end"); await tick(300)
        await ctx.close(); await b.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
