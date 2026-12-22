// Synthetic classroom models. No external libraries.
const check=(v,strict=false)=>{
 if(!Number.isFinite(v)||v<0||(strict&&v===0))throw new RangeError("Check the value and units")
 return v
}
export const echoDelayMs=(rangeM,soundSpeedMps=1500)=>2000*check(rangeM)/check(soundSpeedMps,true)
export const echoRangeM=(delayMs,soundSpeedMps=1500)=>check(delayMs)*check(soundSpeedMps,true)/2000
export function clickPosition(rangeM,playbackMs,slowdown=96,speed=1500){
 const delay=echoDelayMs(check(rangeM,true),speed)
 const fraction=Math.min(1,check(playbackMs)/check(slowdown,true)/delay)
 return {phase:fraction<.5?'outbound':fraction<1?'returning':'received',metresFromWhale:rangeM*(1-Math.abs(1-2*fraction)),delayMs:delay}
}
export function expectedPrey(count,schoolArea,mouthArea){
 // Uniform prey density with the mouth entirely inside the patch when smaller.
 return check(count)*Math.min(1,check(mouthArea)/check(schoolArea,true))
}
export const rulerLengthM=x=>Math.min(25,Math.max(0,(check(x)-155)/26))
export const IDbyRow=['blue','sperm','humpback','orca']
export const exampleMetres={blue:24,sperm:16,humpback:15,orca:8}
export function depthM(fraction){
 // Input is progress from 0 to 1 along the fictional dive profile.
 const f=Math.min(check(fraction),1)
 const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
 return 600*ease((f-.08)/.32)*(1-ease((f-.58)/.32))
}
export const inThreatenedGroup=code=>['VU','EN','CR'].includes(code)
