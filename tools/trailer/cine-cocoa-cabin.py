"""All trailer footage for Cocoa Cabin Lab on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-cocoa-cabin.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-7-more-changes-in-matter/sim-cocoa-cabin"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};let iv=[];window.setInterval=(f,ms=0)=>{iv.push({f,ms,n:vt+ms,id:++id});return id};window.clearInterval=i=>{iv=iv.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;iv.forEach(x=>{while(x.n<=vt){x.n+=x.ms;try{x.f()}catch(e){console.error(e)}}});const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".cc-fin,.cc-pop,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".cc-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
def free(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.6):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.camFree({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
K = "[.036,.026,.014,.0065]"
def cool(t0, t1, cx, d0, d1, h0, h1, a0, a1):
    return f"(f,n)=>{{const R=window.__cc.R,t={t0}+({t1}-({t0}))*f/n;R.t=t;R.mugT={K}.map(c=>10+75*Math.exp(-c*t));" + free(cx, 0, d0, d1, h0, h1, a0, a1, 1.4)[len("(f,n)=>{"):]
SHOTS = [
 ("drone", 120, "sc.setThermal(false);", free(5, 0, 34, 22, 14, 9, 0.5, -0.4, 1.5)),
 ("heat", 140, "sc.source('candle');window.__cc.R.spoonT=10;", free(-10, 0, 10, 6.5, 5, 3, 0.9, -0.6, 1.6)),
 ("spoonth", 130, "sc.setThermal(true);window.__cc.R.spoonT=160;sc.source('candle');", free(-10, 0, 8, 5.5, 3.5, 3, -0.8, 0.5, 1.6)),
 ("cubes", 150, "sc.setThermal(false);sc.source(null);sc.cam('temp');window.__cc.R.cupT=60;window.__cc.R.potT=60;setTimeout(()=>sc.dropCube('cup'),300);setTimeout(()=>sc.dropCube('pot'),1100);setTimeout(()=>sc.dropCube('cup'),2000);", free(-3, 0, 11, 8, 5, 3.4, 0.5, -0.4, 1.3)),
 ("cubesth", 110, "sc.setThermal(true);window.__cc.R.cupT=20;window.__cc.R.potT=58;", free(-3, 0, 9, 7, 4, 3, -0.5, 0.5, 1.2)),
 ("mixoil", 130, "sc.setThermal(false);sc.resetJar();sc.pour('oil');", free(4, 0, 9, 6.5, 4.5, 3, 0.3, -0.5, 1.6)),
 ("mixsoda", 140, "sc.resetJar();sc.pour('soda');", free(4, 0, 9, 6.5, 3.5, 4.5, -0.6, 0.4, 1.8)),
 ("mugsth", 140, "sc.setThermal(true);window.__cc.R.t=0;", cool(0, 40, 17.1, 20, 15, 9, 5, 0.3, -0.3)),
 ("mugs", 110, "sc.setThermal(false);", cool(40, 40, 17.1, 16, 12, 5, 3.5, -0.4, 0.3)),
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
            if await pg.evaluate("!!(window.__cc&&window.__cc.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__cc.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        ONLY = __import__('os').environ.get('ONLY')
        for name, n, setup, per in ([] if ONLY else SHOTS):
            if pathlib.Path(f'{OUT}/cine_{name}.mp4').exists(): continue
            await pg.evaluate("()=>{const sc=window.__cc.scene;" + setup + "}")
            for i in range(10): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        await pg.evaluate("()=>{const sc=window.__cc.scene;sc.camFree(null);sc.setThermal(false);sc.source(null);sc.resetJar()}")
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.cc-fin{display:none!important}.cc-view{height:520px!important}';
          window.scrollBy(0,document.querySelector('.cc').getBoundingClientRect().top-8)}""")
        click = lambda sel: f"(()=>{{const b=document.querySelector({json.dumps(sel)});b&&b.click()}})()"
        await pg.evaluate("()=>{window.__cc.R.t=0;window.__cc.R.mugT=[85,85,85,85]}")
        await pg.evaluate(click("[data-q=ins]"))
        for i in range(30): await pg.evaluate("__step(33.33)")
        await rec("graph", 200, acts={5: click("#spd"), 8: click("#spd"), 12: click("#go"), 60: "window.__cc.setTherm(true)", 140: "window.__cc.setTherm(false)"})
        for i in range(30): await pg.evaluate("__step(33.33)")
        await pg.evaluate(click("[data-q=mix]"))
        for i in range(20): await pg.evaluate("__step(33.33)")
        await rec("mixpanel", 150, acts={10: "(()=>{document.querySelectorAll('.cc-four button')[1].click()})()", 40: click(".cc-pour")})
        await pg.evaluate("()=>{document.querySelectorAll('.cc-fin').forEach(e=>e.remove())}")
        for i in range(60): await pg.evaluate("__step(33.33)")
        if ONLY:
            await b.close(); return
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
