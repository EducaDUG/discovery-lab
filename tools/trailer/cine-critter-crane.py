"""All trailer footage for Critter Crane on a virtual clock (timers and frames advance one 1/30 s per screenshot).
usage: python cine-critter-crane.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SIM = "primary/leap-science/module-4-engineering-design/sim-critter-crane"
URL = "https://morehumaned.com/discovery-lab/" + SIM + "/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[],tm=[],id=1;performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.setTimeout=(f,ms=0,...a)=>{tm.push({t:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{tm=tm.filter(x=>x.id!==i)};
  window.__step=ms=>{vt+=ms;const due=tm.filter(x=>x.t<=vt);tm=tm.filter(x=>x.t>vt);due.forEach(x=>{try{x.f(...x.a)}catch(e){console.error(e)}});const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
HIDE = ".cc-keys,.cc-pad,.cc-fin,.site-head,header,[class*=a11y]{display:none!important}"
FULL = ".cc-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}"
PILE = (-7, 7.5)
def cam(p, l): return f"sc.setCam({{pos:{p},look:{l}}})"
def orbit(cx, cz, d0, d1, h0, h1, a0, a1, ly=1.2):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e,h={h0}+({h1}-({h0}))*e;sc.setCam({{pos:[{cx}+Math.sin(a)*d,h,{cz}+Math.cos(a)*d],look:[{cx},{ly},{cz}]}})}}"
# build a piece-by-piece set synchronously (aim + grabDrop), then optionally test
def build(mat, opt, slots):
    js = f"sc.setChallenge(JOB);sc.plan('{mat}',{opt});"
    for s in slots: js += f"sc.aim({PILE[0]},{PILE[1]});sc.grabDrop();sc.aim({s[0]},{s[1]});sc.grabDrop();"
    return js
SHOTS = [  # name, frames, setup, per-frame fn
 ("drone", 110, "sc.setChallenge('bridge');", orbit(0, 3, 36, 20, 26, 12, 0.8, -0.5, 0)),
 ("build", 170, "sc.setChallenge('bridge');sc.plan('planks',{posts:1});sc.setCam(null);window._g={};",
  "(f,n)=>{const A=[-7,7.5],P=[A,A,[0,2],[0,2],A,A,[0,0],[0,0]],seg=f/n*7,i=Math.min(6,Math.floor(seg)),k=seg-i,e=k*k*(3-2*k),a=P[i],b=P[i+1];"
  "sc.aim(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e);if(i%2===0&&k>.9&&!window._g[i]){window._g[i]=1;sc.grabDrop();}}"),
 ("bridgefail", 120, "sc.setChallenge('bridge');sc.plan('straw',{posts:0});" + "".join(f"sc.aim({PILE[0]},{PILE[1]});sc.grabDrop();sc.aim(0,{z});sc.grabDrop();" for z in (2, 0, -2)) + "sc.test(false);",
  orbit(0, 0.5, 9, 7, 3.5, 2.2, 1.0, 0.1, 0)),
 ("raft", 120, "sc.setChallenge('raft');sc.plan('barrels',{count:3});" + "".join(f"sc.aim({PILE[0]},{PILE[1]});sc.grabDrop();sc.aim({x},1.2);sc.grabDrop();" for x in (-1.95, 0, 1.95)) + "sc.test(true);",
  orbit(0, 1.2, 10, 7, 3.2, 2.4, -0.6, 0.5, 0)),
 ("towerfail", 120, "sc.setChallenge('tower');sc.plan('blocks',{layers:[1,1,1,1]});" + "".join(f"sc.aim({PILE[0]},{PILE[1]});sc.grabDrop();sc.aim(6,5.6);sc.grabDrop();" for _ in range(4)) + "sc.test(false);",
  orbit(6, 5.6, 14, 11, 4, 3, -0.4, 0.3, 2)),
 ("towerok", 110, "sc.setChallenge('tower');sc.plan('blocks',{layers:[3,2,1,1]});" + "".join(f"sc.aim({PILE[0]},{PILE[1]});sc.grabDrop();sc.aim(6,5.6);sc.grabDrop();" for _ in range(7)) + "sc.test(true);",
  orbit(6, 5.6, 13, 10, 4.5, 3.5, 0.5, -0.3, 2)),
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
        for name, n, setup, per in SHOTS:
            await pg.evaluate("()=>{const sc=window.__cc.scene;" + setup + "}")
            for i in range(10): await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
        # ---- the panels: a bridge job from question to a failed test ----
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.cc-fin{display:none!important}.cc-view{height:520px!important}';
          window.__cc.scene.setCam(null);window.__cc.start('bridge');window.scrollBy(0,document.querySelector('.cc').getBoundingClientRect().top-8)}""")
        for i in range(20): await pg.evaluate("__step(33.33)")
        T = lambda en, es: es if ES else en
        def pick(texts): return "(()=>{const t=" + json.dumps(texts) + ";const b=[...document.querySelectorAll('.cc-choices button')].find(x=>t.some(s=>x.textContent.includes(s)));b?b.click():console.log('miss')})()"
        def mat(i, j): return f"(()=>{{const r=document.querySelectorAll('.cc-choices');r[{i}].children[{j}].click()}})()"
        click_wide = "document.querySelector('.cc-wide').click()"
        await rec("ask", 110, acts={30: pick(["safe way", "sin peligro"])})
        await rec("imagine", 100, acts={20: pick(["Build a bridge", "Construir un puente"]), 50: pick(["stepping", "camino de piezas"])})
        await rec("plan", 130, acts={20: mat(0, 1), 55: mat(1, 1), 95: "document.querySelector('.cc-fact:last-of-type');0"})
        await pg.evaluate(click_wide)
        for i in range(30): await pg.evaluate("__step(33.33)")
        await pg.evaluate("window.__cc.go('test')")
        await rec("test", 90, acts={30: pick(["It will fail", "Fallará"])})
        for i in range(160): await pg.evaluate("__step(33.33)")
        await rec("result", 70)
        await pg.evaluate("window.__cc.start('who')")
        await rec("who", 100, acts={25: "document.querySelector('.cc-choices button:nth-child(1)').click()", 70: "document.querySelector('.cc-choices button:nth-child(2)').click()"})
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
