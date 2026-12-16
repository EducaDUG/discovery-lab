"""Real evidence PDF for the Zoom Chain trailer (normal clock). usage: python pdf-levels.py <workdir> <en|es>"""
import sys, os, asyncio
from playwright.async_api import async_playwright
PORT = os.environ.get("TRPORT", "8606")
URL = f"http://localhost:{PORT}/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-2-cells-and-microscopy/sim-levels-of-organisation-lab/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
PLAY = r"""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const {PHOTOS,ITEMS}=await import('./levels-data.js?v=1');
const IX={'Orient':0,'Observation':1,'Question':2,'Hypothesis':3,'Experiment':4,'Record':5,'Explain':6,'Apply':7,'Check':8,'Evidence':9};const go=n=>document.querySelectorAll('nav button[type=button]')[IX[n]].click();
go('Experiment');await sleep(600);const tabs=()=>document.querySelectorAll('.lv-tab');
// station 1: tap hotspots across scenes
for(const s of [0,1]){document.querySelectorAll('.lv-sides .lv-pill')[s]?.click();await sleep(300);
 for(let l=0;l<6;l++){document.querySelectorAll('.lv-chain .lv-step')[l]?.click();await sleep(300);document.querySelectorAll('.lv-hot').forEach(h=>h.click());await sleep(150)}}
// station 2
tabs()[1].click();await sleep(400);
for(const s of [0,1]){document.querySelectorAll('.lv-sides2 .lv-pill')[s].click();await sleep(300);for(let l=0;l<6;l++){document.querySelector(`.lv-cardpic[data-l='${l}']`)?.click();await sleep(200);document.querySelector(`.lv-rung:not(.filled)[data-l='${l}']`)?.click();await sleep(300)}}
// station 3
tabs()[2].click();await sleep(400);
for(let g=0;g<80&&!document.querySelector('.lv-finish2');g++){const nm=document.querySelector('.lv-bigcard b')?.innerText;const it=ITEMS.find(x=>x.n[0]===nm||x.n[1]===nm);const bins=document.querySelectorAll('.lv-bin');if(it&&bins.length)bins[it.lvl].click();await sleep(1500)}
// station 4
tabs()[3].click();await sleep(400);
for(let pi=0;pi<PHOTOS.length;pi++){document.querySelectorAll('.lv-pills--photo .lv-pill')[pi].click();await sleep(300);
 for(let k=0;k<PHOTOS[pi].prompts.length;k++){const ph=document.querySelector('.lv-pbody .lv-photo');const r=ph.getBoundingClientRect();const t=PHOTOS[pi].prompts[k].t[0];ph.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+t[0]*r.width,clientY:r.top+t[1]*r.height}));await sleep(1100)}
 document.querySelectorAll('.lv-verdict .lv-bin')[PHOTOS[pi].verdict[1]]?.click();await sleep(1200)}
// station 5
tabs()[4].click();await sleep(500);
const run=async()=>{document.querySelector('#lv-run').click();await sleep(3300)};const tog=async k=>{document.querySelector(`.lv-tog[data-k='${k}']`)?.click();await sleep(300)};
await run();for(const k of ['pal','xyl','phl','epi']){await tog(k);await run();await tog(k)}
document.querySelectorAll('.lv-pills--lab .lv-pill')[1].click();await sleep(400);await run();await tog('valve');await run();await tog('valve');await tog('nerve');await run();await tog('nerve');
const mus=document.querySelector('#lv-mus');if(mus){mus.value=40;mus.dispatchEvent(new Event('input',{bubbles:true}));await run()}
document.querySelectorAll('.lv-pills--lab .lv-pill')[2].click();await sleep(400);
for(const a of ['rest','jog','sprint']){document.querySelector(`.lv-act[data-a='${a}']`)?.click();await sleep(300);await run()}
for(const st of ['Question','Hypothesis','Explain','Apply']){go(st);await sleep(400);
 document.querySelectorAll('.q').forEach(q=>{if(!q.offsetParent)return;const ta=q.querySelector('textarea');if(ta){ta.value='In my Leaf Builder trials the whole leaf delivered 60 units of sugar but with xylem off it delivered 12, so the palisade tissue could not make sugar without water. In the Heart Team trial with valves off the heart pumped about 2.5 litres a minute instead of 4.9, because blood leaked backwards. Each tissue has its own job, so an organ fails when one tissue is missing.';ta.dispatchEvent(new Event('input',{bubbles:true}))}else{const l=q.querySelector('label.option');l&&l.click()}})}
go('Check');await sleep(500);
for(let i=0;i<12;i++){const l=[...document.querySelectorAll('.q label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled);if(l){l.click();await sleep(250)}
 const nq=[...document.querySelectorAll('main button')].find(b=>b.offsetParent&&/next question|siguiente|check my answers|comprobar/i.test(b.innerText)&&!b.disabled);if(!nq)break;nq.click();await sleep(450)}
go('Evidence');await sleep(600);const n=document.getElementById('student-name');n.value='Alex Rivera';n.dispatchEvent(new Event('input',{bubbles:true}))}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="msedge")
        ctx = await b.new_context(accept_downloads=True, viewport={"width": 1280, "height": 900})
        await ctx.add_init_script(f"localStorage.setItem('dl-lang','{LANG}');localStorage.setItem('dl-gk-seen','1');")
        pg = await ctx.new_page(); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        pg.on('console', lambda m: print('console', m.text, flush=True) if m.type == 'error' else None)
        await pg.goto(URL, wait_until="load", timeout=90000); await pg.wait_for_timeout(3000)
        await pg.evaluate(PLAY)
        async with pg.expect_download(timeout=90000) as dl:
            await pg.evaluate("()=>[...document.querySelectorAll('button.btn--lg')].find(b=>/evidenc/i.test(b.innerText)).click()")
        await (await dl.value).save_as(OUT + "/evidence.pdf")
        await b.close()
asyncio.run(main())
