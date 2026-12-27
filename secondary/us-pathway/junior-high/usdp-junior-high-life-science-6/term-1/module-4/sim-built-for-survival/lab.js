/* Built for Survival - chordate blueprint, gills and frog cycle, warm or cold body, mammal nursery. */
import { T, C, L, mesh, std, glowSprite, noiseTex, rng, sfx, reduced, skyBackdrop, meadow } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, chips, slider, meter, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
function photos(ctx, list) {
  const row = el("div", "", list.map(([id, alt]) => `<img src="photos/${id}.jpg" alt="${alt}" style="flex:1;min-width:0;height:110px;object-fit:cover;border-radius:10px">`).join(""));
  row.style.cssText = "display:flex;gap:8px"; ctx.panel.append(row); loadCredits(ctx.panel, list.map(x => x[0]));
}
const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 12, false), mat);
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new T.SphereGeometry(r, 28, 20), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const gloss = (c, o = 1) => new T.MeshPhysicalMaterial({ color: C(c), roughness: .35, clearcoat: .6, transparent: o < 1, opacity: o, depthWrite: o >= 1 });

function fish(color = 0x4aa3c9, o = 1) {
  const g = new T.Group(), m = gloss(color, o);
  g.add(ball(1, m, 0, 0, 0, 1.7, .75, .5));
  const tail = mesh(new T.ConeGeometry(.65, .9, 4), m, -2, 0, 0); tail.rotation.z = -Math.PI / 2; tail.scale.z = .15; g.add(tail);
  const fin = mesh(new T.ConeGeometry(.4, .6, 4), m, -.1, .85, 0); fin.scale.z = .15; fin.rotation.z = .5; g.add(fin);
  [-1, 1].forEach(s => { g.add(ball(.13, std(0xffffff, .3), 1.15, .17, s * .34)); g.add(ball(.07, std(0x111111, .3), 1.22, .17, s * .44)); });
  g.userData = { tail };
  return g;
}
function water(st) {
  st.scene.background = new T.Color(C(0x0d4a63)); st.scene.fog = new T.Fog(C(0x0d4a63), 8, 24);
  st.scene.add(mesh(new T.PlaneGeometry(40, 30), std(0xd9c48a, 1, 0, { map: noiseTex("#c8b27a", .3, 2500, [5, 4]) }), 0, -2.6, 0, false).rotateX(-Math.PI / 2));
  const bubbles = []; for (let i = 0; i < 50; i++) { const b = glowSprite(0xbfeaff, .08 + Math.random() * .1); b.position.set((Math.random() - .5) * 10, (Math.random() - .5) * 5, (Math.random() - .5) * 6); st.scene.add(b); bubbles.push(b); }
  st.onFrame.push(dt => { if (!reduced()) bubbles.forEach(b => { b.position.y += dt * .5; if (b.position.y > 3) b.position.y = -2.4; }); });
}

/* ---------------------------------------------------------- 1. blueprint */
function blueprint(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 7.5, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 12 }, sway: false });
  const parts = {};
  const defs = [["cord", L("Notochord", "Notocorda"), 0xffd23f, L("A firm, bendy rod that supports the body. In most vertebrates the backbone replaces it.", "Una varilla firme y flexible que sostiene el cuerpo. En la mayoría la columna la sustituye.")],
    ["nerve", L("Nerve cord", "Cordón nervioso"), 0x8be9ff, L("A hollow cord along the back that becomes the brain and spinal cord.", "Un cordón hueco en el dorso que forma el cerebro y la médula.")],
    ["slits", L("Pharyngeal slits", "Hendiduras faríngeas"), 0xff6b8a, L("Openings behind the mouth. In fish they become gills.", "Aberturas tras la boca. En los peces forman las branquias.")]];
  if (st) {
    water(st);
    const f = fish(0x7fd0e8, .22); f.scale.setScalar(1.5); st.scene.add(f);
    const mat = c => new T.MeshStandardMaterial({ color: C(c), emissive: C(c), emissiveIntensity: .25, roughness: .4 });
    parts.cord = tube([V(-2.6, .1, 0), V(-.8, .28, 0), V(.8, .3, 0), V(2.1, .18, 0)], .09, mat(0xffd23f));
    parts.nerve = tube([V(-2.5, .42, 0), V(-.8, .64, 0), V(.8, .66, 0), V(2, .42, 0)], .07, mat(0x8be9ff));
    parts.slits = new T.Group(); for (let i = 0; i < 4; i++) { const s = mesh(new T.TorusGeometry(.34, .04, 8, 20, Math.PI), mat(0xff6b8a), 1.45 - i * .25, -.25, .5); s.rotation.z = Math.PI / 2; parts.slits.add(s); }
    Object.values(parts).forEach(p => { p.visible = false; st.scene.add(p); });
    st.onFrame.push((dt, t) => { if (!reduced()) f.userData.tail.rotation.y = Math.sin(t * 3) * .3; });
  }
  const found = ctx.store.found || (ctx.store.found = {});
  const card = el("div", "ls-card"), row = el("div", "ls-col"); ctx.panel.append(card, row);
  const jobs = [["cord", L("Which feature is a firm rod that holds the body stiff?", "¿Qué rasgo es una varilla firme que sostiene el cuerpo?")],
    ["nerve", L("Which feature will become the brain and spinal cord?", "¿Qué rasgo formará el cerebro y la médula espinal?")],
    ["slits", L("Which feature will become gills in a fish?", "¿Qué rasgo formará las branquias de un pez?")]];
  const paint = () => {
    const next = jobs.find(j => !found[j[0]]);
    card.innerHTML = next ? `<small>${Object.keys(found).length + 1} / 3</small><span>${next[1]}</span>` : `<b>${L("Blueprint complete: this is a chordate.", "Plano completo: es un cordado.")}</b>`;
    row.hidden = !next;
    ctx.unlabel(); defs.forEach(d => { if (found[d[0]] && parts[d[0]]) { parts[d[0]].visible = true; ctx.label(parts[d[0]], d[1], d[0] === "nerve" ? .95 : d[0] === "cord" ? -.05 : -.85); } });
  };
  shuffle(defs.slice()).forEach(d => row.append(btn(d[1], b => {
    const next = jobs.find(j => !found[j[0]]); if (!next) return;
    if (next[0] !== d[0]) { ctx.say(L("That one does a different job. Try another.", "Esa hace otra función. Prueba otra."), false); return; }
    found[d[0]] = 1; ctx.save(); ctx.good(d[3], 10, b); paint(); if (st) st.burst(V(0, .3, .6), d[2], 30);
    if (jobs.every(j => found[j[0]])) ctx.done(L("Every chordate has a notochord, a nerve cord and pharyngeal slits at some stage of life.", "Todo cordado tiene notocorda, cordón nervioso y hendiduras faríngeas en algún momento."));
  }, "ls-opt")));
  paint(); photos(ctx, [["shark", L("Real shark", "Tiburón real")]]);
}

/* ------------------------------------------------------- 2. water to land */
function waterLand(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.35, dist: 8, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 12 } });
  let holder, f, flow = [], stage = "egg", gillsOn = false;
  const s = ctx.store; s.order = s.order || [];
  const frog = () => { const g = new T.Group(), m = gloss(0x4fae3a);
    g.add(ball(.8, m, 0, 0, 0, 1.2, .8, 1)); g.add(ball(.5, m, .8, .35, 0, 1, .8, 1.15));
    [-1, 1].forEach(z => { g.add(ball(.2, m, .95, .75, z * .3)); g.add(ball(.09, std(0x111111, .3), 1.1, .78, z * .34));
      g.add(tube([V(-.4, -.1, z * .6), V(.1, -.45, z * 1.25), V(-.6, -.75, z * 1.1), V(.1, -.8, z * 1.3)], .14, m)); g.add(tube([V(.6, -.1, z * .55), V(.85, -.75, z * .8)], .1, m)); });
    return g; };
  const eggs = () => { const g = new T.Group(), r = rng(4); for (let i = 0; i < 34; i++) { const p = V((r() - .5) * 2.4, (r() - .5) * 1.2, (r() - .5) * 1.6); g.add(ball(.28, gloss(0xdff6ff, .35), p.x, p.y, p.z)); g.add(ball(.09, std(0x17202a, .5), p.x, p.y, p.z)); } return g; };
  const tadpole = () => { const g = new T.Group(), m = gloss(0x3a4a2a); g.add(ball(.6, m, .5, 0, 0, 1.2, .9, .9)); const t = tube([V(.1, 0, 0), V(-.6, .12, 0), V(-1.3, -.1, 0), V(-1.9, .05, 0)], .11, m); g.add(t); [-1, 1].forEach(z => g.add(ball(.1, std(0xffffff, .3), .95, .2, z * .38))); g.userData.tail = t; return g; };
  const showStage = k => { stage = k; if (!holder) return; holder.clear(); holder.add(k === "egg" ? eggs() : k === "tad" ? tadpole() : k === "adult" ? frog() : f); };
  if (st) {
    water(st); f = fish(); holder = new T.Group(); st.scene.add(holder);
    for (let i = 0; i < 36; i++) { const d = glowSprite(0x9fffe0, .14); d.visible = false; st.scene.add(d); flow.push(d); d.userData.k = i / 36; }
    st.onFrame.push((dt, t) => {
      if (!reduced()) { holder.position.y = Math.sin(t * 1.3) * .12; f.userData.tail.rotation.y = Math.sin(t * 4) * .4; }
      flow.forEach((d, i) => { d.visible = gillsOn && stage === "fish"; if (!reduced()) d.userData.k = (d.userData.k + dt * .35) % 1; const k = d.userData.k; d.position.set(2.6 - k * 2.2, Math.sin(i * 2) * .2 * k - .05, (k > .55 ? (i % 2 ? 1 : -1) * (k - .55) * 2 : 0) + .1); d.material.opacity = k > .55 ? .35 : 1; });
    });
  }
  const gill = el("div", "ls-col"); ctx.panel.append(gill);
  const cycle = el("div"); cycle.hidden = true; ctx.panel.append(cycle);
  const breathe = () => {
    showStage("fish");
    gill.innerHTML = `<div class="ls-card"><span>${L("This fish has no lungs. Turn its breathing on: which part takes oxygen out of the water?", "Este pez no tiene pulmones. Activa su respiración: ¿qué parte saca oxígeno del agua?")}</span></div>`;
    [[L("Gills", "Branquias"), 1], [L("Scales", "Escamas"), 0], [L("Tail fin", "Aleta caudal"), 0]].sort(() => Math.random() - .5).forEach(([label, ok]) => gill.append(btn(label, b => {
      if (!ok) { ctx.say(L("That helps with something else, not breathing.", "Eso sirve para otra cosa, no para respirar."), false); return; }
      gillsOn = true; s.gills = 1; ctx.save(); ctx.good(L("Water flows over the gills and oxygen passes into the blood. Scales protect; fins steer.", "El agua pasa por las branquias y el oxígeno entra en la sangre. Las escamas protegen; las aletas dirigen."), 12, b);
      gill.querySelectorAll("button").forEach(x => x.disabled = true);
      gill.append(btn(L("Next: a frog's life →", "Siguiente: la vida de una rana →"), () => life(), "ls-go"));
    }, "ls-opt")));
  };
  const life = () => {
    gill.hidden = true; cycle.hidden = false; cycle.innerHTML = "";
    const card = el("div", "ls-card", L("Tap the stages of a frog's life in order.", "Toca las etapas de la vida de una rana en orden."));
    const row = el("div", "ls-row"), strip = el("p", "ls-note"); cycle.append(card, row, strip);
    const names = { egg: L("Eggs", "Huevos"), tad: L("Tadpole", "Renacuajo"), adult: L("Adult frog", "Rana adulta") }, seq = ["egg", "tad", "adult"];
    const paint = () => { strip.textContent = s.order.map(k => names[k]).join(" → "); };
    ["tad", "adult", "egg"].forEach(k => row.append(btn(names[k], b => {
      if (s.order.length >= 3) { showStage(k); return; }
      if (seq[s.order.length] !== k) { ctx.say(L("Not yet. What comes before that?", "Todavía no. ¿Qué va antes?"), false); return; }
      s.order.push(k); ctx.save(); showStage(k); paint();
      ctx.good(k === "egg" ? L("Soft eggs are laid in water: they have no shell.", "Los huevos blandos se ponen en el agua: no tienen cáscara.") : k === "tad" ? L("A tadpole breathes with gills and swims with a tail.", "El renacuajo respira con branquias y nada con la cola.") : L("The adult has lungs and legs, and also breathes through its moist skin.", "El adulto tiene pulmones y patas, y también respira por su piel húmeda."), 8, b);
      if (s.order.length === 3) ask();
    }, "ls-btn")));
    paint(); if (s.order.length) showStage(s.order[s.order.length - 1]); else showStage("egg");
    if (s.order.length === 3) ask();
  };
  let asked = false;
  function ask() {
    if (asked) return; asked = true;
    quizQueue(ctx, { key: "wq", steps: [
      { q: L("Why must most frogs stay somewhere damp?", "¿Por qué casi todas las ranas viven en sitios húmedos?"), options: [
        [L("Their moist skin helps them breathe and can dry out", "Su piel húmeda les ayuda a respirar y puede secarse"), true, L("Yes.", "Sí.")],
        [L("Their dry scales need washing", "Sus escamas secas necesitan lavarse"), false, L("Frogs have no scales.", "Las ranas no tienen escamas.")],
        [L("They breathe only with gills all their life", "Respiran solo con branquias toda la vida"), false, L("Adults have lungs.", "Los adultos tienen pulmones.")]] },
    ], onDone: () => ctx.done(L("Fish breathe with gills; amphibians change from gills in water to lungs on land.", "Los peces respiran por branquias; los anfibios pasan de branquias a pulmones.")) });
  }
  if (s.gills) { gillsOn = true; life(); } else breathe();
  photos(ctx, [["salmon", L("Salmon", "Salmón")], ["frog", L("Tree frog", "Rana arborícola")]]);
}

/* --------------------------------------------------------- 3. body heat */
function heat(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.2, dist: 9, target: [0, .6, 0] }, limits: { minDist: 6, maxDist: 13 } });
  let air = 25, liz, bird, sun, rock;
  const bar = [];
  if (st) {
    skyBackdrop(st); meadow(st, 30);
    rock = ball(1.3, std(0x8d8a84, 1, 0, { bumpMap: noiseTex("#808080", .5, 2000), bumpScale: .05 }), -2.3, .1, 0, 1.3, .45, 1); st.scene.add(rock);
    liz = new T.Group(); const lm = std(0x6c7a2e, .55, 0, { bumpMap: noiseTex("#808080", .6, 3000, [3, 3]), bumpScale: .04 }); liz.userData.mat = lm;
    liz.add(ball(.42, lm, 0, 0, 0, 1.9, .65, .8)); liz.add(ball(.28, lm, .95, .08, 0, 1.3, .8, 1)); liz.add(tube([V(-.6, 0, 0), V(-1.2, -.05, .2), V(-1.7, -.1, -.1)], .09, lm));
    [-1, 1].forEach(z => [.45, -.4].forEach(x => liz.add(tube([V(x, -.05, z * .25), V(x + .1, -.2, z * .6), V(x + .25, -.3, z * .65)], .06, lm))));
    liz.position.set(-2.3, .95, 0); st.scene.add(liz);
    bird = new T.Group(); const bm = std(0x2f6fb5, .8);
    bird.add(ball(.6, bm, 0, 0, 0, 1.2, 1, .9)); bird.add(ball(.36, bm, .55, .55, 0)); const beak = mesh(new T.ConeGeometry(.12, .35, 10), std(0xf2a100, .5), 1.02, .52, 0); beak.rotation.z = -Math.PI / 2; bird.add(beak);
    bird.add(ball(.07, std(0x111111, .3), .8, .65, .27)); const tail = mesh(new T.ConeGeometry(.3, .9, 4), bm, -.95, .05, 0); tail.rotation.z = Math.PI / 2; tail.scale.z = .2; bird.add(tail);
    const wings = [-1, 1].map(z => { const w = ball(.45, std(0x23558c, .8), -.1, .1, z * .55, 1.1, .2, .55); bird.add(w); return w; });
    [-.2, .2].forEach(z => bird.add(mesh(new T.CylinderGeometry(.04, .04, .55, 8), std(0xf2a100, .5), 0, -.75, z)));
    bird.position.set(2.3, 1.1, 0); st.scene.add(bird);
    sun = glowSprite(0xffd75e, 3); sun.position.set(0, 4, -4); st.scene.add(sun);
    ctx.label(liz, L("Lizard", "Lagarto"), .7); ctx.label(bird, L("Bird", "Ave"), 1.2);
    st.onFrame.push((dt, t) => { const k = (air - 5) / 35; sun.scale.setScalar(1.2 + k * 3); if (reduced()) return; const sp = .15 + k * k * 1.2; liz.position.x = -2.3 + Math.sin(t * sp) * sp * .5; wings.forEach((w, i) => w.rotation.x = Math.sin(t * 7) * .5 * (i ? 1 : -1)); bird.position.y = 1.1 + Math.sin(t * 2) * .08; });
  }
  const lizT = () => Math.round(air + 3), birdT = 40;
  const m1 = meter(ctx.panel, L("Lizard body temperature", "Temperatura del lagarto"));
  const m2 = meter(ctx.panel, L("Bird body temperature", "Temperatura del ave"));
  const note = el("p", "ls-note"); let asked = false;
  const update = () => {
    m1.set(lizT() * 2, lizT() + " °C", lizT() < 18 ? "bad" : lizT() < 28 ? "warn" : ""); m2.set(birdT * 2, birdT + " °C", "");
    if (liz && st) liz.userData.mat.color = C(air < 15 ? 0x52606e : air > 30 ? 0x9a7a26 : 0x6c7a2e);
    note.textContent = air < 15 ? L("The cold lizard is sluggish. The bird burns food to stay warm.", "El lagarto frío está lento. El ave quema alimento para mantenerse caliente.") : air > 30 ? L("The warm lizard is quick.", "El lagarto caliente es rápido.") : L("Try a very cold day and a very hot day.", "Prueba un día muy frío y uno muy caluroso.");
    const s = ctx.store; if (air <= 10) s.cold = 1; if (air >= 33) s.hot = 1; ctx.save();
    if (s.cold && s.hot && !asked) { asked = true; quizQueue(ctx, { key: "hq", steps: [
      { q: L("Which animal is ectothermic: its body temperature follows its surroundings?", "¿Cuál es ectotermo: su temperatura sigue la del ambiente?"), options: [[L("The lizard", "El lagarto"), true, L("Reptiles, fish and amphibians are ectothermic.", "Reptiles, peces y anfibios son ectotermos.")], [L("The bird", "El ave"), false, L("Its temperature stayed the same.", "Su temperatura no cambió.")]] },
      { q: L("Which adaptation helps a bird fly?", "¿Qué adaptación ayuda al ave a volar?"), options: [[L("Hollow bones that make it light", "Huesos huecos que la hacen ligera"), true, L("Yes: with feathers and strong wings.", "Sí: con plumas y alas fuertes.")], [L("Dry, heavy scales over its wings", "Escamas secas y pesadas en las alas"), false, L("Birds use feathers.", "Las aves usan plumas.")], [L("Gills along its chest", "Branquias en el pecho"), false, L("Birds breathe with lungs.", "Las aves respiran con pulmones.")]] },
      { q: L("Why can a reptile lay its eggs on dry land?", "¿Por qué un reptil puede poner huevos en tierra seca?"), options: [[L("The shell and membranes keep the embryo from drying", "La cáscara y las membranas evitan que se seque el embrión"), true, L("An amniotic egg is a private pond.", "El huevo amniótico es un estanque privado.")], [L("Reptile embryos need no water at all", "El embrión de reptil no necesita agua"), false, L("They do; it is sealed inside.", "Sí la necesita; va dentro.")], [L("The parents keep the eggs in a river", "Los padres guardan los huevos en un río"), false, L("Think of land.", "Piensa en tierra.")]] },
    ], onDone: () => ctx.done(L("Ectotherms follow the weather; endotherms make their own heat.", "Los ectotermos siguen al clima; los endotermos generan su calor.")) });
      if (ctx.store.hq >= 3) ctx.done(L("Ectotherms follow the weather; endotherms make their own heat.", "Los ectotermos siguen al clima; los endotermos generan su calor.")); }
  };
  slider(ctx.panel, L("Air temperature", "Temperatura del aire"), 5, 40, air, v => { air = v; update(); }, v => v + " °C");
  ctx.panel.append(note); photos(ctx, [["lizard", L("Real lizard", "Lagarto real")], ["kingfisher", L("Real kingfisher", "Martín pescador real")], ["turtle", L("Sea turtle", "Tortuga marina")]]); update();
}

/* ------------------------------------------------------------- 4. mammals */
function nursery(ctx) {
  const st = ctx.stage3d({ cam: { theta: .2, phi: 1.2, dist: 9, target: [0, .4, 0] }, limits: { minDist: 6, maxDist: 13 } });
  const nests = {};
  if (st) {
    skyBackdrop(st); meadow(st, 50);
    [["mono", -3, L("Lays eggs", "Pone huevos")], ["mars", 0, L("Pouch", "Marsupio")], ["plac", 3, L("Placenta", "Placenta")]].forEach(([k, x, label]) => {
      const g = new T.Group(); g.position.set(x, 0, 0); g.add(mesh(new T.CylinderGeometry(1.15, 1.25, .25, 36), std(0x9a6b3f, .9), 0, .12, 0)); g.add(mesh(new T.TorusGeometry(1.05, .14, 10, 40), std(0xc99a55, 1), 0, .3, 0).rotateX(Math.PI / 2)); st.scene.add(g); nests[k] = g; g.userData.n = 0; ctx.label(g, label, 1.7);
    });
  }
  const put = k => { const g = nests[k]; if (!g) return; const n = g.userData.n++, a = n * 2.4, c = k === "mono" ? 0xf4efe0 : k === "mars" ? 0xc58a55 : 0x9a8f86;
    const one = new T.Group(); if (k === "mono") one.add(ball(.28, gloss(c), 0, 0, 0, 1, 1.3, 1)); else { one.add(ball(.34, std(c, 1), 0, 0, 0, 1.2, 1, 1)); one.add(ball(.22, std(c, 1), .35, .25, 0)); [-.1, .1].forEach(z => one.add(mesh(new T.ConeGeometry(.07, .2, 8), std(c, 1), .35, .52, z))); }
    one.position.set(Math.cos(a) * .5, 1.8, Math.sin(a) * .5); g.add(one); st.tween(one.position, { y: .6 }, .8); st.burst(V(g.position.x, .8, 0), 0xffd75e, 20); };
  const items = [["platypus", L("Platypus", "Ornitorrinco"), "mono", L("A monotreme: a mammal that lays eggs, then feeds its young milk.", "Un monotrema: mamífero que pone huevos y luego da leche.")],
    ["kangaroo", L("Kangaroo", "Canguro"), "mars", L("A marsupial: the tiny newborn finishes growing in a pouch.", "Un marsupial: la cría termina de crecer en la bolsa.")],
    ["elephant", L("Elephant", "Elefante"), "plac", L("A placental mammal: the young grows inside, fed through a placenta.", "Placentario: la cría crece dentro, alimentada por la placenta.")],
    ["bat", L("Fruit bat", "Murciélago frutero"), "plac", L("A bat flies, but it has fur and feeds milk: a placental mammal.", "El murciélago vuela, pero tiene pelo y da leche: es placentario.")]].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
  let asked = false;
  const ask = () => { if (asked) return; asked = true; quizQueue(ctx, { key: "nq", steps: [
    { q: L("Which two features do all these mammals share?", "¿Qué dos rasgos comparten todos estos mamíferos?"), options: [[L("Hair or fur, and milk from mammary glands", "Pelo y leche de las glándulas mamarias"), true, L("Those define mammals.", "Eso define a los mamíferos.")], [L("A pouch, and eggs with hard shells", "Una bolsa y huevos de cáscara dura"), false, L("Only some have those.", "Solo algunos.")], [L("Feathers, and hollow bones", "Plumas y huesos huecos"), false, L("Those are birds.", "Eso son las aves.")]] },
    { q: L("Many reptiles are endangered. Which action helps them most?", "Muchos reptiles están en peligro. ¿Qué ayuda más?"), options: [[L("Protecting the places where they live and nest", "Proteger los lugares donde viven y anidan"), true, L("Habitat protection is central to conservation.", "Proteger el hábitat es clave.")], [L("Collecting their eggs as souvenirs", "Recoger sus huevos de recuerdo"), false, L("That lowers their numbers.", "Eso reduce su número.")], [L("Building roads across nesting beaches", "Construir carreteras en playas de anidación"), false, L("That destroys nests.", "Eso destruye nidos.")]] },
  ], onDone: () => ctx.done(L("Monotremes, marsupials and placentals: three ways to raise a mammal.", "Monotremas, marsupiales y placentarios: tres formas de criar.")) }); };
  sorter(ctx, { items, bins: [["mono", L("Monotreme", "Monotrema")], ["mars", L("Marsupial", "Marsupial")], ["plac", L("Placental", "Placentario")]], onPlace: (it, k) => { if (st) put(k); }, onDone: ask });
  loadCredits(ctx.panel, items.map(i => i.id));
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "blueprint", tab: ["Body blueprint", "Plano del cuerpo"], brief: ["Scan this young animal for the three features of a chordate.", "Busca en este animal joven los tres rasgos de un cordado."], build: blueprint },
    { id: "water", tab: ["Water to land", "Del agua a la tierra"], brief: ["Make a fish breathe, then follow a frog from water to land.", "Haz respirar a un pez y sigue a una rana del agua a la tierra."], build: waterLand },
    { id: "heat", tab: ["Hot or cold", "Calor o frío"], brief: ["Change the weather and compare a lizard with a bird.", "Cambia el tiempo y compara un lagarto con un ave."], build: heat },
    { id: "nursery", tab: ["Mammal nursery", "Guardería de mamíferos"], brief: ["Move each real mammal to the nursery that fits it.", "Lleva cada mamífero real a su guardería."], build: nursery },
  ] });
}
