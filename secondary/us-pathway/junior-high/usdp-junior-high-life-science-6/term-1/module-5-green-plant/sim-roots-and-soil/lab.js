/* Roots and Soil - root systems, living soil, N P K clinic, transpiration. */
import { T, C, L, mesh, std, glowSprite, noiseTex, rng, sfx, reduced, skyBackdrop } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, chips, slider, meter, quizQueue, loadCredits } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, r, 8, false), mat);
function leaf(mat, size = 1) { const m = mesh(new T.SphereGeometry(.34, 18, 12), mat); m.scale.set(1.4 * size, .12 * size, .7 * size); return m; }
/* A plant whose roots are visible under a soil line at y = 0. */
function plant(type, seed = 3) {
  const g = new T.Group(), roots = new T.Group(), top = new T.Group(), r = rng(seed);
  const rootMat = std(type === "tap" ? 0xe98a2b : 0xead9b0, .8), green = std(0x49a53c, .7);
  if (type === "tap") {
    const carrot = mesh(new T.ConeGeometry(.3, 2.6, 20), rootMat, 0, -1.3, 0); carrot.rotation.x = Math.PI; roots.add(carrot);
    for (let i = 0; i < 12; i++) { const y = -.3 - r() * 1.8, a = r() * 6.28; roots.add(tube([V(0, y, 0), V(Math.cos(a) * .35, y - .1, Math.sin(a) * .35), V(Math.cos(a) * .55, y - .3, Math.sin(a) * .55)], .014, rootMat)); }
    for (let i = 0; i < 9; i++) { const a = i * .7, l = leaf(green, .9); l.position.set(Math.cos(a) * .35, .55 + (i % 3) * .2, Math.sin(a) * .35); l.rotation.set(0, -a, .7); top.add(l); }
  } else {
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, w = .25 + r() * 1.15, d = .35 + r() * .8; roots.add(tube([V(0, 0, 0), V(Math.cos(a) * w * .45, -d * .55, Math.sin(a) * w * .45), V(Math.cos(a) * w, -d, Math.sin(a) * w)], .016, rootMat)); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, h = .8 + r() * .9, b = mesh(new T.ConeGeometry(.045, h, 6), green, Math.cos(a) * r() * .3, h / 2, Math.sin(a) * r() * .3); b.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); top.add(b); }
  }
  g.add(roots, top); g.userData = { roots, top, leafMat: green };
  return g;
}
function cutaway(st, w = 9) {
  const soil = mesh(new T.BoxGeometry(w, 3.2, 1.2), std(0xffffff, 1, 0, { map: noiseTex("#6b4528", .4, 3000, [3, 1.2]) }), 0, -1.6, -1.1, false); soil.receiveShadow = true; st.scene.add(soil);
  st.scene.add(mesh(new T.BoxGeometry(w, .12, 3), std(0x5b3a22, 1), 0, -3.26, -.2, false));
  st.scene.add(mesh(new T.BoxGeometry(w, .1, 1.3), std(0x4f8a35, 1), 0, .02, -1.1, false));
}

/* -------------------------------------------------------------- 1. roots */
function roots(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.4, dist: 10.5, target: [0, -.4, 0] }, limits: { minDist: 6, maxDist: 16, minPhi: .9, maxPhi: 1.55 }, sway: false });
  let tap, fib, water = [], rain = [];
  if (st) {
    skyBackdrop(st); cutaway(st, 10);
    tap = plant("tap"); tap.position.set(-2.4, 0, 0); fib = plant("fib", 9); fib.position.set(2.4, 0, 0); st.scene.add(tap, fib);
    for (let i = 0; i < 30; i++) { const d = glowSprite(0x3fb6ff, .3); d.visible = false; st.scene.add(d); water.push(d); }
    st.onFrame.push((dt, t) => { if (!reduced()) [tap, fib].forEach((p, i) => p.userData.top.rotation.z = Math.sin(t * 1.2 + i) * .03); water.forEach((d, i) => { if (!d.visible || reduced()) return; d.position.y += dt * d.userData.v; if (d.position.y > .2) d.position.y = d.userData.from; }); });
    ctx.label(tap.userData.top, L("Carrot: taproot", "Zanahoria: raíz pivotante"), 1.5); ctx.label(fib.userData.top, L("Grass: fibrous roots", "Hierba: raíces fibrosas"), 1.9);
  }
  const drink = (which, depth) => water.forEach((d, i) => { const mine = i < 24; d.visible = mine; const x = which === "tap" ? -2.4 : 2.4, deep = depth === "deep"; const from = deep ? -2.3 - (i % 4) * .12 : -.35 - (i % 4) * .15; d.userData = { v: .5 + (i % 5) * .1, from }; d.position.set(x + Math.sin(i * 2.4) * (which === "tap" ? .25 : 1), from + (i % 6) * .1, .25 + Math.cos(i) * .3); });
  quizQueue(ctx, { steps: [
    { q: L("Drought: the only water left is deep underground. Which plant survives longer?", "Sequía: solo queda agua en lo profundo. ¿Qué planta aguanta más?"), options: [
      [L("The carrot, with its taproot", "La zanahoria, con su raíz pivotante"), true, L("One thick main root reaches deep water.", "Una raíz principal gruesa llega al agua profunda.")],
      [L("The grass, with its fibrous roots", "La hierba, con sus raíces fibrosas"), false, L("Look how deep the grass roots go.", "Mira hasta dónde llegan las raíces de la hierba.")]] },
    { q: L("A slope keeps washing away in storms. Which plant should be planted to hold the soil?", "Una ladera se deshace con las tormentas. ¿Qué planta sujeta mejor el suelo?"), options: [
      [L("Carrots, one deep root each", "Zanahorias, una raíz profunda cada una"), false, L("A single root grips only a small patch of surface soil.", "Una sola raíz sujeta poca tierra superficial.")],
      [L("Grass, many spreading roots", "Hierba, muchas raíces extendidas"), true, L("Many thin roots net the top soil together and stop erosion.", "Muchas raíces finas atan la capa superior y frenan la erosión.")]] },
    { q: L("A short shower wets only the top few centimetres. Which drinks more of it?", "Una lluvia corta moja solo la superficie. ¿Cuál aprovecha más?"), options: [
      [L("The grass, its roots spread near the surface", "La hierba, sus raíces se extienden arriba"), true, L("Fibrous roots absorb water near the top.", "Las raíces fibrosas absorben arriba.")],
      [L("The carrot, its root goes straight down", "La zanahoria, su raíz baja recta"), false, L("Most of its root is below the wet layer.", "Casi toda su raíz está bajo la capa mojada.")]] },
  ], onRight: i => { drink(i === 0 ? "tap" : "fib", i === 0 ? "deep" : "top"); if (st && i === 1) st.burst(V(2.4, .2, .6), 0xc89a5a, 30); }, onDone: () => ctx.done(L("Taproots reach deep water; fibrous roots hold soil and catch surface water.", "La raíz pivotante llega al agua profunda; las fibrosas sujetan el suelo.")) });
}

/* --------------------------------------------------------------- 2. soil */
function soil(ctx) {
  const st = ctx.stage3d({ cam: { theta: .35, phi: 1.25, dist: 7.5, target: [0, .2, 0] }, limits: { minDist: 4.5, maxDist: 12 } });
  const mix = ctx.store.mix || (ctx.store.mix = { min: 80, water: 5, air: 5, org: 10 });
  const bits = { min: [], water: [], air: [], org: [] }; let p;
  if (st) {
    st.scene.background = new T.Color(C(0x12313c));
    const col = { min: std(0xa88660, .9), water: new T.MeshPhysicalMaterial({ color: C(0x39a7ee), roughness: .05, clearcoat: 1, transparent: true, opacity: .85 }), air: new T.MeshPhysicalMaterial({ color: C(0xffffff), roughness: .05, transparent: true, opacity: .25 }), org: std(0x3b2413, 1) };
    const r = rng(6);
    Object.keys(bits).forEach(k => { for (let i = 0; i < 90; i++) { const geo = k === "min" ? new T.DodecahedronGeometry(.13 + r() * .08) : k === "org" ? new T.BoxGeometry(.26, .09, .14) : new T.SphereGeometry(.09 + r() * .06, 12, 9); const m = mesh(geo, col[k], (r() - .5) * 3, -1.9 + r() * 1.9, (r() - .5) * 1.6); m.rotation.set(r() * 6, r() * 6, r() * 6); st.scene.add(m); bits[k].push(m); } });
    st.scene.add(mesh(new T.BoxGeometry(3.4, 2.2, 2), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .09, roughness: .02, depthWrite: false }), 0, -1, 0, false));
    p = plant("fib", 5); p.scale.setScalar(.9); p.position.y = .1; p.userData.roots.visible = false; st.scene.add(p);
  }
  const health = () => { const tot = mix.min + mix.water + mix.air + mix.org || 1; const share = k => mix[k] / tot * 100; const ideal = { min: 45, water: 25, air: 25, org: 5 }; let off = 0; Object.keys(ideal).forEach(k => off += Math.abs(share(k) - ideal[k])); return { h: Math.max(0, Math.round(100 - off)), share }; };
  const m = meter(ctx.panel, L("Plant health", "Salud de la planta"));
  const note = el("p", "ls-note");
  let quiz = false;
  const update = () => {
    const { h, share } = health();
    m.set(h, h + "%", h < 45 ? "bad" : h < 80 ? "warn" : "");
    Object.keys(bits).forEach(k => bits[k].forEach((b, i) => b.visible = i < share(k) * 1.3));
    if (p) { const s = .35 + h / 100 * .9; if (st) st.tween(p.scale, { x: s, y: s, z: s }, .4); p.userData.leafMat.color = C(h < 45 ? 0xc2a83a : h < 80 ? 0x86ad3a : 0x3f9e36); }
    note.textContent = share("air") < 15 ? L("Roots need air: they are suffocating.", "Las raíces necesitan aire: se asfixian.") : share("water") < 15 ? L("Too dry for this plant.", "Demasiado seco.") : share("water") > 40 ? L("Waterlogged.", "Encharcado.") : share("min") > 65 ? L("Mostly rock grains: little else to live on.", "Casi todo granos de roca.") : share("org") > 25 ? L("Too much rotting matter for this plant.", "Demasiada materia en descomposición.") : L("A good balance.", "Buen equilibrio.");
    ctx.save();
    if (h >= 85 && !quiz) { quiz = true; ctx.good(L("Healthy soil is a mixture: minerals, water, air and organic matter.", "El suelo sano es una mezcla: minerales, agua, aire y materia orgánica."), 15); if (st) st.burst(V(0, 1, 0), 0x7dffb4, 36); ask(); }
  };
  [["min", L("Mineral grains", "Granos minerales")], ["water", L("Water", "Agua")], ["air", L("Air spaces", "Huecos de aire")], ["org", L("Organic matter", "Materia orgánica")]].forEach(([k, label]) => slider(ctx.panel, label, 0, 100, mix[k], v => { mix[k] = v; update(); }));
  ctx.panel.append(note, el("p", "ls-note", L("Goal: reach 85% health.", "Meta: llega al 85% de salud.")));
  function ask() {
    quizQueue(ctx, { steps: [
      { q: L("One teaspoon of healthy soil holds more microorganisms than there are people on Earth. What is their main help to plants?", "Una cucharadita de suelo sano tiene más microorganismos que personas hay en la Tierra. ¿Cómo ayudan a las plantas?"), options: [
        [L("They break down dead matter and free nutrients", "Descomponen materia muerta y liberan nutrientes"), true, L("Yes: they recycle nutrients that roots can then absorb.", "Sí: reciclan nutrientes que las raíces absorben.")],
        [L("They make sunlight reach the roots", "Llevan la luz hasta las raíces"), false, L("No light reaches underground.", "La luz no llega bajo tierra.")],
        [L("They turn the soil into solid rock", "Convierten el suelo en roca"), false, L("Soil stays loose thanks to living things.", "La vida mantiene el suelo suelto.")]] },
    ], key: "soilq", onDone: () => ctx.done(L("You mixed a living soil that keeps a plant healthy.", "Has preparado un suelo vivo que mantiene sana a la planta.")) });
    if (ctx.store.soilq >= 1) ctx.done(L("You mixed a living soil that keeps a plant healthy.", "Has preparado un suelo vivo que mantiene sana a la planta."));
  }
  update();
}

/* ------------------------------------------------------------- 3. clinic */
function clinic(ctx) {
  const st = ctx.stage3d({ cam: { theta: .2, phi: 1.25, dist: 7, target: [0, .9, 0] }, limits: { minDist: 4.5, maxDist: 11 } });
  const cases = [
    { sign: L("Patient 1: the leaves are pale yellow instead of green.", "Paciente 1: las hojas están amarillas en vez de verdes."), need: "N", leaf: 0xd8cf4a, root: 1, why: L("Nitrogen grows healthy green leaves.", "El nitrógeno hace crecer hojas verdes.") },
    { sign: L("Patient 2: the roots are tiny and weak.", "Paciente 2: las raíces son diminutas y débiles."), need: "P", leaf: 0x4f9a3a, root: .3, why: L("Phosphorus builds strong roots.", "El fósforo forma raíces fuertes.") },
    { sign: L("Patient 3: it looks sickly, with brown edges, and catches every disease.", "Paciente 3: está débil, con bordes marrones, y enferma por todo."), need: "K", leaf: 0x8a8a3a, root: .85, why: L("Potassium keeps the whole plant healthy.", "El potasio mantiene sana toda la planta.") }];
  let p;
  if (st) {
    st.scene.background = new T.Color(C(0x102a22));
    st.scene.add(mesh(new T.BoxGeometry(8, .2, 4), std(0x8a5a34, .6), 0, -2.3, 0));
    st.scene.add(mesh(new T.CylinderGeometry(1.5, 1.2, 2.2, 40, 1, true), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .14, depthWrite: false, side: T.DoubleSide }), 0, -1.1, 0, false));
    p = plant("fib", 12); p.userData.top.scale.setScalar(1.2); st.scene.add(p);
    st.onFrame.push((dt, t) => { if (!reduced()) p.userData.top.rotation.z = Math.sin(t * 1.3) * .035; });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-row"); ctx.panel.append(card, row);
  const show = () => {
    const i = ctx.store.case || 0, c = cases[Math.min(i, 2)];
    card.innerHTML = i >= 3 ? `<b>${L("All patients discharged!", "¡Pacientes dados de alta!")}</b>` : `<b>${c.sign}</b><small>${i + 1} / 3</small>`;
    row.hidden = i >= 3;
    if (p) { p.userData.leafMat.color = C(i >= 3 ? 0x3f9e36 : c.leaf); const s = i >= 3 ? 1 : c.root; p.userData.roots.scale.setScalar(s); p.userData.top.scale.setScalar(i >= 3 ? 1.4 : .9); }
  };
  [["N", L("Nitrogen (N)", "Nitrógeno (N)")], ["P", L("Phosphorus (P)", "Fósforo (P)")], ["K", L("Potassium (K)", "Potasio (K)")]].forEach(([k, label]) => row.append(btn(label, b => {
    const i = ctx.store.case || 0, c = cases[i];
    if (k !== c.need) { ctx.say(L("No change. Read the sign again: which nutrient looks after that part?", "Sin cambios. ¿Qué nutriente cuida esa parte?"), false); return; }
    sfx("pop"); ctx.good(c.why, 12, b); row.hidden = true;
    if (p && st) { p.userData.leafMat.color = C(0x3f9e36); st.tween(p.userData.roots.scale, { x: 1, y: 1, z: 1 }, 1.1); st.tween(p.userData.top.scale, { x: 1.4, y: 1.4, z: 1.4 }, 1.1); st.burst(V(0, -.6, 0), 0x7dd3fc, 36); }
    ctx.store.case = i + 1; ctx.save();
    ctx.later(reduced() ? 100 : 2000, () => { show(); if (i + 1 >= 3) ctx.done(L("N for leaves, P for roots, K for overall health.", "N para hojas, P para raíces y K para la salud general.")); });
  }, "ls-bin")));
  show();
}

/* ------------------------------------------------------- 4. transpiration */
function transpire(ctx) {
  const st = ctx.stage3d({ cam: { theta: .25, phi: 1.25, dist: 8.5, target: [0, 1, 0] }, limits: { minDist: 5, maxDist: 13 } });
  let temp = 15, wind = 0, humid = 60, rate = 0;
  const vap = [], up = [], down = []; let leaves = [], sun;
  if (st) {
    skyBackdrop(st); st.scene.add(mesh(new T.CylinderGeometry(1.1, .85, 1.3, 32), std(0xb5613a, .8), 0, -.9, 0));
    const stemMat = new T.MeshPhysicalMaterial({ color: C(0x6fbf52), transparent: true, opacity: .45, roughness: .2 });
    st.scene.add(mesh(new T.CylinderGeometry(.24, .28, 3.4, 20), stemMat, 0, 1, 0, false));
    const green = std(0x3f9e36, .65);
    [[-1.1, 1.3, 0], [1.15, 1.8, .1], [-1, 2.45, -.1], [.95, 2.9, 0], [0, 3.15, .2]].forEach(([x, y, z]) => { const l = leaf(green, 2); l.position.set(x, y, z); l.rotation.set(.5, 0, x * .12); st.scene.add(l); leaves.push(l); });
    for (let i = 0; i < 70; i++) { const d = glowSprite(0xbfeaff, .22); st.scene.add(d); vap.push(d); d.userData.k = Math.random(); }
    for (let i = 0; i < 16; i++) { const d = glowSprite(0x35a8ff, .2); st.scene.add(d); up.push(d); d.userData.k = i / 16; const f = glowSprite(0xffc23f, .2); st.scene.add(f); down.push(f); f.userData.k = i / 16; }
    ctx.label(up[0], L("Xylem: water up", "Xilema: agua sube"), .2); ctx.label(down[8], L("Phloem: sugar down", "Floema: azúcar baja"), -.2);
    st.onFrame.push((dt, t) => {
      const sp = rate / 100;
      vap.forEach((d, i) => { d.visible = i < rate * .7; const u = d.userData; if (!reduced()) u.k = (u.k + dt * (.2 + sp * .5)) % 1; const l = leaves[i % leaves.length]; d.position.set(l.position.x + Math.sin(i * 3 + t) * .35 + u.k * wind / 100 * 2.2, l.position.y + u.k * 1.3, l.position.z + Math.cos(i * 5) * .4 + .2); d.material.opacity = 1 - u.k; });
      up.forEach(d => { if (!reduced()) d.userData.k = (d.userData.k + dt * (.04 + sp * .5)) % 1; d.position.set(-.09, -.6 + d.userData.k * 3.6, .28); });
      down.forEach(d => { if (!reduced()) d.userData.k = (d.userData.k + dt * .08) % 1; d.position.set(.13, 3 - d.userData.k * 3.6, .28); });
      leaves.forEach((l, i) => l.rotation.z = l.position.x * .12 + (reduced() ? 0 : Math.sin(t * (2 + wind / 15) + i) * wind / 900));
    });
  }
  const m = meter(ctx.panel, L("Water lost", "Agua perdida"));
  const tasks = el("p", "ls-note");
  let quiz = false, base = false;
  const update = () => {
    rate = Math.max(2, Math.min(100, Math.round((temp * 1.4 + wind * .45) * (1 - humid / 130))));
    m.set(rate, rate + "%", rate > 70 ? "warn" : "");
    const s = ctx.store;
    if (rate >= 65 && !s.fast) { s.fast = 1; ctx.save(); ctx.good(L("Warm, windy and dry: water evaporates from the leaves fast, and more is pulled up from the roots.", "Calor, viento y aire seco: el agua se evapora rápido y sube más desde las raíces."), 12); }
    if (base && rate <= 8 && !s.slow) { s.slow = 1; ctx.save(); ctx.good(L("Cool, still and humid: very little evaporates.", "Fresco, sin viento y húmedo: se evapora muy poco."), 12); }
    tasks.innerHTML = (s.fast ? "✓ " : "○ ") + L("make the plant lose water fast", "que pierda agua rápido") + " &nbsp; " + (s.slow ? "✓ " : "○ ") + L("make it almost stop", "que casi se detenga");
    if (s.fast && s.slow && !quiz) { quiz = true; quizQueue(ctx, { steps: [
      { q: L("Through which tiny openings in the leaf does the water vapour leave?", "¿Por qué pequeñas aberturas de la hoja sale el vapor de agua?"), options: [
        [L("Stomata", "Estomas"), true, L("Yes. Stoma means mouth.", "Sí. Estoma significa boca.")],
        [L("Root hairs", "Pelos radicales"), false, L("Those take water in, underground.", "Esos absorben agua bajo tierra.")],
        [L("Anthers", "Anteras"), false, L("Anthers hold pollen.", "Las anteras tienen polen.")]] },
      { q: L("Which tube carries the sugar made in the leaves down to the roots?", "¿Qué tubo lleva a las raíces el azúcar fabricado en las hojas?"), options: [
        [L("Phloem", "Floema"), true, L("Phloem carries food; xylem carries water up.", "El floema lleva alimento; el xilema sube agua.")],
        [L("Xylem", "Xilema"), false, L("Xylem carries water and minerals up.", "El xilema sube agua y minerales.")],
        [L("Pollen tube", "Tubo polínico"), false, L("That is inside the flower.", "Ese está en la flor.")]] },
    ], key: "trq", onDone: () => ctx.done(L("You controlled transpiration and traced water up and food down.", "Has controlado la transpiración y seguido el agua y el alimento.")) });
      if (ctx.store.trq >= 2) ctx.done(L("You controlled transpiration and traced water up and food down.", "Has controlado la transpiración y seguido el agua y el alimento.")); }
  };
  slider(ctx.panel, L("Temperature", "Temperatura"), 5, 40, temp, v => { temp = v; base = true; update(); }, v => v + " °C");
  slider(ctx.panel, L("Wind", "Viento"), 0, 100, wind, v => { wind = v; base = true; update(); }, v => v + "%");
  slider(ctx.panel, L("Humidity of the air", "Humedad del aire"), 0, 100, humid, v => { humid = v; base = true; update(); }, v => v + "%");
  ctx.panel.append(tasks); update();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "roots", tab: ["Root rescue", "Raíces al rescate"], brief: ["Two plants, two root systems. Choose the right one for each problem.", "Dos plantas y dos tipos de raíz. Elige la adecuada para cada problema."], build: roots },
    { id: "soil", tab: ["Mix a soil", "Mezcla un suelo"], brief: ["Change the soil recipe until the plant thrives.", "Cambia la receta del suelo hasta que la planta prospere."], build: soil },
    { id: "npk", tab: ["Plant clinic", "Clínica vegetal"], brief: ["Three sick plants. Feed each one the nutrient it lacks.", "Tres plantas enfermas. Da a cada una el nutriente que le falta."], build: clinic },
    { id: "transpiration", tab: ["Water journey", "Viaje del agua"], brief: ["Change the weather and watch water move through the plant.", "Cambia el tiempo y mira cómo se mueve el agua por la planta."], build: transpire },
  ] });
}
