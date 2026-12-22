/* Amylase Temperature Lab — the 3D practical bench (hyper-real, orbitable).
   Zones: electric water bath with the starch + amylase tubes, the 12-well spotting tile with the iodine dropper,
   the syringe and a big stopwatch. The scene only DISPLAYS state; every result is decided in app.js
   (game state never depends on rAF). */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, steelTex, glowTex as glowTexture, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  setup: { theta: .3, phi: .95, dist: 3.9, target: [.5, .45, -.1] },
  tile: { theta: .02, phi: .8, dist: 3.4, target: [-2.5, .15, .2] },
  syringe: { theta: -.25, phi: 1.0, dist: 2.8, target: [2.5, .3, .3] },
  whole: { theta: 0, phi: .85, dist: 6.4, target: [0, .1, .1] },
};
const WX = (i) => -.6 + (i % 4) * .4, WZ = (i) => -.36 + Math.floor(i / 4) * .36;

function makeTube(liquidH = .5) {
  const g = new T.Group();
  g.add(mesh(new T.CylinderGeometry(.08, .08, .9, 28, 1, true), glassMat(0xffffff, .22), 0, .45, 0, false));
  g.add(mesh(new T.SphereGeometry(.08, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xffffff, .22), 0, 0, 0, false));
  const lip = mesh(new T.TorusGeometry(.083, .008, 8, 28), glassMat(0xffffff, .5), 0, .9, 0, false); lip.rotation.x = Math.PI / 2; g.add(lip);
  const mat = new T.MeshPhysicalMaterial({ color: C(0xf3f3ee), transparent: true, opacity: .92, roughness: .2, clearcoat: .5 });
  const liquid = mesh(new T.CylinderGeometry(.07, .07, 1, 24), mat, 0, 0, 0, false);
  const cap = mesh(new T.SphereGeometry(.07, 20, 10, 0, 6.283, Math.PI / 2, Math.PI / 2), mat, 0, 0, 0, false);
  g.add(liquid, cap);
  const api = { group: g, mat, h: liquidH, setLevel(h) { api.h = h; liquid.visible = cap.visible = h > .005; liquid.scale.y = Math.max(h, .001); liquid.position.y = h / 2; }, setColour(hex) { mat.color.copy(C(hex)); } };
  api.setLevel(liquidH); return api;
}

function bottle(x, z, colour, labelText, labelBg = "#f6f1e3") {
  const g = new T.Group();
  g.add(mesh(new T.CylinderGeometry(.13, .14, .38, 28), glassMat(colour, .55), 0, .19, 0));
  g.add(mesh(new T.CylinderGeometry(.12, .12, .3, 28), new T.MeshStandardMaterial({ color: C(colour), transparent: true, opacity: .85, roughness: .2 }), 0, .16, 0, false));
  g.add(mesh(new T.CylinderGeometry(.05, .07, .08, 20), glassMat(colour, .6), 0, .42, 0));
  g.add(mesh(new T.CylinderGeometry(.06, .06, .07, 20), std(0x222222, .5), 0, .49, 0));
  const lab = canvasTex(256, 96, (c, w, h) => { c.fillStyle = labelBg; c.fillRect(0, 0, w, h); c.fillStyle = "#c22"; c.fillRect(0, 0, w, 10); c.fillStyle = "#111"; c.font = "bold 34px Arial"; c.textAlign = "center"; c.fillText(labelText, w / 2, 62); });
  g.add(mesh(new T.CylinderGeometry(.142, .142, .14, 28, 1, true, -.9, 1.8), new T.MeshStandardMaterial({ map: lab, roughness: .6, transparent: true }), 0, .2, 0, false));
  g.position.set(x, 0, z); return g;
}

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 6, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 14, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .06 });
  if (!st) return null;
  const S = st.scene;
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2d3a"); gr.addColorStop(1, "#4e6170"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2c3d4a), 12, 30);

  const top = std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) });
  S.add(mesh(new T.BoxGeometry(9.6, .16, 3), top, 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(9.6, 1.6, 2.8), std(0x2f4150, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9c4c9"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  S.add(mesh(new T.PlaneGeometry(9.6, 3.2), std(0xffffff, .5, 0, { map: tiles }), 0, 1.6, -1.5));

  /* ---------- the 12-well spotting tile ---------- */
  const tile = new T.Group(); tile.position.set(-2.5, 0, .25);
  tile.add(mesh(new T.BoxGeometry(1.7, .1, 1.25), std(0xf8f8f6, .22), 0, .05, 0));
  const wellTex = canvasTex(680, 500, (g, w, h) => {
    g.fillStyle = "#f7f7f4"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const cx = w / 2 + WX(i) / 1.7 * w, cy = h / 2 + WZ(i) / 1.25 * h, r = .15 / 1.7 * w;
      g.beginPath(); g.arc(cx + 3, cy + 4, r + 4, 0, 7); g.fillStyle = "rgba(0,0,0,.18)"; g.fill();
      const gr = g.createRadialGradient(cx + r * .35, cy + r * .4, r * .1, cx, cy, r);
      gr.addColorStop(0, "#eeeeea"); gr.addColorStop(.55, "#b4bab8"); gr.addColorStop(1, "#5f6765");
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = 7; g.strokeStyle = "#48504e"; g.stroke();
      g.fillStyle = "#6a7270"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText(String(i), cx, cy + r + 30);
    }
  });
  tile.add(mesh(new T.PlaneGeometry(1.7, 1.25).rotateX(-Math.PI / 2), std(0xffffff, .25, 0, { map: wellTex }), 0, .1015, 0, false));
  const wells = [];
  for (let i = 0; i < 12; i++) {
    const x = WX(i), z = WZ(i);
    tile.add(mesh(new T.TorusGeometry(.15, .012, 8, 36).rotateX(-Math.PI / 2), std(0xd9dcda, .3), x, .102, z));
    const liq = mesh(new T.CylinderGeometry(.12, .12, .012, 28), new T.MeshPhysicalMaterial({ color: C(0xc98a2a), roughness: .1, clearcoat: 1 }), x, .108, z, false); liq.visible = false;
    tile.add(liq); wells.push({ liq });
  }
  S.add(tile);
  S.add(bottle(-3.85, -.5, 0x7a3b10, "IODINE"));
  const dropper = new T.Group();
  dropper.add(mesh(new T.CylinderGeometry(.02, .012, .45, 12), glassMat(0xffffff, .5), 0, .22, 0, false));
  dropper.add(mesh(new T.SphereGeometry(.05, 16, 12), std(0x222222, .5), 0, .48, 0));
  const D0 = { x: -3.85, y: .36, z: -.5 }; dropper.position.set(D0.x, D0.y, D0.z); S.add(dropper);
  const dropBall = mesh(new T.SphereGeometry(.03, 12, 10), new T.MeshPhysicalMaterial({ color: C(0xe8e0c0), roughness: .05, clearcoat: 1 }), 0, 0, 0, false); dropBall.visible = false; S.add(dropBall);

  /* ---------- the electric water bath, with starch + amylase tubes ---------- */
  const bath = new T.Group(); bath.position.set(.5, 0, -.15);
  const steel = std(0xc0c8cc, .3, .8, { map: steelTex() });
  bath.add(mesh(new T.BoxGeometry(1.9, .06, 1.15), steel, 0, .03, 0));
  bath.add(mesh(new T.BoxGeometry(1.9, .55, .05), steel, 0, .275, .55), mesh(new T.BoxGeometry(1.9, .55, .05), steel, 0, .275, -.55));
  bath.add(mesh(new T.BoxGeometry(.05, .55, 1.15), steel, .925, .275, 0), mesh(new T.BoxGeometry(.05, .55, 1.15), steel, -.925, .275, 0));
  const rimMat = std(0xe3e8ea, .25, .9);
  [[0, .55, .55, 1.96, .04], [0, .55, -.55, 1.96, .04]].forEach(p => bath.add(mesh(new T.BoxGeometry(p[3], .03, .07), rimMat, p[0], p[1], p[2])));
  [[.925, .55, 0], [-.925, .55, 0]].forEach(p => bath.add(mesh(new T.BoxGeometry(.07, .03, 1.17), rimMat, p[0], p[1], p[2])));
  bath.add(mesh(new T.BoxGeometry(1.8, .4, 1.05), new T.MeshPhysicalMaterial({ color: C(0x3aa6d8), transparent: true, opacity: .35, roughness: .05, depthWrite: false }), 0, .26, 0, false));
  const waterTop = mesh(new T.PlaneGeometry(1.8, 1.05, 24, 16), new T.MeshPhysicalMaterial({ color: C(0x8fd3f0), transparent: true, opacity: .75, roughness: .02, clearcoat: 1, side: T.DoubleSide }), 0, .46, 0, false);
  waterTop.rotation.x = -Math.PI / 2; bath.add(waterTop);
  bath.add(mesh(new T.BoxGeometry(1.7, .015, .02), rimMat, 0, .53, -.1), mesh(new T.BoxGeometry(1.7, .015, .02), rimMat, 0, .53, .12));
  bath.add(mesh(new T.CylinderGeometry(.055, .055, .04, 20), std(0x222222, .4), .72, .3, .58).rotateX(Math.PI / 2));
  const lamp = mesh(new T.SphereGeometry(.025, 12, 10), new T.MeshBasicMaterial({ color: 0x552222 }), .72, .44, .565, false); bath.add(lamp);
  const dispCanvas = document.createElement("canvas"); dispCanvas.width = 256; dispCanvas.height = 96;
  const dispTex = new T.CanvasTexture(dispCanvas); dispTex.encoding = T.sRGBEncoding; dispTex.generateMipmaps = false; dispTex.minFilter = T.LinearFilter; dispTex.anisotropy = 8; let dispTemp = 20;
  function drawDisp(t, extra) { const g = dispCanvas.getContext("2d"); g.fillStyle = "#081410"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#58ff9a"; g.font = "bold 50px monospace"; g.textAlign = "left"; g.fillText(`${Math.round(t)}°C`, 12, 62); g.font = "bold 22px monospace"; g.fillStyle = "#ffd75e"; g.fillText(extra || "", 150, 60); dispTex.needsUpdate = true; }
  drawDisp(20);
  bath.add(mesh(new T.PlaneGeometry(.66, .25), new T.MeshBasicMaterial({ map: dispTex, toneMapped: false }), 0, .3, .592, false));
  bath.add(mesh(new T.BoxGeometry(.72, .31, .02), std(0x0b0f0e, .5), 0, .3, .585, false));
  S.add(bath);
  const starchTube = makeTube(.5), enzTube = makeTube(.5);
  starchTube.setColour(0xf4f1e6); enzTube.setColour(0xf0e2b4);
  const TP = { out: [[.0, .1, .85], [.45, .1, .85]], in: [[.0, .14, -.28], [.45, .14, -.28]] };
  /* wooden test-tube rack so the tubes stand on the bench until they go into the bath */
  const woodM = std(0x9a6b3c, .7);
  S.add(mesh(new T.BoxGeometry(.9, .04, .3), woodM, .225, .2, .85), mesh(new T.BoxGeometry(.9, .04, .3), woodM, .225, .05, .85));
  [[-.2], [.65]].forEach(p => S.add(mesh(new T.BoxGeometry(.04, .21, .3), woodM, p[0] + .0, .105, .85)));
  [0, .45].forEach(x => S.add(mesh(new T.CylinderGeometry(.095, .095, .005, 20), std(0x4a301a, .8), x, .222, .85, false)));
  starchTube.group.position.set(...TP.out[0]); enzTube.group.position.set(...TP.out[1]);
  S.add(starchTube.group, enzTube.group);
  /* labels on a small rack */
  const mk = (txt, x) => { const t = canvasTex(128, 48, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText(txt, w / 2, 34); }); S.add(mesh(new T.PlaneGeometry(.34, .12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t }), x, .005, 1.1, false)); };
  mk("STARCH", .0); mk("AMYLASE", .45);


  /* ---------- wall: enzyme poster + shelf of reagent bottles ---------- */
  const poster = canvasTex(640, 400, (g, w, h) => {
    g.fillStyle = "#0f2a3c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd75e"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("ENZYMES: AMYLASE", w / 2, 56);
    g.fillStyle = "#e8f4fb"; g.font = "24px Arial"; g.fillText("starch  +  amylase  →  sugars", w / 2, 100);
    g.strokeStyle = "#7dffb4"; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 9; i++) { const x = 80 + i * 60, y = 170 + (i % 2) * 26; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.fillStyle = "#7dffb4"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(80 + i * 60, 170 + (i % 2) * 26, 11, 0, 7); g.fill(); }
    g.fillStyle = "#ff9fb0"; g.beginPath(); g.moveTo(300, 250); g.arc(320, 262, 38, Math.PI * 1.1, Math.PI * 1.9); g.lineTo(330, 258); g.closePath(); g.fill();
    g.fillStyle = "#e8f4fb"; g.font = "bold 22px Arial"; g.fillText("active site", 320, 330); g.font = "20px Arial"; g.fillStyle = "#9db4c4"; g.fillText("optimum temperature · denatured when too hot", w / 2, 372);
  });
  S.add(mesh(new T.BoxGeometry(2.1, 1.35, .05), std(0x1b2a34, .5), -1.8, 1.45, -1.46), mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: poster, toneMapped: false }), -1.8, 1.45, -1.43, false));
  S.add(mesh(new T.BoxGeometry(3.4, .06, .4), std(0x8a6038, .6), 1.9, 1.3, -1.3));
  [[0x2f6fe0, "BENEDICT", 1.0], [0xc98a2a, "IODINE", 1.45], [0xe9f4ff, "STARCH", 1.9], [0xf0e2b4, "AMYLASE", 2.35], [0x3d64d8, "BIURET", 2.8]].forEach(b => { const bt = bottle(b[2], -1.3, b[0], b[1]); bt.position.y = 1.33; S.add(bt); });

  /* bubbles + steam */
  const r = rng(8), NB = 60, bPos = new Float32Array(NB * 3);
  for (let i = 0; i < NB; i++) { bPos[i * 3] = .5 + (r() - .5) * 1.6; bPos[i * 3 + 1] = .05 + r() * .4; bPos[i * 3 + 2] = -.15 + (r() - .5) * .9; }
  const bGeo = new T.BufferGeometry(); bGeo.setAttribute("position", new T.BufferAttribute(bPos, 3));
  const bubbles = new T.Points(bGeo, new T.PointsMaterial({ color: 0xffffff, size: .035, transparent: true, opacity: 0, depthWrite: false })); S.add(bubbles);
  const NS = 70, sPos = new Float32Array(NS * 3), sSeed = [];
  for (let i = 0; i < NS; i++) { sPos[i * 3] = .5 + (r() - .5) * 1.6; sPos[i * 3 + 1] = .5 + r() * .9; sPos[i * 3 + 2] = -.15 + (r() - .5) * .9; sSeed.push(r()); }
  const sGeo = new T.BufferGeometry(); sGeo.setAttribute("position", new T.BufferAttribute(sPos, 3));
  const steam = new T.Points(sGeo, new T.PointsMaterial({ color: 0xc9d6de, size: .45, map: glowTexture(), transparent: true, opacity: 0, depthWrite: false })); steam.frustumCulled = false; S.add(steam);
  /* ice cubes for the cold bath */
  const ice = new T.Group(); for (let i = 0; i < 7; i++) ice.add(mesh(new T.BoxGeometry(.13, .13, .13), new T.MeshPhysicalMaterial({ color: C(0xdff3ff), transparent: true, opacity: .75, roughness: .05, clearcoat: 1 }), .1 + i * .14, .45, .2 + (i % 2) * .15, false));
  ice.visible = false; S.add(ice); const iceMesh = ice.children;

  /* ---------- the syringe ---------- */
  const syr = new T.Group(); syr.position.set(2.55, .15, .4);
  const barrel = mesh(new T.CylinderGeometry(.09, .09, 1, 28, 1, true), glassMat(0xffffff, .25), 0, 0, 0, false); barrel.rotation.z = Math.PI / 2;
  const syrMat = new T.MeshPhysicalMaterial({ color: C(0xf4f1e6), transparent: true, opacity: .92, roughness: .2, clearcoat: .5 });
  const syrLiq = mesh(new T.CylinderGeometry(.075, .075, .62, 24), syrMat, -.18, 0, 0, false); syrLiq.rotation.z = Math.PI / 2;
  const plunger = mesh(new T.CylinderGeometry(.015, .015, .5, 10), std(0xcccccc, .4, .6), .5, 0, 0); plunger.rotation.z = Math.PI / 2;
  const thumb = mesh(new T.CylinderGeometry(.07, .07, .03, 20), std(0x2b6bd8, .4), .78, 0, 0); thumb.rotation.z = Math.PI / 2;
  const nozzle = mesh(new T.CylinderGeometry(.015, .03, .16, 12), std(0xdddddd, .4), -.57, 0, 0); nozzle.rotation.z = Math.PI / 2;
  syr.add(barrel, syrLiq, plunger, thumb, nozzle); syr.rotation.y = -.35; S.add(syr);
  S.add(mesh(new T.BoxGeometry(1.1, .06, .22), std(0x9a6a3c, .6), 2.55, .03, .4));

  /* ---------- the stopwatch ---------- */
  const swCanvas = document.createElement("canvas"); swCanvas.width = 320; swCanvas.height = 180;
  const swTex = new T.CanvasTexture(swCanvas); swTex.encoding = T.sRGBEncoding;
  function drawSw(txt, hot) { const g = swCanvas.getContext("2d"); g.fillStyle = "#12161c"; g.fillRect(0, 0, 320, 180); g.strokeStyle = "#ffd75e"; g.lineWidth = 6; g.strokeRect(5, 5, 310, 170); g.fillStyle = hot ? "#7dffb4" : "#ffd75e"; g.font = "bold 78px monospace"; g.textAlign = "center"; g.fillText(txt, 160, 108); g.font = "bold 22px monospace"; g.fillStyle = "#9db4c4"; g.fillText("min : sec", 160, 150); swTex.needsUpdate = true; }
  drawSw("00:00");
  const sw = new T.Group(); sw.position.set(3.85, 0, -.45);
  sw.add(mesh(new T.BoxGeometry(.9, .55, .08), std(0x20262e, .4), 0, .55, 0), mesh(new T.BoxGeometry(.2, .3, .2), std(0x20262e, .4), 0, .15, 0));
  sw.add(mesh(new T.PlaneGeometry(.82, .46), new T.MeshBasicMaterial({ map: swTex, toneMapped: false }), 0, .55, .045, false));
  S.add(sw);

  const NM = 120, mPos = new Float32Array(NM * 3);
  for (let i = 0; i < NM; i++) { mPos[i * 3] = (r() - .5) * 9; mPos[i * 3 + 1] = r() * 2.6; mPos[i * 3 + 2] = (r() - .5) * 2.6; }
  const mGeo = new T.BufferGeometry(); mGeo.setAttribute("position", new T.BufferAttribute(mPos, 3));
  S.add(new T.Points(mGeo, new T.PointsMaterial({ color: 0xfff3d6, size: .02, transparent: true, opacity: .5, depthWrite: false })));

  const anim = { steam: 0, heat: 0, rock: 0 };
  st.onFrame.push((dt, t) => {
    if (!reduced()) { for (let i = 0; i < NM; i++) { mPos[i * 3 + 1] += dt * .03; if (mPos[i * 3 + 1] > 2.6) mPos[i * 3 + 1] = 0; } mGeo.attributes.position.needsUpdate = true; }
    bubbles.material.opacity = anim.heat * .8;
    steam.material.opacity += ((anim.steam * .65) - steam.material.opacity) * Math.min(1, dt * 6);
    lamp.material.color.setHex(anim.heat > 0 || anim.steam > 0 ? 0xff5a3c : 0x552222);
    if (anim.heat > 0 && !reduced()) { for (let i = 0; i < NB; i++) { bPos[i * 3 + 1] += dt * (.15 + (i % 5) * .05) * anim.heat; if (bPos[i * 3 + 1] > .43) bPos[i * 3 + 1] = .05; } bGeo.attributes.position.needsUpdate = true; }
    if (steam.material.opacity > .005 && !reduced()) { for (let i = 0; i < NS; i++) { sPos[i * 3 + 1] += dt * (.18 + sSeed[i] * .25); sPos[i * 3] += Math.sin(t * .8 + i) * dt * .05; if (sPos[i * 3 + 1] > 1.6) { sPos[i * 3 + 1] = .5; sPos[i * 3] = .5 + (sSeed[i] - .5) * 1.6; } } sGeo.attributes.position.needsUpdate = true; }
    if (!reduced()) { const p = waterTop.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + t * (1.5 + anim.heat * 3)) * Math.cos(p.getY(i) * 7 + t) * (.004 + anim.heat * .01)); p.needsUpdate = true; }
    if (ice.visible && !reduced()) iceMesh.forEach((m, i) => { m.position.y = .46 + Math.sin(t * 1.3 + i) * .012; m.rotation.y = t * .2 + i; });
    if (anim.rock > 0) { anim.rock = Math.max(0, anim.rock - dt * .9); const k = anim.rock; syr.rotation.z = reduced() ? 0 : Math.sin(t * 9) * .3 * k; syr.position.y = .15 + (reduced() ? 0 : Math.abs(Math.sin(t * 9)) * .12 * k); }
  });

  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    heat(k) { anim.heat = k; }, steam(k) { anim.steam = k; },
    ice(on) { ice.visible = !!on; },
    display(t, extra) { if (Math.round(t) !== Math.round(dispTemp) || extra !== undefined) { dispTemp = t; drawDisp(t, extra); } },
    stopwatch(txt, hot) { drawSw(txt, hot); },
    tubesIn(on) { st.tween(starchTube.group.position, { x: (on ? TP.in : TP.out)[0][0], y: (on ? TP.in : TP.out)[0][1], z: (on ? TP.in : TP.out)[0][2] }, .8); st.tween(enzTube.group.position, { x: (on ? TP.in : TP.out)[1][0], y: (on ? TP.in : TP.out)[1][1], z: (on ? TP.in : TP.out)[1][2] }, .8); },
    syringeColour(hex) { syrMat.color.copy(C(hex)); },
    /* the 12 wells */
    clearWells() { wells.forEach(w => { w.liq.visible = false; }); },
    prefillIodine(i, done) {
      const w = wells[i], tx = -2.5 + WX(i), tz = .25 + WZ(i);
      w.liq.material.color.copy(C(0xc98a2a)); w.liq.visible = true;
      st.tween(dropper.position, { x: tx, y: .55, z: tz }, .14);
      st.burst(new T.Vector3(tx, .14, tz), 0x8a4a12, 6, .8, .04); done && done();
    },
    dropperHome() { st.tween(dropper.position, { x: D0.x, y: D0.y, z: D0.z }, .6); },
    sampleDrop(i, colourAfter, done) {
      const w = wells[i], tx = -2.5 + WX(i), tz = .25 + WZ(i);
      if (reduced()) { w.liq.visible = true; w.liq.material.color.copy(C(colourAfter)); done && done(); return; }
      w.liq.visible = true; w.liq.material.color.copy(C(0xc98a2a));
      st.tween(dropper.position, { x: tx, y: .55, z: tz }, .4, { done: () => {
        dropBall.visible = true; dropBall.position.set(tx, .52, tz);
        st.tween(dropBall.position, { y: .13 }, .3, { ease: k => k * k, done: () => {
          dropBall.visible = false; st.burst(new T.Vector3(tx, .14, tz), 0xe8e0c0, 10, .9, .045);
          const from = w.liq.material.color.clone(), to = C(colourAfter), o = { k: 0 };
          st.tween(o, { k: 1 }, .9, { done: () => { done && done(); } });
          st.onFrame.push(function f() { w.liq.material.color.copy(from).lerp(to, o.k); if (o.k >= 1) st.onFrame.splice(st.onFrame.indexOf(f), 1); });
        } });
      } });
    },
    setWell(i, hex) { wells[i].liq.visible = true; wells[i].liq.material.color.copy(C(hex)); },
    rock() { anim.rock = 1.2; },
    burst(where, colour) { const p = { tile: [-2.5, .4, .25], bath: [.5, .9, -.15], syringe: [2.5, .5, .4] }[where] || [0, 1, 0]; st.burst(new T.Vector3(...p), colour, 28, 2, .07); st.punch(.92); },
    dispose() { st.dispose(); },
  };
}
