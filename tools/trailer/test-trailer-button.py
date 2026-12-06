import asyncio, os, mimetypes, sys
from playwright.async_api import async_playwright
ROOT="C:/Users/dugue/Documents/Claude/discovery-lab"
BASE="https://morehumaned.com/discovery-lab/"
URL=BASE+"secondary/a-level-pathway/lower-secondary/science/lower-secondary-stage-2/physics/electricity-and-circuits/sim-circuit-symbols-old-house-parallel/activity.html"
async def handle(route):
    path=route.request.url.split("?")[0][len(BASE):]
    f=os.path.join(ROOT,path)
    if os.path.isfile(f):
        await route.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or "application/octet-stream")
    else: await route.continue_()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel="msedge")
        for lang in ["en","es"]:
            ctx=await b.new_context(viewport={"width":1280,"height":720})
            await ctx.add_init_script(f"localStorage.setItem('dl-lang','{lang}')")
            pg=await ctx.new_page(); errs=[]
            pg.on("pageerror",lambda e: errs.append(str(e)))
            await ctx.route(BASE+"**",handle)
            await pg.goto(URL); await pg.wait_for_timeout(3000)
            btn=pg.locator(".dl-trailer-btn")
            print(lang,"button:",await btn.count(), await btn.inner_text())
            await btn.click(); await pg.wait_for_timeout(2500)
            st=await pg.evaluate("(()=>{const v=document.querySelector('.dl-trailer video');return v&&[v.currentSrc.split('/').pop(),v.readyState,v.currentTime>0,v.duration]})()")
            print(lang,"video:",st,"errors:",errs)
            await pg.screenshot(path=f"{sys.argv[1]}/t_{lang}.png")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            print(lang,"closed:",await pg.locator(".dl-trailer").count()==0)
            await ctx.close()
        await b.close()
asyncio.run(main())
