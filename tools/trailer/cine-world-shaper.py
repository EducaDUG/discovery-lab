"""All trailer footage for World Shaper on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-world-shaper.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-9-biomes-around-the-world/sim-world-shaper"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};let iv=[];window.setInterval=(f,ms=0)=>{iv.push({f,ms,n:vt+ms,id:++id});return id};window.clearInterval=i=>{iv=iv.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;iv.forEach(x=>{while(x.n<=vt){x.n+=x.ms;try{x.f()}catch(e){console.error(e)}}});const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".ws-fin,.ws-pop,.ws-turn,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".ws-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(y0, y1, p0, p1, d0, d1):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k);window.__ws.scene.view({y0}+({y1}-({y0}))*e,{p0}+({p1}-({p0}))*e,{d0}+({d1}-({d0}))*e)}}"
def morph(a, b, y0, y1, d0, d1):  # slide the climate from a to b while orbiting
    return f"(f,n)=>{{const k=Math.min(1,f/n*1.6),W=window.__ws,v=i=>Math.round({list(a)}[i]+({list(b)}[i]-{list(a)}[i])*k);W.set(v(0),v(1),v(2));W.scene.view({y0}+({y1}-({y0}))*f/n,.5,{d0}+({d1}-({d0}))*f/n)}}"
S = "window.__ws.go('explore');window.__ws.set"
SHOTS = [
 ("drone", 120, S+"(55,40,0)", orbit(-0.8, 0.6, .9, .45, 34, 22)),
 ("morph1", 150, S+"(55,40,0)", morph((55,40,0), (90,5,0), 0.2, 1.0, 21, 17)),
 ("desert", 100, S+"(90,5,0)", orbit(1.2, 2.2, .45, .35, 17, 12)),
 ("morph2", 150, S+"(90,5,0)", morph((90,5,0), (10,35,0), 2.2, 3.0, 19, 18)),
 ("forest", 120, S+"(85,90,0)", orbit(-0.5, 0.7, .55, .35, 21, 14)),
 ("morph3", 150, S+"(60,50,0)", morph((60,50,0), (60,50,95), 0.4, 1.4, 22, 19)),
 ("savanna", 100, S+"(70,42,0)", orbit(3.4, 4.3, .4, .3, 16, 12)),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        async def handle(route):
            f = ROOT / route.request.url.split("/discovery-lab/", 1)[1].split("?")[0].split("#")[0]
            if f.is_dir(): f = f / "index.html"
            if not f.exists(): return await route.continue_()
            ct = "text/javascript" if f.suffix == ".js" else (mimetypes.guess_type(str(f))[0] or "application/octet-stream")
            await route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ct})
        await ctx.route("https://morehumaned.com/discovery-lab/**", handle)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + VCLOCK)
        pg = await ctx.new_page(); pg.set_default_timeout(240000)
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for i in range(400):
            await pg.evaluate("__step(33.33)")
            if await pg.evaluate("!!(window.__ws&&window.__ws.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__ws.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        ONLY = None
        for name, n, setup, per in SHOTS:
            if pathlib.Path(f'{OUT}/cine_{name}.mp4').exists(): continue
            await pg.evaluate("()=>{" + setup + "}")
            for i in range(40): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.ws-fin{display:none!important}.ws-view{height:400px!important}';
          window.__ws.st.saved={};window.__ws.go('rescue');window.__ws.set(55,40,0);window.scrollBy(0,document.querySelector('.ws').getBoundingClientRect().top-8)}""")
        for i in range(30): await pg.evaluate("__step(33.33)")
        await rec("panel", 200, acts={15: "window.__ws.set(75,30,0)", 60: "window.__ws.set(85,10,0)", 150: "window.__ws.set(30,30,0)"})
        for i in range(40): await pg.evaluate("__step(33.33)")
        # ---- quiz and PDF ----
        await pg.evaluate("""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-20)}""")
        cfg = json.loads((ROOT / SIM / "config.json").read_text(encoding="utf8"))
        ANS = [q["answer"] for q in cfg["knowledgeCheck"]]
        names = await pg.evaluate("()=>{const n=[];document.querySelectorAll('input[type=radio]').forEach(i=>{if(!n.includes(i.name))n.push(i.name)});return n}")
        acts = {}
        for i, (nm, a) in enumerate(zip(names, ANS)):
            acts[5 + i * 16] = f"(()=>{{const i=document.querySelector(\"input[name='{nm}'][value='{a}']\");const e=i.closest('label')||i;e.scrollIntoView({{block:'center',behavior:'instant'}});e.click()}})()"
        await rec("quiz", 170, acts=acts)
        await pg.evaluate("(t)=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.includes(t)).click()", "Comprobar mis" if ES else "Check my answers")
        for i in range(30): await pg.evaluate("__step(33.33)")
        await pg.fill("#student-name", "Alex Rivera")
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("(t)=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.includes(t)).click()", "Generar evidencia" if ES else "Generate Evidence")
        await (await dl.value).save_as(OUT + "/evidence.pdf"); print("pdf ok")
        await b.close()
asyncio.run(main())
