"""Result Inspector trailer recorder, frame-exact (virtual clock): the page's timers, rAF and clocks only advance when
we step them, and a screenshot is saved after every 1/30 s step, so the footage can never stutter.
usage: python record-result-inspector.py <workdir> <en|es>   -> <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/primary/computer-skills/primary-2-computer-skills/term-2/chapter-7-search-engines/sim-result-inspector/activity.html"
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
    await js("document.querySelector('.ar-view').scrollIntoView({block:'center'})")
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .ar-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important}.tr-cine .simonly,.tr-cine main,.tr-cine .shell{transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine header,.tr-cine .a11y-fab,.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host,.tr-cine .ar-hint,.tr-cine .ar-msg{visibility:hidden!important}';
      document.head.append(st);}document.documentElement.classList.toggle('tr-cine',on);window.dispatchEvent(new Event('resize'));}""", on)
    await tick(500)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()

async def wheel(dy, n=5, gap=200):
    await PG.mouse.move(640, 360)
    for _ in range(n): await PG.mouse.wheel(0, dy); await tick(gap)


async def stn(i):
    await js("(i)=>document.querySelectorAll('.ar-st')[i].click()", i)

async def panel():
    await js("()=>{const p=document.querySelector('.ar-panel:not([hidden])');p.scrollIntoView({block:'center'})}"); await tick(500)

async def ct(sel, text=None, wait=500):
    r = await js(r"""([sel,t])=>{const p=document.querySelector('.ar-panel:not([hidden])');const e=[...p.querySelectorAll(sel)].find(b=>!b.disabled&&(!t||b.textContent.trim().toLowerCase().includes(t.toLowerCase())));if(!e)return false;e.click();return true}""", [sel, text])
    if not r: print("miss", sel, text, flush=True)
    await tick(wait)

async def ads_round(wrong=True):
    if wrong:
        await js("()=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-res')].find(b=>!b.querySelector('em')).click()}"); await tick(1100)
    for _ in range(3):
        await js("()=>{const p=document.querySelector('.ar-panel:not([hidden])');const b=[...p.querySelectorAll('.sr-res')].find(b=>b.querySelector('em')&&!b.dataset.state);b&&b.click()}"); await tick(500)
    await tick(1800)

EXT = {'.html':'webpage|página web','.htm':'webpage|página web','.pdf':'pdf','.pptx':'presentation|presentación','.xlsx':'spreadsheet|hoja','.docx':'word'}
async def link(wrong=False):
    x = await js("()=>document.querySelector('.ar-panel:not([hidden]) .sr-addr mark')?.textContent")
    if not x: return
    keys = EXT[x].split("|")
    if wrong:
        await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>!k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", keys); await tick(1100)
    await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", keys); await tick(1500)

AIV = ["ok", "check", "bias", "ok", "check"]
async def ai(i, wrong=False):
    await js("(i)=>document.querySelector('.ar-panel:not([hidden])').querySelectorAll('.sr-sent')[i].click()", i); await tick(900)
    if wrong:
        w = {"ok":"bias","check":"ok","bias":"ok"}[AIV[i]]
        await js("(v)=>document.querySelector(`.ar-panel:not([hidden]) .sr-verd [data-v=${v}]`).click()", w); await tick(900)
    await js("(v)=>document.querySelector(`.ar-panel:not([hidden]) .sr-verd [data-v=${v}]`).click()", AIV[i]); await tick(1700)

RELK = ["relevant|relevante", "recent|reciente", "evidence|pruebas", "another|otra"]
async def rel(i, wrong=False):
    k = RELK[i].split("|")
    if wrong:
        await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>!k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", k); await tick(1000)
    await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", k); await tick(2000)

COM = [["good","demasiado bueno"],["parece normal","looks fine"],["anger","enfadar"],["surprising","sorprendente"],["looks fine","parece normal"],["missing","faltan"]]
async def com(i, wrong=False):
    k = COM[i]
    if wrong:
        await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>!k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", k); await tick(900)
    await js("(k)=>{const p=document.querySelector('.ar-panel:not([hidden])');[...p.querySelectorAll('.sr-opt')].find(b=>k.some(z=>b.textContent.toLowerCase().includes(z))).click()}", k); await tick(1700)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await tick(4500)
        await js("document.querySelector('.ar-view').scrollIntoView({block:'center'})"); await tick(300)
        await cinema(True); await tick(800)
        CAP[0] = True
        # ---- overview: orbit and fly between the five pods ----
        mark("whole"); await orbit(-260, 0, 3500)
        for i in (1, 2): await stn(i); await orbit(120, 0, 1800)
        await stn(0)
        await cinema(False)
        # ---- 1 ads ----
        await panel(); mark("ads"); await ads_round(True)
        await cinema(True); mark("cin1"); await tick(300)
        await js("()=>{const p=document.querySelector('.ar-panel:not([hidden])');for(let r=0;r<2;r++){}}")
        for _ in range(2): await ads_round(False)
        await orbit(140, 0, 2200); await cinema(False)
        # ---- 2 links ----
        await stn(1); await tick(900); await panel(); mark("links")
        await link(True); await link(False); await link(False)
        await cinema(True)
        for _ in range(5): await link(False)
        mark("cin2"); await orbit(-160, 20, 2600); await cinema(False)
        # ---- 3 ai ----
        await stn(2); await tick(900); await panel(); mark("ai")
        await ai(0, True); await ai(1); await ai(2)
        await cinema(True); await ai(3); await ai(4); mark("cin3"); await orbit(170, 0, 2600); await cinema(False)
        # ---- 4 reliability ----
        await stn(3); await tick(900); await panel(); mark("reliable")
        await rel(0, True); await rel(1)
        await cinema(True); await rel(2); await rel(3); mark("cin4"); await orbit(-170, 0, 2600); await cinema(False)
        # ---- 5 common sense ----
        await stn(4); await tick(900); await panel(); mark("common")
        await com(0, True); await com(1); await com(2)
        await cinema(True)
        for i in (3, 4, 5): await com(i)
        mark("cin5"); await tick(600)
        await js("()=>document.querySelector('.ar-banner')?.remove()"); await orbit(180, 0, 2600); await cinema(False)
        # ---- quiz ----
        await js("()=>document.querySelector('.q').scrollIntoView({block:'start'})"); await tick(500)
        mark("quiz")
        ANS = [["b"],["a","c","d"],["c"],["d"],["a"],["b"],["d"],["a"],["c"],["a","c","e"]]
        names = await js("()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}")
        for qi, nm in enumerate(names[:10]):
            target = await js("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e.getBoundingClientRect().top-innerHeight*0.38}", nm)
            for _ in range(14): await js(f"window.scrollBy(0,{target/14})"); await frame()
            for v in ANS[qi]:
                await js("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);i&&(i.closest('label')||i).click()}", [nm, v]); await tick(220)
            await tick(150)
        await click("Comprobar mis" if ES else "Check my answers", 300)
        mark("check"); await tick(2200)
        await js("document.querySelector('.dl-unlock [data-u=go]')?.click()"); await tick(1200)
        CAP[0] = False
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})"); await tick(500)
        await PG.focus("#student-name"); await PG.keyboard.type("Alex Rivera"); await tick(300)
        async with PG.expect_download(timeout=120000) as dl:
            await js(r"""()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/generate|generar/i.test(b.innerText));b.click()}""")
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
