"""All trailer footage for Squirrel Year on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-squirrel-year.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-8-animal-habitats/sim-squirrel-year"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};let iv=[];window.setInterval=(f,ms=0)=>{iv.push({f,ms,n:vt+ms,id:++id});return id};window.clearInterval=i=>{iv=iv.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;iv.forEach(x=>{while(x.n<=vt){x.n+=x.ms;try{x.f()}catch(e){console.error(e)}}});const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".sq-fin,.sq-pop,.sq-pad,.sq-act,.sq-hud,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".sq-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;window.__sq.scene.setFixed({{p:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],l:[{cx},{ly},{cz}]}})}}"
def run(x0, z0, x1, z1):
    return f"(f,n)=>{{const sc=window.__sq.scene,x={x0}+({x1}-({x0}))*f/n,z={z0}+({z1}-({z0}))*f/n;sc.move({x1}-({x0}),{z1}-({z0}),0);sc.me.position.x=x;sc.me.position.z=z;sc.face(Math.atan2({x1}-({x0}),{z1}-({z0})));sc.move(1e-6*({x1}-({x0})),1e-6*({z1}-({z0})),.0001)}}"
G="window.__sq.go"
SHOTS = [
 ("drone", 120, G+"('home')", orbit(0, 0, 40, 24, 20, 11, 0.6, -0.4)),
 ("run", 130, G+"('home');sc.setFixed(null)", run(-2, 8, -10, 2)),
 ("oak", 110, G+"('home');sc.place(0,-3.6)", orbit(0, -5, 10, 7, 5, 2.6, 0.9, -0.3, 1.6)),
 ("autumn", 140, G+"('autumn');sc.setFixed(null)", run(-4, 7, -12, 2)),
 ("drey", 100, G+"('autumn');sc.place(0,-2.5);sc.face(3.14);sc.add('drey',1.6,-4.9,3.6)", orbit(1, -5, 9, 6, 4, 4.5, 0.8, -0.1, 3)),
 ("snow", 140, G+"('winter');sc.setFixed(null)", run(7, 3, 0, -1)),
 ("fox", 100, G+"('winter');sc.place(6.5,-3.5)", orbit(8, -5, 8, 5.5, 3.5, 2, 0.2, -0.9, 1)),
 ("hedge", 100, G+"('winter');sc.place(-3.5,9)", orbit(-6, 8, 6, 3.6, 3, 1.6, 0.9, -0.2, .5)),
 ("spring", 140, "window.__sq.st.built=['tree','nuts','water'];"+G+"('spring');sc.place(14,-12.5)", orbit(15, -14, 15, 9, 9, 4.5, -0.6, 0.6, 1)),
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
            if await pg.evaluate("!!(window.__sq&&window.__sq.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__sq.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        ONLY = None
        for name, n, setup, per in SHOTS:
            if pathlib.Path(f'{OUT}/cine_{name}.mp4').exists(): continue
            await pg.evaluate("()=>{const sc=window.__sq.scene;sc.setFixed(null);" + setup + "}")
            for i in range(20): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        await pg.evaluate("()=>{const sc=window.__sq.scene;sc.setFixed(null)}")
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.sq-fin{display:none!important}.sq-view{height:520px!important}';
          window.__sq.st.caches=[];window.__sq.st.drey={};window.__sq.go('autumn');window.scrollBy(0,document.querySelector('.sq').getBoundingClientRect().top-8)}""")
        for i in range(30): await pg.evaluate("__step(33.33)")
        await rec("panel", 180, acts={10: "window.__sq.scene.place(-11,3)", 40: "window.__sq.act()", 70: "window.__sq.scene.place(-3,5)", 110: "window.__sq.act()"})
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
