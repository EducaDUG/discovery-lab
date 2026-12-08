import sys, asyncio, time, math, mimetypes, pathlib, re
ROOT = pathlib.Path(r'C:/Users/dugue/Documents/Claude/discovery-lab')
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/primary/leap-science/module-2-animal-needs/sim-ranger-home-rescue/activity.html"
OUT = sys.argv[1]
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
ES = LANG == "es"
T0 = time.time()
marks = []

PG=None
NMARK=[0]
async def flash():
    # numbered marker: magenta square + 5 bit squares (white=1) along the bottom-right edge, shown 1.5 s
    i=NMARK[0]; NMARK[0]+=1
    await PG.evaluate("""(i)=>{const w=document.createElement('div');w.style.cssText='position:fixed;right:0;bottom:0;height:12px;display:flex;z-index:2147483647';
      for(let b=4;b>=0;b--){const s=document.createElement('div');s.style.cssText='width:12px;height:12px;background:'+((i>>b)&1?'#fff':'#000');w.append(s);}
      const m=document.createElement('div');m.style.cssText='width:12px;height:12px;background:#ff00ff';w.append(m);
      document.body.append(w);setTimeout(()=>w.remove(),1500)}""", i)

def mark(name):  # call AFTER the moment is visible on screen
    marks.append((name, round(time.time() - T0, 2)))
    print(name, marks[-1][1], flush=True)

async def click(pg, text, wait=1500, nth=0):
    ok = await pg.evaluate(r"""([t,n])=>{const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));const b=bs[n];if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true}""", [text, nth])
    if not ok: print("miss", text, flush=True)
    await pg.wait_for_timeout(wait)

async def cinema(pg, on):
    # make the 3D view fill the screen (ResizeObserver re-renders it at full size)
    await pg.evaluate(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .rv-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important}.tr-cine header,.tr-cine .site-head,.tr-cine .rv-keys,.tr-cine .rv-pad{visibility:hidden!important}';
      document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await pg.wait_for_timeout(700)

async def orbit(pg, dx, dy, ms, zoom=0):
    vw = await pg.evaluate("innerWidth"); vh = await pg.evaluate("innerHeight")
    cx, cy = vw / 2, vh / 2; steps = int(ms / 40)
    await pg.mouse.move(cx, cy); await pg.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)  # smooth ease
        await pg.mouse.move(cx + dx * e, cy + dy * e)
        await pg.wait_for_timeout(40)
    await pg.mouse.up()

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        async def handle(route):
            pth = route.request.url.split("/discovery-lab/", 1)[1].split("?")[0].split("#")[0]
            f = ROOT / pth
            if f.is_dir(): f = f / "index.html"
            if not f.exists(): return await route.continue_()
            ct = "text/javascript" if f.suffix == ".js" else (mimetypes.guess_type(str(f))[0] or "application/octet-stream")
            await route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ct})
        await ctx.route("https://morehumaned.com/discovery-lab/**", handle)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL + "?v=" + str(int(time.time())), wait_until="domcontentloaded", timeout=90000); await pg.wait_for_timeout(6000)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})")
        async def J(code, arg=None):
            m = re.match(r"document\.(querySelector\('(.+)'\)|getElementById\('(.+)'\))\.click\(\)$", code)
            if not m: return await (pg.evaluate(code, arg) if arg is not None else pg.evaluate(code))
            sel = m.group(2) or ("#" + m.group(3))
            for i in range(6):
                if await pg.evaluate("(s)=>{const e=document.querySelector(s);if(!e)return false;e.click();return true}", sel): return
                await pg.wait_for_timeout(700)
            print("miss", sel, flush=True)
        async def drive(keys, ms):
            for k in keys: await pg.keyboard.down(k)
            await pg.wait_for_timeout(ms)
            for k in keys: await pg.keyboard.up(k)
        async def put(x, z, h, sp=0):
            await J(f"(()=>{{const s=window.__rv.scene.state;s.x={x};s.z={z};s.heading={h};s.speed={sp};}})()"); await pg.wait_for_timeout(900)
        await cinema(pg, True)
        await flash(); mark("world"); await drive(["ArrowUp"], 2500); await drive(["ArrowUp","ArrowLeft"], 1500); await drive(["ArrowUp","Space"], 1800); await drive(["ArrowUp","ArrowRight"], 1800)
        # boost ring run (ring 0 at 0, 26.6)
        await put(0, 50, 3.14159, 8)
        await flash(); mark("ring"); await drive(["ArrowUp","Space"], 3200)
        # lake splash with ripples
        await put(-25, 57, -1.5708, 10)
        await flash(); mark("water"); await drive(["ArrowUp"], 2600); await drive(["ArrowUp","ArrowLeft"], 2400)
        await cinema(pg, False)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'start'})")
        # supply run
        await J("document.querySelector('.rv-tok[data-a=rabbit]').click()"); await pg.wait_for_timeout(1400)
        await flash(); mark("deliver")
        await J("document.querySelector('.rv-choices [data-k=food]').click()"); await pg.wait_for_timeout(1200)
        await J("document.getElementById('skip').click()"); await pg.wait_for_timeout(1500)
        await pg.keyboard.press("5"); await pg.wait_for_timeout(500); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(1500)
        await J("document.getElementById('skip').click()"); await pg.wait_for_timeout(2200)
        # home spotter
        await J("document.querySelector('[data-go=homes]').click()"); await pg.wait_for_timeout(600)
        await J("document.querySelector('.rv-thumb[data-h=nest]').click()"); await pg.wait_for_timeout(1300)
        await flash(); mark("homes")
        await J("document.querySelector('.rv-choices [data-k=bird]').click()"); await pg.wait_for_timeout(1500)
        await J("document.querySelector('.rv-choices [data-k=high]').click()"); await pg.wait_for_timeout(1800)
        # nest builder
        await J("document.querySelector('[data-go=build]').click()"); await pg.wait_for_timeout(1500)
        await flash(); mark("nest")
        for k, n in (("twig", 4), ("grass", 3), ("mud", 2), ("feather", 1)):
            for i in range(n):
                await J(f"document.querySelector('.rv-mats [data-k={k}]').click()"); await pg.wait_for_timeout(330)
        await pg.keyboard.press("1"); await pg.keyboard.press("0"); await pg.wait_for_timeout(300); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2500)
        # crash into a tree, then the garage
        await cinema(pg, True)
        await J("(()=>{const sc=window.__rv.scene,s=sc.state,t=sc.obstacles.filter(o=>o[3]=='tree').sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]))[3];s.x=t[0];s.z=t[1]-16;s.heading=0;s.speed=6;s.damage=40;})()")
        await pg.wait_for_timeout(900)
        await flash(); mark("crash"); await drive(["ArrowUp"], 3200)
        await cinema(pg, False)
        await J("document.querySelector('[data-go=garage]').click()"); await pg.wait_for_timeout(600)
        await cinema(pg, True)
        await flash(); mark("garage"); await pg.wait_for_timeout(4800)
        await cinema(pg, False)
        # fuel runs out: speed quiz
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})")
        await J("window.__rv.scene.state.fuel=0.3"); await drive(["ArrowUp"], 1500)
        await pg.wait_for_timeout(800)
        await flash(); mark("fuel")
        for i in range(3):
            await pg.wait_for_timeout(1500)
            done = await J("""()=>{const f=document.getElementById('fq');if(f.hidden)return true;const b=[...f.querySelectorAll('.rv-choices button')].filter(x=>!x.disabled);b[0]&&b[0].click();return false}""")
            if done: break
        await pg.wait_for_timeout(2500)
        # woodlouse lab
        await J("document.getElementById('fq').hidden=true")
        await J("document.querySelector('[data-go=lab]').click()"); await pg.wait_for_timeout(1200)
        await J("document.querySelector('.rv-choices [data-k=damp]').click()"); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.getElementById('panel').scrollIntoView({block:'center'})")
        await J("document.getElementById('go').click()")
        await flash(); mark("lab"); await pg.wait_for_timeout(6000)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        ANS = ["b","c","a","d","b","d","b","a","b","c"]
        names = await pg.evaluate("""()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}""")
        for qi, nm in enumerate(names[:10]):
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e.getBoundingClientRect().top-innerHeight*0.38}", nm)
            for i in range(14):
                await pg.evaluate(f"window.scrollBy(0,{target/14})"); await pg.wait_for_timeout(28)
            await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);(i.closest('label')||i).click()}", [nm, ANS[qi]])
            await pg.wait_for_timeout(450)
        await click(pg, "Comprobar mis" if ES else "Check my answers", 300)
        await flash(); mark("check"); await pg.wait_for_timeout(2600)
        await click(pg, "Llévame" if ES else "Take me there", 1500)
        await pg.evaluate("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await pg.click("#student-name"); await pg.keyboard.type("Alex Rivera", delay=70)
        await pg.wait_for_timeout(400)
        async with pg.expect_download(timeout=90000) as dl:
            await click(pg, "Generar evidencia" if ES else "Generate Evidence", 200)
        await flash(); mark("pdf")
        d = await dl.value; await d.save_as(OUT + "/evidence.pdf")
        await pg.wait_for_timeout(2500)
        await flash(); mark("end"); await pg.wait_for_timeout(800)
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
