"""Real evidence PDF for the trailer (normal clock). usage: python pdf-lantern-street.py <workdir> <en|es>"""
import sys, asyncio
from playwright.async_api import async_playwright
URL = "http://localhost:8531/primary/science/primary-2-science/term-1/motion-speed-and-velocity/sim-lantern-street-run/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(accept_downloads=True)
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');")
        pg = await ctx.new_page()
        await pg.goto(URL, wait_until="load", timeout=90000); await pg.wait_for_timeout(3000)
        answers = {"q1": "b", "q2": "c", "q3": "a", "q4": "d", "q5": "b", "q6": "c", "q7": "a", "q8": "d", "q9": "b", "q10": "c"}
        await pg.evaluate("""(a)=>{const q=[...document.querySelectorAll('.q')];Object.values(a).forEach((v,i)=>q[i]?.querySelector(`input[value="${v}"]`)?.click());
          [...document.querySelectorAll('button')].find(b=>/check|comprobar/i.test(b.innerText))?.click()}""", answers)
        await pg.evaluate("()=>{const n=document.getElementById('student-name');n.value='Alex Rivera';n.dispatchEvent(new Event('input'))}")
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("()=>[...document.querySelectorAll('button.btn--lg')].find(b=>/evidenc/i.test(b.innerText)).click()")
        await (await dl.value).save_as(OUT + "/evidence.pdf")
        await b.close()
asyncio.run(main())
