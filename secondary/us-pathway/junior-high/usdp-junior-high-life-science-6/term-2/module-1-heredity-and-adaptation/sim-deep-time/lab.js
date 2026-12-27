/* Deep Time - whale evolution, reading fossil layers, natural selection over generations, fast and slow change. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake, rng } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, slider, meter, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 28, 20), mat, x, y, z, false);
const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 10, false), mat);
const photo = (box, id, alt) => box.insertAdjacentHTML("beforeend", `<img src="photos/${id}.jpg" alt="${alt}">`);

function sky(st, col) { st.scene.background = new T.Color(C(col)); st.scene.fog = new T.Fog(C(col), 14, 34); }
function bubbles(st, n = 60) {
  const d = []; for (let i = 0; i < n; i++) { const s = glowSprite(0xcff3ff, .06 + Math.random() * .1); s.position.set((Math.random() - .5) * 16, Math.random() * 6 - 3, -1 - Math.random() * 5); st.scene.add(s); d.push(s); }
  st.onFrame.push(dt => { if (!reduced()) d.forEach((s, i) => { s.position.y += dt * (.2 + i % 3 * .12); if (s.position.y > 3.4) s.position.y = -3; }); });
}

/* ------------------------------------------------------- 1. land to sea */
function whale(ctx) {
  const st = ctx.stage3d({ cam: { theta: .15, phi: 1.45, dist: 10, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 16 } });
  const s = ctx.store; s.age = s.age === undefined ? 50 : s.age;
  let beast, body, head, legs = [], hind = [], fluke, hole, water, land;
  if (st) {
    sky(st, 0x8ecae6); bubbles(st, 40);
    const skin = std(0x8d7458, .55); beast = new T.Group(); st.scene.add(beast);
    body = ball(1.15, skin); body.scale.set(1.7, .8, .8); head = new T.Group(); head.position.set(2.1, .25, 0);
    head.add(ball(.62, skin)); const snout = ball(.4, skin, .6, -.12, 0); snout.scale.set(1.7, .65, .8); head.add(snout, ball(.08, std(0x111111, .2), .25, .18, .55), ball(.08, std(0x111111, .2), .25, .18, -.55));
    hole = ball(.11, std(0x222222, .4), 1.25, .1, 0); head.add(hole);
    const leg = (x, z) => { const g = new T.Group(); g.position.set(x, -.5, z); g.add(mesh(new T.CylinderGeometry(.2, .15, 1.2, 14), skin, 0, -.55, 0), ball(.2, skin, .12, -1.12, 0)); beast.add(g); return g; };
    legs = [leg(1.1, .55), leg(1.1, -.55)]; hind = [leg(-1.1, .55), leg(-1.1, -.55)];
    const tail = tube([V(-1.6, 0, 0), V(-2.3, 0, 0), V(-3, .05, 0)], .24, skin);
    fluke = new T.Group(); fluke.position.set(-3, .05, 0); [1, -1].forEach(z => { const f = ball(.55, skin, -.25, 0, z * .48); f.scale.set(.75, .14, 1); f.rotation.y = z * .55; fluke.add(f); });
    beast.add(body, head, tail, fluke); beast.userData.skin = skin;
    land = mesh(new T.CylinderGeometry(6, 6, .5, 48), std(0xc9a66b, .9), 0, -2.3, 0); st.scene.add(land);
    water = mesh(new T.BoxGeometry(16, 3.6, 6), new T.MeshPhysicalMaterial({ color: C(0x1b7fb0), transparent: true, opacity: .34, roughness: .1, depthWrite: false }), 0, -4.3, 0, false); st.scene.add(water);
    st.onFrame.push((dt, t) => { if (!reduced()) { const sea = 1 - s.age / 50; beast.position.y = Math.sin(t * 1.4) * .12 * sea; fluke.rotation.z = Math.sin(t * 3) * .28 * sea; legs.forEach((l, i) => l.rotation.z = Math.sin(t * 2.5 + i * 3) * .18); } });
  }
  const names = [[45, L("Small-hoofed land walker", "Caminante terrestre con pezuñas")], [30, L("Wader with strong legs", "Vadeador de patas fuertes")], [15, L("Swimmer with tiny back legs", "Nadador con patas traseras diminutas")], [-1, L("Modern whale shape", "Forma de ballena actual")]];
  const card = el("div", "ls-card"), after = el("div"), ph = el("div", "ls-photos"); ctx.panel.append(card);
  const pose = () => {
    const sea = 1 - s.age / 50;
    card.innerHTML = `<b>${names.find(n => s.age > n[0])[1]}</b><span>${s.age} ${L("million years ago", "millones de años atrás")}</span>`;
    if (!st) return;
    hind.forEach(h => h.scale.setScalar(Math.max(.04, 1 - sea * 1.15)));
    legs.forEach(l => { l.scale.set(1 + sea * .9, 1 - sea * .55, 1 - sea * .55); l.rotation.z = -sea * .9; });
    fluke.scale.setScalar(.1 + sea * .95);
    hole.position.set(1.25 - sea * 1.25, .1 + sea * .54, 0);
    beast.userData.skin.color.copy(C(0x8d7458)).lerp(C(0x3f5f7d), sea);
    land.position.y = -2.3 - sea * 2.6; water.position.y = -4.3 + sea * 3.7;
  };
  let asked = false;
  const ask = () => {
    if (asked) return; asked = true;
    photo(ph, "basilo", L("Fossil skeleton of an ancient whale", "Esqueleto fósil de una ballena antigua")); ctx.panel.append(ph, after); loadCredits(ph.parentNode, ["basilo"]);
    quizQueue({ ...ctx, panel: after, store: ctx.store }, { key: "wq", steps: [
      { q: L("Over millions of years, what happened to the back legs?", "Durante millones de años, ¿qué pasó con las patas traseras?"), options: [[L("They became very small across many generations", "Se hicieron diminutas a lo largo de muchas generaciones"), true, L("Animals with smaller back legs swam better, survived and had young.", "Los de patas más pequeñas nadaban mejor, sobrevivían y tenían crías.")], [L("One animal wished them away during its life", "Un animal las hizo desaparecer en vida"), false, L("Living things cannot change by wishing or trying.", "Los seres vivos no cambian por desearlo.")], [L("They grew longer to paddle faster", "Crecieron para remar más rápido"), false, L("Slide back and watch them again.", "Desliza otra vez y obsérvalas.")]] },
      { q: L("What is the best evidence that this change happened?", "¿Cuál es la mejor prueba de este cambio?"), options: [[L("Fossils of in-between forms in rocks of different ages", "Fósiles de formas intermedias en rocas de distintas edades"), true, L("Like the ancient whale skeleton in the photo.", "Como el esqueleto de la foto.")], [L("Whales and fish both live in the sea", "Las ballenas y los peces viven en el mar"), false, L("Living in the same place does not show ancestry.", "Vivir en el mismo sitio no demuestra parentesco.")], [L("Some people think it sounds likely", "A algunas personas les parece probable"), false, L("Science needs observable evidence.", "La ciencia necesita pruebas observables.")]] }
    ], onDone: finish });
    if (ctx.store.wq >= 2) finish();
  };
  const finish = () => ctx.done(L("Slow evolution: small inherited changes add up over millions of years.", "Evolución lenta: pequeños cambios heredados se acumulan durante millones de años."));
  slider(ctx.panel, L("Travel towards today", "Viaja hacia hoy"), 0, 50, 50 - s.age, v => { s.age = 50 - v; ctx.save(); pose(); if (s.age <= 3) ask(); }, v => (50 - v) + " Ma");
  pose(); if (s.age <= 3 || s.wq) ask();
}

/* ----------------------------------------------------- 2. fossil layers */
function rocks(ctx) {
  const st = ctx.stage3d({ cam: { theta: .35, phi: 1.3, dist: 10.5, target: [0, -.2, 0] }, limits: { minDist: 7, maxDist: 16 } });
  const s = ctx.store; s.dug = s.dug || [];
  /* from the top layer down */
  const layers = [
    { id: "mammoth", col: 0xc9a66b, name: L("Mammoth tooth", "Muela de mamut"), why: L("Top layer: the youngest of these finds.", "Capa superior: el hallazgo más reciente.") },
    { id: "ammonite", col: 0x9a8c7a, name: L("Ammonite shell", "Concha de ammonites"), why: L("A sea animal: this place was once under the sea.", "Un animal marino: aquí hubo mar.") },
    { id: "trilobite", col: 0x6d6255, name: L("Trilobite", "Trilobites"), why: L("Deepest layer: the oldest. Trilobites are extinct.", "Capa más profunda: la más antigua. Los trilobites se extinguieron.") }
  ];
  const slabs = [];
  if (st) {
    sky(st, 0xbfe3f5);
    layers.forEach((l, i) => {
      const g = new T.Group(); g.position.y = 1.4 - i * 1.5;
      g.add(mesh(new T.BoxGeometry(5.6, 1.4, 2.6), std(l.col, .95), 0, 0, 0));
      const r = rng(i + 3); for (let k = 0; k < 45; k++) g.add(ball(.05 + r() * .06, std(0x4b4238, .9), (r() - .5) * 5.4, (r() - .5) * 1.25, 1.31));
      const find = new T.Group(); find.position.set(-1 + i, 0, 1.38); const bone = std(0xf4ead2, .5);
      if (i === 0) for (let k = 0; k < 4; k++) find.add(ball(.2, bone, -.45 + k * .3, Math.sin(k) * .08, 0));
      else if (i === 1) find.add(tube(Array.from({ length: 30 }, (_, k) => { const a = k * .42, rr = .08 + k * .017; return V(Math.cos(a) * rr, Math.sin(a) * rr, 0); }), .085, bone));
      else { const b = ball(.34, bone); b.scale.set(.75, 1.15, .3); find.add(b); for (let k = -2; k <= 2; k++) find.add(mesh(new T.BoxGeometry(.62, .05, .14), std(0x8a7a5c, .6), 0, k * .13, .08)); }
      find.scale.setScalar(s.dug.includes(l.id) ? 1 : .001); g.add(find); g.userData.find = find; st.scene.add(g); slabs.push(g); ctx.label(g, L("Layer ", "Capa ") + (i + 1), .75);
      st.pickable(g, () => dig(i));
    });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ph = el("div", "ls-photos"), after = el("div"); ctx.panel.append(card, row, ph, after);
  const paint = () => { card.innerHTML = `<b>${L("Dig the cliff", "Excava el acantilado")}</b><small>${s.dug.length} / 3</small><span>${L("Tap a layer, or use the buttons.", "Toca una capa o usa los botones.")}</span>`; };
  function dig(i) {
    const l = layers[i]; if (s.dug.includes(l.id)) return;
    s.dug.push(l.id); ctx.save(); row.children[i].disabled = true;
    if (st) { st.tween(slabs[i].userData.find.scale, { x: 1, y: 1, z: 1 }, .7); st.burst(V(-1 + i, 1.4 - i * 1.5, 1.6), 0xd9b77a, 34); }
    sfx("pop"); ctx.good(`<b>${l.name}.</b> ${l.why}`, 8, row.children[i]); photo(ph, l.id, l.name); paint(); if (s.dug.length === 3) ask();
  }
  layers.forEach((l, i) => { const b = btn(L("Dig layer ", "Excavar capa ") + (i + 1), () => dig(i), "ls-opt"); b.disabled = s.dug.includes(l.id); row.append(b); });
  s.dug.forEach(id => photo(ph, id, layers.find(l => l.id === id).name));
  const finish = () => ctx.done(L("Deeper layers are usually older, and fossils show what lived then.", "Las capas profundas suelen ser más antiguas, y los fósiles muestran lo que vivía entonces."));
  let asked = false;
  function ask() {
    if (asked) return; asked = true; loadCredits(ph.parentNode, ["mammoth", "ammonite", "trilobite"]);
    quizQueue({ ...ctx, panel: after, store: ctx.store }, { key: "rq", steps: [
      { q: L("Which of your fossils is probably the oldest?", "¿Cuál de tus fósiles es probablemente el más antiguo?"), options: [[L("The trilobite, in the deepest layer", "El trilobites, en la capa más profunda"), true, L("Lower layers were laid down first.", "Las capas de abajo se depositaron antes.")], [L("The mammoth tooth, at the top", "La muela de mamut, arriba"), false, L("Which layer formed first?", "¿Qué capa se formó primero?")], [L("The biggest one, whatever its layer", "El más grande, esté donde esté"), false, L("Size does not tell age.", "El tamaño no indica la edad.")]] },
      { q: L("No living trilobites have been found. What does this suggest?", "No se han hallado trilobites vivos. ¿Qué indica?"), options: [[L("Trilobites are extinct", "Los trilobites están extintos"), true, L("Over 99% of species that ever lived are extinct.", "Más del 99 % de las especies que han existido están extintas.")], [L("Trilobites turned into mammoths", "Se convirtieron en mamuts"), false, L("A different layer does not mean one turned into the other.", "Estar en otra capa no significa que uno se volviera el otro.")], [L("Rocks cannot keep real animals", "Las rocas no guardan animales reales"), false, L("Fossils are remains or traces of real living things.", "Los fósiles son restos de seres reales.")]] }
    ], onDone: finish });
    if (ctx.store.rq >= 2) finish();
  }
  paint(); if (s.dug.length === 3) ask();
}

/* -------------------------------------------- 3. survive the cooling world */
function climate(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.1, dist: 11, target: [0, 0, 0] }, limits: { minDist: 7, maxDist: 17 } });
  const s = ctx.store; s.slow = s.slow || false; s.fast = s.fast || false;
  let pop = [], cold = 0, gen = 0, speed = "slow", running = false, ground, crit = [];
  const r = rng(42);
  const reset = () => { pop = Array.from({ length: 24 }, () => .1 + r() * .4); cold = 0; gen = 0; };
  if (st) {
    sky(st, 0xbfe0f2);
    ground = mesh(new T.CylinderGeometry(5.6, 5.8, .5, 56), std(0x6f9e4c, .9), 0, -.8, 0); st.scene.add(ground);
    for (let i = 0; i < 24; i++) {
      const g = new T.Group(), a = i * 2.4, rr = .7 + Math.sqrt(i / 24) * 4; g.position.set(Math.cos(a) * rr, -.3, Math.sin(a) * rr);
      const m = std(0xb5814f, .9), b = ball(.34, m); b.scale.set(1.15, .95, 1); g.add(b, ball(.2, m, .34, .2, 0), ball(.045, std(0x111111, .3), .5, .26, .1), ball(.06, m, .34, .42, .1), ball(.06, m, .34, .42, -.1));
      g.rotation.y = a; g.userData = { body: b, mat: m }; st.scene.add(g); crit.push(g);
    }
    st.onFrame.push((dt, t) => { if (!reduced()) crit.forEach((c, i) => c.position.y = -.3 + Math.abs(Math.sin(t * 2.4 + i)) * .1); });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-row"), goals = el("div", "ls-card"); ctx.panel.append(card, row);
  const fur = meter(ctx.panel, L("Average fur thickness", "Grosor medio del pelaje")), chill = meter(ctx.panel, L("How cold it is", "Cuánto frío hace"));
  const paint = () => {
    const avg = pop.length ? pop.reduce((a, b) => a + b, 0) / pop.length : 0;
    fur.set(avg * 100); chill.set(cold * 100);
    card.innerHTML = `<b>${pop.length} ${L("animals alive", "animales vivos")}</b><small>${L("Generation", "Generación")} ${gen}</small><span>${pop.length ? L("Choose how fast the world cools.", "Elige la rapidez del enfriamiento.") : L("The population is extinct.", "La población se ha extinguido.")}</span>`;
    goals.innerHTML = `<span>${s.slow ? "●" : "○"} ${L("cool slowly and survive", "enfría despacio y sobrevive")} &nbsp; ${s.fast ? "●" : "○"} ${L("cool suddenly and see", "enfría de golpe y observa")}</span>`;
    crit.forEach((c, i) => { const f = pop[i]; c.visible = f !== undefined; if (f === undefined) return; c.userData.body.scale.set(1.0 + f * .55, .85 + f * .5, .9 + f * .55); c.userData.mat.color.copy(C(0xb5814f)).lerp(C(0xf4efe6), f); });
    if (ground) ground.material.color.copy(C(0x6f9e4c)).lerp(C(0xeaf4ff), cold);
  };
  const finish = () => ctx.done(L("Variation lets some survive slow change. Change that is too fast can cause extinction.", "La variación permite sobrevivir a los cambios lentos. Un cambio demasiado rápido puede causar extinción."));
  const step = () => {
    gen++; cold = Math.min(1, cold + (speed === "slow" ? .08 : .95));
    const kept = pop.filter(f => f >= cold - .34);
    const next = kept.slice();
    while (kept.length && next.length < 24 && next.length < kept.length * 2) { const parent = kept[Math.floor(r() * kept.length)]; next.push(Math.max(0, Math.min(1, parent + (r() - .46) * .16))); }
    pop = next; if (st) st.burst(V(0, .6, 0), cold > .5 ? 0xffffff : 0xfff1c2, 30);
    paint();
    if (!pop.length || cold >= .8) {
      running = false;
      if (speed === "slow" && pop.length && !s.slow) { s.slow = true; ctx.save(); ctx.good(L("Thick-furred animals survived and passed the trait on: natural selection.", "Los de pelaje grueso sobrevivieron y lo transmitieron: selección natural."), 12, goals); }
      else if (speed === "fast" && !pop.length && !s.fast) { s.fast = true; ctx.save(); ctx.good(L("The change was too fast for any to have suitable fur: extinction.", "El cambio fue demasiado rápido y ninguno tenía un pelaje adecuado: extinción."), 12, goals); }
      else ctx.say(L("Run it again with the other speed.", "Repítelo con la otra velocidad."));
      paint(); if (s.slow && s.fast) finish();
    }
  };
  const start = (kind, b) => { if (running) return; speed = kind; reset(); paint(); running = true; sfx("pop"); };
  row.append(btn(L("Cool slowly", "Enfriar despacio"), b => start("slow", b), "ls-btn"), btn(L("Sudden freeze", "Helada repentina"), b => start("fast", b), "ls-btn"));
  ctx.panel.append(goals);
  ctx.every(650, () => { if (running) step(); });
  reset(); paint(); if (s.slow && s.fast) finish();
}

/* ------------------------------------------------------- 4. fast or slow */
function speedSort(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.25, dist: 9, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const posts = {};
  if (st) {
    sky(st, 0x14213d);
    [["fast", L("Fast change", "Cambio rápido"), 0xffd23f], ["slow", L("Slow change", "Cambio lento"), 0x58b4ff], ["gone", L("Extinct", "Extinto"), 0xc79bff]].forEach(([k, name, c], i) => {
      const g = new T.Group(); g.position.set((i - 1) * 2.4, -.8, 0); g.add(mesh(new T.CylinderGeometry(.9, 1, .4, 36), std(c, .5), 0, 0, 0)); g.userData.n = 0; st.scene.add(g); posts[k] = g; ctx.label(g, name, -.7 - (i % 2) * 1.1);
    });
    bubbles(st, 30);
  }
  const items = [["bacteria", "fast", L("Bacteria becoming resistant to an antibiotic", "Bacterias resistentes a un antibiótico"), L("Bacteria reproduce in minutes, so change can show quickly.", "Se reproducen en minutos: el cambio se ve pronto.")],
    ["whale", "slow", L("Whales evolving from land mammals", "Ballenas surgidas de mamíferos terrestres"), L("It took millions of years.", "Tardó millones de años.")],
    ["dodo", "gone", L("The dodo of Mauritius", "El dodo de Mauricio"), L("Hunting and new animals wiped it out within about a century.", "La caza y animales introducidos lo eliminaron en un siglo aproximado.")],
    ["mammoth", "gone", L("Woolly mammoths", "Mamuts lanudos"), L("A warming climate and hunting: no mammoths remain.", "El calentamiento y la caza: no queda ninguno.")],
    ["trilobite", "gone", L("Trilobites", "Trilobites"), L("Known only from fossils.", "Solo se conocen por fósiles.")]].map(([id, bin, name, why]) => ({ id, bin, name, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins: [["fast", L("Fast change", "Cambio rápido")], ["slow", L("Slow change", "Cambio lento")], ["gone", L("Extinct", "Extinto")]], key: "got",
    onPlace: (it, k) => { if (!st) return; const g = posts[k], b = ball(.28, std(0xffffff, .3, 0, { emissive: C(0x335577) }), 0, 3, 0); g.add(b); st.tween(b.position, { x: (g.userData.n % 2 - .5) * .5, y: .48 + Math.floor(g.userData.n / 2) * .52 }, .8); g.userData.n++; },
    onDone: () => ctx.done(L("Evolution can be quick or very slow, and some species do not adapt in time.", "La evolución puede ser rápida o muy lenta, y algunas especies no se adaptan a tiempo.")) });
  loadCredits(ctx.panel, ["bacteria", "whale", "dodo", "mammoth", "trilobite"]);
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "whale", tab: ["Land to sea", "De la tierra al mar"], brief: ["Travel 50 million years and watch a land mammal's descendants.", "Viaja 50 millones de años y observa a los descendientes de un mamífero terrestre."], build: whale },
    { id: "rocks", tab: ["Read the rocks", "Lee las rocas"], brief: ["Dig three rock layers and work out their order.", "Excava tres capas de roca y averigua su orden."], build: rocks },
    { id: "climate", tab: ["A colder world", "Un mundo más frío"], brief: ["Cool the world slowly, then suddenly, and compare.", "Enfría el mundo despacio, luego de golpe, y compara."], build: climate },
    { id: "speed", tab: ["Fast or slow", "Rápido o lento"], brief: ["Sort real examples of change and loss.", "Clasifica ejemplos reales de cambio y pérdida."], build: speedSort }
  ] });
}
