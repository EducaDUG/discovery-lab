import sys, asyncio, time, math
from playwright.async_api import async_playwright
URL = "http://localhost:8100/primary/leap-science/module-29-growing-plants/sim-seed-flyer/activity.html"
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
      st.textContent='.tr-cine .em-view{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important;z-index:2147483000!important;margin:0!important;max-height:none!important}.tr-cine header,.tr-cine .site-head,.tr-cine .lr-tag,.tr-cine .em-keys,.tr-cine .em-pad,.tr-cine .ss-act{visibility:hidden!important}.tr-cine .mc-panel{width:500px!important;max-width:44vw!important;max-height:94vh!important;top:16px!important;bottom:auto!important}';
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
        await pg.wait_for_function("()=>window.__seed", timeout=60000)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(600)
        await cinema(pg, True)
        async def act(js, wait=600):
            await J(pg, js); await pg.wait_for_timeout(wait)
        async def nxt():
            await until(pg, "()=>!!document.querySelector('#panel .btn--signal')", 40); await pg.wait_for_timeout(600); await act("()=>document.querySelector('#panel .btn--signal').click()", 700)
        async def opt_(rx, wait=900):
            await until(pg, "()=>[...document.querySelectorAll('.em-opt')].some(b=>/%s/i.test(b.innerText)&&!b.closest('[data-done]'))" % rx, 25); await pg.wait_for_timeout(500)
            await act("()=>[...document.querySelectorAll('.em-opt')].find(b=>/%s/i.test(b.innerText)&&!b.closest('[data-done]')).click()" % rx, wait)
        async def steer(k):
            await J(pg, "()=>{const a=window.__seed.scene.peek();clearInterval(window.__a);window.__a=setInterval(()=>{const s=a.spots.find(s=>s.k==='%s'),S=a.S;S.keys.r=s.x-S.x>.4;S.keys.l=S.x-s.x>.4;S.keys.b=s.z-S.z>.4;S.keys.f=S.z-s.z>.4;},50)}" % k)
        async def care(w, l, wait=2400):
            await act("()=>{document.querySelector('#wat [data-v=\\'%d\\']').click();document.querySelector('#lig [data-v=\\'%d\\']').click()}" % (w, l), wait)
        await act("()=>window.__seed.startJob('fly')", 700)
        await flash(); mark("build"); await steer("soil"); await pg.wait_for_timeout(4500)
        await flash(); mark("boom")
        await until(pg, "()=>!!document.querySelector('#box .em-opt')", 40); await act("()=>clearInterval(window.__a)", 800)
        await flash(); mark("dive")
        await opt_("warmth|calor", 1800)
        await act("()=>window.__seed.startJob('nursery')", 800)
        await flash(); mark("balance")
        await care(2, 0, 2200); await care(0, 1); await care(1, 0)
        await flash(); mark("look"); await care(2, 1); await care(1, 1)
        await act("()=>window.__seed.startJob('sun')", 1000)
        await flash(); mark("hawk")
        await opt_("All three|Los tres", 1200)
        for v in range(100, -1, -10):
            await act("()=>{const r=document.querySelector('#sunr');r.value=%d;r.dispatchEvent(new Event('input'))}" % v, 280)
        await pg.wait_for_timeout(4500); mark("finish"); await pg.wait_for_timeout(2500)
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
