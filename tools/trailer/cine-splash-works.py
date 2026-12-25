"""All trailer footage for Splash Works on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-splash-works.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-13-the-science-of-water/sim-splash-works"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};let iv=[];window.setInterval=(f,ms=0)=>{iv.push({f,ms,n:vt+ms,id:++id});return id};window.clearInterval=i=>{iv=iv.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;iv.forEach(x=>{while(x.n<=vt){x.n+=x.ms;try{x.f()}catch(e){console.error(e)}}});const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".sw-fin,.sw-pop,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".sw-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def mv(expr, x0, x1, y0, y1, z0, z1):  # expr sets the bench from k (0..1) while the camera glides
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),W=window.__sw;W.scene.set({expr});W.scene.camera({x0}+({x1}-({x0}))*e,{y0}+({y1}-({y0}))*e,{z0}+({z1}-({z0}))*e)}}"
D, T, P, S = [f"window.__sw.go('{m}')" for m in ("drops","states","pour","save")]
DROPS = "Array.from({length:100},(_,i)=>i<Math.floor(k*160)?(i<97?'salt':i<99?'ice':'fresh'):'none')"
SHOTS = [
 ("drops", 150, D, mv("{view:'drops',colours:"+DROPS+"}", -3, 1, 3.4, 3.0, 11, 8.5)),
 ("freeze", 120, T, mv("{view:'states',temp:k<.35?1:0}", -3, 1, 4, 3, 9, 7.5)),
 ("boil", 150, T, mv("{view:'states',temp:k<.2?1:2}", 2, -2, 3, 3.6, 8, 10)),
 ("pour", 150, P, mv("{view:'pour',jar:1,pouring:k<.85,levels:[4,Math.min(8,k*9),3]}", -3, 2, 5, 3.6, 12, 9.5)),
 ("save", 130, S, mv("{view:'save',buckets:[8,4,1,2].map(n=>Math.min(n,Math.floor(k*14)))}", -3, 3, 4, 2.8, 12, 11)),
 ("chart", 100, S, mv("{view:'save',buckets:[8,4,1,2]}", 4, 0, 2.4, 3.2, 9, 12)),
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
            if await pg.evaluate("!!(window.__sw&&window.__sw.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__sw.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        ONLY = None
        for name, n, setup, per in SHOTS:
            if pathlib.Path(f'{OUT}/cine_{name}.mp4').exists(): continue
            await pg.evaluate("()=>{" + setup + "}")
            for i in range(40): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.sm-fin{display:none!important}.sw-view{height:360px!important}';
          window.__sw.scene.camera(null);window.__sw.st.pStep=0;window.__sw.st.lv=[0,0,0];window.__sw.st.jar=0;window.__sw.go('pour');window.scrollBy(0,document.querySelector('.sw').getBoundingClientRect().top-8)}""")
        for i in range(30): await pg.evaluate("__step(33.33)")
        C="window.__sw.cup()"
        J1="document.querySelectorAll(\'[data-j]\')[1]?.click()"
        await rec("panel", 200, acts={10: C, 25: C, 40: C, 55: C, 75: J1, 90: C, 105: C, 120: C, 135: C, 170: "document.querySelector('[data-w=s]')?.click()"})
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
