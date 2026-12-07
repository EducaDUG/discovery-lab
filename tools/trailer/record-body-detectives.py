import sys, asyncio, time, math
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/primary/leap-science/module-19-compared-anatomy/sim-body-detectives/activity.html"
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
      st.textContent='.tr-cine .rg-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important}.tr-cine header,.tr-cine .site-head,.tr-cine .lr-tag,.tr-cine .rg-hint,.tr-cine .rg-cams{visibility:hidden!important}';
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
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000); await pg.wait_for_timeout(4000)
        await pg.locator("#view").scroll_into_view_if_needed(); await pg.wait_for_timeout(800)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})")
        async def tab(n):
            await pg.evaluate("(n)=>{const b=[...document.querySelectorAll('.rg-tab')][n];b.click()}", n); await pg.wait_for_timeout(1800)
        async def walk(keys, ms):
            for k in keys: await pg.keyboard.down(k)
            await pg.wait_for_timeout(ms)
            for k in keys: await pg.keyboard.up(k)
        await click(pg, "Ver todo" if ES else "View all", 1500)
        await cinema(pg, True)
        await flash(); mark("world"); await orbit(pg, -560, 30, 7000)
        await flash(); mark("world2"); await orbit(pg, 300, 150, 5000)
        await cinema(pg, False); await tab(0); await cinema(pg, True)
        await flash(); mark("run"); await walk(["ArrowUp"], 2200); await walk(["ArrowUp","ArrowLeft"], 1600); await walk(["ArrowUp","ArrowRight"], 2200)
        await cinema(pg, False)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'start'})")
        await flash(); mark("gate")
        await pg.evaluate("()=>{const g=[...document.querySelectorAll('.bd-gate')].filter(b=>b.offsetParent);g[0]&&g[0].click()}"); await pg.wait_for_timeout(2200)
        await pg.evaluate("()=>{const g=[...document.querySelectorAll('.bd-gate')].filter(b=>b.offsetParent);g[1]&&g[1].click()}"); await pg.wait_for_timeout(2600)
        await tab(1)
        await flash(); mark("safari")
        box = await pg.locator("#panel img").first.bounding_box()
        if box:
            for i in range(30):
                await pg.mouse.move(box["x"]+box["width"]*(0.2+0.6*i/30), box["y"]+box["height"]*(0.3+0.3*math.sin(i/5))); await pg.wait_for_timeout(110)
        await pg.wait_for_timeout(800)
        await tab(2); await cinema(pg, True)
        await flash(); mark("food"); await walk(["ArrowUp"], 1800); await walk(["ArrowLeft"], 1500); await walk(["ArrowUp","ArrowRight"], 2000)
        await cinema(pg, False); await tab(3); await cinema(pg, True)
        await flash(); mark("classes"); await walk(["ArrowUp"], 2200); await walk(["ArrowUp","ArrowLeft"], 2600)
        await cinema(pg, False); await tab(4); await cinema(pg, True)
        await flash(); mark("tree"); await orbit(pg, 420, -40, 5500)
        await cinema(pg, False); await tab(5); await cinema(pg, True)
        await flash(); mark("farm"); await orbit(pg, -480, 60, 6000)
        await flash(); mark("farm2"); await orbit(pg, 260, -120, 4500)
        await cinema(pg, False)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        ANS = [["b"],["c"],["d"],["a"],["b"],["c"],["b"],["c"],["a"],["d"],["c"]]
        names = await pg.evaluate("""()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}""")
        for qi, nm in enumerate(names[:11]):
            # glide so this question sits ~35% down the screen
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e.getBoundingClientRect().top-innerHeight*0.38}", nm)
            steps = 14
            for i in range(steps):
                await pg.evaluate(f"window.scrollBy(0,{target/steps})"); await pg.wait_for_timeout(28)
            for v in ANS[qi]:
                await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);(i.closest('label')||i).click()}", [nm, v])
                await pg.wait_for_timeout(260)
            await pg.wait_for_timeout(200)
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
