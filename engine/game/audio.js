/* Discovery Lab game kit - audio.js
   Synthesised sound (Web Audio, no files, no network) with ONE master switch.
   - Silent until the student's first tap/key (browser autoplay rules).
   - Choice remembered per device (localStorage "dl-sfx").
   - Muting also silences read-aloud (setTTS) so one button = no sound at all.
   - Every game that uses this MUST show muteButton() inside its own UI (CLAUDE.md 6 + 23).
   API: sfx.play(name, opts), sfx.streak(n), sfx.hum(on), sfx.music(on),
        sfx.isOn(), sfx.setOn(bool), muteButton(). */
// Optional: inside Discovery Lab the mute button also silences read-aloud. Standalone projects simply have no accessibility.js.
let setTTS = () => {};
import("../accessibility.js?v=91").then((m) => { if (m && m.setTTS) setTTS = m.setTTS; }).catch(() => {});

const KEY = "dl-sfx";
let on = (() => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } })();
let ctx = null, master = null, humNode = null, musicTimer = null, unlocked = false;
const listeners = new Set();

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = on ? 0.5 : 0;
  const comp = ctx.createDynamicsCompressor(); // keeps everything gentle, never sudden-loud
  master.connect(comp); comp.connect(ctx.destination);
  return ctx;
}
function unlock() {
  if (unlocked) return;
  unlocked = true;
  const c = ensure();
  if (c && c.state === "suspended") c.resume();
}
["pointerdown", "keydown", "touchstart"].forEach((e) =>
  window.addEventListener(e, unlock, { once: true, passive: true, capture: true }));

function tone({ f = 440, f2 = null, dur = 0.15, type = "sine", vol = 0.25, delay = 0, attack = 0.005 }) {
  if (!on || !ctx || ctx.state !== "running") return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise({ dur = 0.2, vol = 0.15, from = 2000, to = 300, delay = 0 }) {
  if (!on || !ctx || ctx.state !== "running") return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(from, t0); bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t0);
}

// Pentatonic ladder: every consecutive right answer is a higher, always-pleasant note.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

const SOUNDS = {
  click: () => tone({ f: 660, f2: 880, dur: 0.07, type: "triangle", vol: 0.15 }),
  pickup: () => { tone({ f: 784, dur: 0.09, type: "triangle", vol: 0.2 }); tone({ f: 1175, dur: 0.14, type: "triangle", vol: 0.2, delay: 0.07 }); },
  correct: (o = {}) => {
    const n = Math.min(LADDER.length - 1, o.streak || 0);
    tone({ f: LADDER[n], dur: 0.18, type: "triangle", vol: 0.25 });
    tone({ f: LADDER[n] * 1.5, dur: 0.22, type: "sine", vol: 0.12, delay: 0.06 });
  },
  // Wrong = a soft low "bonk", never a harsh buzzer (no fail state, no shaming).
  wrong: () => { tone({ f: 190, f2: 120, dur: 0.22, type: "sine", vol: 0.28 }); },
  thud: () => { tone({ f: 120, f2: 55, dur: 0.18, type: "sine", vol: 0.35 }); noise({ dur: 0.08, vol: 0.08, from: 600, to: 200 }); },
  whoosh: () => noise({ dur: 0.35, vol: 0.12, from: 400, to: 3200 }),
  splash: () => { noise({ dur: 0.45, vol: 0.18, from: 3500, to: 500 }); tone({ f: 300, f2: 90, dur: 0.3, vol: 0.12 }); },
  levelup: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ f, dur: 0.2, type: "triangle", vol: 0.22, delay: i * 0.09 })),
  win: () => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone({ f, dur: 0.32, type: "triangle", vol: 0.22, delay: i * 0.12 })),
  tick: () => tone({ f: 1000, dur: 0.03, type: "square", vol: 0.05 }),
};

export const sfx = {
  isOn: () => on,
  setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
    if (master) master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.02);
    if (!on) { sfx.hum(false); sfx.music(false); setTTS(false); } // one switch silences everything
    listeners.forEach((fn) => fn(on));
  },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  play(name, opts) { ensure(); const fn = SOUNDS[name]; if (fn) fn(opts); },
  /** Rising-pitch chime for a consecutive-correct streak (0 = first). */
  streak(n) { ensure(); SOUNDS.correct({ streak: n }); },
  /** Soft engine/thruster hum for vehicles. Call hum(true, 0..1 speed) each frame is fine. */
  hum(state, speed = 0.3) {
    if (!ctx || !on) { if (humNode) { try { humNode.o.stop(); } catch {} humNode = null; } return; }
    if (state && !humNode && ctx.state === "running") {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = 70; g.gain.value = 0.0001;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 400;
      o.connect(lp); lp.connect(g); g.connect(master); o.start();
      humNode = { o, g };
    }
    if (humNode) {
      if (!state) { humNode.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1); const n = humNode; humNode = null; setTimeout(() => { try { n.o.stop(); } catch {} }, 400); return; }
      humNode.o.frequency.setTargetAtTime(60 + speed * 90, ctx.currentTime, 0.1);
      humNode.g.gain.setTargetAtTime(0.03 + speed * 0.05, ctx.currentTime, 0.1);
    }
  },
  /** Very light ambient pad. Optional; off by default; stops when muted. */
  music(state) {
    if (!state) { clearInterval(musicTimer); musicTimer = null; return; }
    if (musicTimer || !ctx) return;
    const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    let i = 0;
    const play = () => { chords[i++ % chords.length].forEach((f) => tone({ f, dur: 3.6, type: "sine", vol: 0.04, attack: 0.8 })); };
    play(); musicTimer = setInterval(play, 3800);
  },
};

/** Always-visible mute toggle. Put the returned element in the game's own UI. */
export function muteButton(lang = document.documentElement.lang || "en") {
  const es = String(lang).startsWith("es");
  const b = document.createElement("button");
  b.type = "button"; b.className = "gk-mute";
  const paint = () => {
    b.setAttribute("aria-pressed", String(!on));
    b.setAttribute("aria-label", on ? (es ? "Silenciar sonido" : "Mute sound") : (es ? "Activar sonido" : "Unmute sound"));
    b.innerHTML = on
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
    b.title = b.getAttribute("aria-label");
  };
  b.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border-radius:999px;border:2px solid currentColor;background:rgba(0,0,0,.35);color:#fff;cursor:pointer;";
  b.addEventListener("click", () => { unlock(); sfx.setOn(!on); if (on) sfx.play("click"); });
  sfx.onChange(paint); paint();
  return b;
}

export default sfx;
