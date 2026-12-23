/* Leaf Light Lab: a sunlit glasshouse (orbitable). Glass walls and roof with white frames, sunbeams, potted plants on the staging,
   and a wooden bench with a rack of four indicator tubes plus a movable lamp. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  tubes: { theta: .06, phi: 1.28, dist: 5.6, target: [0, 1.95, 0] },
  lamp: { theta: -.35, phi: 1.18, dist: 7.4, target: [1.6, 1.5, 0] },
  whole: { theta: .15, phi: 1.1, dist: 9.2, target: [0, 1.9, 0] },
};
/* indicator colour scale: 0 purple (low CO2) ... 2 orange (air) ... 4 yellow (high CO2) */
export const COL = { purple: 0x8a3b9e, pink: 0xc0508a, orange: 0xf08432, amber: 0xf2b035, yellow: 0xf4d23a };
export const SCALE = [COL.purple, COL.pink, COL.orange, COL.amber, COL.yellow];
export const SLOT = { control: 0, foil: 1, nocover: 2, muslin: 3 };
const TX = [-.95, -.32, .32, .95];

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.12, shadowRange: 9, sunPos: [-5, 9, 6], envTop: "#9fd0ff", limits: { minDist: 1.8, maxDist: 13, minPhi: .4, maxPhi: 1.5 }, fitAspect: 1.55, swayAmp: .03 });
  if (!st) return null;
  const S = st.scene, r = rng(33);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5aa6e6"); gr.addColorStop(.6, "#bfe4ff"); gr.addColorStop(1, "#e9f6e0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0xcfeaff), 14, 34);
  /* floor: stone tiles; low brick base; garden outside */
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b9b2a4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8f887a"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 60},${85 + r() * 55},${75 + r() * 50},.15)`; g.fillRect(r() * w, r() * h, 3, 3); } });
  tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(8, 4);
  S.add(mesh(new T.BoxGeometry(12, .2, 5.4), std(0xb9b2a4, .85, .02, { map: tile }), 0, -.1, .2, false));
  const grass = noiseTex("#4f8f3a", .22, 6000, [10, 6], 256, 4);
  S.add(mesh(new T.PlaneGeometry(60, 40), std(0x4f8f3a, 1, 0, { map: grass }), 0, -.25, -12, false).rotateX(-Math.PI / 2));
  /* glass house shell: white frame with glass panes */
  const frame = std(0xf2f4f6, .45, .3);
  const pane = glassMat(0xd8f0ff, .12);
  const H = 3.6, W = 5.7;
  for (const sx of [-1, 1]) {
    S.add(mesh(new T.BoxGeometry(.1, H, 5), pane, sx * W, H / 2, .2, false));
    for (let i = 0; i <= 5; i++) S.add(mesh(new T.BoxGeometry(.1, H, .08), frame, sx * W, H / 2, -2.3 + i * 1, false));
    S.add(mesh(new T.BoxGeometry(.12, .08, 5), frame, sx * W, 1.2, .2, false), mesh(new T.BoxGeometry(.14, .14, 5.2), frame, sx * W, H, .2, false), mesh(new T.BoxGeometry(.3, 1.1, 5), std(0x9c4f35, .9), sx * W, .5, .2));
  }
  S.add(mesh(new T.BoxGeometry(W * 2, H, .08), pane, 0, H / 2, -2.3, false));
  for (let i = -5; i <= 5; i++) S.add(mesh(new T.BoxGeometry(.08, H, .1), frame, i * 1.0 + .5, H / 2, -2.3, false));
  S.add(mesh(new T.BoxGeometry(W * 2, .1, .1), frame, 0, 1.2, -2.3, false), mesh(new T.BoxGeometry(W * 2 + .3, 1.1, .3), std(0x9c4f35, .9), 0, .5, -2.35));
  /* pitched roof (glass) seen from inside as rafters */
  for (const sx of [-1, 1]) { const rf = mesh(new T.BoxGeometry(W + .4, .06, 5.2), glassMat(0xd8f0ff, .1), sx * W / 2, H + 1.1, .2, false); rf.rotation.z = -sx * .39; S.add(rf); for (let i = 0; i <= 5; i++) { const b = mesh(new T.BoxGeometry(W + .4, .1, .1), frame, sx * W / 2, H + 1.1, -2.3 + i, false); b.rotation.z = -sx * .39; S.add(b); } }
  S.add(mesh(new T.BoxGeometry(.14, .14, 5.2), frame, 0, H + 2.2, .2, false));
  /* sunbeams */
  const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,244,200,.55)"); gr.addColorStop(1, "rgba(255,244,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, "rgba(0,0,0,.9)"); gx.addColorStop(.5, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,.9)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const beams = [];
  for (const [x, z, w] of [[-3.4, -1, .9], [-1.3, -1.6, 1.2], [2.5, -1.2, 1], [4, 0, .7]]) { const b = mesh(new T.PlaneGeometry(w, 5.2), new T.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), x, 3.1, z, false); b.rotation.z = -.28; b.rotation.y = .3; S.add(b); beams.push(b); }
  /* plants: terracotta pots with leafy shoots */
  const terra = noiseTex("#b8643c", .16, 3000, [2, 1], 128, 9);
  const greens = [0x3f8f35, 0x56a542, 0x2e7a38, 0x6fb24a];
  const leafGeo = new T.SphereGeometry(.2, 12, 8); leafGeo.scale(1, .12, 1.7);
  function plant(x, z, s, y0, seed, flower) {
    const g = new T.Group(); g.position.set(x, y0, z); g.scale.setScalar(s);
    g.add(mesh(new T.CylinderGeometry(.3, .22, .42, 18), std(0xb8643c, .9, 0, { map: terra }), 0, .21, 0), mesh(new T.CylinderGeometry(.29, .29, .05, 18), std(0x3a2a1c, 1), 0, .42, 0, false));
    const rr = rng(seed);
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + rr(), h = .5 + rr() * .75; const stem = mesh(new T.CylinderGeometry(.012, .018, h, 5), std(0x2f6b2c, .8), Math.cos(a) * .1, .42 + h / 2, Math.sin(a) * .1, false); stem.rotation.z = Math.cos(a) * .35; stem.rotation.x = Math.sin(a) * .35; g.add(stem);
      const lf = mesh(leafGeo, std(greens[i % 4], .6, 0, { side: T.DoubleSide }), Math.cos(a) * (.1 + h * .3), .45 + h * .85, Math.sin(a) * (.1 + h * .3), false); lf.rotation.y = -a; lf.rotation.z = .35 + rr() * .3; g.add(lf); }
    if (flower) for (let i = 0; i < 3; i++) g.add(mesh(new T.SphereGeometry(.07, 10, 8), std(flower, .5), (rr() - .5) * .5, 1.05 + rr() * .5, (rr() - .5) * .5, false));
    S.add(g); return g;
  }
  const fcols = [0xe84b6a, 0xf6c445, 0xffffff, 0xb36ad6];
  for (const sx of [-1, 1]) { S.add(mesh(new T.BoxGeometry(.9, .08, 4.4), std(0x8a5e34, .6, .05, { map: noiseTex("#8a5e34", .18, 3000, [4, 1], 256, 15) }), sx * 5.0, .9, .1), mesh(new T.BoxGeometry(.1, .9, 4.2), std(0x6a4526, .8), sx * 4.6, .45, .1), mesh(new T.BoxGeometry(.1, .9, 4.2), std(0x6a4526, .8), sx * 5.4, .45, .1)); for (let i = 0; i < 7; i++) plant(sx * 5.0, -1.8 + i * .62, .75 + (i % 3) * .1, .94, 100 + i * 7 + (sx > 0 ? 40 : 0), i % 2 ? fcols[i % 4] : 0); }
  for (let i = 0; i < 4; i++) plant(-3.6 + i * 2.4, -1.75, 1.05, 0, 300 + i, fcols[i]);
  /* hanging baskets */
  for (const x of [-2.4, 2.4]) { const hb = new T.Group(); hb.position.set(x, 3.1, -1.3); hb.add(mesh(new T.CylinderGeometry(.01, .01, 1.2, 5), std(0x333333), 0, .6, 0, false), mesh(new T.SphereGeometry(.3, 16, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), std(0x7a5a38, .9), 0, 0, 0)); for (let i = 0; i < 7; i++) { const a = i * .9; const lf = mesh(leafGeo, std(greens[i % 4], .6, 0, { side: T.DoubleSide }), Math.cos(a) * .3, .08, Math.sin(a) * .3, false); lf.rotation.y = -a; lf.rotation.z = -.6; hb.add(lf); } S.add(hb); }
  /* the bench */
  const wood = noiseTex("#9a6a3a", .18, 4000, [5, 1], 256, 21);
  S.add(mesh(new T.BoxGeometry(6.6, .16, 1.5), std(0x9a6a3a, .55, .05, { map: wood }), 0, .88, 0), mesh(new T.BoxGeometry(.16, .88, 1.3), std(0x5a3c22, .8), -3.1, .44, 0), mesh(new T.BoxGeometry(.16, .88, 1.3), std(0x5a3c22, .8), 3.1, .44, 0), mesh(new T.BoxGeometry(6, .1, .1), std(0x5a3c22, .8), 0, .3, -.55));
  S.add(mesh(new T.BoxGeometry(.5, .35, .4), std(0x2a6f3c, .6), -2.6, 1.14, .2));
  /* watering can */
  const can = new T.Group(); can.position.set(-2.4, .96, .15); can.add(mesh(new T.CylinderGeometry(.22, .24, .4, 18), std(0x3f78b5, .4, .6), 0, .2, 0), mesh(new T.CylinderGeometry(.02, .035, .5, 8), std(0x3f78b5, .4, .6), .3, .3, 0)); can.children[1].rotation.z = -.9; S.add(can);

  /* ---------- tube rack ---------- */
  const rack = new T.Group(); rack.position.set(0, .96, 0); S.add(rack);
  rack.add(mesh(new T.BoxGeometry(2.5, .06, .5), std(0x8a5e34, .6), 0, .03, 0), mesh(new T.BoxGeometry(2.5, .05, .5), std(0x8a5e34, .6), 0, 1.0, 0));
  rack.add(mesh(new T.BoxGeometry(.06, 1.0, .5), std(0x8a5e34, .6), -1.22, .5, 0), mesh(new T.BoxGeometry(.06, 1.0, .5), std(0x8a5e34, .6), 1.22, .5, 0));
  const tubes = TX.map((x, i) => {
    const g = new T.Group(); g.position.set(x, .06, 0); rack.add(g);
    g.add(mesh(new T.CylinderGeometry(.19, .19, 1.55, 28, 1, true), glassMat(0xeaf8ff, .35), 0, .82, 0, false), mesh(new T.SphereGeometry(.19, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xeaf8ff, .35), 0, .06, 0, false));
    const liq = mesh(new T.CylinderGeometry(.175, .175, 1, 28), new T.MeshPhysicalMaterial({ color: C(COL.orange), transparent: true, opacity: .85, roughness: .1, depthWrite: false }), 0, .3, 0, false); liq.scale.y = .01; liq.visible = false; g.add(liq);
    const gauze = mesh(new T.CylinderGeometry(.18, .18, .02, 24), new T.MeshStandardMaterial({ color: C(0xd9d6c8), roughness: 1, transparent: true, opacity: .85 }), 0, .62, 0, false); gauze.visible = false; g.add(gauze);
    const leaf = new T.Group(); leaf.visible = false; g.add(leaf);
    const lm = mesh(new T.SphereGeometry(.2, 14, 10), std(0x3f9a3a, .5, 0, { side: T.DoubleSide }), 0, 0, 0, false); lm.scale.set(.55, 1.5, .09); leaf.add(lm);
    leaf.add(mesh(new T.CylinderGeometry(.006, .006, .5, 5), std(0x2e7a38, .7), 0, 0, .01, false));
    const cover = new T.Group(); cover.visible = false; g.add(cover);
    const bung = mesh(new T.CylinderGeometry(.19, .15, .2, 20), std(0xb07a52, .9), 0, 1.65, 0); bung.visible = false; g.add(bung);
    const NB = 18, bp = new Float32Array(NB * 3); for (let k = 0; k < NB; k++) bp[k * 3 + 1] = -9;
    const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.BufferAttribute(bp, 3)); const gasP = new T.Points(bg, new T.PointsMaterial({ color: 0xffffff, size: .05, transparent: true, opacity: .8, depthWrite: false })); gasP.visible = false; g.add(gasP);
    const tag = canvasTex(256, 96, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#222"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText(["control", "foil", "no cover", "muslin"][i], w / 2, 62); });
    g.add(mesh(new T.PlaneGeometry(.56, .21), new T.MeshBasicMaterial({ map: tag, toneMapped: false }), 0, 2.0, .05, false));
    return { g, liq, gauze, leaf, lm, cover, bung, gasP, bg, bp, NB, gas: false, h: 1.1 };
  });
  /* ---------- the lamp ---------- */
  const lamp = new T.Group(); S.add(lamp);
  lamp.add(mesh(new T.CylinderGeometry(.32, .36, .06, 20), std(0x2c3238, .4, .6), 0, .03, 0), mesh(new T.CylinderGeometry(.03, .03, 1.5, 10), std(0x9aa0a6, .3, .85), 0, .8, 0));
  const head = new T.Group(); head.position.set(0, 1.62, 0); lamp.add(head);
  head.add(mesh(new T.ConeGeometry(.3, .4, 20, 1, true), new T.MeshStandardMaterial({ color: C(0xd8d8d8), roughness: .3, metalness: .7, side: T.DoubleSide }), 0, 0, 0), mesh(new T.SphereGeometry(.14, 16, 12), new T.MeshStandardMaterial({ color: C(0xfff3c4), emissive: C(0xffe08a), emissiveIntensity: 1.8 }), 0, -.1, 0, false));
  const spot = new T.SpotLight(C(0xfff0cc), 0, 14, .7, .5, 1.2); spot.position.set(0, 0, 0); spot.castShadow = true; head.add(spot); const tgt = new T.Object3D(); head.add(tgt); spot.target = tgt;
  const glowSp = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,240,180,.95)"); gr.addColorStop(1, "rgba(255,240,180,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glowSp.scale.set(1.5, 1.5, 1); glowSp.position.set(0, -.1, 0); head.add(glowSp);
  let lampOn = 0;
  function placeLamp(mode, cm) {
    if (mode === "dist") { const x = 1.45 + cm / 70 * 2.2; lamp.position.set(x, .96, 0); head.rotation.set(0, 0, 0); head.position.set(0, 1.0, 0); head.rotation.z = Math.PI / 2 * .98; tgt.position.set(0, 1.2, 0); }
    else { lamp.position.set(1.95, .96, .55); head.position.set(0, 1.62, 0); head.rotation.set(0, 0, 1.0); tgt.position.set(0, 1.5, 0); }
  }
  placeLamp("tubes", 30);
  /* pollen / dust motes in the sunbeams and a butterfly */
  const NM = 120, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 11; mp[i * 3 + 1] = r() * 3.4; mp[i * 3 + 2] = (r() - .5) * 4.4; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); S.add(new T.Points(mg, new T.PointsMaterial({ color: 0xfff6d0, size: .03, transparent: true, opacity: .75, depthWrite: false })));
  const bf = new T.Group(); const wingG = new T.PlaneGeometry(.18, .12); const wl = mesh(wingG, new T.MeshBasicMaterial({ color: 0xff9a2e, side: T.DoubleSide }), -.09, 0, 0, false), wr = mesh(wingG, new T.MeshBasicMaterial({ color: 0xff9a2e, side: T.DoubleSide }), .09, 0, 0, false); bf.add(wl, wr); S.add(bf);
  st.onFrame.push((dt, t) => {
    if (!reduced()) {
      for (let i = 0; i < NM; i++) { mp[i * 3 + 1] += dt * .03; mp[i * 3] += Math.sin(t * .5 + i) * dt * .02; if (mp[i * 3 + 1] > 3.6) mp[i * 3 + 1] = 0; } mg.attributes.position.needsUpdate = true;
      beams.forEach((b, i) => { b.material.opacity = .8 + Math.sin(t * .6 + i) * .2; });
      bf.position.set(Math.sin(t * .35) * 3.6, 2.2 + Math.sin(t * .9) * .4, -.9 + Math.cos(t * .35) * .8); bf.rotation.y = Math.cos(t * .35) * .6; const fl = Math.sin(t * 16) * .7; wl.rotation.y = fl; wr.rotation.y = -fl;
    }
    tubes.forEach(tb => { if (tb.gas) { tb.gasP.visible = true; for (let k = 0; k < tb.NB; k++) { if (tb.bp[k * 3 + 1] < 0 || tb.bp[k * 3 + 1] > tb.h + .3) { tb.bp[k * 3] = (r() - .5) * .22; tb.bp[k * 3 + 1] = .2 + r() * .2; tb.bp[k * 3 + 2] = (r() - .5) * .22; } tb.bp[k * 3 + 1] += dt * .35; } tb.bg.attributes.position.needsUpdate = true; } else tb.gasP.visible = false; });
    glowSp.material.opacity = lampOn ? .85 + Math.sin(t * 8) * .05 : 0; spot.intensity = lampOn * 2.6;
  });
  const slotOf = k => tubes[typeof k === "number" ? k : SLOT[k]];
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    lamp(mode, cm) { placeLamp(mode, cm); },
    lampOn(on) { lampOn = on ? 1 : 0; },
    /* per-tube controls; k is a cover name (control|foil|nocover|muslin) */
    reset(k) { const tb = slotOf(k); tb.liq.visible = false; tb.gauze.visible = false; tb.leaf.visible = false; tb.cover.clear(); tb.cover.visible = false; tb.bung.visible = false; tb.gas = false; tb.liq.material.color.set(C(COL.orange)); },
    indicator(k, ml) { const tb = slotOf(k); tb.liq.visible = true; const sc = Math.max(.05, ml / 2 * .22); st.tween(tb.liq.scale, { y: sc }, .5); tb.liq.position.y = .05 + sc / 2; },
    leaf(k, size, dip) { const tb = slotOf(k); tb.gauze.visible = !dip; tb.leaf.visible = true; tb.leaf.scale.setScalar(size); tb.leaf.position.set(0, dip ? .2 : .98 + (size - 1) * .1, 0); tb.leaf.rotation.z = dip ? .15 : .08; tb.lm.material.color.set(C(dip ? 0x5aa844 : 0x3f9a3a)); },
    cover(k, kind) { const tb = slotOf(k); tb.cover.clear(); tb.cover.visible = kind !== "none"; if (kind === "foil") tb.cover.add(mesh(new T.CylinderGeometry(.215, .215, 1.5, 28, 1, true), new T.MeshStandardMaterial({ color: C(0xc9ccd1), roughness: .25, metalness: .95, side: T.DoubleSide }), 0, .82, 0)); if (kind === "muslin") tb.cover.add(mesh(new T.CylinderGeometry(.215, .215, 1.5, 28, 1, true), new T.MeshStandardMaterial({ color: C(0xf4efe0), roughness: 1, transparent: true, opacity: .62, side: T.DoubleSide }), 0, .82, 0, false)); },
    seal(k, on) { const tb = slotOf(k); tb.bung.visible = true; if (on) { tb.bung.position.y = 1.65; st.tween(tb.bung.position, { y: 1.48 }, .4); } else tb.bung.position.y = 1.78; },
    colorMix(k, a, b, f) { slotOf(k).liq.material.color.copy(C(a)).lerp(C(b), f); },
    color(k, hex, t = 1) { const c = C(hex); st.tween(slotOf(k).liq.material.color, { r: c.r, g: c.g, b: c.b }, t); },
    gas(k, on, h = 1.1) { const tb = slotOf(k); tb.gas = on; tb.h = h; },
    burst(hex, k) { const tb = slotOf(k == null ? "nocover" : k); st.burst(new T.Vector3(TX[tubes.indexOf(tb)], 2.5, 0), hex, 24, 2, .07); st.punch(.94); },
    dispose() { st.dispose(); },
  };
}
