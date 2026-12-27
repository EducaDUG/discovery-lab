/* Gene Engineers - gene to protein, insulin from bacteria, fixing a DNA letter, weighing up gene technology. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const gel = (c, o = .5) => new T.MeshPhysicalMaterial({ color: C(c), roughness: .12, clearcoat: 1, transparent: true, opacity: o, depthWrite: false });
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 28, 20), mat, x, y, z, false);
const tube = (pts, r, mat, closed = false) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), 90, r, 10, closed), mat);
const BASE = { A: 0x55d68a, T: 0xff8a5c, C: 0x58b4ff, G: 0xffd23f };
const PAIR = { A: "T", T: "A", C: "G", G: "C" };

function dark(st, col) {
  st.scene.background = new T.Color(C(col)); st.scene.fog = new T.Fog(C(col), 10, 28);
  const d = []; for (let i = 0; i < 90; i++) { const s = glowSprite(0x9fd8ff, .05 + Math.random() * .1); s.position.set((Math.random() - .5) * 16, (Math.random() - .5) * 10, -2 - Math.random() * 6); st.scene.add(s); d.push(s); }
  st.onFrame.push(dt => { if (!reduced()) d.forEach((s, i) => { s.position.y += dt * .06 * (i % 3 + 1); if (s.position.y > 5) s.position.y = -5; }); });
}
/* a double helix; genes are coloured stretches of the backbone */
function helix(n, geneFrom, geneTo) {
  const g = new T.Group(), rungs = [];
  const p = (i, off) => V((i - n / 2) * .28, Math.cos(i * .55 + off) * .8, Math.sin(i * .55 + off) * .8);
  [0, Math.PI].forEach(off => g.add(tube(Array.from({ length: n }, (_, i) => p(i, off)), .07, std(0xbfd7ff, .35))));
  const seq = "ACGTGCATCGGATACCGTACGATGCAAGTC";
  for (let i = 0; i < n; i++) {
    const a = p(i, 0), b = p(i, Math.PI), k = seq[i % seq.length], rung = new T.Group();
    [[a, k], [b, PAIR[k]]].forEach(([end, key]) => {
      const mid = a.clone().add(b).multiplyScalar(.5), d = end.clone().sub(mid);
      const m = mesh(new T.CylinderGeometry(.055, .055, d.length(), 8), std(BASE[key], .4), 0, 0, 0, false);
      m.position.copy(mid).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); rung.add(m);
    });
    rung.userData.gene = i >= geneFrom && i <= geneTo; g.add(rung); rungs.push(rung);
  }
  g.userData.rungs = rungs;
  return g;
}

/* ----------------------------------------------------- 1. gene to protein */
function code(ctx) {
  const st = ctx.stage3d({ cam: { theta: .2, phi: 1.45, dist: 10, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 16 } });
  const s = ctx.store; s.step = s.step || 0;
  let dna, chain, aa = [];
  if (st) {
    dark(st, 0x10172e); dna = helix(30, 11, 18); st.scene.add(dna);
    chain = new T.Group(); chain.position.y = -2.3; st.scene.add(chain);
    const cols = [0xff6fa5, 0x7dffb4, 0xffd23f, 0x58b4ff, 0xc79bff, 0xff8a5c, 0x7dffb4, 0xff6fa5];
    cols.forEach((c, i) => { const b = ball(.28, std(c, .35), (i - 3.5) * .52, Math.sin(i * 1.3) * .25, 0); b.scale.setScalar(.001); chain.add(b); aa.push(b); });
    st.onFrame.push((dt, t) => { if (!reduced()) { dna.rotation.x = t * .25; chain.rotation.y = Math.sin(t * .7) * .25; } });
  }
  const light = () => { if (!st) return; dna.userData.rungs.forEach(r => { if (r.userData.gene) st.tween(r.scale, s.step >= 1 ? { x: 1, y: 1.35, z: 1.35 } : { x: 1, y: 1, z: 1 }, .6); }); };
  const build = () => { if (st) ctx.label(chain, L("Protein chain", "Cadena de proteína"), -.7); if (st) aa.forEach((b, i) => st.tween(b.scale, { x: 1, y: 1, z: 1 }, .5, { delay: reduced() ? 0 : i * .18 })); };
  light(); if (s.step >= 2) build();
  quizQueue(ctx, { key: "step", steps: [
    { q: L("Which part of this long DNA molecule carries one instruction?", "¿Qué parte de esta larga molécula de ADN lleva una instrucción?"), options: [[L("A gene", "Un gen"), true, L("A gene is one stretch of DNA with one instruction. It is glowing now.", "Un gen es un tramo de ADN con una instrucción. Ahora brilla.")], [L("The whole cell", "La célula entera"), false, L("The cell holds the DNA. Look for a smaller part.", "La célula contiene el ADN. Busca algo más pequeño.")], [L("A protein", "Una proteína"), false, L("Proteins are built from the instructions.", "Las proteínas se fabrican con las instrucciones.")]] },
    { q: L("The cell reads the gene. What does it build?", "La célula lee el gen. ¿Qué fabrica?"), options: [[L("Another cell wall", "Otra pared celular"), false, L("A gene's instructions are mostly for making one kind of molecule.", "Un gen suele indicar cómo hacer un tipo de molécula.")], [L("A protein", "Una proteína"), true, L("The protein chain is built piece by piece.", "La cadena de proteína se construye pieza a pieza.")], [L("A chromosome", "Un cromosoma"), false, L("Chromosomes are packaged DNA.", "Los cromosomas son ADN empaquetado.")]] },
    { q: L("Insulin is a protein. What would a cell need in order to make it?", "La insulina es una proteína. ¿Qué necesita una célula para fabricarla?"), options: [[L("The insulin gene", "El gen de la insulina"), true, L("Give a cell the gene and it can make the protein. That is the big idea.", "Dale el gen a una célula y podrá fabricar la proteína. Esa es la gran idea.")], [L("A sugar lump", "Un terrón de azúcar"), false, L("Sugar is food, not an instruction.", "El azúcar es alimento, no una instrucción.")], [L("A second nucleus", "Un segundo núcleo"), false, L("Think: which instruction?", "Piensa: ¿qué instrucción?")]] }
  ], onRight: i => { light(); if (i === 1) build(); }, onDone: () => ctx.done(L("DNA holds genes, and a gene holds the instructions for a protein.", "El ADN contiene genes, y un gen guarda las instrucciones de una proteína.")) });
}

/* -------------------------------------------------- 2. insulin factory */
function insulin(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.35, dist: 9.5, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 16 } });
  const s = ctx.store; s.step = s.step || 0;
  const ring = (r, mat) => tube(Array.from({ length: 24 }, (_, i) => V(Math.cos(i / 24 * 6.283) * r, Math.sin(i / 24 * 6.283) * r, 0)), .09, mat, true);
  let bact, plasmid, gene, tank, clones, drops;
  const bacterium = () => { const g = new T.Group(); const c = ball(1.5, gel(0x55d68a, .35)); c.scale.set(1.5, 1, 1); g.add(c); return g; };
  if (st) {
    dark(st, 0x0c2a22);
    bact = bacterium(); bact.position.x = 1.4; st.scene.add(bact);
    plasmid = ring(.75, std(0x58b4ff, .4)); plasmid.position.set(1.4, 0, 0); st.scene.add(plasmid);
    gene = tube([V(-.55, 0, 0), V(-.2, .18, 0), V(.2, -.18, 0), V(.55, 0, 0)], .13, std(0xff6fa5, .35)); gene.position.set(-1.9, 1.4, 0); st.scene.add(gene);
    clones = new T.Group(); st.scene.add(clones); drops = new T.Group(); st.scene.add(drops);
    ctx.label(gene, L("Insulin gene", "Gen de la insulina"), .7); ctx.label(plasmid, L("Ring of bacterial DNA", "Anillo de ADN bacteriano"), -1.2);
    st.onFrame.push((dt, t) => { if (!reduced()) { plasmid.rotation.z = s.step >= 2 ? 0 : t * .5; clones.children.forEach((c, i) => c.position.y += Math.sin(t * 2 + i) * .002); drops.children.forEach((d, i) => { d.position.y += dt * .5; if (d.position.y > 3.4) d.position.y = -3; }); } });
  }
  const pose = () => {
    if (!st) return;
    if (s.step >= 2) st.tween(gene.position, { x: 1.4, y: .75 }, 1); else if (s.step >= 1) st.tween(gene.position, { x: -1.5, y: 0 }, .7);
    if (s.step >= 3 && !clones.children.length) {
      [[-2.6, 1.5], [-2.8, -1.4], [-.6, -2.2], [-.4, 2.2], [3.9, 1.9], [4, -1.8]].forEach(([x, y]) => { const c = bacterium(); c.scale.setScalar(.001); c.position.set(x, y, -.6); const r = ring(.6, std(0x58b4ff, .4)); c.add(r, ball(.17, std(0xff6fa5, .3), 0, .6, 0)); clones.add(c); st.tween(c.scale, { x: .5, y: .5, z: .5 }, .7, { delay: reduced() ? 0 : clones.children.length * .15 }); });
      st.flyTo({ dist: 11.5 });
    }
    if (s.step >= 4 && !drops.children.length) for (let i = 0; i < 46; i++) { const d = ball(.09, std(0xffd23f, .3, 0, { emissive: C(0x6b4a00) })); d.position.set((Math.random() - .5) * 8, (Math.random() - .5) * 6, (Math.random() - .5) * 2); drops.add(d); }
  };
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ph = el("div", "ls-photos"); ctx.panel.append(card, row, ph);
  const steps = [L("Cut out the human insulin gene", "Recortar el gen humano de la insulina"), L("Paste it into the ring of bacterial DNA", "Pegarlo en el anillo de ADN bacteriano"), L("Let the bacteria multiply in a warm tank", "Dejar que las bacterias se multipliquen en un tanque templado"), L("Collect and purify the insulin", "Recoger y purificar la insulina")];
  const why = [L("Molecular scissors cut the DNA at exactly the right places.", "Unas tijeras moleculares cortan el ADN justo donde toca."), L("The bacterium now carries a human instruction.", "La bacteria lleva ahora una instrucción humana."), L("Every new bacterium copies the gene too: millions of tiny factories.", "Cada bacteria nueva copia también el gen: millones de fábricas diminutas."), L("Purified insulin helps many people with diabetes every day.", "La insulina purificada ayuda a diario a muchas personas con diabetes.")];
  const finish = () => ctx.done(L("A gene moved into bacteria turns them into insulin factories.", "Un gen trasladado a bacterias las convierte en fábricas de insulina."));
  const paint = () => { card.innerHTML = s.step < 4 ? `<b>${L("Build an insulin factory", "Monta una fábrica de insulina")}</b><small>${s.step + 1} / 4</small><span>${L("What comes next?", "¿Qué va ahora?")}</span>` : `<b>${L("Factory running!", "¡Fábrica en marcha!")}</b><span>${L("Gold dots are insulin.", "Los puntos dorados son insulina.")}</span>`; };
  shuffle([0, 1, 2, 3]).forEach(i => { const b = btn(steps[i], () => {
    if (i !== s.step) { ctx.say(L("Not yet. What has to happen before that?", "Todavía no. ¿Qué tiene que pasar antes?"), false); shake(b); return; }
    s.step++; ctx.save(); b.disabled = true; sfx("pop"); pose(); paint(); ctx.good(why[i], 8, b);
    if (s.step === 4) finish();
  }, "ls-opt"); b.disabled = i < s.step; row.append(b); });
  ["insulin", "ecoli"].forEach(k => ph.insertAdjacentHTML("beforeend", `<img src="photos/${k}.jpg" alt="${k === "insulin" ? L("Insulin pen", "Pluma de insulina") : L("Bacteria under an electron microscope", "Bacterias al microscopio electrónico")}">`));
  loadCredits(ctx.panel, ["insulin", "ecoli"]);
  paint(); pose(); if (s.step >= 4) finish();
}

/* ----------------------------------------------- 3. fix a DNA letter */
function edit(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.5, dist: 10, target: [0, -.2, 0] }, limits: { minDist: 7, maxDist: 16 } });
  const s = ctx.store; s.fixed = s.fixed || false;
  const RIGHT = "CCTGAGGAG", BAD = 4; /* position of the faulty letter: GAG became GTG */
  let cells = [], sickle = [], round = [];
  if (st) {
    dark(st, 0x33101a);
    for (let i = 0; i < 9; i++) {
      const g = new T.Group(); g.position.set((i % 3 - 1) * 3.2 + (Math.floor(i / 3) - 1) * .7, (Math.floor(i / 3) - 1) * 1.7 - .2, -(i % 2) * .8);
      const d = new T.Group(), rim = mesh(new T.TorusGeometry(.55, .26, 18, 40), std(0xd9363e, .4)), mid = mesh(new T.CylinderGeometry(.5, .5, .14, 36), std(0xb3252d, .5)); mid.rotation.x = Math.PI / 2; d.add(rim, mid);
      const pts = Array.from({ length: 12 }, (_, k) => { const a = -1.25 + k / 11 * 2.5; return V(Math.sin(a) * .95, Math.cos(a) * .95 - .7, 0); });
      const banana = tube(pts, .26, std(0xa51f33, .45));
      /* pinch the ends to a point, like a real sickle cell */
      const pos = banana.geometry.attributes.position, curve = banana.geometry.parameters.path, ringN = 11, c = new T.Vector3(), v = new T.Vector3();
      for (let i = 0; i < pos.count; i++) { const u = Math.floor(i / ringN) / 90; curve.getPointAt(u, c); v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(.08 + .92 * Math.sin(Math.PI * u)).add(c); pos.setXYZ(i, v.x, v.y, v.z); }
      g.add(d, banana); g.rotation.z = i * .7; st.scene.add(g); cells.push(g); round.push(d); sickle.push(banana);
    }
    st.onFrame.push((dt, t) => { if (!reduced()) cells.forEach((c, i) => { c.rotation.x = Math.sin(t * .8 + i) * .5; c.position.x += dt * (s.fixed ? .55 : .08); if (c.position.x > 6) c.position.x = -6; }); });
  }
  const pose = () => { if (st) cells.forEach((c, i) => { round[i].visible = s.fixed; sickle[i].visible = !s.fixed; if (s.fixed) st.burst(c.position, 0xff9aa2, 8, 1.2, .07); }); };
  const card = el("div", "ls-card"), seq = el("div", "ls-row"), note = el("div", "ls-card"), ph = el("div", "ls-photos"), after = el("div"); ctx.panel.append(card, seq, note, ph, after);
  card.innerHTML = `<b>${L("Find the faulty letter", "Encuentra la letra errónea")}</b><span>${L("A healthy gene reads", "Un gen sano dice")}</span><b style="letter-spacing:.18em">CCT · GAG · GAG</b><span>${L("Tap the letter that is different in this patient's gene.", "Toca la letra distinta en el gen de este paciente.")}</span>`;
  const letters = RIGHT.split("");
  const paintSeq = () => { seq.innerHTML = ""; letters.forEach((k, i) => { const shown = i === BAD && !s.fixed ? "T" : k; const b = btn(shown, () => {
      if (s.fixed) return;
      if (i !== BAD) { shake(b); ctx.say(L("That letter matches the healthy gene. Compare one by one.", "Esa letra coincide con el gen sano. Compara una a una."), false); return; }
      s.fixed = true; ctx.save(); paintSeq(); pose(); ctx.good(L("Scissors found it and T became A. The red cells turn round and flow again.", "Las tijeras la encontraron y la T pasó a ser A. Los glóbulos rojos vuelven a ser redondos y fluyen."), 12, b); afterFix();
    }, "ls-bin"); Object.assign(b.style, { flex: "1 1 0", minWidth: "0", padding: ".5em 0" }); b.setAttribute("aria-label", L("Letter ", "Letra ") + (i + 1) + ": " + shown); seq.append(b); if (i % 3 === 2 && i < 8) seq.append(el("span", "", "·")); }); seq.style.flexWrap = "nowrap"; seq.style.gap = "3px"; };
  const afterFix = () => {
    note.innerHTML = `<span>${L("This is a simplified model. Real gene-editing treatments edit a patient's blood stem cells; one approved treatment switches on a backup form of haemoglobin.", "Es un modelo simplificado. Los tratamientos reales editan las células madre de la sangre del paciente; uno aprobado activa una hemoglobina de reserva.")}</span>`; note.hidden = false;
    quizQueue(ctx, { key: "eq", steps: [{ q: L("What does the CRISPR tool do in this model?", "¿Qué hace la herramienta CRISPR en este modelo?"), options: [[L("Cuts DNA at a chosen place so it can be changed", "Corta el ADN en un punto elegido para cambiarlo"), true, L("It works like very precise molecular scissors.", "Funciona como unas tijeras moleculares muy precisas.")], [L("Washes the faulty cells out of the blood", "Elimina de la sangre las células defectuosas"), false, L("It acts on DNA, not by filtering blood.", "Actúa sobre el ADN, no filtrando la sangre.")], [L("Adds extra chromosomes to every red cell", "Añade cromosomas a cada glóbulo rojo"), false, L("Think about scissors.", "Piensa en unas tijeras.")]] }],
      onDone: () => ctx.done(L("One letter can change a protein, and gene editing can target it.", "Una letra puede cambiar una proteína, y la edición genética puede apuntar a ella.")) });
    if (ctx.store.eq >= 1) ctx.done(L("One letter can change a protein, and gene editing can target it.", "Una letra puede cambiar una proteína, y la edición genética puede apuntar a ella."));
  };
  note.hidden = true;
  ["sickle"].forEach(k => ph.insertAdjacentHTML("beforeend", `<img src="photos/${k}.jpg" alt="${L("Real blood with sickle-shaped cells", "Sangre real con células en forma de hoz")}">`));
  loadCredits(ph.parentNode, ["sickle"]);
  paintSeq(); pose(); if (s.fixed) afterFix();
}

/* --------------------------------------- 4. golden rice and the debate */
function rice(ctx) {
  const st = ctx.stage3d({ cam: { theta: .4, phi: 1.15, dist: 9, target: [0, .4, 0] }, limits: { minDist: 6, maxDist: 15 } });
  const s = ctx.store; s.gold = s.gold || false;
  const grains = []; let paddy;
  if (st) {
    st.scene.background = new T.Color(C(0x8fc7e8)); st.scene.fog = new T.Fog(C(0x8fc7e8), 12, 30);
    paddy = new T.Group(); st.scene.add(paddy);
    paddy.add(mesh(new T.CylinderGeometry(4.2, 4.4, .5, 48), std(0x5a3d22, .9), 0, -1.25, 0), mesh(new T.CylinderGeometry(4, 4, .06, 48), gel(0x4f93a8, .6), 0, -.95, 0, false));
    const stemMat = std(0x4f9b3f, .7);
    for (let p = 0; p < 24; p++) {
      const g = new T.Group(), a = p * 2.4, r = .5 + Math.sqrt(p / 24) * 3; g.position.set(Math.cos(a) * r, -1, Math.sin(a) * r);
      for (let k = 0; k < 4; k++) {
        const lean = (k - 1.5) * .22, h = 1.5 + (k % 2) * .4, pts = [V(0, 0, 0), V(lean * .6, h * .7, 0), V(lean * 1.8, h, 0)];
        g.add(tube(pts, .025, stemMat));
        for (let j = 0; j < 4; j++) { const gr = ball(.07, std(0xf2efe2, .5)); gr.position.set(lean * (1.8 - j * .2), h - j * .11, (j % 2 - .5) * .1); gr.scale.y = 1.7; g.add(gr); grains.push(gr); }
      }
      g.rotation.y = a; paddy.add(g);
    }
    st.onFrame.push((dt, t) => { if (!reduced()) paddy.children.forEach((g, i) => { if (i > 1) g.rotation.z = Math.sin(t * 1.3 + i) * .05; }); });
  }
  const colour = () => { if (st && s.gold) grains.forEach(g => g.material.color.copy(C(0xffb300))); };
  const card = el("div", "ls-card"), row = el("div", "ls-col"), ph = el("div", "ls-photos"), sortBox = el("div"); ctx.panel.append(card, row, ph, sortBox);
  ph.insertAdjacentHTML("beforeend", `<img src="photos/rice.jpg" alt="${L("Golden Rice grains beside white rice", "Granos de arroz dorado junto a arroz blanco")}">`);
  const startSort = () => {
    card.innerHTML = `<b>${L("Benefit or concern?", "¿Ventaja o preocupación?")}</b><span>${L("Scientists and communities weigh both.", "La ciencia y la sociedad sopesan ambas.")}</span>`; row.hidden = true;
    const panel = el("div"); sortBox.append(panel);
    sorter(Object.assign(Object.create(ctx), { panel }), { key: "weigh", bins: [["pro", L("Benefit", "Ventaja")], ["con", L("Concern", "Preocupación")]], items: [
      { id: "v", bin: "pro", name: L("Rice that helps people get vitamin A", "Arroz que ayuda a obtener vitamina A"), why: L("A benefit: too little vitamin A can damage sight.", "Una ventaja: la falta de vitamina A daña la vista.") },
      { id: "i", bin: "pro", name: L("Crops that resist insects, so less spraying", "Cultivos resistentes a insectos, con menos fumigación"), why: L("A benefit for farmers and for wildlife near fields.", "Una ventaja para agricultores y fauna cercana.") },
      { id: "w", bin: "con", name: L("New genes might spread to wild plants", "Los genes nuevos podrían pasar a plantas silvestres"), why: L("A concern scientists test and monitor.", "Una preocupación que se estudia y vigila.") },
      { id: "c", bin: "con", name: L("A few companies may control the seeds", "Pocas empresas podrían controlar las semillas"), why: L("A concern about fairness and cost.", "Una preocupación sobre justicia y coste.") },
      { id: "m", bin: "pro", name: L("Bacteria that make medicine at large scale", "Bacterias que fabrican medicinas a gran escala"), why: L("A benefit: insulin is made like this.", "Una ventaja: así se produce la insulina.") },
      { id: "e", bin: "con", name: L("Changing genes that children would inherit", "Cambiar genes que heredarían los hijos"), why: L("A serious ethical concern, tightly restricted.", "Una grave preocupación ética, muy restringida.") }
    ], onDone: () => ctx.done(L("Gene technology can help a lot, and it also needs careful rules.", "La tecnología genética puede ayudar mucho y necesita normas cuidadosas.")) });
  };
  if (s.gold) { colour(); startSort(); return; }
  card.innerHTML = `<b>${L("White rice has almost no beta-carotene", "El arroz blanco casi no tiene betacaroteno")}</b><span>${L("Which change would help?", "¿Qué cambio ayudaría?")}</span>`;
  shuffle([[L("Add genes so the grain makes beta-carotene", "Añadir genes para que el grano fabrique betacaroteno"), true], [L("Paint the harvested grains orange", "Pintar de naranja los granos cosechados"), false], [L("Remove the plant's genes for leaves", "Quitar los genes de las hojas"), false]]).forEach(([label, ok]) => { const b = btn(label, () => {
    if (!ok) { shake(b); b.disabled = true; ctx.say(L("That would not give the grain a new ability. Think about instructions.", "Así el grano no gana ninguna capacidad. Piensa en instrucciones."), false); return; }
    s.gold = true; ctx.save(); colour(); if (st) st.burst(V(0, 1, 0), 0xffc21a, 60); ctx.good(L("Golden Rice: the body turns its beta-carotene into vitamin A.", "Arroz dorado: el cuerpo convierte su betacaroteno en vitamina A."), 10, b); startSort();
  }, "ls-opt"); row.append(b); });
  loadCredits(ph.parentNode, ["rice"]);
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "code", tab: ["Gene to protein", "Del gen a la proteína"], brief: ["Zoom in on DNA and find what a gene is for.", "Acércate al ADN y descubre para qué sirve un gen."], build: code },
    { id: "insulin", tab: ["Insulin factory", "Fábrica de insulina"], brief: ["Give bacteria a human gene and put them to work.", "Da un gen humano a las bacterias y ponlas a trabajar."], build: insulin },
    { id: "edit", tab: ["Fix a letter", "Corrige una letra"], brief: ["One wrong DNA letter bends red blood cells. Repair it.", "Una letra errónea del ADN deforma los glóbulos rojos. Arréglala."], build: edit },
    { id: "rice", tab: ["Golden Rice", "Arroz dorado"], brief: ["Improve a crop, then weigh up gene technology.", "Mejora un cultivo y valora la tecnología genética."], build: rice }
  ] });
}
