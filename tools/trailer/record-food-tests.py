import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/a-level-pathway/igcse-biology/module-practicals/sim-food-tests-lab/activity.html"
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
    await pg.evaluate("document.querySelector('.cc-view').scrollIntoView({block:'center'})")
    await pg.evaluate(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .cc-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important;aspect-ratio:auto!important;max-height:none!important}.tr-cine .cc-stage3d{height:100vh!important;width:100vw!important;aspect-ratio:auto!important}.tr-cine *:has(.cc-view){transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}.tr-cine .site-head,.tr-cine header,.tr-cine .recfab,.tr-cine .a11y-fab,.tr-cine [class*=records],.tr-cine .dl-ask-btn,.tr-cine .dl-toast-host,.tr-cine .cc-photo{visibility:hidden!important}';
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
    await pg.evaluate("(i)=>{document.querySelectorAll('.rail__step')[i].click();scrollTo(0,0)}", i)
    await pg.wait_for_timeout(wait)


async def act(pg, a, wait=900):
    await pg.evaluate("(a)=>document.querySelector(`.ft-steps [data-act=${a}]`).click()", a); await pg.wait_for_timeout(wait)

async def tab(pg, t, food):
    await pg.evaluate("([t,f])=>{document.querySelector(`[data-tab=${t}]`).click();setTimeout(()=>document.querySelector(`.cc-panel [data-food=${f}]`).click(),400)}", [t, food])
    await pg.wait_for_timeout(1800)

async def decide(pg, col, yes=True):
    await pg.evaluate("(c)=>document.querySelector(`[data-col='${c}']`).click()", col); await pg.wait_for_timeout(500)
    await pg.evaluate("(y)=>document.querySelector(`[data-yn='${y}']`).click()", "1" if yes else "0"); await pg.wait_for_timeout(1600)

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000); await pg.wait_for_timeout(3500)
        await flash(); mark("title")
        await rail(pg, 4, 3000)
        await pg.evaluate("document.querySelector('.ft-goggles').click()"); await pg.wait_for_timeout(500)
        # starch
        await tab(pg, "starch", "bread")
        await cinema(pg, True)
        await flash(); mark("whole"); await orbit(pg, -380, 40, 4000)
        await act(pg, "sample", 1200); await act(pg, "drop", 1300); await act(pg, "drop", 1200)
        await flash(); mark("starch"); await pg.wait_for_timeout(2600)
        await cinema(pg, False); await decide(pg, 1)
        # glucose
        await tab(pg, "glucose", "juice")
        await act(pg, "pourS", 1000); await act(pg, "pourR", 1000)
        await pg.evaluate("document.querySelector('[data-tset=\"80\"]').click()")
        await cinema(pg, True)
        await flash(); mark("bath"); await orbit(pg, 260, 90, 4500)
        await pg.wait_for_function("!document.querySelector('.ft-steps [data-act=heat]').disabled", timeout=30000)
        await act(pg, "heat", 300)
        await flash(); mark("heat"); await orbit(pg, -200, -60, 5000); await pg.wait_for_timeout(5500)
        await flash(); mark("brick"); await pg.wait_for_timeout(2500)
        await cinema(pg, False); await decide(pg, 3)
        # protein
        await tab(pg, "protein", "milk")
        await act(pg, "pourS", 900); await act(pg, "pourR", 900)
        await cinema(pg, True)
        await act(pg, "swirl", 300)
        await flash(); mark("biuret"); await orbit(pg, 300, 40, 3500)
        await cinema(pg, False); await decide(pg, 1)
        # lipid
        await tab(pg, "lipid", "oil")
        await act(pg, "pourS", 800)
        await cinema(pg, True)
        await flash(); mark("shake")
        for i in range(4): await act(pg, "shake", 700)
        await act(pg, "shakeDone", 600); await act(pg, "pourR", 300)
        await flash(); mark("emulsion"); await orbit(pg, -280, 70, 3500)
        await cinema(pg, False); await decide(pg, 1)
        await pg.evaluate("document.querySelector('.ft-gridwrap').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
        await flash(); mark("table"); await pg.wait_for_timeout(2500)
        # quiz
        await rail(pg, 8, 1500)
        await flash(); mark("quiz")
        for nm, v in [("kc1","a"),("kc3","b"),("kc4","a"),("kc4","b")]:
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name^='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for i in range(14):
                await pg.evaluate(f"window.scrollBy(0,{target/14})"); await pg.wait_for_timeout(28)
            await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name^='${nm}'][value='${v}']`);i&&(i.closest('label')||i).click()}", [nm, v])
            await pg.wait_for_timeout(600)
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
