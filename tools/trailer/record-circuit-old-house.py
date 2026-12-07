import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-symbols-old-house-parallel/activity.html"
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
      st.textContent='.tr-cine .ar-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important}.tr-cine header,.tr-cine .site-head,.tr-cine .lr-tag,.tr-cine .ar-cam,.tr-cine .lr-card{visibility:hidden!important}';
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
        await flash(); mark("title"); await pg.wait_for_timeout(5000)
        await pg.locator("canvas").first.scroll_into_view_if_needed()
        await click(pg, "Toda la casa" if ES else "Whole house", 1500); await click(pg, "＋", 300)
        await cinema(pg, True)
        await flash(); mark("house"); await orbit(pg, -520, 40, 6000)
        await flash(); mark("house2"); await orbit(pg, 140, 170, 5000)
        await cinema(pg, False); await click(pg, "Pilas e" if ES else "Power", 1800); await click(pg, "＋", 300); await cinema(pg, True)
        await flash(); mark("power"); await orbit(pg, 320, -90, 5000)
        await cinema(pg, False); await click(pg, "Salón" if ES else "Living room", 1800); await click(pg, "＋", 300); await click(pg, "＋", 300); await cinema(pg, True)
        await flash(); mark("lounge"); await orbit(pg, 380, -60, 6000)
        await flash(); mark("lounge2"); await orbit(pg, -300, 140, 5000)
        await cinema(pg, False); await click(pg, "Cocina" if ES else "Kitchen", 1800); await click(pg, "＋", 300); await cinema(pg, True)
        await flash(); mark("kitchen"); await orbit(pg, -420, 50, 6000)
        await flash(); mark("kitchen2"); await orbit(pg, 260, -150, 5000)
        await cinema(pg, False)
        await click(pg, "Detective de" if ES else "Spot the Circuit", 1200)
        await flash(); mark("spot")
        opt = pg.locator(".lr-opt").filter(visible=True)
        if await opt.count():
            await pg.wait_for_timeout(1500); await opt.nth(1).click()
        await pg.wait_for_timeout(3500)
        await click(pg, "Conecta la casa" if ES else "Wire the House", 1000)
        await click(pg, "Ver un ejemplo" if ES else "Show a working example", 400)
        await flash(); mark("wire"); await pg.wait_for_timeout(5500)
        await click(pg, "Serie o paralelo" if ES else "Series vs Parallel", 1000)
        await click(pg, "Serie" if ES else "Series", 600, 1 if ES else 0)
        await flash(); mark("compare")
        await click(pg, "1:" if ES else "Bulb 1", 2500)
        await click(pg, "Paralelo" if ES else "Parallel", 1200)
        await click(pg, "1:" if ES else "Bulb 1", 3000)
        await click(pg, "Arregla el" if ES else "Fix the Blackout", 800)
        await flash(); mark("fix")
        await click(pg, "Pista del" if ES else "Hint from the electrician", 5500)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        ANS = [["c"],["a"],["d"],["b"],["c"],["a","b","c"],["a"],["d"],["b"],["a","b"]]
        names = await pg.evaluate("""()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}""")
        for qi, nm in enumerate(names[:10]):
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
