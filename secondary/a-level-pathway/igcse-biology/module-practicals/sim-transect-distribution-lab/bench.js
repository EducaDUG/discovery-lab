/* Transect Distribution Lab: a woodland path (orbitable). A tape runs 11 m across the path; a 1 m quadrat sits next to it at every metre.
   What is drawn in each quadrat is exactly what the student counts. Display only: marking and results live in app.js. */
import { T, C, makeStage, mesh, std, canvasTex, noiseTex, grassTex, reduced, rng } from "./kit.js?v=1";

export const POS = 11;
export const LIGHT = [800, 1200, 2300, 5200, 8800, 9800, 8600, 5000, 2200, 1100, 750];
export const COVER = [6, 11, 24, 52, 71, 17, 68, 49, 23, 12, 5];
export const SPECIES = [2, 2, 3, 5, 6, 2, 6, 5, 3, 2, 2];
export const PH = [5.4, 5.5, 5.6, 6.0, 6.2, 6.4, 6.2, 5.9, 5.6, 5.5, 5.4];
/* plant kinds, in the order they appear as biodiversity rises */
export const KINDS = [
  { id: "grass", col: "#3f9a2f", en: "Grass", es: "Hierba" },
  { id: "moss", col: "#9ccc3c", en: "Moss", es: "Musgo" },
  { id: "plantain", col: "#1f6b4a", en: "Plantain", es: "Llantén" },
  { id: "daisy", col: "#ffffff", en: "Daisy", es: "Margarita" },
  { id: "buttercup", col: "#ffd21f", en: "Buttercup", es: "Ranúnculo" },
  { id: "bluebell", col: "#6a62e0", en: "Bluebell", es: "Jacinto" },
];
const PRESENT = [["grass", "moss"], ["grass", "moss"], ["grass", "moss", "bluebell"], ["grass", "moss", "bluebell", "buttercup", "daisy"], ["grass", "moss", "plantain", "daisy", "buttercup", "bluebell"], ["grass", "plantain"], ["grass", "moss", "plantain", "daisy", "buttercup", "bluebell"], ["grass", "plantain", "daisy", "buttercup", "bluebell"], ["grass", "moss", "bluebell"], ["grass", "moss"], ["grass", "moss"]];
export const present = i => PRESENT[i];

/* which of the 100 small squares (row, column) hold grass, and where the other plants sit */
const CELLS = [];
export function cells(i) {
  if (CELLS[i]) return CELLS[i];
  const r = rng(300 + i * 17), all = [...Array(100).keys()];
  const seeds = [...Array(5)].map(() => [r() * 10, r() * 10]);
  const score = all.map(k => Math.min(...seeds.map(s => Math.hypot(k % 10 - s[0], Math.floor(k / 10) - s[1]))) + r() * 2.4);
  const grass = all.slice().sort((a, b) => score[a] - score[b]).slice(0, COVER[i]);
  const free = all.filter(k => !grass.includes(k)).sort(() => r() - .5);
  const others = [];
  present(i).filter(k => k !== "grass").forEach(k => { const n = 2 + Math.floor(r() * 3); for (let j = 0; j < n; j++) others.push({ kind: k, cell: free.pop() }); });
  return (CELLS[i] = { grass, others });
}

export const ZONES = {
  whole: { theta: .18, phi: 1.02, dist: 11.5, target: [5.5, 0, 0] },
  top: { theta: 0, phi: .25, dist: 11.5, target: [5.5, 0, .3] },
  wood: { theta: -.35, phi: 1.22, dist: 15, target: [5.5, 1.2, -1] },
};

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.08, shadowRange: 18, sunPos: [-4, 14, 7], envTop: "#dff0c8", limits: { minDist: 2, maxDist: 30, minPhi: .2, maxPhi: 1.48 }, fitAspect: 1.7, swayAmp: .01 });
  if (!st) return null;
  const S = st.scene, r = rng(9);
  S.background = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#a9d3e8"); gr.addColorStop(.55, "#7fa765"); gr.addColorStop(1, "#24411f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `hsla(${80 + r() * 50},${30 + r() * 30}%,${15 + r() * 35}%,.35)`; g.beginPath(); g.arc(r() * w, 60 + r() * 190, 3 + r() * 14, 0, 7); g.fill(); } });
  S.fog = new T.Fog(C(0x8fae7c), 22, 60);
  const ground = mesh(new T.PlaneGeometry(90, 90), std(0x9a8a62, 1, 0, { map: grassTex([26, 26]) }), 5.5, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
  /* the trampled path, running away from the camera between 4.7 m and 6.3 m */
  const path = mesh(new T.PlaneGeometry(1.7, 60), std(0xa98a63, 1, 0, { map: noiseTex("#a98a63", .25, 5000, [1, 22], 256, 4) }), 5.5, .006, 0, false); path.rotation.x = -Math.PI / 2; path.receiveShadow = true; S.add(path);
  /* shade: darker ground where the light meter reads low */
  LIGHT.forEach((v, i) => { const p = mesh(new T.PlaneGeometry(1.02, 14), new T.MeshBasicMaterial({ color: 0x06180a, transparent: true, opacity: Math.max(0, .42 * (1 - v / 9000)), depthWrite: false }), i + .5, .012, -2, false); p.rotation.x = -Math.PI / 2; S.add(p); });

  /* ---- plants: instanced, both inside the quadrat strip and scattered around it ---- */
  const lists = {}; KINDS.forEach(k => lists[k.id] = []);
  const add = (kind, x, z, s) => lists[kind].push([x, z, s, r() * 6.28]);
  for (let i = 0; i < POS; i++) {
    const c = cells(i);
    c.grass.forEach(k => add("grass", i + (k % 10 + .5) / 10, (Math.floor(k / 10) + .5) / 10, 1));
    c.others.forEach(o => add(o.kind, i + (o.cell % 10 + .5) / 10, (Math.floor(o.cell / 10) + .5) / 10, 1));
    for (let n = 0; n < COVER[i] * 4; n++) { const z = -7 + r() * 11; if (z > -.15 && z < 1.15) continue; add("grass", i + r(), z, .8 + r() * .7); }
    present(i).forEach(kind => { if (kind === "grass") return; for (let n = 0; n < 14; n++) { const z = -6 + r() * 9; if (z > -.15 && z < 1.15) continue; add(kind, i + r(), z, .8 + r() * .5); } });
  }
  const blade = () => { const g = new T.ConeGeometry(.012, .13, 4); g.translate(0, .065, 0); return g; };
  const disc = (rad, y) => { const g = new T.CircleGeometry(rad, 10); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  const d = new T.Object3D();
  const inst = (geo, color, items, parts) => { if (!items.length) return; const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: C(color), roughness: .75, side: T.DoubleSide }), items.length * parts.length); let n = 0;
    items.forEach(p => parts.forEach(o => { d.position.set(p[0] + o[0] * p[2], 0, p[1] + o[1] * p[2]); d.rotation.set(o[2] || 0, p[3], o[3] || 0); d.scale.setScalar(p[2]); d.updateMatrix(); m.setMatrixAt(n++, d.matrix); })); m.receiveShadow = true; S.add(m); };
  inst(blade(), "#3f9a2f", lists.grass, [[0, 0], [.025, .01, .25, .35], [-.025, -.01, -.2, -.35], [.005, -.028, -.35, 0], [-.01, .028, .35, 0]]);
  inst(disc(.022, .025), "#9ccc3c", lists.moss, [[0, 0], [.028, .012], [-.022, .022], [.004, -.028]]);
  inst(disc(.033, .03), "#1f6b4a", lists.plantain, [[.028, 0], [-.028, 0], [0, .028], [0, -.028]]);
  inst(disc(.034, .085), "#ffffff", lists.daisy, [[0, 0]]); inst(disc(.012, .09), "#f5c518", lists.daisy, [[0, 0]]);
  inst(disc(.034, .11), "#ffd21f", lists.buttercup, [[0, 0]]); inst(new T.CylinderGeometry(.004, .004, .22, 4), "#3c7f2e", lists.buttercup, [[0, 0]]);
  const bell = new T.ConeGeometry(.026, .05, 8); bell.translate(0, .15, 0);
  inst(bell, "#6a62e0", lists.bluebell, [[0, 0], [.03, .01]]); inst(new T.CylinderGeometry(.004, .004, .3, 4), "#3c7f2e", lists.bluebell, [[0, 0]]);

  /* ---- trees: behind the transect and at both ends ---- */
  const bark = std(0x5d4027, .95, 0, { map: noiseTex("#5d4027", .22, 2500, [2, 5], 256, 3) });
  const leaf = [0x2c6b2c, 0x3d8638, 0x56963a].map(c => std(c, .9));
  const tree = (x, z, s) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new T.CylinderGeometry(.22, .34, 5, 10), bark, 0, 2.5, 0));
    for (let i = 0; i < 7; i++) g.add(mesh(new T.IcosahedronGeometry(1.15, 1), leaf[i % 3], (r() - .5) * 2.4, 4.6 + r() * 2, (r() - .5) * 2.2)); S.add(g); };
  [[-1.2, -1], [.6, -4.5], [2, -7.5], [3.2, -4], [8, -4.2], [9.4, -7], [10.6, -3.6], [12.4, -1], [-3.5, -3], [14.5, -3], [-1, -9], [12, -10], [3.6, -12], [7.4, -12]].forEach(([x, z]) => tree(x, z, .8 + r() * .35));
  for (let i = 0; i < 90; i++) { const x = r() * 17 - 3, z = -2.5 - r() * 9; if (x > 4.3 && x < 6.7) continue; const f = mesh(new T.ConeGeometry(.05, .7, 4), leaf[1], x, .25, z); f.rotation.set((r() - .5) * 1.6, r() * 6, (r() - .5) * 1.6); S.add(f); }

  /* ---- the tape measure, metre labels and pegs ---- */
  S.add(mesh(new T.BoxGeometry(11.2, .014, .06), std(0xffd23a, .5), 5.5, .03, -.06, false));
  for (const x of [-.08, 11.08]) S.add(mesh(new T.CylinderGeometry(.04, .04, .5, 8), std(0xe8452c, .5), x, .25, -.06));
  const label = (txt, w, fs) => { const t = canvasTex(256, 96, (g, W, H) => { g.fillStyle = "rgba(255,255,255,.93)"; g.fillRect(8, 8, W - 16, H - 16); g.fillStyle = "#14301a"; g.font = `bold ${fs}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W / 2, H / 2 + 2); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(w, w * .375, 1); s.renderOrder = 6; return s; };
  for (let i = 0; i <= 10; i++) { const s = label(`${i} m`, .5, 56); s.position.set(i + .5, .16, -.38); S.add(s); }

  /* ---- quadrat and light meter ---- */
  const Q = new T.Group(); S.add(Q); Q.visible = false;
  const fr = [std(0xd8232a, .35, .1), std(0xffffff, .35, .1)];
  [[.5, 0, 1.04, .035], [.5, 1, 1.04, .035], [0, .5, .035, 1.04], [1, .5, .035, 1.04]].forEach((s, i) => Q.add(mesh(new T.BoxGeometry(s[2], .04, s[3]), fr[i % 2], s[0], .15, s[1])));
  const pts = []; for (let i = 1; i < 10; i++) pts.push(i / 10, .15, 0, i / 10, .15, 1, 0, .15, i / 10, 1, .15, i / 10);
  const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  Q.add(new T.LineSegments(gg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 })));
  const M = new T.Group(); M.position.set(.82, .55, 1.25); Q.add(M);
  M.add(mesh(new T.BoxGeometry(.24, .38, .07), std(0xf2d21b, .4), 0, 0, 0), mesh(new T.BoxGeometry(.18, .09, .02), std(0x9fb8a0, .3), 0, .1, .045), mesh(new T.SphereGeometry(.09, 18, 12, 0, 7, 0, 1.6), std(0xffffff, .2), -.3, .02, 0), mesh(new T.CylinderGeometry(.095, .095, .05, 18), std(0x151515, .5), -.3, 0, 0));
  let reading = null;
  const setReading = v => { if (reading) { M.remove(reading); reading.material.map.dispose(); reading.material.dispose(); reading = null; } if (v == null) return; reading = label(`${v} lux`, .95, 48); reading.position.set(0, .48, 0); M.add(reading); };
  const A = { x: 0, tx: 0, hop: 0 };
  st.onFrame.push(dt => { const calm = reduced(), k = Math.min(1, dt * (calm ? 40 : 5)); A.x += (A.tx - A.x) * k; A.hop = Math.max(0, A.hop - dt * 2.2); Q.position.set(A.x, calm ? 0 : Math.sin(A.hop * Math.PI) * .5, 0); });

  const quadCam = () => ({ theta: .1, phi: .62, dist: 2.9, target: [A.tx + .5, .1, .55] });
  return {
    st,
    place(i) { A.tx = i; if (!Q.visible) A.x = i; A.hop = 1; Q.visible = true; setReading(null); st.punch(.97); },
    meter(v) { setReading(v); st.burst(new T.Vector3(A.tx + .55, .8, 1.25), 0xffe680, 16, 1.2, .05); },
    clearQ() { Q.visible = false; setReading(null); },
    zone(z) { st.flyTo(z === "quad" ? quadCam() : ZONES[z] || ZONES.whole); },
    burst(hex) { st.burst(new T.Vector3(A.tx + .5, .4, .5), hex, 20, 1.6, .05); },
    dispose() { st.dispose(); },
  };
}
