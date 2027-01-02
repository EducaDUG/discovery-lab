"""Spanish-kit trailer recorder (usage: record-sp-lab.py <workdir> <en|es> <lab>), frame-exact (virtual clock, see record-food-tests.py).
Writes <workdir>/raw.mp4, marks.txt, evidence.pdf"""
import sys, asyncio, os, subprocess, base64, functools, threading, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sp_trailers import LABS
LAB = LABS[sys.argv[3]]
SIM = LAB["path"]
OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else "en"; ES = LANG == "es"
class Q(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json"}
    def log_message(self, *a): pass
    def do_GET(self):
        # filming only: expose the current question to the recorder and keep answers as tappable options
        if "/engine/spanish/kit.js" not in self.path: return super().do_GET()
        s = open(os.path.join(ROOT, "engine", "spanish", "kit.js"), encoding="utf-8").read()
        a = 'wrap.style.padding = "0";'; assert a in s
        s = s.replace(a, a + " window.__ans = item;", 1).replace("st.level < 5", "st.level < 2").replace("st.level = st.level || 3", "st.level = 2")
        b = s.encode("utf-8"); self.send_response(200); self.send_header("Content-Type", "text/javascript; charset=utf-8"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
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


def L(en, es): return es if ES else en


FILM = """.sk.tr-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important;border-radius:0!important;z-index:2147483000!important;display:grid!important;grid-template-columns:1fr 470px;grid-template-rows:auto auto 1fr}
.sk.tr-full .sk-hud,.sk.tr-full .sk-tabs{grid-column:1/-1}.sk.tr-full .sk-view{grid-column:1;grid-row:3;aspect-ratio:auto!important;height:auto;margin:.6rem}
.sk.tr-full>.sk-task{grid-column:2;grid-row:3;overflow:hidden;align-content:start;min-height:0}.sk.tr-full .sk-foot{display:none}
.tr-clear{transform:none!important;animation:none!important;contain:none!important;filter:none!important;overflow:visible!important}
.dl-unlock,.recfab,.dl-toast-host,[class^=a11y],[id^=a11y],[class^=dl-a11y],[id^=dl-a11y]{display:none!important}.site-head{visibility:hidden!important}"""

async def cinema(on):
    await js(r"""([on,css])=>{if(!document.getElementById('trc')){const st=document.createElement('style');st.id='trc';st.textContent=css;document.head.append(st);}
      const el=[...document.querySelectorAll('.sk')].find(e=>e.querySelector('.sk-view')); el.classList.toggle('tr-full',on); for(let p=el.parentElement;p;p=p.parentElement)p.classList.toggle('tr-clear',on); window.dispatchEvent(new Event('resize'));}""", [on, FILM])
    await tick(500)

HELP = r"""
window.tab=i=>{const b=document.querySelectorAll('.sk-tab')[i];b&&b.click()};
window.ans=()=>{const T=document.querySelector('.sk-task');if(!T)return 'no task';
 const vis=b=>b.offsetParent&&!b.disabled&&!b.closest('.sk-say');
 const q=s=>[...T.querySelectorAll(s)].filter(vis);
 const done=r=>{setTimeout(()=>{T.scrollTop=T.scrollHeight},60);return r};
 const cast=q('button').find(b=>/^(Cast off|¡Zarpar)/.test(b.textContent));
 if(cast){const line=[...T.querySelectorAll('span.sk-big')].map(x=>x.textContent).find(x=>/^Quiero /.test(x))||'';
  const N={un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};const parts=line.replace(/[.]$/,'').split(' ');const n=N[parts[1]];
  const kind=parts.slice(2).join(' ').replace('manzanas','manzana').replace(/(rojas)$/,'roja').replace(/verdes$/,'verde').replace(/^(mango|naranja|coco|piña)s$/,'$1');
  const have=+((/(?:On board|A bordo): (\d+)/.exec(T.textContent)||[])[1]||0);
  if(have<n){const b=q('button').find(x=>x.textContent===kind||x.textContent.startsWith(kind+' ('));b&&b.click();return done('load '+kind)}
  cast.click();return done('cast')}
 const plus=q('button[aria-label="One more"],button[aria-label="Uno más"]')[0];
 if(plus&&(window.__plus=(window.__plus||0)+1)<=4){plus.click();return done('plus')}
 const go=q('.sk-btn--go').find(b=>!/^(Check|Comprobar|Spell it|Deletr|Greet at|Saludar a|Say it|Decirlo|Soy yo|That's me)/.test(b.textContent.trim()));
 if(go){go.click();return done('go')}
 const walk=[...T.querySelectorAll('button')].filter(b=>vis(b)&&/^(Walk to|Ir a)/.test(b.textContent));
 if(walk.length&&!q('.sk-opt .sk-btn').length){walk[0].click();return done('walk')}
 const me=q('button').find(b=>/^Soy /.test(b.textContent)); if(me){me.click();return done('me')}
 const nm=q('input.sk-input').find(i=>i.maxLength===12||i.maxLength===14);
 if(nm){nm.value='Alex';const b=q('.sk-btn--go')[0];b&&b.click();return done('name')}
 const r=q('input[type=range]')[0];
 if(r){const t=T.textContent;r.value=/leaving|te vas/.test(t.split(/Set the time to: |Pon la hora: /).pop())?10:/: (night|por la noche)/.test(t)?21:/: (afternoon|por la tarde)/.test(t)?15:9;r.oninput();const b=q('.sk-btn--go')[0];b&&b.click();return done('range')}
 const who=q('button[data-who]');
 if(who.length){const t=[...T.querySelectorAll('p.sk-big')].pop().textContent;const k=/classmate|compañera/.test(t)?'lucia':/florist/.test(t)?'ruiz':/small boy|niño/.test(t)?'pablo':'vega';const b=who.find(x=>x.dataset.who===k);b&&b.click();return done('who')}
 const sel=q('select')[0]; if(sel){sel.selectedIndex=2;const b=q('.sk-btn--go')[0];b&&b.click();return done('sel')}
 const day=q('button[data-day="sábado"]')[0]; if(day){day.click();return done('plan')}
 const D=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
 const wk=[...T.querySelectorAll('button')].filter(b=>D.includes(b.firstChild&&b.firstChild.textContent));
 if(wk.length===7&&wk.some(b=>!b.disabled)){const n=wk.filter(b=>b.disabled).length;const b=wk.find(x=>x.firstChild.textContent===D[n]);b&&b.click();return done('week')}
 const dial=q('button').filter(b=>/^Dial \d/.test(b.textContent)); const open=q('.sk-opt .sk-btn');
 if(dial.length&&!open.length){dial[0].click();return done('dial')}
 const it=window.__ans;
 if(it&&open.length){const b=open.find(x=>x.firstChild.textContent===(it.showMeaning?it.en:it.es));if(b){b.click();return done('opt')}}
 const chk=q('.sk-btn--go').find(b=>/^(Check|Comprobar)/.test(b.textContent)); const inp=q('input.sk-input')[0];
 if(it&&chk&&inp){inp.value=it.es;chk.click();return done('type')}
 return 'idle'};
"""

async def act(a):
    if isinstance(a, (int, float)): await tick(a)
    elif isinstance(a, tuple) and a[0] == "orbit": await orbit(a[1], a[2], a[3])
    elif isinstance(a, tuple) and a[0] == "auto":
        for _ in range(a[1]):
            r = await js("()=>window.ans()"); print(" ", r, flush=True); await tick(a[2])
    else: await js("(s)=>{(0,eval)(s)}", a); await tick(400)

async def main():
    global PG, CDP
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    cfg = json.load(open(os.path.join(ROOT, SIM, "config.json"), encoding="utf-8"))
    bank = cfg.get("knowledgeCheckBank") or cfg["knowledgeCheck"]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        await ctx.add_init_script(f"window.__trailer=true;localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-a11y-v1','{{\"natural\":false}}');" + CLOCK + HELP)
        PG = await ctx.new_page(); CDP = await ctx.new_cdp_session(PG)
        await PG.goto(f"http://127.0.0.1:{srv.server_port}/{SIM}/activity.html", wait_until="domcontentloaded", timeout=60000)
        await tick(3000)
        if LAB["full"]:
            await js("()=>{const b=[...document.querySelectorAll('button')].find(b=>/Investigate|Investiga/.test(b.getAttribute('aria-label')||''));b&&b.click()}"); await tick(1500)
        for _ in range(600):
            if await js("()=>!!document.querySelector('.sk-view canvas')"): break
            await asyncio.sleep(0.1); await frame()
        await tick(1500)
        for i, (_, _, acts) in enumerate(LAB["seg"]):
            await cinema(True)
            await tick(600)
            CAP[0] = True; mark(f"m{i+1}")
            for a in acts: await act(a)
            await tick(600)
            CAP[0] = False
        await cinema(False)
        if LAB["full"]:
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
        if LAB["full"]:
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
