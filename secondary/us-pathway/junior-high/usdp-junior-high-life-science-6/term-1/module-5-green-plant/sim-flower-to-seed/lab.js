/* Flower to Seed - dissect a flower, pollinate, disperse seeds, open seeds. */
import { T, C, L, mesh, std, glowSprite, noiseTex, rng, sfx, reduced, skyBackdrop, meadow } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, chips, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const petalMat = c => new T.MeshPhysicalMaterial({ color: C(c), roughness: .55, clearcoat: .3, side: T.DoubleSide });
/* A large flower with named, tappable part groups. */
function flower(color = 0xf0568a) {
  const g = new T.Group(), parts = { sepal: new T.Group(), petal: new T.Group(), stamen: new T.Group(), pistil: new T.Group() };
  Object.values(parts).forEach(p => g.add(p));
  g.add(mesh(new T.CylinderGeometry(.1, .14, 2.2, 14), std(0x3c8c38, .7), 0, -1.15, 0));
  const pm = petalMat(color), sm = petalMat(0x4f9a3a);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const h = new T.Group(); h.rotation.y = a;
    const pet = mesh(new T.SphereGeometry(.55, 24, 16), pm, .82, .38, 0); pet.scale.set(1.35, .1, .78); pet.rotation.z = .42; h.add(pet); parts.petal.add(h);
    const h2 = new T.Group(); h2.rotation.y = a + .52;
    const sep = mesh(new T.SphereGeometry(.34, 16, 12), sm, .55, -.12, 0); sep.scale.set(1.6, .14, .5); sep.rotation.z = -.12; h2.add(sep); parts.sepal.add(h2);
    const h3 = new T.Group(); h3.rotation.y = a + .25;
    const fil = mesh(new T.CylinderGeometry(.022, .022, .9, 8), std(0xf4eecb, .6), .27, .5, 0); fil.rotation.z = -.36; h3.add(fil);
    const anther = mesh(new T.SphereGeometry(.09, 14, 10), std(0xf2b705, .8), .43, .94, 0); anther.scale.set(1, 1.5, 1); h3.add(anther); parts.stamen.add(h3);
  }
  const pg = parts.pistil;
  pg.add(mesh(new T.SphereGeometry(.22, 20, 14), std(0x8cc152, .6), 0, .12, 0));
  pg.add(mesh(new T.CylinderGeometry(.05, .08, 1, 12), std(0xa6d06a, .6), 0, .7, 0));
  const stigma = mesh(new T.SphereGeometry(.13, 18, 12), std(0xd9f27a, .5), 0, 1.24, 0); pg.add(stigma);
  g.userData = { parts, stigma };
  return g;
}

/* ---------------------------------------------------------- 1. dissection */
function dissect(ctx) {
  const st = ctx.stage3d({ cam: { theta: .5, phi: .95, dist: 6, target: [0, .3, 0] }, limits: { minDist: 3.5, maxDist: 10 } });
  let f, chosen = null;
  if (st) { skyBackdrop(st); meadow(st, 60); f = flower(); f.position.y = 2.2; st.scene.add(f); st.flyTo({ target: [0, 2.4, 0] }, true); st.onFrame.push((dt, t) => { if (!reduced()) f.rotation.z = Math.sin(t * .7) * .03; Object.entries(f.userData.parts).forEach(([k, p]) => p.scale.setScalar(chosen === k ? 1.12 + (reduced() ? 0 : Math.sin(t * 5) * .03) : 1)); }); }
  const names = { sepal: L("Sepals", "Sépalos"), petal: L("Petals", "Pétalos"), stamen: L("Stamens (male)", "Estambres (masculino)"), pistil: L("Pistil (female)", "Pistilo (femenino)") };
  const jobs = [["sepal", L("Protect the flower while it is still a bud.", "Protegen la flor cuando aún es un capullo.")],
    ["petal", L("Use colour to attract insects and birds.", "Atraen con su color a insectos y aves.")],
    ["stamen", L("Make the pollen.", "Producen el polen.")],
    ["pistil", L("Catches pollen and holds what will become seeds.", "Recoge el polen y guarda lo que serán semillas.")]];
  const found = ctx.store.found || (ctx.store.found = {});
  const order = jobs;
  const prompt = el("div", "ls-card"); ctx.panel.append(prompt);
  const row = el("div", "ls-row"); ctx.panel.append(row);
  const paint = () => {
    const next = order.find(j => !found[j[0]]);
    prompt.innerHTML = next ? `<small>${Object.keys(found).length + 1} / 4</small><b>${L("Which part does this job?", "¿Qué parte hace este trabajo?")}</b><span>${next[1]}</span>` : `<b>${L("Flower mapped!", "¡Flor descubierta!")}</b>`;
    ctx.unlabel(); if (st) Object.keys(found).forEach(k => ctx.label(f.userData.parts[k], names[k], k === "petal" ? .5 : k === "sepal" ? -.1 : k === "stamen" ? 1.05 : 1.45));
  };
  const pick = (k, b) => {
    const next = order.find(j => !found[j[0]]); chosen = k; if (!next) return;
    if (next[0] !== k) { ctx.say(L("Look at where that part sits, and try another.", "Fíjate en dónde está esa parte y prueba otra."), false); return; }
    found[k] = 1; ctx.save(); ctx.good(`${names[k]}: ${next[1]}`, 8, b || row); if (st) st.burst(new T.Vector3(0, 3, 0), 0xffd75e, 30); paint();
    if (order.every(j => found[j[0]])) ctx.done(L("You know the four flower parts and their jobs.", "Conoces las cuatro partes de la flor y su función."));
  };
  shuffle(Object.keys(names)).forEach(k => row.append(btn(names[k], b => pick(k, b))));
  if (st) Object.entries(f.userData.parts).forEach(([k, p]) => st.pickable(p, () => pick(k)));
  ctx.panel.append(el("p", "ls-note", L("Tap a part on the 3D flower or use the buttons. Drag to turn it.", "Toca una parte de la flor 3D o usa los botones. Arrastra para girarla.")));
  ctx.panel.append(el("div", "", `<img src="photos/hibiscus.jpg" alt="${L("A real flower: find the stamens and pistil", "Una flor real: busca estambres y pistilo")}" style="width:100%;max-height:170px;object-fit:cover;border-radius:10px">`)); loadCredits(ctx.panel, ["hibiscus"]);
  paint();
}

/* --------------------------------------------------------- 2. pollination */
function pollinate(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.15, dist: 9, target: [0, 1.6, 0] }, limits: { minDist: 5, maxDist: 14 } });
  let a, b, bee, wings = [], grains = [], carry = false, seeds = [];
  const beePos = { x: 0, y: 3.6, z: 1.2 };
  if (st) {
    skyBackdrop(st); meadow(st, 80);
    a = flower(0xf0568a); a.position.set(-2.4, 2, 0); b = flower(0x8a63e6); b.position.set(2.4, 2, 0); st.scene.add(a, b);
    bee = new T.Group(); const bm = std(0xf2b705, .7);
    const body = mesh(new T.SphereGeometry(.24, 20, 14), bm); body.scale.set(1.4, 1, 1); bee.add(body);
    [-.1, .1].forEach(x => { const s = mesh(new T.TorusGeometry(.215, .04, 8, 24), std(0x1a1410, .7), x, 0, 0); s.rotation.y = Math.PI / 2; bee.add(s); });
    bee.add(mesh(new T.SphereGeometry(.15, 16, 12), std(0x1a1410, .5), .38, .04, 0));
    [-1, 1].forEach(s => { const w = mesh(new T.SphereGeometry(.2, 14, 8), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .45, roughness: .1 }), -.05, .2, s * .2, false); w.scale.set(.7, .08, 1.2); bee.add(w); wings.push(w); });
    for (let i = 0; i < 10; i++) { const g = glowSprite(0xffd23f, .22); g.position.set((i % 5) * .09 - .18, -.25 - (i > 4 ? .08 : 0), (i % 3) * .07 - .07); bee.add(g); grains.push(g); }
    st.scene.add(bee);
    [a, b].forEach(fl => { for (let i = 0; i < 5; i++) { const s = mesh(new T.SphereGeometry(.07, 10, 8), std(0x7a4a22, .7), Math.cos(i * 1.26) * .14, .1 + (i % 2) * .08, Math.sin(i * 1.26) * .2 + .18, false); s.visible = false; fl.add(s); if (fl === b) seeds.push(s); } });
    st.onFrame.push((dt, t) => {
      bee.position.set(beePos.x, beePos.y + (reduced() ? 0 : Math.sin(t * 6) * .06), beePos.z);
      wings.forEach((w, i) => w.rotation.x = reduced() ? 0 : Math.sin(t * 40) * .6 * (i ? 1 : -1));
      grains.forEach(g => g.visible = carry);
    });
  }
  const s = ctx.store; s.step = s.step || 0;
  const info = el("div", "ls-card"); ctx.panel.append(info);
  const row = el("div", "ls-col"); ctx.panel.append(row);
  const spots = [
    ["aS", L("Fly to the stamens of the pink flower", "Volar a los estambres de la flor rosa"), [-2, 3.3, .5]],
    ["aP", L("Fly to the pistil of the pink flower", "Volar al pistilo de la flor rosa"), [-2.4, 3.6, .2]],
    ["bP", L("Fly to the pistil of the purple flower", "Volar al pistilo de la flor morada"), [2.4, 3.6, .2]],
    ["bS", L("Fly to the sepals of the purple flower", "Volar a los sépalos de la flor morada"), [3, 2, .5]],
  ];
  const goal = () => { info.innerHTML = s.step === 0 ? `<b>${L("Step 1: pick up pollen", "Paso 1: recoge polen")}</b><span>${L("Where is pollen made?", "¿Dónde se produce el polen?")}</span>` : s.step === 1 ? `<b>${L("Step 2: deliver it", "Paso 2: entrégalo")}</b><span>${L("Carry it to the female part of the other flower.", "Llévalo a la parte femenina de la otra flor.")}</span>` : `<b>${L("Pollinated!", "¡Polinizada!")}</b><span>${L("Seeds are starting to form.", "Empiezan a formarse las semillas.")}</span>`; };
  const fly = (k, to, el_) => {
    if (st) st.tween(beePos, { x: to[0], y: to[1], z: to[2] }, .9);
    ctx.later(reduced() ? 0 : 950, () => {
      if (s.step === 0) {
        if (k === "aS") { s.step = 1; carry = true; ctx.save(); ctx.good(L("Pollen sticks to the bee. It was made by the stamens.", "El polen se pega a la abeja. Lo producen los estambres."), 10, el_); }
        else ctx.say(L("No pollen here. Which part makes pollen?", "Aquí no hay polen. ¿Qué parte lo produce?"), false);
      } else if (s.step === 1) {
        if (k === "bP") { s.step = 2; carry = false; ctx.save(); ctx.good(L("Pollination! Pollen moved from a stamen to a pistil, so seeds can form.", "¡Polinización! El polen pasó de un estambre a un pistilo y pueden formarse semillas."), 15, el_); if (st) { st.burst(new T.Vector3(2.4, 3.4, 0), 0xffd23f, 50); seeds.forEach(x => x.visible = true); } after(); }
        else ctx.say(k === "aS" ? L("You already have this pollen.", "Ya tienes este polen.") : L("Choose the female part of the other flower.", "Elige la parte femenina de la otra flor."), false);
      }
      goal();
    });
  };
  spots.forEach(([k, label, to]) => row.append(btn(label, x => { if (s.step < 2) fly(k, to, x); }, "ls-opt")));
  let asked = false;
  function after() {
    if (asked) return; asked = true; row.hidden = true;
    quizQueue(ctx, { key: "pq", steps: [
      { q: L("What is pollination?", "¿Qué es la polinización?"), options: [
        [L("Pollen moving from a stamen to a pistil", "El paso del polen del estambre al pistilo"), true, L("Exactly.", "Exacto.")],
        [L("A seed moving away from its parent plant", "Una semilla que se aleja de la planta madre"), false, L("That is seed dispersal.", "Eso es la dispersión de semillas.")],
        [L("A root taking in water from the soil", "Una raíz que absorbe agua del suelo"), false, L("Think about pollen.", "Piensa en el polen.")]] },
      { q: L("Grass flowers have no bright petals. What most likely carries their pollen?", "Las flores de la hierba no tienen pétalos vistosos. ¿Qué lleva su polen?"), options: [
        [L("The wind", "El viento"), true, L("Yes: with no need to attract animals, they release light pollen into the wind.", "Sí: no necesitan atraer animales y sueltan polen ligero al viento.")],
        [L("Bees looking for colour", "Abejas que buscan color"), false, L("There is no colour to find.", "No hay color que buscar.")],
        [L("Birds drinking nectar", "Aves que beben néctar"), false, L("Birds are drawn to bright, sweet flowers.", "Las aves van a flores vistosas y dulces.")]] },
    ], onDone: () => ctx.done(L("You pollinated a flower and know why petals matter.", "Has polinizado una flor y sabes para qué sirven los pétalos.")) });
  }
  if (s.step >= 2) { seeds.forEach(x => x.visible = true); after(); } else if (s.step === 1) carry = true;
  ctx.panel.append(el("div", "", `<img src="photos/bee.jpg" alt="${L("A real honey bee carrying pollen", "Una abeja real con polen")}" style="width:100%;max-height:170px;object-fit:cover;border-radius:10px">`)); loadCredits(ctx.panel, ["bee"]);
  goal();
}

/* ------------------------------------------------------------ 3. dispersal */
function disperse(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.2, dist: 12, target: [0, 1.6, 0] }, limits: { minDist: 7, maxDist: 18 } });
  const flying = [];
  if (st) {
    skyBackdrop(st); meadow(st, 90);
    st.scene.add(mesh(new T.CylinderGeometry(.15, .22, 2.4, 12), std(0x5b7a32, .8), -4, 1.2, 0));
    for (let i = 0; i < 12; i++) st.scene.add(mesh(new T.SphereGeometry(.55, 16, 12), std(0x3f8f3a, .8), -4 + Math.cos(i) * .7, 2.6 + Math.sin(i * 1.7) * .4, Math.sin(i) * .7));
    const water = mesh(new T.CircleGeometry(2.2, 40), new T.MeshPhysicalMaterial({ color: C(0x2f8fc4), roughness: .08, metalness: .2, clearcoat: 1 }), 3.6, .03, .5, false); water.rotation.x = -Math.PI / 2; st.scene.add(water);
    st.onFrame.push(dt => {
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i]; f.t = Math.min(1, f.t + dt / f.dur);
        const k = f.t; f.m.position.set(-4 + (f.to[0] + 4) * k, 2.6 * (1 - k) + f.to[1] * k + Math.sin(k * Math.PI) * f.arc, f.to[2] * k);
        if (!reduced()) { f.m.rotation.y += dt * f.spin; f.m.rotation.z = k < 1 ? Math.sin(k * 20) * .4 : 0; }
        if (f.t >= 1) flying.splice(i, 1);
      }
    });
  }
  const launch = way => {
    if (!st) return;
    const cfg = { wind: { arc: 2.4, dur: 2.6, spin: 3, x: 4.6, col: 0xffffff }, animal: { arc: .5, dur: 2, spin: 0, x: 1, col: 0x7a4a22 }, water: { arc: .8, dur: 2.2, spin: 1, x: 3.6, col: 0x8a5a2a }, burst: { arc: 1.6, dur: .9, spin: 9, x: -1.4, col: 0x2e2416 } }[way];
    for (let i = 0; i < 9; i++) {
      const m = way === "wind" ? glowSprite(0xffffff, .42) : mesh(new T.SphereGeometry(way === "water" ? .28 : .13, 12, 9), std(cfg.col, .7));
      st.scene.add(m); flying.push({ m, t: -i * .03, dur: cfg.dur * (.85 + Math.random() * .4), arc: cfg.arc * (.6 + Math.random()), spin: cfg.spin, to: [cfg.x + (Math.random() - .5) * 2.2, way === "water" ? .15 : .1, (Math.random() - .5) * 2.4] });
    }
    sfx("pop");
  };
  const items = [
    ["dandelion", L("Dandelion: tiny seeds with parachutes", "Diente de león: semillas con paracaídas"), "wind", L("Light seeds with parachutes drift on the wind.", "Las semillas ligeras con paracaídas viajan con el viento.")],
    ["maple", L("Maple: seeds with a papery wing", "Arce: semillas con un ala fina"), "wind", L("The wing keeps the seed in the air longer.", "El ala mantiene la semilla más tiempo en el aire.")],
    ["burdock", L("Burdock: a burr covered in hooks", "Bardana: un fruto lleno de ganchos"), "animal", L("Hooks catch on fur and socks.", "Los ganchos se enganchan en el pelo y los calcetines.")],
    ["cherry", L("Juicy berries eaten by birds", "Bayas jugosas que comen las aves"), "animal", L("The bird eats the fruit and drops the seeds far away.", "El ave come el fruto y deja las semillas lejos.")],
    ["coconut", L("Coconut: a big floating seed", "Coco: una semilla grande que flota"), "water", L("It floats across the sea to a new shore.", "Flota por el mar hasta otra costa.")],
    ["balsam", L("Balsam: a pod that snaps open", "Balsamina: una vaina que estalla"), "burst", L("The pod explodes and flings its seeds.", "La vaina estalla y lanza las semillas.")],
  ].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins: [["wind", L("Wind", "Viento")], ["animal", L("Animals", "Animales")], ["water", L("Water", "Agua")], ["burst", L("Explosion", "Explosión")]],
    onPlace: (it, k) => { if (!ctx.store.quiet) launch(k); },
    onDone: () => ctx.done(L("Seeds travel so the young plant does not compete with its parent.", "Las semillas viajan para que la planta joven no compita con su madre.")) });
  loadCredits(ctx.panel, items.map(i => i.id));
}

/* -------------------------------------------------------------- 4. seeds */
function openSeed(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.3, dist: 6.5, target: [0, 0, 0] }, skyLight: 0xfff6e0, groundLight: 0x46382a, limits: { minDist: 4, maxDist: 11 } });
  let kind = "bean", groups = {}, open = 0, targetOpen = 0;
  if (st) {
    st.scene.background = new T.Color(C(0x10242c));
    const coat = petalMat(0x9a4a2e), cot = std(0xf0e2b6, .75, 0, { bumpMap: noiseTex("#808080", .4, 1500), bumpScale: .03 });
    const make = k => {
      const g = new T.Group(), halves = [];
      [-1, 1].forEach(s => {
        const h = new T.Group();
        const geo = new T.SphereGeometry(1.2, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const shell = mesh(geo, k === "bean" ? coat : petalMat(0xe0a91c)); shell.rotation.x = s * -Math.PI / 2; shell.scale.set(k === "bean" ? 1.35 : 1, .42, k === "bean" ? .9 : 1.15); h.add(shell);
        const face = mesh(new T.CircleGeometry(1.14, 48), k === "bean" ? cot : std(0xf6d365, .8)); face.scale.set(k === "bean" ? 1.35 : 1, k === "bean" ? .9 : 1.15, 1); if (s < 0) face.rotation.y = Math.PI; h.add(face);
        g.add(h); halves.push(h);
      });
      const embryo = new T.Group(); embryo.add(mesh(new T.CylinderGeometry(.07, .11, .7, 12), std(0x9fd65c, .6), 0, -.1, 0));
      [-1, 1].forEach(s => { const lf = mesh(new T.SphereGeometry(.2, 16, 10), std(0x7cc23f, .6), s * .13, .34, 0); lf.scale.set(.6, 1.2, .2); lf.rotation.z = -s * .5; embryo.add(lf); });
      embryo.position.set(k === "bean" ? -.75 : 0, k === "bean" ? 0 : -.45, .06); halves[1].add(embryo);
      g.userData = { halves, embryo };
      return g;
    };
    groups.bean = make("bean"); groups.maize = make("maize"); st.scene.add(groups.bean, groups.maize);
    st.onFrame.push((dt, t) => {
      open += (targetOpen - open) * Math.min(1, dt * 4);
      Object.entries(groups).forEach(([k, g]) => { g.visible = k === kind; const h = g.userData.halves; h[0].position.set(-open * 1.5, 0, -open * .1); h[1].position.set(open * 1.5, 0, open * .1); h[0].rotation.y = open * Math.PI; h[1].rotation.y = 0; g.userData.embryo.visible = open > .3; if (!reduced()) g.rotation.y = Math.sin(t * .5) * .15; });
    });
  }
  const pill = el("span", "ls-pill"); ctx.overlay.append(pill);
  const show = k => { kind = k; targetOpen = 0; open = 0; pill.textContent = ""; };
  chips(ctx.panel, [["bean", L("Bean", "Judía")], ["maize", L("Maize", "Maíz")]], show, "bean");
  const imgs = el("div", "ls-row"); imgs.innerHTML = `<img src="photos/bean.jpg" alt="${L("Bean seeds", "Judías")}" style="width:48%;border-radius:10px"><img src="photos/maize.jpg" alt="${L("Maize kernels", "Granos de maíz")}" style="width:48%;border-radius:10px">`;
  const opened = ctx.store.opened || (ctx.store.opened = {});
  let asked = false;
  ctx.panel.append(btn(L("Cut the seed open", "Abrir la semilla"), () => {
    targetOpen = 1; sfx("pop"); opened[kind] = 1; ctx.save();
    pill.textContent = kind === "bean" ? L("Seed coat · two cotyledons (food) · embryo (baby plant)", "Cubierta · dos cotiledones (alimento) · embrión (planta bebé)") : L("Seed coat · one cotyledon · endosperm (food) · embryo", "Cubierta · un cotiledón · endospermo (alimento) · embrión");
    ctx.say(kind === "bean" ? L("A bean is a dicot: two cotyledons hold the food.", "La judía es dicotiledónea: dos cotiledones guardan el alimento.") : L("Maize is a monocot: one cotyledon, and most food is in the endosperm.", "El maíz es monocotiledóneo: un cotiledón y casi todo el alimento en el endospermo."), true);
    if (opened.bean && opened.maize) ask();
  }, "ls-btn"));
  ctx.panel.append(imgs); loadCredits(ctx.panel, ["bean", "maize"]);
  function ask() {
    if (asked) return; asked = true;
    quizQueue(ctx, { steps: [
      { q: L("Which part of a seed is the baby plant?", "¿Qué parte de la semilla es la planta bebé?"), options: [
        [L("The embryo", "El embrión"), true, L("Yes.", "Sí.")],
        [L("The seed coat", "La cubierta"), false, L("The coat protects it.", "La cubierta lo protege.")],
        [L("The petal", "El pétalo"), false, L("Petals are on flowers.", "Los pétalos son de las flores.")]] },
      { q: L("A seed has two cotyledons storing its food. It is a...", "Una semilla guarda el alimento en dos cotiledones. Es una..."), options: [
        [L("dicot, like a bean", "dicotiledónea, como la judía"), true, L("Di means two.", "Di significa dos.")],
        [L("monocot, like maize", "monocotiledónea, como el maíz"), false, L("Mono means one.", "Mono significa uno.")],
        [L("spore, like a fern", "espora, como un helecho"), false, L("Spores are not seeds.", "Las esporas no son semillas.")]] },
    ], onDone: () => ctx.done(L("You opened two seeds and told monocot from dicot.", "Has abierto dos semillas y distinguido mono de dicotiledónea.")) });
  }
  if (opened.bean && opened.maize) ask();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "parts", tab: ["Dissect a flower", "Disecciona una flor"], brief: ["Find the four parts of a flower by the job each one does.", "Encuentra las cuatro partes de una flor por el trabajo que hacen."], build: dissect },
    { id: "pollinate", tab: ["Bee courier", "Abeja mensajera"], brief: ["Fly the bee so that the purple flower can make seeds.", "Guía a la abeja para que la flor morada pueda hacer semillas."], build: pollinate },
    { id: "disperse", tab: ["Seed travel", "Viaje de semillas"], brief: ["How does each real seed leave home? Sort it and watch it go.", "¿Cómo sale de casa cada semilla? Clasifícala y mírala viajar."], build: disperse },
    { id: "seeds", tab: ["Inside a seed", "Dentro de la semilla"], brief: ["Cut open a bean and a maize kernel and compare them.", "Abre una judía y un grano de maíz y compáralos."], build: openSeed },
  ] });
}
