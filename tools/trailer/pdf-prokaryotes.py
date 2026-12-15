"""Real evidence PDF for the trailer (normal clock). usage: python pdf-prokaryotes.py <workdir> <en|es>"""
import sys, asyncio
from playwright.async_api import async_playwright
URL = "http://localhost:8099/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-prokaryotes-eukaryotes-lab/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
PLAY = r"""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const IX={'Orient':0,'Observation':1,'Question':2,'Hypothesis':3,'Experiment':4,'Record':5,'Explain':6,'Apply':7,'Check':8,'Evidence':9};const go=n=>document.querySelectorAll('nav button[type=button]')[IX[n]].click();
const st=i=>[...document.querySelectorAll('button')].filter(b=>/^(station|estaci)/i.test(b.innerText.trim()))[i].click();
const pill=t=>{const b=[...document.querySelectorAll('.sc-pill')].find(b=>b.offsetParent&&b.innerText.toLowerCase().includes(t.toLowerCase()));b&&b.click()};
for(const x of ['Question','Hypothesis']){go(x);await sleep(400);document.querySelectorAll('.q').forEach(q=>{if(q.offsetParent){const l=q.querySelector('label.option');l&&l.click()}})}
go('Experiment');await sleep(600);
for(let i=0;i<6;i++){document.querySelectorAll('.sc-pill')[i].click();await sleep(250);document.querySelectorAll('.sc-hot').forEach(h=>h.click());await sleep(150)}
st(2);await sleep(500);
for(const [p,k,v] of [['E. coli','pro','pro'],['cheek','dna','euk'],['Onion','dna','euk'],['Anabaena','dna','pro']]){pill(p);await sleep(300);
 for(const s of ['dna','size','wall']){document.querySelector(`.sc-scan[data-k=${s}]`)?.click();await sleep(200)}
 document.querySelector(`.sc-verdict .sc-opt[data-v=${v}]`)?.click();await sleep(700)}
st(3);await sleep(500);
for(const t of ['Animal','Euglena','Plant']){pill(t);await sleep(300);[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/release|suelta/i.test(b.innerText))?.click();await sleep(3000)}
for(const x of ['Explain','Apply']){go(x);await sleep(400);
 document.querySelectorAll('.q').forEach(q=>{if(!q.offsetParent)return;const ta=q.querySelector('textarea');if(ta){ta.value='A bacterium is a prokaryote: its DNA floats loose in the cytoplasm, so it has no nucleus. In my Specimen Lab, the DNA stain on the cheek cell showed a nucleus, so it is a eukaryote. In the Scale Lab 15 bacteria fitted across a 30 um animal cell, so eukaryotic cells are much larger because they hold membrane-bound organelles.';ta.dispatchEvent(new Event('input',{bubbles:true}))}})}
go('Check');await sleep(500);
for(let i=0;i<12;i++){const l=[...document.querySelectorAll('label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled);if(l){l.click();await sleep(250)}
 const nq=[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/next question|siguiente|check my answers|comprobar/i.test(b.innerText)&&!b.disabled);if(!nq)break;nq.click();await sleep(450)}
go('Evidence');await sleep(600);const n=document.getElementById('student-name');n.value='Alex Rivera';n.dispatchEvent(new Event('input',{bubbles:true}))}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(accept_downloads=True, viewport={"width": 1280, "height": 900})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');")
        pg = await ctx.new_page(); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(URL, wait_until="load", timeout=90000); await pg.wait_for_timeout(3000)
        await pg.evaluate(PLAY)
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("()=>[...document.querySelectorAll('button.btn--lg')].find(b=>/evidenc/i.test(b.innerText)).click()")
        await (await dl.value).save_as(OUT + "/evidence.pdf")
        await b.close()
asyncio.run(main())
