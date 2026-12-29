/* Diffusion and Osmosis Lab — the 3D practical bench (orbitable). Two stations:
   LEFT  agar cubes (1, 2, 3 cm) with phenolphthalein, a beaker of hydrochloric acid, tile and stopwatch;
   RIGHT potato strips, five boiling tubes of salt solution, and a balance. Display only: results are decided in app.js. */
/* global THREE */
import { L, T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  agar: { theta: -.25, phi: .95, dist: 3.6, target: [-2.1, .35, .2] },
  potato: { theta: .2, phi: .95, dist: 4.2, target: [2.0, .4, .1] },
  whole: { theta: 0, phi: .85, dist: 9.6, target: [0, .4, .1] },
};
export const SIZES = [1, 2, 3];
const CONC = [0, .2, .4, .6, 1];
const TX = [1.0, 1.55, 2.1, 2.65, 3.2];

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 7, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 14, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .06 });
  if (!st) return null;
  const S = st.scene, r = rng(5);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2d3a"); gr.addColorStop(1, "#4e6170"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2c3d4a), 14, 34);
  S.add(mesh(new T.BoxGeometry(10.4, .16, 3.2), std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) }), 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(10.4, 1.6, 3), std(0x2f4150, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9c4c9"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  S.add(mesh(new T.PlaneGeometry(10.4, 3.4), std(0xffffff, .5, 0, { map: tiles }), 0, 1.7, -1.5));

  /* poster */
  const poster = canvasTex(640, 400, (g, w, h) => {
    g.fillStyle = "#0f2a3c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd75e"; g.font = "bold 36px Arial"; g.textAlign = "center"; g.fillText(L("DIFFUSION & OSMOSIS", "DIFUSIÓN Y ÓSMOSIS"), w / 2, 54);
    g.fillStyle = "#e8f4fb"; g.font = "26px Arial"; g.fillText(L("diffusion: high → low concentration", "difusión: de alta a baja concentración"), w / 2, 112); g.fillText(L("osmosis: water through a membrane", "ósmosis: agua a través de una membrana"), w / 2, 150);
    [[1, 6, 6], [2, 3, 24], [3, 2, 54]].forEach((c, i) => { const s = 30 + c[0] * 18; g.fillStyle = "#d452c2"; g.fillRect(90 + i * 190, 260 - s, s, s); g.fillStyle = "#e8f4fb"; g.font = "bold 22px Arial"; g.fillText(c[0] + " cm", 90 + i * 190 + s / 2, 290); g.fillText("SA:V " + c[1] + ":1", 90 + i * 190 + s / 2, 322); });
    g.fillStyle = "#9db4c4"; g.font = "22px Arial"; g.fillText(L("bigger cube = smaller surface area to volume ratio", "cubo mayor = menor relación superficie/volumen"), w / 2, 372, w - 20);
  });
  S.add(mesh(new T.BoxGeometry(2.1, 1.35, .05), std(0x1b2a34, .5), 0, 1.5, -1.46), mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: poster, toneMapped: false }), 0, 1.5, -1.43, false));

  /* ---------- LEFT: white tile + three agar cubes + beaker of acid ---------- */
  S.add(mesh(new T.BoxGeometry(1.7, .04, .95), std(0xf1f1ec, .4), -2.7, .02, .2));
  const cubes = SIZES.map((s, i) => {
    const g = new T.Group(), a = s * .13;
    g.add(mesh(new T.BoxGeometry(a, a, a), new T.MeshPhysicalMaterial({ color: C(0xffe6fa), transparent: true, opacity: .2, depthWrite: false, roughness: .15, clearcoat: .6 }), 0, a / 2, 0, true));
    const core = mesh(new T.BoxGeometry(a * .98, a * .98, a * .98), new T.MeshStandardMaterial({ color: C(0xd0149f), roughness: .45, emissive: C(0xc4189c), emissiveIntensity: .9 }), 0, a / 2, 0, false);
    g.add(core); g.userData = { core, a }; g.position.set(-3.25 + i * .55, .04, .2); S.add(g); return g;
  });
  const bk = new T.Group(); bk.position.set(-1.55, 0, .1);
  bk.add(mesh(new T.CylinderGeometry(.5, .46, .75, 40, 1, true), glassMat(0xffffff, .3), 0, .375, 0, false), mesh(new T.CylinderGeometry(.46, .46, .02, 40), glassMat(0xffffff, .4), 0, .01, 0, false));
  bk.add(mesh(new T.CylinderGeometry(.48, .45, .5, 40), new T.MeshPhysicalMaterial({ color: C(0xdff3fb), transparent: true, opacity: .35, roughness: .05, depthWrite: false }), 0, .27, 0, false));
  const bl = canvasTex(256, 96, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#c22"; c.fillRect(0, 0, w, 12); c.fillStyle = "#111"; c.font = "bold 36px Arial"; c.textAlign = "center"; c.fillText("0.1 M HCl", w / 2, 68); });
  bk.add(mesh(new T.PlaneGeometry(.52, .2), new T.MeshStandardMaterial({ map: bl }), 0, .55, .505, false)); S.add(bk);
  let sel = 1; const home = cubes.map(c => c.position.clone());
  const cubeApi = { prog: 0 };

  /* ---------- RIGHT: five boiling tubes, a balance ---------- */
  const rack = new T.Group();
  rack.add(mesh(new T.BoxGeometry(2.6, .08, .5), std(0x8a6038, .6), 2.1, .04, .1), mesh(new T.BoxGeometry(2.6, .06, .5), std(0x8a6038, .6), 2.1, .72, .1));
  S.add(rack);
  const tubes = TX.map((x, i) => {
    const g = new T.Group(); g.position.set(x, .08, .1);
    g.add(mesh(new T.CylinderGeometry(.1, .1, .68, 28, 1, true), glassMat(0xffffff, .22), 0, .38, 0, false), mesh(new T.SphereGeometry(.1, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xffffff, .22), 0, .04, 0, false));
    const sh = .09 + CONC[i] * .04;
    g.add(mesh(new T.CylinderGeometry(.092, .092, .5, 24), new T.MeshPhysicalMaterial({ color: C(0xfff0b0), transparent: true, opacity: .45 + CONC[i] * .35, roughness: .1, depthWrite: false }), 0, .27, 0, false));
    const lab = canvasTex(128, 64, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText(CONC[i] + " M", w / 2, 44); });
    g.add(mesh(new T.PlaneGeometry(.17, .085), new T.MeshStandardMaterial({ map: lab }), 0, .5, .102, false));
    const ring = mesh(new T.TorusGeometry(.14, .01, 8, 32), new T.MeshBasicMaterial({ color: 0xffd75e }), 0, .015, 0, false); ring.rotation.x = Math.PI / 2; ring.visible = false; g.add(ring); g.userData.ring = ring;
    S.add(g); return g;
  });
  const potTex = noiseTex("#e8d9a0", .1, 2500, [2, 1], 256, 3);
  const strip = mesh(new T.BoxGeometry(.06, .3, .06), std(0xe6d79a, .7, 0, { map: potTex }), 3.8, .55, .45); S.add(strip);
  const stripHome = new T.Vector3(3.9, .17, .5); strip.position.copy(stripHome); strip.rotation.z = Math.PI / 2;
  /* balance */
  const bal = new T.Group(); bal.position.set(3.95, 0, .55);
  bal.add(mesh(new T.BoxGeometry(.8, .12, .6), std(0x20262e, .4), 0, .06, 0), mesh(new T.CylinderGeometry(.22, .22, .02, 28), std(0xb8bec4, .3, .9), 0, .13, 0));
  const dc = document.createElement("canvas"); dc.width = 256; dc.height = 96; const dtex = new T.CanvasTexture(dc); dtex.encoding = T.sRGBEncoding;
  function drawD(txt) { const g = dc.getContext("2d"); g.fillStyle = "#0b1410"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#7dffb4"; g.font = "bold 50px monospace"; g.textAlign = "center"; g.fillText(txt, 128, 62); dtex.needsUpdate = true; }
  drawD("0.00 g");
  bal.add(mesh(new T.PlaneGeometry(.5, .19), new T.MeshBasicMaterial({ map: dtex, toneMapped: false }), 0, .08, .302, false)); S.add(bal);

  /* stopwatch */
  const swc = document.createElement("canvas"); swc.width = 320; swc.height = 180; const swt = new T.CanvasTexture(swc); swt.encoding = T.sRGBEncoding;
  function drawSw(txt, hot) { const g = swc.getContext("2d"); g.fillStyle = "#12161c"; g.fillRect(0, 0, 320, 180); g.strokeStyle = "#ffd75e"; g.lineWidth = 6; g.strokeRect(5, 5, 310, 170); g.fillStyle = hot ? "#7dffb4" : "#ffd75e"; g.font = "bold 78px monospace"; g.textAlign = "center"; g.fillText(txt, 160, 108); g.font = "bold 22px monospace"; g.fillStyle = "#9db4c4"; g.fillText("min : sec", 160, 150); swt.needsUpdate = true; }
  drawSw("00:00");
  const sw = new T.Group(); sw.position.set(.1, 0, .2);
  sw.add(mesh(new T.BoxGeometry(.9, .55, .08), std(0x20262e, .4), 0, .55, 0), mesh(new T.BoxGeometry(.2, .3, .2), std(0x20262e, .4), 0, .15, 0));
  sw.add(mesh(new T.PlaneGeometry(.82, .46), new T.MeshBasicMaterial({ map: swt, toneMapped: false }), 0, .55, .045, false)); S.add(sw);

  /* dust motes */
  const NM = 100, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 10; mp[i * 3 + 1] = r() * 2.6; mp[i * 3 + 2] = (r() - .5) * 2.6; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); S.add(new T.Points(mg, new T.PointsMaterial({ color: 0xfff3d6, size: .02, transparent: true, opacity: .5, depthWrite: false })));
  st.onFrame.push((dt, t) => {
    if (!reduced()) { for (let i = 0; i < NM; i++) { mp[i * 3 + 1] += dt * .03; if (mp[i * 3 + 1] > 2.6) mp[i * 3 + 1] = 0; } mg.attributes.position.needsUpdate = true; }
    tubes.forEach(g => { if (g.userData.ring.visible) g.userData.ring.rotation.z = t; });
  });

  function paintCube(i, p) { const c = cubes[i], u = c.userData; const k = Math.max(.001, 1 - p); u.core.scale.setScalar(k); u.core.position.y = u.a * k / 2; u.core.material.emissiveIntensity = .9 * k; }
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    stopwatch(txt, hot) { drawSw(txt, hot); },
    scale(txt) { drawD(txt); },
    /* agar */
    cubeSelect(i) { sel = i; cubes.forEach((c, k) => { if (k === i) return; }); },
    cubeIn(on, i) { const c = cubes[i == null ? sel : i]; const a = c.userData.a; if (on) st.tween(c.position, { x: -1.55, y: .1 + a / 2 + .02, z: .1 }, .8); else st.tween(c.position, { x: home[cubes.indexOf(c)].x, y: .04, z: home[cubes.indexOf(c)].z }, .5); },
    cubeProg(i, p) { paintCube(i, p); },
    cubeReset() { cubes.forEach((c, i) => { c.position.copy(home[i]); paintCube(i, 0); }); },
    /* potato */
    tubeSelect(i) { tubes.forEach((g, k) => { g.userData.ring.visible = k === i; st.tween(g.position, { z: k === i ? .22 : .1 }, .25); }); },
    strip(where, i) { if (where === "bal") st.tween(strip.position, { x: 3.95, y: .17, z: .55 }, .5); else if (where === "tube") st.tween(strip.position, { x: TX[i == null ? 0 : i], y: .3, z: .1 }, .7); else if (where === "blot") st.tween(strip.position, { x: 3.4, y: .08, z: .75 }, .5); },
    stripSize(k) { strip.scale.set(1, k, 1); },
    burst(where, colour) { const p = { agar: [-2.2, .5, .2], potato: [2.4, .5, .1] }[where] || [0, 1, 0]; st.burst(new T.Vector3(...p), colour, 26, 2, .07); st.punch(.92); },
    dispose() { st.dispose(); },
  };
}
