/* Bones in Motion - the elbow model (uses the supplied arm.js: window.Elbow). Angles in degrees, 12..108. */
import { ELBOW_CFG as CFG, VIEW, A_MIN, A_MAX, L } from "./bones-data.js?v=1";
import { h } from "./bones-ui.js?v=2";

const E = () => window.Elbow;
export const clamp = (a) => Math.max(A_MIN, Math.min(A_MAX, a));
export const pose = (a) => E().pose(a, CFG);
export const wristAt = (a) => E().point(VIEW, E().rot([280, 0], -a));
export const shoulder = () => E().point(VIEW, [-311, -4]);
const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const wristShoulder = (a) => d2(wristAt(a), shoulder());
export const pct = (a) => (wristShoulder(a) / wristShoulder(A_MIN)) * 100;
export const forearmLen = (a) => d2(wristAt(a), VIEW.pivot);
export const upperLen = () => d2(shoulder(), VIEW.pivot);
export const bicepsLen = (a) => { const s = pose(a); return d2(E().point(VIEW, s.top), E().point(VIEW, s.distal)); };
export const bicepsPct = (a) => (bicepsLen(a) / bicepsLen(A_MIN)) * 100;
/* Screen points of the four attachment sockets at an angle. */
export function sockets(a) {
  const s = pose(a); const P = (p) => E().point(VIEW, p);
  return { biceps: P(s.distal), radius: P(s.ins), humerus: P(s.humerus), ulna: P(s.ulna) };
}

export function elbowView(opts = {}) {
  const node = h("div", "bm-elbow"); const cv = h("canvas"); cv.width = 1280; cv.height = 720; cv.tabIndex = 0;
  cv.setAttribute("role", "slider"); cv.setAttribute("aria-label", L("Elbow angle. Use arrow keys to bend.", "Ángulo del codo. Usa las flechas para doblar.")); cv.setAttribute("aria-valuemin", A_MIN); cv.setAttribute("aria-valuemax", A_MAX);
  node.append(cv); const ctx = cv.getContext("2d");
  const api = { node, canvas: cv, angle: A_MIN, ghost: null, layers: { humerus: 1, forearm: 1, ligament: 1, tendon: 1, biceps: 1 }, names: true, disconnect: false, overlay: null, handle: true, locked: false, extra: null };
  let timer = null;

  const LABELS = [
    { k: "humerus", t: () => L("Humerus", "Húmero"), a: () => E().point(VIEW, [-215, -6]), o: [-60, -70], layer: "humerus" },
    { k: "elbow", t: () => L("Elbow joint", "Articulación del codo"), a: () => VIEW.pivot, o: [-150, 96], layer: "humerus" },
    { k: "biceps", t: () => L("Biceps", "Bíceps"), a: (a) => E().point(VIEW, pose(a).centre), o: [-150, -20], layer: "biceps" },
    { k: "radius", t: () => L("Radius", "Radio"), a: (a) => E().point(VIEW, E().rot([200, -26], -a)), o: [70, -60], layer: "forearm" },
    { k: "ulna", t: () => L("Ulna", "Cúbito"), a: (a) => E().point(VIEW, E().rot([150, 14], -a)), o: [90, 60], layer: "forearm" },
    { k: "tendon", t: () => L("Tendon", "Tendón"), a: (a) => { const s = pose(a), p = E().point(VIEW, s.distal), q = E().point(VIEW, s.ins); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, o: [120, -50], layer: "tendon" },
    { k: "ligament", t: () => L("Ligament", "Ligamento"), a: (a) => { const s = sockets(a); return [(s.humerus[0] + s.ulna[0]) / 2, (s.humerus[1] + s.ulna[1]) / 2]; }, o: [-130, 130], layer: "ligament" },
  ];
  function label(c, text, ax, ay, ox, oy) {
    c.font = "700 30px 'Segoe UI',system-ui,sans-serif"; const w = c.measureText(text).width + 22, x = ax + ox, y = ay + oy;
    c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(x, y); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(ax, ay, 6, 0, 7); c.fill();
    c.fillStyle = "rgba(6,22,38,.88)"; c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2; c.beginPath(); c.roundRect(x - (ox < 0 ? w : 0), y - 23, w, 44, 10); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.textBaseline = "middle"; c.fillText(text, x - (ox < 0 ? w : 0) + 11, y);
  }
  function renderAt(a, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha;
    const st = pose(a);
    const order = ["humerus", "forearm", "ligament", "tendon", "biceps"];
    if (api.disconnect) {
      const s0 = pose(A_MIN); const mixed = { ...st, ins: s0.ins };
      order.forEach((p) => { if (!api.layers[p]) return; const s = p === "tendon" || p === "biceps" ? mixed : p === "humerus" ? st : s0; E().render(ctx, VIEW, s, p); });
    } else order.forEach((p) => { if (api.layers[p]) E().render(ctx, VIEW, st, p); });
    ctx.restore();
  }
  api.draw = () => {
    ctx.clearRect(0, 0, 1280, 720);
    if (api.ghost != null && Math.abs(api.ghost - api.angle) > 0.5) { renderAt(api.ghost, 0.32); }
    renderAt(api.angle);
    if (api.names) LABELS.forEach((l) => { if (api.layers[l.layer]) { const p = l.a(api.angle); label(ctx, l.t(), p[0], p[1], l.o[0], l.o[1]); } });
    if (api.overlay) api.overlay(ctx, api);
    if (api.handle && !api.locked) {
      const w = api.disconnect ? wristAt(A_MIN) : wristAt(api.angle); ctx.save(); ctx.strokeStyle = "#ffc75d"; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(w[0], w[1], 34, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = "rgba(255,199,93,.25)"; ctx.fill();
      ctx.fillStyle = "#ffc75d"; ctx.font = "800 24px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("⟲", w[0], w[1] + 1); ctx.restore();
    }
    cv.setAttribute("aria-valuenow", Math.round(api.angle)); cv.setAttribute("aria-valuetext", Math.round(api.angle) + "°");
  };
  api.set = (a, silent) => { a = clamp(Number(a)); if (!isFinite(a)) return; api.angle = a; api.draw(); if (!silent && opts.onAngle) opts.onAngle(a); };
  api.stop = () => { if (timer) { clearInterval(timer); timer = null; } api.playing = false; opts.onPlay && opts.onPlay(false); };
  api.play = (to, speed = 36, done) => {
    api.stop(); api.playing = true; opts.onPlay && opts.onPlay(true); let last = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now; const dir = Math.sign(to - api.angle);
      const next = api.angle + dir * speed * dt;
      if ((dir >= 0 && next >= to) || (dir < 0 && next <= to) || dir === 0) { api.set(to); api.stop(); done && done(); } else api.set(next);
    }, 30);
  };
  api.setLayer = (k, on) => { api.layers[k] = on ? 1 : 0; api.draw(); };
  const toCanvas = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * 1280) / r.width, ((e.clientY - r.top) * 720) / r.height]; };
  let dragging = false;
  cv.addEventListener("pointerdown", (e) => {
    if (api.locked || api.disconnect === "frozen") return;
    const p = toCanvas(e), w = api.disconnect ? wristAt(A_MIN) : wristAt(api.angle);
    if (Math.hypot(p[0] - w[0], p[1] - w[1]) > 120 && !opts.dragAnywhere) return;
    api.stop(); dragging = true; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; e.preventDefault();
  });
  cv.addEventListener("pointermove", (e) => {
    if (!dragging) return; const p = toCanvas(e); const th = (Math.atan2(p[1] - VIEW.pivot[1], p[0] - VIEW.pivot[0]) * 180) / Math.PI;
    let tgt = VIEW.angle - th; while (tgt - api.angle > 180) tgt -= 360; while (tgt - api.angle < -180) tgt += 360;
    api.set(tgt);
  });
  const end = () => { dragging = false; cv.style.cursor = ""; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.addEventListener("keydown", (e) => {
    if (api.locked) return; const step = e.shiftKey ? 5 : 1; let d = 0;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") d = step; else if (e.key === "ArrowDown" || e.key === "ArrowLeft") d = -step; else if (e.key === "Home") { api.set(A_MIN); e.preventDefault(); return; } else if (e.key === "End") { api.set(A_MAX); e.preventDefault(); return; }
    if (d) { e.preventDefault(); api.stop(); api.set(api.angle + d); }
  });
  api.hitSegment = (p, a, b, tol = 26) => { const [x, y] = p, [x1, y1] = a, [x2, y2] = b; const dx = x2 - x1, dy = y2 - y1; const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)) < tol; };
  api.toCanvas = toCanvas;
  api.draw();
  return api;
}
