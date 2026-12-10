/* Food Tests Lab — the 3D practical bench (hyper-real, orbitable).
   Four zones on one bench: spotting tile (starch), electric water bath (glucose),
   Biuret rack (protein), emulsion rack (lipid). The scene only DISPLAYS state;
   every result is decided in activity.html (game state never depends on rAF). */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, steelTex, glowSprite, glowTex as glowTexture, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  starch: { theta: .05, phi: .78, dist: 3.2, target: [-3.2, .2, .1] },
  glucose: { theta: .35, phi: 1.0, dist: 3.4, target: [-.9, .55, 0] },
  protein: { theta: -.15, phi: 1.05, dist: 3.0, target: [1.3, .55, .05] },
  lipid: { theta: -.35, phi: 1.05, dist: 3.0, target: [3.3, .55, .05] },
  mystery: { theta: 0, phi: .78, dist: 7.2, target: [0, .1, .3] },
};
export const FOOD_COLOURS = { juice: 0xe8a33a, bread: 0xd9b27a, milk: 0xf4f1e6, egg: 0xf2edc4, potato: 0xefe4c0, oil: 0xe8c94a, sugar: 0xffffff, peanut: 0xb0784a, mystery: 0xb9e3ff };

function makeTube(liquidH = .32) {
  const g = new T.Group();
  const glass = mesh(new T.CylinderGeometry(.075, .075, .82, 28, 1, true), glassMat(0xffffff, .22), 0, .41, 0, false);
  const bottom = mesh(new T.SphereGeometry(.075, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xffffff, .22), 0, 0, 0, false);
  const lipRing = mesh(new T.TorusGeometry(.078, .008, 8, 28), glassMat(0xffffff, .5), 0, .82, 0, false); lipRing.rotation.x = Math.PI / 2;
  const liqMat = new T.MeshPhysicalMaterial({ color: C(0x2f6fe0), transparent: true, opacity: .9, roughness: .15, clearcoat: .6, transmission: 0 });
  const liquid = mesh(new T.CylinderGeometry(.066, .066, 1, 24), liqMat, 0, 0, 0, false);
  const cap = mesh(new T.SphereGeometry(.066, 20, 10, 0, 6.283, Math.PI / 2, Math.PI / 2), liqMat, 0, 0, 0, false);
  const cloud = mesh(new T.CylinderGeometry(.067, .067, 1, 24), new T.MeshStandardMaterial({ color: C(0xffffff), transparent: true, opacity: 0, roughness: .9 }), 0, 0, 0, false);
  g.add(glass, bottom, lipRing, liquid, cap, cloud);
  const api = { group: g, liqMat, cloud, h: liquidH,
    setLevel(h) { api.h = h; liquid.visible = cap.visible = h > .005; liquid.scale.y = Math.max(h, .001); liquid.position.y = h / 2; cloud.scale.y = Math.max(h * .55, .001); cloud.position.y = h - h * .55 / 2; },
    setColour(hex) { liqMat.color.copy(C(hex)); },
    setCloud(k) { cloud.material.opacity = k * .92; },
  };
  api.setLevel(liquidH);
  return api;
}

function rack(x, z) {
  const g = new T.Group(), wood = std(0x9a6a3c, .6, 0, { map: noiseTex("#9a6a3c", .25, 1400, [1, 1], 128, 4) });
  g.add(mesh(new T.BoxGeometry(.9, .04, .32), wood, 0, .02, 0));
  g.add(mesh(new T.BoxGeometry(.9, .04, .32), wood, 0, .42, 0));
  [-.43, .43].forEach(px => g.add(mesh(new T.BoxGeometry(.04, .44, .32), wood, px, .22, 0)));
  g.position.set(x, 0, z); return g;
}

function bottle(x, z, colour, labelText, labelBg = "#f6f1e3") {
  const g = new T.Group();
  g.add(mesh(new T.CylinderGeometry(.13, .14, .38, 28), glassMat(colour, .55), 0, .19, 0));
  g.add(mesh(new T.CylinderGeometry(.12, .12, .3, 28), new T.MeshStandardMaterial({ color: C(colour), transparent: true, opacity: .85, roughness: .2 }), 0, .16, 0, false));
  g.add(mesh(new T.CylinderGeometry(.05, .07, .08, 20), glassMat(colour, .6), 0, .42, 0));
  g.add(mesh(new T.CylinderGeometry(.06, .06, .07, 20), std(0x222222, .5), 0, .49, 0));
  const lab = canvasTex(256, 96, (c, w, h) => { c.fillStyle = labelBg; c.fillRect(0, 0, w, h); c.fillStyle = "#c22"; c.fillRect(0, 0, w, 10); c.fillStyle = "#111"; c.font = "bold 34px Arial"; c.textAlign = "center"; c.fillText(labelText, w / 2, 62); });
  const l = mesh(new T.CylinderGeometry(.142, .142, .14, 28, 1, true, -.9, 1.8), new T.MeshStandardMaterial({ map: lab, roughness: .6, transparent: true }), 0, .2, 0, false);
  g.add(l); g.position.set(x, 0, z); return g;
}

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.mystery, exposure: 1.1, shadowRange: 6, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 14, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .06 });
  if (!st) return null;
  const S = st.scene;
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2d3a"); gr.addColorStop(1, "#4e6170"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2c3d4a), 12, 30);

  /* bench, wall, shelf */
  const top = std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) });
  S.add(mesh(new T.BoxGeometry(9.6, .16, 3), top, 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(9.6, 1.6, 2.8), std(0x2f4150, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9c4c9"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  const wall = mesh(new T.PlaneGeometry(9.6, 3.2), std(0xffffff, .5, 0, { map: tiles }), 0, 1.6, -1.5); S.add(wall);
  S.add(mesh(new T.BoxGeometry(9.6, .06, .5), std(0xb8c2c8, .3, .6, { map: steelTex() }), 0, 1.9, -1.25));
  /* safety sign */
  const sign = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#1f5fbf"; g.beginPath(); g.arc(w / 2, h / 2, 120, 0, 6.283); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("WEAR", w / 2, 100); g.fillText("EYE", w / 2, 145); g.fillText("PROTECTION", w / 2, 190); });
  S.add(mesh(new T.PlaneGeometry(.7, .7), new T.MeshStandardMaterial({ map: sign, transparent: true }), 3.8, 2.6, -1.48, false));
  /* goggles on the bench */
  const gog = new T.Group(); gog.add(mesh(new T.TorusGeometry(.16, .025, 10, 30, Math.PI), std(0x1f5fbf, .5), 0, 0, 0)); [-.11, .11].forEach(x => gog.add(mesh(new T.SphereGeometry(.1, 20, 12, 0, 6.283, 0, 1.2), glassMat(0xbfe6ff, .45), x, -.02, .02))); gog.position.set(4.25, .08, .8); gog.rotation.x = -1.2; S.add(gog);

  /* ---------- zone A: spotting tile ---------- */
  const tile = new T.Group(); tile.position.set(-3.2, 0, .1);
  tile.add(mesh(new T.BoxGeometry(1.7, .1, .9), std(0xf8f8f6, .22), 0, .05, 0));
  /* the top face: 8 clearly shaded hollow wells (dark rim + shadowed bowl), drawn into a texture */
  const wellTex = canvasTex(680, 360, (g, w, h) => {
    g.fillStyle = "#f7f7f4"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const cx = w / 2 + (-.6 + (i % 4) * .4) / 1.7 * w, cy = h / 2 + (i < 4 ? -.2 : .2) / .9 * h, r = .15 / 1.7 * w;
      g.beginPath(); g.arc(cx + 3, cy + 4, r + 4, 0, 7); g.fillStyle = "rgba(0,0,0,.18)"; g.fill();
      const gr = g.createRadialGradient(cx + r * .35, cy + r * .4, r * .1, cx, cy, r);
      gr.addColorStop(0, "#eeeeea"); gr.addColorStop(.55, "#b4bab8"); gr.addColorStop(1, "#5f6765");
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = gr; g.fill();
      g.lineWidth = 7; g.strokeStyle = "#48504e"; g.stroke();
    }
  });
  tile.add(mesh(new T.PlaneGeometry(1.7, .9).rotateX(-Math.PI / 2), std(0xffffff, .25, 0, { map: wellTex }), 0, .1015, 0, false));
  const wells = [];
  for (let i = 0; i < 8; i++) {
    const x = -.6 + (i % 4) * .4, z = i < 4 ? -.2 : .2;
    tile.add(mesh(new T.TorusGeometry(.15, .012, 8, 36).rotateX(-Math.PI / 2), std(0xd9dcda, .3), x, .102, z));
    const liq = mesh(new T.CylinderGeometry(.12, .12, .012, 28), new T.MeshPhysicalMaterial({ color: C(0xffffff), roughness: .1, clearcoat: 1 }), x, .108, z, false); liq.visible = false;
    tile.add(liq); wells.push({ liq, x, z });
  }
  S.add(tile);
  S.add(bottle(-2.1, -.6, 0x7a3b10, "IODINE"));
  const dropper = new T.Group();
  dropper.add(mesh(new T.CylinderGeometry(.02, .012, .45, 12), glassMat(0xffffff, .5), 0, .22, 0, false));
  dropper.add(mesh(new T.SphereGeometry(.05, 16, 12), std(0x222222, .5), 0, .48, 0));
  dropper.position.set(-2.1, .36, -.6); S.add(dropper);
  const dropBall = mesh(new T.SphereGeometry(.03, 12, 10), new T.MeshPhysicalMaterial({ color: C(0x8a4a12), roughness: .05, clearcoat: 1 }), 0, 0, 0, false); dropBall.visible = false; S.add(dropBall);

  /* ---------- zone B: electric water bath ---------- */
  const bath = new T.Group(); bath.position.set(-.9, 0, 0);
  const steel = std(0xc0c8cc, .3, .8, { map: steelTex() });
  /* an OPEN-topped tank: floor + four walls + rolled rim, so the water is visible */
  bath.add(mesh(new T.BoxGeometry(1.5, .06, 1), steel, 0, .03, 0));
  bath.add(mesh(new T.BoxGeometry(1.5, .5, .05), steel, 0, .25, .475), mesh(new T.BoxGeometry(1.5, .5, .05), steel, 0, .25, -.475));
  bath.add(mesh(new T.BoxGeometry(.05, .5, 1), steel, .725, .25, 0), mesh(new T.BoxGeometry(.05, .5, 1), steel, -.725, .25, 0));
  const rimMat = std(0xe3e8ea, .25, .9);
  [[0, .5, .475, 1.56, .04], [0, .5, -.475, 1.56, .04]].forEach(p => bath.add(mesh(new T.BoxGeometry(p[3], .03, .07), rimMat, p[0], p[1], p[2])));
  [[.725, .5, 0], [-.725, .5, 0]].forEach(p => bath.add(mesh(new T.BoxGeometry(.07, .03, 1.02), rimMat, p[0], p[1], p[2])));
  bath.add(mesh(new T.BoxGeometry(1.4, .34, .9), new T.MeshPhysicalMaterial({ color: C(0x3aa6d8), transparent: true, opacity: .35, roughness: .05, depthWrite: false }), 0, .23, 0, false));
  const waterTop = mesh(new T.PlaneGeometry(1.4, .9, 24, 16), new T.MeshPhysicalMaterial({ color: C(0x8fd3f0), transparent: true, opacity: .75, roughness: .02, clearcoat: 1, side: T.DoubleSide }), 0, .4, 0, false);
  waterTop.rotation.x = -Math.PI / 2; bath.add(waterTop);
  /* wire tube holder across the tank */
  bath.add(mesh(new T.BoxGeometry(1.3, .015, .02), rimMat, 0, .48, -.1), mesh(new T.BoxGeometry(1.3, .015, .02), rimMat, 0, .48, .1));
  /* power knob + indicator lamp */
  bath.add(mesh(new T.CylinderGeometry(.05, .05, .04, 20), std(0x222222, .4), .5, .25, .52).rotateX(Math.PI / 2));
  const lamp = mesh(new T.SphereGeometry(.025, 12, 10), new T.MeshBasicMaterial({ color: 0x552222 }), .5, .38, .505, false); bath.add(lamp);
  let dispTemp = 20;
  const dispCanvas = document.createElement("canvas"); dispCanvas.width = 256; dispCanvas.height = 96;
  const dispTex = new T.CanvasTexture(dispCanvas); dispTex.encoding = T.sRGBEncoding;
  function drawDisp(t, timer) { const g = dispCanvas.getContext("2d"); g.fillStyle = "#081410"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#58ff9a"; g.font = "bold 44px monospace"; g.textAlign = "left"; g.fillText(`${Math.round(t)}°C`, 12, 56); g.font = "bold 24px monospace"; g.fillStyle = "#ffd75e"; g.fillText(timer || "", 150, 82); dispTex.needsUpdate = true; }
  drawDisp(20);
  bath.add(mesh(new T.PlaneGeometry(.6, .22), new T.MeshBasicMaterial({ map: dispTex, toneMapped: false }), 0, .25, .505, false));
  S.add(bath);
  S.add(rack(-.9, -.75));
  S.add(bottle(.05, -.65, 0x2f6fe0, "BENEDICT'S", "#eaf2ff"));
  const gTube = makeTube(0); gTube.group.position.set(-.9, .45, -.75); S.add(gTube.group);
  /* bubbles */
  const NB = 60, bPos = new Float32Array(NB * 3), r = rng(8);
  for (let i = 0; i < NB; i++) { bPos[i * 3] = -.9 + (r() - .5) * 1.2; bPos[i * 3 + 1] = .05 + r() * .38; bPos[i * 3 + 2] = (r() - .5) * .75; }
  const bGeo = new T.BufferGeometry(); bGeo.setAttribute("position", new T.BufferAttribute(bPos, 3));
  const bubbles = new T.Points(bGeo, new T.PointsMaterial({ color: 0xffffff, size: .035, transparent: true, opacity: 0, depthWrite: false })); S.add(bubbles);
  const NS = 70, sPos = new Float32Array(NS * 3), sSeed = [];
  for (let i = 0; i < NS; i++) { sPos[i * 3] = -.9 + (r() - .5) * 1.2; sPos[i * 3 + 1] = .42 + r() * .9; sPos[i * 3 + 2] = (r() - .5) * .75; sSeed.push(r()); }
  const sGeo = new T.BufferGeometry(); sGeo.setAttribute("position", new T.BufferAttribute(sPos, 3));
  const steam = new T.Points(sGeo, new T.PointsMaterial({ color: 0xc9d6de, size: .45, map: glowTexture(), transparent: true, opacity: 0, depthWrite: false }));
  steam.frustumCulled = false; S.add(steam);

  /* ---------- zone C: Biuret ---------- */
  S.add(rack(1.3, 0));
  S.add(bottle(2.1, -.55, 0x3d64d8, "BIURET", "#eef0ff"));
  const pTube = makeTube(0); pTube.group.position.set(1.3, .45, 0); S.add(pTube.group);

  /* ---------- zone D: emulsion ---------- */
  S.add(rack(3.3, 0));
  S.add(bottle(4.1, -.55, 0xe9f4ff, "ETHANOL", "#fff6e0"));
  S.add(bottle(4.4, .05, 0xcfe8ff, "WATER"));
  const lTube = makeTube(0); lTube.group.position.set(3.3, .45, 0); S.add(lTube.group);
  /* flame-free reminder: red hazard diamond near ethanol */
  const haz = canvasTex(128, 128, (g, w) => { g.translate(w / 2, w / 2); g.rotate(Math.PI / 4); g.fillStyle = "#fff"; g.fillRect(-42, -42, 84, 84); g.strokeStyle = "#d22"; g.lineWidth = 8; g.strokeRect(-42, -42, 84, 84); g.rotate(-Math.PI / 4); g.fillStyle = "#d22"; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(22, 2, 0, 26); g.quadraticCurveTo(-22, 2, 0, -26); g.fill(); });
  S.add(mesh(new T.PlaneGeometry(.22, .22), new T.MeshStandardMaterial({ map: haz, transparent: true }), 4.1, .25, -.41, false));

  /* ---------- food dishes along the front ---------- */
  const dishes = {};
  ["juice", "bread", "milk", "egg", "potato", "oil", "sugar", "peanut", "mystery"].forEach((k, i) => {
    const x = -4 + i * 1.0, z = 1.1, g = new T.Group(); g.position.set(x, 0, z);
    g.add(mesh(new T.CylinderGeometry(.28, .26, .05, 32), glassMat(0xffffff, .35), 0, .025, 0));
    let food;
    if (k === "bread") { food = mesh(new T.BoxGeometry(.3, .1, .26), std(0xd9b27a, .9, 0, { map: noiseTex("#d9b27a", .35, 900, [1, 1], 64, 3) }), 0, .08, 0); }
    else if (k === "potato") { food = mesh(new T.SphereGeometry(.15, 20, 14), std(0xc9a46a, .8, 0, { map: noiseTex("#b99257", .3, 700, [1, 1], 64, 6) }), 0, .12, 0); food.scale.set(1.3, .8, 1); }
    else if (k === "peanut") { food = new T.Group(); for (let j = 0; j < 6; j++) { const p = mesh(new T.SphereGeometry(.05, 12, 10), std(0xb0784a, .6), (j % 3 - 1) * .09, .07, (j < 3 ? -.05 : .05)); p.scale.set(1.5, 1, 1); food.add(p); } }
    else if (k === "sugar" || k === "mystery") { food = mesh(new T.ConeGeometry(.17, .12, 24), std(FOOD_COLOURS[k], .95), 0, .1, 0); }
    else { food = mesh(new T.CylinderGeometry(.24, .24, .03, 32), new T.MeshPhysicalMaterial({ color: C(FOOD_COLOURS[k]), roughness: .1, clearcoat: 1, transparent: k === "egg", opacity: k === "egg" ? .8 : 1 }), 0, .05, 0, false); }
    g.add(food);
    if (k === "mystery") { const s = glowSprite(0x6fd6ff, .9); s.position.y = .2; g.add(s); g.userData.glow = s; }
    S.add(g); dishes[k] = g;
  });

  /* idle motion: dust motes + gentle mystery glow pulse */
  const NM = 120, mPos = new Float32Array(NM * 3);
  for (let i = 0; i < NM; i++) { mPos[i * 3] = (r() - .5) * 9; mPos[i * 3 + 1] = r() * 2.6; mPos[i * 3 + 2] = (r() - .5) * 2.6; }
  const mGeo = new T.BufferGeometry(); mGeo.setAttribute("position", new T.BufferAttribute(mPos, 3));
  S.add(new T.Points(mGeo, new T.PointsMaterial({ color: 0xfff3d6, size: .02, transparent: true, opacity: .5, depthWrite: false })));

  const anim = { steam: 0, heat: 0, swirl: 0, shake: 0, sel: null };
  st.onFrame.push((dt, t) => {
    if (!reduced()) {
      for (let i = 0; i < NM; i++) { mPos[i * 3 + 1] += dt * .03; if (mPos[i * 3 + 1] > 2.6) mPos[i * 3 + 1] = 0; }
      mGeo.attributes.position.needsUpdate = true;
    }
    const gl = dishes.mystery.userData.glow; gl.material.opacity = .35 + Math.sin(t * 2.2) * .2;
    /* heating bubbles + steam */
    bubbles.material.opacity = anim.heat * .8;
    steam.material.opacity += ((anim.steam * .65) - steam.material.opacity) * Math.min(1, dt * 6);
    lamp.material.color.setHex(anim.heat > 0 || anim.steam > 0 ? 0xff5a3c : 0x552222);
    if (anim.heat > 0 && !reduced()) { for (let i = 0; i < NB; i++) { bPos[i * 3 + 1] += dt * (.15 + (i % 5) * .05) * anim.heat; if (bPos[i * 3 + 1] > .39) bPos[i * 3 + 1] = .05; } bGeo.attributes.position.needsUpdate = true; }
    if (steam.material.opacity > .005 && !reduced()) { for (let i = 0; i < NS; i++) { sPos[i * 3 + 1] += dt * (.18 + sSeed[i] * .25); sPos[i * 3] += Math.sin(t * .8 + i) * dt * .05; if (sPos[i * 3 + 1] > 1.5) { sPos[i * 3 + 1] = .42; sPos[i * 3] = -.9 + (sSeed[i] - .5) * 1.2; } } sGeo.attributes.position.needsUpdate = true; }
    if (!reduced()) { const p = waterTop.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + t * (1.5 + anim.heat * 3)) * Math.cos(p.getY(i) * 7 + t) * (.004 + anim.heat * .01)); p.needsUpdate = true; }
    /* swirl + shake are cosmetic decays */
    if (anim.swirl > 0) { anim.swirl = Math.max(0, anim.swirl - dt); const k = anim.swirl; pTube.group.rotation.z = reduced() ? 0 : Math.sin(t * 18) * .12 * k; pTube.group.position.x = 1.3 + (reduced() ? 0 : Math.cos(t * 18) * .03 * k); }
    if (anim.shake > 0) { anim.shake = Math.max(0, anim.shake - dt * 1.6); const k = anim.shake; lTube.group.position.y = .45 + (reduced() ? 0 : Math.abs(Math.sin(t * 26)) * .14 * k); lTube.group.rotation.z = reduced() ? 0 : Math.sin(t * 26) * .25 * k; }
    /* highlight the selected food dish */
    Object.entries(dishes).forEach(([k, g]) => { const on = k === anim.sel; g.position.y += ((on ? .08 + Math.sin(t * 3) * .02 : 0) - g.position.y) * Math.min(1, dt * 8); });
  });

  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.mystery); },
    select(food) { anim.sel = food; },
    /* starch */
    wellPos(i) { return new T.Vector3(-3.2 + wells[i].x, .2, .1 + wells[i].z); },
    sample(i, foodKey) { const w = wells[i]; w.liq.visible = true; w.liq.material.color.copy(C(FOOD_COLOURS[foodKey])); },
    clearWells() { wells.forEach(w => { w.liq.visible = false; }); },
    drop(i, colourAfter, done) {
      const w = wells[i], tx = -3.2 + w.x, tz = .1 + w.z, tok = (this._tok = (this._tok || 0) + 1);
      /* safety net on the wall clock: a second drop cancelling the first one's tweens must never leave the well the wrong colour */
      setTimeout(() => { w.liq.material.color.copy(C(colourAfter)); w.final = colourAfter; }, 2600);
      st.tween(dropper.position, { x: tx, y: .55, z: tz }, .55, { done: () => {
        dropBall.visible = true; dropBall.position.set(tx, .52, tz);
        st.tween(dropBall.position, { y: .12 }, .38, { ease: k => k * k, done: () => {
          dropBall.visible = false; st.burst(new T.Vector3(tx, .14, tz), 0x8a4a12, 14, 1.1, .05);
          const from = w.liq.material.color.clone(), to = C(colourAfter), o = { k: 0 };
          st.tween(o, { k: 1 }, 1.2, { done: () => { done && done(); if (this._tok === tok) st.tween(dropper.position, { x: -2.1, y: .36, z: -.6 }, .6); } });
          st.onFrame.push(function f() { w.liq.material.color.copy(from).lerp(to, o.k); if (o.k >= 1) st.onFrame.splice(st.onFrame.indexOf(f), 1); });
        } });
      } });
      if (reduced()) { w.liq.material.color.copy(C(colourAfter)); done && done(); }
    },
    /* generic tube helpers */
    tube(which) { return { glucose: gTube, protein: pTube, lipid: lTube }[which]; },
    fill(which, level, colour) { const tb = this.tube(which), o = { h: tb.h }; if (colour != null) tb.setColour(colour); st.tween(o, { h: level }, .7); st.onFrame.push(function f() { tb.setLevel(o.h); if (Math.abs(o.h - level) < 1e-4) st.onFrame.splice(st.onFrame.indexOf(f), 1); }); if (reduced()) tb.setLevel(level); },
    fade(which, colour, secs = 1.4) { const tb = this.tube(which), from = tb.liqMat.color.clone(), to = C(colour), o = { k: 0 }; st.tween(o, { k: 1 }, secs); st.onFrame.push(function f() { tb.liqMat.color.copy(from).lerp(to, o.k); if (o.k >= 1) st.onFrame.splice(st.onFrame.indexOf(f), 1); }); if (reduced()) tb.setColour(colour); },
    cloud(k) { const o = { k: lTube.cloud.material.opacity / .92 }; st.tween(o, { k }, 1.2); st.onFrame.push(function f() { lTube.setCloud(o.k); if (Math.abs(o.k - k) < 1e-3) st.onFrame.splice(st.onFrame.indexOf(f), 1); }); if (reduced()) lTube.setCloud(k); },
    resetTube(which) { const tb = this.tube(which); tb.setLevel(0); tb.setCloud(0); if (which === "glucose") st.tween(gTube.group.position, { x: -.9, y: .45, z: -.75 }, .5); },
    intoBath(on) { st.tween(gTube.group.position, on ? { x: -.9, y: .12, z: 0 } : { x: -.9, y: .45, z: -.75 }, .8); },
    heat(k) { anim.heat = k; },
    steam(k) { anim.steam = k; },
    display(t, timer) { if (Math.round(t) !== Math.round(dispTemp) || timer !== undefined) { dispTemp = t; drawDisp(t, timer); } },
    swirl() { anim.swirl = 1.4; st.burst(new T.Vector3(1.3, .95, 0), 0xb58cff, 10, .8, .04); },
    shake() { anim.shake = 1; },
    burst(where, colour) { const p = { starch: [-3.2, .4, .1], glucose: [-.9, .8, 0], protein: [1.3, 1.1, 0], lipid: [3.3, 1.1, 0], mystery: [0, 1, 1] }[where] || [0, 1, 0]; st.burst(new T.Vector3(...p), colour, 28, 2, .07); st.punch(.92); },
    dispose() { st.dispose(); },
  };
}
