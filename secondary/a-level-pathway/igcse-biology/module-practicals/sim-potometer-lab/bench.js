/* Potometer Lab: a sunny school rooftop garden (orbitable). Paving, brick parapet, planters, hedge, blue sky, a timber table with a real
   potometer (leafy shoot, water-filled tube, capillary tube with a millimetre scale and a moving air bubble, reservoir beaker),
   a fan on a stand, a lamp on a rail, a heater and a clear bag. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  tube: { theta: .05, phi: 1.32, dist: 4.1, target: [.35, 1.6, 0] },
  shoot: { theta: -.3, phi: 1.2, dist: 4.0, target: [-1.0, 3.0, 0] },
  whole: { theta: .1, phi: 1.12, dist: 7.2, target: [-.1, 2.0, 0] },
};
export const BUB = { x0: -.55, x1: 1.75, y: 1.3 };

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
  const gl = glassMat(0xeaf8ff, .3), wmat = () => new T.MeshPhysicalMaterial({ color: C(0x6fc3ff), transparent: true, opacity: .55, roughness: .05, depthWrite: false });
  const shootX = -1.0, TY = BUB.y;
  /* vertical shoot tube + bung */
  PO.add(mesh(new T.CylinderGeometry(.17, .17, .95, 24, 1, true), gl, shootX, TY + .48, 0, false));
  PO.add(mesh(new T.CylinderGeometry(.145, .145, .85, 24), wmat(), shootX, TY + .43, 0, false));
  PO.add(mesh(new T.CylinderGeometry(.2, .16, .2, 24), std(0xc0392b, .6), shootX, TY + 1.05, 0));
  /* elbow and the horizontal capillary tube */
  PO.add(mesh(new T.SphereGeometry(.17, 20, 16), gl, shootX, TY, 0, false), mesh(new T.SphereGeometry(.14, 18, 14), wmat(), shootX, TY, 0, false));
  const capL = BUB.x1 + .5 - shootX;
  const cap = mesh(new T.CylinderGeometry(.075, .075, capL, 18, 1, true), gl, shootX + capL / 2, TY, 0, false); cap.rotation.z = Math.PI / 2; PO.add(cap);
  const cw = mesh(new T.CylinderGeometry(.058, .058, capL, 14), wmat(), shootX + capL / 2, TY, 0, false); cw.rotation.z = Math.PI / 2; PO.add(cw);
  /* mm ruler under the tube (0 at the start of the bubble run, 100 at the end) */
  const ruler = canvasTex(1536, 128, (g, w, h) => { g.fillStyle = "#fbf6dc"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; for (let i = 0; i <= 100; i++) { const x = 14 + i * (w - 28) / 100, big = i % 10 === 0; g.fillRect(x - 1.5, 0, 3, big ? 62 : (i % 5 === 0 ? 44 : 26)); if (big) g.fillText(String(i), x, 108); } });
  ruler.encoding = T.sRGBEncoding; const rw = BUB.x1 - BUB.x0 + .06; PO.add(mesh(new T.BoxGeometry(rw, .2, .03), new T.MeshBasicMaterial({ map: ruler, toneMapped: false }), (BUB.x0 + BUB.x1) / 2, TY - .2, .12, false));
  PO.add(mesh(new T.BoxGeometry(.04, .08, .04), std(0xe53935, .5), BUB.x0, TY - .08, .1, false));
  /* the air bubble */
  const bubble = mesh(new T.SphereGeometry(.06, 18, 14), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .95, roughness: .05, emissive: 0x335577, emissiveIntensity: .3 }), BUB.x0, TY, 0, false); bubble.scale.set(2.2, .95, .95); PO.add(bubble);
  /* tap tube and reservoir beaker */
  PO.add(mesh(new T.CylinderGeometry(.04, .04, .45, 12), std(0x2a6fb5, .4, .4), BUB.x1 + .35, TY - .02, 0).rotateZ(Math.PI / 2));
  PO.add(mesh(new T.SphereGeometry(.07, 12, 10), std(0x2a6fb5, .4, .4), BUB.x1 + .35, TY + .08, 0, false));
  PO.add(mesh(new T.CylinderGeometry(.42, .38, .85, 30, 1, true), gl, 2.35, .97 + .43, 0, false), mesh(new T.CylinderGeometry(.37, .36, .6, 28), wmat(), 2.35, .97 + .32, 0, false));
  /* clamp stand */
  S.add(mesh(new T.CylinderGeometry(.04, .04, 3.4, 10), std(0x333a40, .4, .8), shootX - .45, 2.65, -.4), mesh(new T.BoxGeometry(.7, .06, .5), std(0x333a40, .4, .8), shootX - .25, .99, -.35), mesh(new T.BoxGeometry(.5, .05, .05), std(0x333a40, .4, .8), shootX - .2, 2.45, -.38));
  /* the leafy shoot */
  const shoot = new T.Group(); shoot.position.set(shootX, TY + 1.15, 0); S.add(shoot);
  const stemM = std(0x5f8f2f, .7);
  shoot.add(mesh(new T.CylinderGeometry(.035, .05, 2.1, 10), stemM, 0, .65, 0));
  const lt = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, "#58b043"); gr.addColorStop(1, "#2f7d2c"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(210,240,170,.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 6; i++) { const y = h - 40 - i * 36; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - 70, y - 40); g.moveTo(w / 2, y); g.lineTo(w / 2 + 70, y - 40); g.stroke(); } });
  lt.encoding = T.sRGBEncoding;
  const leaves = [], lm = new T.MeshStandardMaterial({ map: lt, roughness: .55, side: T.DoubleSide });
  const lg = new T.CircleGeometry(.72, 28);
  for (let i = 0; i < 15; i++) {
    const g = new T.Group(), h = -.25 + i * .15; g.position.set(0, h + .35, 0); g.rotation.y = i * 2.4;
    const petiole = mesh(new T.CylinderGeometry(.012, .016, .38, 6), stemM, .19, 0, 0, false); petiole.rotation.z = -1.25; g.add(petiole);
    const blade = mesh(lg, lm, .85, -.2, 0, true); blade.rotation.x = -Math.PI / 2 + .55; blade.scale.set(1, 1.1 - (i % 3) * .1, 1); g.add(blade); leaves.push(g); shoot.add(g);
  }
  /* a clear plastic bag (humidity) */
  const bag = mesh(new T.SphereGeometry(1.0, 28, 20), new T.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: .28, roughness: .12, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), shootX, TY + 2.2, 0, false); bag.scale.set(1.0, 1.25, 1.0); bag.visible = false; S.add(bag);
  const bagTie = mesh(new T.TorusGeometry(.2, .02, 8, 20), std(0xffd54f, .5), shootX, TY + 1.15, 0, false); bagTie.rotation.x = Math.PI / 2; bagTie.visible = false; S.add(bagTie);
  /* fan on a stand (wind) */
  const fan = new T.Group(); fan.position.set(-3.3, 2.5, .2); S.add(fan);
  S.add(mesh(new T.CylinderGeometry(.04, .05, 2.5, 10), std(0x333a40, .4, .8), -3.3, 1.25, .2), mesh(new T.CylinderGeometry(.38, .42, .08, 20), std(0x333a40, .4, .8), -3.3, .04, .2));
  fan.add(mesh(new T.TorusGeometry(.55, .04, 10, 32), std(0x9aa3ad, .3, .8), 0, 0, 0), mesh(new T.CylinderGeometry(.1, .1, .16, 14), std(0x2a2f36, .4, .6), 0, 0, 0).rotateX(Math.PI / 2));
  const blades = new T.Group(); for (let i = 0; i < 4; i++) { const b = mesh(new T.BoxGeometry(.42, .18, .015), std(0xe8442f, .5), .27, 0, 0); b.rotation.z = .25; const g = new T.Group(); g.rotation.z = i * Math.PI / 2; g.add(b); blades.add(g); } fan.add(blades); fan.rotation.y = Math.PI / 2;
  /* lamp on a floor stand, aimed at the shoot; slides towards it as the distance shrinks */
  const lamp = new T.Group(); S.add(lamp);
  const pole = mesh(new T.CylinderGeometry(.04, .05, 3.4, 10), std(0x333a40, .4, .8), 0, -1.6, 0); lamp.add(pole);
  const lampHead = new T.Group(); lampHead.position.y = .1; lamp.add(lampHead);
  lampHead.add(mesh(new T.ConeGeometry(.3, .5, 22, 1, true), std(0xe8e8e0, .4, .5, { side: T.DoubleSide }), 0, 0, 0).rotateX(-Math.PI / 2), mesh(new T.SphereGeometry(.14, 14, 10), new T.MeshBasicMaterial({ color: C(0xfff2b0), toneMapped: false }), 0, 0, .08, false));
  const lampGlow = mesh(new T.SphereGeometry(.4, 16, 12), new T.MeshBasicMaterial({ color: C(0xffe9a0), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), 0, 0, .15, false); lampHead.add(lampGlow);
  const beam = mesh(new T.ConeGeometry(.9, 2.2, 24, 1, true), new T.MeshBasicMaterial({ color: C(0xfff0b0), transparent: true, opacity: .1, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), 0, 0, 1.2, false); beam.rotation.x = Math.PI / 2; 
  const SHOOTC = new T.Vector3(shootX, TY + 1.9, 0);
  function placeLamp(cm) { const d = .55 + cm * .03, ang = .85; lamp.position.set(shootX + Math.sin(ang) * d + .1, TY + 2.0 + .25, Math.cos(ang) * d); lamp.lookAt(SHOOTC.x, lamp.position.y - .2, SHOOTC.z); lamp.rotation.x = 0; lampHead.lookAt(SHOOTC); }
  placeLamp(60); lamp.visible = false;
  /* heater block */
  const heater = new T.Group(); heater.position.set(.6, 1.02, .75); S.add(heater);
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
    lampGlow.material.opacity = A.lamp > 0 ? .35 : 0; lamp.visible = A.lamp > 0;
    heatGlow.material.opacity = [.12, .5, .95][A.temp] * (.9 + .1 * Math.sin(t * 3));
    bubble.position.x = BUB.x0 + (BUB.x1 - BUB.x0) * A.bub;
    bag.visible = A.bagOn; bagTie.visible = A.bagOn;
    if (!calm && A.fan > 0) { for (let n = 0; n < NW; n++) { if (wp[n * 3 + 1] < 0) { if (r() < dt * A.fan * 14) { wp[n * 3] = -2.9; wp[n * 3 + 1] = 1.6 + r() * 1.5; wp[n * 3 + 2] = (r() - .5) * 1.0; } } else { wp[n * 3] += dt * (2.4 + A.fan * 3); if (wp[n * 3] > 1.2) wp[n * 3 + 1] = -9; } } wg.attributes.position.needsUpdate = true; wind.visible = true; } else wind.visible = false;
    if (!calm && A.rate > 0) { for (let n = 0; n < NV; n++) { if (vp[n * 3 + 1] < 0) { if (r() < dt * A.rate * 10) { const l = leaves[(r() * leaves.length) | 0]; vp[n * 3] = shootX + (r() - .2) * 1.2; vp[n * 3 + 1] = 2.7 + r() * 1.2; vp[n * 3 + 2] = (r() - .5) * .5; } } else { vp[n * 3 + 1] += dt * .5; vp[n * 3] += dt * (.05 + A.fan * .6); if (vp[n * 3 + 1] > 5.2) vp[n * 3 + 1] = -9; } } vg.attributes.position.needsUpdate = true; vap.visible = true; } else vap.visible = false;
    if (!calm) { for (let i = 0; i < nd; i++) { dp[i * 3 + 1] += dt * .03; if (dp[i * 3 + 1] > 4.7) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; }
  });
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    fan(v) { A.fan = v; },
    lamp(cm) { if (!cm) { A.lamp = 0; } else { A.lamp = 1; placeLamp(cm); } },
    temp(k) { A.temp = k; },
    bag(on) { A.bagOn = !!on; },
    rate(v) { A.rate = v; },
    bubble(f) { A.bub = Math.max(0, Math.min(1, f)); },
    burst(hex) { st.burst(new T.Vector3(.6, 1.9, 0), hex, 22, 2, .07); st.punch(.95); },
    dispose() { st.dispose(); },
  };
}
