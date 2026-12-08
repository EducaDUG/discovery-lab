import sys, asyncio, time
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/secondary/us-pathway/high-school/earth-science/module-3-earths-place-in-the-universe/sim-birth-of-the-solar-system/activity.html"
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
    await pg.evaluate(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .sf-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;border-radius:0!important}.tr-cine header,.tr-cine .site-head,.tr-cine .sf-hint,.tr-cine .sf-pop,.tr-cine .sf-bit{visibility:hidden!important}';
      document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on);if(!on){document.getElementById('trc').remove();document.querySelectorAll('.sf-view').forEach(v=>{v.style.position='relative';v.style.zIndex='auto'});document.body.offsetHeight;}}""", on)
    await pg.wait_for_timeout(700)

async def orbit(pg, dx, dy, ms):
    vw = await pg.evaluate("innerWidth"); vh = await pg.evaluate("innerHeight")
    cx, cy = vw / 2, vh / 2; steps = int(ms / 40)
    await pg.mouse.move(cx, cy); await pg.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await pg.mouse.move(cx + dx * e, cy + dy * e); await pg.wait_for_timeout(40)
    await pg.mouse.up()

async def zoom(pg, r):
    await pg.evaluate("(r)=>{const S=window.__sf.S;}", r)

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        await pg.wait_for_function("window.__sf && window.__sf.S", timeout=60000); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('.sf-view').scrollIntoView({block:'center'})")
        # answer the spin prediction, then collapse the cloud slowly in cinema mode
        await pg.evaluate("()=>{const b=document.querySelector('#spinq button[data-a=fast]');b&&b.click()}")
        await cinema(pg, True)
        await flash(); mark("cloud"); await orbit(pg, -300, 20, 3500)
        await flash(); mark("collapse")
        for i in range(0, 101, 2):
            await pg.evaluate("(v)=>{const r=document.querySelector('#col');r.value=v;r.dispatchEvent(new Event('input'))}", i)
            await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(1500)
        await flash(); mark("ignite"); await orbit(pg, 260, -140, 3500)
        # accretion: grow planets one by one
        await flash(); mark("accrete")
        for i in range(8):
            await pg.evaluate("(i)=>{document.querySelector(`.sf-seed[data-i=\"${i}\"]`).click();const k=i<4?'rock':'giant';document.querySelector(`#seedpick button[data-k=${k}]`).click()}", i)
            await pg.wait_for_timeout(700)
        await orbit(pg, -200, 60, 2500)
        # structure
        await pg.evaluate("window.__sf.go('sys')"); await pg.wait_for_timeout(500)
        await flash(); mark("system")
        for pid in ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]:
            await pg.evaluate("""(id)=>{const P=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];document.querySelector(`.sf-planet[data-id=${id}]`).click();document.querySelector(`.sf-slot[data-n="${P.indexOf(id)+1}"]`).click()}""", pid)
            await pg.wait_for_timeout(450)
        await orbit(pg, 380, -60, 4500)
        await flash(); mark("system2"); await orbit(pg, -200, 200, 3500)
        # the Sun
        await pg.evaluate("window.__sf.go('sun')"); await pg.wait_for_timeout(800)
        await flash(); mark("sun"); await orbit(pg, 240, -40, 4500)
        await pg.evaluate("""async()=>{const st=window.__sf.st;for(let k=0;k<6;k++){const n=st.layerOrder.find(id=>!st.layers[id]);document.querySelector(`.sf-layer[data-id=${n}]`).click();await new Promise(r=>setTimeout(r,1250));}}""")
        await pg.wait_for_timeout(600)
        await flash(); mark("storm"); await pg.wait_for_timeout(3500)
        # fusion core
        await pg.evaluate("window.__sf.go('fus')"); await pg.wait_for_timeout(600)
        await pg.evaluate("()=>{const t=document.querySelector('#tt');t.value=15;t.dispatchEvent(new Event('input'))}")
        await flash(); mark("fusion")
        for step in range(3):
            await pg.wait_for_selector("#cp button", timeout=30000)
            await pg.evaluate("(k)=>{document.querySelectorAll('#cp button')[k].click()}", [0, 1, 2][step])
            await pg.wait_for_selector("#smash", timeout=30000)
            await pg.evaluate("()=>document.querySelector('#smash').click()"); await pg.wait_for_timeout(2700)
        await cinema(pg, False)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));(h||document.querySelector('input[type=radio]')).scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        ANS = [["a"], ["b"], ["c"], ["a"], ["d"], ["b"], ["a", "b", "d"], ["c"], ["b"], ["a"]]
        names = await pg.evaluate("""()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!i.closest('.sf')&&!n.includes(i.name))n.push(i.name)});return n}""")
        for qi, nm in enumerate(names[:10]):
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e.getBoundingClientRect().top-innerHeight*0.38}", nm)
            for i in range(14):
                await pg.evaluate(f"window.scrollBy(0,{target/14})"); await pg.wait_for_timeout(28)
            for v in ANS[qi]:
                await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);(i.closest('label')||i).click()}", [nm, v])
                await pg.wait_for_timeout(240)
            await pg.wait_for_timeout(150)
        await click(pg, "Comprobar mis" if ES else "Check my answers", 300)
        await flash(); mark("check"); await pg.wait_for_timeout(2600)
        await click(pg, "Llévame" if ES else "Take me there", 1500)
        await pg.evaluate("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await pg.click("#student-name"); await pg.keyboard.type("Alex Rivera", delay=70)
        await pg.wait_for_timeout(400)
        async with pg.expect_download(timeout=180000) as dl:
            await click(pg, "Generar evidencia" if ES else "Generate Evidence", 200)
        await flash(); mark("pdf")
        d = await dl.value; await d.save_as(OUT + "/evidence.pdf")
        await pg.wait_for_timeout(2500)
        await flash(); mark("end"); await pg.wait_for_timeout(800)
        await ctx.close(); await b.close()
        open(OUT + "/marks.txt", "w").write("\n".join(f"{n} {t}" for n, t in marks))

asyncio.run(main())
