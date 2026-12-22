// Optional, dependency-free teaching models. All values are illustrative except unit conversions.
// Change one variable at a time. These equations do not predict survival or real dive limits.
function quantity(v,positive=false){
  if(!Number.isFinite(v)||v<0||(positive&&v===0)) throw new RangeError('Check the value and units')
  return v
}
export function echoDelayMs(rangeM,soundSpeedMps=1500){
  return 2000*quantity(rangeM)/quantity(soundSpeedMps,true)
}
export function rangeMetres(roundTripMs,soundSpeedMps=1500){
  return quantity(roundTripMs)*quantity(soundSpeedMps,true)/2000
}
// Use one elapsed clock for both targets. The GIFs launch at 180 ms on the playback clock.
export function pingState(rangeM,elapsedPlaybackMs,slowdown=72,soundSpeedMps=1500){
  const elapsed=quantity(elapsedPlaybackMs)/quantity(slowdown,true)
  const delay=echoDelayMs(quantity(rangeM,true),soundSpeedMps)
  const f=2*Math.min(1,elapsed/delay)
  return {phase:f<1?'outbound':f<2?'returning':'received',metresFromDolphin:rangeM*(1-Math.abs(1-f)),delayMs:delay}
}
// Ratios must use the same units for quantity and reference.
export function relativeDrag(speed,referenceSpeed=1){
  return (quantity(speed)/quantity(referenceSpeed,true))**2
}
// Single flat layer, steady conduction, fixed area and conductivity, colder water.
export function relativeHeatFlow(thicknessRatio,temperatureDifferenceRatio=1){
  return quantity(temperatureDifferenceRatio)/quantity(thicknessRatio,true)
}
// One relative reserve with a fixed cost per time step. No biological units.
export function oxygenRemaining(startUnits,steps,costPerStep){
  return Math.max(0,quantity(startUnits)-quantity(steps)*quantity(costPerStep))
}

