/* Curious Observer - See Think Wonder, evidence detective, spot the pattern, biology careers. */
import { T, C, L, mesh, std, glowSprite, noiseTex, canvasTex, rng, sfx, reduced, skyBackdrop, meadow } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, slider, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 24, 18), mat, x, y, z);
/* A big leaf drawn on a canvas, with chewed holes, veins and brown spots. */
function leafMesh(holes = true) {
  const tex = canvasTex(1024, 1024, x => {
    x.clearRect(0, 0, 1024, 1024);
    x.beginPath(); x.moveTo(512, 40); x.bezierCurveTo(980, 250, 930, 780, 512, 960); x.bezierCurveTo(94, 780, 44, 250, 512, 40); x.closePath();
    const g = x.createLinearGradient(150, 100, 870, 900); g.addColorStop(0, "#77c23f"); g.addColorStop(1, "#2f7d2a"); x.fillStyle = g; x.fill();
    x.strokeStyle = "#cfeaa0"; x.lineWidth = 12; x.beginPath(); x.moveTo(512, 70); x.lineTo(512, 1010); x.stroke(); x.lineWidth = 5;
    for (let i = 0; i < 6; i++) { const y = 220 + i * 115; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(512, y + 60); x.quadraticCurveTo(512 + s * 170, y + 20, 512 + s * (320 - i * 22), y - 60); x.stroke(); }); }
    [[300, 620, 26], [690, 700, 18], [650, 300, 14]].forEach(([a, b, r]) => { x.fillStyle = "#8a5a22"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = "#e0c04a"; x.lineWidth = 8; x.stroke(); });
    if (holes) { x.globalCompositeOperation = "destination-out"; [[735, 470, 60], [780, 440, 45], [760, 520, 38], [330, 340, 34]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); x.globalCompositeOperation = "source-over"; }
  });
  const geo = new T.PlaneGeometry(5, 5, 30, 30), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * .09 + Math.sin(y * 1.6) * .08); }
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .4, side: T.DoubleSide, roughness: .6 }));
}

/* ------------------------------------------------------ 1. see think wonder */
function stw(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.45, dist: 8, target: [0, 0, 0] }, limits: { minDist: 4, maxDist: 11 } });
  const spots = [["holes", V(1.15, .3, .3), L("Holes near one edge", "Agujeros cerca de un borde")], ["spot", V(-1, -.55, .25), L("A brown spot with a yellow ring", "Una mancha marrón con halo amarillo")], ["veins", V(0, .75, .2), L("Veins branching from a middle line", "Nervios que salen de una línea central")]];
  const found = ctx.store.found || (ctx.store.found = {});
  const card = el("div", "ls-card"), row = el("div", "ls-col"), box = el("div"); ctx.panel.append(card, row, box);
  let dots = {};
  if (st) {
    st.scene.background = new T.Color(C(0x10342c)); const lf = leafMesh(); st.scene.add(lf);
    spots.forEach(([k, p]) => { const d = glowSprite(0xffe066, .6); d.position.copy(p); st.scene.add(d); dots[k] = d; const hit = ball(.3, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), p.x, p.y, p.z); st.scene.add(hit); st.pickable(hit, () => see(k)); });
    st.onFrame.push((dt, t) => { Object.entries(dots).forEach(([k, d], i) => d.scale.setScalar(found[k] ? .25 : .6 + (reduced() ? 0 : Math.sin(t * 3 + i) * .15))); if (!reduced()) lf.rotation.y = Math.sin(t * .5) * .08; });
  }
  function see(k) { if (found[k]) return; found[k] = 1; ctx.save(); ctx.good(L("Seen: ", "Visto: ") + spots.find(s => s[0] === k)[2], 6, card); paint(); }
  spots.forEach(([k], i) => row.append(btn(L("Look closer: area ", "Mira de cerca: zona ") + (i + 1), () => see(k), "ls-opt")));
  let shown = false;
  function paint() {
    card.innerHTML = `<b>${L("SEE: what can you actually observe?", "VEO: ¿qué observas de verdad?")}</b>` + spots.map(([k, , t]) => `<span>${found[k] ? "✓ " + t : "○ ..."}</span>`).join("");
    if (spots.every(s => found[s[0]])) { row.hidden = true; sort(); }
  }
  function sort() {
    if (shown) return; shown = true;
    const items = [["a", L("“There are four holes in the leaf.”", "“La hoja tiene cuatro agujeros.”"), "see", L("You can count them: an observation.", "Se pueden contar: es una observación.")],
      ["b", L("“I think an insect has been eating it.”", "“Creo que un insecto se la ha estado comiendo.”"), "think", L("It is an explanation you suggest: a thought.", "Es una explicación que propones: un pensamiento.")],
      ["c", L("“I wonder whether it happens at night.”", "“Me pregunto si ocurre de noche.”"), "wonder", L("A question to investigate.", "Una pregunta para investigar.")],
      ["d", L("“The spot is brown with a yellow ring.”", "“La mancha es marrón con un halo amarillo.”"), "see", L("Colour and shape are observed.", "El color y la forma se observan.")],
      ["e", L("“Maybe the spot is a disease.”", "“Quizá la mancha es una enfermedad.”"), "think", L("“Maybe” shows it is an idea, not yet checked.", "“Quizá” muestra que es una idea sin comprobar.")],
      ["f", L("“Why are the holes near one edge?”", "“¿Por qué están los agujeros cerca de un borde?”"), "wonder", L("A question.", "Una pregunta.")]].map(([id, name, bin, why]) => ({ id, name, bin, why }));
    sorter(ctx, { items: shuffle(items), bins: [["see", L("I see", "Veo")], ["think", L("I think", "Pienso")], ["wonder", L("I wonder", "Me pregunto")]], onDone: () => ctx.done(L("First observe, then explain, then ask.", "Primero observa, luego explica y después pregunta.")) });
  }
  paint();
}

/* ------------------------------------------------------------ 2. detective */
function detective(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: .95, dist: 9, target: [0, 0, 0] }, limits: { minDist: 5, maxDist: 13 } });
  const clues = [["holes", L("Ragged holes in the lettuce", "Agujeros irregulares en la lechuga")], ["trail", L("A shiny, sticky trail on the soil", "Un rastro brillante y pegajoso en el suelo")], ["night", L("Night camera photo: a snail on the leaf at 2 a.m.", "Cámara nocturna: un caracol en la hoja a las 2:00")]];
  const got = ctx.store.clues || (ctx.store.clues = {});
  if (st) {
    skyBackdrop(st); meadow(st, 40);
    st.scene.add(mesh(new T.CylinderGeometry(3.4, 3.6, .3, 40), std(0x6b4528, 1, 0, { map: noiseTex("#6b4528", .4, 2500, [3, 3]) }), 0, .1, 0));
    const lettuce = new T.Group(); for (let i = 0; i < 14; i++) { const l = leafMesh(i < 5); l.scale.setScalar(.38); const a = i * 2.4; l.position.set(Math.cos(a) * .55, .75 + (i % 3) * .14, Math.sin(a) * .55); l.rotation.set(-1.1, -a + 1.57, 0, "YXZ"); lettuce.add(l); } lettuce.position.x = -1; st.scene.add(lettuce);
    const trail = new T.Group(); for (let i = 0; i < 26; i++) { const s = glowSprite(0xdfffff, .3); s.position.set(-.2 + i * .11, .33, .5 + Math.sin(i * .5) * .35); trail.add(s); } st.scene.add(trail);
    const cam = new T.Group(); cam.add(mesh(new T.CylinderGeometry(.07, .07, 1.4, 12), std(0x444a52, .5), 0, .8, 0), mesh(new T.BoxGeometry(.8, .5, .45), std(0x22272e, .4), 0, 1.65, 0), mesh(new T.CylinderGeometry(.16, .16, .2, 20), std(0x6ee7ff, .1, .6), 0, 1.65, .3).rotateX(Math.PI / 2)); cam.position.set(2, .1, -1.4); cam.rotation.y = -.6; st.scene.add(cam);
    [["holes", lettuce], ["trail", trail], ["night", cam]].forEach(([k, o]) => st.pickable(o, () => take(k)));
    ctx.label(lettuce, L("Lettuce", "Lechuga"), 1.8); ctx.label(cam, L("Night camera", "Cámara nocturna"), 2.3);
    st.onFrame.push((dt, t) => { if (!reduced()) trail.children.forEach((s, i) => s.material.opacity = .45 + Math.sin(t * 4 - i * .4) * .4); });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-col"), photo = el("div"); ctx.panel.append(card, row, photo);
  photo.innerHTML = `<img src="photos/snail.jpg" alt="${L("Night camera: a real snail on a leaf", "Cámara nocturna: un caracol real en una hoja")}" style="width:100%;max-height:170px;object-fit:cover;border-radius:10px">`; loadCredits(photo, ["snail"]);
  function take(k) { if (got[k]) return; got[k] = 1; ctx.save(); ctx.good(L("Evidence logged: ", "Prueba anotada: ") + clues.find(c => c[0] === k)[1], 6, card); paint(); }
  [["holes", L("Inspect the lettuce", "Inspeccionar la lechuga")], ["trail", L("Inspect the ground", "Inspeccionar el suelo")], ["night", L("Check the night camera", "Revisar la cámara")]].forEach(([k, label]) => row.append(btn(label, () => take(k), "ls-opt")));
  let shown = false;
  function paint() {
    card.innerHTML = `<b>${L("Who is eating the lettuce?", "¿Quién se come la lechuga?")}</b>` + clues.map(([k, t]) => `<span>${got[k] ? "✓ " + t : "○ " + L("evidence not collected", "prueba sin recoger")}</span>`).join("");
    photo.hidden = !got.night;
    if (clues.every(c => got[c[0]])) { row.hidden = true; judge(); }
  }
  function judge() {
    if (shown) return; shown = true;
    quizQueue(ctx, { key: "dq", steps: [
      { q: L("Which claim is backed by the evidence?", "¿Qué afirmación está respaldada por las pruebas?"), options: [[L("A snail has been feeding on the lettuce", "Un caracol ha estado comiendo la lechuga"), true, L("Trail, holes and photo all agree.", "Rastro, agujeros y foto coinciden.")], [L("Birds ate it, because birds like gardens", "Fueron aves, porque les gustan los huertos"), false, L("Nothing collected points to birds.", "Ninguna prueba apunta a aves.")], [L("Rain made the holes, because it rained once", "La lluvia hizo los agujeros porque llovió una vez"), false, L("Rain leaves no sticky trail.", "La lluvia no deja rastro pegajoso.")]] },
      { q: L("Which of these is empirical evidence?", "¿Cuál es una prueba empírica?"), options: [[L("A photo taken by the night camera", "Una foto de la cámara nocturna"), true, L("Empirical means it comes from observing or measuring.", "Empírico significa que viene de observar o medir.")], [L("A neighbour's feeling that it was slugs", "La corazonada de un vecino de que fueron babosas"), false, L("A feeling is not an observation.", "Una corazonada no es observación.")], [L("A saying that gardens always lose leaves", "El dicho de que los huertos siempre pierden hojas"), false, L("Sayings are not data.", "Los dichos no son datos.")]] },
    ], onDone: () => ctx.done(L("A good conclusion rests on evidence you observed.", "Una buena conclusión se basa en pruebas observadas.")) });
    if (ctx.store.dq >= 2) ctx.done(L("A good conclusion rests on evidence you observed.", "Una buena conclusión se basa en pruebas observadas."));
  }
  paint();
}

/* -------------------------------------------------------------- 3. pattern */
function pattern(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.3, dist: 10, target: [0, 1.2, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const hs = [3, 6, 9, 12, 15], s = ctx.store; s.n = s.n || 0;
  const plants = [];
  if (st) {
    skyBackdrop(st); meadow(st, 30);
    hs.forEach((h, i) => {
      const g = new T.Group(); g.position.x = (i - 2) * 1.6; g.add(mesh(new T.CylinderGeometry(.45, .34, .6, 24), std(0xb5613a, .8), 0, .3, 0));
      const sh = new T.Group(); sh.position.y = .6; const H = h * .2; sh.add(mesh(new T.CylinderGeometry(.06, .08, H, 10), std(0x4ea03a, .7), 0, H / 2, 0));
      for (let k = 1; k <= i + 2; k++) { const lf = ball(.2, std(0x3f9e36, .65), (k % 2 ? .24 : -.24), H * k / (i + 3), 0); lf.scale.set(1.4, .25, .8); sh.add(lf); }
      sh.scale.y = .001; g.add(sh); st.scene.add(g); plants.push({ g, sh, h });
    });
  }
  const card = el("div", "ls-card"), table = el("p", "ls-note"); ctx.panel.append(card);
  let asked = false;
  const paint = () => {
    card.innerHTML = `<b>${L("Measure the same bean plant each week", "Mide la misma planta de judía cada semana")}</b><span>${L("Week", "Semana")}: ${s.n} / 4</span>`;
    table.textContent = hs.slice(0, s.n).map((h, i) => `${L("Week", "Semana")} ${i + 1}: ${h} cm`).join("  ·  ");
    if (st) { plants.forEach((p, i) => { p.g.visible = i < s.n || i === s.n; if (i < s.n) st.tween(p.sh.scale, { y: 1 }, .7); }); ctx.unlabel(); plants.slice(0, s.n).forEach(p => ctx.label(p.g, p.h + " cm", .6 + p.h * .2 + .5)); }
    if (s.n >= 4) ask();
  };
  const b = btn(L("Measure next week", "Medir la semana siguiente"), x => { if (s.n >= 4) return; s.n++; ctx.save(); sfx("pop"); paint(); if (s.n >= 4) x.disabled = true; }, "ls-btn");
  ctx.panel.append(b, table);
  function ask() {
    if (asked) return; asked = true; b.disabled = true;
    quizQueue(ctx, { key: "pq", steps: [
      { q: L("Look at your four readings. What is the pattern?", "Mira tus cuatro medidas. ¿Cuál es el patrón?"), options: [[L("It grows 3 cm each week", "Crece 3 cm cada semana"), true, L("3, 6, 9, 12.", "3, 6, 9, 12.")], [L("It doubles in height every week", "Duplica su altura cada semana"), false, L("From 6 to 9 is not double.", "De 6 a 9 no es el doble.")], [L("It grows only in even weeks", "Solo crece en semanas pares"), false, L("It grew every week.", "Creció todas las semanas.")]] },
      { q: L("Use the pattern. What do you predict for week 5?", "Usa el patrón. ¿Qué predices para la semana 5?"), options: [["15 cm", true, L("A prediction from a pattern. Watch it check out.", "Predicción a partir de un patrón. Compruébala.")], ["24 cm", false, L("That would be doubling.", "Eso sería duplicar.")], ["13 cm", false, L("Add the usual step.", "Suma el paso habitual.")]] },
    ], onRight: i => { if (i === 1 && st) { plants[4].g.visible = true; st.tween(plants[4].sh.scale, { y: 1 }, 1); ctx.label(plants[4].g, "15 cm", 4.1); st.burst(V(3.2, 3.6, 0), 0x7dffb4, 40); } }, onDone: () => ctx.done(L("Scientists look for patterns, then use them to predict and test.", "La ciencia busca patrones y los usa para predecir y comprobar.")) });
    if (s.pq >= 2) ctx.done(L("Scientists look for patterns, then use them to predict and test.", "La ciencia busca patrones y los usa para predecir y comprobar."));
  }
  paint();
}

/* -------------------------------------------------------------- 4. careers */
function careers(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.15, dist: 11, target: [0, .5, 0] }, limits: { minDist: 7, maxDist: 15 } });
  const jobs = [["marine", L("Marine biologist", "Biólogo marino"), 0x2f8fc4], ["gene", L("Geneticist", "Genetista"), 0x8a63e6], ["zoo", L("Zoologist", "Zoólogo"), 0xd9822b], ["doc", L("Medical doctor", "Médico"), 0xd94a4a], ["eco", L("Ecologist", "Ecólogo"), 0x3f9e36]];
  const posts = {};
  if (st) {
    skyBackdrop(st); meadow(st, 40);
    jobs.forEach(([k, name, c], i) => { const g = new T.Group(); g.position.set((i - 2) * 1.7, 0, Math.abs(i - 2) * .7); g.add(mesh(new T.CylinderGeometry(.75, .85, .5, 32), std(c, .6), 0, .25, 0)); const orb = ball(.34, new T.MeshPhysicalMaterial({ color: C(c), clearcoat: 1, roughness: .15 }), 0, 1.2, 0); g.add(orb); g.userData.orb = orb; g.userData.n = 0; st.scene.add(g); posts[k] = g; ctx.label(g, name, 1.9 + (i % 2) * .45); });
    st.onFrame.push((dt, t) => { if (!reduced()) Object.values(posts).forEach((g, i) => g.userData.orb.position.y = 1.2 + Math.sin(t * 2 + i) * .12); });
  }
  const items = [["whale", L("A humpback whale's songs need recording.", "Hay que grabar el canto de una ballena jorobada."), "marine", L("Life in the sea: marine biologist.", "Vida en el mar: biólogo marino.")],
    ["dna", L("A family wants to know how a trait is inherited.", "Una familia quiere saber cómo se hereda un rasgo."), "gene", L("Genes and inheritance: geneticist.", "Genes y herencia: genetista.")],
    ["gorilla", L("How do gorillas behave in their group?", "¿Cómo se comportan los gorilas en su grupo?"), "zoo", L("Animals and their behaviour: zoologist.", "Animales y su conducta: zoólogo.")],
    ["stethoscope", L("A child has a cough and a fever.", "Un niño tiene tos y fiebre."), "doc", L("Human health: medical doctor.", "Salud humana: médico.")],
    ["wetland", L("Frogs are vanishing from a wetland.", "Las ranas desaparecen de un humedal."), "eco", L("Living things and their environment: ecologist.", "Seres vivos y su entorno: ecólogo.")]].map(([id, name, bin, why]) => ({ id, name, bin, why, img: `photos/${id}.jpg` }));
  sorter(ctx, { items, bins: jobs.map(([k, n]) => [k, n]), onPlace: (it, k) => { if (st) st.burst(V(posts[k].position.x, 1.3, posts[k].position.z), 0xffd75e, 30); }, onDone: () => ctx.done(L("Biology has many careers, each asking different questions.", "La biología tiene muchas profesiones y cada una hace preguntas distintas.")) });
  loadCredits(ctx.panel, items.map(i => i.id));
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "observe", tab: ["See, think, wonder", "Veo, pienso, me pregunto"], brief: ["Find what this leaf can tell you, then separate seeing from guessing.", "Descubre qué cuenta esta hoja y separa lo que ves de lo que supones."], build: stw },
    { id: "evidence", tab: ["Evidence detective", "Detective de pruebas"], brief: ["Something is eating the garden. Collect evidence before you decide.", "Algo se come el huerto. Recoge pruebas antes de decidir."], build: detective },
    { id: "pattern", tab: ["Spot the pattern", "Encuentra el patrón"], brief: ["Measure, find the pattern, predict and check.", "Mide, encuentra el patrón, predice y comprueba."], build: pattern },
    { id: "careers", tab: ["Who would solve it?", "¿Quién lo resuelve?"], brief: ["Send each real problem to the scientist who studies it.", "Envía cada problema real al científico que lo estudia."], build: careers },
  ] });
}
