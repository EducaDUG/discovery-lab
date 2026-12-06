import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-symbols-old-house-parallel/activity.html"
OUT = sys.argv[1]
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
ES = LANG == "es"
T0 = time.time()
marks = []

PG=None
async def flash():
    await PG.evaluate("""()=>{const d=document.createElement('div');d.style.cssText='position:fixed;right:0;bottom:0;width:10px;height:10px;background:#ff00ff;z-index:2147483647';document.body.append(d);setTimeout(()=>d.remove(),700)}""")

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
        await flash(); mark("house"); await orbit(pg, -520, 40, 6500, zoom=-25)
        await cinema(pg, False); await click(pg, "Salón" if ES else "Living room", 1800); await click(pg, "＋", 300); await cinema(pg, True)
        await flash(); mark("lounge"); await orbit(pg, 380, -60, 6500, zoom=-20)
        await cinema(pg, False); await click(pg, "Cocina" if ES else "Kitchen", 1800); await click(pg, "＋", 300); await cinema(pg, True)
        await flash(); mark("kitchen"); await orbit(pg, -420, 50, 6500, zoom=-15)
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
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));(h||document.querySelector('input[type=radio]')).scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(400)
        await flash(); mark("quiz"); await pg.wait_for_timeout(6500)
        await flash(); mark("end")
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
