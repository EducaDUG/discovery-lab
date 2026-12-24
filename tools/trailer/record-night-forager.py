import sys, asyncio, time, math
from playwright.async_api import async_playwright
URL = "http://localhost:8100/primary/leap-science/module-26-fitting-into-the-food-chain/sim-night-forager/activity.html"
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
      st.textContent='.tr-cine .em-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;max-height:none!important}.tr-cine header,.tr-cine .site-head,.tr-cine .lr-tag,.tr-cine .em-keys,.tr-cine .em-pad{visibility:hidden!important}.tr-cine .mc-panel{width:500px!important;max-width:44vw!important;max-height:94vh!important;top:16px!important;bottom:auto!important}';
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
        K = "({rabbit:1})"
        async def act(js, wait=600):
            await J(pg, js); await pg.wait_for_timeout(wait)
        async def nxtjob():
            await until(pg, "()=>!!document.querySelector('.em-panel > .btn--signal')", 12); await act("()=>document.querySelector('.em-panel > .btn--signal').click()", 900)
        async def pick(pat, wait=1500):
            await until(pg, "()=>document.querySelectorAll('.em-opt:not(.ok)').length>0", 12); await pg.wait_for_timeout(700)
            await opt(pg, "b=>" + pat + ".test(b.innerText.trim())", wait)
        # ---- 1. forage
        await flash(); mark("build")
        await act("""()=>{window.__auto=setInterval(()=>{const f=window.__forager,s=f.scene.peek(),st=f.st;const want=(st.fp||0)<=(st.fa||0)?'p':'a';
          const plant=['berry','carrot','corn'];let best=null,bd=1e9;for(const o of s.foods){const k=plant.includes(o.type)?'p':'a';if(k!==want)continue;const d=Math.hypot(o.x-s.S.x,o.z-s.S.z);if(d<bd){bd=d;best=o}}
          s.S.target=best?{x:best.x,z:best.z}:null},80)}""")
        await until(pg, "()=>document.querySelectorAll('.em-opt').length>0", 30)
        await act("()=>{clearInterval(window.__auto);window.__forager.scene.peek().S.target=null}", 1200)
        await pick("/^(omnivore|omnívoro)$/i")
        await until(pg, "()=>!!document.querySelector('.em-type input')", 10)
        await act("()=>document.querySelector('.em-type input').focus()")
        for ch in ("OMNIVORO" if ES else "OMNIVORE"): await pg.keyboard.type(ch); await pg.wait_for_timeout(180)
        await pg.wait_for_timeout(900)
        n = await J(pg, "()=>window.__forager.st.fp+window.__forager.st.fa")
        await pick("/^%d$/" % n, 1800)
        await nxtjob()
        # ---- 2. zoo
        await flash(); mark("balance")
        k = 0
        for an in ["rabbit", "fox", "raccoon", "bear", "pig"]:
            for f in ["p", "m"]:
                await J(pg, "([a,f])=>{const b=document.querySelector('#z-'+a+' [data-f='+f+']');b.scrollIntoView({block:'nearest'});b.click()}", [an, f]); await pg.wait_for_timeout(850)
                k += 1
                if k == 4: await flash(); mark("boom")
        await until(pg, "()=>document.querySelectorAll('.em-opt').length>0", 10)
        await act("()=>document.querySelector('#box').scrollIntoView({block:'nearest'})")
        await pick("/(Brown bear|Oso pardo)/i")
        await pick("/^3$/", 1800)
        await nxtjob()
        # ---- 3. lunch trail
        await flash(); mark("look")
        for i in range(3): await act("()=>[...document.querySelectorAll('#lb button')][%d].click()" % i, 600)
        await pg.wait_for_timeout(900)
        want = {"wheat": "Wheat|trigo", "hen": "Hen|Gallina", "cow": "Cow|Vaca", "apple": "Apple tree|Manzano"}
        srcs = {"bread": "wheat", "egg": "hen", "milk": "cow", "apple": "apple"}
        for i in range(3):
            await until(pg, "()=>document.querySelectorAll('#src button').length>0", 10); await pg.wait_for_timeout(900)
            fid = await J(pg, "(i)=>window.__forager.st.lunch[i]", i)
            await J(pg, "(p)=>{const b=[...document.querySelectorAll('#src button')].find(x=>new RegExp(p,'i').test(x.innerText));b.scrollIntoView({block:'nearest'});b.click()}", want[srcs[fid]]); await pg.wait_for_timeout(1500)
        await act("()=>document.querySelector('.nf-trail')?.scrollIntoView({block:'center'})", 1500)
        await nxtjob()
        # ---- 4. my food chain
        await flash(); mark("hawk")
        await act("()=>document.querySelectorAll('#pick button')[1].click()", 1200)
        fid = await J(pg, "()=>window.__forager.st.lunch[1]")
        chain = {"bread": ["wheat", "me"], "apple": ["apple", "me"], "egg": ["wheat", "hen", "me"], "milk": ["grass", "cow", "me"]}[fid]
        names = {"wheat": "Wheat|Trigo", "apple": "Apple tree|Manzano", "hen": "Hen|Gallina", "cow": "Cow|Vaca", "grass": "Grass|Hierba", "me": "Me|Yo"}
        for j, c in enumerate(chain):
            await J(pg, "(p)=>{const b=[...document.querySelectorAll('.mc-card')].find(x=>!x.disabled&&new RegExp('(^|\\n)('+p+')$','i').test(x.innerText.trim()));b.scrollIntoView({block:'nearest'});b.click()}", names[c]); await pg.wait_for_timeout(1100)
            if j == 0: await flash(); mark("dive")
        await pick("/^(omnivores|omnívoros)/i", 2200)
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
