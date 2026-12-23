/* Potometer Lab: a sunny school rooftop garden (orbitable). Paving, brick parapet, planters, hedge, blue sky, a timber table with a real
   potometer (leafy shoot, water-filled tube, capillary tube with a millimetre scale and a moving air bubble, reservoir beaker),
   a fan on a stand, a lamp on a rail, a heater and a clear bag. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  tube: { theta: .05, phi: 1.3, dist: 5.4, target: [0, 1.9, 0] },
  shoot: { theta: -.35, phi: 1.2, dist: 4.4, target: [-.9, 2.5, 0] },
  whole: { theta: .1, phi: 1.12, dist: 10.5, target: [0, 1.6, 0] },
};
export const BUB = { x0: -.55, x1: 1.55, y: 1.12 };

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.15, shadowRange: 9, sunPos: [5, 9, 6], envTop: "#bfe0ff", limits: { minDist: 2.2, maxDist: 15, minPhi: .4, maxPhi: 1.5 }, fitAspect: 1.7, swayAmp: .02 });
  if (!st) return null;
  const S = st.scene, r = rng(77);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5aa7e8"); gr.addColorStop(.7, "#bfe0fa"); gr.addColorStop(1, "#f4f1e0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0xcfe4f2), 15, 34);
  /* paving */
  const pave = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#b9b2a4"; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(${90 + r() * 40},${85 + r() * 35},${75 + r() * 30},.35)`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } });
  pave.repeat.set(3, 2); S.add(mesh(new T.BoxGeometry(14, .2, 8), std(0xb9b2a4, .9, 0, { map: pave }), 0, -.1, 0, false));
  /* brick parapet and planters, hedge */
  const brick = noiseTex("#a9553a", .12, 3500, [6, 1], 256, 5);
  S.add(mesh(new T.BoxGeometry(14, 1.0, .35), std(0xa9553a, .9, 0, { map: brick }), 0, .5, -4, false), mesh(new T.BoxGeometry(.35, 1.0, 8), std(0xa9553a, .9, 0, { map: brick }), -7, .5, 0, false), mesh(new T.BoxGeometry(.35, 1.0, 8), std(0xa9553a, .9, 0, { map: brick }), 7, .5, 0, false));
  const leafMat = std(0x3f8f3a, .8), leaf2 = std(0x62b04a, .8);
  for (let i = 0; i < 38; i++) { const b = mesh(new T.SphereGeometry(.4 + r() * .25, 12, 10), i % 2 ? leafMat : leaf2, -6.6 + i * .36, 1.5 + r() * .35, -4.05, false); b.scale.y = .8; S.add(b); }
  for (const x of [-5.4, -4.4, 5.0, 6.0]) { S.add(mesh(new T.CylinderGeometry(.34, .26, .5, 14), std(0xc66a3b, .8), x, .25, -3.2)); for (let k = 0; k < 5; k++) S.add(mesh(new T.SphereGeometry(.2, 10, 8), k % 2 ? leafMat : leaf2, x + (r() - .5) * .3, .75 + r() * .2, -3.2 + (r() - .5) * .3)); S.add(mesh(new T.SphereGeometry(.07, 8, 6), std(0xff5a7a, .5), x, 1.05, -3.2, false)); }
  /* timber table */
  const wood = std(0xb77d3e, .5, .05, { map: noiseTex("#b77d3e", .15, 3000, [4, 1], 256, 5) });
  S.add(mesh(new T.BoxGeometry(4.6, .14, 1.6), wood, .3, .9, 0));
  for (const dx of [-1.9, 2.5]) for (const dz of [-.65, .65]) S.add(mesh(new T.BoxGeometry(.12, .9, .12), std(0x6a4a28, .7), dx, .45, dz));
  /* ---- the potometer ---- */
  const PO = new T.Group(); S.add(PO);
  const gl = glassMat(0xeaf8ff, .28);
  /* vertical shoot tube (left) */
  const shootX = -1.05;
  PO.add(mesh(new T.CylinderGeometry(.13, .13, 1.1, 20, 1, true), gl, shootX, 1.6, 0, false));
  const water1 = mesh(new T.CylinderGeometry(.115, .115, 1.0, 20), new T.MeshPhysicalMaterial({ color: C(0x7ec8ff), transparent: true, opacity: .45, roughness: .05, depthWrite: false }), shootX, 1.58, 0, false); PO.add(water1);
  PO.add(mesh(new T.CylinderGeometry(.19, .15, .22, 20), std(0xd6584a, .6), shootX, 2.2, 0));
  /* U-bend to the capillary: horizontal glass tube with scale */
  PO.add(mesh(new T.CylinderGeometry(.05, .05, 2.5, 14, 1, true), gl, .3, BUB.y, 0, false).rotateZ(Math.PI / 2));
  const cap = PO.children[PO.children.length - 1]; cap.position.set(.5, BUB.y, 0);
  PO.add(mesh(new T.CylinderGeometry(.045, .045, .72, 12, 1, true), gl, -.85, 1.0, 0, false), mesh(new T.CylinderGeometry(.045, .045, .72, 12, 1, true), gl, -.85, 1.0, 0, false));
  PO.children[PO.children.length - 1].visible = false;
  /* vertical water arm from shoot tube down to the capillary start */
  PO.add(mesh(new T.CylinderGeometry(.05, .05, .5, 12, 1, true), gl, -.58, .94, 0, false));
  const water2 = mesh(new T.CylinderGeometry(.04, .04, 2.1, 10), new T.MeshPhysicalMaterial({ color: C(0x7ec8ff), transparent: true, opacity: .5, roughness: .05, depthWrite: false }), .5, BUB.y, 0, false); water2.rotation.z = Math.PI / 2; PO.add(water2);
  /* mm ruler under the capillary */
  const ruler = canvasTex(1024, 96, (g, w, h) => { g.fillStyle = "#f6f2d8"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "bold 28px sans-serif"; g.textAlign = "center"; for (let i = 0; i <= 100; i++) { const x = 12 + i * (w - 24) / 100; const big = i % 10 === 0; g.fillRect(x - 1, 0, 2, big ? 44 : (i % 5 === 0 ? 30 : 18)); if (big) g.fillText(String(i), x, 76); } });
  ruler.encoding = T.sRGBEncoding; PO.add(mesh(new T.BoxGeometry(2.1, .17, .03), new T.MeshBasicMaterial({ map: ruler, toneMapped: false }), .5, BUB.y - .17, .09, false));
  /* the air bubble */
  const bubble = mesh(new T.SphereGeometry(.052, 16, 12), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .85, roughness: .05, transmission: 0 }), BUB.x0, BUB.y, 0, false); bubble.scale.set(1.9, 1, 1); PO.add(bubble);
  /* reservoir beaker with tap tube at the right end */
  PO.add(mesh(new T.CylinderGeometry(.34, .3, .7, 28, 1, true), gl, 1.9, 1.35, 0, false), mesh(new T.CylinderGeometry(.3, .3, .5, 26), new T.MeshPhysicalMaterial({ color: C(0x7ec8ff), transparent: true, opacity: .5, roughness: .05, depthWrite: false }), 1.9, 1.2, 0, false));
  const tubeR = mesh(new T.CylinderGeometry(.025, .025, .9, 10), std(0xd6584a, .5), 1.55, 1.33, 0, false); tubeR.rotation.z = 1.2; PO.add(tubeR);
  /* clamp stand */
  S.add(mesh(new T.CylinderGeometry(.04, .04, 2.2, 10), std(0x333a40, .4, .8), shootX - .35, 2.05, -.35), mesh(new T.BoxGeometry(.5, .06, .4), std(0x333a40, .4, .8), shootX - .25, .98, -.35));
  /* the leafy shoot */
  const shoot = new T.Group(); shoot.position.set(shootX, 2.28, 0); S.add(shoot);
  shoot.add(mesh(new T.CylinderGeometry(.03, .04, 1.2, 10), std(0x6d8f3a, .7), 0, -.3, 0));
  const leaves = [], lm = std(0x3d9c3a, .55, 0, { side: T.DoubleSide });
  for (let i = 0; i < 9; i++) { const g = new T.Group(); const a = i * 2.4, h = -.1 + i * .14; g.position.set(0, h, 0); g.rotation.y = a; const lf = mesh(new T.SphereGeometry(.34, 16, 12), lm, .36, .08 + (i % 3) * .04, 0); lf.scale.set(1.0, .12, .75); g.add(lf, mesh(new T.CylinderGeometry(.012, .014, .3, 6), std(0x6d8f3a, .7), .15, .03, 0).rotateZ(1.4)); shoot.add(g); leaves.push(g); }
  /* a clear plastic bag (humidity) */
  const bag = mesh(new T.SphereGeometry(.85, 24, 18), new T.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: .26, roughness: .15, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), shootX, 2.65, 0, false); bag.scale.set(.95, 1.15, .95); bag.visible = false; S.add(bag);
  /* fan on a stand (wind) */
  const fan = new T.Group(); fan.position.set(-3.1, 2.1, .4); S.add(fan);
  S.add(mesh(new T.CylinderGeometry(.04, .05, 1.9, 10), std(0x333a40, .4, .8), -3.1, 1.1, .4), mesh(new T.CylinderGeometry(.35, .4, .08, 20), std(0x333a40, .4, .8), -3.1, .05, .4));
  fan.add(mesh(new T.TorusGeometry(.5, .035, 10, 32), std(0x9aa3ad, .3, .8), 0, 0, 0), mesh(new T.CylinderGeometry(.09, .09, .14, 14), std(0x2a2f36, .4, .6), 0, 0, 0).rotateX(Math.PI / 2));
  const blades = new T.Group(); for (let i = 0; i < 4; i++) { const b = mesh(new T.BoxGeometry(.4, .16, .015), std(0xe8442f, .5), .24, 0, 0); b.rotation.z = .25; const g = new T.Group(); g.rotation.z = i * Math.PI / 2; g.add(b); blades.add(g); } fan.add(blades); fan.rotation.y = Math.PI / 2.4;
  /* lamp on a rail */
  const lamp = new T.Group(); lamp.position.set(2.7, 2.3, 0); S.add(lamp);
  lamp.add(mesh(new T.CylinderGeometry(.04, .04, 1.4, 10), std(0x333a40, .4, .8), 0, -.7, 0), mesh(new T.ConeGeometry(.32, .45, 22, 1, true), std(0xe8e8e0, .4, .5, { side: T.DoubleSide }), 0, .05, 0).rotateZ(Math.PI / 2), mesh(new T.SphereGeometry(.14, 14, 10), new T.MeshBasicMaterial({ color: C(0xfff2b0), toneMapped: false }), -.18, .05, 0, false));
  const lampGlow = mesh(new T.SphereGeometry(.34, 16, 12), new T.MeshBasicMaterial({ color: C(0xffe9a0), transparent: true, opacity: .0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), -.2, .05, 0, false); lamp.add(lampGlow);
  S.add(mesh(new T.BoxGeometry(5.2, .05, .12), std(0x8a8f96, .4, .7), .3, 1.55 + .85, -.4, false));
  lamp.rotation.y = 0;
  /* heater block */
  const heater = new T.Group(); heater.position.set(.5, 1.02, .55); S.add(heater);
  heater.add(mesh(new T.BoxGeometry(.9, .1, .35), std(0x2a2f36, .5, .5), 0, 0, 0));
  const heatGlow = mesh(new T.BoxGeometry(.78, .03, .26), new T.MeshBasicMaterial({ color: C(0xff7a3c), toneMapped: false }), 0, .07, 0, false); heatGlow.material.transparent = true; heatGlow.material.opacity = .15; heater.add(heatGlow);
  /* wind streaks + vapour puffs */
  const NW = 26, wp = new Float32Array(NW * 3); for (let k = 0; k < NW; k++) wp[k * 3 + 1] = -9;
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(wp, 3)); const wind = new T.Points(wg, new T.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .7, depthWrite: false })); S.add(wind);
  const NV = 24, vp = new Float32Array(NV * 3); for (let k = 0; k < NV; k++) vp[k * 3 + 1] = -9;
  const vg = new T.BufferGeometry(); vg.setAttribute("position", new T.BufferAttribute(vp, 3)); const vap = new T.Points(vg, new T.PointsMaterial({ color: 0xbfe9ff, size: .08, transparent: true, opacity: .6, depthWrite: false })); S.add(vap);
  /* dust / pollen in the sun */
  const nd = 90, dp = new Float32Array(nd * 3); for (let i = 0; i < nd; i++) { dp[i * 3] = (r() - .5) * 11; dp[i * 3 + 1] = r() * 4.5; dp[i * 3 + 2] = (r() - .5) * 6; }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); S.add(new T.Points(dg, new T.PointsMaterial({ color: 0xfff6d0, size: .03, transparent: true, opacity: .6, depthWrite: false })));

  const A = { fan: 0, lamp: 0, rate: 0, temp: 0, bagOn: false, bub: 0, flow: 0, ang: 0 };
  st.onFrame.push((dt, t) => {
    const calm = reduced();
    A.ang += dt * A.fan * 14; blades.rotation.z = A.ang;
    const sway = calm ? 0 : (.03 + A.fan * .09);
    leaves.forEach((g, i) => { g.rotation.z = Math.sin(t * (1.4 + A.fan * 3) + i) * sway; g.rotation.x = Math.cos(t * (1.1 + A.fan * 2.6) + i * 1.3) * sway * .7; });
    shoot.rotation.z = calm ? 0 : Math.sin(t * (1 + A.fan * 2)) * A.fan * .05;
    lampGlow.material.opacity = A.lamp > 0 ? .35 : 0;
    heatGlow.material.opacity = [.12, .5, .95][A.temp] * (.9 + .1 * Math.sin(t * 3));
    bubble.position.x = BUB.x0 + (BUB.x1 - BUB.x0) * A.bub;
    bag.visible = A.bagOn;
    if (!calm && A.fan > 0) { for (let n = 0; n < NW; n++) { if (wp[n * 3 + 1] < 0) { if (r() < dt * A.fan * 14) { wp[n * 3] = -2.9; wp[n * 3 + 1] = 1.6 + r() * 1.5; wp[n * 3 + 2] = (r() - .5) * 1.0; } } else { wp[n * 3] += dt * (2.4 + A.fan * 3); if (wp[n * 3] > 1.2) wp[n * 3 + 1] = -9; } } wg.attributes.position.needsUpdate = true; wind.visible = true; } else wind.visible = false;
    if (!calm && A.rate > 0) { for (let n = 0; n < NV; n++) { if (vp[n * 3 + 1] < 0) { if (r() < dt * A.rate * 10) { const l = leaves[(r() * leaves.length) | 0]; vp[n * 3] = shootX + (r() - .3) * .8; vp[n * 3 + 1] = 2.3 + r() * .5; vp[n * 3 + 2] = (r() - .5) * .5; } } else { vp[n * 3 + 1] += dt * .5; vp[n * 3] += dt * (.05 + A.fan * .6); if (vp[n * 3 + 1] > 3.7) vp[n * 3 + 1] = -9; } } vg.attributes.position.needsUpdate = true; vap.visible = true; } else vap.visible = false;
    if (!calm) { for (let i = 0; i < nd; i++) { dp[i * 3 + 1] += dt * .03; if (dp[i * 3 + 1] > 4.7) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; }
  });
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    fan(v) { A.fan = v; },
    lamp(cm) { /* cm 0 = off; otherwise distance 10..80 cm mapped to x 2.7 .. 0.1 .. */ if (!cm) { A.lamp = 0; lamp.position.x = 3.1; } else { A.lamp = 1; lamp.position.x = -.45 + cm * .03; } },
    temp(k) { A.temp = k; },
    bag(on) { A.bagOn = !!on; },
    rate(v) { A.rate = v; },
    bubble(f) { A.bub = Math.max(0, Math.min(1, f)); },
    burst(hex) { st.burst(new T.Vector3(.5, 1.6, 0), hex, 22, 2, .07); st.punch(.95); },
    dispose() { st.dispose(); },
  };
}
