"""Real evidence PDF for the trailer (normal clock). usage: python pdf-lantern-street.py <workdir> <en|es>"""
import sys, asyncio
from playwright.async_api import async_playwright
URL = "http://localhost:8099/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-3-moving-substances/sim-diffusion-in-action/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');")
        pg = await ctx.new_page(); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(URL, wait_until="load", timeout=90000); await pg.wait_for_timeout(3000)
        await pg.evaluate("""()=>{[...document.querySelectorAll('button')].find(b=>/Check$|Comprobaci[oó]n$/.test(b.innerText.trim()))?.click()}""")
        await pg.wait_for_timeout(800)
        await pg.evaluate("""()=>{document.querySelectorAll('.q').forEach((q,i)=>{const r=q.querySelectorAll('input[type=radio],input[type=checkbox]');if(r.length)r[i%r.length].click();q.querySelectorAll('select').forEach(s=>{s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}))})});
          [...document.querySelectorAll('button')].find(b=>/check my|check answers|comprobar/i.test(b.innerText)&&b.offsetParent)?.click()}""")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("""()=>{[...document.querySelectorAll('button')].find(b=>/Evidence$|Evidencia$/.test(b.innerText.trim()))?.click()}""")
        await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{const n=document.getElementById('student-name');n.value='Alex Rivera';n.dispatchEvent(new Event('input'))}")
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("()=>[...document.querySelectorAll('button.btn--lg')].find(b=>/evidenc/i.test(b.innerText)).click()")
        await (await dl.value).save_as(OUT + "/evidence.pdf")
        await b.close()
asyncio.run(main())
