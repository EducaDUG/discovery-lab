/* Food Lab - bile and enzymes, soluble and insoluble fibre, meal design, photosynthesis and respiration. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake, rng } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, meter, sorter, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 24, 16), mat, x, y, z, false);
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0) => mesh(new T.CylinderGeometry(a, b, h, 28), mat, x, y, z);
const glass = () => new T.MeshPhysicalMaterial({ color: C(0xd8f0ff), transparent: true, opacity: .18, roughness: .04, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
const liquid = c => new T.MeshPhysicalMaterial({ color: C(c), transparent: true, opacity: .5, roughness: .1, depthWrite: false });
const dark = (st, col = 0x10202e) => { st.scene.background = new T.Color(C(col)); st.scene.add(cyl(6, 6, .3, std(0x22384a, .8), 0, -2.15, 0)); };
function tube(st, x, col, r = .55) {
  const g = new T.Group(); g.position.x = x;
  const w = mesh(new T.CylinderGeometry(r, r, 3.4, 28, 1, true), glass(), 0, 0, 0, false), bottom = ball(r, glass(), 0, -1.7, 0);
  const l = cyl(r * .92, r * .92, 2.4, liquid(col), 0, -.5, 0);
  g.add(w, bottom, l); st.scene.add(g); g.userData.liquid = l; return g;
}
const choose = (ctx, box, opts, onRight) => {
  box.innerHTML = "";
  shuffle(opts).forEach(([label, ok, why]) => {
    const b = btn(label, () => { if (!ok) { shake(b); b.disabled = true; ctx.say(why, false); return; } onRight(b, why); }, "ls-opt");
    if (window.__trailer) b.dataset.r = ok ? "1" : "0"; box.append(b);
  });
};

/* ------------------------------------------------- 1. bile and enzymes */
function enzymes(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.4, dist: 8.5, target: [0, -.3, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.step = s.step || 0;
  let tubes = [], fat = [], bits = [];
  if (st) {
    dark(st);
    tubes = [tube(st, -1.8, 0xbfd8ff), tube(st, 0, 0xbfd8ff), tube(st, 1.8, 0xbfd8ff)];
    const big = ball(.46, std(0xffc93c, .2), 0, .15, 0); tubes[0].add(big); fat.push(big);
    for (let i = 0; i < 26; i++) { const d = ball(.11, std(0xffc93c, .2), Math.cos(i * 2.4) * .36 * ((i % 3 + 1) / 3), -1.3 + i / 26 * 1.9, Math.sin(i * 2.4) * .36 * ((i % 3 + 1) / 3)); d.visible = false; tubes[0].add(d); fat.push(d); }
    [[tubes[1], 0xf2efe2], [tubes[2], 0xc96f6f]].forEach(([g, col], k) => { const chain = []; for (let i = 0; i < 9; i++) { const b = ball(.14, std(col, .4), Math.sin(i * 1.4) * .2, -1.1 + i * .22, 0); g.add(b); chain.push(b); } bits[k] = chain; });
    ["Fat", "Starch", "Protein"].forEach((n, i) => ctx.label(tubes[i], L(n, ["Grasa", "Almidón", "Proteína"][i]), 2.05));
    st.onFrame.push((dt, t) => { if (!reduced()) { fat.forEach((d, i) => d.position.y += Math.sin(t * 2 + i) * .0016); bits.forEach((c, k) => c.forEach((b, i) => { if (b.userData.free) { b.position.x = Math.sin(t * 1.5 + i * 2 + k) * .3; b.position.z = Math.cos(t * 1.2 + i) * .28; } })); } });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-col"); ctx.panel.append(card, row);
  const area = meter(ctx.panel, L("Fat surface area for enzymes", "Superficie de grasa para las enzimas"));
  const emulsify = quiet => { if (!st) return; fat[0].visible = false; fat.slice(1).forEach(d => { d.visible = true; if (!quiet) { d.scale.setScalar(.01); st.tween(d.scale, { x: 1, y: 1, z: 1 }, .6); } }); };
  const digest = (k, quiet) => { if (!st) return; bits[k].forEach((b, i) => { b.userData.free = true; const y = -1.4 + (i * 5 % 9) * .24; if (quiet) b.position.y = y; else st.tween(b.position, { y }, .9, { delay: i * .05 }); }); if (!quiet) st.burst(V(k ? 1.8 : 0, .2, .6), 0x9dff9d, 24); };
  const STEPS = [
    { q: ["The fat is one big blob. What would you add first?", "La grasa es una gran gota. ¿Qué añades primero?"], o: [["Bile, made in the liver", "Bilis, producida en el hígado", true], ["More fat", "Más grasa"], ["Sand", "Arena"]], why: ["Bile breaks fat into tiny droplets: far more surface.", "La bilis divide la grasa en gotitas: mucha más superficie."], fx: emulsify },
    { q: ["Which enzyme breaks down starch?", "¿Qué enzima digiere el almidón?"], o: [["Amylase", "Amilasa", true], ["Lipase", "Lipasa"], ["Protease", "Proteasa"]], why: ["Amylase turns starch into sugars.", "La amilasa convierte el almidón en azúcares."], fx: q => digest(0, q) },
    { q: ["Which enzyme breaks protein into amino acids?", "¿Qué enzima convierte la proteína en aminoácidos?"], o: [["Amylase", "Amilasa"], ["Protease", "Proteasa", true], ["Lipase", "Lipasa"]], why: ["Protease cuts the chain into amino acids.", "La proteasa corta la cadena en aminoácidos."], fx: q => digest(1, q) },
    { q: ["Now digest the fat droplets. Which enzyme?", "Ahora digiere las gotitas de grasa. ¿Qué enzima?"], o: [["Protease", "Proteasa"], ["Amylase", "Amilasa"], ["Lipase", "Lipasa", true]], why: ["Lipase digests fat. The pancreas makes it.", "La lipasa digiere la grasa. La produce el páncreas."], fx: q => { if (!st) return; fat.slice(1).forEach(d => { d.material.color.copy(C(0xfff1b0)); d.scale.setScalar(.6); }); if (!q) st.burst(V(-1.8, 0, .6), 0xffe07a, 30); } }
  ];
  const finish = () => ctx.done(L("Bile spreads fat out; enzymes break big molecules into small ones.", "La bilis dispersa la grasa; las enzimas parten moléculas grandes en pequeñas."));
  const paint = () => {
    area.set(s.step >= 1 ? 100 : 15, s.step >= 1 ? L("large", "grande") : L("small", "pequeña"));
    const x = STEPS[s.step];
    if (!x) { card.innerHTML = `<b>${L("All digested!", "¡Todo digerido!")}</b>`; row.innerHTML = ""; return finish(); }
    card.innerHTML = `<b>${L(...x.q)}</b><small>${s.step + 1} / 4</small>`;
    choose(ctx, row, x.o.map(o => [L(o[0], o[1]), !!o[2], L("Watch the three tubes and think again.", "Observa los tres tubos y piénsalo de nuevo.")]), b => { s.step++; ctx.save(); x.fx(false); ctx.good(L(...x.why), 10, b); paint(); });
  };
  STEPS.slice(0, s.step).forEach(x => x.fx(true)); paint();
}

/* ------------------------------------------------------------ 2. fibre */
const FOOD = {
  oats: ["Oats", "Avena"], beans: ["Beans", "Alubias"], bread: ["Wholemeal bread", "Pan integral"], carrot: ["Carrot", "Zanahoria"], apple: ["Apple", "Manzana"],
  egg: ["Eggs", "Huevos"], fish: ["Fish", "Pescado"], rice: ["White rice", "Arroz blanco"], oil: ["Olive oil", "Aceite de oliva"]
};
function fibre(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.35, dist: 8.5, target: [0, -.3, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.a = s.a || false; s.b = s.b || false;
  let tubes = [], grains = [[], []];
  if (st) {
    dark(st, 0x14241c); tubes = [tube(st, -1.4, 0x9fd8ff, .75), tube(st, 1.4, 0x9fd8ff, .75)];
    [0, 1].forEach(k => { const r = rng(k + 4); for (let i = 0; i < 60; i++) { const g = k ? mesh(new T.BoxGeometry(.16, .05, .1), std(0x9a6b35, .9)) : ball(.08, std(0xe8cf94, .7)); g.userData = { x: (r() - .5) * 1.1, z: (r() - .5) * .8, y: r() }; g.position.set(g.userData.x, 2.6, g.userData.z); g.visible = false; tubes[k].add(g); grains[k].push(g); } });
    ctx.label(tubes[0], L("Oats", "Avena"), 2.05); ctx.label(tubes[1], L("Wheat bran", "Salvado de trigo"), 2.05);
    st.onFrame.push((dt, t) => { if (!reduced() && s.a) grains[0].forEach((g, i) => g.position.y += Math.sin(t + i) * .0008); });
  }
  const pour = (k, quiet) => {
    if (!st) return;
    grains[k].forEach((g, i) => { g.visible = true; const y = k ? -1.55 + g.userData.y * .35 : -1.4 + g.userData.y * 1.9; g.rotation.set(i, i * 2, i); if (quiet) g.position.y = y; else st.tween(g.position, { y }, .9, { delay: i * .012 }); });
    if (!k) { tubes[0].userData.liquid.material.color.copy(C(0xe2c178)); tubes[0].userData.liquid.material.opacity = .72; }
  };
  const card = el("div", "ls-card"), row = el("div", "ls-row"), note = el("div", "ls-card"), after = el("div"); ctx.panel.append(card, row, note);
  card.innerHTML = `<b>${L("Stir each food into water", "Remueve cada alimento en agua")}</b><span>${L("Watch what happens to the water.", "Observa qué pasa con el agua.")}</span>`;
  note.hidden = true;
  let sorting = false;
  const check = () => {
    if (!(s.a && s.b)) return; note.hidden = false;
    note.innerHTML = `<span>${L("The oats made a thick gel: soluble fibre, which helps heart health. The bran stayed as bits: insoluble fibre, which sweeps the gut. Your body digests neither.", "La avena formó un gel espeso: fibra soluble, buena para el corazón. El salvado quedó en trocitos: fibra insoluble, que barre el intestino. El cuerpo no digiere ninguna.")}</span>`;
    if (sorting) return; sorting = true; ctx.panel.append(after);
    sorter({ ...ctx, panel: after }, { key: "fib", bins: [["sol", L("Mostly soluble", "Sobre todo soluble")], ["ins", L("Mostly insoluble", "Sobre todo insoluble")]], items: [
      { id: "beans", bin: "sol", why: L("Beans are a good source of soluble fibre (they have insoluble too).", "Las alubias aportan fibra soluble (y también insoluble).") },
      { id: "bread", bin: "ins", why: L("The bran in wholemeal flour is insoluble.", "El salvado de la harina integral es insoluble.") },
      { id: "oats", bin: "sol", why: L("Oats form a gel: soluble.", "La avena forma gel: soluble.") },
      { id: "carrot", bin: "ins", why: L("Tough plant cell walls make much of it insoluble here.", "Sus paredes vegetales duras aportan sobre todo fibra insoluble.") }
    ].map(i => ({ ...i, name: L(...FOOD[i.id]), img: `photos/${i.id}.jpg` })), onDone: () => ctx.done(L("Both kinds of fibre matter, and whole foods often contain both.", "Las dos clases de fibra importan, y los alimentos integrales suelen tener ambas.")) });
    loadCredits(ctx.panel, ["beans", "bread", "oats", "carrot"]);
  };
  [["a", 0, L("Stir in oats", "Añadir avena")], ["b", 1, L("Stir in wheat bran", "Añadir salvado")]].forEach(([key, k, label]) => {
    const b = btn(label, () => { s[key] = true; ctx.save(); pour(k, false); sfx("pop"); b.disabled = true; ctx.xp(6, b); check(); }, "ls-btn"); b.disabled = s[key]; row.append(b);
  });
  if (s.a) pour(0, true); if (s.b) pour(1, true); check();
}

/* ------------------------------------------------------------ 3. meals */
const MEAL = { rice: [60, 2, 8, 4], oats: [45, 15, 14, 24], bread: [40, 6, 16, 20], beans: [30, 3, 30, 36], egg: [1, 30, 36, 0], fish: [0, 20, 44, 0], oil: [0, 60, 0, 0], apple: [18, 0, 1, 14], carrot: [8, 0, 1, 16] };
const JOBS = [
  { t: ["A runner needs quick energy before a race.", "Una corredora necesita energía rápida antes de una carrera."], ok: m => m[0] >= 70 && m[1] <= 30, hint: ["Carbohydrates are the quick fuel. Keep fat low.", "Los hidratos son el combustible rápido. Poca grasa."] },
  { t: ["A swimmer needs to repair muscles after training.", "Un nadador necesita reparar músculos tras entrenar."], ok: m => m[2] >= 60, hint: ["Proteins build and repair tissues.", "Las proteínas construyen y reparan tejidos."] },
  { t: ["A grandparent wants more fibre to stay regular.", "Un abuelo quiere más fibra para ir bien al baño."], ok: m => m[3] >= 70, hint: ["Look for plants and whole grains.", "Busca vegetales y cereales integrales."] },
  { t: ["A hiker wants long-lasting stored energy and some protein.", "Un senderista quiere reservas duraderas y algo de proteína."], ok: m => m[1] >= 60 && m[2] >= 30, hint: ["Fats store energy. Add a protein food too.", "Las grasas almacenan energía. Añade también proteína."] }
];
function meals(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: .7, dist: 7.5, target: [0, -.8, .2] }, limits: { minDist: 5, maxDist: 12 } });
  const s = ctx.store; s.job = s.job || 0;
  let plate = [], onPlate, loader, tex = {};
  if (st) {
    dark(st, 0x2a1f18);
    st.scene.add(cyl(2.7, 2.4, .18, std(0xf4f1ea, .35), 0, -1.2, 0), mesh(new T.TorusGeometry(2.5, .08, 10, 60), std(0x3c8f87, .4), 0, -1.1, 0));
    st.scene.children[st.scene.children.length - 1].rotation.x = Math.PI / 2;
    onPlate = new T.Group(); st.scene.add(onPlate); loader = new T.TextureLoader();
  }
  const serve = (id, i) => {
    if (!st) return;
    const t = tex[id] || (tex[id] = loader.load(`photos/${id}.jpg`, x => { x.encoding = T.sRGBEncoding; x.needsUpdate = true; }));
    const c = mesh(new T.CylinderGeometry(.72, .72, .14, 36), [std(0xdddddd, .6), new T.MeshBasicMaterial({ map: t }), std(0xdddddd, .6)], (i % 3 - 1) * 1.45, .8, Math.floor(i / 3) * 1.45 - .7);
    onPlate.add(c); st.tween(c.position, { y: -1.03 }, .45);
  };
  const card = el("div", "ls-card"), row = el("div", "ls-row ls-bins"), bars = el("div"), ctl = el("div", "ls-row"); ctx.panel.append(card, row, bars, ctl);
  const ms = [L("Carbohydrate", "Hidratos"), L("Fat", "Grasa"), L("Protein", "Proteína"), L("Fibre", "Fibra")].map(n => meter(bars, n));
  const total = () => plate.reduce((a, id) => a.map((v, i) => v + MEAL[id][i]), [0, 0, 0, 0]);
  const paint = () => {
    const j = JOBS[s.job], m = total();
    ms.forEach((b, i) => b.set(m[i], String(Math.round(m[i]))));
    card.innerHTML = j ? `<b>${L(...j.t)}</b><small>${s.job + 1} / 4 · ${plate.length}/4 ${L("foods", "alimentos")}</small>` : `<b>${L("Every meal served!", "¡Todos los menús servidos!")}</b>`;
    ctl.hidden = row.hidden = !j;
  };
  const clear = () => { plate = []; if (st) onPlate.clear(); paint(); };
  Object.keys(MEAL).forEach(id => {
    const b = btn(`<img src="photos/${id}.jpg" alt="" style="width:2.4em;height:2.4em;object-fit:cover;border-radius:50%;vertical-align:middle;margin-right:.4em">${L(...FOOD[id])}`, () => {
      if (plate.length >= 4 || plate.includes(id)) { shake(b); ctx.say(L("The plate holds four different foods. Clear it to start again.", "En el plato caben cuatro alimentos distintos. Vacíalo para empezar."), false); return; }
      plate.push(id); serve(id, plate.length - 1); sfx("pop"); paint();
    }, "ls-bin"); b.dataset.f = id; row.append(b);
  });
  const finish = () => ctx.done(L("Different jobs need different balances of carbohydrate, fat, protein and fibre.", "Cada necesidad pide un equilibrio distinto de hidratos, grasas, proteínas y fibra."));
  const serveBtn = btn(L("Serve meal", "Servir"), () => {
    const j = JOBS[s.job]; if (!j) return;
    if (!j.ok(total())) { shake(serveBtn); ctx.say(L(...j.hint), false); return; }
    s.job++; ctx.save(); ctx.good(L("That meal fits the job.", "Ese menú cumple su función."), 12, serveBtn); clear(); if (s.job === 4) finish();
  }, "ls-go");
  ctl.append(serveBtn, btn(L("Clear plate", "Vaciar plato"), clear, "ls-btn"));
  bars.append(el("p", "ls-credit", L("Bars are a simple game score, not exact nutrition data.", "Las barras son una puntuación de juego, no datos nutricionales exactos.")));
  loadCredits(ctx.panel, Object.keys(MEAL));
  paint(); if (s.job === 4) finish();
}

/* ------------------------------------------------------ 4. energy loop */
function loop(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.4, dist: 9, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.p = s.p || []; s.r = s.r || [];
  const flows = [];
  if (st) {
    dark(st, 0x0e1a2b);
    const leaf = ball(1.1, std(0x3fa34d, .6), -2.4, 0, 0); leaf.scale.set(.9, 1.25, .25); leaf.rotation.z = .5; const vein = cyl(.04, .06, 3, std(0x9be08a, .6), -2.4, -.2, .28); vein.rotation.z = .5;
    const mito = ball(1.1, std(0xd9663a, .45), 2.4, 0, 0); mito.scale.set(1.2, .75, .7);
    st.scene.add(leaf, vein, mito);
    for (let i = 0; i < 5; i++) { const f = mesh(new T.TorusGeometry(.22, .06, 8, 20), std(0xffd08a, .4), 1.7 + i * .35, (i % 2) * .2 - .1, .75); f.rotation.y = 1.57; st.scene.add(f); }
    const sun = glowSprite(0xffd23f, 2); sun.position.set(-3.8, 2.4, -.5); st.scene.add(sun);
    ctx.label(leaf, L("Plant cell", "Célula vegetal"), -1.7); ctx.label(mito, L("Mitochondrion", "Mitocondria"), -1.3);
    for (let i = 0; i < 40; i++) { const p = glowSprite(i < 20 ? 0x7dffb4 : 0x8fd4ff, .3); p.visible = false; st.scene.add(p); flows.push({ p, k: i / 20 % 1, top: i < 20 }); }
    st.onFrame.push(dt => flows.forEach(f => { const on = f.top ? s.p.length === 2 : s.r.length === 2; f.p.visible = on; if (!on) return; f.k = (f.k + dt * (reduced() ? .03 : .18)) % 1; const x = f.top ? -2.4 + f.k * 4.8 : 2.4 - f.k * 4.8; f.p.position.set(x, (f.top ? 1 : -1) * Math.sin(f.k * Math.PI) * 1.9, .4); }));
  }
  const card = el("div", "ls-card"), row = el("div", "ls-row ls-bins"); ctx.panel.append(card, row);
  const CHIPS = { co2: ["Carbon dioxide", "Dióxido de carbono"], h2o: ["Water", "Agua"], glu: ["Sugar", "Azúcar"], o2: ["Oxygen", "Oxígeno"] };
  const name = k => L(...CHIPS[k]);
  const eq = (got, a, b) => got.length === 2 ? `<b>${name(got[0])} + ${name(got[1])}</b>` : got.length === 1 ? `<b>${name(got[0])} + ?</b>` : "<b>? + ?</b>";
  const finish = () => ctx.done(L("Plants store light energy in sugar; respiration releases it. The products of one feed the other.", "Las plantas guardan la energía de la luz en azúcar y la respiración la libera. Los productos de una alimentan la otra."));
  const paint = () => {
    const stage = s.p.length < 2 ? "p" : s.r.length < 2 ? "r" : "";
    card.innerHTML = `<span>${L("Photosynthesis", "Fotosíntesis")}: ${L("Sunlight", "Luz")} + ${eq(s.p)} → ${L("Sugar + Oxygen", "Azúcar + Oxígeno")}</span><span>${L("Respiration", "Respiración")}: ${eq(s.r)} → ${L("Energy + Carbon dioxide + Water", "Energía + Dióxido de carbono + Agua")}</span><b>${stage === "p" ? L("What does the plant take in?", "¿Qué toma la planta?") : stage === "r" ? L("What does respiration use?", "¿Qué usa la respiración?") : L("The loop is running!", "¡El ciclo funciona!")}</b>`;
    row.hidden = !stage;
  };
  shuffle(Object.keys(CHIPS)).forEach(k => {
    const b = btn(name(k), () => {
      const stage = s.p.length < 2 ? "p" : "r", want = stage === "p" ? ["co2", "h2o"] : ["glu", "o2"], got = s[stage];
      if (!want.includes(k) || got.includes(k)) { shake(b); ctx.say(stage === "p" ? L("A plant builds sugar from things found in air and soil.", "La planta fabrica azúcar con cosas del aire y del suelo.") : L("Think about what you breathe in and what your food becomes.", "Piensa en qué inspiras y en qué se convierte tu comida."), false); return; }
      got.push(k); ctx.save(); sfx("pop");
      if (got.length === 2) ctx.good(stage === "p" ? L("Photosynthesis: the plant makes sugar and gives off oxygen.", "Fotosíntesis: la planta fabrica azúcar y suelta oxígeno.") : L("Respiration: oxygen and sugar release energy in your cells.", "Respiración: oxígeno y azúcar liberan energía en tus células."), 14, card);
      paint(); if (s.r.length === 2) finish();
    }, "ls-bin"); b.dataset.c = k; row.append(b);
  });
  paint(); if (s.r.length === 2) finish();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "enzymes", tab: ["Break it down", "A digerir"], brief: ["Three test tubes: fat, starch and protein. Digest them all.", "Tres tubos: grasa, almidón y proteína. Digiérelos todos."], build: enzymes },
    { id: "fibre", tab: ["Two fibres", "Dos fibras"], brief: ["Test two kinds of fibre in water, then sort foods.", "Prueba dos tipos de fibra en agua y clasifica alimentos."], build: fibre },
    { id: "meals", tab: ["Chef for a job", "Chef a medida"], brief: ["Build a plate that suits each person.", "Prepara un plato para cada persona."], build: meals },
    { id: "loop", tab: ["Energy loop", "Ciclo de energía"], brief: ["Close the loop between plants and your cells.", "Cierra el ciclo entre las plantas y tus células."], build: loop }
  ] });
}
