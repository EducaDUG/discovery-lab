/* Planet Balance - natural and human disturbances, the greenhouse effect, endangered and extinct, solutions. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake, rng } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, slider, meter, sorter, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 20, 14), mat, x, y, z);
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0) => mesh(new T.CylinderGeometry(a, b, h, 16), mat, x, y, z);
const cone = (r, h, mat, x = 0, y = 0, z = 0) => mesh(new T.ConeGeometry(r, h, 10), mat, x, y, z);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
const tree = (x, z, s = 1) => { const g = new T.Group(); g.position.set(x, -1, z); g.add(cyl(.07, .1, .5, std(0x6b4423, .9), 0, .25, 0), cone(.36, .9, std(0x2f7d32, .8), 0, .9, 0)); g.scale.setScalar(s); return g; };

/* a small valley: meadow, river, forest, mountain */
function valley(st, sky = 0x9fd3ee) {
  st.scene.background = new T.Color(C(sky)); st.scene.fog = new T.Fog(C(sky), 14, 34);
  const ground = cyl(5.6, 5.9, .5, std(0x6f9e4c, .95), 0, -1.25, 0);
  const river = box(1, .04, 11, std(0x2b86b5, .2), .2, -.98, 0); river.rotation.y = .35;
  const mountain = cone(2, 2.8, std(0x7d756b, 1), -3.2, .4, -2.4), r = rng(9), trees = [];
  st.scene.add(ground, river, mountain);
  for (let i = 0; i < 30; i++) { const t = tree(1.7 + r() * 3, -3 + r() * 5.4, .7 + r() * .6); trees.push(t); st.scene.add(t); }
  return { ground, river, mountain, trees };
}
function particles(st, color, n, size) {
  const list = []; for (let i = 0; i < n; i++) { const s = glowSprite(color, size); s.visible = false; st.scene.add(s); list.push(s); } return list;
}

/* ----------------------------------------------------- 1. disturbances */
function disturb(ctx) {
  const st = ctx.stage3d({ cam: { theta: .2, phi: 1.1, dist: 11.5, target: [0, -.2, 0] }, limits: { minDist: 7, maxDist: 17 } });
  const s = ctx.store; s.done = s.done || [];
  let w = null, fx = null, puffs = [], factory;
  if (st) {
    w = valley(st); puffs = particles(st, 0xffffff, 70, .5);
    st.onFrame.push((dt, t) => {
      if (!fx) return; fx.t += dt;
      puffs.forEach((p, i) => {
        const k = (t * fx.speed + i / puffs.length) % 1; p.visible = true;
        const [x, y, z] = fx.at(k, i); p.position.set(x, y, z); p.material.opacity = 1 - k * .6;
      });
      if (fx.t > 5) { fx = null; puffs.forEach(p => p.visible = false); }
    });
  }
  const paintAll = (col, size) => puffs.forEach(p => { p.material.color.copy(C(col)); p.scale.setScalar(size); });
  const spread = i => ((i * 7.31) % 1) - .5, spread2 = i => ((i * 3.77) % 1) - .5;
  const EV = {
    volcano: { name: ["Volcano erupts", "Erupción volcánica"], human: false, run: () => { paintAll(0xff6a2a, .55); return { speed: .5, at: (k, i) => [-3.2 + spread(i) * k * 4, 1.8 + k * 2.4 - k * k * 1.2, -2.4 + spread2(i) * k * 3] }; } },
    flood: { name: ["River floods", "Inundación"], human: false, run: () => { paintAll(0x8fd4ff, .4); st.tween(w.river.scale, { x: 4.5 }, 1.4); st.tween(w.river.scale, { x: 1 }, 1.4, { delay: 4 }); return { speed: .35, at: (k, i) => [.2 + spread(i) * 3, -.8 + spread2(i) * .2, -5 + k * 10] }; } },
    fire: { name: ["Lightning starts a fire", "Un rayo provoca un incendio"], human: false, run: () => { paintAll(0xffa31a, .6); w.trees.slice(0, 14).forEach(t => t.children[1].material.color.copy(C(0x3b2a20))); return { speed: .9, at: (k, i) => { const t = w.trees[i % 14].position; return [t.x + spread(i) * .4, -.4 + k * 1.8, t.z + spread2(i) * .4]; } }; } },
    forest: { name: ["Forest is cleared", "Se tala el bosque"], human: true, run: () => { w.trees.forEach((t, i) => st.tween(t.scale, { y: .12 }, .5, { delay: i * .08 })); paintAll(0xc9a66b, .35); return { speed: .7, at: (k, i) => { const t = w.trees[i % 30].position; return [t.x, -.9 + k * .7, t.z + spread(i) * k]; } }; } },
    waste: { name: ["Factory dumps waste", "Una fábrica vierte residuos"], human: true, run: () => { if (!factory) { factory = new T.Group(); factory.add(box(1.4, .9, 1, std(0xb8bfc6, .7), -1.9, -.55, 1.6), cyl(.14, .18, 1.2, std(0x8a5a4a, .8), -2.3, .4, 1.6), box(1.2, .1, .14, std(0x555555, .6), -.9, -.9, 1.6)); st.scene.add(factory); } w.river.material.color.copy(C(0x6b6a2a)); paintAll(0x8d8a2b, .35); return { speed: .5, at: (k, i) => [-.3 + spread(i) * .7 + k * .4, -.85, 1.6 + k * 3 * spread2(i)] }; } },
    coal: { name: ["Coal and oil are burned", "Se queman carbón y petróleo"], human: true, run: () => { paintAll(0x555d66, .8); st.scene.background.copy(C(0xc9b7a0)); return { speed: .3, at: (k, i) => [-2.3 + spread(i) * k * 5, 1 + k * 2.6, 1.6 + spread2(i) * k * 4] }; } }
  };
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ask = el("div", "ls-row ls-bins"); ctx.panel.append(card, row, ask);
  let current = null;
  const paint = () => {
    card.innerHTML = current ? `<b>${L(...EV[current].name)}</b><span>${L("Natural event, or caused by people?", "¿Es natural o causado por las personas?")}</span>` : s.done.length === 6 ? `<b>${L("All six investigated!", "¡Seis investigadas!")}</b>` : `<b>${L("Disturb the valley", "Altera el valle")}</b><small>${s.done.length} / 6</small><span>${L("Choose an event and watch.", "Elige un suceso y observa.")}</span>`;
    ask.hidden = !current;
    [...row.children].forEach(b => b.disabled = !!current || s.done.includes(b.dataset.ev));
  };
  const finish = () => ctx.done(L("Ecosystems are disturbed by natural events and by human activity.", "Los ecosistemas se alteran por sucesos naturales y por la actividad humana."));
  shuffle(Object.keys(EV)).forEach(k => { const b = btn(L(...EV[k].name), () => { current = k; if (st) { fx = EV[k].run(); fx.t = 0; } sfx("pop"); paint(); }, "ls-opt"); b.dataset.ev = k; row.append(b); });
  [["n", L("Natural", "Natural")], ["h", L("Human-made", "Humano")]].forEach(([k, label]) => ask.append(btn(label, b => {
    if (!current) return;
    if ((k === "h") !== EV[current].human) { shake(b); ctx.say(L("Would this happen if there were no people?", "¿Pasaría si no hubiera personas?"), false); return; }
    s.done.push(current); ctx.save(); current = null; paint(); ctx.good(k === "h" ? L("Yes: people cause this one, so people can change it.", "Sí: lo causan las personas, así que pueden cambiarlo.") : L("Yes: this happens without people.", "Sí: ocurre sin las personas."), 8, b);
    if (s.done.length === 6) finish();
  }, "ls-bin")));
  paint(); if (s.done.length === 6) finish();
}

/* ------------------------------------------------- 2. greenhouse effect */
function greenhouse(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 10, target: [0, .2, 0] }, limits: { minDist: 7, maxDist: 15 } });
  const s = ctx.store; s.gas = s.gas === undefined ? 2 : s.gas; s.q = s.q || 0;
  const rays = [], gas = [];
  if (st) {
    st.scene.background = new T.Color(C(0x0b1630));
    const earth = ball(2.2, std(0x2b6cb0, .6), 0, -3.2, 0), land = ball(2.22, std(0x4f8f46, .8), 0, -3.2, 0); land.scale.set(.8, 1, .5); st.scene.add(earth, land);
    const sun = glowSprite(0xffd23f, 2.4); sun.position.set(-4.2, 3.2, 0); st.scene.add(sun);
    for (let i = 0; i < 60; i++) { const g = ball(.09, std(0xbfc8d6, .4, 0, { emissive: C(0x334455) })); const a = -1.25 + (i % 20) / 19 * 2.5, r = 3.2 + (i % 3) * .24; g.position.set(Math.sin(a) * r, -3.2 + Math.cos(a) * r, (i % 5 - 2) * .25); st.scene.add(g); gas.push(g); }
    for (let i = 0; i < 26; i++) { const p = glowSprite(0xffe066, .34); st.scene.add(p); rays.push({ p, k: i / 26, x: (i % 9 - 4) * .42, trap: (i * 7) % 10 }); }
    st.onFrame.push(dt => rays.forEach(u => {
      u.k = (u.k + dt * (reduced() ? .05 : .22)) % 1;
      const trapped = u.trap < s.gas;
      if (u.k < .5) { const k = u.k * 2; u.p.position.set(-4.2 + (u.x + 4.2) * k, 3.2 + (-1.1 - 3.2) * k, 0); u.p.material.color.copy(C(0xffe066)); }
      else { const k = (u.k - .5) * 2; u.p.material.color.copy(C(0xff5a36)); const y = trapped ? -1.1 + Math.sin(k * Math.PI) * 1.05 : -1.1 + k * 4.8; u.p.position.set(u.x + k * (trapped ? .5 : 1.8), y, 0); }
    }));
  }
  const card = el("div", "ls-card"); ctx.panel.append(card);
  const temp = meter(ctx.panel, L("Temperature", "Temperatura")), after = el("div");
  const pose = () => {
    gas.forEach((g, i) => g.visible = i < s.gas * 6);
    temp.set(8 + s.gas * 9.2, s.gas === 0 ? L("frozen", "helado") : s.gas <= 3 ? L("comfortable", "agradable") : s.gas <= 6 ? L("warmer", "más cálido") : L("too hot", "demasiado calor"), s.gas > 6 ? "bad" : "");
    card.innerHTML = `<b>${L("Greenhouse gas level", "Nivel de gases invernadero")}: ${s.gas} / 10</b><span>${L("Yellow: sunlight coming in. Red: heat going out.", "Amarillo: luz que entra. Rojo: calor que sale.")}</span>`;
  };
  let seen = new Set(s.seen || []);
  slider(ctx.panel, L("Add or remove gas", "Añade o quita gas"), 0, 10, s.gas, v => { s.gas = v; if (v === 0) seen.add("none"); if (v >= 8) seen.add("lots"); s.seen = [...seen]; ctx.save(); pose(); if (seen.size === 2) ask(); });
  ctx.panel.append(after);
  const hint = el("p", "ls-credit", L("Try no gas at all, then a lot.", "Prueba sin gas y luego con mucho.")); ctx.panel.append(hint);
  let asked = false;
  const finish = () => ctx.done(L("Some greenhouse effect keeps Earth warm. Extra gas traps extra heat.", "Cierto efecto invernadero calienta la Tierra. El gas de más atrapa calor de más."));
  const Q = [
    { q: L("With no greenhouse gas at all, what happened?", "Sin ningún gas invernadero, ¿qué pasó?"), o: [[L("Most heat escaped and it got very cold", "El calor escapaba y hacía mucho frío"), true], [L("The Sun stopped shining on Earth", "El Sol dejó de iluminar"), false], [L("It became hotter than ever", "Hizo más calor que nunca"), false]], why: L("So the natural greenhouse effect is useful.", "Así que el efecto natural es útil.") },
    { q: L("Which human activity adds the most carbon dioxide here?", "¿Qué actividad humana añade más dióxido de carbono?"), o: [[L("Burning coal, oil and gas", "Quemar carbón, petróleo y gas"), true], [L("Planting more native trees", "Plantar más árboles autóctonos"), false], [L("Using wind turbines", "Usar aerogeneradores"), false]], why: L("It releases carbon that was buried for millions of years.", "Libera carbono enterrado millones de años.") }
  ];
  function ask() {
    if (asked) return; asked = true; hint.remove();
    const paint = () => {
      const q = Q[s.q]; after.innerHTML = ""; if (!q) return finish();
      after.append(el("p", "", q.q)); const col = el("div", "ls-col"); after.append(col);
      shuffle(q.o).forEach(([label, ok]) => { const b = btn(label, () => { if (!ok) { shake(b); b.disabled = true; ctx.say(L("Watch the red dots again.", "Mira otra vez los puntos rojos."), false); return; } s.q++; ctx.save(); ctx.good(q.why, 10, b); paint(); }, "ls-opt"); if (window.__trailer) b.dataset.r = ok ? "1" : "0"; col.append(b); });
    };
    paint();
  }
  pose(); if (s.q || seen.size === 2) ask();
}

/* ------------------------------------------------ 3. species at risk */
function species(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.25, dist: 9, target: [0, -.2, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const posts = {};
  const bins = [["end", L("Endangered", "En peligro")], ["ext", L("Extinct", "Extinta")], ["rec", L("Recovered", "Recuperada")]];
  if (st) {
    st.scene.background = new T.Color(C(0x14213d));
    bins.forEach(([k, name], i) => { const g = new T.Group(); g.position.set((i - 1) * 2.3, -.9, 0); g.add(cyl(.85, .95, .45, std([0xffa31a, 0x9b8cc9, 0x4fbf6b][i], .5))); g.userData.n = 0; st.scene.add(g); posts[k] = g; ctx.label(g, name, -.6 - (i % 2) * .9); });
  }
  const items = [
    ["tiger", "end", L("Tiger", "Tigre"), L("Few remain in the wild: protection and anti-poaching matter.", "Quedan pocos en libertad: protegerlos es clave.")],
    ["gorilla", "end", L("Mountain gorilla", "Gorila de montaña"), L("Still endangered, though numbers have been rising with protection.", "Sigue en peligro, aunque crece gracias a la protección.")],
    ["dodo", "ext", L("Dodo", "Dodo"), L("No dodo has been alive for over 300 years.", "No queda ningún dodo desde hace más de 300 años.")],
    ["trex", "ext", L("Tyrannosaurus rex", "Tiranosaurio rex"), L("Known only from fossils.", "Solo se conoce por fósiles.")],
    ["eagle", "rec", L("Bald eagle", "Águila calva"), L("Laws and habitat protection brought it back.", "Las leyes y la protección del hábitat la recuperaron.")]
  ].map(([id, bin, name, why]) => ({ id, bin, name, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins, key: "got",
    onPlace: (it, k) => { if (!st) return; const g = posts[k], b = ball(.26, std(0xffffff, .3, 0, { emissive: C(0x334466) }), 0, 3, 0); g.add(b); st.tween(b.position, { x: (g.userData.n % 2 - .5) * .5, y: .48 }, .8); g.userData.n++; },
    onDone: () => ctx.done(L("Endangered species can still be saved. Extinct ones cannot return.", "Las especies en peligro aún pueden salvarse. Las extintas no vuelven.")) });
  loadCredits(ctx.panel, items.map(i => i.id));
}

/* ------------------------------------------------------- 4. solutions */
function restore(ctx) {
  const st = ctx.stage3d({ cam: { theta: .15, phi: 1.05, dist: 11.5, target: [0, -.3, 0] }, limits: { minDist: 7, maxDist: 17 } });
  const s = ctx.store; s.fixed = s.fixed || 0;
  let w, road, coalPlant, rotors = [];
  if (st) {
    w = valley(st, 0xc9b7a0); w.trees.forEach(t => t.scale.y = .15);
    road = box(11, .05, .7, std(0x444444, .9), 0, -.95, 2.2); st.scene.add(road);
    coalPlant = new T.Group(); coalPlant.add(box(1.3, .8, .9, std(0x8d8d8d, .8), -3, -.6, .4), cyl(.2, .28, 1.4, std(0x666666, .8), -3.3, .3, .4)); st.scene.add(coalPlant);
    st.onFrame.push(dt => { if (!reduced()) rotors.forEach(r => r.rotation.z += dt * 2.2); });
  }
  const add = (o, quiet) => { st.scene.add(o); if (!quiet) { o.scale.setScalar(.01); st.tween(o.scale, { x: 1, y: 1, z: 1 }, .7); st.burst(o.position, 0x9dff9d, 30); } };
  const PROBLEMS = [
    { p: ["The hills have been stripped of trees.", "Han talado los árboles de las colinas."], good: ["Reforest with native trees", "Reforestar con árboles autóctonos"], why: ["Habitats rebuild as the trees grow.", "Los hábitats se rehacen al crecer los árboles."], fx: q => w.trees.forEach((t, i) => q ? t.scale.y = t.scale.x : st.tween(t.scale, { y: t.scale.x }, .6, { delay: i * .06 })) },
    { p: ["Animals are hit while crossing a busy road.", "Atropellan animales al cruzar una carretera."], good: ["Build a wildlife corridor", "Construir un paso de fauna"], why: ["A green bridge lets animals cross safely.", "Un puente verde permite cruzar con seguridad."], fx: q => { const g = new T.Group(); g.position.set(2.4, 0, 2.2); g.add(box(1.1, .18, 1.6, std(0x5d9a45, .9), 0, -.45, 0), box(.16, .55, .16, std(0x8d8d8d, .8), 0, -.75, .65), box(.16, .55, .16, std(0x8d8d8d, .8), 0, -.75, -.65)); add(g, q); } },
    { p: ["Poachers are hunting rare animals.", "Cazadores furtivos matan animales raros."], good: ["Anti-poaching laws and ranger patrols", "Leyes contra la caza furtiva y guardabosques"], why: ["Protection lowers the number killed.", "La protección reduce las muertes."], fx: q => { const g = new T.Group(); g.position.set(1.2, -.55, -.4); g.add(box(.8, .35, .45, std(0x4a5d23, .7)), box(.4, .3, .4, std(0x9fd3ee, .3), .05, .3, 0), ...[-.28, .28].map(x => { const c = cyl(.14, .14, .5, std(0x111111, .8), x, -.18, 0); c.rotation.x = 1.57; return c; })); add(g, q); } },
    { p: ["Only a handful of one species are left.", "Quedan muy pocos ejemplares de una especie."], good: ["Start a captive breeding programme", "Iniciar un programa de cría en cautividad"], why: ["Young raised safely can later be released.", "Las crías protegidas pueden liberarse después."], fx: q => { const g = new T.Group(); g.position.set(-1.6, -.85, -1); [[0, .26], [.55, .17], [-.5, .15], [.2, .13]].forEach(([x, r], i) => { g.add(ball(r, std(0xd9822b, .8), x, r - .1, i * .12), ball(r * .65, std(0xd9822b, .8), x + r, r * 1.4 - .1, i * .12)); }); add(g, q); } },
    { p: ["A coal power station is releasing carbon dioxide.", "Una central de carbón emite dióxido de carbono."], good: ["Switch to wind and solar power", "Cambiar a energía eólica y solar"], why: ["Electricity with far less CO2.", "Electricidad con mucho menos CO2."], fx: q => { coalPlant.visible = false; const g = new T.Group(); g.position.set(-2.8, -1, .8); [-.6, .6].forEach(x => { g.add(cyl(.05, .08, 1.9, std(0xffffff, .4), x, .95, 0)); const r = new T.Group(); r.position.set(x, 1.9, .1); for (let i = 0; i < 3; i++) { const h = new T.Group(); h.rotation.z = i * 2.094; h.add(box(.1, .75, .03, std(0xffffff, .4), 0, .38, 0)); r.add(h); } g.add(r); rotors.push(r); }); const panel = box(1.1, .05, .7, std(0x1b3f8b, .2), 0, .3, 1); panel.rotation.x = .5; g.add(panel); add(g, q); w && st.scene.background.copy(C(0x9fd3ee)); st.scene.fog.color.copy(C(0x9fd3ee)); } }
  ];
  const WRONG = [["Put up a bigger sign and hope", "Poner un cartel y confiar"], ["Burn more fuel to clear the view", "Quemar más combustible"], ["Move all the animals into one small cage", "Encerrar a todos en una jaula pequeña"], ["Cut down more forest for space", "Talar más bosque para hacer sitio"], ["Wait a few centuries and do nothing", "Esperar siglos sin hacer nada"]];
  const card = el("div", "ls-card"), row = el("div", "ls-col"); ctx.panel.append(card, row);
  const health = meter(ctx.panel, L("Valley health", "Salud del valle"));
  const paint = () => {
    health.set(10 + s.fixed * 18); row.innerHTML = "";
    const pr = PROBLEMS[s.fixed];
    if (!pr) { card.innerHTML = `<b>${L("The valley is recovering!", "¡El valle se recupera!")}</b>`; return ctx.done(L("Design solutions protect biodiversity, and each one fits a particular problem.", "Las soluciones protegen la biodiversidad, y cada una responde a un problema.")); }
    card.innerHTML = `<b>${L(...pr.p)}</b><small>${s.fixed + 1} / 5</small>`;
    shuffle([[L(...pr.good), true], ...shuffle(WRONG.map(x => [L(...x), false])).slice(0, 2)]).forEach(([label, ok]) => {
      const b = btn(label, () => {
        if (!ok) { shake(b); b.disabled = true; ctx.say(L("That would not solve this problem.", "Eso no resuelve este problema."), false); return; }
        s.fixed++; ctx.save(); if (st) pr.fx(false); ctx.good(L(...pr.why), 10, b); paint();
      }, "ls-opt"); if (window.__trailer) b.dataset.r = ok ? "1" : "0"; row.append(b);
    });
  };
  if (st) PROBLEMS.slice(0, s.fixed).forEach(p => p.fx(true));
  paint();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "disturb", tab: ["Disturbances", "Alteraciones"], brief: ["Six things can shake this valley. Which are caused by people?", "Seis sucesos pueden alterar este valle. ¿Cuáles causan las personas?"], build: disturb },
    { id: "heat", tab: ["Trapped heat", "Calor atrapado"], brief: ["Change the greenhouse gas and watch the heat.", "Cambia el gas invernadero y observa el calor."], build: greenhouse },
    { id: "species", tab: ["Species at risk", "Especies en riesgo"], brief: ["Endangered, extinct or recovered?", "¿En peligro, extinta o recuperada?"], build: species },
    { id: "restore", tab: ["Restore it", "Restáuralo"], brief: ["Choose a solution for each problem and watch the valley recover.", "Elige una solución para cada problema y mira cómo se recupera el valle."], build: restore }
  ] });
}
