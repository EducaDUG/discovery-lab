"""All trailer footage for Pip's Heat Wand on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-pip-heat-wand.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-6-how-matter-changes/sim-pip-heat-wand"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};let iv=[];window.setInterval=(f,ms=0)=>{iv.push({f,ms,n:vt+ms,id:++id});return id};window.clearInterval=i=>{iv=iv.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;iv.forEach(x=>{while(x.n<=vt){x.n+=x.ms;try{x.f()}catch(e){console.error(e)}}});const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".pw-keys,.pw-fin,.pw-tag,.pw-modes,.pw-cams,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".pw-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
def free(cx, cz, d0, d1, h0, h1, a0, a1, ly=2.0):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
def G(mode, x, z, pre): return f"sc.setMode({mode});sc.place({x},{z});sc.use(true);window.__pre={pre};"
SHOTS = [  # name, frames, setup, per-frame fn, pre-run frames (not recorded)
 ("drone", 110, "sc.use(false);sc.place(0,0);", free(0, 0, 36, 22, 24, 11, 0.9, -0.5, 1.5), 0),
 ("bridge", 190, G(-1, -2, 1, 0), free(-2, 1, 15, 11, 7, 4.5, 1.2, 0.2, 1.5), 0),
 ("bridge2", 120, "", free(-2, 1, 12, 9, 3.5, 5, -0.4, -1.2, 1.5), 0),
 ("fish", 130, G(1, 3.6, -3.3, 0), free(3.6, -3.3, 10, 7, 4, 3, -0.6, 0.5, 1.6), 0),
 ("kettle", 150, G(1, 7.6, -2.4, 0), free(7.6, -2.4, 12, 8, 3.2, 5, 0.3, 1.4, 2.4), 0),
 ("choc", 160, G(1, 6, 4.4, 0), free(6, 4.4, 9, 6.5, 5, 3.4, 2.4, 3.3, 1.2), 0),
 ("egg", 150, G(1, 1.2, 4.6, 0), free(1.2, 4.6, 9, 6, 6, 3.2, 3.4, 2.4, 1.2), 0),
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
            if await pg.evaluate("!!(window.__pw&&window.__pw.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__pw.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        ONLY = __import__('os').environ.get('ONLY')
        for name, n, setup, per, _ in ([] if ONLY else SHOTS):
            if pathlib.Path(f'{OUT}/cine_{name}.mp4').exists(): continue
            if setup: await pg.evaluate("()=>{const sc=window.__pw.scene;" + setup + "}")
            for i in range(10): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        await pg.evaluate("()=>{window.__pw.scene.use(false);window.__pw.scene.setCam(null)}")
        # ---- the panels: lens + missions + argument ----
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.pw-fin{display:none!important}.pw-view{height:520px!important}';
          window.scrollBy(0,document.querySelector('.pw').getBoundingClientRect().top-8)}""")
        click = lambda sel: f"(()=>{{const b=document.querySelector({json.dumps(sel)});b&&b.click()}})()"
        await pg.evaluate("()=>{const s=window.__pw.scene;s.setMode(1);s.place(7.6,-2.4);s.use(true)}")
        if not ONLY: await rec("lens", 150, acts={60: "(()=>{window.__pw.scene.setMode(-1)})()", 110: click("[data-q=kettle]")})
        await pg.evaluate("()=>{const s=window.__pw.scene;s.use(false)}")
        await pg.evaluate("()=>{const x=document.createElement('style');x.textContent='.pw-ask{display:none!important}';document.head.append(x)}")
        await pg.evaluate("()=>{Object.assign(window.__pw.st.ev,{pond:'back',fish:'back',kettle:'back',choc:'back',egg:'stayed'})}")
        await pg.evaluate(click("[data-q=argue]"))
        await pg.evaluate("()=>{const x=document.createElement('style');x.textContent='.pw-lens,.pw-states,.pw-coach{display:none!important}.pw-panel{max-height:none!important}';document.head.append(x)}")
        for i in range(20): await pg.evaluate("__step(33.33)")
        yes = lambda i, a: f"(()=>{{[...document.querySelectorAll('.pw-arg')][{i}].querySelector('[data-a=\"{a}\"]').click()}})()"
        await rec("argue", 150, acts={20: yes(0, "yes"), 50: yes(1, "yes"), 80: yes(2, "yes"), 110: yes(3, "no")})
        await pg.evaluate("()=>{document.querySelectorAll('.pw-fin').forEach(e=>e.remove())}")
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
