/* Discovery Lab game kit - motor.js
   A small vehicle motor synth (Web Audio, no files): engine note that rises with speed and "changes gear",
   road rumble, rev, brake and tyre noises, horn. Obeys the one kit mute switch (audio.js).
   const m = createMotor(); m.update(speed_m_s, wantedChange) every tick; m.rev(); m.brake(); m.tyre(v); m.horn(); m.stop(); */
import { sfx } from "./audio.js?v=29";

export function createMotor() {
  let ctx = null, out, lp, o1, o2, lfo, lfoGain, road, roadGain, engGain, noiseBuf, revUntil = 0, dead = false;
  const AC = window.AudioContext || window.webkitAudioContext;
  function build() {
    if (ctx || !AC || dead) return;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = sfx.isOn() ? .7 : 0; out.connect(ctx.destination);
    engGain = ctx.createGain(); engGain.gain.value = 0;
    lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500; lp.Q.value = 2;
    o1 = ctx.createOscillator(); o1.type = "sawtooth"; o2 = ctx.createOscillator(); o2.type = "square";
    const g2 = ctx.createGain(); g2.gain.value = .5;
    o1.connect(lp); o2.connect(g2); g2.connect(lp);
    const chug = ctx.createGain(); chug.gain.value = 1;          // uneven firing: the "putt-putt"
    lfo = ctx.createOscillator(); lfoGain = ctx.createGain(); lfoGain.gain.value = .35;
    lfo.connect(lfoGain); lfoGain.connect(chug.gain);
    lp.connect(chug); chug.connect(engGain); engGain.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    road = ctx.createBufferSource(); road.buffer = noiseBuf; road.loop = true;
    const rf = ctx.createBiquadFilter(); rf.type = "lowpass"; rf.frequency.value = 700;
    roadGain = ctx.createGain(); roadGain.gain.value = 0; road.connect(rf); rf.connect(roadGain); roadGain.connect(out);
    o1.start(); o2.start(); lfo.start(); road.start();
  }
  const wake = () => { build(); if (ctx && ctx.state === "suspended" && !document.hidden) ctx.resume(); };
  ["pointerdown", "keydown"].forEach((e) => window.addEventListener(e, wake, { passive: true, capture: true }));
  const off = sfx.onChange((on) => { if (ctx) out.gain.setTargetAtTime(on ? .7 : 0, ctx.currentTime, .02); });
  const hidden = () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); };
  document.addEventListener("visibilitychange", hidden);
  const ok = () => ctx && ctx.state === "running" && sfx.isOn();
  const to = (param, v, t = .08) => param.setTargetAtTime(v, ctx.currentTime, t);

  function burst(type, from, f2, dur, vol) {
    if (!ok()) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = 6; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + .05);
  }
  return {
    update(speed, change = 0) {
      if (!ok()) return;
      const rolling = speed > .1;
      const gear = speed < 5 ? speed / 5 : speed < 10 ? .35 + (speed - 5) / 8 : .5 + (speed - 10) / 10;   // drops, then climbs again
      const rev = ctx.currentTime < revUntil ? .7 : 0;
      const f = 42 + (Math.max(gear, rev)) * 75 + Math.max(0, change) * 1.5;
      to(o1.frequency, f); to(o2.frequency, f / 2); to(lfo.frequency, f / 4);
      to(lp.frequency, 260 + f * 5 + (change > .2 ? 500 : 0));
      to(engGain.gain, rolling || rev ? .11 + Math.min(.07, speed / 200) + (change > .2 ? .05 : 0) : .045, .12);
      to(roadGain.gain, Math.min(.09, speed / 160), .2);
    },
    rev() { wake(); if (ctx) revUntil = ctx.currentTime + .45; },
    brake() { burst("bandpass", 2600, 1500, .45, .07); },
    tyre(speed) { if (speed > 4) burst("bandpass", 1100, 700, .9, Math.min(.12, speed / 110)); },
    horn() {
      wake(); if (!ok()) return;
      [0, .24].forEach((d) => [392, 494].forEach((f) => {
        const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .02); g.gain.setValueAtTime(.09, t + .14); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + .25);
      }));
    },
    stop() { dead = true; off(); document.removeEventListener("visibilitychange", hidden); if (ctx) ctx.close(); ctx = null; },
  };
}
