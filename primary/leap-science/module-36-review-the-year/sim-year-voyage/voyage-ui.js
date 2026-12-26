/* Year Voyage - review life, earth and physical science, then design, test and improve a bridge. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./voyage-scene.js?v=6";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JOBS = [
  { id: "life", icon: "🌿", name: () => L("Life", "Vida") },
  { id: "earth", icon: "🌋", name: () => L("Earth", "Tierra") },
  { id: "force", icon: "🚗", name: () => L("Forces", "Fuerzas") },
  { id: "stem", icon: "🌉", name: () => L("Build", "Construye") },
];
const RANKS = [[0, () => L("Sailor", "Grumete")], [60, () => L("Explorer", "Explorador")], [150, () => L("Researcher", "Investigador")], [240, () => L("Engineer", "Ingeniero")], [320, () => L("Year Champion", "Campeón del año")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">⛵</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Turn the view", "Girar la vista")}"><button type="button" data-k="b" style="grid-column:1;grid-row:1" aria-label="${L("Look left", "Mirar a la izquierda")}">◀</button><button type="button" data-k="f" style="grid-column:2;grid-row:1" aria-label="${L("Look right", "Mirar a la derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Tap the buttons to sail and play. Arrow keys turn the view and the space bar presses the big button.", "Toca los botones para navegar y jugar. Las flechas giran la vista y la barra espaciadora pulsa el botón grande.")}</span></div>
    <p class="em-credit" id="credit"></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang())); q("#coach").append(speakerButton(() => q("#say").textContent));
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.values(c).map(x => `<a href="${x.source}" target="_blank" rel="noopener">${String(x.author).replace(/</g, "")}</a> (<a href="${x.licenseUrl || x.source}" target="_blank" rel="noopener">${x.license}</a>)`).join(" · "); }).catch(() => {});
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const later = (fn, ms) => setTimeout(fn, reduced() ? Math.min(ms, 80) : ms);
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el && el.isConnected ? el : view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt; p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const nextId = () => (JOBS.find(m => !st.done[m.id]) || {}).id || null;
  const renderTop = () => { const r = rankOf(), a = RANKS[r][0], next = nextId();
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP"; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (RANKS[r + 1][0] - a) * 100) : 100) + "%";
    q("#miss").innerHTML = JOBS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === next ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join(""); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  let scene = null, run = null;
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const setPanel = h => { panel.innerHTML = h; panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || "")); panel.scrollTop = 0; };
  const choice = (box, question, opts, onPick) => { box.innerHTML = `<p class="em-line"><b>${question}</b></p>`; const w = document.createElement("div"); w.className = "em-opts";
    shuffle(opts).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = o.t;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); xp(10, b); later(() => onPick(), 700); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); }); box.append(w); b0(box); };
  const b0 = box => box.querySelector("button")?.scrollIntoView({ block: "nearest" });
  const typeWord = (box, word, after) => { box.innerHTML = `<div class="em-type"><p>⌨️ ${L("Type the word:", "Escribe la palabra:")} <b class="em-word">${word.split("").map(c => `<span>${c}</span>`).join("")}</b></p><input type="text" autocomplete="off" spellcheck="false" maxlength="${word.length}" aria-label="${L("Type", "Escribe")} ${word}"></div>`;
    const inp = box.querySelector("input"), spans = box.querySelectorAll(".em-word span");
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase(); spans.forEach((s, i) => s.className = i < v.length ? (v[i] === word[i] ? "ok" : "bad") : ""); if (v && v !== word.slice(0, v.length)) wrongFx(inp); else if (v) sfx.play("click"); if (v === word) { inp.disabled = true; xp(10); later(after, 600); } });
    setTimeout(() => inp.focus(), 50); };
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };
  
  const photo = (img, alt) => `<img class="ec-photo" src="photos/${img}.jpg" alt="${alt}">`;
  const act = label => `<button type="button" class="btn btn--signal" id="act" style="width:100%">${label}</button>`;
  const ask = (icon, title, text, q, good, bad, hook, next, img) => { setPanel(head(icon, title, text) + (img ? photo(img, title) : "") + `<div id="box"></div>`); say(q);
    choice(panel.querySelector("#box"), q, [{ t: good, ok: true }, ...[].concat(bad).map(t => ({ t, ok: false, hook }))], next); };

  /* 1: life - build a food chain, then recall life cycles and needs. */
  function lifeJob() {
    run = { id: "life" }; scene && scene.go("life"); scene && scene.chain([]);
    const P = [["sun", L("The Sun", "El Sol")], ["plant", L("A green plant", "Una planta verde")], ["bug", L("A caterpillar", "Una oruga")], ["bird", L("A bird", "Un pájaro")]];
    const Q = [L("Where does the energy start?", "¿Dónde empieza la energía?"), L("Who makes food using that energy?", "¿Quién fabrica comida con esa energía?"), L("Who eats the plant?", "¿Quién come la planta?"), L("Who eats the caterpillar?", "¿Quién come la oruga?")];
    const one = i => ask("🌿", `${L("Food chain", "Cadena alimentaria")} ${i + 1}/4`, L("Build the chain on the island.", "Construye la cadena en la isla."), Q[i], P[i][1], [P[(i + 1) % 4][1], P[(i + 2) % 4][1]], L("Follow where the energy goes next.", "Sigue el camino de la energía."), () => { scene && scene.chain(P.slice(0, i + 1).map(p => p[0])); later(() => i < 3 ? one(i + 1) : cycle(), 900); });
    const cycle = () => ask("🦋", L("Life cycle", "Ciclo de vida"), L("Think back to life cycles.", "Recuerda los ciclos de vida."), L("What does a caterpillar become next?", "¿En qué se convierte después la oruga?"), L("A chrysalis", "Una crisálida"), [L("A tadpole", "Un renacuajo"), L("A seed", "Una semilla")], L("It wraps itself up before it flies.", "Se envuelve antes de volar."), () => finishJob("life"), "butterfly");
    one(0);
  }

  /* 2: earth - fast or slow, and water. */
  function earthJob() {
    run = { id: "earth" }; scene && scene.go("earth");
    const list = [[L("a volcano erupting", "un volcán en erupción"), true], [L("a river wearing away rock", "un río desgastando la roca"), false], [L("an earthquake shaking the ground", "un terremoto que sacude el suelo"), true], [L("wind slowly shaping a cliff", "el viento moldeando un acantilado"), false]];
    const one = i => { if (i >= list.length) return water(); const [name, fast] = list[i]; if (fast) scene && scene.erupt();
      ask("🌋", `${L("Fast or slow?", "¿Rápido o lento?")} ${i + 1}/4`, L(`Think about ${name}.`, `Piensa en ${name}.`), L("How quickly does it change the land?", "¿A qué velocidad cambia el terreno?"), fast ? L("Quickly", "Rápido") : L("Very slowly", "Muy lento"), fast ? L("Very slowly", "Muy lento") : L("Quickly", "Rápido"), L("Could you watch it happen in one minute?", "¿Podrías verlo en un minuto?"), () => later(() => one(i + 1), 500), i === 0 ? "volcano" : null); };
    const water = () => ask("💧", L("Water cycle", "Ciclo del agua"), L("Look at the cloud over the pond.", "Mira la nube sobre el estanque."), L("Water falls from clouds. What is that called?", "Cae agua de las nubes. ¿Cómo se llama?"), L("Precipitation", "Precipitación"), [L("Evaporation", "Evaporación"), L("Erosion", "Erosión")], L("Think of rain and snow.", "Piensa en la lluvia y la nieve."), () => { scene && scene.rain(); typeWord(panel.querySelector("#box"), L("RAIN", "LLUVIA"), () => finishJob("earth")); });
    one(0);
  }

  /* 3: forces - predict, then measure how far the car rolls. */
  function forceJob() {
    run = { id: "force", got: [] }; scene && scene.go("force"); scene && scene.ramp(1);
    const DIST = { 1: 2, 2: 4, 3: 6 };
    const name = h => [, L("low ramp", "rampa baja"), L("middle ramp", "rampa media"), L("high ramp", "rampa alta")][h];
    const guess = () => { setPanel(head("🚗", L("Predict", "Predice"), L("You will roll a car from three ramps.", "Soltarás un coche desde tres rampas.")) + photo("slide", L("a slide", "un tobogán")) + `<div id="box"></div>`); say(L("Which ramp will send the car farthest?", "¿Qué rampa lo mandará más lejos?"));
      choice(panel.querySelector("#box"), L("Which ramp will send the car farthest?", "¿Qué rampa lo mandará más lejos?"), [1, 2, 3].map(h => ({ t: name(h), ok: true })), () => test(1)); };
    const test = h => { scene && scene.ramp(h);
      setPanel(head("🚗", `${L("Test", "Prueba")} ${h}/3`, L(`This is the ${name(h)}. Let go and count the white lines.`, `Es la ${name(h)}. Suelta el coche y cuenta las líneas blancas.`)) + act(L("Let go", "Soltar"))); say(name(h));
      panel.querySelector("#act").onclick = e => { e.target.remove(); sfx.play("click"); scene && scene.roll(DIST[h]); later(() => { panel.insertAdjacentHTML("beforeend", `<div id="box"></div>`);
        const d = DIST[h]; choice(panel.querySelector("#box"), L("How many lines did it reach?", "¿A cuántas líneas llegó?"), [d - 1, d, d + 2].map(v => ({ t: String(v), ok: v === d, hook: L("Count the lines up to the car.", "Cuenta las líneas hasta el coche.") })), () => { run.got.push([h, d]); later(() => h < 3 ? test(h + 1) : sum(), 500); }); }, 2600); }; };
    const sum = () => { setPanel(head("📊", L("Your results", "Tus resultados"), L("Each square is one line.", "Cada cuadro es una línea.")) + run.got.map(([h, d]) => `<p class="em-line"><b>${name(h)}</b><br>${"🟥".repeat(d)} ${d}</p>`).join("") + `<div id="box"></div>`);
      choice(panel.querySelector("#box"), L("What did you find?", "¿Qué descubriste?"), [{ t: L("Higher ramp, farther roll", "Más alta, llega más lejos"), ok: true }, { t: L("Higher ramp, shorter roll", "Más alta, llega menos lejos"), ok: false, hook: L("Compare your red squares.", "Compara los cuadros rojos.") }], () => finishJob("force")); };
    guess();
  }

  /* 4: engineering design - ask, imagine, plan, build, test, improve. */
  function stemJob() {
    run = { id: "stem", tries: [], mat: 1, sup: 0 }; scene && scene.go("stem"); scene && scene.bridge(3, 0);
    const MAT = [, L("Paper", "Papel"), L("Cardboard", "Cartón"), L("Wood", "Madera")];
    const SUP = [L("no post", "sin pilar"), L("one post", "un pilar"), L("two posts", "dos pilares")];
    const cap = () => [0, 1, 3, 5][run.mat] + [0, 2, 4][run.sup];
    const start = () => ask("🌉", L("Ask", "Pregunta"), L("The village needs a bridge that holds 8 crates.", "El pueblo necesita un puente que aguante 8 cajas."), L("What is the problem to solve?", "¿Qué problema hay que resolver?"), L("Get 8 crates across safely", "Cruzar 8 cajas con seguridad"), [L("Paint the river blue", "Pintar el río de azul"), L("Make the crates smaller", "Hacer las cajas pequeñas")], L("Read the village's need again.", "Lee otra vez lo que pide el pueblo."), () => plan(), "bridge");
    const plan = () => {
      scene && scene.bridge(run.mat, run.sup);
      setPanel(head("✏️", run.tries.length ? L("Improve your plan", "Mejora tu plan") : L("Imagine and plan", "Imagina y planea"), L("Choose a material and posts. Then test.", "Elige material y pilares. Después prueba."))
        + `<p class="em-line"><b>${L("Material", "Material")}</b></p><div class="em-opts">${[1, 2, 3].map(m => `<button type="button" class="em-opt${m === run.mat ? " ok" : ""}" aria-pressed="${m === run.mat}" data-m="${m}">${MAT[m]}</button>`).join("")}</div>`
        + `<p class="em-line"><b>${L("Posts", "Pilares")}</b></p><div class="em-opts">${[0, 1, 2].map(s => `<button type="button" class="em-opt${s === run.sup ? " ok" : ""}" aria-pressed="${s === run.sup}" data-s="${s}">${SUP[s]}</button>`).join("")}</div>` + act(L("Build and test", "Construir y probar")));
      say(L("Plan your bridge.", "Planea tu puente."));
      panel.querySelectorAll("[data-m],[data-s]").forEach(b => b.onclick = () => { if (b.dataset.m) run.mat = +b.dataset.m; else run.sup = +b.dataset.s; sfx.play("click"); plan(); });
      panel.querySelector("#act").onclick = test;
    };
    const test = () => {
      const c = cap(); let n = 0; scene && scene.bridge(run.mat, run.sup);
      setPanel(head("📦", L("Test", "Prueba"), L("Add one crate at a time. Count how many it holds.", "Añade cajas de una en una. Cuenta cuántas aguanta.")) + act(L("Add a crate", "Añadir una caja")) + `<p class="em-fact" id="info" role="status">0</p>`);
      panel.querySelector("#act").onclick = e => { n++; const broke = n > c; scene && scene.load(n, broke ? .9 : .05 + .4 * n / c, broke); sfx.play(broke ? "bad" : "click");
        panel.querySelector("#info").textContent = broke ? L(`It gave way at crate ${n}. It held ${c}.`, `Se rompió con la caja ${n}. Aguantó ${c}.`) : L(`Holding ${n}`, `Aguanta ${n}`);
        if (broke || n === 8) { e.target.remove(); run.tries.push([`${MAT[run.mat]}, ${SUP[run.sup]}`, Math.min(n, c)]); say(panel.querySelector("#info").textContent); later(record, 1600); } };
    };
    const record = () => { const ok = run.tries[run.tries.length - 1][1] >= 8;
      setPanel(head("📋", ok ? L("It works!", "¡Funciona!") : L("Not yet", "Todavía no"), ok ? L("Your bridge held 8 crates.", "Tu puente aguantó 8 cajas.") : L("Engineers test, then change the design.", "Los ingenieros prueban y cambian el diseño.")) + run.tries.map(([d, n], i) => `<p class="em-line"><b>${i + 1}. ${d}</b><br>${"📦".repeat(n) || "–"} ${n}</p>`).join("") + act(ok ? L("Finish my project", "Terminar mi proyecto") : L("Improve it", "Mejorarlo")));
      panel.querySelector("#act").onclick = () => { if (!ok) return plan(); ask("🌉", L("Think back", "Reflexiona"), L("Look at your design.", "Mira tu diseño."), L("What made your bridge stronger?", "¿Qué hizo más fuerte tu puente?"), L("Strong material and posts", "Material fuerte y pilares"), [L("A brighter colour", "Un color más vivo")], L("Compare your tests.", "Compara tus pruebas."), () => finishJob("stem")); }; };
    start();
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
  function startJob(id) { panel.innerHTML = ""; ({ life: lifeJob, earth: earthJob, force: forceJob, stem: stemJob })[id](); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Year Champion!", "¡Campeón del año!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You reviewed life, earth and forces, then built a bridge that works.", "Has repasado la vida, la Tierra y las fuerzas, y has construido un puente que funciona.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("life"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("3D islands", "Islas en 3D"), onSpace: () => panel.querySelector("#act")?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__voyage = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
