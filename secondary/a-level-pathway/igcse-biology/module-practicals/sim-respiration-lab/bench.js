/* Respiration Lab: the 3D potting shed at dusk (orbitable). A wooden workbench under a lantern, a window onto a dusk garden,
   a big indicator tube on the left and a Dewar (vacuum) flask on the right. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  tube: { theta: -.2, phi: 1.12, dist: 4.6, target: [-1.2, 1.6, 0] },
  flask: { theta: .2, phi: 1.12, dist: 4.6, target: [1.3, 1.5, 0] },
  whole: { theta: 0, phi: 1.08, dist: 8.2, target: [0, 1.6, 0] },
};
export const COL = { red: 0xd22b45, orange: 0xf08432, yellow: 0xf4d23a, purple: 0x8a3b9e };

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.05, shadowRange: 7, sunPos: [-4, 6, 5], envTop: "#6f86b8", limits: { minDist: 1.6, maxDist: 12, minPhi: .35, maxPhi: 1.45 }, fitAspect: 1.55, swayAmp: .04 });
  if (!st) return null;
  const S = st.scene, r = rng(21);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1c2447"); gr.addColorStop(1, "#4a3a4e"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2a2438), 11, 26);
  const plank = (c, rep, seed) => noiseTex(c, .18, 4000, rep, 256, seed);
  /* floor, back and side walls: dark timber planks */
  S.add(mesh(new T.BoxGeometry(10.5, .2, 4), std(0x4a3524, .8, .05, { map: plank("#4a3524", [4, 1.4], 3) }), 0, -.1, .3));
  S.add(mesh(new T.BoxGeometry(10.5, 3.6, .15), std(0x6b4a30, .85, .05, { map: plank("#6b4a30", [6, 2], 5) }), 0, 1.7, -1.7));
  S.add(mesh(new T.BoxGeometry(.15, 3.6, 4), std(0x5e4129, .85, .05, { map: plank("#5e4129", [2, 2], 7) }), -5.2, 1.7, .3), mesh(new T.BoxGeometry(.15, 3.6, 4), std(0x5e4129, .85, .05, { map: plank("#5e4129", [2, 2], 8) }), 5.2, 1.7, .3));
  /* workbench */
  S.add(mesh(new T.BoxGeometry(8.6, .16, 1.7), std(0x8a5e34, .55, .05, { map: plank("#8a5e34", [5, 1], 11) }), 0, .78, -.35), mesh(new T.BoxGeometry(.16, .78, 1.5), std(0x5a3c22, .8), -4.1, .39, -.35), mesh(new T.BoxGeometry(.16, .78, 1.5), std(0x5a3c22, .8), 4.1, .39, -.35), mesh(new T.BoxGeometry(8.2, .1, .1), std(0x5a3c22, .8), 0, .25, -.9));
  /* window to a dusk garden */
  const win = canvasTex(512, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#27316a"); gr.addColorStop(.55, "#d9788a"); gr.addColorStop(.8, "#f4b269"); gr.addColorStop(1, "#2b4a2f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#16301c"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + i * 60, h - 20, 50, 34 + (i % 3) * 12, 0, 0, 6.3); g.fill(); } g.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 26; i++) g.fillRect(r() * w, r() * h * .4, 2, 2); });
  S.add(mesh(new T.PlaneGeometry(2.4, 1.8), new T.MeshBasicMaterial({ map: win, toneMapped: false }), -2.4, 2.1, -1.6, false));
  for (const [x, y, w, h] of [[-2.4, 2.1, 2.55, .09], [-2.4, 3.03, 2.55, .1], [-2.4, 1.17, 2.55, .1], [-1.2, 2.1, .09, 1.9], [-3.6, 2.1, .09, 1.9], [-2.4, 2.1, .06, 1.8]]) S.add(mesh(new T.BoxGeometry(w, h, .1), std(0x3a2616, .8), x, y, -1.56));
  /* shelf with jars and a pegboard of tools */
  S.add(mesh(new T.BoxGeometry(3.2, .08, .5), std(0x6b4a30, .8), 2.6, 2.2, -1.4));
  const jarCols = [0xb86a3a, 0x7aa65a, 0xd8b04a, 0x6a8fbf];
  for (let i = 0; i < 4; i++) S.add(mesh(new T.CylinderGeometry(.17, .17, .38, 18), glassMat(jarCols[i], .55), 1.7 + i * .6, 2.43, -1.4, false), mesh(new T.CylinderGeometry(.17, .17, .1, 18), std(0x3a2616, .7), 1.7 + i * .6, 2.67, -1.4));
  const peg = canvasTex(384, 256, (g, w, h) => { g.fillStyle = "#7a5632"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a2616"; for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); } g.strokeStyle = "#c9ccd1"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(60, 40); g.lineTo(60, 190); g.stroke(); g.beginPath(); g.moveTo(130, 60); g.lineTo(190, 60); g.lineTo(190, 200); g.stroke(); g.fillStyle = "#c33"; g.fillRect(250, 50, 60, 20); g.fillRect(260, 70, 40, 130); });
  S.add(mesh(new T.PlaneGeometry(1.6, 1.07), new T.MeshBasicMaterial({ map: peg, toneMapped: false }), 4.2, 1.6, -1.6, false));
  /* hanging lantern: the warm key light */
  const lan = new T.Group(); lan.position.set(0, 2.9, -.2);
  lan.add(mesh(new T.CylinderGeometry(.02, .02, .8, 8), std(0x222222), 0, .55, 0), mesh(new T.CylinderGeometry(.16, .2, .36, 14), new T.MeshStandardMaterial({ color: C(0xffd48a), emissive: C(0xffb45a), emissiveIntensity: 1.4, roughness: .4 }), 0, 0, 0, false), mesh(new T.ConeGeometry(.28, .2, 14), std(0x2a2a2a, .5, .6), 0, .26, 0));
  const warm = new T.PointLight(C(0xffb866), 1.6, 9, 1.6); warm.position.set(0, -.1, 0); warm.castShadow = true; warm.shadow.mapSize.set(1024, 1024); lan.add(warm); S.add(lan);
  const lg = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,190,100,.9)"); gr.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); lg.scale.set(1.8, 1.8, 1); lan.add(lg);

  /* ---------- indicator tube (left) ---------- */
  const X1 = -1.3, Y0 = .86;
  const stand = new T.Group(); stand.position.set(X1, Y0, 0); S.add(stand);
  stand.add(mesh(new T.BoxGeometry(1.1, .06, .6), std(0x2f353b, .5, .5), 0, .03, 0), mesh(new T.CylinderGeometry(.03, .03, 1.9, 10), std(0x9aa0a6, .3, .85), .45, .95, 0), mesh(new T.BoxGeometry(.5, .05, .1), std(0x9aa0a6, .3, .85), .22, 1.4, 0));
  const tubeG = new T.Group(); tubeG.position.set(0, .06, 0); stand.add(tubeG);
  tubeG.add(mesh(new T.CylinderGeometry(.2, .2, 1.5, 28, 1, true), glassMat(0xeaf8ff, .4), 0, .8, 0, false), mesh(new T.SphereGeometry(.2, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xeaf8ff, .4), 0, .05, 0, false));
  const liq = mesh(new T.CylinderGeometry(.185, .185, 1, 28), new T.MeshPhysicalMaterial({ color: C(COL.red), transparent: true, opacity: .82, roughness: .1, depthWrite: false }), 0, .3, 0, false); liq.scale.y = .01; liq.visible = false; tubeG.add(liq);
  const gauze = mesh(new T.CylinderGeometry(.19, .19, .02, 24), new T.MeshStandardMaterial({ color: C(0xd9d6c8), roughness: 1, wireframe: false, transparent: true, opacity: .85 }), 0, .78, 0, false); gauze.visible = false; tubeG.add(gauze);
  const bung = mesh(new T.CylinderGeometry(.19, .15, .2, 20), std(0xb07a52, .9), 0, 1.58, 0); bung.visible = false; tubeG.add(bung);
  const seedG = new T.Group(); tubeG.add(seedG);
  let seedMat = "germ";
  function seeds(kind, yBase) {
    seedG.clear(); seedMat = kind; const col = kind === "beads" ? 0x9ad8ff : kind === "boiled" ? 0xcfd8a0 : 0x8fbf4a;
    for (let i = 0; i < 10; i++) { const m = kind === "beads" ? new T.MeshPhysicalMaterial({ color: C(col), roughness: .05, transmission: .3, transparent: true, opacity: .85 }) : new T.MeshStandardMaterial({ color: C(col), roughness: .7 });
      const s = mesh(new T.SphereGeometry(.07, 12, 10), m, (r() - .5) * .22, yBase + .06 + Math.floor(i / 5) * .12, (r() - .5) * .22, false); s.scale.set(1, kind === "germ" ? 1.25 : 1, 1); seedG.add(s);
      if (kind === "germ") { const tail = mesh(new T.CylinderGeometry(.01, .01, .12, 6), std(0xf2e8b0, .8), s.position.x + .04, s.position.y - .05, s.position.z, false); tail.rotation.z = .6; seedG.add(tail); } }
  }
  const NB = 30, bp = new Float32Array(NB * 3); for (let i = 0; i < NB; i++) bp[i * 3 + 1] = -9;
  const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.BufferAttribute(bp, 3)); const co2 = new T.Points(bg, new T.PointsMaterial({ color: 0xffffff, size: .05, transparent: true, opacity: .8, depthWrite: false })); co2.visible = false; stand.add(co2);
  const tag = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.fillText("hydrogencarbonate", w / 2, 54); g.fillText("indicator", w / 2, 92); });
  stand.add(mesh(new T.PlaneGeometry(.6, .3), new T.MeshBasicMaterial({ map: tag, toneMapped: false }), -.55, .45, .31, false));

  /* ---------- Dewar flask (right) ---------- */
  const X2 = 1.35; const fl = new T.Group(); fl.position.set(X2, Y0, 0); S.add(fl);
  fl.add(mesh(new T.CylinderGeometry(.36, .36, 1.25, 32, 1, true), glassMat(0xffffff, .3), 0, .65, 0, false), mesh(new T.CylinderGeometry(.3, .3, 1.15, 32, 1, true), glassMat(0xffffff, .3), 0, .68, 0, false), mesh(new T.CylinderGeometry(.36, .36, .04, 32), glassMat(0xffffff, .4), 0, .02, 0, false));
  fl.add(mesh(new T.TorusGeometry(.33, .035, 10, 32), glassMat(0xffffff, .5), 0, 1.27, 0, false).rotateX(Math.PI / 2));
  const fseeds = new T.Group(); fl.add(fseeds);
  const wool = mesh(new T.CylinderGeometry(.3, .3, .22, 24), std(0xf1eee6, 1), 0, 1.22, 0); wool.visible = false; fl.add(wool);
  const thm = mesh(new T.CylinderGeometry(.016, .016, 1.3, 8), new T.MeshStandardMaterial({ color: C(0xff3030), roughness: .3 }), .06, .72, 0, false); thm.visible = false; fl.add(thm);
  const tdc = document.createElement("canvas"); tdc.width = 192; tdc.height = 96; const tdt = new T.CanvasTexture(tdc); tdt.encoding = T.sRGBEncoding;
  function thermo(txt) { const g = tdc.getContext("2d"); g.fillStyle = "#0b1410"; g.fillRect(0, 0, 192, 96); g.fillStyle = "#7dffb4"; g.font = "bold 44px monospace"; g.textAlign = "center"; g.fillText(txt, 96, 62); tdt.needsUpdate = true; }
  thermo("--.- °C");
  fl.add(mesh(new T.PlaneGeometry(.55, .28), new T.MeshBasicMaterial({ map: tdt, toneMapped: false }), 0, 1.65, .0, false));
  const glow = new T.PointLight(C(0xff7a3a), 0, 2.2, 2); glow.position.set(0, .7, 0); fl.add(glow);
  const NS = 24, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) sp[i * 3 + 1] = -9;
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); const heat = new T.Points(sg, new T.PointsMaterial({ color: 0xffb27a, size: .06, transparent: true, opacity: .55, depthWrite: false })); heat.visible = false; fl.add(heat);
  const ft = canvasTex(256, 96, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.fillText("vacuum flask", w / 2, 60); });
  S.add(mesh(new T.PlaneGeometry(.7, .26), new T.MeshBasicMaterial({ map: ft, toneMapped: false }), X2, .96, .62, false));
  let heatLvl = 0, gas = false, bubbleH = 1.2;
  /* dust motes in the lantern light and fireflies at the window */
  const NM = 90, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 9; mp[i * 3 + 1] = r() * 3; mp[i * 3 + 2] = (r() - .5) * 3; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); S.add(new T.Points(mg, new T.PointsMaterial({ color: 0xffe2b0, size: .022, transparent: true, opacity: .55, depthWrite: false })));
  st.onFrame.push((dt, t) => {
    lg.material.opacity = .85 + Math.sin(t * 7) * .06; warm.intensity = 1.6 + Math.sin(t * 9) * .08;
    if (!reduced()) { for (let i = 0; i < NM; i++) { mp[i * 3 + 1] += dt * .02; mp[i * 3] += Math.sin(t * .4 + i) * dt * .01; if (mp[i * 3 + 1] > 3) mp[i * 3 + 1] = 0; } mg.attributes.position.needsUpdate = true; }
    if (gas) { co2.visible = true; for (let i = 0; i < NB; i++) { if (bp[i * 3 + 1] < 0 || bp[i * 3 + 1] > bubbleH + .3) { bp[i * 3] = (r() - .5) * .25; bp[i * 3 + 1] = .2 + r() * .2; bp[i * 3 + 2] = (r() - .5) * .25; } bp[i * 3 + 1] += dt * .35; } bg.attributes.position.needsUpdate = true; } else co2.visible = false;
    if (heatLvl > .05) { heat.visible = true; glow.intensity = heatLvl * 1.3; for (let i = 0; i < NS; i++) { if (sp[i * 3 + 1] < 0 || sp[i * 3 + 1] > 1.5) { sp[i * 3] = (r() - .5) * .4; sp[i * 3 + 1] = .3 + r() * .3; sp[i * 3 + 2] = (r() - .5) * .4; } sp[i * 3 + 1] += dt * (.12 + heatLvl * .3); } sg.attributes.position.needsUpdate = true; } else { heat.visible = false; glow.intensity = 0; }
  });
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    /* indicator tube */
    tubeReset(mat) { liq.visible = false; gauze.visible = false; bung.visible = false; gas = false; seeds(mat, .9); seedG.visible = false; bung.position.y = 1.58; liq.material.color.set(C(COL.red)); },
    tubeIndicator(ml) { liq.visible = true; st.tween(liq.scale, { y: Math.max(.05, ml / 2 * .26) }, .5); liq.position.y = .05 + Math.max(.05, ml / 2 * .26) / 2; },
    tubeGauze(on) { gauze.visible = on; },
    tubeSeeds(dipped) { seedG.visible = true; seeds(seedMat, dipped ? .12 : .82); },
    tubeSeal(on) { bung.visible = true; if (on) { bung.position.y = 1.58; st.tween(bung.position, { y: 1.42 }, .4); } else { bung.position.y = 1.7; } },
    tubeColor(hex, t = 1.2) { st.tween(liq.material.color, { r: C(hex).r, g: C(hex).g, b: C(hex).b }, t); },
    tubeColorMix(a, b2, k) { liq.material.color.copy(C(a)).lerp(C(b2), k); },
    co2(on, h = 1.2) { gas = on; bubbleH = h; },
    /* flask */
    flaskReset() { fseeds.clear(); wool.visible = false; thm.visible = false; heatLvl = 0; thermo("--.- °C"); },
    flaskSeeds(kind) { fseeds.clear(); const col = kind === "boiled" ? 0xcfd8a0 : 0x8fbf4a; for (let i = 0; i < 40; i++) { const s = mesh(new T.SphereGeometry(.07, 10, 8), new T.MeshStandardMaterial({ color: C(col), roughness: .7 }), (r() - .5) * .45, .16 + Math.floor(i / 12) * .1, (r() - .5) * .45, false); fseeds.add(s); } },
    flaskBung() { wool.visible = true; thm.visible = true; },
    thermo(txt) { thermo(txt); },
    heat(v) { heatLvl = v; },
    burst(hex, x) { st.burst(new T.Vector3(x == null ? X1 : x, 1.8, 0), hex, 24, 2, .07); st.punch(.94); },
    X1, X2,
    dispose() { st.dispose(); },
  };
}
