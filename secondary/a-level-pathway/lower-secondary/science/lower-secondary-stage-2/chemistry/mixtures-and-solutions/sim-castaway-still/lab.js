/* Still on the Island: the sea is salty. Choose evaporation (salt) or distillation (water) and run the apparatus. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, glowSprite, sfx, reduced, rng, glassMat } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

/* A still in 3D: flask on a burner, tube, condenser with cooling jacket, collecting beaker, or an open dish. */
export function stillScene(stage, o = {}) {
  const g = new T.Group(); stage.scene.add(g);
  const add = (geo, m, x, y, z, parent = g) => { const k = mesh(geo, m, x, y, z, false); parent.add(k); return k; };
  const still = new T.Group(), dish = new T.Group(); g.add(still, dish);
  const liquid = () => new T.MeshPhysicalMaterial({ color: C(o.water || 0x2f86d6), transparent: true, opacity: .55, roughness: .08, depthWrite: false });
  add(new T.CylinderGeometry(.34, .42, .5, 24), std(0x39455e, .4, .7), -1.6, .25, 0);
  const flame = add(new T.ConeGeometry(.22, .5, 16), new T.MeshBasicMaterial({ color: C(0x4aa8ff), transparent: true, opacity: .9 }), -1.6, .72, 0);
  const glow = glowSprite(0x4aa8ff, 1.1); glow.position.set(-1.6, .8, 0); g.add(glow);
  add(new T.SphereGeometry(.66, 32, 24), glassMat(0xcfe8ff, .22), -1.6, 1.5, 0, still);
  const brine = add(new T.SphereGeometry(.6, 32, 24, 0, 6.283, Math.PI * .5, Math.PI * .5), liquid(), -1.6, 1.5, 0, still);
  add(new T.CylinderGeometry(.14, .14, .55, 18), glassMat(0xcfe8ff, .3), -1.6, 2.3, 0, still);
  add(new T.CylinderGeometry(.04, .04, .7, 8), std(0xffffff, .2), -1.6, 2.75, 0, still);
  const path = new T.CatmullRomCurve3([[-1.6, 1.9, 0], [-1.55, 2.4, 0], [-.9, 2.35, 0], [.9, 1.45, 0], [1.5, 1.15, 0], [1.55, .75, 0]].map(p => new T.Vector3(...p)));
  add(new T.TubeGeometry(path, 70, .085, 10), glassMat(0xe4f2ff, .34), 0, 0, 0, still);
  const jacket = add(new T.CylinderGeometry(.26, .26, 1.5, 24, 1, true), new T.MeshPhysicalMaterial({ color: C(0x35a7ff), transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false }), 0, 1.9, 0, still); jacket.rotation.z = Math.PI / 2 - .46;
  add(new T.CylinderGeometry(.5, .45, .95, 32, 1, true), glassMat(0xcfe8ff, .25), 1.55, .5, 0, still);
  const out = add(new T.CylinderGeometry(.46, .42, .8, 32), liquid(), 1.55, .42, 0, still);
  add(new T.CylinderGeometry(.9, .7, .4, 40, 1, true), std(0xe9eef7, .25, .2, { side: T.DoubleSide }), -1.6, 1.15, 0, dish);
  const pool = add(new T.CylinderGeometry(.78, .7, .24, 40), liquid(), -1.6, 1.1, 0, dish);
  const salt = [], r = rng(6);
  for (let i = 0; i < 90; i++) { const s = mesh(new T.IcosahedronGeometry(.055, 0), std(0xffffff, .35), 0, 0, 0, false); const a = r() * 6.28, d = Math.sqrt(r()) * .55; s.userData = { x: -1.6 + Math.cos(a) * d, z: Math.sin(a) * d, i }; g.add(s); salt.push(s); }
  const bubbles = [], vapour = [], drops = [];
  for (let i = 0; i < 26; i++) { const b = add(new T.SphereGeometry(.045, 8, 6), glassMat(0xffffff, .7), 0, 0, 0); b.userData.p = r(); bubbles.push(b); }
  for (let i = 0; i < 34; i++) { const v = add(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0); v.userData = { p: r(), x: (r() - .5) * .9, z: (r() - .5) * .9 }; vapour.push(v); }
  for (let i = 0; i < 6; i++) { const d = add(new T.SphereGeometry(.055, 10, 8), std(0x7cc4ff, .1), 0, 0, 0); d.userData.p = i / 6; drops.push(d); }
  return {
    group: g,
    /* s: { mode: "evap"|"distil", heat 0..1, cool 0..1, left 0..1, got 0..1, solids bool } */
    update(t, s) {
      const k = reduced() ? 0 : t, boil = s.boiling, distil = s.mode === "distil";
      still.visible = distil; dish.visible = !distil;
      flame.visible = glow.visible = s.heat > 0; flame.scale.set(.6 + s.heat, .4 + s.heat * 1.1 + Math.sin(k * 20) * .06, .6 + s.heat);
      brine.visible = pool.visible = s.left > .02; brine.scale.setScalar(.55 + .45 * s.left); pool.scale.y = Math.max(.05, s.left); pool.position.y = 1.0 + s.left * .1;
      out.visible = s.got > .02; out.scale.y = Math.max(.02, s.got); out.position.y = .04 + s.got * .4;
      jacket.material.opacity = .12 + s.cool * .4;
      salt.forEach(c => { c.visible = s.solids && c.userData.i < (1 - s.left) * 90; c.position.set(c.userData.x, distil ? .98 + (c.userData.i % 5) * .02 : 1.02 + (c.userData.i % 4) * .025, c.userData.z); });
      bubbles.forEach(b => { b.visible = boil && s.left > .05; const u = (b.userData.p + k * 1.4) % 1; b.position.set(-1.6 + Math.sin(b.userData.p * 40) * .35, (distil ? .98 : 1.02) + u * (distil ? .5 : .2), Math.cos(b.userData.p * 40) * .35); });
      vapour.forEach((v, i) => {
        v.visible = boil && s.left > .02; const u = (v.userData.p + k * .45) % 1;
        if (!distil) { v.position.set(-1.6 + v.userData.x, 1.3 + u * 2, v.userData.z); v.scale.setScalar(1 + u); return; }
        const reach = i % 10 < Math.round((1 - s.cool) * 10) ? 1 : .62;  /* weak cooling lets steam escape past the end */
        const p = path.getPoint(Math.min(1, u * reach)); v.position.copy(p); v.visible = v.visible && (reach === 1 || u < .95);
      });
      drops.forEach(d => { d.visible = distil && boil && s.left > .02 && s.cool > .05; const u = (d.userData.p + k * 1.1 * s.cool) % 1; d.position.set(1.55, .95 - u * .6, 0); });
    },
  };
}

export function simulation(host, api) {
  const st = api.state; st.got = st.got || {};
  let mode = "distil", heat = 0, cool = 0, left = 1, got = 0, temp = 20, stage = null, scene = null;
  const ui = hud(host, { store: st, save: api.save, ranks: [L("Castaway", "Náufrago"), L("Fire Keeper", "Guardafuegos"), L("Still Maker", "Destilador"), L("Island Chemist", "Químico de la isla")],
    missions: [["salt", L("Collect salt", "Recoge sal")], ["water", L("Make a cup of fresh water", "Consigue un vaso de agua dulce")], ["cool", L("See what weak cooling does", "Descubre qué pasa sin enfriar")]] });
  const tc = ui.chip(L("Temperature", "Temperatura")), wc = ui.chip(L("Fresh water", "Agua dulce")), sc = ui.chip(L("Salt", "Sal"));
  const heatS = slider(L("Burner", "Mechero"), { min: 0, max: 100, step: 10, value: 0, fmt: v => v + "%" }, v => heat = v / 100);
  const coolS = slider(L("Cold water through the condenser", "Agua fría por el refrigerante"), { min: 0, max: 100, step: 10, value: 0, fmt: v => v + "%" }, v => cool = v / 100);
  ui.dock.append(h("p", "lk-note", L("Your raft washed up with only sea water. You need drinking water, and salt to keep fish fresh.", "Tu balsa llegó a la isla solo con agua de mar. Necesitas agua para beber y sal para conservar el pescado.")),
    choice(L("1. Choose your apparatus", "1. Elige el montaje"), [["evap", L("Open dish (evaporation)", "Cápsula abierta (evaporación)")], ["distil", L("Flask and condenser (distillation)", "Matraz y refrigerante (destilación)")]], mode, v => { mode = v; refill(); }),
    row(L("2. Heat and cool", "2. Calienta y enfría"), heatS, coolS), row(null, button(L("Refill with sea water", "Rellenar con agua de mar"), refill)));
  function refill() { left = 1; got = 0; temp = 20; ui.msg(mode === "evap" ? L("Sea water in the dish. Light the burner.", "Agua de mar en la cápsula. Enciende el mechero.") : L("Sea water in the flask. Heat it, and think about the cooling water.", "Agua de mar en el matraz. Caliéntala y piensa en el agua fría.")); }
  let said = 0;
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    const dt = .1; temp += heat > 0 ? heat * 4.5 : -1.5; temp = Math.max(20, Math.min(100, temp)); const boiling = temp >= 99 && heat > 0 && left > 0;
    if (boiling) {
      const d = Math.min(left, heat * .012); left -= d;
      if (mode === "distil") { got = Math.min(1, got + d * cool); if (cool < .2) { said += dt; if (said > 2.5) { said = -6; ui.msg(L("Steam is escaping from the end. With no cold water it cannot condense.", "El vapor se escapa por el final. Sin agua fría no puede condensarse."), "bad"); ui.done("cool"); } } }
      if (left <= .001) { left = 0; sfx("ok");
        if (mode === "evap") { ui.msg(L("The water has gone into the air. The salt is left: evaporation keeps only the solid.", "El agua se fue al aire. Queda la sal: la evaporación solo conserva el sólido."), "good"); ui.done("salt"); }
        else ui.msg(got >= .55 ? L("Distilled: fresh water in the beaker and salt in the flask. Both are kept.", "Destilado: agua dulce en el vaso y sal en el matraz. Se conservan las dos.") : L("Much of the steam was lost. Cool it harder and try again.", "Se perdió mucho vapor. Enfría más y prueba otra vez."), got >= .55 ? "good" : "bad");
      }
    }
    if (mode === "distil" && got >= .55) ui.done("water");
    tc.set(Math.round(temp) + " °C"); wc.set(Math.round(got * 200) + " ml"); sc.set(left === 0 ? "7 g" : "0 g");
    ui.boil = boiling;
  }, 100);
  refill();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .1, phi: 1.3, dist: 6.6, target: [0, 1.35, 0] }, limits: { minDist: 4, maxDist: 11 }, swayAmp: .1 });
    if (!stage) return;
    worldSet(stage, { theme: "island", radius: 3.4, top: 0x8a6a42, ring: 0xffd54a, mid: "#1d5c7a" });
    scene = stillScene(stage);
    stage.onFrame.push((dt, t) => scene.update(t, { mode, heat, cool, left, got, solids: true, boiling: ui.boil }));
  });
}
