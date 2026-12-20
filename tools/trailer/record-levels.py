"""Zoom Chain trailer recorder, frame-exact (virtual clock), adapted from record-specialised-cells.py.
usage: python record-levels.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
PORT = os.environ.get("TRPORT", "8606")
URL = f"http://localhost:{PORT}/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-levels-of-organisation-lab/activity.html"
OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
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

async def cinema(on):
    await js(r"""(on)=>{let st=document.getElementById('trc'); if(!st){st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .lv-stage:not(.lv-stage--lab){position:fixed!important;left:50%!important;top:0!important;transform:translateX(-50%)!important;height:100vh!important;width:auto!important;aspect-ratio:900/700!important;max-width:none!important;z-index:2147483000!important;border-radius:0!important;box-shadow:0 0 0 100vmax #040b17!important}.tr-cine *:has(.lv-stage){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important;backdrop-filter:none!important}.tr-cine .site-head,.tr-cine [aria-label=\"Reading and accessibility settings\"]{visibility:hidden!important}.tr-cine .lv-stage canvas{width:100%!important;height:100%!important}';document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on); if(!on)document.querySelector('.lv-stage')?.scrollIntoView({block:'center'})}""", on)
    await tick(500)

async def stage(name):
    await js("(i)=>document.querySelectorAll('nav button[type=button]')[i].click()", {'Orient': 0, 'Observation': 1, 'Question': 2, 'Hypothesis': 3, 'Experiment': 4, 'Record': 5, 'Explain': 6, 'Apply': 7, 'Check': 8, 'Evidence': 9}[name]); await tick(700)
async def tab(i):
    await js("(i)=>document.querySelectorAll('.lv-tab')[i].click()", i); await tick(700)
async def side(i):
    await js("(i)=>document.querySelectorAll('.lv-sides .lv-pill')[i].click()", i); await tick(500)
async def step(i):
    await js("(i)=>document.querySelectorAll('.lv-chain .lv-step')[i].click()", i); await tick(900)
async def hots(n, gap=450):
    for _ in range(n):
        await js("()=>{const h=[...document.querySelectorAll('.lv-hot:not(.seen)')].find(x=>x.offsetParent);h&&h.click()}"); await tick(gap)
async def ladder(side_i):
    await js("(i)=>document.querySelectorAll('.lv-sides2 .lv-pill')[i].click()", side_i); await tick(500)
    for l in range(6):
        await js("(l)=>document.querySelector(`.lv-cardpic[data-l='${l}']`)?.click()", l); await tick(350)
        await js("(l)=>document.querySelector(`.lv-rung:not(.filled)[data-l='${l}']`)?.click()", l); await tick(650)
async def detect(n):
    for _ in range(n):
        await js("""async()=>{const {ITEMS}=await import('./levels-data.js?v=1');const nm=document.querySelector('.lv-bigcard b')?.innerText;
          const it=ITEMS.find(x=>x.n[0]===nm||x.n[1]===nm);const bins=document.querySelectorAll('.lv-bin');if(it&&bins.length)bins[it.lvl].click()}"""); await tick(1500)
async def phototap(pi, k, miss=False):
    await js("""async ([pi,k,miss])=>{const {PHOTOS}=await import('./levels-data.js?v=1');const ph=document.querySelector('.lv-pbody .lv-photo');const r=ph.getBoundingClientRect();const t=miss?[.03,.03]:PHOTOS[pi].prompts[k].t[0];
      ph.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+t[0]*r.width,clientY:r.top+t[1]*r.height}))}""", [pi, k, miss])
async def verdict(pi):
    await js("""async (pi)=>{const {PHOTOS}=await import('./levels-data.js?v=1');document.querySelectorAll('.lv-verdict .lv-bin')[PHOTOS[pi].verdict[1]]?.click()}""", pi)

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
        await js("document.querySelector('.lv-stage').scrollIntoView({block:'center'})"); await tick(500)
        await cinema(True); CAP[0] = True; await tick(400)
        mark("watch")
        await hots(2); await step(1); await hots(2); await step(2); await hots(2)
        await js('()=>document.querySelector(\'[data-a="3d"]\').click()'); await tick(1400)
        await step(3); await hots(2)
        await step(4); await tick(900); await step(5); await tick(1200)
        await side(1); await step(0); await hots(2); await step(3); await hots(2); await step(4); await tick(1000); await step(5); await tick(1400)
        await cinema(False)
        await tab(1); await js("document.querySelector('.lv-ladwrap').scrollIntoView({block:'center'})"); await tick(500)
        mark("ladder")
        await ladder(0); await tick(500); await ladder(1); await tick(900)
        await tab(2); await js("document.querySelector('.lv-bigcard').scrollIntoView({block:'center'})"); await tick(500)
        mark("detect")
        await detect(6); await tick(300)
        await tab(3); await js("document.querySelector('.lv-pbody .lv-photo').scrollIntoView({block:'center'})"); await tick(700)
        mark("photo")
        await phototap(0, 0, True); await tick(900); await phototap(0, 0); await tick(1700)
        await phototap(0, 1); await tick(1700)
        await phototap(0, 2); await tick(1700); await verdict(0); await tick(1500)
        await js("(i)=>document.querySelectorAll('.lv-pills--photo .lv-pill')[i].click()", 3); await tick(700)
        await js("document.querySelector('.lv-pbody .lv-photo').scrollIntoView({block:'center'})"); await tick(500)
        await phototap(3, 0); await tick(1700); await phototap(3, 1); await tick(1700)
        mark("lab")
        await tab(4); await js("document.querySelector('.lv-labbody').scrollIntoView({block:'center'})"); await tick(900)
        async def run(): await js("()=>document.querySelector('#lv-run').click()"); await tick(3300)
        async def tog(k): await js("(k)=>document.querySelector(`.lv-tog[data-k='${k}']`)?.click()", k); await tick(500)
        await run(); await tog("xyl"); await run(); await tog("xyl"); await tog("pal"); await run(); await tog("pal")
        mark("labok")
        await js("(i)=>document.querySelectorAll('.lv-pills--lab .lv-pill')[i].click()", 1); await tick(800)
        await run(); await tog("valve"); await run()
        await stage("Check"); await js("document.querySelector('.q[data-qid^=\"s\"]')?.scrollIntoView({block:'center'})"); await tick(500)
        mark("quiz")
        for i in range(4):
            await js("()=>{const l=[...document.querySelectorAll('.q label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled);l&&l.click()}"); await tick(450)
            await js("()=>[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/next question|siguiente/i.test(b.innerText)&&!b.disabled)?.click()"); await tick(500)
        await js("()=>{const l=[...document.querySelectorAll('.q label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled);l&&l.click()}"); await tick(400)
        await js("()=>[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/check my answers|comprobar/i.test(b.innerText))?.click()"); await tick(1600)
        mark("check"); await tick(700)
        for _ in range(12):
            await js("()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(later|m.s tarde)/i.test(b.innerText.trim()))?.click()"); await tick(250)
        CAP[0] = False
        await stage("Evidence")
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.focus("#student-name"); await PG.keyboard.type("Alex Rivera"); await tick(300)
        await asyncio.to_thread(subprocess.run, [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "pdf-levels.py"), OUT, LANG], check=True)
        CAP[0] = True; mark("pdf"); await tick(300); mark("end"); await tick(300)
        await ctx.close(); await b.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
