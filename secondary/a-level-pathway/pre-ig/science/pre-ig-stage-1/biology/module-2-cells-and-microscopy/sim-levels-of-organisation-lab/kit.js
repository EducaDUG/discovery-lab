/* Levels of Organisation Lab - small local kit (language helper, DOM juice, seeded shuffle).
   Local to this activity. Game state never depends on animation loops: they only READ state. */
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";

export const L = (en, es) => (getLang() === "es" ? es : en);
export const T = pair => (getLang() === "es" ? pair[1] : pair[0]);
export const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function shuffle(arr, rnd = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function burstAt(el, color = "#7dffb4", n = 14) {
  if (reduced() || !el) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i"); s.className = "lv-spark"; const a = Math.random() * 6.283, d = 30 + Math.random() * 60;
    s.style.cssText = `left:${cx}px;top:${cy}px;background:${color};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.append(s); setTimeout(() => s.remove(), 750);
  }
}
export function floatText(el, text, color = "#7dffb4") {
  if (!el || reduced()) return; const r = el.getBoundingClientRect();
  const s = document.createElement("span"); s.className = "lv-float"; s.textContent = text;
  s.style.cssText = `left:${r.left + r.width / 2 + scrollX}px;top:${r.top + scrollY - 4}px;color:${color}`;
  document.body.append(s); setTimeout(() => s.remove(), 1200);
}
export function shake(el) { if (!el) return; el.classList.remove("lv-shake"); void el.offsetWidth; el.classList.add("lv-shake"); }
