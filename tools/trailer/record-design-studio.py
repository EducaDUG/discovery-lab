"""Design Studio trailer recorder (virtual clock). usage: python record-word-workshop.py <workdir> <en|es>"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = f"https://morehumaned.com/discovery-lab/primary/computer-skills/primary-2-computer-skills/term-2/chapter-9-word-processing/sim-design-studio/activity.html"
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

async def view(shot, on=True):
    await js(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .ww-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important}.tr-cine *:has(.ww-view){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important;position:static!important}.tr-cine .ww-msg,.tr-cine .site-head,.tr-cine .a11y-fab,.tr-cine .dl-toast-host{visibility:hidden!important}';
      document.head.append(st);}document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await tick(300)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()

async def station(i):
    await js("(i)=>document.querySelectorAll('.ww-st')[i].click()", i); await tick(1600)

async def click(start, wait=700):
    ok = await js("(t)=>{const b=[...document.querySelectorAll('.simonly button')].find(b=>b.textContent.trim().startsWith(t)&&!b.disabled);if(b)b.click();return !!b}", start)
    if not ok: print("miss", start, flush=True)
    await tick(wait)

async def blk(i):
    await js("(i)=>document.querySelectorAll('.ww-blk')[i].click()", i); await tick(600)

async def tap(label, wait):
    await js("(l)=>document.querySelector(`.ww-t[aria-label='${l}']`).click()", label); await tick(wait)

async def word(t):
    await js("(t)=>[...document.querySelectorAll('.ww-w')].find(b=>b.textContent===t).click()", t); await tick(800)

async def select(text):
    await js("(t)=>{const a=document.querySelector('.ww-ed');const i=a.value.indexOf(t);a.focus({preventScroll:true});a.setSelectionRange(i,i+t.length)}", text)

async def seg(row, col, wait=500):
    await js("([r,c])=>document.querySelectorAll('.ww-seg')[r].children[c].click()", [row, col]); await tick(wait)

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
            if await js("()=>!!document.querySelector('.ww-view canvas')"): break
        await tick(3000); await asyncio.sleep(3)
        await station(0); await view("m"); CAP[0] = True; mark("type")
        await blk(0); await click("Arial"); await click("24 pt"); await tap(T("Bold", "Negrita"), 900)
        await blk(1); await click(T("Heading 1", "Encabezado 1"), 1200); await blk(3); await click(T("Heading 2", "Encabezado 2"), 1000); await orbit(130, 10, 1500)
        CAP[0] = False; await station(1); CAP[0] = True; mark("layout")
        await click(T("Landscape", "Horizontal")); await click(T("Print this job", "Imprimir el encargo"), 1800)
        await click(T("Portrait", "Vertical")); await click(T("Print this job", "Imprimir el encargo"), 1600)
        await click(T("Centre", "Centro")); await click(T("Justify", "Justificado")); await click("2.0"); await orbit(-160, 0, 1500)
        CAP[0] = False; await station(2); CAP[0] = True; mark("proof")
        await tick(900); await word(T("pengiun", "pingüno")); await click(T("penguin", "pingüino"), 1100)
        await word(T("are", "es")); await click(T("is", "son"), 1100); await word(T("there", "asen")); await click(T("their", "hacen"), 1300); await orbit(140, 0, 1200)
        CAP[0] = False; await station(3); CAP[0] = True; mark("find")
        await js("(v)=>{const i=document.querySelector('.ww-in');i.value=v;i.dispatchEvent(new Event('input'))}", T("blue", "azul")); await tick(1200)
        await click(T("Find next", "Buscar siguiente"), 1000); await click(T("Replace all", "Reemplazar todo"), 2400); await orbit(-140, 0, 1200)
        CAP[0] = False; await station(4); CAP[0] = True; mark("judge")
        for i, k in enumerate((0, 1, 1, 0)): await js("([i,k])=>document.querySelectorAll('.ww-who')[i].querySelectorAll('.ww-seg button')[k].click()", [i, k]); await tick(1200)
        await orbit(200, 0, 1500)
        CAP[0] = False; await view("", False)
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
