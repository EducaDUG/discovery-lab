/* Discovery Lab game kit - quality.js
   Low / Medium / High graphics tiers with automatic downgrade on slow devices.
   Student/teacher override: localStorage "dl-gfx" = auto | low | medium | high.
   Usage: const q = createQuality(); q.apply(renderer, {lights:[dirLight]});
          each frame: q.frame(dtMs)  -> may change tier; q.onChange(fn) to react.
   Games read q.tier / q.settings (particles multiplier, bloom allowed, shadows...). */

const TIERS = {
  low:    { pixelRatio: 1,   shadows: false, shadowMap: 512,  particles: 0.35, bloom: false, antialias: false, maxLights: 2 },
  medium: { pixelRatio: 1.5, shadows: true,  shadowMap: 1024, particles: 0.7,  bloom: false, antialias: true,  maxLights: 4 },
  high:   { pixelRatio: 2,   shadows: true,  shadowMap: 2048, particles: 1,    bloom: true,  antialias: true,  maxLights: 6 },
};
const ORDER = ["low", "medium", "high"];

export function savedPref() {
  try { return localStorage.getItem("dl-gfx") || "auto"; } catch { return "auto"; }
}
export function setPref(v) { try { localStorage.setItem("dl-gfx", v); } catch {} }

export function createQuality() {
  const pref = savedPref();
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || /CrOS|Android/i.test(navigator.userAgent);
  let tier = pref !== "auto" && TIERS[pref] ? pref : (weak ? "medium" : "high");
  const fixed = pref !== "auto" && !!TIERS[pref];
  const subs = new Set();
  let acc = 0, n = 0, cool = 0, renderer = null, lights = [];

  const api = {
    get tier() { return tier; },
    get settings() { return TIERS[tier]; },
    TIERS,
    onChange(fn) { subs.add(fn); return () => subs.delete(fn); },
    apply(r, opts = {}) {
      renderer = r; lights = opts.lights || lights;
      const s = TIERS[tier];
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, s.pixelRatio));
      r.shadowMap.enabled = s.shadows;
      r.shadowMap.type = 2; // PCFSoftShadowMap
      lights.forEach((l) => {
        if (!l.castShadow && !s.shadows) return;
        l.castShadow = s.shadows && l.userData.canShadow !== false;
        if (l.shadow) { l.shadow.mapSize.set(s.shadowMap, s.shadowMap); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
      });
    },
    set(t) {
      if (!TIERS[t] || t === tier) return;
      tier = t; if (renderer) api.apply(renderer);
      subs.forEach((fn) => fn(tier, TIERS[tier]));
    },
    /** Call once per frame with the frame time in ms. Downgrades only; never flaps. */
    frame(dtMs) {
      if (fixed) return;
      if (cool > 0) { cool -= dtMs; return; }
      if (dtMs > 250) return; // tab was hidden, ignore
      acc += dtMs; n++;
      if (n >= 90) {
        const avg = acc / n; acc = 0; n = 0;
        if (avg > 28 && tier !== "low") { api.set(ORDER[ORDER.indexOf(tier) - 1]); cool = 3000; }
      }
    },
  };
  return api;
}
export default createQuality;
