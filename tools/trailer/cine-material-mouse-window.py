"""All trailer footage for Material Mouse on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-material-mouse.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-5-introduction-to-matter/sim-material-mouse"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".mm-keys,.mm-pad,.mm-fin,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".mm-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
SHOTS = [  # name, frames, setup, per-frame fn
 ("drone", 110, "sc.place(0,6,3.14);", orbit(0, 0, 30, 18, 20, 9, 0.9, -0.6, 0)),
 ("scanduck", 100, "sc.place(0.5,3.6,0.6);sc.scan('duck');", orbit(3, 1, 8, 5.5, 3.2, 2.2, 0.4, 1.6, 1.2)),
 ("dropspoon", 120, "sc.place(2,9,3.14);sc.drop('spoon');", orbit(8, 5, 14, 10, 7, 4.5, -0.9, 0.2, 1.6)),
 ("dropduck", 120, "sc.place(2,9,3.14);sc.drop('duck');", orbit(8, 5, 13, 9, 6, 4, 0.9, -0.2, 1.7)),
 ("sort", 120, "sc.place(0,5,3.14);sc.toBin('wood','hard');setTimeout(()=>sc.toBin('sponge','soft'),700);", orbit(0.4, 8, 11, 7.5, 6, 4.5, -0.5, 0.5, 0.8)),
 ("umbrella", 140, "sc.place(-2,2,3.14);sc.designTest('umbrella','plastic',true);", None),
 ("umbrellafail", 140, "sc.place(-2,2,3.14);sc.designTest('umbrella','paper',false);", None),
 ("boat", 130, "sc.place(2,2,1.3);sc.designTest('boat','wood',true);", None),
 ("window", 130, "sc.place(-8,0,3.14);sc.designTest('window','glass',true);", None),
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
        pg = await ctx.new_page(); pg.set_default_timeout(60000)
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for i in range(400):
            await pg.evaluate("__step(33.33)")
            if await pg.evaluate("!!(window.__mm&&window.__mm.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(2000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", HIDE + FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__mm.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        for name, n, setup, per in [x for x in SHOTS if x[0]=='window']:
            await pg.evaluate("()=>{const sc=window.__mm.scene;" + setup + "}")
            for i in range(10): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        # ---- the panels ----
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.mm-fin{display:none!important}.mm-view{height:520px!important}';
          window.__mm.scene.setCam(null);window.__mm.start('scan');window.scrollBy(0,document.querySelector('.mm').getBoundingClientRect().top-8)}""")
        for i in range(30): await pg.evaluate("__step(33.33)")
        click = lambda sel: f"(()=>{{const b=document.querySelector({json.dumps(sel)});b&&b.click()}})()"
        def pick(texts): return "(()=>{const t=" + json.dumps(texts) + ";const b=[...document.querySelectorAll('.mm-choices button')].find(x=>t.some(s=>x.textContent.includes(s)));b?b.click():console.log('miss')})()"
        await rec("scan", 140, acts={15: "(()=>{window.__mm.pickToy('duck')})()", 90: click("#detail .mm-choices button:nth-child(2)")})
        await pg.evaluate("window.__mm.start('float')")
        await rec("float", 150, acts={20: click(".mm-choices button:nth-child(1)")})
        for i in range(120): await pg.evaluate("__step(33.33)")
        await pg.evaluate("window.__mm.start('sort')")
        await rec("sortp", 130, acts={20: click(".mm-choices button:nth-child(1)"), 80: click(".mm-choices button:nth-child(2)")})
        await pg.evaluate("window.__mm.start('design')")
        await rec("designp", 220, acts={25: pick(["Paper", "Papel"]), 120: pick(["Plastic", "Plástico"])})
        for i in range(120): await pg.evaluate("__step(33.33)")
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
