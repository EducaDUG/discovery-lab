import sys, asyncio, time, math
from playwright.async_api import async_playwright
URL = "http://localhost:8104/primary/leap-science/module-25-follow-the-food-chain/sim-meadow-chain/activity.html"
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
    await pg.evaluate(r"""(on)=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';
      st.textContent='.tr-cine .em-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;max-height:none!important}.tr-cine header,.tr-cine .site-head,.tr-cine .lr-tag,.tr-cine .em-keys{visibility:hidden!important}';
      document.head.append(st);}
      document.documentElement.classList.toggle('tr-cine',on);}""", on)
    await pg.wait_for_timeout(700)


async def J(pg, code, *a):
    return await pg.evaluate(code, *a) if a else await pg.evaluate(code)

async def until(pg, js, secs):
    for _ in range(int(secs*4)):
        if await pg.evaluate(js): return True
        await pg.wait_for_timeout(250)
    print("until timeout", js[:70], flush=True); return False

async def opt(pg, pred_js, wait=1500):
    ok = await pg.evaluate("(src)=>{const f=eval(src);const b=[...document.querySelectorAll('.em-opt')].find(f);if(!b)return false;b.click();return true}", pred_js)
    if not ok: print("opt miss", pred_js, flush=True)
    await pg.wait_for_timeout(wait)

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000); await pg.wait_for_timeout(6000)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(600)
        await cinema(pg, True)
        await pg.mouse.click(640, 360); await pg.wait_for_timeout(300)
        # ---- 1. plant, add animals, watch energy move
        await J(pg, "()=>{const m=window.__meadow;m.scene.S.zoom=.62;m.scene.S.camYaw=.5}")
        await flash(); mark("build")
        for (x, z) in [(-4, 2), (3, 3), (6, -4)]:
            await J(pg, "([x,z])=>{const m=window.__meadow;m.scene.setCursor(x,z);m.scene.hold('a',true);setTimeout(()=>m.scene.hold('a',false),120)}", [x, z]); await pg.wait_for_timeout(900)
        await J(pg, "()=>document.querySelector('[data-t=rabbit]').click()")
        for (x, z) in [(-2, 0), (2, -1)]:
            await J(pg, "([x,z])=>{const m=window.__meadow;m.place(x,z)}", [x, z]); await pg.wait_for_timeout(900)
        await J(pg, "()=>document.querySelector('[data-t=fox]').click()"); await J(pg, "()=>window.__meadow.place(-10,-5)")
        await J(pg, "()=>{window.__meadow.scene.S.camYaw=1.3;window.__meadow.scene.S.zoom=.5}")
        await pg.wait_for_timeout(6500)
        await flash(); mark("chain")
        await until(pg, "()=>document.querySelectorAll('.em-opt .mc-pair').length>0", 20)
        await J(pg, "()=>{const o=[...document.querySelectorAll('.em-opt')];const b=o.find(x=>x.querySelector('.mc-pair')&&/^(grass|hierba)/i.test(x.innerText.trim()));(b||o[0]).click()}")
        await until(pg, "()=>document.querySelectorAll('.mc-card').length>0", 10)
        for k in (["hierba","conejo","zorro"] if ES else ["grass","rabbit","fox"]):
            await J(pg, "(k)=>{const b=[...document.querySelectorAll('.mc-card')].find(x=>x.innerText.trim().toLowerCase()===k);b&&b.click()}", k); await pg.wait_for_timeout(700)
        await until(pg, "()=>!!document.querySelector('.em-done')", 10); await pg.wait_for_timeout(1200)
        await J(pg, "()=>document.querySelector('.em-panel .btn--signal')?.click()"); await pg.wait_for_timeout(900)
        # ---- 2. take a link away
        await J(pg, "()=>{const m=window.__meadow;m.scene.S.zoom=.75;m.scene.S.camYaw=-.4}")
        await flash(); mark("balance")
        await until(pg, "()=>[...document.querySelectorAll('.em-panel button')].some(b=>b.innerText.includes('🦊'))", 10)
        await J(pg, "()=>{[...document.querySelectorAll('.em-panel button')].find(b=>b.innerText.includes('🦊'))?.click()}"); await pg.wait_for_timeout(1500)
        await J(pg, "()=>{window.__fast=setInterval(()=>{for(let i=0;i<2;i++)window.__meadow.world.step(.1)},100)}")
        await pg.wait_for_timeout(9000)
        await flash(); mark("boom")
        await J(pg, "()=>{const o=performance.now.bind(performance);performance.now=()=>o()+40000}")
        await until(pg, "()=>document.querySelectorAll('.em-opt').length>0", 15)
        await J(pg, "()=>clearInterval(window.__fast)")
        await pg.wait_for_timeout(1200)
        await J(pg, "()=>{const b=[...document.querySelectorAll('.em-opt')].find(x=>/ate lots|comieron mucha/i.test(x.innerText));b&&b.click()}"); await pg.wait_for_timeout(1800)
        await J(pg, "()=>{window.__meadow.scene.S.camYaw=.6;document.querySelector('[data-t=fox]').click();for(const p of [[-9,-5],[8,-6],[-6,7]])window.__meadow.place(p[0],p[1])}"); await pg.wait_for_timeout(1000)
        await J(pg, "()=>{window.__fast=setInterval(()=>{for(let i=0;i<3;i++)window.__meadow.world.step(.1)},100)}")
        await pg.wait_for_timeout(11000)
        await J(pg, "()=>clearInterval(window.__fast)")
        await flash(); mark("balanced"); await pg.wait_for_timeout(1500)
        await J(pg, "()=>window.__meadow.startJob('look')")
        await until(pg, "()=>document.querySelectorAll('.mc-dot').length>0", 10)
        # ---- 3. look closer
        await flash(); mark("look")
        for a in ["herbivore", "carnivore", "bird of prey"] if not ES else ["herbívoro", "carnívoro", "ave rapaz"]:
            for i in range(3):
                await J(pg, "(i)=>document.querySelectorAll('.mc-dot')[i]?.click()", i); await pg.wait_for_timeout(1300)
            await until(pg, "()=>document.querySelectorAll('.em-opt').length>0", 10)
            await opt(pg, f"b=>b.innerText.toLowerCase().includes('{a}')", 1800)
            await pg.wait_for_timeout(1000)
        await until(pg, "()=>document.querySelectorAll('.em-opt .mc-mini').length>0", 10)
        await opt(pg, "b=>/^(fox|zorro)/i.test(b.innerText.trim())", 2600)
        await J(pg, "()=>window.__meadow.startJob('hawk')")
        await until(pg, "()=>!!document.querySelector('.em-type input')", 10)
        # ---- 4. be the hawk
        await flash(); mark("hawk")
        await J(pg, "()=>{const i=document.querySelector('.em-type input');const w=[...document.querySelectorAll('.em-word span')].map(s=>s.textContent).join('');i.focus();window.__w=w}")
        w = await J(pg, "()=>window.__w")
        for ch in w: await pg.keyboard.type(ch); await pg.wait_for_timeout(260)
        await pg.wait_for_timeout(900)
        await J(pg, "()=>[...document.querySelectorAll('.em-panel .btn--signal')].find(b=>/Fly|Volar/.test(b.innerText))?.click()"); await pg.wait_for_timeout(1200)
        await J(pg, """()=>{window.__auto=setInterval(()=>{const m=window.__meadow,w=m.world;const h=w.animals.find(a=>a.player);if(!h)return;
          let best=null,bd=1e9;for(const a of w.animals){if(a.kind!=='mouse')continue;const d=Math.hypot(a.x-h.x,a.z-h.z);if(d<bd){bd=d;best=a}}
          if(!best)return;const want=Math.atan2(best.x-h.x,best.z-h.z);let dy=want-h.yaw;while(dy>Math.PI)dy-=6.283;while(dy<-Math.PI)dy+=6.283;h.yaw+=dy*.35;
          m.scene.hold('a',bd<7)},60)}""")
        await pg.wait_for_timeout(5000); await flash(); mark("dive"); await pg.wait_for_timeout(9000)
        await J(pg, "()=>{clearInterval(window.__auto);window.__meadow.scene.hold('a',false);const o=performance.now.bind(performance);performance.now=()=>o()+200000}"); await pg.wait_for_timeout(1800)
        n = await J(pg, "()=>{const t=document.querySelector('.em-panel').innerText.match(/(\\d+)/);return t?+t[1]:0}")
        await J(pg, "(n)=>{const b=[...document.querySelectorAll('.em-opt')].find(x=>x.innerText.trim()===String(n+2));b&&b.click()}", n); await pg.wait_for_timeout(2000)
        await J(pg, "()=>{const b=[...document.querySelectorAll('.em-opt')].find(x=>x.querySelector('.mc-link')&&/hawk|halc/i.test(x.innerText));b&&b.click()}"); await pg.wait_for_timeout(2200)
        await flash(); mark("finish"); await pg.wait_for_timeout(2500)
        await J(pg, "()=>{const f=document.getElementById('fin');f&&(f.hidden=true)}")
        await cinema(pg, False)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        cfg = await pg.evaluate("fetch('config.json').then(r=>r.json()).then(c=>c.knowledgeCheck.map(q=>[q.id,q.answer]))")
        names = await pg.evaluate("()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}")
        for nm, (_id, ans) in zip(names, cfg):
            target = await pg.evaluate("(nm)=>{const e=document.querySelector(`input[name='${nm}']`);return e?e.getBoundingClientRect().top-innerHeight*0.38:0}", nm)
            for i in range(14):
                await pg.evaluate(f"window.scrollBy(0,{target/14})"); await pg.wait_for_timeout(28)
            vals = ans if isinstance(ans, list) else [ans]
            for v in vals:
                await pg.evaluate("([nm,v])=>{const i=document.querySelector(`input[name='${nm}'][value='${v}']`);if(i)(i.closest('label')||i).click()}", [nm, v])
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
