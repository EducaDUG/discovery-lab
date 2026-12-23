/* Quadrat Sampling Lab: a sunny school playing field (orbitable). A 10 m x 10 m plot marked out with tape, daisies scattered in clusters, a 1 m quadrat the student
   places at coordinates, trees that shade location B. Daisy positions are generated from a seed, so every count is a true count of the daisies shown.
   Display only: the marking and results live in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, canvasTex, noiseTex, grassTex, glowSprite, reduced, rng } from "./kit.js?v=1";

export const AREA = 10;
/* location settings: daisy count, cluster count, clustering, shade */
const LOC = {
  A: { n: 640, clusters: 9, spread: 1.5, seed: 101, shade: 0 },
  B: { n: 170, clusters: 5, spread: 1.3, seed: 202, shade: 1 },
};
const POS = {}; // generated daisy positions per location
function gen(loc) {
  if (POS[loc]) return POS[loc];
  const o = LOC[loc], r = rng(o.seed), cs = [];
  for (let i = 0; i < o.clusters; i++) cs.push([.8 + r() * 8.4, .8 + r() * 8.4, o.spread * (.6 + r() * .8)]);
  const a = [];
  while (a.length < o.n) {
    let x, z;
    if (r() < .72) { const c = cs[Math.floor(r() * cs.length)]; const ang = r() * 6.283, d = Math.abs((r() + r() + r() - 1.5)) * c[2] * 1.3; x = c[0] + Math.cos(ang) * d; z = c[1] + Math.sin(ang) * d; }
    else { x = r() * AREA; z = r() * AREA; }
    if (x < .02 || z < .02 || x > AREA - .02 || z > AREA - .02) continue;
    a.push([x, z, .85 + r() * .5, r() * 6.28]);
  }
  POS[loc] = a; return a;
}
/* true count of daisies inside the 1 m quadrat whose bottom-left corner is (x, y) */
export function countIn(loc, x, y) { return gen(loc).filter(p => p[0] >= x && p[0] < x + 1 && p[1] >= y && p[1] < y + 1).length; }
export function totalDaisies(loc) { return gen(loc).length; }
/* the densest and an average-looking 1 m cell, used for the "pick a good-looking spot" biased option */
export function bestSpot(loc) { let b = [0, 0, -1]; for (let x = 0; x <= 9; x++) for (let y = 0; y <= 9; y++) { const n = countIn(loc, x, y); if (n > b[2]) b = [x, y, n]; } return b; }

export const ZONES = {
  whole: { theta: .55, phi: 1.0, dist: 17, target: [5, 0, 5] },
  top: { theta: .05, phi: .32, dist: 17, target: [5, 0, 5] },
  field: { theta: -.9, phi: 1.28, dist: 31, target: [5, 1.5, 3] },
};

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 22, sunPos: [-8, 14, 9], envTop: "#cfe8ff", limits: { minDist: 2.2, maxDist: 44, minPhi: .22, maxPhi: 1.5 }, fitAspect: 1.7, swayAmp: .01 });
  if (!st) return null;
  const S = st.scene, r = rng(7);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#4aa6ef"); gr.addColorStop(.55, "#bfe2fa"); gr.addColorStop(1, "#f4f0dc"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0xd4e9f6), 44, 130);

  /* ---- the playing field: striped grass, pitch lines, goal, school building, hedge ---- */
  const grass = mesh(new T.PlaneGeometry(190, 190), std(0xffffff, 1, 0, { map: grassTex([46, 46]) }), 5, 0, 5, false); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; S.add(grass);
  const stripe = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.05)"; g.fillRect(i * 32, 0, 32, h); } });
  stripe.wrapS = stripe.wrapT = T.RepeatWrapping; stripe.repeat.set(5, 3);
  const sp = mesh(new T.PlaneGeometry(70, 46), new T.MeshBasicMaterial({ map: stripe, transparent: true, depthWrite: false, toneMapped: false }), 5, .012, -18, false); sp.rotation.x = -Math.PI / 2; S.add(sp);
  const line = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const ln = (w, d, x, z) => { const m = mesh(new T.PlaneGeometry(w, d), line, x, .02, z, false); m.rotation.x = -Math.PI / 2; S.add(m); };
  ln(60, .14, 5, -40); ln(60, .14, 5, -4); ln(.14, 36, -25, -22); ln(.14, 36, 35, -22); ln(.14, 36, 5, -22);
  const post = std(0xffffff, .3, .2);
  const goal = new T.Group(); goal.position.set(5, 0, -39.5); S.add(goal);
  goal.add(mesh(new T.CylinderGeometry(.06, .06, 2.4, 10), post, -3.6, 1.2, 0), mesh(new T.CylinderGeometry(.06, .06, 2.4, 10), post, 3.6, 1.2, 0), mesh(new T.CylinderGeometry(.06, .06, 7.3, 10), post, 0, 2.4, 0));
  goal.children[2].rotation.z = Math.PI / 2;
  const net = new T.Mesh(new T.PlaneGeometry(7.2, 2.4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false })); net.position.set(0, 1.2, -1.1); goal.add(net);
  /* school building far behind */
  const bt = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#b9674a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,20,10,.25)"; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = "#cfe6f5"; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) g.fillRect(14 + i * 30, 18 + j * 54, 18, 30); });
  bt.repeat.set(2, 1); const sch = mesh(new T.BoxGeometry(46, 9, 8), std(0xffffff, .85, 0, { map: bt }), 5, 4.5, -58); S.add(sch, mesh(new T.BoxGeometry(48, .6, 9), std(0x6a6f78, .8), 5, 9.3, -58));
  S.add(mesh(new T.BoxGeometry(150, 1.2, 1.5), std(0x2f6a2c, 1), 5, .6, 45, false), mesh(new T.BoxGeometry(150, 1.2, 1.5), std(0x2f6a2c, 1), 5, .6, -49, false));

  /* ---- the 10 m x 10 m plot: pegs, tape and axis labels ---- */
  const tapeM = new T.MeshStandardMaterial({ color: C(0xffd23a), roughness: .5 });
  const tape = (x0, z0, x1, z1) => { const L2 = Math.hypot(x1 - x0, z1 - z0); const m = mesh(new T.BoxGeometry(L2, .012, .05), tapeM, (x0 + x1) / 2, .012, (z0 + z1) / 2, false); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); S.add(m); };
  tape(0, 0, AREA, 0); tape(AREA, 0, AREA, AREA); tape(AREA, AREA, 0, AREA); tape(0, AREA, 0, 0);
  for (const [x, z] of [[0, 0], [AREA, 0], [AREA, AREA], [0, AREA]]) S.add(mesh(new T.CylinderGeometry(.05, .05, .55, 10), std(0xe8452c, .5), x, .27, z), mesh(new T.ConeGeometry(.07, .12, 10), std(0xe8452c, .5), x, .58, z));
  const lab = (txt, x, z) => { const t = canvasTex(128, 64, (g, w, h) => { g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.roundRect ? g.roundRect(8, 8, w - 16, h - 16, 14) : g.rect(8, 8, w - 16, h - 16); g.fill(); g.fillStyle = "#1c3a1a"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 2); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(.9, .45, 1); s.position.set(x, .5, z); s.renderOrder = 5; S.add(s); };
  for (let i = 0; i <= AREA; i += 2) { lab(String(i), i, -.7); if (i > 0) lab(String(i), -.75, i); }

  /* ---- daisies as instanced petals + yellow centres ---- */
  const MAXD = 700;
  const petalGeo = new T.CircleGeometry(.065, 14); petalGeo.rotateX(-Math.PI / 2);
  const petals = new T.InstancedMesh(petalGeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6, side: T.DoubleSide }), MAXD);
  const ctrGeo = new T.CircleGeometry(.026, 10); ctrGeo.rotateX(-Math.PI / 2);
  const ctrs = new T.InstancedMesh(ctrGeo, new T.MeshBasicMaterial({ color: 0xf5c518, toneMapped: false }), MAXD);
  petals.castShadow = false; S.add(petals, ctrs);
  const stems = new T.InstancedMesh(new T.CylinderGeometry(.004, .004, .07, 4), new T.MeshStandardMaterial({ color: 0x3c7f2e }), MAXD); S.add(stems);
  const dm = new T.Object3D(), white = new T.Color(1, 1, 1), hot = new T.Color(1, .55, .15);
  let loc = "A", hiQ = null;
  function paint() {
    const a = gen(loc); petals.count = ctrs.count = stems.count = a.length;
    a.forEach((p, i) => {
      dm.position.set(p[0], .07, p[1]); dm.rotation.set(.12 * Math.sin(p[3]), p[3], .12 * Math.cos(p[3])); dm.scale.setScalar(p[2]); dm.updateMatrix();
      petals.setMatrixAt(i, dm.matrix); dm.position.y = .075; dm.updateMatrix(); ctrs.setMatrixAt(i, dm.matrix);
      dm.position.y = .035; dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); stems.setMatrixAt(i, dm.matrix);
      const inside = hiQ && p[0] >= hiQ[0] && p[0] < hiQ[0] + 1 && p[1] >= hiQ[1] && p[1] < hiQ[1] + 1;
      petals.setColorAt(i, inside ? hot : white);
    });
    petals.instanceMatrix.needsUpdate = ctrs.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true; if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  }

  /* ---- trees that shade location B (and a small bush in A so both look lived-in) ---- */
  const trees = new T.Group(); S.add(trees);
  const tree = (x, z, s) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new T.CylinderGeometry(.35, .5, 5, 12), std(0x6b4a2d, .95, 0, { map: noiseTex("#6b4a2d", .2, 2500, [2, 4], 256, 3) }), 0, 2.5, 0));
    for (let i = 0; i < 6; i++) g.add(mesh(new T.SphereGeometry(2.1 - i * .06, 18, 14), std(i % 2 ? 0x2f7d34 : 0x3f9440, .9), (r() - .5) * 2.4, 5.4 + r() * 2.2, (r() - .5) * 2.4));
    trees.add(g); };
  tree(1.5, -4.5, .95); tree(6, -6.5, 1.05); tree(10.5, -4, .9); tree(13.5, 3, .9); tree(-3.5, 2.5, .9); tree(-4, 9, .85);
  const shadeBlob = mesh(new T.CircleGeometry(9, 36), new T.MeshBasicMaterial({ color: 0x0b2a10, transparent: true, opacity: 0, depthWrite: false }), 5, .03, 4.5, false); shadeBlob.rotation.x = -Math.PI / 2; S.add(shadeBlob);
  const sunL = st.sun || null;

  /* ---- the 1 m quadrat: red and white frame with a 10 x 10 grid of fine wires ---- */
  const Q = new T.Group(); S.add(Q); Q.visible = false;
  const fr = [std(0xd8232a, .35, .1), std(0xffffff, .35, .1)];
  [[.5, 0, 1.06, .05], [.5, 1, 1.06, .05], [0, .5, .05, 1.06], [1, .5, .05, 1.06]].forEach((s, i) => Q.add(mesh(new T.BoxGeometry(s[2], .045, s[3]), fr[i % 2], s[0], .03, s[1])));
  const pts = []; for (let i = 1; i < 10; i++) { pts.push(i / 10, .05, 0, i / 10, .05, 1, 0, .05, i / 10, 1, .05, i / 10); }
  const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  Q.add(new T.LineSegments(gg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })));
  const qfloor = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xfff4a0, transparent: true, opacity: .0, depthWrite: false }), .5, .06, .5, false); qfloor.rotation.x = -Math.PI / 2; Q.add(qfloor);
  const A = { x: 0, y: 0, tx: 0, ty: 0, drop: 0, glow: 0 };

  st.onFrame.push((dt, t) => {
    const calm = reduced(), k = Math.min(1, dt * (calm ? 40 : 5));
    A.x += (A.tx - A.x) * k; A.y += (A.ty - A.y) * k;
    Q.position.set(A.x, A.drop * (calm ? 0 : Math.max(0, A.drop)), A.y);
    A.drop = Math.max(0, A.drop - dt * 3);
    qfloor.material.opacity = A.glow * (.14 + .06 * Math.sin(t * 4)); A.glow = Math.max(0, A.glow - dt * .15);
  });
  paint();
  function shade(on) { shadeBlob.material.opacity = on ? .42 : 0; trees.visible = true; }
  shade(false);

  return {
    st,
    setLoc(l) { loc = l; hiQ = null; Q.visible = false; shade(!!LOC[l].shade); paint(); st.flyTo(ZONES.whole); },
    place(x, y, show) { A.x = A.tx = x; A.y = A.ty = y; A.tx = x; A.ty = y; A.drop = .8; A.glow = 1; Q.visible = true; hiQ = show ? [x, y] : null; paint(); st.punch(.97); },
    highlight(x, y) { hiQ = [x, y]; paint(); },
    clearQ() { hiQ = null; Q.visible = false; paint(); },
    zone(z) {
      if (z === "quad") st.flyTo({ theta: .25, phi: .85, dist: 3.4, target: [A.tx + .5, 0, A.ty + .5] });
      else st.flyTo(ZONES[z] || ZONES.whole);
    },
    burst(hex) { st.burst(new T.Vector3(A.tx + .5, .4, A.ty + .5), hex, 20, 1.6, .06); },
    dispose() { st.dispose(); },
  };
}
