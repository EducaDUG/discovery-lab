"""Real evidence PDF for the trailer (normal clock). usage: python pdf-flowering.py <workdir> <en|es>"""
import sys, asyncio
from playwright.async_api import async_playwright
URL = "http://localhost:8099/secondary/a-level-pathway/pre-ig/science/pre-ig-stage-1/biology/module-4-reproduction/sim-flowering-plants-lab/activity.html"
OUT, LANG = sys.argv[1], sys.argv[2]
PLAY = r"""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const {PHOTOS}=await import('./flower-data.js?v=1');
const IX={'Orient': 0, 'Observation': 1, 'Question': 2, 'Hypothesis': 3, 'Experiment': 4, 'Record': 5, 'Explain': 6, 'Apply': 7, 'Check': 8, 'Evidence': 9};const go=n=>document.querySelectorAll('nav button[type=button]')[IX[n]].click();
go('Experiment');await sleep(600);
for(let i=0;i<8;i++){document.querySelectorAll('.sc-box .sc-pill')[i].click();await sleep(250);document.querySelectorAll('.sc-hot').forEach(h=>!h.hidden&&h.click());await sleep(150)}
document.querySelectorAll('.sc-tab')[1].click();await sleep(400);
for(let r=0;r<8;r++){document.querySelectorAll('.sc-opt')[r%4].click();await sleep(200);document.querySelector('.sc-feed .sc-btn')?.click();await sleep(300)}
document.querySelectorAll('.sc-tab')[2].click();await sleep(400);
for(let pi=0;pi<PHOTOS.length;pi++){document.querySelectorAll('.sc-pills--photo .sc-pill')[pi].click();await sleep(300);
 for(let k=0;k<PHOTOS[pi].prompts.length;k++){const img=document.querySelector('.sc-pbody img');const r=img.getBoundingClientRect();const t=PHOTOS[pi].prompts[k].t[0];img.parentElement.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+t[0]*r.width,clientY:r.top+t[1]*r.height}));await sleep(1200)}}
document.querySelectorAll('.sc-tab')[3].click();await sleep(400);
for(let k=0;k<30;k++){const c=[...document.querySelectorAll('.sc-jobs .sc-cc, .sc-jobs .sc-feat:not(:disabled)')];if(!c.length)break;for(const x of c){if(!x.isConnected)break;x.click();await sleep(60)}await sleep(120)}
document.querySelectorAll('.sc-tab')[4].click();await sleep(500);
const set=[10,20,30];
for(let i=0;i<3;i++){document.querySelectorAll('.sc-pills--lab .sc-pill')[i].click();await sleep(300);
 const rs=document.querySelector('#sc-v');for(const v of [rs.max,set[i]]){rs.value=v;rs.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#sc-run').click();await sleep(3000)}}
for(const st of ['Question','Hypothesis','Explain','Apply']){go(st);await sleep(400);
 document.querySelectorAll('.q').forEach(q=>{if(!q.offsetParent)return;const ta=q.querySelector('textarea');if(ta){ta.value='A bee carried pollen from the anther to the stigma, which is pollination. A pollen tube grew down the style to an ovule (90 um or more at 10 percent sugar), and the male gamete fused with the egg cell. Without bees there is no pollination, so no fertilisation or fruit; the farmer could hand pollinate with a brush.';ta.dispatchEvent(new Event('input',{bubbles:true}))}else{const l=q.querySelector('label.option');l&&l.click()}})}
go('Check');await sleep(500);
for(let i=0;i<12;i++){const l=[...document.querySelectorAll('.q label.option')].find(l=>l.offsetParent&&!l.querySelector('input').disabled&&l.querySelector('input').value==='a');if(l){l.click();await sleep(250)}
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
