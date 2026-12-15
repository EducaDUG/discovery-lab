/* Diffusion in Action - local helpers (language, DOM juice). Local to this activity. */
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";
export const L = (en, es) => (getLang() === "es" ? es : en);
export const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function burstAt(el, color = "#7dffb4", n = 14) {
  if (reduced() || !el) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i"); s.className = "df-spark"; const a = Math.random() * 6.283, d = 30 + Math.random() * 60;
    s.style.cssText = `left:${cx}px;top:${cy}px;background:${color};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.append(s); setTimeout(() => s.remove(), 750);
  }
}
export function floatText(el, text, color = "#7dffb4") {
  if (!el || reduced()) return; const r = el.getBoundingClientRect();
  const s = document.createElement("span"); s.className = "df-float"; s.textContent = text;
  s.style.cssText = `left:${r.left + r.width / 2 + scrollX}px;top:${r.top + scrollY - 4}px;color:${color}`;
  document.body.append(s); setTimeout(() => s.remove(), 1200);
}
export function shake(el) { if (!el) return; el.classList.remove("df-shake"); void el.offsetWidth; el.classList.add("df-shake"); }
/* fixed-rate wall-clock ticker (game state never depends on requestAnimationFrame) */
export function ticker(fn, hz = 30) {
  let last = performance.now(), acc = 0; const dt = 1000 / hz;
  const id = setInterval(() => { const n = performance.now(); acc += Math.min(250, n - last); last = n; while (acc >= dt) { fn(); acc -= dt; } }, 16);
  return () => clearInterval(id);
}
