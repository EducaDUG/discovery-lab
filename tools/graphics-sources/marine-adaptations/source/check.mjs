// Run with node source/check.mjs from any working directory.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {echoDelayMs,rangeMetres,pingState,relativeDrag,relativeHeatFlow,oxygenRemaining} from '../models.mjs'
const base=new URL('../',import.meta.url)
const read=f=>JSON.parse(fs.readFileSync(new URL(f,base),'utf8'))
const m=read('manifest.json'),q=read(m.practice).questions,refs=read(m.bibliography)
const file=f=>assert(fs.statSync(new URL(f,base)).size>0,f)
for(let a of [...m.subjects,...m.layers,...m.habitats]){file(a.file);if(a.svg)file(a.svg)}
for(let s of m.scenes){
  file(s.animation.file);file(s.still.file)
  assert(m.subjects.some(a=>a.id===s.subject))
  assert(m.habitats.some(a=>a.id===s.habitat))
  if(s.pair)assert(m.scenes.some(a=>a.id===s.pair))
  for(let k of s.layers)assert(m.layers.some(a=>a.id===k))
  for(let k of s.sources)assert(refs[k]?.url.startsWith('https://'))
  for(let id of s.questions)assert(q.some(v=>v.id===id&&v.scene===s.id))
  if(s.echoModel){
    let a=s.echoModel
    assert.equal(echoDelayMs(a.rangeM),a.delayMs)
    assert.equal(rangeMetres(a.delayMs),a.rangeM)
    assert.equal((a.returnFrame-a.clickFrame)*s.animation.frameDelayMs,a.delayMs*a.timeScale)
    assert.equal(pingState(a.rangeM,(a.reflectionFrame-a.clickFrame)*60).metresFromDolphin,a.rangeM)
    assert.equal(pingState(a.rangeM,(a.returnFrame-a.clickFrame)*60).phase,'received')
  }
}
assert.equal(q.length,new Set(q.map(a=>a.id)).size)
for(let v of q){assert(v.choices[v.correctIndex]);assert(m.scenes.find(s=>s.id===v.scene)?.questions.includes(v.id))}
assert.equal(relativeDrag(2),4)
assert.equal(relativeHeatFlow(2),.5)
assert.equal(oxygenRemaining(100,7,6),58)
assert.equal(oxygenRemaining(10,7,6),0)
assert.throws(()=>relativeHeatFlow(0),RangeError)
console.log('File links, scene mappings, practice keys and model checks passed.')

