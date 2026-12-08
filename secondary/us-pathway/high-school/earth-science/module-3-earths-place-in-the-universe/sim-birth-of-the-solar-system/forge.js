/* Star Forge: Birth of the Solar System - HUD + mission logic (simulation-only, CLAUDE.md §19).
   Missions: 1 Nebula (collapse, accretion, meteorite clock), 2 Structure (place planets, weigh the Sun),
   3 The Sun (six layers, solar activity), 4 Fusion core (p-p chain). All progress lives in api.state. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=26";
import { initForge, PLANETS } from "./forge-scene.js?v=5";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PN = { mercury: L("Mercury", "Mercurio"), venus: L("Venus", "Venus"), earth: L("Earth", "Tierra"), mars: L("Mars", "Marte"), jupiter: L("Jupiter", "Júpiter"), saturn: L("Saturn", "Saturno"), uranus: L("Uranus", "Urano"), neptune: L("Neptune", "Neptuno") };
const PCOL = { mercury: "#a49b92", venus: "#e2bf82", earth: "#3d7bd6", mars: "#c9663a", jupiter: "#d9b48a", saturn: "#e6cf98", uranus: "#9edde6", neptune: "#4c78dc" };
const KIND = { rock: L("rocky (terrestrial)", "rocoso (terrestre)"), gas: L("gas giant", "gigante gaseoso"), ice: L("ice giant", "gigante helado") };
const LAYERS = [
  { id: "core", n: L("Core", "Núcleo"), T: L("about 15 million °C", "unos 15 millones de °C"), clue: L("Where hydrogen nuclei fuse into helium.", "Donde los núcleos de hidrógeno se fusionan en helio."), why: L("Only the core is hot and dense enough for fusion.", "Solo el núcleo es lo bastante caliente y denso para la fusión.") },
  { id: "radiative", n: L("Radiative zone", "Zona radiativa"), T: L("about 7 to 2 million °C", "unos 7 a 2 millones de °C"), clue: L("Energy moves outward as light, bouncing so much it takes up to 100,000 years.", "La energía sale como luz, rebotando tanto que tarda hasta 100.000 años."), why: L("Photons are absorbed and re-emitted again and again here.", "Aquí los fotones se absorben y reemiten una y otra vez.") },
  { id: "convective", n: L("Convective zone", "Zona convectiva"), T: L("about 2 million to 5,700 °C", "unos 2 millones a 5.700 °C"), clue: L("Hot plasma rises, cools and sinks again, like boiling soup.", "El plasma caliente sube, se enfría y baja, como una sopa hirviendo."), why: L("Convection currents carry the heat to the surface.", "Las corrientes de convección llevan el calor a la superficie.") },
  { id: "photosphere", n: L("Photosphere", "Fotosfera"), T: L("about 5,500 °C", "unos 5.500 °C"), clue: L("The visible 'surface': the light you see comes from here.", "La 'superficie' visible: de aquí sale la luz que ves."), why: L("Sunspots also sit on the photosphere.", "Las manchas solares también están en la fotosfera.") },
  { id: "chromosphere", n: L("Chromosphere", "Cromosfera"), T: L("about 4,000 to 20,000 °C", "unos 4.000 a 20.000 °C"), clue: L("A thin pink-red layer just above the surface, seen during eclipses.", "Una capa fina rosa-roja justo encima de la superficie, visible en los eclipses."), why: L("Its name means 'colour sphere'.", "Su nombre significa 'esfera de color'.") },
  { id: "corona", n: L("Corona", "Corona"), T: L("1 to 3 million °C", "1 a 3 millones de °C"), clue: L("The faint outer atmosphere, strangely hotter than the surface.", "La tenue atmósfera exterior, extrañamente más caliente que la superficie."), why: L("It streams out into space as the solar wind.", "Se escapa al espacio como viento solar.") },
];
const ACT = [
  { id: "sunspot", n: L("Sunspots", "Manchas solares"), d: L("Cooler, darker patches where strong magnetic fields block heat rising.", "Zonas más frías y oscuras donde campos magnéticos fuertes frenan el calor.") },
  { id: "prominence", n: L("Prominence", "Protuberancia"), d: L("A huge loop of glowing gas held up by magnetic field lines.", "Un enorme bucle de gas brillante sostenido por líneas de campo magnético.") },
  { id: "flare", n: L("Solar flare", "Fulguración solar"), d: L("A sudden burst of energy when tangled magnetic fields snap.", "Un estallido repentino de energía cuando campos magnéticos enredados se rompen.") },
  { id: "wind", n: L("Solar wind", "Viento solar"), d: L("A constant stream of charged particles flowing out from the corona.", "Un flujo constante de partículas cargadas que sale de la corona.") },
];
/* p-p chain: reactants [protons,neutrons] */
const CHAIN = [
  { a: [1, 0], b: [1, 0], prod: [1, 1], out: L("deuterium (²H) + positron + neutrino", "deuterio (²H) + positrón + neutrino"), emit: [0xffffff, 0x88ccff],
    pick: L("Step 1: which two particles collide first?", "Paso 1: ¿qué dos partículas chocan primero?"), opts: [L("proton + proton", "protón + protón"), L("helium-4 + proton", "helio-4 + protón"), L("neutron + electron", "neutrón + electrón")], ok: 0 },
  { a: [1, 1], b: [1, 0], prod: [2, 1], out: L("helium-3 + gamma ray", "helio-3 + rayo gamma"), emit: [0xffe066],
    pick: L("Step 2: deuterium has formed. What joins it?", "Paso 2: se formó deuterio. ¿Qué se le une?"), opts: [L("another neutron", "otro neutrón"), L("one more proton", "un protón más"), L("a helium-4 nucleus", "un núcleo de helio-4")], ok: 1 },
  { a: [2, 1], b: [2, 1], prod: [2, 2], out: L("helium-4 + 2 protons released", "helio-4 + 2 protones liberados"), emit: [0xff6a5a, 0xff6a5a, 0xffe066],
    pick: L("Step 3: two helium-3 nuclei are ready. What do they make?", "Paso 3: hay dos núcleos de helio-3. ¿Qué forman?"), opts: [L("a hydrogen atom", "un átomo de hidrógeno"), L("carbon and oxygen", "carbono y oxígeno"), L("helium-4 + two protons", "helio-4 + dos protones")], ok: 2 },
];
const RANKS = [[0, L("Stardust", "Polvo estelar")], [60, L("Nebula Shaper", "Moldeador de nebulosas")], [160, L("Planet Builder", "Constructor de planetas")], [280, L("Solar Engineer", "Ingeniero solar")], [420, L("Star Forger", "Forjador de estrellas")]];
const HL = 0.704; // U-235 half-life in billion years

export function mkForge(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.tab ??= "neb"; st.c ??= 0; st.spinQ ??= null; st.grown ??= {}; st.age ??= 2; st.ageDone ??= false;
  st.placed ??= {}; st.weigh ??= null; st.ecc ??= 1; st.layers ??= {}; st.layerOrder ??= shuffle(LAYERS.map(l => l.id)); st.act ??= {}; st.actOrder ??= shuffle(ACT.map(a => a.id));
  st.T ??= 5; st.step ??= 0; st.he ??= 0; st.chainPick ??= null; st.planetOrder ??= shuffle(PLANETS.map(p => p.id)); st.finShown ??= false;
  let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };

  const root = document.createElement("div"); root.className = "sf";
  root.innerHTML = `
    <div class="sf-top"><div class="sf-rank"><div class="sf-badge" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="8" fill="#ffd36b"/><ellipse cx="20" cy="20" rx="17" ry="6" fill="none" stroke="#ff9a4a" stroke-width="2" transform="rotate(-20 20 20)"/></svg></div>
      <div><div class="sf-rname" id="rname"></div><div class="sf-xpbar"><i id="xpbar"></i></div><div class="sf-xp" id="xp"></div></div></div><div class="sf-chips" id="chips" aria-live="polite"></div></div>
    <div class="sf-tabs" id="tabs" role="group" aria-label="${L("Missions", "Misiones")}"></div>
    <div class="sf-main"><div class="sf-view" id="view"><div class="sf-hint">${L("Drag to orbit · scroll or +/- to zoom", "Arrastra para orbitar · rueda o +/- para zoom")}</div><div class="sf-fin" id="fin"></div></div>
      <div class="sf-side"><div class="sf-coach" id="coach" role="status" aria-live="polite"><span id="say"></span></div><div id="panel"></div></div></div>
    <div id="bonus"></div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#coach").append(speakerButton(() => q("#say").textContent));
  const say = (t, kind = "") => { q("#say").textContent = t; q("#coach").className = "sf-coach " + kind; };
  const pop = (txt, x, y, color) => { const d = document.createElement("div"); d.className = "sf-pop"; d.textContent = txt; d.style.left = x + "px"; d.style.top = y + "px"; if (color) d.style.color = color; view.append(d); setTimeout(() => d.remove(), 1100); };
  const burst = (x, y, color = "#ffd27a", n = 16) => { if (reduced()) n = 4; for (let i = 0; i < n; i++) { const d = document.createElement("i"); d.className = "sf-bit"; d.style.left = x + "px"; d.style.top = y + "px"; d.style.background = color;
    const a = Math.random() * 6.283, v = 40 + Math.random() * 80; d.style.setProperty("--dx", Math.cos(a) * v + "px"); d.style.setProperty("--dy", Math.sin(a) * v + "px"); view.append(d); setTimeout(() => d.remove(), 800); } };
  const shake = el => { el.classList.remove("sf-shake"); void el.offsetWidth; el.classList.add("sf-shake"); };
  const centre = () => ({ x: view.clientWidth / 2, y: view.clientHeight / 2 });
  const xp = (n, at) => { const r0 = rankOf(); st.xp += n; save(); const p = at || centre(); pop(`+${n} XP`, p.x, p.y); if (rankOf() > r0) { say(L(`Rank up! You are now a ${RANKS[rankOf()][1]}.`, `¡Subes de rango! Ahora eres ${RANKS[rankOf()][1]}.`), "good"); } renderTop(); };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };

  const MISSIONS = [
    ["neb", "1", L("Nebula", "Nebulosa"), () => st.explored.neb && st.explored.acc && st.explored.age],
    ["sys", "2", L("Structure", "Estructura"), () => !!st.explored.sys],
    ["sun", "3", L("The Sun", "El Sol"), () => st.explored.sun && st.explored.act],
    ["fus", "4", L("Fusion core", "Núcleo de fusión"), () => !!st.explored.fus],
  ];
  q("#tabs").innerHTML = MISSIONS.map(m => `<button type="button" class="sf-tab" data-t="${m[0]}"><b>${m[1]}</b> ${m[2]}</button>`).join("");
  q("#tabs").addEventListener("click", e => { const b = e.target.closest(".sf-tab"); if (b) go(b.dataset.t); });
  function renderTop() {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1]; q("#xp").textContent = `${st.xp} XP`; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#chips").innerHTML = MISSIONS.map(m => `<span class="sf-chip ${m[3]() ? "done" : ""}">${m[3]() ? "✓" : "○"} ${m[2]}</span>`).join("");
    root.querySelectorAll(".sf-tab").forEach(t => { t.setAttribute("aria-pressed", String(t.dataset.t === st.tab)); t.classList.toggle("done", MISSIONS.find(m => m[0] === t.dataset.t)[3]()); });
    if (MISSIONS.every(m => m[3]()) && !st.finShown) { st.finShown = true; save(); finish(); }
  }
  function finish() {
    const f = q("#fin"); f.innerHTML = `<div class="sf-fincard"><h3>${L("Solar system forged!", "¡Sistema solar forjado!")}</h3><p>${L(`Rank: ${RANKS[rankOf()][1]} · ${st.xp} XP`, `Rango: ${RANKS[rankOf()][1]} · ${st.xp} XP`)}</p>
      <p>${L("You collapsed a nebula, built eight planets, mapped the Sun and ran its fusion engine. Now take the quiz below, then try the bonus game.", "Colapsaste una nebulosa, construiste ocho planetas, cartografiaste el Sol y encendiste su motor de fusión. Ahora haz el cuestionario de abajo y luego prueba el juego extra.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Great!", "¡Genial!")}</button></div>`;
    f.classList.add("on"); q("#finok").onclick = () => f.classList.remove("on"); const c = centre(); burst(c.x, c.y, "#ffd36b", 30);
  }

  let S = null; // scene API (null = no WebGL fallback)
  const sc = (fn) => { if (S) try { fn(S); } catch (e) { console.warn(e); } };

  /* ================= MISSION 1: NEBULA ================= */
  function nebPanel() {
    sc(s => { s.setMode("nebula"); s.nebula.setCollapse(st.c); s.nebula.ignite(!!st.explored.neb); s.nebula.showSeeds(!!st.explored.neb); Object.keys(st.grown).forEach(i => s.nebula.grow(+i)); });
    const ignited = !!st.explored.neb;
    panel.innerHTML = `
      <section class="sf-card"><h3>① ${L("Collapse the nebula", "Colapsa la nebulosa")}</h3>
        <p class="sf-small">${L("4.6 billion years ago there was only a cold cloud of gas and dust. Gravity is about to take over.", "Hace 4.600 millones de años solo había una nube fría de gas y polvo. La gravedad está a punto de actuar.")}</p>
        <div id="spinq"></div>
        <label class="sf-lab" for="col">${L("Gravity pulls the cloud in", "La gravedad contrae la nube")}: <b id="colv"></b></label>
        <input type="range" id="col" min="0" max="100" step="1" value="${Math.round(st.c * 100)}" ${st.spinQ == null ? "disabled" : ""}>
        <div class="sf-read"><span>${L("Cloud size", "Tamaño")} <b id="r1"></b></span><span>${L("Spin", "Giro")} <b id="r2"></b></span><span>${L("Core temp.", "Temp. núcleo")} <b id="r3"></b></span></div>
      </section>
      <section class="sf-card ${ignited ? "" : "sf-locked"}" id="accCard"><h3>② ${L("Accretion: grow the planets", "Acreción: haz crecer los planetas")}</h3>
        <p class="sf-small">${L("Dust grains stick together into clumps. Near the hot Sun only rock and metal survive; beyond the frost line ice can freeze too, so clumps get huge and grab gas. Pick a clump, then decide what it becomes.", "Los granos de polvo se pegan en grumos. Cerca del Sol caliente solo sobreviven roca y metal; más allá de la línea de hielo también se congela el hielo, así que los grumos crecen mucho y atrapan gas. Elige un grumo y decide en qué se convierte.")}</p>
        <div class="sf-seeds" id="seeds"></div><div class="sf-pick" id="seedpick"></div></section>
      <section class="sf-card ${ignited ? "" : "sf-locked"}"><h3>③ ${L("Meteorite clock: how old is it all?", "Reloj de meteorito: ¿qué edad tiene todo?")}</h3>
        <p class="sf-small">${L("Meteorites formed with the planets. Uranium-235 inside them decays into lead with a half-life of 0.7 billion years. This meteorite has only <b>1.1%</b> of its uranium-235 left. Turn back the clock until your sample matches.", "Los meteoritos se formaron con los planetas. Su uranio-235 se desintegra en plomo con una vida media de 0,7 mil millones de años. A este meteorito solo le queda el <b>1,1%</b> de su uranio-235. Ajusta el reloj hasta que tu muestra coincida.")}</p>
        <label class="sf-lab" for="age">${L("Time since the meteorite formed", "Tiempo desde que se formó el meteorito")}: <b id="agev"></b></label>
        <input type="range" id="age" min="0" max="8" step="0.05" value="${st.age}" ${ignited ? "" : "disabled"}>
        <div class="sf-atoms" id="atoms" aria-hidden="true"></div>
        <div class="sf-read"><span>${L("U-235 left", "U-235 restante")} <b id="u"></b></span><span>${L("Half-lives", "Vidas medias")} <b id="hl"></b></span></div>
        <button type="button" class="btn btn--signal" id="lockAge" ${ignited ? "" : "disabled"}>${L("Lock in this age", "Fijar esta edad")}</button></section>`;
    /* spin prediction before the slider unlocks (decision before reveal) */
    const sq = q("#spinq");
    const drawSQ = () => { if (st.spinQ != null) { sq.innerHTML = `<p class="sf-ok">${L("Prediction logged. Now pull the cloud in and watch the spin.", "Predicción registrada. Ahora contrae la nube y observa el giro.")}</p>`; return; }
      sq.innerHTML = `<p class="sf-q">${L("Predict: as the slowly turning cloud shrinks, its spin will…", "Predice: al encogerse la nube que gira despacio, su giro…")}</p><div class="sf-opts">
        <button type="button" class="btn" data-a="fast">${L("speed up", "se acelera")}</button><button type="button" class="btn" data-a="slow">${L("slow down", "se frena")}</button><button type="button" class="btn" data-a="same">${L("stay the same", "sigue igual")}</button></div>`;
      sq.querySelectorAll("button").forEach(b => b.onclick = () => { st.spinQ = b.dataset.a; save(); q("#col").disabled = false;
        if (b.dataset.a === "fast") { say(L("Spot on. Like a skater pulling in their arms, a shrinking cloud spins faster. Drag the slider and see.", "Exacto. Como una patinadora que recoge los brazos, una nube que se encoge gira más rápido. Arrastra el control y compruébalo."), "good"); xp(10); }
        else { shake(b); say(L("Watch closely: a shrinking spinning cloud actually speeds up, like a skater pulling in their arms. Drag the slider.", "Observa: una nube que gira y se encoge en realidad se acelera, como una patinadora que recoge los brazos. Arrastra el control."), "warn"); }
        drawSQ(); }); };
    drawSQ();
    const col = q("#col");
    const readC = () => { const c = st.c; q("#colv").textContent = Math.round(c * 100) + "%";
      q("#r1").textContent = c < 0.97 ? L(`${(2 - 1.9 * c).toFixed(1)} light-years`, `${(2 - 1.9 * c).toFixed(1)} años luz`) : L("a disk ~100 AU wide", "un disco de ~100 UA");
      q("#r2").textContent = "×" + (1 + 40 * c * c).toFixed(0); q("#r3").textContent = c < 0.97 ? Math.round(10 + 15e6 * Math.pow(c, 6)).toLocaleString() + " K" : L("15 million K", "15 millones K"); };
    readC();
    let said = { 30: 0, 60: 0 };
    col.oninput = () => { st.c = col.value / 100; save(); sc(s => s.nebula.setCollapse(st.c)); readC();
      if (st.c > 0.3 && !said[30]) { said[30] = 1; say(L("Gravity pulls every grain toward the centre. As the cloud shrinks it spins faster (conservation of angular momentum).", "La gravedad atrae cada grano hacia el centro. Al encogerse, la nube gira más rápido (conservación del momento angular)."), ""); }
      if (st.c > 0.6 && !said[60]) { said[60] = 1; say(L("The fast spin flattens the cloud into a disk: the solar nebula. That is why the planets all orbit in nearly the same plane.", "El giro rápido aplana la nube en un disco: la nebulosa solar. Por eso todos los planetas orbitan casi en el mismo plano."), ""); }
      if (st.c >= 1 && !st.explored.neb) { mark("neb"); sc(s => { s.nebula.ignite(true); s.nebula.showSeeds(true); }); const c = centre(); burst(c.x, c.y, "#ffd36b", 34); xp(30, c);
        say(L("IGNITION! The centre got so hot and dense that hydrogen began to fuse: the Sun is born. The leftover disk is now ready to build planets.", "¡IGNICIÓN! El centro se calentó y comprimió tanto que el hidrógeno empezó a fusionarse: nace el Sol. El disco sobrante ya puede construir planetas."), "good");
        setTimeout(nebPanel, 900); } };
    /* accretion */
    if (ignited) {
      const seeds = q("#seeds");
      seeds.innerHTML = PLANETS.map((p, i) => `<button type="button" class="sf-seed ${st.grown[i] ? "done" : ""}" data-i="${i}" aria-label="${L("Clump", "Grumo")} ${i + 1}${st.grown[i] ? " - " + PN[p.id] : ""}"><span class="sf-dot" style="background:${st.grown[i] ? PCOL[p.id] : "#8a7a6a"}"></span>${st.grown[i] ? PN[p.id] : L("Clump ", "Grumo ") + (i + 1)}<small>${p.au < 3 ? L("inside frost line", "dentro de la línea de hielo") : L("beyond frost line", "más allá de la línea de hielo")}</small></button>`).join("");
      const pick = i => { if (st.grown[i]) return; sc(s => s.nebula.focusSeed(i)); const p = PLANETS[i];
        q("#seedpick").innerHTML = `<p class="sf-q">${L(`Clump ${i + 1} orbits at ${p.au} AU. What will it grow into?`, `El grumo ${i + 1} orbita a ${p.au} UA. ¿En qué se convertirá?`)}</p><div class="sf-opts">
          <button type="button" class="btn" data-k="rock">${L("small rocky planet", "planeta rocoso pequeño")}</button><button type="button" class="btn" data-k="giant">${L("giant planet of gas and ice", "planeta gigante de gas y hielo")}</button></div>`;
        q("#seedpick").querySelectorAll("button").forEach(b => b.onclick = () => { const right = (b.dataset.k === "rock") === (p.kind === "rock");
          if (!right) { shake(b); say(p.kind === "rock" ? L("Too close to the Sun: ice evaporates here, so only rock and metal can clump. It stays small and rocky.", "Demasiado cerca del Sol: aquí el hielo se evapora, así que solo se pegan roca y metal. Se queda pequeño y rocoso.") : L("Beyond the frost line ice freezes too, so this clump grows huge and its gravity grabs hydrogen gas: a giant.", "Más allá de la línea de hielo también se congela el hielo, así que este grumo crece mucho y su gravedad atrapa hidrógeno: un gigante."), "warn"); return; }
          st.grown[i] = 1; save(); sc(s => s.nebula.grow(i)); let at = centre(); sc(s => { at = s.nebula.seedScreen(i); }); burst(at.x, at.y, PCOL[p.id], 22); xp(12, at);
          say(L(`${PN[p.id]} formed: a ${KIND[p.kind]}. Collisions swept its orbit clear of dust.`, `Se formó ${PN[p.id]}: un ${KIND[p.kind]}. Los choques limpiaron de polvo su órbita.`), "good");
          if (PLANETS.every((x, k) => st.grown[k])) { mark("acc"); xp(20); say(L("All eight planets accreted: four small rocky worlds inside the frost line, four giants beyond it. The leftovers became asteroids and comets.", "Los ocho planetas se formaron: cuatro mundos rocosos dentro de la línea de hielo y cuatro gigantes fuera. Los restos son asteroides y cometas."), "good"); renderTop(); }
          nebPanel(); }); };
      seeds.onclick = e => { const b = e.target.closest(".sf-seed"); if (b) pick(+b.dataset.i); };
      sc(s => s.onPick((m, u) => { if (m === "nebula" && u.i != null) pick(u.i); }));
      const ageI = q("#age");
      const readA = () => { const t = st.age, left = 100 * Math.pow(0.5, t / HL); q("#agev").textContent = L(`${t.toFixed(2)} billion years`, `${t.toFixed(2).replace(".", ",")} mil millones de años`);
        q("#u").textContent = left.toFixed(1) + "%"; q("#hl").textContent = (t / HL).toFixed(1);
        const n = Math.round(left); q("#atoms").innerHTML = Array.from({ length: 100 }, (_, k) => `<i class="${k < n ? "u" : "pb"}"></i>`).join(""); };
      readA(); ageI.oninput = () => { st.age = +ageI.value; save(); readA(); };
      q("#lockAge").onclick = e => { const left = 100 * Math.pow(0.5, st.age / HL);
        if (Math.abs(left - 1.1) <= 0.12) { if (!st.ageDone) { st.ageDone = true; mark("age"); xp(25); renderTop(); } say(L(`Match! About ${st.age.toFixed(2)} billion years: the solar system is roughly 4.6 billion years old. Radiometric dating of meteorites is how we know.`, `¡Coincide! Unos ${st.age.toFixed(2).replace(".", ",")} mil millones de años: el sistema solar tiene unos 4.600 millones de años. Lo sabemos por la datación radiométrica de meteoritos.`), "good"); const c = centre(); burst(c.x, c.y, "#9fe0ff", 20); }
        else { shake(e.target); say(left > 1.1 ? L(`Your sample would still have ${left.toFixed(1)}% uranium. More time is needed for it to decay to 1.1%.`, `Tu muestra aún tendría ${left.toFixed(1)}% de uranio. Falta tiempo para que baje al 1,1%.`) : L(`Only ${left.toFixed(2)}% would be left: that is too long ago. Go back a little.`, `Solo quedaría ${left.toFixed(2)}%: es demasiado tiempo. Retrocede un poco.`), "warn"); } };
    }
    if (!st.explored.neb && st.spinQ != null) say(L("Drag the gravity slider all the way to collapse the cloud.", "Arrastra el control de gravedad hasta el final para colapsar la nube."));
    else if (st.spinQ == null) say(L("Mission 1: make your prediction, then let gravity collapse the cloud.", "Misión 1: haz tu predicción y luego deja que la gravedad colapse la nube."));
  }

  /* ================= MISSION 2: STRUCTURE ================= */
  function sysPanel() {
    sc(s => { s.setMode("system"); PLANETS.forEach((p, i) => { if (st.placed[p.id]) s.system.place(i); }); s.system.setEcc(st.ecc); });
    const all = PLANETS.every(p => st.placed[p.id]);
    panel.innerHTML = `
      <section class="sf-card"><h3>① ${L("Put each planet on its orbit", "Coloca cada planeta en su órbita")}</h3>
        <p class="sf-small">${L("Pick a planet, then the numbered orbit (1 = closest to the Sun). Distances are in AU: 1 AU = Earth to Sun, about 150 million km.", "Elige un planeta y luego la órbita numerada (1 = la más cercana al Sol). Distancias en UA: 1 UA = Tierra-Sol, unos 150 millones de km.")}</p>
        <div class="sf-tray" id="tray"></div><div class="sf-slots" id="slots"></div></section>
      <section class="sf-card ${all ? "" : "sf-locked"}"><h3>② ${L("Weigh the Sun", "Pesa el Sol")}</h3>
        <p class="sf-small">${L("Put the Sun on one side of a cosmic balance and every planet, moon, asteroid and comet on the other. What share of all the mass is the Sun?", "Pon el Sol en un platillo de una balanza cósmica y todos los planetas, lunas, asteroides y cometas en el otro. ¿Qué parte de toda la masa es el Sol?")}</p>
        <label class="sf-lab" for="wg">${L("Your estimate", "Tu estimación")}: <b id="wgv"></b></label><input type="range" id="wg" min="50" max="100" step="0.1" value="${st.weigh ?? 75}" ${all ? "" : "disabled"}>
        <div class="sf-scale" id="scale"><div class="sf-beam" id="beam"><span class="pan a">☉</span><span class="pan b">${L("everything else", "todo lo demás")}</span></div></div>
        <button type="button" class="btn btn--signal" id="weighBtn" ${all ? "" : "disabled"}>${L("Weigh it!", "¡Pésalo!")}</button>
        <button type="button" class="btn" id="eccBtn" ${all ? "" : "disabled"}>${st.ecc > 1 ? L("Show true orbit shapes", "Ver formas reales") : L("Exaggerate the ellipses ×4", "Exagerar las elipses ×4")}</button></section>`;
    let sel = null;
    const drawTray = () => {
      q("#tray").innerHTML = st.planetOrder.map(id => `<button type="button" class="sf-planet ${st.placed[id] ? "done" : ""} ${sel === id ? "sel" : ""}" data-id="${id}" ${st.placed[id] ? "disabled" : ""} aria-pressed="${sel === id}"><span class="sf-dot" style="background:radial-gradient(circle at 35% 35%,#fff8,${PCOL[id]} 55%)"></span>${PN[id]}</button>`).join("");
      q("#slots").innerHTML = PLANETS.map((p, i) => { const who = PLANETS.find(x => st.placed[x.id] === i + 1); return `<button type="button" class="sf-slot ${who ? "done" : ""}" data-n="${i + 1}">${i + 1}<small>${p.au} AU</small>${who ? `<em>${PN[who.id]}</em>` : ""}</button>`; }).join(""); };
    drawTray();
    q("#tray").onclick = e => { const b = e.target.closest(".sf-planet"); if (!b) return; sel = b.dataset.id; drawTray(); say(L(`${PN[sel]} selected. Now tap its orbit number.`, `${PN[sel]} seleccionado. Ahora toca el número de su órbita.`)); };
    q("#slots").onclick = e => { const b = e.target.closest(".sf-slot"); if (!b || b.classList.contains("done")) return;
      if (!sel) { shake(b); say(L("First pick a planet from the tray above.", "Primero elige un planeta de la bandeja de arriba."), "warn"); return; }
      const n = +b.dataset.n, i = PLANETS.findIndex(p => p.id === sel), p = PLANETS[i];
      if (n !== i + 1) { shake(b); say(L(`Not quite. ${PN[sel]} is about ${p.au} AU from the Sun, so it sits in orbit ${i + 1}. ${p.kind === "rock" ? "Rocky planets are the inner four." : "Giant planets are the outer four."}`, `Casi. ${PN[sel]} está a unos ${p.au} UA del Sol, así que va en la órbita ${i + 1}. ${p.kind === "rock" ? "Los rocosos son los cuatro interiores." : "Los gigantes son los cuatro exteriores."}`), "warn"); return; }
      st.placed[sel] = n; save(); sc(s => s.system.place(i)); let at = centre(); sc(s => { at = s.system.slotScreen(i); }); burst(at.x, at.y, PCOL[sel], 18); xp(8, at);
      say(L(`${PN[sel]}: ${p.au} AU, a ${KIND[p.kind]}. ${i < 4 ? "Inner solar system." : "Outer solar system."}${i === 3 ? " Next comes the asteroid belt (2-4.5 AU)." : i === 7 ? " Beyond it: the Kuiper Belt and, far out, the Oort Cloud of comets." : ""}`, `${PN[sel]}: ${p.au} UA, un ${KIND[p.kind]}. ${i < 4 ? "Sistema solar interior." : "Sistema solar exterior."}${i === 3 ? " Luego viene el cinturón de asteroides (2-4,5 UA)." : i === 7 ? " Más allá: el cinturón de Kuiper y, muy lejos, la nube de Oort de cometas." : ""}`), "good");
      sel = null; if (PLANETS.every(x => st.placed[x.id])) { xp(20); setTimeout(sysPanel, 700); } else drawTray(); };
    if (all) {
      const wg = q("#wg"), beam = q("#beam");
      const rd = () => { const v = +wg.value; q("#wgv").textContent = v.toFixed(1) + "%"; beam.style.transform = `rotate(${(50 - v) * 0.28}deg)`; };
      rd(); wg.oninput = () => { st.weigh = +wg.value; save(); rd(); };
      q("#weighBtn").onclick = () => { const g = st.weigh ?? 75; beam.style.transform = "rotate(-14deg)"; q("#wgv").textContent = L(`you said ${g.toFixed(1)}% · real 99.8%`, `dijiste ${g.toFixed(1)}% · real 99,8%`);
        say(L(`The Sun holds 99.8% of all the mass in the solar system${g >= 99 ? ", great estimate!" : ". Most people guess lower!"} All eight planets together are only about 0.14%, and Jupiter is most of that. That enormous mass is why everything orbits the Sun.`, `El Sol tiene el 99,8% de toda la masa del sistema solar${g >= 99 ? ", ¡gran estimación!" : ". ¡Casi todos dicen menos!"} Los ocho planetas juntos son solo un 0,14%, y Júpiter es la mayor parte. Esa enorme masa es la razón de que todo orbite alrededor del Sol.`), "good");
        if (!st.explored.sys) { mark("sys"); xp(g >= 99 ? 25 : 15); } const c = centre(); burst(c.x, c.y, "#ffd36b", 20); };
      q("#eccBtn").onclick = () => { st.ecc = st.ecc > 1 ? 1 : 4; save(); sc(s => s.system.setEcc(st.ecc)); q("#eccBtn").textContent = st.ecc > 1 ? L("Show true orbit shapes", "Ver formas reales") : L("Exaggerate the ellipses ×4", "Exagerar las elipses ×4");
        say(st.ecc > 1 ? L("Every orbit is an ellipse with the Sun at one focus, not the centre. Planets speed up when closer to the Sun. Mercury's is the most stretched.", "Cada órbita es una elipse con el Sol en un foco, no en el centro. Los planetas van más rápido cuando están cerca del Sol. La de Mercurio es la más alargada.") : L("True shapes: most planet orbits are ellipses so close to circles you can hardly tell.", "Formas reales: la mayoría de las órbitas son elipses tan parecidas a círculos que apenas se nota.")); };
    }
    if (!all) say(L("Mission 2: rebuild the structure of the solar system, planet by planet.", "Misión 2: reconstruye la estructura del sistema solar, planeta a planeta."));
  }

  /* ================= MISSION 3: THE SUN ================= */
  function sunPanel() {
    sc(s => { s.setMode("sun"); s.sun.highlight(null); s.sun.feature(null); });
    const nextL = st.layerOrder.find(id => !st.layers[id]), allL = !nextL;
    const nextA = st.actOrder.find(id => !st.act[id]);
    panel.innerHTML = `
      <section class="sf-card"><h3>① ${L("Probe dive: find the six layers", "Inmersión: encuentra las seis capas")}</h3>
        ${nextL ? `<p class="sf-q">${L("Clue", "Pista")} ${Object.keys(st.layers).length + 1}/6: ${LAYERS.find(l => l.id === nextL).clue}</p>` : `<p class="sf-ok">${L("All six layers found, from core to corona.", "Las seis capas encontradas, del núcleo a la corona.")}</p>`}
        <p class="sf-small">${L("Tap the layer in the 3D cutaway, or use the buttons.", "Toca la capa en el corte 3D o usa los botones.")}</p>
        <div class="sf-layers" id="lay">${LAYERS.map((l, i) => `<button type="button" class="sf-layer ${st.layers[l.id] ? "done" : ""}" data-id="${l.id}"><span class="sf-ring r${i}"></span>${st.layers[l.id] ? `${l.n}<small>${l.T}</small>` : "?"}</button>`).join("")}</div></section>
      <section class="sf-card ${allL ? "" : "sf-locked"}"><h3>② ${L("Solar storm watch", "Vigilancia de tormentas solares")}</h3>
        ${allL ? (nextA ? `<p class="sf-q">${L("The probe has locked onto the glowing ring. What is it?", "La sonda apunta al anillo brillante. ¿Qué es?")}</p>
          <div class="sf-opts" id="actopts">${shuffle(ACT).map(a => `<button type="button" class="btn" data-id="${a.id}">${a.n}</button>`).join("")}</div>` : `<p class="sf-ok">${L("All four kinds of solar activity spotted. They are all driven by the Sun's magnetic field.", "Las cuatro clases de actividad solar detectadas. Todas las produce el campo magnético del Sol.")}</p>`) : `<p class="sf-small">${L("Find all six layers first.", "Primero encuentra las seis capas.")}</p>`}
        <ul class="sf-actlist">${ACT.filter(a => st.act[a.id]).map(a => `<li><b>${a.n}</b>: ${a.d}</li>`).join("")}</ul></section>`;
    const tryLayer = (id, at) => { if (!nextL) return; const l = LAYERS.find(x => x.id === nextL);
      if (id !== nextL) { const b = q(`.sf-layer[data-id="${id}"]`); if (b) shake(b); const w = LAYERS.find(x => x.id === id); sc(s => s.sun.highlight(id));
        say(L(`That one is the ${w.n.toLowerCase()} (${w.T}). Read the clue again: "${l.clue}"`, `Esa es la ${w.n.toLowerCase()} (${w.T}). Vuelve a leer la pista: "${l.clue}"`), "warn"); return; }
      st.layers[id] = 1; save(); sc(s => { s.sun.highlight(id); at = at || s.sun.layerScreen(id); }); at = at || centre(); burst(at.x, at.y, "#ffb347", 18); xp(10, at);
      say(`${l.n}: ${l.T}. ${l.why}`, "good");
      if (LAYERS.every(x => st.layers[x.id])) { mark("sun"); xp(15); }
      setTimeout(sunPanel, 1100); };
    q("#lay").onclick = e => { const b = e.target.closest(".sf-layer"); if (b && !b.classList.contains("done")) tryLayer(b.dataset.id); };
    sc(s => s.onPick((m, u, x, y) => { if (m === "sun" && u.id) tryLayer(u.id, { x, y }); }));
    if (allL && nextA) {
      sc(s => s.sun.feature(nextA));
      q("#actopts").onclick = e => { const b = e.target.closest("button"); if (!b) return; const a = ACT.find(x => x.id === nextA);
        if (b.dataset.id !== nextA) { shake(b); say(L(`Look again. Hint: ${a.d}`, `Mira otra vez. Pista: ${a.d}`), "warn"); return; }
        st.act[nextA] = 1; save(); const c = centre(); burst(c.x, c.y, "#7dfcff", 18); xp(10); say(`${a.n}: ${a.d}`, "good");
        if (ACT.every(x => st.act[x.id])) { mark("act"); xp(15); } setTimeout(sunPanel, 1000); };
    }
    if (nextL) say(L("Mission 3: the Sun is cut open. Match each clue to its layer.", "Misión 3: el Sol está cortado. Relaciona cada pista con su capa."));
  }

  /* ================= MISSION 4: FUSION ================= */
  function fusPanel() {
    const step = CHAIN[st.step];
    sc(s => { s.setMode("fusion"); s.fusion.setTemp(st.T); if (st.chainPick === st.step) s.fusion.ready(step.a, step.b); else s.fusion.clear(); });
    panel.innerHTML = `
      <section class="sf-card"><h3>${L("Run the Sun's fusion engine", "Enciende el motor de fusión del Sol")}</h3>
        <p class="sf-small">${L("Protons are all positive, so they push each other away. Only at extreme temperature and pressure do they hit hard enough to fuse. Build helium-4 twice.", "Los protones son positivos y se repelen. Solo a temperatura y presión extremas chocan con fuerza suficiente para fusionarse. Forma helio-4 dos veces.")}</p>
        <label class="sf-lab" for="tt">${L("Core temperature", "Temperatura del núcleo")}: <b id="ttv"></b></label><input type="range" id="tt" min="1" max="20" step="0.5" value="${st.T}">
        <div class="sf-read"><span>${L("Helium-4 made", "Helio-4 formado")} <b>${st.he}/2</b></span><span>${L("Energy", "Energía")} <b>${(st.he * 26.7).toFixed(1)} MeV</b></span><span>${L("Step", "Paso")} <b>${st.step + 1}/3</b></span></div>
        <div class="sf-chain">${CHAIN.map((c, i) => `<span class="${i < st.step ? "done" : i === st.step ? "now" : ""}">${i + 1}. ${c.out}</span>`).join("")}</div>
        ${st.chainPick === st.step ? `<button type="button" class="btn btn--signal sf-big" id="smash">${L("Smash them together!", "¡Hazlos chocar!")}</button>`
          : `<p class="sf-q">${step.pick}</p><div class="sf-opts" id="cp">${step.opts.map((o, i) => `<button type="button" class="btn" data-i="${i}">${o}</button>`).join("")}</div>`}
        ${st.he >= 2 ? `<p class="sf-ok">${L("Each helium-4 has 0.7% less mass than the four protons that made it. That missing mass became energy (E = mc²). The Sun does this with about 600 million tonnes of hydrogen every second.", "Cada helio-4 tiene un 0,7% menos de masa que los cuatro protones que lo formaron. Esa masa perdida se convirtió en energía (E = mc²). El Sol lo hace con unos 600 millones de toneladas de hidrógeno cada segundo.")}</p>` : ""}</section>`;
    const tt = q("#tt"); const rt = () => q("#ttv").textContent = L(`${st.T} million K`, `${String(st.T).replace(".", ",")} millones K`); rt();
    tt.oninput = () => { st.T = +tt.value; save(); rt(); sc(s => s.fusion.setTemp(st.T)); };
    const cp = q("#cp"); if (cp) cp.onclick = e => { const b = e.target.closest("button"); if (!b) return;
      if (+b.dataset.i !== step.ok) { shake(b); say(L(`Not that one. ${["Fusion starts with the simplest nucleus of all, hydrogen: one proton.", "Deuterium (1 proton + 1 neutron) grabs one more proton.", "The two helium-3 nuclei merge; the spare protons are released to fuse again."][st.step]}`, `Esa no. ${["La fusión empieza con el núcleo más simple, el hidrógeno: un protón.", "El deuterio (1 protón + 1 neutrón) atrapa un protón más.", "Los dos núcleos de helio-3 se unen y los protones sobrantes quedan libres para fusionarse otra vez."][st.step]}`), "warn"); return; }
      st.chainPick = st.step; save(); xp(5); fusPanel(); };
    const sm = q("#smash"); if (sm) sm.onclick = () => {
      sm.disabled = true; const fuse = st.T >= 10;
      sc(s => s.fusion.smash(fuse, step.prod, step.emit));
      setTimeout(() => { let c = centre(); sc(s => { c = s.fusion.centre(); });
        if (!fuse) { shake(sm); pop(L("REPELLED", "REPELIDOS"), c.x, c.y - 30, "#9fd3ff"); say(L(`At ${st.T} million K the nuclei are too slow: the electric repulsion between positive charges pushes them apart. Raise the temperature (the real core is about 15 million K).`, `A ${st.T} millones K los núcleos van demasiado lentos: la repulsión eléctrica entre cargas positivas los separa. Sube la temperatura (el núcleo real está a unos 15 millones K).`), "warn"); sm.disabled = false; return; }
        burst(c.x, c.y, "#fff1a8", 28); pop(L("FUSION!", "¡FUSIÓN!"), c.x, c.y - 40, "#ffe066");
        say(L(`Fused! Product: ${step.out}.${st.step === 2 ? " A helium-4 nucleus, plus energy released as light and heat." : ""}`, `¡Fusión! Producto: ${step.out}.${st.step === 2 ? " Un núcleo de helio-4, más energía liberada como luz y calor." : ""}`), "good");
        xp(st.step === 2 ? 25 : 10, c);
        if (st.step === 2) { st.he++; st.step = 0; if (st.he >= 2) { mark("fus"); renderTop(); } } else st.step++;
        st.chainPick = null; save(); setTimeout(fusPanel, 1400); }, reduced() ? 600 : 1150); };
    if (st.he < 2 && st.chainPick == null && st.step === 0) say(L("Mission 4: dive into the core. Choose the first collision, set the temperature, then smash!", "Misión 4: entra en el núcleo. Elige la primera colisión, ajusta la temperatura y ¡choca!"));
  }

  const PANELS = { neb: nebPanel, sys: sysPanel, sun: sunPanel, fus: fusPanel };
  function go(t) { st.tab = t; save(); sc(s => s.onPick(() => {})); say(L("Pick up where you like: every mission can be replayed.", "Continúa donde quieras: puedes repetir cada misión.")); PANELS[t](); renderTop(); }

  q("#bonus").append(mysteryCard({ lang: getLang(), questions: [
    { q: L("What pulled the solar nebula together?", "¿Qué contrajo la nebulosa solar?"), options: [L("Gravity", "La gravedad"), L("Magnetism", "El magnetismo"), L("Solar wind", "El viento solar")], answer: 0, hook: L("Gravity pulls all mass together.", "La gravedad atrae toda la masa.") },
    { q: L("Why are the inner planets rocky?", "¿Por qué los planetas interiores son rocosos?"), options: [L("It was too hot for ice there", "Hacía demasiado calor para el hielo"), L("They formed last", "Se formaron al final"), L("They are made of old stars", "Están hechos de estrellas viejas")], answer: 0, hook: L("Ice only froze beyond the frost line.", "El hielo solo se congeló más allá de la línea de hielo.") },
    { q: L("How old is the solar system?", "¿Qué edad tiene el sistema solar?"), options: [L("About 4.6 billion years", "Unos 4.600 millones de años"), L("About 6,000 years", "Unos 6.000 años"), L("About 13.8 billion years", "Unos 13.800 millones de años")], answer: 0, hook: L("Dated from meteorites.", "Datado con meteoritos.") },
    { q: L("Which layer of the Sun do we see as its surface?", "¿Qué capa del Sol vemos como su superficie?"), options: [L("Photosphere", "Fotosfera"), L("Core", "Núcleo"), L("Radiative zone", "Zona radiativa")], answer: 0, hook: L("'Photo' means light.", "'Foto' significa luz.") },
    { q: L("In the Sun's core, hydrogen fuses into…", "En el núcleo del Sol, el hidrógeno se fusiona en…"), options: [L("helium", "helio"), L("oxygen", "oxígeno"), L("iron", "hierro")], answer: 0, hook: L("4 protons → 1 helium-4 + energy.", "4 protones → 1 helio-4 + energía.") },
    { type: "order", topic: L("Planets", "Planetas"), q: L("Which planet comes {pos} from the Sun?", "¿Qué planeta va {pos} desde el Sol?"), pos: "last", items: [L("Mercury", "Mercurio"), L("Earth", "Tierra"), L("Jupiter", "Júpiter"), L("Neptune", "Neptuno")], hook: L("Rocky inner, giant outer.", "Rocosos dentro, gigantes fuera.") },
    { type: "match", topic: L("Solar activity", "Actividad solar"), q: L("Match: {a}", "Relaciona: {a}"), pairs: [[L("sunspot", "mancha solar"), L("cooler dark patch", "zona oscura más fría")], [L("prominence", "protuberancia"), L("loop of glowing gas", "bucle de gas brillante")], [L("solar wind", "viento solar"), L("stream of particles", "flujo de partículas")], [L("flare", "fulguración"), L("sudden burst of energy", "estallido de energía")]], hook: L("All caused by the Sun's magnetic field.", "Todo lo causa el campo magnético del Sol.") },
  ], onFinish() { mark("bonus"); } }));

  const bh = q("#bonus h3"); if (bh) bh.textContent = L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  const fail = () => { view.classList.add("sf-nogl"); view.insertAdjacentHTML("beforeend", `<p class="sf-noglmsg">${L("3D is not available on this device, but every mission still works with the buttons.", "El 3D no está disponible en este dispositivo, pero todas las misiones funcionan con los botones.")}</p>`); };
  go(st.tab);
  initForge(view).then(s => { S = s; if (!s) fail(); go(st.tab); window.__sf = { st, go, S }; }).catch(e => { console.error(e); fail(); });
}
