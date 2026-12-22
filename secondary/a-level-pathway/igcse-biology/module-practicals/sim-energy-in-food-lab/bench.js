/* Energy in Food Lab: the 3D calorimeter bench (orbitable).
   LEFT a digital balance and a measuring cylinder; CENTRE a clamp stand holding a boiling tube of water with a thermometer,
   above a mounted needle that carries the food; RIGHT a Bunsen burner used to light the food. An optional draught shield.
   Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  tube: { theta: .12, phi: 1.05, dist: 3.0, target: [.3, .95, 0] },
  balance: { theta: -.15, phi: 1.0, dist: 4, target: [-2.1, .5, .3] },
  whole: { theta: 0, phi: .95, dist: 6.4, target: [-.1, .9, .1] },
};
export const FOODS = ["nut", "bread", "crisp", "pasta"];
const NX = .3;                  /* x of the stand / needle */
const HOLD_Y = .42;             /* y of the top of the food on the needle */

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 7, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 14, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .05 });
  if (!st) return null;
  const S = st.scene, r = rng(11);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a2230"); gr.addColorStop(1, "#5a4a52"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x3a2e3a), 13, 32);
  S.add(mesh(new T.BoxGeometry(10.2, .16, 3.2), std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) }), 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(10.2, 1.6, 3), std(0x40343a, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#f2ece6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#cdbfb3"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  S.add(mesh(new T.PlaneGeometry(10.2, 3.4), std(0xffffff, .5, 0, { map: tiles }), 0, 1.7, -1.5));
  const poster = canvasTex(640, 400, (g, w, h) => {
    g.fillStyle = "#3a1a10"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffb04a"; g.font = "bold 34px Arial"; g.textAlign = "center"; g.fillText("ENERGY IN FOOD", w / 2, 52);
    g.fillStyle = "#fff4e0"; g.font = "25px Arial"; g.fillText("energy (J) = 20 g × 4.2 × temperature rise", w / 2, 120);
    g.fillText("energy per gram = energy ÷ mass of food", w / 2, 160);
    g.fillStyle = "#ffd75e"; g.font = "bold 24px Arial"; g.fillText("4.2 J warms 1 g of water by 1 °C", w / 2, 230);
    g.fillStyle = "#e9b9a0"; g.font = "22px Arial"; g.fillText("goggles on · keep hair tied back", w / 2, 300); g.fillText("food burns: take care", w / 2, 336);
  });
  S.add(mesh(new T.BoxGeometry(2.1, 1.35, .05), std(0x241812, .5), .1, 1.5, -1.46), mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: poster, toneMapped: false }), .1, 1.5, -1.43, false));

  /* ---------- balance ---------- */
  const bal = new T.Group(); bal.position.set(-2.5, 0, .35);
  bal.add(mesh(new T.BoxGeometry(1.1, .2, .8), std(0xd8dde2, .3, .5), 0, .1, 0), mesh(new T.CylinderGeometry(.3, .3, .03, 28), std(0xaab0b6, .3, .8), 0, .22, -.02));
  const bdc = document.createElement("canvas"); bdc.width = 256; bdc.height = 96; const bdt = new T.CanvasTexture(bdc); bdt.encoding = T.sRGBEncoding;
  function balance(txt) { const g = bdc.getContext("2d"); g.fillStyle = "#0b1410"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#7dffb4"; g.font = "bold 50px monospace"; g.textAlign = "center"; g.fillText(txt, 128, 66); bdt.needsUpdate = true; }
  balance("0.00 g");
  bal.add(mesh(new T.PlaneGeometry(.5, .19), new T.MeshBasicMaterial({ map: bdt, toneMapped: false }), 0, .12, .405, false));
  S.add(bal);
  /* measuring cylinder */
  const cyl = new T.Group(); cyl.position.set(-1.15, 0, .5);
  cyl.add(mesh(new T.CylinderGeometry(.13, .13, .95, 24, 1, true), glassMat(0xffffff, .26), 0, .48, 0, false), mesh(new T.CylinderGeometry(.16, .16, .03, 24), glassMat(0xffffff, .4), 0, .015, 0, false));
  const cylW = mesh(new T.CylinderGeometry(.12, .12, .5, 24), new T.MeshPhysicalMaterial({ color: C(0xcfeaf7), transparent: true, opacity: .5, roughness: .05, depthWrite: false }), 0, .27, 0, false); cyl.add(cylW);
  const cl = canvasTex(128, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.font = "bold 28px Arial"; g.textAlign = "center"; g.fillText("20 cm³", w / 2, 42); });
  cyl.add(mesh(new T.PlaneGeometry(.26, .13), new T.MeshBasicMaterial({ map: cl, toneMapped: false }), 0, 1.05, 0, false)); S.add(cyl);

  /* ---------- clamp stand, boiling tube, thermometer ---------- */
  S.add(mesh(new T.BoxGeometry(1.5, .06, .9), std(0x3a3f45, .4, .7), NX + .25, .03, 0));
  S.add(mesh(new T.CylinderGeometry(.03, .03, 2.2, 12), std(0x9aa0a6, .3, .85), NX + .85, 1.13, 0));
  const mat = mesh(new T.BoxGeometry(.9, .04, .9), std(0x8a8d80, .9), NX, .08, 0); S.add(mat);
  /* mounted needle in a cork */
  S.add(mesh(new T.CylinderGeometry(.1, .1, .22, 16), std(0xc19a62, .9), NX, .2, 0), mesh(new T.CylinderGeometry(.008, .008, .38, 8), std(0xcfd4d9, .3, .9), NX, .39, 0));
  /* the tube group moves up and down: its bottom is at y = base */
  const tube = new T.Group(); tube.position.set(NX, .6, 0);
  tube.add(mesh(new T.CylinderGeometry(.17, .17, 1.35, 28, 1, true), glassMat(0xdff4ff, .45), 0, .68, 0, false), mesh(new T.SphereGeometry(.17, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xdff4ff, .45), 0, .02, 0, false));
  const water = mesh(new T.CylinderGeometry(.16, .16, 1, 28), new T.MeshPhysicalMaterial({ color: C(0x5ab8e8), transparent: true, opacity: .7, roughness: .05, depthWrite: false }), 0, .4, 0, false); water.scale.y = .46; water.position.y = .02 + .23; tube.add(water);
  const therm = mesh(new T.CylinderGeometry(.018, .018, 1.2, 8), new T.MeshStandardMaterial({ color: C(0xff3030), roughness: .3 }), .04, .72, 0, false); tube.add(therm);
  tube.add(mesh(new T.BoxGeometry(.6, .05, .14), std(0x9aa0a6, .3, .85), .3, .9, 0));    /* clamp arm to the stand */
  S.add(tube);
  const arm = mesh(new T.BoxGeometry(.6, .05, .1), std(0x9aa0a6, .3, .85), NX + .55, .9, 0); S.add(arm);
  /* digital thermometer read-out */
  const tdc = document.createElement("canvas"); tdc.width = 192; tdc.height = 96; const tdt = new T.CanvasTexture(tdc); tdt.encoding = T.sRGBEncoding;
  function thermo(txt) { const g = tdc.getContext("2d"); g.fillStyle = "#0b1410"; g.fillRect(0, 0, 192, 96); g.fillStyle = "#7dffb4"; g.font = "bold 44px monospace"; g.textAlign = "center"; g.fillText(txt, 96, 62); tdt.needsUpdate = true; }
  thermo("20.0 °C");
  const tdM = mesh(new T.PlaneGeometry(.5, .25), new T.MeshBasicMaterial({ map: tdt, toneMapped: false }), NX - .62, .95, .3, false); S.add(tdM);
  /* draught shield: an open foil collar round the flame */
  const shield = mesh(new T.CylinderGeometry(.55, .55, .8, 36, 1, true), new T.MeshStandardMaterial({ color: C(0xc9ced3), metalness: .9, roughness: .25, side: T.DoubleSide }), NX, .5, 0, true); shield.visible = false; S.add(shield);

  /* ---------- the food and its flame ---------- */
  const food = new T.Group(); food.position.set(-2.5, .3, .35); S.add(food);
  const foodM = { nut: [new T.SphereGeometry(.12, 16, 12), 0xc79a63, [1.5, .9, 1]], bread: [new T.BoxGeometry(.2, .2, .2), 0xe6c98f, [1, 1, 1]], crisp: [new T.CylinderGeometry(.16, .16, .04, 20), 0xe8c24a, [1, 1, 1]], pasta: [new T.CylinderGeometry(.05, .05, .3, 12), 0xf0dc9a, [1, 1, 1]] };
  let curFood = null, foodMesh = null;
  function setFood(k) {
    if (foodMesh) food.remove(foodMesh); curFood = k; const f = foodM[k]; if (!f) { foodMesh = null; return; }
    foodMesh = new T.Mesh(f[0], new T.MeshStandardMaterial({ color: C(f[1]), roughness: .8 })); foodMesh.scale.set(...f[2]); foodMesh.castShadow = true;
    if (k === "pasta") foodMesh.rotation.z = Math.PI / 2 - .35; if (k === "crisp") foodMesh.rotation.x = .4; if (k === "bread") foodMesh.rotation.y = .7;
    food.add(foodMesh);
  }
  const flameG = new T.Group(); flameG.visible = false; food.add(flameG);
  const fl1 = mesh(new T.ConeGeometry(.1, .42, 14), new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .85, depthWrite: false }), 0, .24, 0, false), fl2 = mesh(new T.ConeGeometry(.055, .28, 12), new T.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: .95, depthWrite: false }), 0, .17, 0, false);
  const glow = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,170,60,.9)"); gr.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glow.scale.set(.9, .9, 1); glow.position.y = .2;
  flameG.add(fl1, fl2, glow);
  const fire = new T.PointLight(C(0xff9a3a), 0, 3, 2); fire.position.set(0, .3, 0); flameG.add(fire);
  let burning = false, lvl = 1;
  function move(where, dur = .7) {
    const p = where === "needle" ? [NX, HOLD_Y - .06, 0] : where === "balance" ? [-2.5, .3, .35] : [-2.5, 1.4, .35];
    st.tween(food.position, { x: p[0], y: p[1], z: p[2] }, dur);
  }
  /* Bunsen burner on the right, used to light the food */
  const bun = new T.Group(); bun.position.set(2.5, 0, .5);
  bun.add(mesh(new T.CylinderGeometry(.22, .26, .06, 20), std(0x20262e, .4, .6), 0, .03, 0), mesh(new T.CylinderGeometry(.05, .05, .7, 12), std(0x777b80, .35, .8), 0, .4, 0));
  const bf = mesh(new T.ConeGeometry(.07, .35, 12), new T.MeshBasicMaterial({ color: 0x59a0ff, transparent: true, opacity: .8 }), 0, .93, 0, false), bf2 = mesh(new T.ConeGeometry(.04, .22, 12), new T.MeshBasicMaterial({ color: 0xfff2b0 }), 0, .88, 0, false);
  bun.add(bf, bf2); S.add(bun);
  const bl = canvasTex(256, 64, (c, w, h) => { c.fillStyle = "#c22"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 28px Arial"; c.textAlign = "center"; c.fillText("HOT: Bunsen flame", w / 2, 42); });
  S.add(mesh(new T.PlaneGeometry(.7, .17), new T.MeshBasicMaterial({ map: bl, toneMapped: false }), 2.5, 1.5, .5, false));
  /* steam from the hot water, and dust */
  const NS = 30, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { sp[i * 3] = NX + (r() - .5) * .3; sp[i * 3 + 1] = 2 + r() * .5; sp[i * 3 + 2] = (r() - .5) * .3; }
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); const steam = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: .07, transparent: true, opacity: .3, depthWrite: false })); steam.visible = false; S.add(steam);
  const NM = 80, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 10; mp[i * 3 + 1] = r() * 2.6; mp[i * 3 + 2] = (r() - .5) * 2.6; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); S.add(new T.Points(mg, new T.PointsMaterial({ color: 0xffe9d0, size: .02, transparent: true, opacity: .5, depthWrite: false })));
  let hot = 0, ash = 0;
  /* smoke from the burning food */
  const NK = 24, kp = new Float32Array(NK * 3); for (let i = 0; i < NK; i++) { kp[i * 3] = 0; kp[i * 3 + 1] = -9; kp[i * 3 + 2] = 0; }
  const kg = new T.BufferGeometry(); kg.setAttribute("position", new T.BufferAttribute(kp, 3)); const smoke = new T.Points(kg, new T.PointsMaterial({ color: 0x555555, size: .06, transparent: true, opacity: .35, depthWrite: false })); S.add(smoke);
  st.onFrame.push((dt, t) => {
    if (!reduced()) { for (let i = 0; i < NM; i++) { mp[i * 3 + 1] += dt * .03; if (mp[i * 3 + 1] > 2.6) mp[i * 3 + 1] = 0; } mg.attributes.position.needsUpdate = true; }
    const f = 1 + Math.sin(t * 22) * .08 + Math.sin(t * 13) * .05; bf.scale.set(1, f, 1); bf2.scale.set(1, f, 1);
    if (burning) { flameG.visible = true; const k = Math.max(.15, lvl); fl1.scale.set(k, k * f, k); fl2.scale.set(k, k * f, k); glow.material.opacity = .5 + .4 * k; fire.intensity = 1.6 * k + Math.sin(t * 30) * .2; flameG.position.y = .05;
      for (let i = 0; i < NK; i++) { if (kp[i * 3 + 1] < -5 || kp[i * 3 + 1] > food.position.y + 1.6) { kp[i * 3] = food.position.x + (r() - .5) * .08; kp[i * 3 + 1] = food.position.y + .3; kp[i * 3 + 2] = food.position.z; } kp[i * 3 + 1] += dt * .35; kp[i * 3] += Math.sin(t * 3 + i) * dt * .03; } kg.attributes.position.needsUpdate = true; smoke.visible = true;
    } else { flameG.visible = false; fire.intensity = 0; smoke.visible = false; }
    if (hot > .5) { steam.visible = true; for (let i = 0; i < NS; i++) { sp[i * 3 + 1] += dt * .3; if (sp[i * 3 + 1] > 2.7) sp[i * 3 + 1] = tube.position.y + 1.45; } sg.attributes.position.needsUpdate = true; } else steam.visible = false;
  });
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    setFood(k) { setFood(k); ash = 0; },
    toBalance() { move("balance"); }, toNeedle() { move("needle", .9); }, toShelf() { move("shelf", .5); },
    balance(txt) { balance(txt); }, thermo(txt) { thermo(txt); },
    tubeHeight(cm) { const base = HOLD_Y + .1 + cm * .06; st.tween(tube.position, { y: base }, .6); st.tween(arm.position, { y: base + .3 }, .6); },
    shield(on) { shield.visible = on; },
    waterVol(ml) { st.tween(water.scale, { y: .46 * ml / 20 }, .5); st.tween(water.position, { y: .02 + .23 * ml / 20 }, .5); },
    light() { burning = true; lvl = 1; st.burst(new T.Vector3(food.position.x, food.position.y + .2, food.position.z), 0xffb04a, 22, 1.6, .08); st.punch(.94); },
    burnLevel(k) { lvl = k; if (foodMesh) { const c = C(0xc79a63).lerp(C(0x1b1410), 1 - k); foodMesh.material.color.copy(c); } },
    out() { burning = false; if (foodMesh) foodMesh.material.color.set(C(0x1b1410)); st.burst(new T.Vector3(food.position.x, food.position.y + .3, food.position.z), 0x888888, 16, .8, .08); },
    stir() { st.burst(new T.Vector3(NX, tube.position.y + .3, 0), 0xbfeaff, 14, .8, .05); st.tween(therm.rotation, { z: .3 }, .2, { done: () => st.tween(therm.rotation, { z: 0 }, .3) }); },
    hot(v) { hot = v; },
    burst(colour) { st.burst(new T.Vector3(NX, 1.0, 0), colour, 26, 2, .07); st.punch(.93); },
    dispose() { st.dispose(); },
  };
}
