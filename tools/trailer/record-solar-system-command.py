import sys, asyncio, time
from playwright.async_api import async_playwright
URL = (sys.argv[3] if len(sys.argv)>3 else "https://morehumaned.com/discovery-lab/secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-solar-system-command/activity.html")
OUT = sys.argv[1]
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
ES = LANG == "es"
T0 = time.time(); marks = []; PG = None; NMARK = [0]

async def flash():
    i = NMARK[0]; NMARK[0] += 1
    await PG.evaluate("""(i)=>{const w=document.createElement('div');w.style.cssText='position:fixed;right:0;bottom:0;height:12px;display:flex;z-index:2147483647';
      for(let b=4;b>=0;b--){const s=document.createElement('div');s.style.cssText='width:12px;height:12px;background:'+((i>>b)&1?'#fff':'#000');w.append(s);}
      const m=document.createElement('div');m.style.cssText='width:12px;height:12px;background:#ff00ff';w.append(m);
      document.body.append(w);setTimeout(()=>w.remove(),1500)}""", i)

def mark(name):
    marks.append((name, round(time.time() - T0, 2))); print(name, marks[-1][1], flush=True)

async def click(pg, text, wait=1500, nth=0):
    ok = await pg.evaluate(r"""([t,n])=>{const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));const b=bs[n];if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true}""", [text, nth])
    if not ok: print("miss", text, flush=True)
    await pg.wait_for_timeout(wait)

async def cinema(pg, on):
    if not on:
        await flash(); mark(f"cut{NMARK[0]}")
    await pg.evaluate(r"""(on)=>{
      if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
        st.textContent='.tr-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;aspect-ratio:auto!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;border:0!important}.tr-full .ssc-inset{width:30%!important}body.tr-cine .dl-ask-btn,body.tr-cine .dl-toast-host,body.tr-cine [class*=toast]{visibility:hidden!important}';
        document.head.append(st);}
      if(on){const c=[...document.querySelectorAll('.ssc-stage')].filter(e=>e.offsetParent).sort((a,b)=>Math.abs(a.getBoundingClientRect().top+a.offsetHeight/2-innerHeight/2)-Math.abs(b.getBoundingClientRect().top+b.offsetHeight/2-innerHeight/2))[0];
        if(!c)return; const ph=document.createElement('div');ph.id='trph';c.before(ph);document.body.append(c);c.classList.add('tr-full');document.body.classList.add('tr-cine');window.__trs=c;}
      else{const c=window.__trs,ph=document.getElementById('trph');if(c&&ph){ph.replaceWith(c);c.classList.remove('tr-full')}document.body.classList.remove('tr-cine');window.__trs=null;}
      window.dispatchEvent(new Event('resize'));}""", on)
    await pg.wait_for_timeout(900)

async def orbit(pg, dx, dy, ms):
    vw = await pg.evaluate("innerWidth"); vh = await pg.evaluate("innerHeight")
    cx, cy = vw / 2, vh / 2; steps = int(ms / 40)
    await pg.mouse.move(cx, cy); await pg.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await pg.mouse.move(cx + dx * e, cy + dy * e); await pg.wait_for_timeout(40)
    await pg.mouse.up()


async def rail(pg, n):
    await pg.evaluate("(n)=>document.querySelectorAll('.rail__step')[n-1].click()", n); await pg.wait_for_timeout(1200)

async def stage_view(pg, nth=0):
    await pg.evaluate("(n)=>{const s=document.querySelectorAll('.ssc-stage')[n];s&&s.scrollIntoView({block:'center'})}", nth); await pg.wait_for_timeout(400)

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await pg.wait_for_function("document.querySelectorAll('.rail__step').length>0", timeout=240000); await pg.wait_for_timeout(2500)
        # Orient: formation timeline
        await stage_view(pg); await cinema(pg, True)
        await click(pg, "4.6", 300)
        await flash(); mark("form"); await orbit(pg, -260, 40, 5000); await pg.wait_for_timeout(2500)
        await cinema(pg, False)
        # Experiment: orbit lab
        await rail(pg, 5)
        await pg.evaluate("()=>{const b=[...document.querySelectorAll('.ssc-tab')][0];b&&b.click()}"); await pg.wait_for_timeout(800)
        await click(pg, "e≈0.8", 400); await click(pg, "▶", 600)
        await stage_view(pg); await cinema(pg, True)
        await flash(); mark("orbit"); await orbit(pg, 200, -160, 4500); await pg.wait_for_timeout(2500)
        await flash(); mark("orbit2"); await orbit(pg, -300, 120, 4000)
        await cinema(pg, False)
        await click(pg, "C)", 300); await click(pg, "Log", 600)
        # eclipse studio
        await pg.evaluate("()=>{const b=[...document.querySelectorAll('.ssc-tab')][1];b&&b.click()}"); await pg.wait_for_timeout(1500)
        await stage_view(pg); await cinema(pg, True)
        await pg.evaluate("()=>{const r=[...document.querySelectorAll('input[type=range]')].find(e=>e.offsetParent&&e.closest('.ssc-ctl'));window.__r=r}")
        await pg.evaluate("(v)=>{const r=window.__r;r.value=330;r.dispatchEvent(new Event('input'))}", 0); await pg.wait_for_timeout(300)
        await flash(); mark("eclipse")
        for v in range(330, 361, 2):
            await pg.evaluate("(v)=>{const r=window.__r;if(r){r.value=v%360;r.dispatchEvent(new Event('input'))}}", v); await pg.wait_for_timeout(90)
        await orbit(pg, 160, -40, 3200)
        await pg.evaluate("(v)=>{const r=window.__r;r.value=150;r.dispatchEvent(new Event('input'))}", 0); await pg.wait_for_timeout(300)
        await flash(); mark("lunar")
        for v in range(150, 181, 2):
            await pg.evaluate("(v)=>{const r=window.__r;if(r){r.value=v;r.dispatchEvent(new Event('input'))}}", v); await pg.wait_for_timeout(90)
        await orbit(pg, -180, 50, 3200)
        await cinema(pg, False)
        # sun dive
        await pg.evaluate("()=>{const b=[...document.querySelectorAll('.ssc-tab')][2];b&&b.click()}"); await pg.wait_for_timeout(1500)
        await click(pg, "Auto", 200)
        await stage_view(pg); await cinema(pg, True)
        await flash(); mark("sun"); await orbit(pg, 180, -40, 4500); await pg.wait_for_timeout(3500)
        await cinema(pg, False); await click(pg, "☀", 300); await stage_view(pg); await cinema(pg, True)
        await flash(); mark("flare"); await orbit(pg, -200, 60, 3500)
        await cinema(pg, False)
        # quiz
        await rail(pg, 9)
        await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(400)
        await flash(); mark("quiz")
        H = await pg.evaluate("document.body.scrollHeight-innerHeight")
        for i in range(60):
            await pg.evaluate(f"window.scrollBy(0,{max(H,600)/90})"); await pg.wait_for_timeout(45)
            if i % 12 == 6:
                await pg.evaluate("()=>{const o=[...document.querySelectorAll('input[type=radio]')].filter(i=>{const r=i.getBoundingClientRect();return r.top>100&&r.top<innerHeight-100&&!i.checked});o[0]&&(o[0].closest('label')||o[0]).click()}")
        await pg.evaluate("()=>{const n=document.querySelector('main input[type=number],main input[inputmode=decimal]');if(n){n.value='4.6';n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))}}")
        await click(pg, "Comprobar mis" if ES else "Check my answers", 300)
        await flash(); mark("check"); await pg.wait_for_timeout(2600)
        # evidence
        await rail(pg, 10)
        await pg.evaluate("()=>{const n=document.getElementById('student-name');n&&n.scrollIntoView({block:'center'})}")
        await pg.evaluate("()=>{document.querySelectorAll('.dl-unlock').forEach(e=>e.remove())}")
        await pg.focus("#student-name")
        for ch in "Alex Rivera":
            await pg.keyboard.type(ch); await pg.wait_for_timeout(70)
        await pg.wait_for_timeout(400)
        try:
            async with pg.expect_download(timeout=90000) as dl:
                await click(pg, "Generar evidencia" if ES else "Generate Learning Evidence", 200)
            await flash(); mark("pdf")
            d = await dl.value; await d.save_as(OUT + "/evidence.pdf")
        except Exception as e: print("pdf", e)
        await pg.wait_for_timeout(2500)
        await flash(); mark("end"); await pg.wait_for_timeout(800)
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
