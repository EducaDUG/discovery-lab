import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-workshop/activity.html"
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

async def cinema(pg, on, n=0):
    await pg.evaluate("(n)=>{document.querySelectorAll('.sp-station').forEach((s,i)=>s.classList.toggle('tr-on',i===n));const s=document.querySelectorAll('.sp-station')[n];s.querySelector('.sp-stage').scrollIntoView({block:'center'})}", n)
    await pg.wait_for_timeout(300)
    # make the 3D view fill the screen (ResizeObserver re-renders it at full size)
    await pg.evaluate(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .tr-on .sp-stage{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;aspect-ratio:auto!important}.tr-cine .sp-hintdrag{display:none!important}.tr-cine *:has(.tr-on){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine header,.tr-cine .recfab,.tr-cine .a11y-fab,.tr-cine [class*=records],.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host{visibility:hidden!important}.tr-cine .tr-on .sp-stage *{visibility:visible}';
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


async def wheel(pg, dy, n=6):
    vw = await pg.evaluate("innerWidth"); vh = await pg.evaluate("innerHeight")
    await pg.mouse.move(vw/2, vh/2)
    for i in range(n):
        await pg.mouse.wheel(0, dy); await pg.wait_for_timeout(120)

async def rail(pg, i, wait=1800):
    await pg.evaluate("(i)=>{document.querySelectorAll('.rail button')[i].click();scrollTo(0,0)}", i)
    await pg.wait_for_timeout(wait)

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000); await pg.wait_for_selector(".sp-card", timeout=90000); await pg.wait_for_timeout(2500)
        await flash(); mark("title")
        await pg.evaluate("window.scrollBy(0,320)"); await pg.wait_for_timeout(800)
        await click(pg, "Una pila" if ES else "A cell", 1400)
        await flash(); mark("observe")
        await click(pg, "Cable de cobre" if ES else "Copper wire", 1600)
        await click(pg, "Un interruptor" if ES else "A switch", 1600)
        await rail(pg, 4, 2500)
        # station 1: close the loop
        await cinema(pg, True, 0)
        await click(pg, "Goma" if ES else "Rubber eraser", 600)
        await flash(); mark("s1"); await orbit(pg, -420, 60, 4500)
        await click(pg, "Cable de cobre" if ES else "Copper wire", 300)
        await flash(); mark("s1lit"); await orbit(pg, 300, -120, 4500); await wheel(pg, -120, 5)
        await pg.wait_for_timeout(1200)
        # station 2: series vs parallel
        await cinema(pg, True, 1)
        await pg.evaluate("document.getElementById('s2-ser').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('s2-bp').click()"); await pg.wait_for_timeout(500)
        await flash(); mark("series"); await orbit(pg, 380, 150, 4500)
        await click(pg, "Romper 1" if ES else "Break 1", 300)
        await flash(); mark("break"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('s2-fix').click();document.getElementById('s2-par').click()"); await pg.wait_for_timeout(600)
        await flash(); mark("parallel"); await orbit(pg, -360, -90, 4000)
        await click(pg, "Romper 1" if ES else "Break 1", 300); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('s2-log').click()")
        # station 3: fault finder
        await cinema(pg, True, 2)
        await flash(); mark("fault"); await orbit(pg, 300, 120, 3500)
        for n in ["3", "5"]:
            await pg.evaluate("(n)=>{const b=[...document.querySelectorAll('.sp-chiprow button')].find(b=>b.innerText.trim()===n);b&&b.click()}", n)
            await pg.wait_for_timeout(1500)
        await cinema(pg, False)
        # quiz
        await rail(pg, 8, 1500)
        await flash(); mark("quiz")
        for nm, v in [("kc1-0","a"),("kc3-2","a")]:
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for i in range(14):
                await pg.evaluate(f"window.scrollBy(0,{target/14})"); await pg.wait_for_timeout(28)
            await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);i&&(i.closest('label')||i).click()}", [nm, v])
            await pg.wait_for_timeout(700)
        num = pg.locator("input[type=number], input[inputmode=decimal]").first
        if await num.count():
            await num.scroll_into_view_if_needed(); await num.click(); await pg.keyboard.type("0,9" if ES else "0.9", delay=90)
        await pg.wait_for_timeout(400)
        await click(pg, "Comprobar mis" if ES else "Check my answers", 300)
        await flash(); mark("check"); await pg.wait_for_timeout(2600)
        await pg.evaluate("document.querySelector('.dl-unlock [data-u=go]')?.click()"); await pg.wait_for_timeout(1500)
        await rail(pg, 9, 1500)
        await pg.evaluate("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await pg.focus("#student-name"); await pg.keyboard.type("Alex Rivera", delay=70)
        await pg.wait_for_timeout(400)
        async with pg.expect_download(timeout=90000) as dl:
            await click(pg, "Generar evidencia" if ES else "Generate Learning Evidence", 200)
        await flash(); mark("pdf")
        d = await dl.value; await d.save_as(OUT + "/evidence.pdf")
        await pg.wait_for_timeout(2500)
        await flash(); mark("end"); await pg.wait_for_timeout(800)
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
