"""Whale Lab trailer recorder (virtual clock). usage: python record-one-breath.py <workdir> <en|es>"""
import sys, asyncio, os, subprocess, base64
from playwright.async_api import async_playwright
URL = f"http://localhost:8101/secondary/us-pathway/high-school/marine-science/module-3-marine-mammal-adaptations/sim-whale-lab/activity.html"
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
      html[data-tr] .ob-how,html[data-tr] .ob-wm{display:none!important}
      html[data-tr] .site-head,html[data-tr] .a11y-fab,html[data-tr] .dl-toast-host,html[data-tr] .dl-weather{visibility:hidden!important}
      html[data-tr=split] .ob-main{position:fixed!important;inset:0!important;z-index:2147483000!important;display:grid!important;grid-template-columns:840px 440px!important;background:#030e1e}
      html[data-tr=split] .ob-stage{width:840px!important;height:720px!important;max-height:none!important}
      html[data-tr=split] .ob-panel{padding:12px 20px!important;gap:9px!important;zoom:.82}
      html[data-tr=split] .dr-host{width:840px!important}html[data-tr=split] .dr-view{width:840px!important;height:720px!important;aspect-ratio:auto!important}
      html[data-tr=full] .ob-stage{position:fixed!important;inset:0!important;width:1280px!important;height:720px!important;max-height:none!important;aspect-ratio:auto!important;object-fit:contain!important;background:#030e1e!important;z-index:2147483000!important}`;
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

async def slide(a, b, ms, sid='obB'):
    n = max(2, round(ms / DT))
    for i in range(n + 1):
        f = i / n; e = f * f * (3 - 2 * f)
        await js("([id,v])=>{const r=document.getElementById(id);r.value=v;r.dispatchEvent(new Event('input'))}", [sid, a + (b - a) * e]); await frame()


async def b(i, wait=600):
    ok = await js("(i)=>{const e=document.getElementById(i);if(e)e.click();return !!e}", i)
    if not ok: print("miss", i, flush=True)
    await tick(wait)

async def pick(i, wait=900):
    await js("(i)=>document.querySelector('.ob-panel [data-q=\"'+i+'\"]').click()", i); await tick(wait)

async def sl(i, v, ms=1400):
    cur = await js("(i)=>+document.getElementById(i).value", i)
    await slide(cur, v, ms, i)

async def pred(i=0):
    await js("(i)=>{const b=document.querySelector('.ob-panel [data-p=\"'+i+'\"]');if(b)b.click()}", i); await tick(900)

async def main():
    global PG, CDP
    async with async_playwright() as p:
        br = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await br.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-sfx','off');" + CLOCK)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        PG.on('console', lambda m: print('console', m.text, flush=True) if m.type == 'error' else None)
        await PG.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for _ in range(900):
            await tick(100); await asyncio.sleep(0.05)
            if await js("()=>!!document.querySelector('.ob-stage')"): break
        await tick(3000); await asyncio.sleep(3)
        async def clk(sel, wait=700):
            ok = await js("(s)=>{const b=document.querySelector(s);if(b)b.click();return !!b}", sel)
            if not ok: print("miss", sel, flush=True)
            await tick(wait)
        async def cell(i, wait=700):
            await js("(i)=>{const c=document.querySelector('canvas.ob-stage'),r=c.getBoundingClientRect(),P=[[382,187],[897,187],[382,537],[897,537]][i];c.dispatchEvent(new MouseEvent('click',{clientX:r.left+P[0]*r.width/1280,clientY:r.top+P[1]*r.height/720,bubbles:true}))}", i); await tick(wait)
        async def key(k, ms):
            try: await js("(k)=>{try{(document.querySelector('.dr-view canvas')||window).dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k==' '?'Space':k,bubbles:true}))}catch(e){console.log(e)}}", k)
            except Exception as ex: print("keyerr", k, str(ex)[:80], flush=True)
            await tick(ms)
            await js("(k)=>window.dispatchEvent(new KeyboardEvent('keyup',{key:k,code:k==' '?'Space':k,bubbles:true}))", k)
        await tab(0); await cine("split"); CAP[0] = True; mark("sort")
        await tick(1000); await pred(1)
        order = await js("()=>window.__whale.st.m1.order")
        for i, w in enumerate(order):
            await cell(i, 500); await clk('[data-grp="%s"]' % ('M' if w in ('blue', 'humpback') else 'O'), 700)
        await clk("#m1e1", 1500); await clk("#m1bk", 600); await clk("#m1chk", 2200)
        CAP[0] = False; await cine(""); await tab(1); await cine("split"); CAP[0] = True; mark("feed")
        await tick(800); await pred(1); await sl("m2a", 12, 900); await b("m2gulp", 2400); await sl("m2a", 6, 1400); await b("m2gulp", 2800)
        CAP[0] = False; await cine(""); await tab(2); await cine("split"); CAP[0] = True; mark("sound")
        await tick(800); await pred(2)
        for r in (15, 30, 45):
            await clk('[data-r="%d"]' % r, 500); await b("m3send", 2300)
        CAP[0] = False; await cine(""); await tab(5); await cine("split"); CAP[0] = True; mark("drive")
        await tick(600); await clk('.dr-wcard[data-w="humpback"]', 900)
        await js("()=>{const g=[...document.querySelectorAll('button')].find(b=>/Dive in/.test(b.textContent)||/Sumergirse/i.test(b.textContent));g&&g.click()}"); await tick(2600)
        await key("ArrowDown", 2600); await key("e", 900); await key("ArrowRight", 1400)
        await key("ArrowDown", 2600); await key("e", 900)
        await js("()=>{const D=window.__whaleDrive,c=D.W.herring.list.find(c=>c.alive);if(c){D.S.pos.set(c.x-26,-14,c.z-4);D.S.yaw=Math.PI/2}}"); await tick(1500)
        await key("q", 1800); await key(" ", 2600); await tick(600)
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
        await ctx.close(); await br.close()
    open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", OUT + "/raw.mp4"], check=True)
    print("frames", N[0])

asyncio.run(main())
