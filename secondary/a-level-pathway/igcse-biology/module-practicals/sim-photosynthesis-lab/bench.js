/* Photosynthesis Lab: the 3D practical bench (orbitable). Two stations:
   LEFT  the starch-test line: potted plant, beaker of boiling water on a hot plate, boiling tube of ethanol, white tile, iodine;
   RIGHT the pondweed rate bench: Elodea in a beaker water bath, a lamp on a metre rule, thermometer, NaHCO3.
   Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=2";

export const ZONES = {
  starch: { theta: -.2, phi: .95, dist: 4.4, target: [-2.2, .5, .3] },
  weed: { theta: .15, phi: .98, dist: 4.4, target: [2.1, .6, .1] },
  whole: { theta: 0, phi: .85, dist: 10, target: [0, .5, .1] },
};
export const DISTS = [10, 20, 30, 40, 50];
export const CONDS = ["light", "dark", "stencil", "vari", "soda"];

/* where the leaf can be: plant stem, hot-water beaker, ethanol tube, tile */
const SPOT = {
  plant: [-3.75, 1.15, .1, .5], boil: [-2.75, .8, .25, 0], tube: [-2.1, .75, .25, 0], rinse: [-2.1, .5, .75, 0], tile: [-1.45, .09, .65, -Math.PI / 2],
};

/* ---- leaf painter: the whole story of the starch test is on this canvas ---- */
function leafPath(g, w, h, k = 1) {
  const cx = w / 2, cy = h / 2;
  g.beginPath();
  g.moveTo(cx - (w / 2 - 10) * k, cy);
  g.bezierCurveTo(cx - w * .3 * k, cy - h * .56 * k, cx + w * .22 * k, cy - h * .5 * k, cx + (w / 2 - 6) * k, cy);
  g.bezierCurveTo(cx + w * .22 * k, cy + h * .5 * k, cx - w * .3 * k, cy + h * .56 * k, cx - (w / 2 - 10) * k, cy);
  g.closePath();
}
function starPath(g, w, h) {
  const cx = w * .5, cy = h * .5; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * .12 : h * .34; const x = cx + Math.cos(a) * r * 1.25, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath();
}
export function paintLeaf(g, w, h, cond, stage) {
  g.clearRect(0, 0, w, h);
  g.save(); leafPath(g, w, h); g.clip();
  const vari = cond === "vari";
  /* base colour of the whole blade and of the inner green area (variegated only) */
  const base = { green: vari ? "#f1efdd" : "#3f9a3a", soft: vari ? "#e7e1bd" : "#2f6e2b", pale: "#efeab8", iodine: "#efeab8" }[stage];
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const inner = (fill) => { g.save(); leafPath(g, w, h, .6); g.fillStyle = fill; g.fill(); g.restore(); };
  if (vari && stage !== "pale" && stage !== "iodine") inner(stage === "green" ? "#3f9a3a" : "#2f6e2b");
  /* iodine pattern */
  if (stage === "iodine") {
    const blue = "#1b1245", brown = "#c98a35";
    g.fillStyle = brown; g.fillRect(0, 0, w, h);
    if (cond === "light") { g.fillStyle = blue; g.fillRect(0, 0, w, h); }
    if (cond === "vari") inner(blue);
    if (cond === "stencil") { g.fillStyle = blue; starPath(g, w, h); g.fill(); }
    g.globalAlpha = .25; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "#fff" : "#000"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1;
  }
  /* veins */
  g.strokeStyle = stage === "green" ? "rgba(255,255,255,.35)" : stage === "iodine" ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.28)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(8, h / 2); g.lineTo(w - 8, h / 2); g.stroke(); g.lineWidth = 1.5;
  for (let i = 1; i < 7; i++) { const x = 20 + i * (w - 60) / 7; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 36, h / 2 + s * h * .38); g.stroke(); }); }
  g.restore();
  /* foil wrap before the test: a stencil with a star window, or fully covered */
  if (stage === "green" && (cond === "stencil" || cond === "dark")) {
    g.save(); leafPath(g, w, h, 1.04); g.clip();
    g.fillStyle = "#c9ced3"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.lineTo(Math.random() * w, h); g.stroke(); }
    if (cond === "stencil") { g.globalCompositeOperation = "destination-out"; starPath(g, w, h); g.fill(); g.globalCompositeOperation = "source-over"; g.strokeStyle = "#8d949b"; g.lineWidth = 3; starPath(g, w, h); g.stroke(); }
    g.restore();
  }
  g.save(); leafPath(g, w, h); g.strokeStyle = stage === "iodine" ? "rgba(60,30,0,.55)" : "rgba(10,50,10,.5)"; g.lineWidth = 2.5; g.stroke(); g.restore();
}

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 7, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 15, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .06 });
  if (!st) return null;
  const S = st.scene, r = rng(5);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2d3a"); gr.addColorStop(1, "#4e6170"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2c3d4a), 14, 34);
  S.add(mesh(new T.BoxGeometry(10.8, .16, 3.2), std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) }), 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(10.8, 1.6, 3), std(0x2f4150, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9c4c9"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  S.add(mesh(new T.PlaneGeometry(10.8, 3.4), std(0xffffff, .5, 0, { map: tiles }), 0, 1.7, -1.5));
  const poster = canvasTex(640, 400, (g, w, h) => {
    g.fillStyle = "#0f2a3c"; g.fillRect(0, 0, w, h); g.fillStyle = "#7dffb4"; g.font = "bold 36px Arial"; g.textAlign = "center"; g.fillText("PHOTOSYNTHESIS", w / 2, 54);
    g.fillStyle = "#e8f4fb"; g.font = "26px Arial"; g.fillText("carbon dioxide + water", w / 2, 120); g.fillText("→  glucose + oxygen", w / 2, 156);
    g.fillStyle = "#ffd75e"; g.font = "bold 25px Arial"; g.fillText("needs LIGHT and CHLOROPHYLL", w / 2, 222);
    g.fillStyle = "#9db4c4"; g.font = "22px Arial"; g.fillText("starch test: iodine goes blue-black", w / 2, 290); g.fillText("rate: count the bubbles of oxygen", w / 2, 330);
  });
  S.add(mesh(new T.BoxGeometry(2.1, 1.35, .05), std(0x1b2a34, .5), .1, 1.5, -1.46), mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: poster, toneMapped: false }), .1, 1.5, -1.43, false));

  /* ---------- LEFT: plant, hot-water beaker + flame, ethanol tube, tile, iodine ---------- */
  const pot = new T.Group(); pot.position.set(-3.95, 0, .1);
  pot.add(mesh(new T.CylinderGeometry(.3, .22, .42, 24), std(0xb5623a, .8), 0, .21, 0), mesh(new T.CylinderGeometry(.27, .27, .03, 24), std(0x3c2a1c, 1), 0, .42, 0), mesh(new T.CylinderGeometry(.018, .022, .7, 8), std(0x3b7d2e, .8), 0, .78, 0));
  S.add(pot);
  /* leaf */
  const LW = 256, LH = 176, lc = document.createElement("canvas"); lc.width = LW; lc.height = LH; const lg = lc.getContext("2d");
  const ltex = new T.CanvasTexture(lc); ltex.encoding = T.sRGBEncoding; ltex.anisotropy = 4;
  const leaf = new T.Mesh(new T.PlaneGeometry(.95, .65), new T.MeshStandardMaterial({ map: ltex, transparent: true, alphaTest: .15, side: T.DoubleSide, roughness: .6 }));
  leaf.castShadow = true; S.add(leaf);
  let curCond = "light", curStage = "green";
  const setLeaf = () => { paintLeaf(lg, LW, LH, curCond, curStage); ltex.needsUpdate = true; };
  function leafTo(where, dur = .7) {
    const s = SPOT[where]; st.tween(leaf.position, { x: s[0], y: s[1], z: s[2] }, dur);
    st.tween(leaf.rotation, { x: where === "tile" ? -Math.PI / 2 : 0, y: 0, z: where === "plant" ? .5 : 0 }, dur);
  }
  leaf.position.set(...SPOT.plant); leaf.rotation.z = .5; setLeaf();
  /* tile + iodine bottle */
  S.add(mesh(new T.BoxGeometry(1.2, .06, .9), std(0xf3f3ee, .35), -1.45, .03, .65));
  const bot = new T.Group(); bot.position.set(-.75, 0, .8);
  bot.add(mesh(new T.CylinderGeometry(.11, .11, .26, 20), new T.MeshPhysicalMaterial({ color: C(0x8a4a10), transparent: true, opacity: .85, roughness: .1, clearcoat: 1 }), 0, .13, 0), mesh(new T.CylinderGeometry(.04, .06, .08, 14), std(0x222222, .5), 0, .3, 0), mesh(new T.SphereGeometry(.05, 14, 10), std(0x111111, .8), 0, .4, 0));
  S.add(bot);
  const drop = mesh(new T.SphereGeometry(.035, 12, 10), new T.MeshPhysicalMaterial({ color: C(0x6b3510), roughness: .1, clearcoat: 1 }), -1.45, 1.1, .65, false); drop.visible = false; S.add(drop);
  /* hot plate + beaker of boiling water + ethanol boiling tube */
  S.add(mesh(new T.CylinderGeometry(.5, .52, .1, 30), std(0x20262e, .4, .6), -2.55, .05, .25));
  const bw = mesh(new T.CylinderGeometry(.44, .42, .72, 36, 1, true), glassMat(0xffffff, .28), -2.55, .46, .25, false); S.add(bw);
  const water = mesh(new T.CylinderGeometry(.42, .4, .55, 36), new T.MeshPhysicalMaterial({ color: C(0xcfeaf7), transparent: true, opacity: .45, roughness: .05, depthWrite: false }), -2.55, .38, .25, false); S.add(water);
  const eth = new T.Group(); eth.position.set(-2.4, .24, .3);
  eth.add(mesh(new T.CylinderGeometry(.09, .09, .62, 24, 1, true), glassMat(0xffffff, .24), 0, .34, 0, false), mesh(new T.SphereGeometry(.09, 20, 10, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xffffff, .24), 0, .03, 0, false));
  const ethLiq = mesh(new T.CylinderGeometry(.08, .08, .36, 20), new T.MeshPhysicalMaterial({ color: C(0xe8f4d0), transparent: true, opacity: .5, roughness: .1, depthWrite: false }), 0, .2, 0, false); eth.add(ethLiq); S.add(eth);
  const flameGrp = new T.Group(); flameGrp.position.set(-3.25, .12, .25);
  flameGrp.add(mesh(new T.CylinderGeometry(.04, .06, .3, 12), std(0x777b80, .4, .8), 0, .15, 0), mesh(new T.ConeGeometry(.06, .3, 12), new T.MeshBasicMaterial({ color: 0x59a0ff, transparent: true, opacity: .8 }), 0, .45, 0, false), mesh(new T.ConeGeometry(.035, .2, 12), new T.MeshBasicMaterial({ color: 0xfff2b0 }), 0, .4, 0, false));
  S.add(flameGrp); const flame = flameGrp.children[1], flameIn = flameGrp.children[2];
  const warn = canvasTex(256, 64, (c, w, h) => { c.fillStyle = "#c22"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 28px Arial"; c.textAlign = "center"; c.fillText("FLAMMABLE: ethanol", w / 2, 42); });
  S.add(mesh(new T.PlaneGeometry(.7, .17), new T.MeshBasicMaterial({ map: warn, toneMapped: false }), -2.1, 1.25, .3, false));
  /* steam */
  const NS = 40, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { sp[i * 3] = -2.55 + (r() - .5) * .6; sp[i * 3 + 1] = .7 + r() * .6; sp[i * 3 + 2] = .25 + (r() - .5) * .6; }
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); const steam = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: .09, map: null, transparent: true, opacity: .35, depthWrite: false })); S.add(steam);
  /* floating status label over the plant */
  const lab = document.createElement("canvas"); lab.width = 384; lab.height = 80; const ltx = new T.CanvasTexture(lab); ltx.encoding = T.sRGBEncoding;
  function setLabel(txt) { const g = lab.getContext("2d"); g.clearRect(0, 0, 384, 80); if (txt) { g.fillStyle = "rgba(10,28,40,.9)"; g.fillRect(0, 0, 384, 80); g.strokeStyle = "#ffd75e"; g.lineWidth = 4; g.strokeRect(2, 2, 380, 76); g.fillStyle = "#ffd75e"; g.font = "bold 26px Arial"; g.textAlign = "center"; const w = txt.split("|"); w.forEach((l, i) => g.fillText(l, 192, w.length > 1 ? 34 + i * 30 : 50)); } ltx.needsUpdate = true; labelM.visible = !!txt; }
  const labelM = mesh(new T.PlaneGeometry(.95, .2), new T.MeshBasicMaterial({ map: ltx, transparent: true, toneMapped: false }), -3.95, 1.72, .12, false); labelM.visible = false; S.add(labelM);
  /* soda-lime flask prop (only for the CO2 test) */
  const flask = new T.Group(); flask.position.set(-3.4, 0, .6);
  flask.add(mesh(new T.ConeGeometry(.3, .55, 28, 1, true), glassMat(0xffffff, .26), 0, .28, 0, false), mesh(new T.CylinderGeometry(.09, .09, .25, 20, 1, true), glassMat(0xffffff, .26), 0, .67, 0, false));
  flask.add(mesh(new T.CylinderGeometry(.2, .26, .08, 20), std(0xe8e8f0, .9), 0, .06, 0));
  flask.visible = false; S.add(flask);

  /* ---------- RIGHT: pondweed rate bench ---------- */
  S.add(mesh(new T.BoxGeometry(3.6, .04, .24), std(0xd9c27a, .6), 2.76, .02, .95));  /* metre rule */
  const rule = canvasTex(1024, 64, (g, w, h) => { g.fillStyle = "#e8d48a"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "bold 28px Arial"; g.textAlign = "center"; for (let i = 0; i <= 5; i++) { const x = 34 + i * ((w - 68) / 5); g.fillRect(x - 1.5, 0, 3, 26); g.fillText(String(i * 10), x, 54); } });
  const ruleM = mesh(new T.PlaneGeometry(3.6, .24), new T.MeshBasicMaterial({ map: rule, toneMapped: false }), 2.76, .045, .95, false); ruleM.rotation.x = -Math.PI / 2; S.add(ruleM);
  const X0 = 1.2, XP = .0672;  /* x of the 0 cm mark on the rule, and x per cm */
  const beaker = new T.Group(); beaker.position.set(X0, 0, .1);
  beaker.add(mesh(new T.CylinderGeometry(.55, .52, .9, 40, 1, true), glassMat(0xffffff, .26), 0, .45, 0, false), mesh(new T.CylinderGeometry(.52, .52, .02, 40), glassMat(0xffffff, .4), 0, .01, 0, false));
  beaker.add(mesh(new T.CylinderGeometry(.53, .5, .72, 40), new T.MeshPhysicalMaterial({ color: C(0xcdeaf5), transparent: true, opacity: .4, roughness: .05, depthWrite: false }), 0, .38, 0, false));
  beaker.add(mesh(new T.CylinderGeometry(.14, .14, .78, 24, 1, true), glassMat(0xffffff, .3), 0, .52, 0, false));      /* boiling tube */
  /* Elodea sprig */
  const weedMat = new T.MeshStandardMaterial({ color: C(0x3c8f3f), roughness: .7 });
  const weed = new T.Group(); weed.position.set(0, .22, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; const lf = mesh(new T.ConeGeometry(.025, .22, 6), weedMat, Math.cos(a) * .045, i * .045, Math.sin(a) * .045, false); lf.rotation.z = Math.cos(a) * .9; lf.rotation.x = -Math.sin(a) * .9; weed.add(lf); }
  weed.add(mesh(new T.CylinderGeometry(.008, .008, .5, 6), weedMat, 0, .24, 0, false)); beaker.add(weed);
  const therm = mesh(new T.CylinderGeometry(.012, .012, .95, 8), new T.MeshStandardMaterial({ color: C(0xff3030), roughness: .3 }), .36, .6, .1, false); beaker.add(therm);
  S.add(beaker);
  /* label for the beaker */
  const tdc = document.createElement("canvas"); tdc.width = 192; tdc.height = 96; const tdt = new T.CanvasTexture(tdc); tdt.encoding = T.sRGBEncoding;
  function thermo(txt) { const g = tdc.getContext("2d"); g.fillStyle = "#0b1410"; g.fillRect(0, 0, 192, 96); g.fillStyle = "#7dffb4"; g.font = "bold 44px monospace"; g.textAlign = "center"; g.fillText(txt, 96, 62); tdt.needsUpdate = true; }
  thermo("25 °C"); S.add(mesh(new T.PlaneGeometry(.42, .21), new T.MeshBasicMaterial({ map: tdt, toneMapped: false }), 2.1, .55, .55, false));
  /* NaHCO3 pot */
  const nb = new T.Group(); nb.position.set(3.95, 0, .55); nb.add(mesh(new T.CylinderGeometry(.18, .18, .3, 20), std(0xf4f4f0, .6), 0, .15, 0)); nb.add(mesh(new T.CylinderGeometry(.19, .19, .05, 20), std(0x2a5ba8, .5), 0, .33, 0)); S.add(nb);
  const nl = canvasTex(160, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText("NaHCO₃", w / 2, 42); });
  S.add(mesh(new T.PlaneGeometry(.3, .12), new T.MeshBasicMaterial({ map: nl, toneMapped: false }), 3.95, .15, .74, false));
  /* lamp on the rule */
  const lamp = new T.Group(); lamp.position.set(X0 + 20 * XP, 0, .95);
  lamp.add(mesh(new T.BoxGeometry(.4, .06, .4), std(0x20262e, .4), 0, .03, 0), mesh(new T.CylinderGeometry(.025, .025, .8, 10), std(0x777b80, .3, .8), 0, .43, 0));
  const head = new T.Group(); head.position.set(0, .86, 0); head.rotation.y = Math.PI / 2 + 0;
  head.add(mesh(new T.CylinderGeometry(.18, .26, .34, 24, 1, true), std(0x2d3238, .4, .5), 0, 0, 0), mesh(new T.SphereGeometry(.13, 18, 14), new T.MeshBasicMaterial({ color: 0xfff4c0 }), 0, -.02, 0, false));
  head.children[0].rotation.z = Math.PI / 2; head.children[1].position.set(-.08, 0, 0); lamp.add(head); S.add(lamp);
  const lampLight = new T.PointLight(C(0xfff0c8), 1.1, 5, 2); lampLight.position.set(-.1, .86, 0); lamp.add(lampLight);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,244,190,.9)"); gr.addColorStop(1, "rgba(255,244,190,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(.9, .9, 1); halo.position.set(-.1, .86, 0); lamp.add(halo);
  /* bubbles */
  const bubGeo = new T.SphereGeometry(.03, 10, 8), bubMat = new T.MeshPhysicalMaterial({ color: C(0xffffff), transparent: true, opacity: .75, roughness: 0, clearcoat: 1 }), bubs = [];
  function bubble() { const b = new T.Mesh(bubGeo, bubMat); b.position.set(beaker.position.x + .0, .78, beaker.position.z + .0); b.userData = { v: .55 + Math.random() * .25, w: Math.random() * 6 }; S.add(b); bubs.push(b); st.burst(new T.Vector3(beaker.position.x, .95, beaker.position.z), 0xbfeaff, 5, .6, .05); }
  /* dust motes */
  const NM = 90, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 10; mp[i * 3 + 1] = r() * 2.6; mp[i * 3 + 2] = (r() - .5) * 2.6; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); S.add(new T.Points(mg, new T.PointsMaterial({ color: 0xfff3d6, size: .02, transparent: true, opacity: .5, depthWrite: false })));
  let flameOn = true, boiling = true;
  st.onFrame.push((dt, t) => {
    if (!reduced()) { for (let i = 0; i < NM; i++) { mp[i * 3 + 1] += dt * .03; if (mp[i * 3 + 1] > 2.6) mp[i * 3 + 1] = 0; } mg.attributes.position.needsUpdate = true; }
    if (boiling) { for (let i = 0; i < NS; i++) { sp[i * 3 + 1] += dt * .35; sp[i * 3] += Math.sin(t * 2 + i) * dt * .02; if (sp[i * 3 + 1] > 1.5) { sp[i * 3 + 1] = .75; sp[i * 3] = -2.55 + (r() - .5) * .6; } } sg.attributes.position.needsUpdate = true; }
    flame.visible = flameIn.visible = flameOn; if (flameOn) { const f = 1 + Math.sin(t * 22) * .07; flame.scale.set(1, f, 1); flameIn.scale.set(1, f, 1); }
    steam.visible = boiling;
    for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i]; b.position.y += b.userData.v * dt; b.position.x += Math.sin(t * 5 + b.userData.w) * dt * .03; if (b.position.y > 1.5) { S.remove(b); bubs.splice(i, 1); } }
    if (weed.userData.sway) weed.rotation.z = Math.sin(t * 1.5) * .03;
  });
  let dropTok = 0;
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    /* starch line */
    setLeaf(cond, stage) { curCond = cond; curStage = stage; setLeaf(); flask.visible = cond === "soda"; setLabel({ light: "", dark: "Leaf kept in the dark|(wrapped in foil)", stencil: "Foil stencil|(only the star was lit)", vari: "Variegated leaf|(white edges, no chlorophyll)", soda: "Leaf in a flask|of SODA LIME (no CO₂)" }[cond] || ""); },
    stage(stage) { curStage = stage; setLeaf(); },
    leafTo, leafHome() { leafTo("plant", .4); },
    flame(on) { flameOn = on; }, boiling(on) { boiling = on; },
    ethanolColour(hex) { st.tween(ethLiq.material.color, { r: C(hex).r, g: C(hex).g, b: C(hex).b }, 1.2); },
    boilBurst() { st.burst(new T.Vector3(-2.55, .85, .25), 0xffffff, 24, 1.4, .09); },
    fire() { st.burst(new T.Vector3(-2.2, .8, .3), 0xff7a2a, 36, 2.4, .12); st.punch(.9); },
    iodine(done) {
      const tok = ++dropTok; drop.visible = true; drop.position.set(-1.45, 1.1, .65);
      st.tween(drop.position, { y: .2 }, .5, { done: () => { drop.visible = false; st.burst(new T.Vector3(-1.45, .15, .65), 0x6b3510, 16, 1, .07); } });
      setTimeout(() => { if (tok === dropTok) { drop.visible = false; done && done(); } }, 650);
    },
    /* pondweed bench */
    lampTo(d) { st.tween(lamp.position, { x: X0 + d * XP }, .6); lampLight.intensity = 0.4 + 1.6 * Math.min(1, 100 / (d * d) * 1.2); halo.material.opacity = Math.min(1, .35 + 28 / d); },
    bubble, thermo(c) { thermo(c + " °C"); },
    weedOn(on) { weed.userData.sway = on; },
    burst(where, colour) { const p = { starch: [-1.6, .5, .6], weed: [1.4, .8, .1] }[where] || [0, 1, 0]; st.burst(new T.Vector3(...p), colour, 26, 2, .07); st.punch(.92); },
    dispose() { st.dispose(); },
  };
}
