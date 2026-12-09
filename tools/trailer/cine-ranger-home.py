"""Smooth cinematic 3D shots for the Ranger Home Rescue trailer.
Virtual clock: the page only advances when we step it, one 1/30 s frame per screenshot, so the
footage is perfectly smooth however slow the machine is. usage: python cine-ranger-home.py <workdir> <lang>"""
import sys, asyncio, subprocess, mimetypes, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path(r'C:/Users/dugue/Documents/Claude/discovery-lab')
URL = "https://morehumaned.com/discovery-lab/primary/leap-science/module-2-animal-needs/sim-ranger-home-rescue/activity.html"
OUT, LANG = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "en")
VCLOCK = r"""(()=>{let vt=1000,q=[];performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  window.__step=ms=>{vt+=ms;const a=q;q=[];a.forEach(f=>{try{f(vt)}catch(e){console.error(e)}})};})()"""
ROAD = "const rR=a=>66+Math.sin(a*3)*15, onRoad=a=>{const r=rR(a);return [Math.cos(a)*r,Math.sin(a)*r]};"
SHOTS = [
 # name, frames, setup js (once), per-frame js (f = frame index, n = frames)
 ("track", 165, "", ROAD + """const a=1.2+f*0.0042,[x,z]=onRoad(a),[x2,z2]=onRoad(a+.01),h=Math.atan2(x2-x,z2-z);S.x=x;S.z=z;S.heading=h;S.speed=14;
   sc.setCam((cam,st,cp)=>{const fx=Math.sin(h),fz=Math.cos(h),k=f/n;cam.position.set(cp.x+fz*9-fx*(4-8*k),cp.y+2.2,cp.z-fx*9-fz*(4-8*k));cam.lookAt(cp.x+fx*3,cp.y+1.4,cp.z+fz*3);});"""),
 ("drone", 180, "", ROAD + """const a=2.0+f*0.0042,[x,z]=onRoad(a),[x2,z2]=onRoad(a+.01),h=Math.atan2(x2-x,z2-z);S.x=x;S.z=z;S.heading=h;S.speed=14;
   sc.setCam((cam,st,cp)=>{const k=f/n,e=k*k*(3-2*k),d=10+44*e,y=4+34*e,o=h+Math.PI+1.4*e;cam.position.set(cp.x+Math.sin(o)*d,cp.y+y,cp.z+Math.cos(o)*d);cam.lookAt(cp.x,cp.y+1,cp.z);});"""),
 ("ring", 95, "S.x=0;S.z=46;S.heading=Math.PI;S.speed=16;S.boost=1.4;sc.setCam(null);", "S.boost=Math.max(S.boost,.5);"),
 ("water", 160, "", """const k=f/n,x=-90+66*k,z=57+3*Math.sin(k*3);S.x=x;S.z=z;S.heading=Math.PI/2;S.speed=10;
   sc.setCam((cam,st,cp)=>{cam.position.set(cp.x+8,-.1+1.3,cp.z+6-3*k);cam.lookAt(cp.x-1,cp.y+.8,cp.z);});"""),
 ("crash", 75, "sc.setCam(null);const O=sc.obstacles,t=O.filter(o=>o[3]=='tree'&&!O.some(p=>p!==o&&Math.abs(p[0]-o[0])<5&&p[1]<o[1]&&p[1]>o[1]-18))[0];S.x=t[0];S.z=t[1]-14;S.heading=0;S.speed=13;S.damage=35;", ""),
 ("garage", 135, "window.__rv.garage();", ""),
 ("deliver", 150, "sc.setCargo('🥕');", ROAD + """const a=4.1+f*0.0045,[x,z]=onRoad(a),[x2,z2]=onRoad(a+.01),h=Math.atan2(x2-x,z2-z),k=f/n;S.x=x;S.z=z;S.heading=h;S.speed=14;
   sc.setCam((cam,st,cp)=>{const o=h+Math.PI-.7+.4*k;cam.position.set(cp.x+Math.sin(o)*10,cp.y+3.2,cp.z+Math.cos(o)*10);cam.lookAt(cp.x,cp.y+1.3,cp.z);});"""),
 ("hero", 150, "sc.setCam(null);S.x=30;S.z=-60;S.heading=2.2;S.speed=0;", """sc.setCam((cam,st,cp)=>{const o=f/n*1.3+.4;cam.position.set(cp.x+Math.sin(o)*9,cp.y+2.4+f/n*1.5,cp.z+Math.cos(o)*9);cam.lookAt(cp.x,cp.y+1.2,cp.z);});"""),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 720})
        async def handle(route):
            pth = route.request.url.split("/discovery-lab/", 1)[1].split("?")[0].split("#")[0]
            f = ROOT / pth
            if f.is_dir(): f = f / "index.html"
            if not f.exists(): return await route.continue_()
            ct = "text/javascript" if f.suffix == ".js" else (mimetypes.guess_type(str(f))[0] or "application/octet-stream")
            await route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ct})
        await ctx.route("https://morehumaned.com/discovery-lab/**", handle)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');" + VCLOCK)
        pg = await ctx.new_page()
        await pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        for i in range(400):
            await pg.evaluate("__step(33.33)")
            if await pg.evaluate("!!(window.__rv&&window.__rv.scene)"): break
            await pg.wait_for_timeout(50)
        await pg.evaluate("""()=>{const st=document.createElement('style');st.textContent='.rv-view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important;border-radius:0!important}.rv-keys,.rv-pad,.rv-job,.rv-fin,.rv-fq,header,.site-head,.dl-a11y-btn,[class*=a11y]{display:none!important}';document.head.append(st)}""")
        for i in range(60): await pg.evaluate("__step(33.33)"); await pg.wait_for_timeout(30)   # let models load and settle
        await pg.wait_for_timeout(3000)
        for i in range(30): await pg.evaluate("__step(33.33)")
        ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else None
        for name, n, setup, per in SHOTS:
            if ONLY and name not in ONLY: continue
            await pg.evaluate("()=>{const sc=window.__rv.scene,S=sc.state;" + setup + "}")
            keys = {"ring": ["ArrowUp"], "crash": ["ArrowUp"]}.get(name, [])
            for k in keys: await pg.keyboard.down(k)
            for i in range(8): await pg.evaluate("([f,n])=>{const sc=window.__rv.scene,S=sc.state;" + per + "}", [0, n]); await pg.evaluate("__step(33.33)")
            proc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/cine_{name}.mp4"], stdin=subprocess.PIPE)
            for f in range(n):
                await pg.evaluate("([f,n])=>{const sc=window.__rv.scene,S=sc.state;" + per + "}", [f, n])
                await pg.evaluate("__step(33.33)")
                proc.stdin.write(await pg.screenshot(type="jpeg", quality=92))
            proc.stdin.close(); proc.wait()
            for k in keys: await pg.keyboard.up(k)
            print(name, "ok", flush=True)
        await b.close()
asyncio.run(main())
