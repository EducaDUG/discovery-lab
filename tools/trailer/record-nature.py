"""Nature Positive trailer recorder (usage: record-nature.py <workdir> <en|es>), frame-exact (virtual clock, see record-food-tests.py).
Writes <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64, functools, threading, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SIM = "secondary/us-pathway/high-school/environmental-science/sim-nature-positive"
OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else "en"; ES = LANG == "es"
class Q(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json"}
    def log_message(self, *a): pass
FPS = 30; DT = 1000 / FPS
FR = os.path.join(OUT, "frames"); os.makedirs(FR, exist_ok=True)
N = [0]; marks = []; PG = None; CDP = None; CAP = [False]

CLOCK = r"""(()=>{let now=0;const t0=Date.now();const q=[];let id=1;let raf=[];
performance.now=()=>now;Date.now=()=>t0+now;
const add=(f,d,a,iv)=>{const i=id++;q.push({i,t:now+Math.max(iv?1:0,+d||0),f,a,iv:iv?Math.max(1,+d||0):0});return i};
window.setTimeout=(f,d,...a)=>add(f,d,a,false);window.setInterval=(f,d,...a)=>add(f,d,a,true);
window.clearTimeout=window.clearInterval=i=>{const k=q.findIndex(x=>x.i===i);if(k>=0)q.splice(k,1)};
window.requestAnimationFrame=f=>{const i=id++;raf.push({i,f});return i};
window.cancelAnimationFrame=i=>{raf=raf.filter(x=>x.i!==i)};
window.__adv=(ms)=>{const end=now+ms;for(let g=0;g<5000;g++){let n=null;for(const x of q)if(x.t<=end&&(!n||x.t<n.t))n=x;if(!n)break;now=n.t;
 if(n.iv)n.t+=n.iv;else q.splice(q.indexOf(n),1);try{typeof n.f==='function'?n.f(...n.a):(0,eval)(n.f)}catch(e){console.error(e)}}
 now=end;const r=raf;raf=[];r.forEach(x=>{try{x.f(now)}catch(e){console.error(e)}})};
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{scrollbar-width:none}::-webkit-scrollbar{display:none}';document.head.append(s)});
})();"""

async def frame():
    await PG.evaluate(f"(()=>{{window.__adv&&window.__adv({DT});document.querySelectorAll('iframe').forEach(f=>{{f.contentWindow&&f.contentWindow.__adv&&f.contentWindow.__adv({DT})}})}})()")
    if CAP[0]:
        r = await CDP.send("Page.captureScreenshot", {"format": "jpeg", "quality": 92})
        open(os.path.join(FR, f"{N[0]:06d}.jpg"), "wb").write(base64.b64decode(r["data"])); N[0] += 1
    else:
        await asyncio.sleep(0.01)

async def tick(ms):
    for _ in range(max(1, round(ms / DT))): await frame()

def mark(name):
    marks.append((name, round(N[0] / FPS, 3))); print(name, marks[-1][1], flush=True)

async def js(code, arg=None):
    return await PG.evaluate(code, arg)

async def click(text, wait=1500):
    ok = await js(r"""(t)=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.trim().toLowerCase().includes(t.toLowerCase()));if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true}""", text)
    if not ok: print("miss", text, flush=True)
    await tick(wait)

async def orbit(dx, dy, ms):
    cx, cy = 640, 360; steps = max(2, round(ms / DT))
    await PG.mouse.move(cx, cy); await PG.mouse.down()
    for i in range(1, steps + 1):
        f = i / steps; e = f * f * (3 - 2 * f)
        await PG.mouse.move(cx + dx * e, cy + dy * e); await frame()
    await PG.mouse.up()



SETUP = r"""
window.__np=()=>document.querySelector('.np').__np;
window.shut=()=>{for(let n=0;n<8;n++){const v=[...document.querySelectorAll('.np-veil')].pop();if(!v)return;const o=v.querySelector('.np-opt:not(:disabled)'),go=[...v.querySelectorAll('.np-btn.go')].pop();(o&&!go?o:go||v.querySelector('.np-x'))?.click()}};
window.prep=async()=>{const base=location.pathname.replace('activity.html','');window.E=await import(base+'np-sim.js?v=1');window.D=await import(base+'np-data.js?v=1');};
window.near=()=>[...Array(784).keys()].sort((a,b)=>Math.hypot(a%28-17,Math.floor(a/28)-13)-Math.hypot(b%28-17,Math.floor(b/28)-13));
window.put=(t)=>{const s=__np().s;s.cash=Math.max(s.cash,900);for(const k in s.stock)s.stock[k]=Math.max(s.stock[k],40);for(const i of near()){const p=E.preview(s,t,i);if(p.ok&&p.lost<1.5){E.build(s,t,i);return i}}return -1};
window.step=(t)=>{const i=t?put(t):-1;__np().advance();shut();if(i>=0)__np().scene.celebrate(i,0xffe36b)};
window.buffers=(n)=>{const s=__np().s;s.cash=Math.max(s.cash,3000);let k=0;for(const i of near()){if(k>=n)break;if(E.zoneCheck(s,'buffer',i).ok){E.zone(s,'buffer',i);k++}}__np().advance();shut()};
"""

def L(en, es): return es if ES else en


async def cam(ms, rot=0.0, zoom=1.0):
    n = max(1, round(ms / DT))
    for _ in range(n):
        await js("([r,z])=>{const s=__np().scene;r&&s.rotate(r);z!==1&&s.zoom(z)}", [rot / n, zoom ** (1 / n)]); await frame()

async def cine(on, i=None, dist=None, tilt=0.0):
    await js(r"""([on])=>{let st=document.getElementById('trc');if(!st){st=document.createElement('style');st.id='trc';document.head.append(st)}
      st.textContent=on?'.np > *:not(canvas):not(.np-veil):not(:has(canvas)){visibility:hidden!important}':''}""", [on])
    if i is not None: await js("([c,r,d,t])=>{const s=__np().scene;s.focus(r*28+c,d);t&&s.tilt(t)}", [i[0], i[1], dist, tilt]); await tick(2200)

async def main():
    global PG, CDP
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    cfg = json.load(open(os.path.join(ROOT, SIM, "config.json"), encoding="utf-8"))
    bank = cfg["knowledgeCheck"]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"window.__trailer=true;localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-a11y-v1','{{\"natural\":false}}');" + CLOCK + SETUP)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(f"http://127.0.0.1:{srv.server_port}/{SIM}/activity.html?play=1", wait_until="domcontentloaded", timeout=60000)
        ready = False
        for i in range(2400):
            ready = await js("()=>!!document.querySelector('.np')?.__np?.scene")
            if ready: break
            if i % 100 == 99: await js("()=>{if(!document.querySelector('.np'))document.querySelector('.np-launch')?.click()}")
            await asyncio.sleep(0.1); await frame()
        if not ready: raise SystemExit("game did not open")
        await js("()=>prep()"); await tick(1500)
        for _ in range(6):
            await js("()=>{shut();__np().scene.skipFly()}"); await tick(500)
        await js("()=>{const st=document.createElement('style');st.textContent='.np-toasts,.np-toast,.recfab,[class^=a11y],[id^=dl-a11y]{display:none!important}';document.head.append(st)}")
        # 1 look around the valley: low and close over the old forest, then pull out
        await cine(True, (8, 6), 15, -0.22)
        CAP[0] = True; mark("m1"); await cam(3000, 0.6, 1.0); await cam(2500, 0.3, 1.9); CAP[0] = False
        # 2 build a town: close on the village
        await cine(True, (17, 13), 13, 0.05)
        CAP[0] = True; mark("m2")
        for t in ["house", "farm", "house", "market", "farm", "sawmill", "house", "school"]:
            await js("(t)=>step(t)", t); await cam(650, 0.05, 0.97)
        CAP[0] = False
        # 3 restore the river
        await cine(True, (13, 12), 21, 0.34)
        CAP[0] = True; mark("m3")
        for _ in range(8):
            await js("()=>buffers(14)"); await cam(700, 0.08, 0.99)
        CAP[0] = False
        await cine(False)
        # 4 field work
        await js("()=>{for(let k=0;k<4;k++){step()}shut()}"); await tick(1000)
        await js(r"""()=>{[...document.querySelectorAll('.np button')].find(b=>/Field work|Trabajo de campo/.test(b.textContent))?.click()}"""); await tick(500)
        CAP[0] = True; mark("m4"); await tick(1200)
        await js("()=>{const m=[...document.querySelectorAll('.np-veil')].pop();[...m.querySelectorAll('button')].filter(b=>!b.classList.contains('np-x'))[0]?.click()}"); await tick(1800)
        for _ in range(3):
            await js("()=>{const m=[...document.querySelectorAll('.np-veil')].pop();const o=m&&(m.querySelector('.np-opt:not(:disabled)')||m.querySelector('.np-btn.go'));o&&o.click()}"); await tick(1100)
        CAP[0] = False
        await js("()=>{for(let n=0;n<5;n++){document.querySelector('.np-veil .np-x')?.click()}}"); await tick(500)
        for _ in range(12):
            await js("()=>{step()}"); await tick(100)
        await js("()=>{shut();document.querySelector('.np-top .np-iconbtn')?.click()}"); await tick(900)
        await js("()=>{if(document.querySelector('.np'))document.querySelector('.np button[aria-label]').click()}"); await tick(900)
        if True:
            await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>/(Check|Comprueba|Comprobaci)/.test(b.getAttribute('aria-label')||''));b&&b.click()}"); await tick(900)
        await js("()=>{const r=document.querySelector('input[type=radio]');r&&(r.closest('.card')||r.closest('fieldset')||r).scrollIntoView({block:'start'})}"); await tick(500)
        CAP[0] = True; mark("quiz")
        # adaptive quizzes serve one question at a time, so answer, press Next, repeat
        for _turn in range(14):
            names = await js("()=>[...new Set([...document.querySelectorAll('input[type=radio],input[type=checkbox]')].filter(e=>!e.disabled).map(e=>e.name))].filter(n=>![...document.querySelectorAll('input')].some(x=>x.name===n&&x.checked))")
            for name in names:
                q = next((q for q in sorted(bank, key=lambda q: -len(q["id"])) if q["id"] in name), None)
                if not q: continue
                for v in (q["answer"] if isinstance(q["answer"], list) else [q["answer"]]):
                    y = await js("([n,v])=>{const e=[...document.querySelectorAll('input')].find(x=>x.name===n&&x.value===v);if(!e)return null;window.__e=e;return (e.closest('label')||e).getBoundingClientRect().top-innerHeight*0.55}", [name, v])
                    if y is None: print("miss", name, flush=True); continue
                    for k in range(5): await js("(d)=>scrollBy(0,d)", y / 5); await frame()
                    await js("window.__e.click()"); await tick(200)
            if not await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/^(Next question|Siguiente pregunta)$/.test(b.textContent.trim()));b&&b.click();return !!b}"): break
            await tick(300)
        await click(L("Check my answers", "Comprobar"), 300); mark("check"); await tick(1500); CAP[0] = False
        await js("document.querySelectorAll('.dl-unlock').forEach(e=>e.remove())")
        if True:
            await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>/(Evidence|Evidencia)/.test(b.getAttribute('aria-label')||''));b&&b.click()}"); await tick(900)
        await js("document.getElementById('student-name').scrollIntoView({block:'center'})")
        await PG.fill("#student-name", "Alex Rivera"); await tick(300)
        got = []
        PG.on("download", lambda d: got.append(d))
        await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>/Generate Learning|Generar/i.test(b.textContent))||document.querySelector('#student-name').closest('.card').querySelector('.btn--signal');b.click()}")
        for _ in range(300):
            if got: break
            await frame()
        if not got: raise SystemExit("no PDF downloaded")
        await got[0].save_as(os.path.join(OUT, "evidence.pdf"))
        mark("pdf"); marks.append(("end", round(N[0] / FPS + 3, 3)))
        CAP[0] = True; await tick(2500)
        open(os.path.join(OUT, "marks.txt"), "w").write("\n".join(f"{n} {t}" for n, t in marks))
        await b.close()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", os.path.join(FR, "%06d.jpg"), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", os.path.join(OUT, "raw.mp4")], check=True)
    print("frames", N[0], flush=True)
    os._exit(0)

asyncio.run(main())
