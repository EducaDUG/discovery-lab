import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-symbols-old-house-parallel/activity.html"
OUT = sys.argv[1]
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
T0 = time.time()
marks = []

def mark(name):
    marks.append((name, round(time.time() - T0, 2)))
    print(name, marks[-1][1], flush=True)

async def vis(pg, text, nth=0):
    loc = pg.get_by_role("button", name=text, exact=False).filter(visible=True)
    return loc.nth(nth)

async def click(pg, text, wait=1500, nth=0):
    ok = await pg.evaluate(r"""([t,n])=>{const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));const b=bs[n];if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true}""", [text, nth])
    if not ok:
        print("miss", text, flush=True)
    await pg.wait_for_timeout(wait)

async def main():
    global T0
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page()
        T0 = time.time()
        await pg.goto(URL)
        await pg.wait_for_timeout(3000)
        mark("title")
        await pg.wait_for_timeout(2500)
        # 3D house
        canvas = pg.locator("canvas").first
        await canvas.scroll_into_view_if_needed()
        await pg.evaluate("window.scrollBy(0,-120)")
        await pg.wait_for_timeout(1500)
        mark("house")
        for name in (["Whole house", "Living room", "Kitchen", "Power"] if LANG == "en" else ["Toda la casa", "Salón", "Cocina", "Pilas e"]):
            await click(pg, name, 2200)
        box = await canvas.bounding_box()
        if box:
            cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            await pg.mouse.move(cx, cy); await pg.mouse.down()
            for i in range(30):
                await pg.mouse.move(cx + i * 10, cy + i * 2); await pg.wait_for_timeout(40)
            await pg.mouse.up()
        await pg.wait_for_timeout(1500)
        mark("spot")
        await click(pg, "Spot the Circuit" if LANG == "en" else "Detective de", 2500)
        opt = pg.locator(".lr-opt").filter(visible=True)
        if await opt.count():
            await opt.nth(1).scroll_into_view_if_needed(); await opt.nth(1).click(); await pg.wait_for_timeout(2000)
        mark("wire")
        await click(pg, "Wire the House" if LANG == "en" else "Conecta la casa", 2000)
        await click(pg, "Show a working example" if LANG == "en" else "Ver un ejemplo", 5000)
        mark("compare")
        await click(pg, "Series vs Parallel" if LANG == "en" else "Serie o paralelo", 2000)
        await click(pg, "Series" if LANG == "en" else "Serie", 2500, 0)
        await click(pg, "Bulb 1" if LANG == "en" else "1:", 3000)
        await click(pg, "Parallel" if LANG == "en" else "Paralelo", 3000)
        await click(pg, "Bulb 1" if LANG == "en" else "1:", 3000)
        mark("fix")
        await click(pg, "Fix the Blackout" if LANG == "en" else "Arregla el", 2500)
        await click(pg, "Hint from the electrician" if LANG == "en" else "Pista del", 4000)
        mark("quiz")
        q = pg.locator("input[type=radio], input[type=checkbox]").first
        try:
            await q.scroll_into_view_if_needed(timeout=4000)
        except Exception:
            pass
        await pg.wait_for_timeout(4000)
        mark("end")
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
