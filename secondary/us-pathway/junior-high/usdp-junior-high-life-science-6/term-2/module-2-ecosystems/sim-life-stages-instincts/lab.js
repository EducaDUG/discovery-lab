/* Life Stages and Instincts - human life stages, instinct against learning, organism to ecosystem. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, slider, meter, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 26, 18), mat, x, y, z);
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0) => mesh(new T.CylinderGeometry(a, b, h, 16), mat, x, y, z);
const sky = (st, col) => { st.scene.background = new T.Color(C(col)); st.scene.fog = new T.Fog(C(col), 14, 34); };
const ground = (st, col, r = 5.5, y = -1.6) => { const g = cyl(r, r + .2, .4, std(col, .95), 0, y, 0); st.scene.add(g); return g; };

/* ------------------------------------------------------- 1. life journey */
const STAGES = [
  ["inf", 0, ["Infancy", "Lactancia"]], ["chi", 3, ["Childhood", "Infancia"]], ["ado", 12, ["Adolescence", "Adolescencia"]],
  ["adu", 20, ["Adulthood", "Edad adulta"]], ["old", 65, ["Old age", "Vejez"]]
];
const stageAt = a => [...STAGES].reverse().find(s => a >= s[1]);

function journey(ctx) {
  const st = ctx.stage3d({ cam: { theta: .25, phi: 1.35, dist: 6.2, target: [0, -.1, 0] }, limits: { minDist: 4.5, maxDist: 14 } });
  const s = ctx.store; s.age = s.age || 1; s.seen = s.seen || [];
  let person, parts = {};
  if (st) {
    sky(st, 0xbfe0f2); ground(st, 0x7fae5a);
    const skin = std(0xd9a47c, .7), shirt = std(0x2f80c4, .7), trousers = std(0x34495e, .8), hair = std(0x4a2f1d, .9);
    person = new T.Group(); person.position.y = -1.4; st.scene.add(person);
    const body = new T.Group(); person.add(body);
    const leg = x => { const g = new T.Group(); g.position.set(x, 1.05, 0); g.add(cyl(.16, .13, 1.05, trousers, 0, -.52, 0)); const f = ball(.15, std(0x222222, .6), 0, -1.02, .08); f.scale.set(1, .6, 1.5); g.add(f); body.add(g); return g; };
    const legs = [leg(-.2), leg(.2)];
    const torso = cyl(.34, .3, 1, shirt, 0, 1.55, 0); body.add(torso);
    const arm = x => { const g = new T.Group(); g.position.set(x, 1.95, 0); g.add(cyl(.1, .09, .85, shirt, 0, -.4, 0), ball(.1, skin, 0, -.88, 0)); g.rotation.z = x > 0 ? .18 : -.18; body.add(g); return g; };
    const arms = [arm(-.42), arm(.42)];
    const head = new T.Group(); head.position.y = 2.42; body.add(head);
    head.add(ball(.36, skin), ball(.045, std(0x111111, .3), -.12, .03, .33), ball(.045, std(0x111111, .3), .12, .03, .33));
    const cap = mesh(new T.SphereGeometry(.385, 26, 14, 0, 6.283, 0, 1.25), hair); cap.rotation.x = -.35; head.add(cap);
    const stick = cyl(.035, .035, 1.4, std(0x7a5230, .8), .72, .65, .35); stick.rotation.z = -.12; body.add(stick);
    parts = { body, head, torso, legs, arms, hair, stick };
    st.onFrame.push((dt, t) => { if (!reduced()) { const k = s.age < 65 ? 1 : .35; arms.forEach((a, i) => a.rotation.x = Math.sin(t * 2.2 + i * 3.14) * .25 * k); legs.forEach((l, i) => l.rotation.x = Math.sin(t * 2.2 + i * 3.14 + 3.14) * .18 * k); person.rotation.y = Math.sin(t * .5) * .35; } });
  }
  const size = a => a < 3 ? .34 + a * .05 : a < 12 ? .49 + (a - 3) * .027 : a < 20 ? .732 + (a - 12) * .0335 : a < 65 ? 1 : 1 - (a - 65) * .003;
  const card = el("div", "ls-card"), task = el("div", "ls-card"), after = el("div"); ctx.panel.append(card);
  const facts = {
    inf: L("Very fast growth; learning to hold, crawl and babble.", "Crece muy deprisa; aprende a agarrar, gatear y balbucear."),
    chi: L("Movements get more precise; learning through play with others.", "Mejora la precisión; aprende jugando con otros."),
    ado: L("Puberty: the body changes towards maturity, with a growth spurt.", "Pubertad: el cuerpo cambia hacia la madurez, con un estirón."),
    adu: L("Fully grown, physically at its peak and fairly stable.", "Cuerpo desarrollado, en su plenitud y bastante estable."),
    old: L("Body systems slowly decline; experience is plentiful.", "Los sistemas del cuerpo decaen poco a poco; hay mucha experiencia.")
  };
  const pose = () => {
    const [id, , name] = stageAt(s.age), k = size(s.age);
    card.innerHTML = `<b>${L(...name)}</b><small>${L("Age", "Edad")} ${s.age}</small><span>${facts[id]}</span>`;
    if (!s.seen.includes(id)) { s.seen.push(id); sfx("pop"); if (st) st.burst(V(0, .6, .6), 0xffe08a, 24); }
    if (st) {
      const { body, head, hair, stick } = parts;
      body.scale.setScalar(k); head.scale.setScalar(s.age < 3 ? 1.55 : s.age < 12 ? 1.25 : 1);
      body.rotation.x = id === "old" ? .14 : 0; stick.visible = id === "old";
      hair.color.copy(C(id === "old" ? 0xe4e4e4 : 0x4a2f1d));
    }
    if (s.seen.length === 5) ask();
  };
  let asked = false;
  const finish = () => ctx.done(L("Life has stages, and each one builds on the last.", "La vida tiene etapas y cada una se apoya en la anterior."));
  const ask = () => {
    if (asked) return; asked = true; ctx.panel.append(task, after);
    task.innerHTML = `<b>${L("Match each clue to a stage", "Une cada pista con su etapa")}</b>`;
    sorter({ ...ctx, panel: after }, { key: "clues", bins: STAGES.map(x => [x[0], L(...x[2])]), items: [
      { id: "a", bin: "ado", name: L("A growth spurt and puberty begin", "Empiezan el estirón y la pubertad"), why: L("That is adolescence.", "Es la adolescencia.") },
      { id: "i", bin: "inf", name: L("Learning to hold up the head and crawl", "Aprende a sostener la cabeza y gatear"), why: L("That is infancy.", "Es la lactancia.") },
      { id: "o", bin: "old", name: L("Bones and muscles gradually weaken", "Huesos y músculos se debilitan poco a poco"), why: L("That is old age.", "Es la vejez.") },
      { id: "c", bin: "chi", name: L("Practising skipping and playing team games", "Practica saltar a la comba y juega en equipo"), why: L("That is childhood.", "Es la infancia.") },
      { id: "d", bin: "adu", name: L("Fully grown, strength fairly stable for years", "Crecimiento completo y fuerza estable durante años"), why: L("That is adulthood.", "Es la edad adulta.") }
    ], onDone: finish });
  };
  slider(ctx.panel, L("Move through a lifetime", "Recorre una vida"), 0, 85, s.age, v => { s.age = v; ctx.save(); pose(); }, v => v + " " + (v === 1 ? L("year", "año") : L("years", "años")));
  pose();
}

/* ---------------------------------------------- 2. born knowing or learned */
function born(ctx) {
  const st = ctx.stage3d({ cam: { theta: .1, phi: 1.0, dist: 7.6, target: [0, -.7, .4] }, limits: { minDist: 5.5, maxDist: 15 } });
  const s = ctx.store; s.hatch = s.hatch || false; s.tries = s.tries || 0;
  const turtles = [], dogBits = {};
  const shore = () => {
    sky(st, 0x14213d); ground(st, 0xd9c38f, 5.5, -1.5);
    st.scene.add(mesh(new T.BoxGeometry(9, .1, 2.6), std(0x1f7fb3, .25), 0, -1.26, -3.2, false));
    const moon = glowSprite(0xfff4c8, 2.2); moon.position.set(0, 1.6, -5); st.scene.add(moon);
    for (let i = 0; i < 9; i++) {
      const g = new T.Group(), shell = ball(.24, std(0x3f6b45, .7)); shell.scale.set(1, .55, 1.25); g.add(shell, ball(.1, std(0x6d8f57, .7), 0, 0, -.33));
      const flippers = [-1, 1].map(x => { const f = ball(.11, std(0x6d8f57, .7), x * .27, -.05, -.1); f.scale.set(1.4, .3, .7); g.add(f); return f; });
      g.position.set((i % 3 - 1) * .6, -1.18, 1.6 + Math.floor(i / 3) * .55); g.visible = s.hatch; if (s.hatch) g.position.z = -2.1 - (i % 3) * .4;
      st.scene.add(g); turtles.push({ g, flippers, z: -2.1 - (i % 3) * .4 - Math.floor(i / 3) * .3, delay: i * .18, go: false });
    }
    st.onFrame.push((dt, t) => turtles.forEach((u, i) => { if (!u.go) return; u.delay -= dt; if (u.delay > 0) return; if (u.g.position.z > u.z) { u.g.position.z -= dt * .9; u.flippers.forEach((f, k) => f.rotation.y = Math.sin(t * 14 + i + k * 3) * .6); } }));
  };
  if (st) shore();
  const card = el("div", "ls-card"), row = el("div", "ls-col"), after = el("div"); ctx.panel.append(card, row);
  card.innerHTML = `<b>${L("Test 1: nobody to copy", "Prueba 1: nadie a quien imitar")}</b><span>${L("Turtle eggs hatch at night with no parents there. What will the babies do?", "Las tortugas nacen de noche sin sus padres. ¿Qué harán las crías?")}</span>`;
  let meterBox;
  const trials = () => {
    card.innerHTML = `<b>${L("Test 2: teach a dog to sit", "Prueba 2: enseña a un perro a sentarse")}</b><span>${L("Train the dog five times and watch how often it gets it right.", "Entrénalo cinco veces y mira cuántas acierta.")}</span>`;
    row.innerHTML = ""; meterBox = meter(row, L("Sits when asked", "Se sienta al pedirlo"));
    const paint = () => meterBox.set([5, 20, 40, 65, 80, 95][Math.min(5, s.tries)]);
    const b = btn(L("Say “sit” and reward", "Di «siéntate» y premia"), () => {
      if (s.tries >= 5) return; s.tries++; ctx.save(); paint(); sfx("pop"); if (st && dogBits.dog) { st.tween(dogBits.dog.rotation, { x: s.tries > 2 ? -.45 : -.45 * s.tries / 3 }, .35, { done: () => st.tween(dogBits.dog.rotation, { x: 0 }, .4, { delay: .5 }) }); st.burst(V(0, .3, 1), 0xffd23f, 8 + s.tries * 5); }
      ctx.say(s.tries < 5 ? L("Better with practice.", "Mejora con la práctica.") : L("Practice and reward changed what it does: learned behaviour.", "La práctica y el premio cambiaron lo que hace: conducta aprendida."), true);
      if (s.tries === 5) { b.disabled = true; ctx.xp(12, b); sortIt(); }
    }, "ls-btn"); row.append(b); b.disabled = s.tries >= 5; paint();
    if (st && !dogBits.dog) {
      turtles.forEach(u => u.g.visible = false);
      const fur = std(0xb5772f, .9), dog = new T.Group(); dog.position.set(0, -.7, 1.2); dog.rotation.y = 0;
      const bodyD = ball(.5, fur); bodyD.scale.set(.9, .85, 1.45); const head = ball(.34, fur, 0, .5, .72), muzzle = ball(.18, fur, 0, .4, 1.02);
      dog.add(bodyD, head, muzzle, ball(.07, std(0x111111, .3), 0, .44, 1.19), ball(.05, std(0x111111, .3), -.13, .6, 1.02), ball(.05, std(0x111111, .3), .13, .6, 1.02));
      [-1, 1].forEach(x => { const ear = ball(.14, std(0x7a4a1c, .9), x * .3, .68, .65); ear.scale.set(.6, 1.5, .8); dog.add(ear); [-.45, .45].forEach(z => dog.add(cyl(.11, .1, .65, fur, x * .28, -.5, z))); });
      const tail = cyl(.07, .04, .6, fur, 0, .35, -.8); tail.rotation.x = -.9; dog.add(tail);
      st.scene.add(dog); dogBits.dog = dog; st.onFrame.push((dt, t) => { if (!reduced()) tail.rotation.z = Math.sin(t * 9) * .5 * (s.tries / 5); });
    }
    if (s.tries >= 5) sortIt();
  };
  let sorting = false;
  const sortIt = () => {
    if (sorting) return; sorting = true; ctx.panel.append(after);
    sorter({ ...ctx, panel: after }, { key: "beh", bins: [["inst", L("Instinct", "Instinto")], ["learn", L("Learned", "Aprendida")]], items: [
      { id: "web", bin: "inst", name: L("A spider building its web pattern", "Una araña tejiendo su tela"), why: L("A spider raised alone still builds it.", "Una araña criada sola también la teje.") },
      { id: "dog", bin: "learn", name: L("A guide dog stopping at a kerb", "Un perro guía que se para en el bordillo"), why: L("It takes long training.", "Requiere un largo entrenamiento.") },
      { id: "nest", bin: "inst", name: L("A weaver bird starting to build a nest", "Un pájaro tejedor que empieza su nido"), why: L("The urge is inborn; practice makes nests neater.", "El impulso es innato; la práctica lo mejora.") },
      { id: "chimp", bin: "learn", name: L("A young chimpanzee learning to use tools", "Un chimpancé joven aprendiendo a usar herramientas"), why: L("Young chimpanzees watch adults and practise.", "Las crías observan a los adultos y practican.") },
      { id: "turtle", bin: "inst", name: L("Hatchling turtles heading for the sea", "Tortugas recién nacidas yendo al mar"), why: L("No one shows them the way.", "Nadie les enseña el camino.") }
    ].map(i => ({ ...i, img: `photos/${i.id}.jpg` })), onDone: () => ctx.done(L("Instincts are inborn. Learned behaviour comes from experience.", "Los instintos son innatos. La conducta aprendida nace de la experiencia.")) });
    loadCredits(ctx.panel, ["web", "dog", "nest", "chimp", "turtle"]);
  };
  if (s.hatch) return trials();
  shuffle([[L("Head for the bright horizon over the sea", "Ir hacia el horizonte brillante del mar"), true], [L("Wait on the sand for a parent to teach them", "Esperar en la arena a que les enseñen"), false], [L("Practise walking inland for a few weeks", "Practicar semanas caminando tierra adentro"), false]]).forEach(([label, ok]) => {
    const b = btn(label, () => {
      if (!ok) { shake(b); b.disabled = true; ctx.say(L("Sea turtle parents do not stay to teach. Try again.", "Las tortugas no se quedan a enseñarles. Prueba otra vez."), false); return; }
      s.hatch = true; ctx.save(); turtles.forEach(u => { u.g.visible = true; u.go = true; if (reduced()) u.g.position.z = u.z; }); ctx.good(L("Off they go, with no lesson at all: instinct.", "Allá van, sin ninguna lección: instinto."), 12, b);
      row.innerHTML = ""; row.append(btn(L("Next test →", "Siguiente prueba →"), trials, "ls-go"));
    }, "ls-opt"); row.append(b);
  });
}

/* ------------------------------------------- 3. organism to ecosystem */
function build(ctx) {
  const st = ctx.stage3d({ cam: { theta: .3, phi: .95, dist: 9, target: [0, -.7, 0] }, limits: { minDist: 6, maxDist: 17 } });
  const s = ctx.store; s.added = s.added || []; s.level = s.level || 0;
  const things = new T.Group(), bob = [];
  const frog = () => { const g = new T.Group(), m = std(0x4caf50, .5), b = ball(.3, m); b.scale.set(1, .75, 1.15); g.add(b); [-1, 1].forEach(x => { g.add(ball(.1, m, x * .15, .24, .2), ball(.045, std(0x111111, .2), x * .15, .27, .29), ball(.14, m, x * .3, -.1, -.1)); }); return g; };
  const fish = () => { const g = new T.Group(), m = std(0xff8f3f, .4), b = ball(.26, m); b.scale.set(1.5, .8, .55); const t = mesh(new T.ConeGeometry(.2, .3, 4), m, -.48, 0, 0); t.rotation.z = -1.57; g.add(b, t, ball(.04, std(0x111111, .2), .26, .05, .12)); return g; };
  const reed = () => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const h = .8 + i % 3 * .3; g.add(cyl(.025, .035, h, std(0x5d8a35, .8), (i - 2) * .12, h / 2 - .2, (i % 2) * .1), cyl(.07, .07, .22, std(0x6b3f1f, .9), (i - 2) * .12, h - .15, (i % 2) * .1)); } return g; };
  const dragonfly = () => { const g = new T.Group(), b = cyl(.05, .03, .6, std(0x2aa6d9, .3)); b.rotation.x = 1.57; g.add(b); [-1, 1].forEach(x => { const w = ball(.22, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55 }), x * .26, .02, .08); w.scale.set(1.3, .05, .4); g.add(w); }); return g; };
  const sun = () => { const g = new T.Group(); g.add(ball(.45, std(0xffd23f, .4, 0, { emissive: C(0x996600) })), glowSprite(0xffd23f, 2)); return g; };
  const rocks = () => { const g = new T.Group(); [[0, .3], [.4, .2], [-.35, .22]].forEach(([x, r]) => g.add(ball(r, std(0x8d8d8d, 1), x, 0, 0))); return g; };
  const KINDS = { frog: [["Frog", "Rana"], frog, [-.6, -1.05, .9]], fish: [["Fish", "Pez"], fish, [.6, -1.1, -.3]], reed: [["Reeds", "Juncos"], reed, [-2.4, -1.1, -.8]], fly: [["Dragonfly", "Libélula"], dragonfly, [1.6, .2, .6]], sun: [["Sunlight", "Luz solar"], sun, [2.6, 1.8, -2]], rock: [["Rocks", "Rocas"], rocks, [2.6, -1.1, 1]] };
  const living = ["frog", "fish", "reed", "fly"];
  if (st) {
    sky(st, 0x9fd3ee); ground(st, 0x6f9e4c);
    st.scene.add(cyl(2.8, 2.8, .1, new T.MeshPhysicalMaterial({ color: C(0x2b86b5), roughness: .08, clearcoat: 1 }), 0, -1.36, .1), things);
    st.onFrame.push((dt, t) => { if (!reduced()) bob.forEach((o, i) => o.position.y = o.userData.y + Math.sin(t * 2 + i) * (o.userData.k === "rock" ? 0 : .06)); });
  }
  const spawn = (k, n, quiet) => {
    if (!st) return;
    const [, make, [x, y, z]] = KINDS[k], o = make(), dx = k === "sun" || k === "rock" ? 0 : ((n % 3) - 1) * .75, dz = k === "sun" || k === "rock" ? 0 : (n % 2) * .7 - Math.floor(n / 3) * .6;
    o.position.set(x + dx, y, z + dz); o.userData = { y, k }; things.add(o); bob.push(o);
    if (!quiet) { o.scale.setScalar(.01); st.tween(o.scale, { x: 1, y: 1, z: 1 }, .5); st.burst(o.position, 0xbff0ff, 14); }
  };
  s.added.forEach((k, i) => spawn(k, s.added.slice(0, i).filter(x => x === k).length, true));
  const goals = [
    { name: ["Organism", "Organismo"], ask: ["Put ONE organism in the pond.", "Pon UN organismo en la charca."], ok: a => a.length === 1 && living.includes(a[0]) },
    { name: ["Population", "Población"], ask: ["Now make a population.", "Ahora forma una población."], ok: a => living.some(k => a.filter(x => x === k).length >= 3) },
    { name: ["Community", "Comunidad"], ask: ["Now turn it into a community.", "Ahora conviértela en una comunidad."], ok: a => new Set(a.filter(k => living.includes(k))).size >= 3 },
    { name: ["Ecosystem", "Ecosistema"], ask: ["Finally, make it an ecosystem.", "Por último, haz un ecosistema."], ok: a => new Set(a.filter(k => living.includes(k))).size >= 3 && a.some(k => !living.includes(k)) }
  ];
  const card = el("div", "ls-card"), row = el("div", "ls-row"), ctl = el("div", "ls-row"); ctx.panel.append(card, row, ctl);
  const paint = () => {
    const g = goals[s.level];
    card.innerHTML = g ? `<b>${L(...g.ask)}</b><small>${s.level + 1} / 4</small><span>${L("Add things, then press Check.", "Añade cosas y pulsa Comprobar.")}</span>` : `<b>${L("A whole ecosystem!", "¡Un ecosistema completo!")}</b><span>${L("Living and non-living parts interacting.", "Seres vivos y elementos no vivos en interacción.")}</span>`;
    ctl.hidden = !g;
  };
  Object.entries(KINDS).forEach(([k, [name]]) => row.append(btn("+ " + L(...name), () => {
    const n = s.added.filter(x => x === k).length;
    if (n >= (k === "sun" || k === "rock" ? 1 : 4)) return;
    s.added.push(k); ctx.save(); spawn(k, n); sfx("pop");
  }, "ls-bin")));
  const HINT = [["One organism is a single living thing. Empty the pond and add just one.", "Un organismo es un solo ser vivo. Vacía la charca y añade solo uno."], ["A population is several of the SAME species in one place.", "Una población son varios de la MISMA especie en un lugar."], ["A community needs several different populations of living things.", "Una comunidad necesita varias poblaciones distintas de seres vivos."], ["An ecosystem adds the non-living parts, such as light or rocks.", "Un ecosistema añade lo no vivo, como la luz o las rocas."]];
  const check = btn(L("Check", "Comprobar"), () => {
    const g = goals[s.level]; if (!g) return;
    if (!g.ok(s.added)) { shake(check); ctx.say(L(...HINT[s.level]), false); return; }
    s.level++; ctx.save(); paint(); ctx.good(L("Yes: that is one level of ecology built.", "Sí: has construido un nivel de la ecología."), 12, check);
    if (s.level === 4) ctx.done(L("Organism, population, community, ecosystem: each level adds more.", "Organismo, población, comunidad, ecosistema: cada nivel añade algo."));
  }, "ls-go");
  ctl.append(check, btn(L("Empty the pond", "Vaciar la charca"), () => { s.added = []; ctx.save(); things.clear(); bob.length = 0; }, "ls-btn"));
  paint();
  if (s.level === 4) ctx.done(L("Organism, population, community, ecosystem: each level adds more.", "Organismo, población, comunidad, ecosistema: cada nivel añade algo."));
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "stages", tab: ["A lifetime", "Una vida"], brief: ["Travel through a human life, then match clues to stages.", "Recorre una vida humana y une pistas con etapas."], build: journey },
    { id: "born", tab: ["Born knowing?", "¿Se nace sabiendo?"], brief: ["Run two tests to tell instinct from learning.", "Haz dos pruebas para distinguir instinto y aprendizaje."], build: born },
    { id: "levels", tab: ["Build a pond", "Crea una charca"], brief: ["Build from one living thing up to an ecosystem.", "Construye desde un ser vivo hasta un ecosistema."], build: build }
  ] });
}
