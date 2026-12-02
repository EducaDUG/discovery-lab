/* Discovery Lab game kit - juice.js
   "Game feel" helpers: camera shake, FOV punch, combo/streak multiplier, floating
   score text, DOM particle burst. Respects data-reduced-motion=on (skips shake/FOV/burst
   movement but keeps text feedback). No flashing, ever (CLAUDE.md 6).
   Usage:
     const j = createJuice({ camera, host });
     per frame:  j.beforeRender(dt);  renderer.render(...);  j.afterRender();
     events:     j.shake(0.3); j.fovPunch(6); j.pop("+10", x, y, "#7CFC9A");
                 const c = j.combo.hit();  // {streak, multiplier}   j.combo.miss();
   Combo never costs points or lives: a miss just resets the multiplier (no fail state). */
import { sfx } from "./audio.js?v=24";

const reduced = () => document.documentElement.dataset.reducedMotion === "on";
const MULTS = [[0, 1], [3, 2], [6, 3], [10, 5]];

export function createJuice({ camera, host } = {}) {
  let shakeAmt = 0, shakeT = 0, shakeDur = 0, fovBoost = 0, fovT = 0, fovDur = 0;
  const baseFov = camera ? camera.fov : 60;
  let offset = { x: 0, y: 0, z: 0 };

  const combo = {
    streak: 0, best: 0, multiplier: 1,
    hit() {
      sfx.streak(combo.streak);
      combo.streak++; combo.best = Math.max(combo.best, combo.streak);
      for (const [n, m] of MULTS) if (combo.streak >= n) combo.multiplier = m;
      return { streak: combo.streak, multiplier: combo.multiplier };
    },
    miss() { sfx.play("wrong"); combo.streak = 0; combo.multiplier = 1; return { streak: 0, multiplier: 1 }; },
    reset() { combo.streak = 0; combo.multiplier = 1; },
  };

  const api = {
    combo,
    shake(amount = 0.25, ms = 280) { if (reduced()) return; shakeAmt = amount; shakeT = shakeDur = ms; },
    fovPunch(deg = 6, ms = 350) { if (reduced() || !camera) return; fovBoost = deg; fovT = fovDur = ms; },
    /** Floating text that rises and fades inside host (position in px relative to host). */
    pop(text, x, y, color = "#fff") {
      if (!host) return;
      const el = document.createElement("div");
      el.textContent = text;
      el.setAttribute("aria-hidden", "true");
      el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,0);font:800 22px/1 system-ui,sans-serif;color:${color};text-shadow:0 2px 6px rgba(0,0,0,.6);pointer-events:none;z-index:30;transition:transform .9s ease-out,opacity .9s ease-out;`;
      host.appendChild(el);
      requestAnimationFrame(() => { el.style.transform = `translate(-50%,${reduced() ? -10 : -60}px)`; el.style.opacity = "0"; });
      setTimeout(() => el.remove(), 950);
    },
    /** Small DOM particle burst (skipped under reduced motion). */
    burst(x, y, color = "#ffd24a", count = 12, quality = 1) {
      if (!host || reduced()) return;
      const n = Math.max(3, Math.round(count * quality));
      for (let i = 0; i < n; i++) {
        const p = document.createElement("i");
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 30 + Math.random() * 50;
        p.setAttribute("aria-hidden", "true");
        p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:7px;height:7px;border-radius:50%;background:${color};pointer-events:none;z-index:30;transition:transform .6s ease-out,opacity .6s ease-out;`;
        host.appendChild(p);
        requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.3)`; p.style.opacity = "0"; });
        setTimeout(() => p.remove(), 650);
      }
    },
    beforeRender(dtMs = 16) {
      if (!camera) return;
      if (shakeT > 0) {
        shakeT -= dtMs;
        const k = Math.max(0, shakeT / shakeDur) * shakeAmt;
        offset = { x: (Math.random() - .5) * k, y: (Math.random() - .5) * k, z: 0 };
        camera.position.x += offset.x; camera.position.y += offset.y;
      } else offset = { x: 0, y: 0, z: 0 };
      if (fovT > 0) { fovT -= dtMs; camera.fov = baseFov + fovBoost * Math.max(0, fovT / fovDur); camera.updateProjectionMatrix(); }
      else if (camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
    },
    afterRender() { if (camera) { camera.position.x -= offset.x; camera.position.y -= offset.y; } },
  };
  return api;
}
export default createJuice;
