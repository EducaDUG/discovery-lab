import sys, asyncio, time, math
from playwright.async_api import async_playwright
URL = "https://morehumaned.com/discovery-lab/primary/leap-science/module-24-how-animals-work-together/sim-buddy-boat/activity.html"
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

async def tp(pg, x, z, yaw=None):
    await pg.evaluate("([x,z,y])=>{const s=window.__buddyScene.st;s.x=x;s.z=z;if(y!==null)s.yaw=y}", [x, z, yaw])

async def leave(pg):
    await pg.evaluate("()=>{const g=document.querySelector('[data-go]');g&&g.click()}"); await pg.wait_for_timeout(1500)

async def space(pg):
    for _ in range(20):
        if await pg.evaluate("()=>{const l=document.getElementById('land');return !!l&&!l.hidden}"): break
        await pg.wait_for_timeout(400)
    await pg.evaluate("()=>document.getElementById('land').click()"); await pg.wait_for_timeout(2200)

async def play(pg, ticks=70, stop_at=None):
    """generic autoplayer for the mission panel; returns when 'Sail on' (data-go) appears"""
    for _ in range(ticks):
        r = await pg.evaluate(r"""()=>{
          const p=document.getElementById('panel'); if(!p||p.hidden) return 'none';
          if(p.querySelector('[data-go]')) return 'done';
          const inp=p.querySelector('.em-type input:not([disabled])'); if(inp){const w=[...p.querySelectorAll('.em-word span')].map(s=>s.textContent).join('');inp.focus();return 'type:'+w}
          const w=[...p.querySelectorAll('.em-opts')].find(o=>!o.dataset.done); if(w){const b=[...w.querySelectorAll('.em-opt')].find(x=>!x.classList.contains('bad')); if(b){return 'opt'}}
          const b=[...p.querySelectorAll('button.btn--signal:not([data-go])')].find(x=>x.offsetParent); if(b){b.click();return 'btn'}
          return 'wait'}""")
        if r == "done": return True
        if r.startswith("type:"):
            for ch in r[5:]:
                await pg.keyboard.type(ch); await pg.wait_for_timeout(260)
            await pg.wait_for_timeout(900)
        elif r == "opt":
            # first try a likely-wrong option once (shows the friendly hint), then the right one
            await pg.evaluate(r"""()=>{const p=document.getElementById('panel');const w=[...p.querySelectorAll('.em-opts')].find(o=>!o.dataset.done);const bs=[...w.querySelectorAll('.em-opt')].filter(x=>!x.classList.contains('bad'));bs[0].click()}""")
            await pg.wait_for_timeout(1700)
        else:
            await pg.wait_for_timeout(700 if r == "btn" else 500)
            if r == "btn": await pg.wait_for_timeout(350)
    return False

async def main():
    global T0, PG
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}')")
        pg = await ctx.new_page(); PG = pg
        T0 = time.time()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000); await pg.wait_for_timeout(5000)
        await pg.evaluate("document.getElementById('view').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(600)
        await cinema(pg, True)
        await pg.mouse.click(640, 360); await pg.wait_for_timeout(300)
        await flash(); mark("sail")
        await pg.keyboard.down("ArrowUp"); await pg.wait_for_timeout(2500)
        await pg.keyboard.down("ArrowLeft"); await pg.wait_for_timeout(1500); await pg.keyboard.up("ArrowLeft"); await pg.wait_for_timeout(2500)
        await pg.keyboard.down("ArrowRight"); await pg.wait_for_timeout(1400); await pg.keyboard.up("ArrowRight"); await pg.wait_for_timeout(1500)
        await pg.keyboard.up("ArrowUp")
        # Dolphin Bay
        await tp(pg, -44, -18, 4.0); await pg.wait_for_timeout(1500)
        await flash(); mark("pod"); await space(pg)
        await play(pg)
        await flash(); mark("pod2"); await pg.wait_for_timeout(2500)
        await leave(pg)
        # Helper Reef
        await tp(pg, 46, -16, 1.2); await pg.wait_for_timeout(1500)
        await flash(); mark("reef"); await space(pg)
        await play(pg)
        await flash(); mark("reef2"); await pg.wait_for_timeout(2500)
        await leave(pg)
        # Friends Harbour
        await tp(pg, 0, 38, 0.0); await pg.wait_for_timeout(1500)
        await flash(); mark("harbour"); await space(pg)
        await play(pg)
        await flash(); mark("harbour2"); await pg.wait_for_timeout(3500)
        await flash(); mark("finish"); await pg.wait_for_timeout(2500)
        await pg.evaluate("()=>{const f=document.getElementById('finok');f&&f.click()}")
        await cinema(pg, False)
        await pg.evaluate(r"""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-90)}""")
        await pg.wait_for_timeout(500)
        await flash(); mark("quiz")
        cfg = await pg.evaluate("fetch('config.json').then(r=>r.json()).then(c=>c.knowledgeCheck.map(q=>[q.id,q.answer]))")
        names = await pg.evaluate("()=>{const n=[];document.querySelectorAll('input[type=radio],input[type=checkbox]').forEach(i=>{if(i.name&&!n.includes(i.name))n.push(i.name)});return n}")
        print("names", names[:3], len(names), flush=True)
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
