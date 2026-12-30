/* 3D scenes for The Evidence Detective (vendored Three.js). Every scene has a text/table equivalent on the page. */
import { make3D, labelSprite, glowTexture } from "../../../../../../engine/revision-kit.js?v=12";
import { L, el, reduced } from "../../../../../../engine/hub/hub.js?v=2";

let T3;
const live = [];
/* lessons rebuild their panels, so free the WebGL contexts of scenes that have left the page */
function sweep() {
  for (let i = live.length - 1; i >= 0; i--) {
    const s = live[i]; if (s.host.isConnected) continue;
    s.running = false; s.renderer.dispose(); if (s.renderer.forceContextLoss) s.renderer.forceContextLoss(); live.splice(i, 1);
  }
}
const C = hex => new T3.Color(hex).convertSRGBToLinear();
const M = (hex, o = {}) => new T3.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: 0.6 }, o));
function tex(draw, w = 128, h = 128, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep, rep); } return t;
}
const speckle = (base, a, b) => tex((x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, 2);

export function stage(host, opts, build) {
  if (!window.THREE) return null;
  T3 = window.THREE;
  sweep();
  const S = make3D(host, Object.assign({ real: true, bg: "#0d1826", auto: reduced() ? 0 : 0.12, onFrame: (dt, t, s) => s.tick && s.tick(dt, t) }, opts));
  if (!S) { host.innerHTML = `<p>${L("The 3D view cannot run on this device. The table and text below carry the same information.", "La vista 3D no funciona en este dispositivo. La tabla y el texto de abajo dan la misma información.")}</p>`; return null; }
  S.THREE = T3;
  live.push(S);
  /* step the camera back on narrow screens so nothing is cut off */
  const fit = () => { const k = (host.clientWidth || 1) / (host.clientHeight || 1); S.zoom = Math.max(1, Math.min(1.6, (opts.wide || 1.5) / k)); };
  new ResizeObserver(fit).observe(host); fit();
  build(S, S.scene);
  return S;
}
function floor(scene, color = "#1c2c40") {
  const f = new T3.Mesh(new T3.CylinderGeometry(6, 6, 0.2, 64), M(color, { roughness: 0.9 })); f.position.y = -0.1; f.receiveShadow = true; scene.add(f);
  const ring = new T3.Mesh(new T3.TorusGeometry(6, 0.05, 8, 80), M("#22e0bd", { emissive: C("#0b5f50") })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
  /* dust motes so the air is never still */
  const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([Math.random() * 10 - 5, Math.random() * 4, Math.random() * 10 - 5], i * 3);
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(p, 3));
  const pts = new T3.Points(g, new T3.PointsMaterial({ size: 0.07, map: glowTexture(T3, "255,220,160"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.7 }));
  scene.add(pts); return pts;
}
const shade = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

function leafMesh(mat, s) {
  const sh = new T3.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.35, 0.1, 0.55, 0.55, 0, 1); sh.bezierCurveTo(-0.55, 0.55, -0.35, 0.1, 0, 0);
  const g = new T3.ShapeGeometry(sh, 16); const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.22 * Math.pow(pos.getX(i), 2) * 4 - 0.1 * pos.getY(i) * pos.getY(i));
  g.computeVertexNormals();
  const m = new T3.Mesh(g, mat); m.scale.set(s, s, s); m.rotation.x = -1.15; return m;
}
/* a bean plant in a pot; h in scene units, leaves = count of open leaves */
export function plant({ h = 1.4, pale = false, leaves = 4, pot = true, seed = 1, size = 1 } = {}) {
  const g = new T3.Group();
  const green = M(pale ? "#d9dc86" : "#2f9e48", { side: T3.DoubleSide, roughness: 0.55 });
  const stemM = M(pale ? "#e8e6b4" : "#4faa4d");
  let base = 0;
  if (pot) {
    const p = new T3.Mesh(new T3.CylinderGeometry(0.42, 0.3, 0.55, 28), M("#b9683f", { map: speckle("#c47248", "#a85a34", "#d98a5c") })); p.position.y = 0.275; g.add(p);
    const rim = new T3.Mesh(new T3.TorusGeometry(0.42, 0.04, 8, 32), M("#c97a4e")); rim.rotation.x = Math.PI / 2; rim.position.y = 0.55; g.add(rim);
    const soil = new T3.Mesh(new T3.CircleGeometry(0.4, 28), M("#4a3020", { map: speckle("#4a3020", "#2f1c10", "#6b4a30") })); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.54; g.add(soil);
    base = 0.54;
  }
  const bend = ((seed * 37) % 10) / 100 - 0.05;
  const pts = [new T3.Vector3(0, base, 0), new T3.Vector3(bend, base + h * 0.35, 0.02), new T3.Vector3(-bend, base + h * 0.7, -0.02), new T3.Vector3(bend * 2 + (pale ? 0.16 : 0), base + h, 0)];
  const curve = new T3.CatmullRomCurve3(pts);
  g.add(new T3.Mesh(new T3.TubeGeometry(curve, 30, pale ? 0.028 : 0.055, 10), stemM));
  for (let i = 0; i < leaves; i++) {
    const t = leaves === 1 ? 1 : 0.4 + 0.6 * (i / (leaves - 1));
    const a = i * 2.4 + seed;
    const holder = new T3.Group(); holder.position.copy(curve.getPoint(t)); holder.rotation.y = a;
    holder.add(leafMesh(green, (pale ? 0.26 : 0.55) * size)); g.add(holder);
  }
  g.userData.sway = seed;
  shade(g); return g;
}
export const sway = (list, t) => { if (reduced()) return; list.forEach(p => { p.rotation.z = Math.sin(t * 0.9 + p.userData.sway) * 0.025; }); };

function textBoard(lines, w, h, bg, fg) {
  const t = tex((x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28);
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
    lines.forEach((ln, i) => { let s = 66; do { x.font = `bold ${s}px Georgia, serif`; s -= 3; } while (x.measureText(ln).width > W - 70 && s > 20); x.fillText(ln, W / 2, H * (i + 0.5) / lines.length); });
  }, 512, 256);
  return new T3.Mesh(new T3.BoxGeometry(w, h, 0.08), [M("#6b4a30"), M("#6b4a30"), M("#6b4a30"), M("#6b4a30"), new T3.MeshBasicMaterial({ map: t }), M("#6b4a30")]);
}

/* first screen: two bean plants and a shop sign */
export function shopScene(host) {
  return stage(host, { cam: [0, 2.1, 6.2], target: [0, 1.25, 0], fov: 40, auto: 0 }, (S, sc) => {
    const dust = floor(sc, "#3a2b22");
    const table = new T3.Mesh(new T3.BoxGeometry(4.6, 0.18, 1.6), M("#8a5a34", { map: speckle("#8a5a34", "#6d4426", "#a06c40") })); table.position.y = 0.35; table.receiveShadow = true; sc.add(table);
    const a = plant({ h: 0.8, leaves: 5, seed: 2, size: 1.05 }); a.position.set(-1.25, 0.44, 0);
    const b = plant({ h: 1.75, pale: true, leaves: 3, seed: 5 }); b.position.set(1.25, 0.44, 0);
    sc.add(a, b);
    const sign = textBoard([L("TALLER =", "MÁS ALTA ="), L("HEALTHIER!", "¡MÁS SANA!")], 1.7, 0.85, "#f3e2bd", "#5a2d12"); sign.position.set(0, 2.55, -0.5); sc.add(sign);
    [["A", -1.25], ["B", 1.25]].forEach(([n, x]) => { const s = labelSprite(T3, n, "#ffc45c"); s.position.set(x, 0.12, 0.85); s.scale.set(1.1, 0.3, 1); sc.add(s); });
    S.tick = (dt, t) => { sway([a, b], t); dust.rotation.y = t * 0.03; if (!reduced()) { sign.rotation.z = Math.sin(t * 0.8) * 0.03; S.az = Math.sin(t * 0.25) * 0.18; } };
  });
}

/* lesson 1: split bean seed with root and shoot; light on/off changes the growth */
export function seedScene(host) {
  let light = 1, k = 1, api = null;
  const S = stage(host, { cam: [0.4, 1.7, 5.2], target: [0, 1.1, 0], fov: 40 }, (S, sc) => {
    const dust = floor(sc, "#22160f");
    const lamp = new T3.PointLight(0xffe9b0, 1.3, 9); lamp.position.set(1.2, 3.4, 1.4); sc.add(lamp);
    const bulb = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,224,150"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); bulb.position.copy(lamp.position); bulb.scale.set(1.8, 1.8, 1); sc.add(bulb);
    const seedM = M("#e9d6ae", { map: speckle("#ecdcb8", "#d8c394", "#f6ead0"), roughness: 0.45 });
    const halves = [-1, 1].map(s => { const h = new T3.Mesh(new T3.SphereGeometry(0.55, 36, 24), seedM); h.scale.set(0.55, 1, 0.75); h.position.set(s * 0.42, 0.95, 0); h.rotation.z = -s * 0.5; sc.add(h); return h; });
    const coat = new T3.Mesh(new T3.SphereGeometry(0.58, 36, 24, 0, Math.PI * 2, Math.PI * 0.62), M("#a86a3c", { side: T3.DoubleSide })); coat.position.set(0, 0.95, 0); coat.scale.set(1.1, 1, 0.8); sc.add(coat);
    const rootM = M("#f3ead2");
    const rootC = new T3.CatmullRomCurve3([new T3.Vector3(0, 0.75, 0), new T3.Vector3(0.12, 0.45, 0.1), new T3.Vector3(-0.08, 0.2, 0.15), new T3.Vector3(0.1, 0.03, 0.3)]);
    sc.add(new T3.Mesh(new T3.TubeGeometry(rootC, 30, 0.055, 10), rootM));
    for (let i = 0; i < 16; i++) { const p = rootC.getPoint(0.25 + i / 24); const hair = new T3.Mesh(new T3.CylinderGeometry(0.006, 0.006, 0.2), rootM); hair.position.copy(p); hair.rotation.set(Math.random(), 0, 1.57 * (i % 2 ? 1 : -1)); sc.add(hair); }
    let shoot = null;
    const rebuild = () => { if (shoot) sc.remove(shoot); shoot = plant({ h: 0.9 + (1 - k) * 1.1, pale: k < 0.5, leaves: 2, pot: false, seed: 3 }); shoot.position.y = 1.05; sc.add(shoot); };
    rebuild();
    const lab = [[L("seed (stored food)", "semilla (reserva)"), -1.35, 0.85], [L("root", "raíz"), 1.0, 0.25], [L("shoot", "tallo"), -0.95, 1.9]].map(([t, x, y]) => { const s = labelSprite(T3, t, "#ffe3a6"); s.position.set(x, y, 0.4); sc.add(s); return s; });
    S.tick = (dt, t) => {
      const prev = k; k += (light - k) * Math.min(1, dt * 2.2); if (Math.abs(prev - k) > 0.004) rebuild();
      lamp.intensity = 0.05 + 1.3 * k; bulb.material.opacity = k; sc.background.setRGB(0.004 + 0.008 * k, 0.008 + 0.012 * k, 0.018 + 0.022 * k);
      shoot && sway([shoot], t); dust.rotation.y = t * 0.03;
    };
  });
  api = { setLight: v => { light = v ? 1 : 0; if (S && reduced()) k = light; } };
  return api;
}

/* lesson 4: two trays of six bean plants after seven days */
export function greenhouseScene(host, rows, onPick) {
  const pots = [];
  let glow = [1, 1], api;
  const S = stage(host, {
    cam: [0, 4.3, 6.4], target: [0, 0.6, 0], fov: 42, auto: 0,
    onPick: rc => { const hit = rc.intersectObjects(pots, true)[0]; if (!hit) return; let o = hit.object; while (o && !o.userData.pot) o = o.parent; if (o) onPick(o.userData.row, o.userData.i); }
  }, (S, sc) => {
    floor(sc, "#20303a");
    const lamps = [], rings = [];
    rows.forEach((counts, r) => {
      const z = r === 0 ? -1.15 : 1.15;
      const tray = new T3.Mesh(new T3.BoxGeometry(6.2, 0.14, 1.15), M("#31475f", { metalness: 0.35, roughness: 0.4 })); tray.position.set(0, 0.07, z); tray.receiveShadow = true; sc.add(tray);
      counts.forEach((n, i) => {
        const p = plant({ h: 0.6 + n * 0.12, leaves: n, seed: i + 1 + r * 7, size: 0.85 }); p.position.set(-2.5 + i, 0.14, z); p.userData.pot = true; p.userData.row = r; p.userData.i = i; sc.add(p); pots.push(p);
        const ring = new T3.Mesh(new T3.TorusGeometry(0.47, 0.04, 8, 36), M("#ffc45c", { emissive: C("#8a5a00") })); ring.rotation.x = Math.PI / 2; ring.position.set(p.position.x, 0.17, z); ring.visible = false; sc.add(ring); rings.push(ring);
      });
      const bar = new T3.Mesh(new T3.BoxGeometry(6, 0.08, 0.2), new T3.MeshBasicMaterial({ color: C("#fff2c4") })); bar.position.set(0, 2.5, z - 0.2); sc.add(bar); lamps.push(bar);
      const s = labelSprite(T3, r === 0 ? L("6 hours light", "6 h de luz") : L("12 hours light", "12 h de luz"), "#c3ffcb"); s.position.set(-3.6, 0.9, z); sc.add(s);
    });
    S.tick = (dt, t) => { sway(pots, t); lamps.forEach((b, i) => { b.material.color.copy(C("#fff2c4")).multiplyScalar(glow[i]); }); };
    S.rings = rings;
  });
  api = {
    mark: (r, i, on) => { if (S) S.rings[r * 6 + i].visible = on; },
    lights: (a, b) => { glow = [a, b]; }
  };
  return api;
}

/* lesson 7: a ruler and a balance */
export function benchScene(host) {
  let needle, screen, readT, val = "0 g", screenMat;
  const S = stage(host, { cam: [0, 2.3, 5.4], target: [0, 0.8, 0], fov: 40, auto: 0.06 }, (S, sc) => {
    floor(sc, "#22303f");
    const rulerT = tex((x, W, H) => { x.fillStyle = "#ffd978"; x.fillRect(0, 0, W, H); x.fillStyle = "#3a2600"; x.font = "bold 22px sans-serif"; for (let i = 0; i <= 70; i++) { const px = 10 + i * 7; x.fillRect(px, 0, 2, i % 10 === 0 ? 40 : i % 5 === 0 ? 30 : 18); if (i % 10 === 0) x.fillText(String(i / 10), px - 6, 64); } }, 512, 80);
    const ruler = new T3.Mesh(new T3.BoxGeometry(3.2, 0.45, 0.07), [M("#d9b35c"), M("#d9b35c"), M("#d9b35c"), M("#d9b35c"), new T3.MeshBasicMaterial({ map: rulerT }), M("#d9b35c")]);
    ruler.position.set(-1.25, 0.35, 0.5); sc.add(ruler);
    const stem = plant({ h: 0.9, leaves: 3, pot: false, seed: 4 }); stem.position.set(-2.6 + 2.7, 0.55, 0.3); stem.position.x = -1.2; sc.add(stem);
    const bodyM = M("#dbe4ee", { metalness: 0.6, roughness: 0.3 });
    const body = new T3.Mesh(new T3.BoxGeometry(1.5, 0.5, 1.2), bodyM); body.position.set(1.45, 0.25, 0); sc.add(body);
    const pan = new T3.Mesh(new T3.CylinderGeometry(0.62, 0.62, 0.08, 40), bodyM); pan.position.set(1.45, 0.62, 0); sc.add(pan);
    const mass = new T3.Mesh(new T3.CylinderGeometry(0.24, 0.28, 0.45, 32), M("#c9a15a", { metalness: 0.9, roughness: 0.25 })); mass.position.set(1.45, 0.9, 0); sc.add(mass);
    const knob = new T3.Mesh(new T3.SphereGeometry(0.1, 20, 14), M("#c9a15a", { metalness: 0.9, roughness: 0.25 })); knob.position.set(1.45, 1.2, 0); sc.add(knob);
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 80;
    const sT = new T3.CanvasTexture(cv); sT.encoding = T3.sRGBEncoding;
    screen = new T3.Mesh(new T3.PlaneGeometry(1, 0.32), new T3.MeshBasicMaterial({ map: sT })); screen.position.set(1.45, 0.26, 0.61); sc.add(screen);
    screenMat = { cv, sT };
    needle = mass;
    [body, pan, mass, knob, ruler].forEach(o => { o.castShadow = true; o.receiveShadow = true; });
    let drawn = "";
    S.tick = (dt, t) => {
      if (drawn !== val) { drawn = val; const x = cv.getContext("2d"); x.fillStyle = "#06251d"; x.fillRect(0, 0, 256, 80); x.fillStyle = "#6dffd2"; x.font = "bold 46px monospace"; x.textAlign = "center"; x.fillText(val, 128, 56); sT.needsUpdate = true; }
      sway([stem], t);
    };
  });
  return { read: v => { val = v; } };
}
