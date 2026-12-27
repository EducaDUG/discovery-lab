/* New Life Lab - binary fission, budding and spores, fertilisation, one cell or many. */
import { T, C, L, mesh, std, glowSprite, noiseTex, rng, sfx, reduced } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const gel = (c, o = .55) => new T.MeshPhysicalMaterial({ color: C(c), roughness: .15, clearcoat: 1, transparent: true, opacity: o, depthWrite: false });
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 32, 22), mat, x, y, z, false);
const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, r, 8, false), mat);
function dark(st, col = 0x0b2233) {
  st.scene.background = new T.Color(C(col)); st.scene.fog = new T.Fog(C(col), 9, 24);
  const d = []; for (let i = 0; i < 90; i++) { const s = glowSprite(0x9fd8ff, .05 + Math.random() * .1); s.position.set((Math.random() - .5) * 14, (Math.random() - .5) * 9, -1 - Math.random() * 6); st.scene.add(s); d.push(s); }
  st.onFrame.push(dt => { if (!reduced()) d.forEach((s, i) => { s.position.x += dt * .12 * (i % 3 + 1) * .4; if (s.position.x > 7) s.position.x = -7; }); });
}
const dnaRing = () => { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = .3 + Math.sin(a * 5) * .07; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 3) * .08)); } return tube(pts, .035, std(0xffd23f, .5)); };

/* ------------------------------------------------------- 1. binary fission */
function fission(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.5, dist: 8, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 16 } });
  const s = ctx.store; s.step = s.step || 0; s.gen = s.gen || 0;
  let colony, body, dnaA, dnaB, halves;
  const bacterium = () => { const g = new T.Group(); const cap = ball(.55, gel(0x55d68a, .6)); cap.scale.set(1.6, 1, 1); g.add(cap); const d = dnaRing(); d.scale.setScalar(.75); g.add(d); return g; };
  const colonyShow = n => { colony.clear(); const count = 2 ** n, cols = Math.ceil(Math.sqrt(count * 2)); for (let i = 0; i < count; i++) { const b = bacterium(); b.scale.setScalar(count > 8 ? .55 : .8); b.position.set((i % cols - (cols - 1) / 2) * (count > 8 ? 1.15 : 1.9), (Math.floor(i / cols) - (Math.ceil(count / cols) - 1) / 2) * (count > 8 ? .9 : 1.3), 0); b.rotation.z = (i % 5 - 2) * .2; colony.add(b); } };
  if (st) {
    dark(st, 0x0c2a22); body = new T.Group(); colony = new T.Group(); st.scene.add(body, colony);
    halves = [-1, 1].map(() => { const h = ball(1.15, gel(0x55d68a, .45)); body.add(h); return h; });
    dnaA = dnaRing(); dnaB = dnaRing(); body.add(dnaA, dnaB); dnaB.visible = false;
    st.onFrame.push((dt, t) => { if (!reduced()) { body.rotation.z = Math.sin(t * .6) * .06; colony.children.forEach((b, i) => b.position.y += Math.sin(t * 2 + i) * .002); } });
  }
  const pose = step => {
    if (!st) return;
    const off = [.35, .35, 1.0, 1.9][step];
    halves.forEach((h, i) => { const d = i ? 1 : -1; st.tween(h.position, { x: d * off }, .8); st.tween(h.scale, step === 3 ? { x: .9, y: .85, z: .85 } : { x: 1, y: 1, z: 1 }, .8); });
    dnaB.visible = step >= 1; st.tween(dnaA.position, { x: step >= 1 ? -[0, .45, 1.1, 1.9][step] : 0 }, .8); st.tween(dnaB.position, { x: step >= 1 ? [0, .45, 1.1, 1.9][step] : 0 }, .8);
  };
  const card = el("div", "ls-card"), row = el("div", "ls-col"), grow = el("div"); ctx.panel.append(card, row, grow);
  const steps = [["copy", L("Copy the DNA", "Copiar el ADN")], ["stretch", L("Stretch the cell longer", "Alargar la célula")], ["pinch", L("Pinch into two cells", "Estrangular en dos células")]];
  const paint = () => {
    card.innerHTML = s.step < 3 ? `<b>${L("Divide this bacterium", "Divide esta bacteria")}</b><span>${L("Choose what must happen next.", "Elige qué debe pasar ahora.")}</span>` : `<b>${2 ** s.gen} ${L("bacteria", "bacterias")}</b><span>${L("Divisions so far:", "Divisiones hasta ahora:")} ${s.gen}</span>`;
    row.hidden = s.step >= 3;
  };
  shuffle(steps.map((x, i) => [...x, i])).forEach(([k, label, i]) => row.append(btn(label, b => {
    if (i !== s.step) { ctx.say(i < s.step ? L("Already done.", "Ya está hecho.") : L("Too soon: what must each new cell receive first?", "Demasiado pronto: ¿qué debe recibir antes cada célula nueva?"), false); return; }
    s.step++; ctx.save(); pose(s.step); b.disabled = true;
    ctx.good([L("One DNA loop becomes two identical copies.", "Un bucle de ADN se convierte en dos copias idénticas."), L("The copies move apart as the cell grows longer.", "Las copias se separan al alargarse la célula."), L("Two identical cells from one parent: binary fission.", "Dos células idénticas de una sola madre: fisión binaria.")][i], 8, b);
    if (s.step === 3) { s.gen = 1; ctx.save(); ctx.later(reduced() ? 100 : 1600, () => { colonyMode(); }); }
    paint();
  }, "ls-opt")));
  let asked = false;
  function colonyMode() {
    if (st) { body.visible = false; colonyShow(s.gen); }
    paint(); grow.innerHTML = "";
    grow.append(btn(L("Let every cell divide again", "Que todas vuelvan a dividirse"), () => { if (s.gen >= 4) return; s.gen++; ctx.save(); sfx("pop"); if (st) { colonyShow(s.gen); st.flyTo({ dist: 8 + s.gen * 1.4 }); } paint(); if (s.gen >= 3) ask(); }, "ls-btn"));
    if (s.gen >= 3) ask();
  }
  function ask() {
    if (asked) return; asked = true;
    quizQueue(ctx, { key: "fq", steps: [
      { q: L("1 bacterium divides every 20 minutes. How many after 1 hour?", "1 bacteria se divide cada 20 minutos. ¿Cuántas habrá tras 1 hora?"), options: [["8", true, L("1 → 2 → 4 → 8.", "1 → 2 → 4 → 8.")], ["3", false, L("Each division doubles the number.", "Cada división duplica el número.")], ["60", false, L("Count the doublings.", "Cuenta las duplicaciones.")]] },
    ], onDone: () => ctx.done(L("One parent, identical copies, numbers that double.", "Una madre, copias idénticas y un número que se duplica.")) });
    if (ctx.store.fq >= 1) ctx.done(L("One parent, identical copies, numbers that double.", "Una madre, copias idénticas y un número que se duplica."));
  }
  if (s.step >= 3) colonyMode(); else { pose(s.step); paint(); }
}

/* ------------------------------------------------- 2. budding and spores */
function budding(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.4, dist: 9, target: [0, .5, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.bud = s.bud || 0; s.spore = s.spore || 0;
  let bud, shroom; const spores = [];
  if (st) {
    dark(st, 0x231a38);
    const y = new T.Group(); y.position.set(-2.3, .4, 0); const mum = ball(1.1, gel(0xe8c47a, .8)); mum.scale.y = 1.15; y.add(mum, ball(.35, std(0x8a5a2a, .5), -.15, 0, .4));
    bud = ball(.55, gel(0xf3d796, .85), 1.05, .55, 0); y.add(bud); st.scene.add(y);
    shroom = new T.Group(); shroom.position.set(2.3, 0, 0); shroom.add(mesh(new T.CylinderGeometry(.34, .46, 2.2, 24), std(0xf1e6cf, .8), 0, -.5, 0));
    const cap = mesh(new T.SphereGeometry(1.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(0xc0392b, .55), 0, .5, 0); cap.scale.y = .72; shroom.add(cap);
    for (let i = 0; i < 16; i++) shroom.add(ball(.1, std(0xfff6e6, .8), Math.cos(i * 2.4) * (.4 + i % 4 * .25), 1.45 - (i % 4) * .14, Math.sin(i * 2.4) * (.4 + i % 4 * .25)));
    st.scene.add(shroom);
    ctx.label(y, L("Yeast", "Levadura"), 1.9); ctx.label(shroom, L("Mushroom", "Seta"), 2);
    st.onFrame.push((dt, t) => {
      const k = .1 + s.bud / 3; const free = s.bud >= 4; bud.scale.setScalar(free ? 1.25 : k); bud.position.set(free ? 2 : .75 + k * .45, free ? 1.2 : .45 + k * .15, 0);
      if (!reduced()) { y.rotation.z = Math.sin(t) * .05; bud.position.y += Math.sin(t * 2) * .03; }
      for (let i = spores.length - 1; i >= 0; i--) { const p = spores[i]; p.t += dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.vy -= dt * .5; if (p.m.position.y < -1.6) { p.m.position.y = -1.6; p.vx = p.vy = 0; } }
    });
  }
  const release = () => { if (!st) return; for (let i = 0; i < 45; i++) { const m = glowSprite(0xffe2a8, .14); m.position.set(2.3 + (Math.random() - .5) * 2, .45, (Math.random() - .5) * 1.6); st.scene.add(m); spores.push({ m, t: 0, vx: (Math.random() - .5) * 1.8, vy: Math.random() * 1.4 - .2 }); } };
  const card = el("div", "ls-card"); ctx.panel.append(card);
  const a = btn(L("Feed the yeast", "Alimentar la levadura"), b => {
    if (s.bud >= 4) return; s.bud++; ctx.save(); sfx("pop");
    if (s.bud === 4) ctx.good(L("The bud grew on the parent and broke off: budding.", "La yema creció sobre la madre y se separó: gemación."), 10, b); else ctx.say(L("A small bud is growing on the side.", "Una pequeña yema crece a un lado."), true);
    paint();
  }, "ls-btn");
  const bb = btn(L("Tap the mushroom cap", "Golpear el sombrero"), b => { release(); if (!s.spore) { s.spore = 1; ctx.save(); ctx.good(L("Thousands of tiny spores drift away. Each can grow into a new fungus: sporulation.", "Miles de esporas se dispersan. Cada una puede dar un hongo nuevo: esporulación."), 10, b); } paint(); }, "ls-btn");
  ctx.panel.append(a, bb);
  let asked = false;
  function paint() {
    card.innerHTML = `<span>${s.bud >= 4 ? "✓" : "○"} ${L("Make the yeast reproduce", "Haz que la levadura se reproduzca")}</span><span>${s.spore ? "✓" : "○"} ${L("Make the mushroom reproduce", "Haz que la seta se reproduzca")}</span>`;
    if (s.bud >= 4 && s.spore && !asked) {
      asked = true;
      quizQueue(ctx, { key: "bq", steps: [
        { q: L("What do binary fission, budding and sporulation have in common?", "¿Qué tienen en común la fisión binaria, la gemación y la esporulación?"), options: [[L("Only one parent is needed", "Solo hace falta un progenitor"), true, L("They are all asexual reproduction.", "Todas son reproducción asexual.")], [L("They all need an egg and a sperm", "Todas necesitan óvulo y espermatozoide"), false, L("That is sexual reproduction.", "Eso es reproducción sexual.")], [L("They only happen in animals", "Solo ocurren en animales"), false, L("Think of yeast and bacteria.", "Piensa en levaduras y bacterias.")]] },
      ], onDone: () => ctx.done(L("Budding grows a new cell on the parent; spores travel far.", "La gemación crea una célula sobre la madre; las esporas viajan lejos.")) });
      if (s.bq >= 1) ctx.done(L("Budding grows a new cell on the parent; spores travel far.", "La gemación crea una célula sobre la madre; las esporas viajan lejos."));
    }
  }
  paint();
}

/* -------------------------------------------------------- 3. fertilisation */
function fertilise(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 8, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 13 } });
  const s = ctx.store; let egg, nucleus, zyg = 0; const sperm = [];
  if (st) {
    dark(st, 0x0d3a52);
    egg = new T.Group(); egg.add(ball(1.05, gel(0xffd9a0, .7))); nucleus = ball(.34, std(0xd9734e, .5)); egg.add(nucleus); st.scene.add(egg);
    for (let i = 0; i < 14; i++) { const g = new T.Group(); const head = ball(.13, std(0xdff3ff, .4)); head.scale.x = 1.5; g.add(head); const tl = tube([V(-.18, 0, 0), V(-.4, .08, 0), V(-.62, -.07, 0), V(-.85, .03, 0)], .022, std(0xdff3ff, .5)); g.add(tl); st.scene.add(g); g.userData = { home: V(-5 - (i % 4) * .4, (i % 7 - 3) * .55, (i % 3 - 1) * .5), go: false, tl }; g.position.copy(g.userData.home); sperm.push(g); }
    st.onFrame.push((dt, t) => {
      sperm.forEach((g, i) => { const u = g.userData; if (u.go) { const to = V(i === 0 ? -.3 : -1.35, i === 0 ? 0 : (i % 7 - 3) * .35, i === 0 ? .9 : 0); g.position.lerp(to, Math.min(1, dt * (1.6 - i * .07))); g.lookAt ? null : null; if (i === 0 && g.position.distanceTo(to) < .15 && !zyg) { zyg = 1; st.burst(V(-.3, 0, 1), 0xffd75e, 46); nucleus.material = std(0x8a63e6, .4); g.visible = false; } } if (!reduced()) u.tl.rotation.x = Math.sin(t * 14 + i) * .9; });
      if (!reduced()) egg.rotation.y += dt * .25; if (zyg) egg.scale.setScalar(1 + Math.sin(t * 3) * (reduced() ? 0 : .04));
    });
  }
  const b = btn(L("Release the sperm cells", "Liberar los espermatozoides"), x => {
    sperm.forEach(g => g.userData.go = true); sfx("pop"); x.disabled = true;
    ctx.later(reduced() || !st ? 200 : 2600, () => { s.zyg = 1; ctx.save(); ctx.good(L("One sperm joins the egg. The new single cell is called a zygote.", "Un espermatozoide se une al óvulo. La nueva célula única se llama cigoto."), 12, x); next(); });
  }, "ls-btn");
  ctx.panel.append(el("div", "ls-card", L("Sexual reproduction needs two sex cells: an egg and a sperm.", "La reproducción sexual necesita dos células: óvulo y espermatozoide.")), b);
  let shown = false, asked = false;
  function next() {
    if (shown) return; shown = true;
    const items = [["salmon", L("Salmon", "Salmón"), "ex", L("The female lays eggs in water and the male releases sperm over them: external.", "La hembra pone huevos en el agua y el macho suelta esperma encima: externa.")],
      ["frog", L("Frog", "Rana"), "ex", L("Frogs release eggs and sperm into water: external.", "Las ranas sueltan huevos y esperma en el agua: externa.")],
      ["hen", L("Chicken", "Gallina"), "in", L("The egg is fertilised inside the hen before the shell forms: internal.", "El huevo se fecunda dentro de la gallina antes de formarse la cáscara: interna.")],
      ["human", L("Human", "Ser humano"), "in", L("Fertilisation happens inside the body: internal.", "La fecundación ocurre dentro del cuerpo: interna.")]].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
    ctx.panel.append(el("p", "ls-note", L("Where does fertilisation happen in each of these?", "¿Dónde ocurre la fecundación en cada uno?")));
    sorter(ctx, { items, bins: [["ex", L("External (in water)", "Externa (en el agua)")], ["in", L("Internal (inside the body)", "Interna (dentro del cuerpo)")]], onDone: ask });
    loadCredits(ctx.panel, items.map(i => i.id));
  }
  function ask() {
    if (asked) return; asked = true;
    ctx.done(L("A zygote forms when egg and sperm join, inside the body or in water.", "El cigoto se forma al unirse óvulo y espermatozoide, dentro o en el agua."));
  }
  if (s.zyg) { b.disabled = true; zyg = 1; if (st) sperm.forEach(g => g.visible = false); next(); }
}

/* -------------------------------------------------------- 4. one or many */
function oneMany(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.3, dist: 9, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 14 } });
  let one, many;
  if (st) {
    dark(st);
    one = new T.Group(); one.position.x = -2.4; const am = new T.SphereGeometry(1.1, 40, 28); const base = am.attributes.position.array.slice(); const blob = mesh(am, gel(0x7fd6c2, .55), 0, 0, 0, false); one.add(blob, ball(.3, std(0x6a3fb0, .4), .2, .1, .2));
    many = new T.Group(); many.position.x = 2.4; const r = rng(8), cols = [0xf08a8a, 0xf2b36b, 0xef9ac6]; for (let i = 0; i < 60; i++) { const y = 1 - i / 59 * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996; const p = V(Math.cos(a) * rr, y, Math.sin(a) * rr).multiplyScalar(1.15); const c = ball(.33, gel(cols[i % 3], .92), p.x, p.y, p.z); c.add(ball(.09, std(0x6a3fb0, .4))); many.add(c); }
    st.scene.add(one, many); ctx.label(one, L("Amoeba: 1 cell", "Ameba: 1 célula"), 1.8); ctx.label(many, L("A tiny piece of you: many cells", "Un trocito de ti: muchas células"), 1.8);
    st.onFrame.push((dt, t) => { if (reduced()) return; const p = am.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], k = 1 + Math.sin(x * 3 + t * 2) * .09 + Math.cos(y * 4 - t * 1.6) * .08; p.setXYZ(i, x * k, y * k, z * k); } p.needsUpdate = true; many.rotation.y += dt * .3; });
  }
  const items = [["bacteria", L("Bacterium", "Bacteria"), "uni", L("A bacterium is one cell that does every job itself.", "Una bacteria es una célula que lo hace todo.")],
    ["amoeba", L("Amoeba", "Ameba"), "uni", L("An amoeba is a single cell that moves and feeds on its own.", "La ameba es una sola célula que se mueve y come sola.")],
    ["oak", L("Oak tree", "Roble"), "multi", L("A tree has many kinds of cells working together.", "Un árbol tiene muchos tipos de células cooperando.")],
    ["human", L("Human", "Ser humano"), "multi", L("Your body has trillions of specialised cells.", "Tu cuerpo tiene billones de células especializadas.")],
    ["paramecium", L("Paramecium", "Paramecio"), "uni", L("A paramecium is one cell that swims with tiny hairs.", "El paramecio es una célula que nada con pelillos.")],
    ["mushroom", L("Mushroom", "Seta"), "multi", L("A mushroom is built from many cells, unlike yeast.", "La seta está hecha de muchas células, al contrario que la levadura.")]].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins: [["uni", L("Unicellular", "Unicelular")], ["multi", L("Multicellular", "Pluricelular")]], onPlace: (it, k) => { const g = k === "uni" ? one : many; if (g && st) st.burst(V(g.position.x, 0, 1), 0x7dffb4, 22); },
    onDone: () => ctx.done(L("Unicellular: one cell does everything. Multicellular: many cells share the work.", "Unicelular: una célula lo hace todo. Pluricelular: muchas se reparten el trabajo.")) });
  loadCredits(ctx.panel, items.map(i => i.id));
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "fission", tab: ["One becomes two", "De uno, dos"], brief: ["Run binary fission step by step, then watch a colony grow.", "Realiza la fisión binaria paso a paso y mira crecer la colonia."], build: fission },
    { id: "budding", tab: ["Buds and spores", "Yemas y esporas"], brief: ["Two fungi, two ways to make new ones from a single parent.", "Dos hongos, dos formas de reproducirse con un solo progenitor."], build: budding },
    { id: "fertilise", tab: ["Two become one", "De dos, uno"], brief: ["Make a zygote, then find where fertilisation happens.", "Forma un cigoto y descubre dónde ocurre la fecundación."], build: fertilise },
    { id: "cells", tab: ["One or many", "Una o muchas"], brief: ["Sort real living things by how many cells they are made of.", "Clasifica seres vivos reales según sus células."], build: oneMany },
  ] });
}
