"""All trailer footage for Night Tracker, on a virtual clock (one 1/30 s frame per screenshot: perfectly smooth).
usage: python cine-night-tracker.py <workdir> <lang>   -> cine_*.mp4 + evidence.pdf"""
import sys, asyncio, subprocess, mimetypes, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = "https://morehumaned.com/discovery-lab/primary/leap-science/module-3-how-animals-act/sim-night-tracker/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
ES = LANG == "es"
VCLOCK = r"""(()=>{let vt=1000,q=[];performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.__step=ms=>{vt+=ms;const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
FULL = ".nt-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}.nt-keys,.nt-pad,.nt-fin,.site-head,header,[class*=a11y]{display:none!important}"
def orbit(x, z, d0, d1, h, a0, a1, ly=1.4):
    return f"(f,n)=>{{const k=f/n,e=k*k*(3-2*k),a={a0}+({a1}-({a0}))*e,d={d0}+({d1}-({d0}))*e;sc.setCam({{pos:[{x}+Math.sin(a)*d,{h},{z}+Math.cos(a)*d],look:[{x},{ly},{z}]}})}}"
# animal positions: trail ends + helpers waiting beside their lanterns
SHOTS = [  # name, frames, setup, per-frame fn, keys
 ("drone", 120, "", orbit(0, 4, 42, 16, 14, 0.9, -0.3, 1), []),
 ("walk", 110, "sc.setCam(null);sc.goTo('rabbit')", "(f,n)=>{}", ["ArrowUp"]),
 ("deer", 80, "sc.reveal('deer');sc.jumpTo(20,-26)", orbit(20, -26, 8, 4.6, 3, -0.9, -0.2, 2), []),
 ("fox", 70, "sc.reveal('fox')", orbit(-32, -2, 7, 4, 2.2, 1.9, 1.1, 1), []),
 ("wolf", 80, "", orbit(-30.6, 13.2, 7, 4.5, 2.4, 0.3, 1.2, 1.3), []),
 ("bear", 70, "", orbit(2.6, -37, 8, 5, 2.6, 0.5, -0.3, 1.8), []),
 ("owl", 70, "", orbit(-26.4, -22.8, 6.5, 3.8, 2, 0.9, 0.2, 1.1), []),
 ("bee", 70, "", orbit(14.8, 27.2, 6, 3.6, 2.2, -0.8, 0, 1.6), []),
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
            if await pg.evaluate("!!(window.__nt&&window.__nt.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(3000)
        await pg.evaluate("(css)=>{const s=document.createElement('style');s.id='tr';s.textContent=css;document.head.append(s)}", FULL)
        for i in range(60): await pg.evaluate("__step(33.33)")
        def enc(name): return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
        async def rec(name, n, per=None, acts={}):
            proc = enc(name)
            for f in range(n):
                if f in acts: await pg.evaluate(acts[f])
                if per: await pg.evaluate("([f,n])=>{const sc=window.__nt.scene;(" + per + ")(f,n)}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait(); print(name, "ok", flush=True)
        for name, n, setup, per, keys in SHOTS:
            await pg.evaluate("()=>{const sc=window.__nt.scene;" + setup + "}")
            for k in keys: await pg.keyboard.down(k)
            for i in range(20): await pg.evaluate("([f,n])=>{const sc=window.__nt.scene;(" + per + ")(f,n)}", [0, n]); await pg.evaluate("__step(33.33)")
            await rec(name, n, per)
            for k in keys: await pg.keyboard.up(k)
        # ---- the missions, with their panels ----
        await pg.evaluate("""()=>{document.getElementById('tr').textContent='.site-head,header,[class*=a11y],.nt-fin{display:none!important}.nt-view{height:520px!important}';
          window.__nt.scene.setCam(null);const r=document.querySelector('.nt').getBoundingClientRect();window.scrollBy(0,r.top-8)}""")
        for i in range(20): await pg.evaluate("__step(33.33)")
        def tap(t): return f"(()=>{{const b=[...document.querySelectorAll('.nt button')].find(b=>!b.disabled&&b.textContent.includes({t!r}));b?b.click():console.log('miss',{t!r})}})()"
        def size(v): return f"[...document.querySelectorAll('.nt-choices button')].find(b=>b.textContent=='{v}').click()"
        T = lambda en, es: es if ES else en
        await pg.evaluate("document.querySelector('[data-go=tracks]').click()")
        await rec("tracks", 130, acts={5: tap(T("Take me to the end", "Llévame al final")), 50: size(4), 95: tap(T("Rabbit", "Conejo"))})
        await pg.evaluate("document.querySelector('[data-go=senses]').click()")
        await rec("senses", 140, acts={5: tap(T("Listen", "Escuchar")), 60: tap(T("Take me there", "Llévame allí")), 105: tap(T("Hearing", "Oído"))})
        await pg.evaluate("document.querySelector('[data-go=signals]').click()")
        await rec("signals", 140, acts={8: tap(T("Play the message", "Escuchar el mensaje"))})
        await pg.evaluate("document.querySelector('[data-go=guess]').click()")
        await rec("guess", 130, acts={15: "document.querySelector('.nt-choices button').click()", 55: tap(T("Another clue", "Otra pista")), 95: tap(T("Another clue", "Otra pista"))})
        # ---- quiz and PDF ----
        await pg.evaluate("""()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/Show what you know|Demuestra lo que sabes/.test(e.innerText));h.scrollIntoView({block:'start'});window.scrollBy(0,-20)}""")
        ANS = [o for o in "abcabcabac"]
        import json
        cfg = json.loads((ROOT / "primary/leap-science/module-3-how-animals-act/sim-night-tracker/config.json").read_text(encoding="utf8"))
        ANS = [q["answer"] for q in cfg["knowledgeCheck"]]
        names = await pg.evaluate("()=>{const n=[];document.querySelectorAll('input[type=radio]').forEach(i=>{if(!n.includes(i.name))n.push(i.name)});return n}")
        acts = {}
        for i, (nm, a) in enumerate(zip(names, ANS)):
            acts[5 + i * 16] = f"(()=>{{const i=document.querySelector(\"input[name='{nm}'][value='{a}']\");const e=i.closest('label')||i;e.scrollIntoView({{block:'center',behavior:'instant'}});e.click()}})()"
        await rec("quiz", 170, acts=acts)
        await pg.evaluate(tap.__call__("Comprobar mis" if ES else "Check my answers").replace(".nt button", "button"))
        await pg.wait_for_timeout(1000)
        await pg.fill("#student-name", "Alex Rivera")
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("(t)=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.includes(t)).click()", "Generar evidencia" if ES else "Generate Evidence")
        await (await dl.value).save_as(OUT + "/evidence.pdf"); print("pdf ok")
        await b.close()
asyncio.run(main())
