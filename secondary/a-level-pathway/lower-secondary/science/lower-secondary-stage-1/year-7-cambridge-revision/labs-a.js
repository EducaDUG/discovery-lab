/* Year 7 Cambridge Access revision: live labs, part 1 (leaf key, 3D atom builder, periodic table, particle classifier, iron and sulphur).
   Every lab is built into a host element: LABS[id](host, award). All text goes through L(en, es). Game state never depends on the 3D layer. */
import { $, $$, el, rnd, clamp, shuffle, popIt, shake, burstOn, toast, L, make3D, mat, glowTexture, reduced } from "../../../../../../engine/revision-kit.js?v=22";

export const setText = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
export const setHTML = (e, v) => { if (e && e.dataset.h !== v) { e.dataset.h = v; e.innerHTML = v; } };
/* shared lab shell: returns { root, scene, panel } */
export function lab(host, { tag, title, desc, sceneHTML = "", panelHTML = "" }) {
  host.innerHTML = `<article class="lab"><div class="lab__head"><span class="gx-tag gx-tag--dark">${tag}</span><h3>${title}</h3><p>${desc}</p></div><div class="lab__body"><div class="lab__scene">${sceneHTML}</div><div class="lab__panel">${panelHTML}</div></div></article>`;
  return { root: host.firstElementChild, scene: $(".lab__scene", host), panel: $(".lab__panel", host) };
}
export const mkBtn = (txt, cls = "btn", fn) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
export const info = (host, head, body) => { host.innerHTML = `<b>${head}</b><p>${body}</p>`; };

/* ================================================================ 1. LEAF KEY LAB */
const LEAVES = {
  spruce: { n: ["Spruce", "Abeto"], svg: '<g stroke="#2f7a46" stroke-width="3" stroke-linecap="round" fill="none"><path d="M60 112V12"/>' + [20, 34, 48, 62, 76, 90].map(y => `<path d="M60 ${y}L26 ${y - 14}M60 ${y}L94 ${y - 14}"/>`).join("") + "</g>", photo: "spruce" },
  walnut: { n: ["Walnut", "Nogal"], svg: '<path d="M60 8C98 34 98 86 60 114C22 86 22 34 60 8Z" fill="#6fae52" stroke="#3d7a30" stroke-width="3"/><path d="M60 14V110" stroke="#3d7a30" stroke-width="2.5"/>', photo: "walnut" },
  maple: { n: ["Maple", "Arce"], svg: '<path d="M60 8L70 34L104 38L84 62L60 112L36 62L16 38L50 34Z" fill="#d9792b" stroke="#a24f12" stroke-width="3" stroke-linejoin="round"/><path d="M60 22V108" stroke="#a24f12" stroke-width="2.5"/>', photo: "maple" },
  holly: { n: ["Holly", "Acebo"], svg: '<path d="M60 8L68 20L82 18L82 32L98 36L92 50L104 60L90 68L94 84L78 84L74 98L60 92L46 98L42 84L26 84L30 68L16 60L28 50L22 36L38 32L38 18L52 20Z" fill="#256b3a" stroke="#143f21" stroke-width="3" stroke-linejoin="round"/><path d="M60 16V92" stroke="#143f21" stroke-width="2.5"/>' },
  oak: { n: ["Oak", "Roble"], svg: '<path d="M60 8C72 10 70 22 80 24C92 24 88 36 96 42C106 50 96 58 98 66C100 76 88 76 84 84C80 94 70 90 66 100C64 110 56 110 54 100C50 90 40 94 36 84C32 76 20 76 22 66C24 58 14 50 24 42C32 36 28 24 40 24C50 22 48 10 60 8Z" fill="#8ab04a" stroke="#51701f" stroke-width="3"/><path d="M60 14V106" stroke="#51701f" stroke-width="2.5"/>', photo: "oak" }
};
const KEY = [ /* decision text, yes -> , no -> (string = species, number = next decision) */
  [["Does it have separate needles?", "¿Tiene agujas separadas?"], "spruce", 1],
  [["Is the leaf edge smooth?", "¿El borde de la hoja es liso?"], "walnut", 2],
  [["Does it have exactly three main pointed parts?", "¿Tiene exactamente tres partes puntiagudas principales?"], "maple", 3],
  [["Is the edge sharp and spiny?", "¿El borde es afilado y espinoso?"], "holly", "oak"]
];
const ROUTE = { spruce: [0], walnut: [1, 0], maple: [2, 1, 0], holly: [3, 2, 1, 0], oak: [3, 2, 1, 0] };
const ANS = { spruce: [1], walnut: [0, 1], maple: [0, 0, 1], holly: [0, 0, 0, 1], oak: [0, 0, 0, 0] };
export function leafLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 1", "Laboratorio · Unidad 1"), title: L("Leaf Key Lab", "Laboratorio de la clave de hojas"), desc: L("A mystery leaf appears. Answer each decision of the key, in order, to name it.", "Aparece una hoja misteriosa. Responde cada decisión de la clave, en orden, para nombrarla.") });
  scene.innerHTML = `<div class="lk"><svg class="lk__leaf" viewBox="0 0 120 120" role="img" aria-label=""></svg><div class="lk__q"></div></div>`;
  const svg = $(".lk__leaf", scene), q = $(".lk__q", scene);
  panel.innerHTML = `<div class="lab__btns" id="lkBtns"></div><ol class="lk__route" id="lkRoute"></ol><div class="infocard" id="lkInfo" aria-live="polite"></div><p class="lab__tip">${L("Never skip a decision. The whole route gives the name. Identify all five leaves for the badge.", "Nunca saltes una decisión. La ruta completa da el nombre. Identifica las cinco hojas para la insignia.")}</p>`;
  const btns = $("#lkBtns", panel), route = $("#lkRoute", panel), inf = $("#lkInfo", panel);
  let sp, step, steps, seen = new Set(), streak = 0;
  function next() {
    const pool = Object.keys(LEAVES).filter(k => k !== sp); sp = pool[Math.floor(Math.random() * pool.length)]; step = 0; steps = [];
    svg.innerHTML = LEAVES[sp].svg; svg.setAttribute("aria-label", L("A mystery leaf (decide using the picture)", "Una hoja misteriosa (decide con la imagen)"));
    paint(); info(inf, L("Mystery leaf", "Hoja misteriosa"), L("Look carefully at the leaf, then answer decision 1.", "Mira bien la hoja y responde la decisión 1."));
  }
  function paint() {
    btns.innerHTML = ""; q.innerHTML = `<b>${L("Decision", "Decisión")} ${step + 1}</b> ${L(KEY[step][0][0], KEY[step][0][1])}`;
    [[L("Yes", "Sí"), 1], [L("No", "No"), 0]].forEach(([t, v]) => btns.append(mkBtn(t, "btn btn--lg", () => answer(v))));
    route.innerHTML = steps.map(s => `<li>${s}</li>`).join("");
  }
  function answer(v) {
    const must = ANS[sp][step];
    if (v !== must) { shake(q); info(inf, L("Look again", "Mira otra vez"), L("That does not match the leaf. Check this feature on the picture and try again.", "Eso no coincide con la hoja. Comprueba esta característica en la imagen e inténtalo otra vez.")); streak = 0; return; }
    steps.push(`${L(KEY[step][0][0], KEY[step][0][1])} <b>${v ? L("Yes", "Sí") : L("No", "No")}</b>`);
    const out = v ? KEY[step][1] : KEY[step][2];
    if (typeof out === "string") {
      seen.add(out); streak++; paint(); btns.innerHTML = ""; q.innerHTML = `<b>${L("Identified:", "Identificada:")} ${L(LEAVES[out].n[0], LEAVES[out].n[1])}</b>`; popIt(q); burstOn(q, "#3fd9a0");
      const ph = LEAVES[out].photo ? `<img class="lk__ph" src="photos/${LEAVES[out].photo}.jpg" alt="${L(LEAVES[out].n[0], LEAVES[out].n[1])}" loading="lazy">` : "";
      info(inf, L("Correct! It is", "¡Correcto! Es") + " " + L(LEAVES[out].n[0], LEAVES[out].n[1]), `${L("Leaves identified", "Hojas identificadas")}: ${seen.size} / 5 · ${L("Streak", "Racha")} ${streak}` + ph);
      btns.append(mkBtn(L("Next leaf", "Siguiente hoja"), "btn btn--signal", next));
      if (seen.size >= 5) award("leaf");
    } else { step = out; paint(); }
  }
  next();
}

/* ================================================================ 2. ATOM BUILDER (3D) */
export const EL = [["H", "Hydrogen", "Hidrógeno"], ["He", "Helium", "Helio"], ["Li", "Lithium", "Litio"], ["Be", "Beryllium", "Berilio"], ["B", "Boron", "Boro"], ["C", "Carbon", "Carbono"], ["N", "Nitrogen", "Nitrógeno"], ["O", "Oxygen", "Oxígeno"], ["F", "Fluorine", "Flúor"], ["Ne", "Neon", "Neón"], ["Na", "Sodium", "Sodio"], ["Mg", "Magnesium", "Magnesio"], ["Al", "Aluminium", "Aluminio"], ["Si", "Silicon", "Silicio"], ["P", "Phosphorus", "Fósforo"], ["S", "Sulphur", "Azufre"], ["Cl", "Chlorine", "Cloro"], ["Ar", "Argon", "Argón"], ["K", "Potassium", "Potasio"], ["Ca", "Calcium", "Calcio"]];
export function atomLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 3 · 3D", "Laboratorio · Unidad 3 · 3D"), title: L("Atom Builder", "Constructor de átomos"), desc: L("Add protons, neutrons and electrons. Watch the element change. Drag to turn the atom.", "Añade protones, neutrones y electrones. Mira cómo cambia el elemento. Arrastra para girar el átomo.") });
  scene.innerHTML = `<div class="stage3d" id="atStage" aria-label="${L("3D atom with a nucleus and electron shells", "Átomo 3D con núcleo y capas de electrones")}"></div><div class="lab__hud" aria-live="polite" id="atHud"></div>`;
  panel.innerHTML = `<div class="atctl" id="atCtl"></div><div class="infocard" id="atInfo" aria-live="polite"></div><ul class="cir__t" id="atGoals"></ul><p class="lab__tip">${L("Protons decide the element. Neutrons add mass. A neutral atom has equal protons and electrons.", "Los protones deciden el elemento. Los neutrones añaden masa. Un átomo neutro tiene igual número de protones y electrones.")}</p>`;
  const st = { p: 1, n: 0, e: 1 }, goals = [
    [L("Build a neutral oxygen atom", "Construye un átomo neutro de oxígeno"), s => s.p === 8 && s.e === 8], [L("Build a neutral sodium atom", "Construye un átomo neutro de sodio"), s => s.p === 11 && s.e === 11],
    [L("Make carbon with 8 neutrons (6 protons)", "Haz carbono con 8 neutrones (6 protones)"), s => s.p === 6 && s.n === 8], [L("Make an atom with 11 protons and 10 electrons", "Haz un átomo con 11 protones y 10 electrones"), s => s.p === 11 && s.e === 10]
  ], done = goals.map(() => false);
  const ctl = $("#atCtl", panel); const rows = { p: [L("Protons (+1)", "Protones (+1)"), 1, 20], n: [L("Neutrons (0)", "Neutrones (0)"), 0, 24], e: [L("Electrons (−1)", "Electrones (−1)"), 0, 20] };
  Object.keys(rows).forEach(k => { const r = el("div", "atctl__r"); r.innerHTML = `<span>${rows[k][0]}</span><b id="at_${k}">${st[k]}</b>`; const m = mkBtn("−", "btn btn--ghost", () => chg(k, -1)); m.setAttribute("aria-label", L("Remove one", "Quitar uno") + " " + rows[k][0]); const a = mkBtn("+", "btn", () => chg(k, 1)); a.setAttribute("aria-label", L("Add one", "Añadir uno") + " " + rows[k][0]); r.append(m, a); ctl.append(r); });
  ctl.append(mkBtn(L("Neutral atom", "Átomo neutro"), "btn btn--ghost", () => { st.e = st.p; refresh(); }));
  let nucleus, ring = [], elecs = [];
  const S = make3D($("#atStage", scene), { cam: [0, 2.6, 10], auto: 0.35, bg: 0x0d1424, real: true, hint: L("Drag sideways to turn the atom", "Arrastra hacia los lados para girar el átomo"), onFrame: frame });
  function build() {
    if (!S) return; const THREE = S.THREE;
    [nucleus, ...ring, ...elecs].forEach(o => o && S.scene.remove(o)); ring = []; elecs = [];
    nucleus = new THREE.Group(); const tot = st.p + st.n, R = Math.cbrt(tot) * 0.26 + 0.05, pm = mat(THREE, 0xe0453a, { roughness: 0.35 }), nm = mat(THREE, 0xb8c0cc, { roughness: 0.4 }), kinds = shuffle([...Array(st.p).fill(0), ...Array(st.n).fill(1)]);
    kinds.forEach((kd, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), kd ? nm : pm); const y = 1 - (i + 0.5) / tot * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963; m.position.set(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R); nucleus.add(m); });
    S.scene.add(nucleus);
    const caps = [2, 8, 8, 2]; let left = st.e, shell = 0;
    while (left > 0 && shell < 4) {
      const n = Math.min(caps[shell], left); left -= n; const rad = 2.6 + shell * 1.3;
      const rg = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.018, 8, 90), new THREE.MeshBasicMaterial({ color: 0x5b7cff, transparent: true, opacity: 0.45 })); rg.rotation.x = Math.PI / 2; S.scene.add(rg); ring.push(rg);
      for (let i = 0; i < n; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mat(THREE, 0x4ea3ff, { emissive: 0x16408a, roughness: 0.3 })); e.userData = { r: rad, a: i / n * Math.PI * 2, sp: 1.1 / (1 + shell * 0.6) }; S.scene.add(e); elecs.push(e); }
      shell++;
    }
  }
  function frame(dt) { if (nucleus && !reduced()) nucleus.rotation.y += dt * 0.5; elecs.forEach(e => { e.userData.a += dt * e.userData.sp; e.position.set(Math.cos(e.userData.a) * e.userData.r, 0, Math.sin(e.userData.a) * e.userData.r); }); }
  function chg(k, d) { st[k] = clamp(st[k] + d, rows[k][1], rows[k][2]); refresh(); }
  function refresh() {
    Object.keys(rows).forEach(k => setText($("#at_" + k, panel), String(st[k])));
    const el_ = EL[st.p - 1], charge = st.p - st.e, mass = st.p + st.n, nm = L(el_[1], el_[2]);
    setText($("#atHud", scene), `${nm} (${el_[0]}) · ${L("atomic number", "número atómico")} ${st.p} · ${L("mass number", "número másico")} ${mass}`);
    const ch = charge === 0 ? L("neutral (protons = electrons)", "neutro (protones = electrones)") : charge > 0 ? L(`charge +${charge} (more protons than electrons)`, `carga +${charge} (más protones que electrones)`) : L(`charge ${charge} (more electrons than protons)`, `carga ${charge} (más electrones que protones)`);
    info($("#atInfo", panel), nm, `${L("The number of protons identifies the element.", "El número de protones identifica el elemento.")} ${L("This atom is", "Este átomo es")} ${ch}.`);
    goals.forEach((g, i) => { if (!done[i] && g[1](st)) { done[i] = true; toast(L("Goal done!", "¡Meta cumplida!")); } });
    $("#atGoals", panel).innerHTML = goals.map((g, i) => `<li class="${done[i] ? "done" : ""}">${g[0]}</li>`).join("");
    if (done.filter(Boolean).length >= 3) award("atom");
    build();
  }
  refresh();
}

/* ================================================================ 3. PERIODIC TABLE EXPLORER */
const POS = [[1, 1], [1, 18], [2, 1], [2, 2], [2, 13], [2, 14], [2, 15], [2, 16], [2, 17], [2, 18], [3, 1], [3, 2], [3, 13], [3, 14], [3, 15], [3, 16], [3, 17], [3, 18], [4, 1], [4, 2]];
const METAL = new Set([2, 3, 11, 12, 13, 19, 20]); /* index = atomic number - 1 below; Li,Be,Na,Mg,Al,K,Ca */
export function ptableLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 3", "Laboratorio · Unidad 3"), title: L("Periodic Table Explorer", "Explorador de la tabla periódica"), desc: L("Tap an element to light up its group (column) and period (row). Then try the challenge.", "Toca un elemento para iluminar su grupo (columna) y su periodo (fila). Luego prueba el reto.") });
  scene.innerHTML = `<div class="pt-wrap"><div class="pt" id="ptGrid" role="group" aria-label="${L("First 20 elements", "Primeros 20 elementos")}"></div></div>`;
  panel.innerHTML = `<div class="infocard" id="ptInfo" aria-live="polite"></div><div class="pt-q" id="ptQ"></div><div class="lab__btns" id="ptOpts"></div><p class="gx-out" id="ptOut" aria-live="polite"></p><p class="lab__tip">${L("Group = vertical column. Period = horizontal row. Never move diagonally.", "Grupo = columna vertical. Periodo = fila horizontal. Nunca te muevas en diagonal.")}</p>`;
  const grid = $("#ptGrid", scene), cells = [];
  EL.forEach((e, i) => { const b = mkBtn(`<small>${i + 1}</small><b>${e[0]}</b>`, "pt__c", () => pick(i)); b.style.gridRow = POS[i][0]; b.style.gridColumn = POS[i][1]; b.setAttribute("aria-label", `${L(e[1], e[2])}, ${L("atomic number", "número atómico")} ${i + 1}, ${L("period", "periodo")} ${POS[i][0]}, ${L("group", "grupo")} ${POS[i][1]}`); b.classList.add(METAL.has(i + 1) || [].includes(i) ? "pt--m" : "pt--n"); grid.append(b); cells.push(b); });
  function pick(i) {
    cells.forEach((c, j) => { c.classList.toggle("is-sel", j === i); c.classList.toggle("is-grp", j !== i && POS[j][1] === POS[i][1]); c.classList.toggle("is-per", j !== i && POS[j][0] === POS[i][0]); });
    const g = POS[i][1], p = POS[i][0];
    info($("#ptInfo", panel), `${L(EL[i][1], EL[i][2])} (${EL[i][0]})`, `${L("Atomic number", "Número atómico")} ${i + 1} = ${i + 1} ${L("protons", "protones")}. ${L("Period", "Periodo")} ${p} (${L("row", "fila")}), ${L("group column", "columna de grupo")} ${g}. ${METAL.has(i + 1) ? L("A metal.", "Un metal.") : L("A non-metal (or noble gas).", "Un no metal (o gas noble).")}`);
  }
  let score = 0, tgt;
  function ask() {
    const i = Math.floor(Math.random() * 20), type = Math.random() < 0.5 ? "g" : "p"; tgt = { i, type };
    const same = EL.map((e, j) => j).filter(j => j !== i && (type === "g" ? POS[j][1] === POS[i][1] : POS[j][0] === POS[i][0]));
    const other = EL.map((e, j) => j).filter(j => j !== i && !same.includes(j));
    if (!same.length) return ask();
    const ok = same[Math.floor(Math.random() * same.length)], wr = shuffle(other).slice(0, 2); tgt.ok = ok;
    setHTML($("#ptQ", panel), `<b>${L("Challenge", "Reto")} ${score}/5</b>: ${type === "g" ? L("Which element is in the same GROUP as", "¿Qué elemento está en el mismo GRUPO que") : L("Which element is in the same PERIOD as", "¿Qué elemento está en el mismo PERIODO que")} <b>${EL[i][0]}</b> (${L(EL[i][1], EL[i][2])})?`);
    const o = $("#ptOpts", panel); o.innerHTML = ""; shuffle([ok, ...wr]).forEach(j => o.append(mkBtn(`${EL[j][0]} · ${L(EL[j][1], EL[j][2])}`, "btn btn--ghost", ev => {
      const good = j === ok; $("#ptOut", panel).textContent = good ? L("Correct!", "¡Correcto!") : L("Not that one. Look along the column (group) or row (period).", "Esa no. Mira por la columna (grupo) o la fila (periodo)."); pick(i);
      if (good) { score++; burstOn(ev.currentTarget, "#3fd9a0"); if (score >= 5) { award("ptable"); score = 0; } setTimeout(ask, 900); } else shake(ev.currentTarget);
    })));
  }
  pick(10); ask();
}

/* ================================================================ 4. PARTICLE DIAGRAM CLASSIFIER */
export function particlesLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 4", "Laboratorio · Unidad 4"), title: L("Particle Diagram Detective", "Detective de diagramas de partículas"), desc: L("Count the kinds of atom, then see how they are grouped. Is it an element, a compound or a mixture?", "Cuenta los tipos de átomo y mira cómo se agrupan. ¿Es un elemento, un compuesto o una mezcla?") });
  scene.innerHTML = `<svg id="pdSvg" viewBox="0 0 360 240" class="pd" role="img" aria-label=""></svg><div class="pd__key" id="pdKey"></div>`;
  panel.innerHTML = `<div class="lab__btns" id="pdBtns"></div><div class="infocard" id="pdInfo" aria-live="polite"></div><p class="gx-out" id="pdScore"></p><p class="lab__tip">${L("Count kinds of atom, not circles. Joined circles are bonded. Letters help as well as colours.", "Cuenta tipos de átomo, no círculos. Los círculos unidos están enlazados. Las letras ayudan además de los colores.")}</p>`;
  const FILL = { A: "#1f2937", B: "#ffffff", C: "#7aa7ff", D: "#f2c14e" }, TXT = { A: "#fff", B: "#111", C: "#10223f", D: "#3a2a00" };
  const types = [["el", L("Element", "Elemento")], ["co", L("Compound", "Compuesto")], ["mix", L("Mixture", "Mezcla")]];
  const specs = [
    () => ({ k: "el", parts: [["A"]], why: L("Only one kind of atom (A), so it is an element.", "Solo hay un tipo de átomo (A), así que es un elemento.") }),
    () => ({ k: "el", parts: [["B", "B"]], why: L("Joined atoms are all B: one kind of atom. An element.", "Los átomos unidos son todos B: un solo tipo de átomo. Un elemento.") }),
    () => ({ k: "co", parts: [["A", "B"]], why: L("Every particle is the same bonded A–B: one compound.", "Cada partícula es el mismo A–B enlazado: un compuesto.") }),
    () => ({ k: "co", parts: [["C", "D", "D"]], why: L("One kind of bonded particle with two different atoms: one compound.", "Un tipo de partícula enlazada con dos átomos distintos: un compuesto.") }),
    () => ({ k: "mix", parts: [["A"], ["B"]], why: L("Separate A atoms and separate B atoms: a mixture of two elements.", "Átomos A sueltos y átomos B sueltos: una mezcla de dos elementos.") }),
    () => ({ k: "mix", parts: [["A", "B"], ["A"]], why: L("Bonded A–B (a compound) mixed with single A atoms (an element): a mixture.", "A–B enlazado (un compuesto) mezclado con átomos A sueltos (un elemento): una mezcla.") }),
    () => ({ k: "mix", parts: [["A", "B"], ["C", "D"]], why: L("Two different bonded particles: a mixture of two compounds.", "Dos partículas enlazadas distintas: una mezcla de dos compuestos.") })
  ];
  let cur, sc = 0, tot = 0, ok = 0;
  const svg = $("#pdSvg", scene);
  function draw() {
    const sp = specs[Math.floor(Math.random() * specs.length)](); cur = sp; const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) cells.push([c * 86 + 42, r * 76 + 40]); shuffle(cells);
    let out = ""; const n = 10; const letters = new Set();
    for (let i = 0; i < n; i++) {
      const part = sp.parts[sp.parts.length > 1 ? i % sp.parts.length : 0], [x, y] = cells[i % 12], rot = Math.random() * 60 - 30;
      part.forEach((a, j) => { letters.add(a); const ox = (j - (part.length - 1) / 2) * 22, oy = (part.length === 3 && j === 2 ? 14 : 0), ax = x + ox, ay = y + oy;
        if (j > 0) out += `<line x1="${x + (j - 1 - (part.length - 1) / 2) * 22}" y1="${y}" x2="${ax}" y2="${ay}" stroke="#9fb3c8" stroke-width="5"/>`;
        out += `<circle cx="${ax}" cy="${ay}" r="11" fill="${FILL[a]}" stroke="#9fb3c8" stroke-width="2"/><text x="${ax}" y="${ay + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${TXT[a]}">${a}</text>`; });
    }
    svg.innerHTML = out; svg.setAttribute("aria-label", L(`Particle diagram with ${[...letters].sort().join(" and ")} atoms. Count the kinds of atom and see how they are joined.`, `Diagrama de partículas con átomos ${[...letters].sort().join(" y ")}. Cuenta los tipos de átomo y mira cómo están unidos.`));
    $("#pdKey", scene).innerHTML = [...letters].sort().map(a => `<span><i style="background:${FILL[a]}"></i>${L("Atom", "Átomo")} ${a}</span>`).join("") + `<span>${L("Joined = bonded", "Unidos = enlazados")}</span>`;
    const b = $("#pdBtns", panel); b.innerHTML = ""; types.forEach(t => b.append(mkBtn(t[1], "btn btn--lg", ev => {
      const good = t[0] === cur.k; tot++; if (good) { sc++; ok++; burstOn(ev.currentTarget, "#3fd9a0"); } else { sc = 0; shake(ev.currentTarget); }
      info($("#pdInfo", panel), good ? L("Correct!", "¡Correcto!") : L("Not quite", "No exactamente"), cur.why); setText($("#pdScore", panel), `${L("Right", "Aciertos")}: ${ok} / ${tot} · ${L("Streak", "Racha")}: ${sc}`);
      if (ok >= 6) award("particles"); $$("button", b).forEach(x => x.disabled = true); const nx = mkBtn(L("Next diagram", "Siguiente diagrama"), "btn btn--signal", draw); b.append(nx); nx.focus();
    })));
    info($("#pdInfo", panel), L("What is this?", "¿Qué es esto?"), L("How many kinds of atom? How are they grouped?", "¿Cuántos tipos de átomo? ¿Cómo se agrupan?"));
  }
  draw();
}

/* ================================================================ 5. IRON AND SULPHUR LAB */
export function ironLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Units 4 and 5", "Laboratorio · Unidades 4 y 5"), title: L("Iron and Sulphur Lab", "Laboratorio de hierro y azufre"), desc: L("A mixture, then a reaction. Do the four steps in order and write down what you see.", "Una mezcla y luego una reacción. Haz los cuatro pasos en orden y anota lo que ves.") });
  scene.innerHTML = `<canvas id="isCv" width="520" height="300" role="img" aria-label="${L("A dish of grey iron filings and yellow sulphur", "Un plato con limaduras grises de hierro y azufre amarillo")}"></canvas><div class="lab__hud" id="isHud" aria-live="polite"></div>`;
  panel.innerHTML = `<ol class="cir__t" id="isSteps"></ol><div class="lab__btns" id="isBtns"></div><div class="infocard" id="isInfo" aria-live="polite"></div><div class="gx-table-wrap"><table class="gx-table"><thead><tr><th>${L("Step", "Paso")}</th><th>${L("What I saw", "Qué vi")}</th></tr></thead><tbody id="isLog"></tbody></table></div><p class="lab__tip">${L("Before heating it is a mixture: the substances keep their properties. After heating, a new compound forms.", "Antes de calentar es una mezcla: las sustancias conservan sus propiedades. Tras calentar se forma un compuesto nuevo.")}</p>`;
  const cv = $("#isCv", scene), cx = cv.getContext("2d"), N = 90;
  const ps = []; for (let i = 0; i < N * 2; i++) ps.push({ x: 130 + Math.random() * 260, y: 150 + Math.random() * 90, fe: i < N, vx: 0, vy: 0, t: 0 });
  let mode = "mix", magnet = false, heat = false, glow = 0, temp = 0, lump = 0, did = new Set();
  const STEPS = [["mix", L("Look at the mixture", "Mira la mezcla")], ["mag", L("Test it with a magnet", "Pruébala con un imán")], ["heat", L("Heat the mixture, then remove the heat", "Calienta la mezcla y luego retira el calor")], ["test", L("Cool it and test the product with the magnet", "Enfríala y prueba el producto con el imán")]];
  function logRow(step, txt) { $("#isLog", panel).insertAdjacentHTML("beforeend", `<tr><td>${step}</td><td>${txt}</td></tr>`); }
  function stepsUI() { $("#isSteps", panel).innerHTML = STEPS.map(s => `<li class="${did.has(s[0]) ? "done" : ""}">${s[1]}</li>`).join(""); if (did.size === 4) award("iron"); }
  function done(k) { did.add(k); stepsUI(); }
  const B = $("#isBtns", panel);
  const bMix = mkBtn(L("Reset mixture", "Reiniciar mezcla"), "btn btn--ghost", () => { mode = "mix"; heat = false; glow = 0; lump = 0; magnet = false; ps.forEach(p => { p.x = 130 + Math.random() * 260; p.y = 150 + Math.random() * 90; p.t = 0; }); info($("#isInfo", panel), L("Mixture", "Mezcla"), L("Grey iron filings (magnetic, a metal) and yellow sulphur (not magnetic, a non-metal) side by side. Nothing has reacted.", "Limaduras grises de hierro (magnéticas, un metal) y azufre amarillo (no magnético, un no metal) juntos. Nada ha reaccionado.")); if (!did.has("mix")) { logRow(1, L("Grey and yellow bits, still separate", "Trozos grises y amarillos, aún separados")); done("mix"); } });
  const bMag = mkBtn(L("Use the magnet", "Usar el imán"), "btn", () => { if (mode !== "mix") { info($("#isInfo", panel), L("Product", "Producto"), L("Now the product: hold the magnet over it.", "Ahora el producto: acerca el imán.")); magnet = true; setTimeout(() => { magnet = false; if (lump && !did.has("test")) { logRow(4, L("Black solid. The magnet does not pick it up.", "Sólido negro. El imán no lo atrae.")); done("test"); info($("#isInfo", panel), L("Iron sulphide", "Sulfuro de hierro"), L("The black solid is not magnetic. It is a compound with properties different from iron and sulphur.", "El sólido negro no es magnético. Es un compuesto con propiedades distintas del hierro y del azufre.")); } }, 1500); return; } magnet = true; setTimeout(() => { magnet = false; }, 2200); if (!did.has("mag")) { logRow(2, L("The magnet pulled out the grey iron. The yellow sulphur stayed.", "El imán sacó el hierro gris. El azufre amarillo se quedó.")); done("mag"); } info($("#isInfo", panel), L("Magnet", "Imán"), L("Iron is magnetic, sulphur is not, so a magnet separates them. That means it is a mixture.", "El hierro es magnético y el azufre no, así que un imán los separa. Eso significa que es una mezcla.")); });
  const bHeat = mkBtn(L("Heat strongly", "Calentar fuerte"), "btn btn--signal", () => { if (mode === "react") return; heat = true; mode = "react"; ps.forEach(p => { p.x = 150 + Math.random() * 220; p.y = 170 + Math.random() * 70; p.t = 0; }); info($("#isInfo", panel), L("Heating", "Calentando"), L("The mixture glows. Watch what happens after you stop heating.", "La mezcla brilla. Mira qué pasa cuando dejas de calentar.")); });
  const bStop = mkBtn(L("Remove the heat", "Retirar el calor"), "btn btn--ghost", () => { if (mode !== "react") return; heat = false; if (!did.has("heat")) { logRow(3, L("It glowed red-hot and kept glowing after the heat was removed: energy released.", "Brilló al rojo y siguió brillando al retirar el calor: se liberó energía.")); done("heat"); } info($("#isInfo", panel), L("Still glowing", "Sigue brillando"), L("It keeps glowing without the burner, so the reaction is releasing energy. A black solid is forming.", "Sigue brillando sin el mechero, así que la reacción libera energía. Se está formando un sólido negro.")); });
  B.append(bMix, bMag, bHeat, bStop);
  function draw() {
    cx.clearRect(0, 0, 520, 300); cx.fillStyle = "#12202b"; cx.fillRect(0, 0, 520, 300);
    cx.fillStyle = "#cfd6dd"; cx.beginPath(); cx.ellipse(260, 215, 170, 52, 0, 0, 7); cx.fill(); cx.fillStyle = "#e9eef2"; cx.beginPath(); cx.ellipse(260, 208, 160, 44, 0, 0, 7); cx.fill();
    if (mode === "react") { temp = heat ? Math.min(1, temp + 0.01) : Math.max(0.35, temp - 0.002); if (temp > 0.5) glow = Math.min(1, glow + 0.008); if (!heat && temp <= 0.36) { lump = Math.min(1, lump + 0.004); } }
    const g = cx.createRadialGradient(260, 200, 5, 260, 200, 150); g.addColorStop(0, `rgba(255,${120 - glow * 60 | 0},40,${glow * 0.75})`); g.addColorStop(1, "rgba(255,80,0,0)"); if (glow > 0.05) { cx.fillStyle = g; cx.fillRect(60, 60, 400, 220); }
    ps.forEach(p => {
      if (magnet && mode === "mix" && p.fe) { p.vy = -2.6; p.y += p.vy; p.x += (260 - p.x) * 0.03; if (p.y < 70) p.y = 70; } else if (!magnet && p.fe && p.y < 150) { p.y = Math.min(190 + Math.random() * 30, p.y + 3); }
      if (mode === "react") { const k = Math.min(1, lump); p.t = Math.max(p.t, glow); cx.fillStyle = k > 0.5 ? "#16110f" : `rgb(${Math.round(150 - 120 * k)},${Math.round(150 - 130 * k)},${Math.round(150 - 130 * k)})`; } else cx.fillStyle = p.fe ? "#8d96a0" : "#e9d336";
      const px = mode === "react" ? 260 + (p.x - 260) * (1 - lump * 0.5) : p.x, py = mode === "react" ? 210 + (p.y - 210) * (1 - lump * 0.5) : p.y; cx.beginPath(); cx.arc(px, py, 3.2, 0, 7); cx.fill();
    });
    if (magnet) { cx.fillStyle = "#c43a52"; cx.fillRect(235, 40, 25, 22); cx.fillStyle = "#2f7dd1"; cx.fillRect(260, 40, 25, 22); cx.fillStyle = "#fff"; cx.font = "bold 14px sans-serif"; cx.fillText("N S", 241, 56); }
    setText($("#isHud", scene), mode === "react" ? (heat ? L("HEATING", "CALENTANDO") : glow > 0.3 ? L("Glowing without heat", "Brilla sin calor") : L("Cooling", "Enfriando")) : L("Mixture", "Mezcla"));
    requestAnimationFrame(draw);
  }
  info($("#isInfo", panel), L("Start here", "Empieza aquí"), L("Press Reset mixture to look at the iron and sulphur, then work down the steps.", "Pulsa Reiniciar mezcla para mirar el hierro y el azufre y sigue los pasos.")); stepsUI(); draw();
}
