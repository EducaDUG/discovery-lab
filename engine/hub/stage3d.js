/* Shared 3D stage for the revision hubs: an orbitable, lit, shadowed scene on vendored Three.js. */
import { make3D, glowTexture, labelSprite } from "../revision-kit.js?v=12";
import { L, reduced } from "./hub.js?v=3";
export { glowTexture, labelSprite };

export let T3;
const live = [];
function sweep() {
  for (let i = live.length - 1; i >= 0; i--) {
    const s = live[i]; if (s.host.isConnected) continue;
    s.running = false; s.renderer.dispose(); if (s.renderer.forceContextLoss) s.renderer.forceContextLoss(); live.splice(i, 1);
  }
}
export const C = hex => new T3.Color(hex).convertSRGBToLinear();
export const M = (hex, o = {}) => new T3.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: 0.6 }, o));
export function tex(draw, w = 128, h = 128, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep, rep); } return t;
}
export const speckle = (base, a, b, rep = 2) => tex((x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, rep);

export function stage(host, opts, build) {
  if (!window.THREE) return null;
  T3 = window.THREE;
  sweep();
  const S = make3D(host, Object.assign({ real: true, bg: "#0d1826", auto: reduced() ? 0 : 0.12, onFrame: (dt, t, s) => s.tick && s.tick(dt, t) }, opts));
  if (!S) { host.classList.add("stage3d--none"); host.innerHTML = `<p>${L("The 3D view cannot run on this device. The text and table nearby carry the same information.", "La vista 3D no funciona en este dispositivo. El texto y la tabla cercanos dan la misma información.")}</p>`; return null; }
  S.THREE = T3; live.push(S);
  const fit = () => { const k = (host.clientWidth || 1) / (host.clientHeight || 1); S.zoom = Math.max(1, Math.min(1.7, (opts.wide || 1.5) / k)); };
  new ResizeObserver(fit).observe(host); fit();
  build(S, S.scene);
  return S;
}
/* a round bench with an aqua rim and drifting motes; returns the motes so a scene can turn them */
export function bench(scene, color = "#1c2c40", r = 6) {
  const f = new T3.Mesh(new T3.CylinderGeometry(r, r, 0.2, 64), M(color, { roughness: 0.9 })); f.position.y = -0.1; f.receiveShadow = true; scene.add(f);
  const ring = new T3.Mesh(new T3.TorusGeometry(r, 0.05, 8, 90), M("#22e0bd", { emissive: C("#0b5f50") })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
  const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([Math.random() * 10 - 5, Math.random() * 4, Math.random() * 10 - 5], i * 3);
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(p, 3));
  const pts = new T3.Points(g, new T3.PointsMaterial({ size: 0.07, map: glowTexture(T3, "190,230,255"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.55 }));
  scene.add(pts); return pts;
}
