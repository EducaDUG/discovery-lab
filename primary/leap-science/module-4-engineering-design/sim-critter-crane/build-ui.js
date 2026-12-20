/* Critter Crane - three problems, one engineering process: Ask, Imagine, Plan, Create, Test, Improve.
   Progress lives in api.state. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=28";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=28";
import { initScene } from "./build-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const img = (id, alt, cls = "cc-photo") => `<img class="${cls}" src="photos/${id}.jpg" alt="${alt}">`;

const STEPS = () => [["ask", "❓", L("Ask", "Pregunta")], ["imagine", "💡", L("Imagine", "Imagina")], ["plan", "📐", L("Plan", "Planea")], ["create", "🏗️", L("Create", "Crea")], ["test", "🧪", L("Test", "Prueba")], ["improve", "🔧", L("Improve", "Mejora")]];
const JOBS = () => [
  { id: "bridge", icon: "🌉", photo: "bridge", title: L("Bear's bridge", "El puente del oso"), story: L("Bear wants the berries across the river. Bear cannot cross!", "El oso quiere las bayas del otro lado del río. ¡No puede cruzar!"),
    problem: L("Bear needs a safe way over the river.", "El oso necesita cruzar el río sin peligro."), wrong: [L("Bear needs a new hat.", "El oso necesita un sombrero nuevo."), L("The river needs more fish.", "El río necesita más peces.")],
    good: [L("Build a bridge", "Construir un puente"), L("Make a stepping path", "Hacer un camino de piezas")], silly: L("Wish really hard", "Desearlo muy fuerte") },
  { id: "raft", icon: "🛶", photo: "raft", title: L("Hedgehog's raft", "La balsa del erizo"), story: L("Hedgehog has 3 picnic baskets to float across.", "El erizo tiene 3 cestas de picnic que debe llevar flotando."),
    problem: L("The baskets must float across and stay dry.", "Las cestas deben cruzar flotando y sin mojarse."), wrong: [L("The baskets need a new colour.", "Las cestas necesitan otro color."), L("Hedgehog needs to sleep.", "El erizo necesita dormir.")],
    good: [L("Build a raft", "Construir una balsa"), L("Make a floating box", "Hacer una caja flotante")], silly: L("Throw the baskets", "Lanzar las cestas") },
  { id: "tower", icon: "🗼", photo: "tower", title: L("Squirrel's lookout", "El mirador de la ardilla"), story: L("Squirrel wants to see over the trees. A windy day is coming!", "La ardilla quiere ver por encima de los árboles. ¡Viene un día de viento!"),
    problem: L("We need a tall tower that stays up in wind.", "Necesitamos una torre alta que aguante el viento."), wrong: [L("We need a tower that is very soft.", "Necesitamos una torre muy blanda."), L("We need to stop all the wind.", "Necesitamos parar todo el viento.")],
    good: [L("Stack a tower", "Apilar una torre"), L("Build a lookout", "Construir un mirador")], silly: L("Jump very high", "Saltar muy alto") },
];
const MATS = () => ({ straw: ["🌾", L("Straw", "Paja")], planks: ["🟫", L("Planks", "Tablas")], logs: ["🪵", L("Logs", "Troncos")], stones: ["🪨", L("Stones", "Piedras")], barrels: ["🛢️", L("Empty barrels", "Barriles vacíos")], blocks: ["🧱", L("Blocks", "Bloques")] });
const HOLD = { straw: 1, planks: 3, logs: 5 }, FLOAT = { stones: 0, logs: 2, barrels: 3 };
const SHAPES = { thin: [1, 1, 1, 1], wide: [3, 2, 1, 1], middle: [2, 2, 1, 1] };
const RANKS = () => [[0, L("New Builder", "Constructor novato")], [60, L("Junior Engineer", "Ingeniero júnior")], [150, L("Bridge Boss", "Jefe de puentes")], [240, L("Master Engineer", "Maestro ingeniero")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.job ??= null; st.step ??= "ask"; st.design ??= {}; st.tries ??= {}; st.log ??= []; st.sorted ??= false;
  const root = document.createElement("div"); root.className = "cc";
  root.innerHTML = `
    <div class="cc-top"><div class="cc-rank"><span class="cc-av" aria-hidden="true">🦫</span><div><b id="rname"></b><div class="cc-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="cc-jobs" id="jobs" role="group" aria-label="${L("Jobs", "Encargos")}"></div><span id="mute"></span></div>
    <ol class="cc-steps" id="steps"></ol>
    <div class="cc-game">
      <div class="cc-view" id="view"><div class="cc-keys" aria-hidden="true">⬅️➡️ ${L("swing", "gira")} · ⬆️⬇️ ${L("reach", "estira")} · <b>${L("Space", "Espacio")}</b> ${L("grab / drop", "coger / soltar")}</div></div>
      <div class="cc-side"><div class="cc-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🦫</span><span id="say"></span></div><div class="cc-panel" id="panel"></div></div></div>
    <div id="bonus"></div><div class="cc-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, run = 0, saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "cc-coach " + k; };
  const job = () => JOBS().find(j => j.id === st.job);
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), R = RANKS(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a;
    q("#rname").textContent = R[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (R[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#jobs").innerHTML = JOBS().map(j => `<button type="button" data-job="${j.id}" aria-pressed="${j.id === st.job}">${j.icon} ${j.title}${st.done[j.id] ? " ✅" : ""}</button>`).join("") + `<button type="button" data-job="who" aria-pressed="${st.job === "who"}">🔬 ${L("Who does it?", "¿Quién lo hace?")}${st.sorted ? " ✅" : ""}</button>`;
    const i = STEPS().findIndex(s => s[0] === st.step);
    q("#steps").innerHTML = STEPS().map((s, n) => `<li class="${n === i ? "on" : n < i ? "past" : ""}" ${n === i ? 'aria-current="step"' : ""}><span aria-hidden="true">${s[1]}</span> ${s[2]}</li>`).join(""); };
  const gain = n => { const before = rankOf(); st.xp += n; sfx.play("correct", { streak: before + 1 }); const p = document.createElement("div"); p.className = "cc-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300);
    if (rankOf() > before) sfx.play("levelup"); top(); save(); };
  const h = html => { panel.innerHTML = html; panel.scrollTop = 0; return panel; };
  const btn = (label, fn, cls = "btn cc-wide") => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = label; b.onclick = fn; panel.append(b); return b; };
  function choose(opts, hint, onRight, keep) {
    const row = document.createElement("div"); row.className = "cc-choices";
    (keep ? opts : shuffle(opts)).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = o.html;
      b.onclick = () => { if (!o.ok) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + hint, "bad"); return; }
        if (row.dataset.done) return; row.dataset.done = 1; b.classList.add("yes"); const r = run; setTimeout(() => { if (r === run) onRight(o); }, 600); };
      row.append(b); });
    panel.append(row); return row;
  }
  const go = step => { st.step = step; save(); render(); };
  function render() {
    run++; top();
    if (st.job === "who") return who();
    const j = job(); if (!j) return welcome();
    ({ ask, imagine, plan, create, test, improve, done })[st.step](j);
  }
  function welcome() {
    h(`<h3>🦫 ${L("Beaver's Building Yard", "El taller del castor")}</h3>${img("engineer", L("An engineer at work", "Una ingeniera trabajando"))}<p class="cc-big">${L("Engineers solve problems by designing things. Pick a job above!", "Los ingenieros resuelven problemas diseñando cosas. ¡Elige un encargo arriba!")}</p>`);
    say(L("Three friends need help. You drive the crane!", "Tres amigos necesitan ayuda. ¡Tú manejas la grúa!"));
  }
  function ask(j) {
    h(`<h3>❓ ${L("Ask: what is the problem?", "Pregunta: ¿cuál es el problema?")}</h3>${img(j.photo, j.title)}<p class="cc-big">${j.story}</p>`); say(j.story);
    choose([{ html: j.problem, ok: true }, ...j.wrong.map(x => ({ html: x }))], L("Read the story again. What is wrong?", "Lee la historia otra vez. ¿Qué pasa?"), () => { gain(10); go("imagine"); });
  }
  function imagine(j) {
    h(`<h3>💡 ${L("Imagine: ideas!", "Imagina: ¡ideas!")}</h3><p class="cc-big">${L("Tap an idea that could work. Engineers think of more than one.", "Toca una idea que pueda funcionar. Los ingenieros piensan en más de una.")}</p>`); say(L("Which idea could really solve it?", "¿Qué idea podría resolverlo de verdad?"));
    let n = 0; const row = document.createElement("div"); row.className = "cc-choices"; panel.append(row);
    shuffle([...j.good.map(x => [x, true]), [j.silly, false]]).forEach(([t, ok]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t;
      b.onclick = () => { if (!ok) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; return say(L("💡 Fun, but we cannot build that.", "💡 Divertido, pero eso no se puede construir."), "bad"); }
        b.classList.add("yes"); b.disabled = true; sfx.play("pickup"); if (++n === j.good.length) { gain(10); const r = run; setTimeout(() => r === run && go("plan"), 700); } else say(L("Good idea! Can you find one more?", "¡Buena idea! ¿Encuentras otra más?"), "good"); };
      row.append(b); });
  }
  const M = k => `<b>${MATS()[k][0]}</b><span>${MATS()[k][1]}</span>`;
  function plan(j) {
    const d = st.design[j.id] ||= {}; const n = st.tries[j.id] || 0;
    h(`<h3>📐 ${L("Plan your design", "Planea tu diseño")}${n ? ` · ${L("try", "intento")} ${n + 1}` : ""}</h3>`);
    const sect = (title, opts, key) => { panel.insertAdjacentHTML("beforeend", `<p class="cc-big">${title}</p>`); const row = document.createElement("div"); row.className = "cc-choices"; panel.append(row);
      opts.forEach(([v, html]) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = html; b.setAttribute("aria-pressed", String(d[key] === v)); b.onclick = () => { d[key] = v; save(); sfx.play("click"); [...row.children].forEach(c => c.setAttribute("aria-pressed", String(c === b))); sum(); }; row.append(b); }); };
    let ready, text;
    if (j.id === "bridge") { panel.insertAdjacentHTML("beforeend", `<p class="cc-fact">🐻 ${L("Bear pushes down with <b>8</b>. Your bridge must hold 8 or more.", "El oso empuja con <b>8</b>. Tu puente debe aguantar 8 o más.")}</p>`);
      sect(L("Material", "Material"), Object.keys(HOLD).map(k => [k, M(k) + `<small>${L("holds", "aguanta")} ${HOLD[k]}</small>`]), "mat");
      sect(L("Posts under the bridge (each adds 3)", "Postes bajo el puente (cada uno suma 3)"), [0, 1, 2].map(v => [v, `<b>${v}</b><span>+${v * 3}</span>`]), "posts");
      ready = () => d.mat in HOLD && d.posts != null; text = () => L("Predict: how much will it hold?", "Predice: ¿cuánto aguantará?"); }
    if (j.id === "raft") { panel.insertAdjacentHTML("beforeend", `<p class="cc-fact">🧺 ${L("3 baskets. Each basket weighs <b>2</b>.", "3 cestas. Cada cesta pesa <b>2</b>.")}</p>`);
      sect(L("Material", "Material"), Object.keys(FLOAT).map(k => [k, M(k) + `<small>${L("floats", "flota")} ${FLOAT[k]}</small>`]), "mat");
      sect(L("How many pieces?", "¿Cuántas piezas?"), [1, 2, 3, 4].map(v => [v, `<b>${v}</b>`]), "count");
      ready = () => d.mat in FLOAT && d.count; text = () => L("First: how heavy are 2 + 2 + 2?", "Primero: ¿cuánto pesan 2 + 2 + 2?"); }
    if (j.id === "tower") { d.mat = "blocks"; panel.insertAdjacentHTML("beforeend", `<p class="cc-fact">🐿️ ${L("The tower must be <b>4</b> rows tall and stay up in wind.", "La torre debe tener <b>4</b> filas y aguantar el viento.")}</p>`);
      const pic = a => `<span class="cc-stack">${a.slice().reverse().map(n => `<i>${"🟧".repeat(n)}</i>`).join("")}</span>`;
      sect(L("Shape", "Forma"), Object.entries(SHAPES).map(([k, a]) => [k, pic(a) + `<small>${a.reduce((x, y) => x + y)} ${L("blocks", "bloques")}</small>`]), "shape");
      ready = () => d.shape in SHAPES; text = () => L("Look at the bottom row. Which shape feels steady?", "Mira la fila de abajo. ¿Qué forma parece firme?"); }
    const out = document.createElement("p"); out.className = "cc-fact"; panel.append(out);
    const build = btn("🏗️ " + L("Start building", "Empezar a construir"), () => go("create"));
    function sum() { build.disabled = !ready(); out.hidden = !ready() || j.id === "tower";
      if (ready() && j.id === "bridge") out.innerHTML = `${L("It holds", "Aguanta")}: ${HOLD[d.mat]} + ${d.posts * 3} = <b>?</b>`;
      if (ready() && j.id === "raft") out.innerHTML = `${L("It floats", "Hace flotar")}: ${Array(d.count).fill(FLOAT[d.mat]).join(" + ")} = <b>?</b>`; }
    sum(); say(text());
  }
  const need = () => { const d = st.design[st.job]; return st.job === "bridge" ? 3 : st.job === "raft" ? d.count : SHAPES[d.shape].reduce((a, b) => a + b); };
  const opts = d => ({ posts: d.posts, count: d.count, layers: d.shape ? SHAPES[d.shape] : null });
  function create(j) {
    const d = st.design[j.id], total = need();
    h(`<h3>🏗️ ${L("Create it with the crane", "Constrúyelo con la grúa")}</h3><p class="cc-big">${L("1. Move the hook over the yellow arrow. 2. Press Space to grab. 3. Carry it to the next ring and press Space.", "1. Lleva el gancho a la flecha amarilla. 2. Pulsa Espacio para coger. 3. Llévalo al siguiente aro y pulsa Espacio.")}</p><p class="cc-count" id="cnt">0 / ${total}</p>`);
    btn("🤖 " + L("Crane helper: do one step", "Ayuda de grúa: hacer un paso"), () => scene ? scene.auto() : placed(total, total), "cc-link");
    if (!scene) return void placed(total, total);
    scene.setChallenge(j.id); scene.plan(d.mat, opts(d)); scene.focus();
    say(L("Arrows move the crane. Space grabs.", "Las flechas mueven la grúa. Espacio coge."));
  }
  function placed(n, total) {
    if (st.step !== "create") return; const c = q("#cnt"); if (c) c.textContent = `${n} / ${total}`; sfx.play("pickup");
    if (n < total) return say(L(`${n} in place. ${total - n} to go!`, `${n} colocadas. ¡Quedan ${total - n}!`), "good");
    gain(20); say(L("Built! Now test it.", "¡Construido! Ahora pruébalo."), "good"); const r = run; setTimeout(() => r === run && go("test"), 900);
  }
  const result = () => { const d = st.design[st.job];
    if (st.job === "bridge") { const v = HOLD[d.mat] + d.posts * 3; return { v, pass: v >= 8, sum: `${HOLD[d.mat]} + ${d.posts * 3}` }; }
    if (st.job === "raft") { const v = FLOAT[d.mat] * d.count; return { v, pass: v >= 6, sum: Array(d.count).fill(FLOAT[d.mat]).join(" + ") }; }
    return { v: SHAPES[d.shape][0], pass: d.shape !== "thin" }; };
  function test(j) {
    const res = result(), d = st.design[j.id];
    h(`<h3>🧪 ${L("Test: what do you predict?", "Prueba: ¿qué predices?")}</h3><p class="cc-big">${L("Will your design work?", "¿Funcionará tu diseño?")}</p>`); say(L("Guess first, then watch.", "Primero adivina y luego mira."));
    const row = choose([{ html: `<b>👍</b><span>${L("It will work", "Funcionará")}</span>`, ok: true, yes: true }, { html: `<b>👎</b><span>${L("It will fail", "Fallará")}</span>`, ok: true, yes: false }], "", async o => {
      const r = run; say(L("Testing…", "Probando…")); sfx.play("whoosh");
      if (scene) { if (scene.count() < need()) { scene.setChallenge(j.id); scene.plan(d.mat, opts(d)); for (let i = 0; i < need() * 2; i++) { scene.auto(); await new Promise(ok => setTimeout(ok, 800)); if (r !== run) return; } }
        await scene.test(res.pass); }
      if (r !== run) return; show(j, res, o.yes === res.pass); }, true);
    row.classList.add("cc-two");
  }
  function show(j, res, guessed) {
    const d = st.design[j.id]; st.tries[j.id] = (st.tries[j.id] || 0) + 1;
    st.log.push(`${j.id}: ${d.mat}${j.id === "bridge" ? ` + ${d.posts} posts` : ""}${j.id === "raft" ? ` x${d.count}` : ""}${j.id === "tower" ? ` ${d.shape}` : ""} - ${res.pass ? "worked" : "failed"}`);
    const why = j.id === "bridge" ? L(`It holds ${res.sum} = <b>${res.v}</b>. Bear pushes with 8.`, `Aguanta ${res.sum} = <b>${res.v}</b>. El oso empuja con 8.`)
      : j.id === "raft" ? L(`It floats ${res.sum} = <b>${res.v}</b>. The baskets weigh 6.`, `Hace flotar ${res.sum} = <b>${res.v}</b>. Las cestas pesan 6.`)
      : res.pass ? L("A wide bottom keeps the tower steady.", "Una base ancha mantiene firme la torre.") : L("A thin bottom tips over easily in wind.", "Una base estrecha se vuelca fácil con el viento.");
    h(`<h3>${res.pass ? "🎉 " + L("It works!", "¡Funciona!") : "💦 " + L("It failed. Great clue!", "Falló. ¡Gran pista!")}</h3><p class="cc-big">${why}</p>${guessed ? `<p class="cc-fact">🔮 ${L("Your prediction was right!", "¡Tu predicción acertó!")}</p>` : ""}`);
    say(res.pass ? L("Your friend is happy!", "¡Tu amigo está feliz!") : L("Engineers learn from tests. Let us improve it.", "Los ingenieros aprenden de las pruebas. Vamos a mejorarlo."), res.pass ? "good" : "bad");
    sfx.play(res.pass ? "win" : "wrong"); if (guessed) gain(5); else save();
    if (res.pass) btn("➜ " + L("Finish the job", "Terminar el encargo"), () => { if (!st.done[j.id]) { st.done[j.id] = true; st.explored[j.id] = true; gain(30); } go("done"); });
    else btn("🔧 " + L("Improve it", "Mejorarlo"), () => go("improve"));
    top();
  }
  function improve(j) {
    h(`<h3>🔧 ${L("Improve: what should change?", "Mejora: ¿qué cambiamos?")}</h3>${img(j.photo, j.title)}`); say(L("Change one thing and test again.", "Cambia una cosa y vuelve a probar."));
    const good = j.id === "bridge" ? L("Stronger material or more posts", "Material más fuerte o más postes") : j.id === "raft" ? L("Pieces that float more, or more of them", "Piezas que floten más, o más piezas") : L("A wider bottom row", "Una fila de abajo más ancha");
    choose([{ html: good, ok: true }, { html: L("Paint it a new colour", "Pintarlo de otro color") }, { html: L("Test it again, the same", "Probarlo otra vez, igual") }], L("What would make it stronger or steadier?", "¿Qué lo haría más fuerte o firme?"), () => { st.explored.improve = true; gain(10); go("plan"); });
  }
  function done(j) {
    const all = Object.keys(st.done).length === 3;
    h(`<h3>✅ ${j.title}</h3>${img(j.photo, j.title)}<p class="cc-big">${L("You asked, imagined, planned, created and tested. That is engineering!", "Preguntaste, imaginaste, planeaste, creaste y probaste. ¡Eso es ingeniería!")}</p>`);
    const nxt = JOBS().find(x => !st.done[x.id]);
    if (nxt) btn(`${nxt.icon} ${nxt.title} ➜`, () => start(nxt.id)); else if (!st.sorted) btn("🔬 " + L("Who does it? ➜", "¿Quién lo hace? ➜"), () => start("who"));
    btn("🔁 " + L("Try another design", "Probar otro diseño"), () => go("plan"), "cc-link");
    if (all && st.sorted) finish();
  }
  const CARDS = () => [["sci", L("Asks: why does ice melt?", "Pregunta: ¿por qué se derrite el hielo?")], ["eng", L("Designs a box that keeps ice cold", "Diseña una caja que conserva el hielo")], ["sci", L("Studies how beavers live", "Estudia cómo viven los castores")], ["eng", L("Builds a strong new bridge", "Construye un puente nuevo y fuerte")]];
  function who(i = 0) {
    const c = CARDS()[i];
    if (!c) { st.sorted = true; st.explored.who = true; save(); top(); h(`<h3>✅ ${L("Great sorting!", "¡Muy bien ordenado!")}</h3><p class="cc-big">${L("Scientists ask how the world works. Engineers design things that solve problems. They help each other!", "Los científicos preguntan cómo funciona el mundo. Los ingenieros diseñan cosas que resuelven problemas. ¡Se ayudan!")}</p>`);
      if (Object.keys(st.done).length === 3) finish(); return; }
    h(`<h3>🔬 ${L("Scientist or engineer?", "¿Científico o ingeniero?")} ${i + 1}/4</h3><p class="cc-fact">${c[1]}</p>`); say(c[1]);
    choose([["sci", "scientist", L("Scientist", "Científico")], ["eng", "engineer", L("Engineer", "Ingeniero")]].map(([k, p, n]) => ({ html: `${img(p, n, "cc-thumb")}<span>${n}</span>`, ok: k === c[0] })), L("Is this person finding out, or making something?", "¿Está averiguando algo o fabricando algo?"), () => { gain(5); run++; who(i + 1); }, true);
  }
  function finish() {
    if (st.finished) return; st.finished = true; save(); sfx.play("win");
    const c = document.createElement("div"); c.className = "cc-fin"; c.innerHTML = `<div><div style="font-size:60px">🏅</div><h3>${L("All jobs complete!", "¡Todos los encargos completados!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Now do the quiz below and play the bonus game!", "¡Ahora haz el quiz y juega al juego extra!")}</p><button type="button" class="btn">${L("Keep building", "Seguir construyendo")}</button></div>`;
    c.querySelector("button").onclick = () => c.remove(); view.append(c);
  }
  function start(id) {
    st.job = id; if (id !== "who") { st.step = st.done[id] ? "done" : "ask"; scene && scene.setChallenge(id); } else st.step = "done"; save(); render();
  }
  q("#jobs").addEventListener("click", e => { const b = e.target.closest("[data-job]"); if (b) start(b.dataset.job); });

  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, v]) => `${k}: ${v.author.replace(/</g, "&lt;")} (<a href="${v.page}" target="_blank" rel="noopener">${v.license}</a>)`).join(" · "); }).catch(() => {});
  q("#bonus").append(mysteryCard({ lang: getLang(), exclude: [], questions: [
    { type: "order", topic: L("Engineering", "Ingeniería"), q: L("Put the engineer's steps in order", "Ordena los pasos del ingeniero"), items: [L("Ask", "Preguntar"), L("Imagine", "Imaginar"), L("Plan", "Planear"), L("Create", "Crear"), L("Test", "Probar")], hook: L("Ask, imagine, plan, create, test, then improve!", "¡Preguntar, imaginar, planear, crear, probar y mejorar!") },
    { q: L("Your bridge breaks in a test. What next?", "Tu puente se rompe en la prueba. ¿Qué haces?"), options: [L("Improve it", "Mejorarlo"), L("Give up", "Rendirte"), L("Hide it", "Esconderlo")], answer: 0, hook: L("A failed test is a clue.", "Una prueba fallida es una pista.") },
    { q: L("Which one floats best?", "¿Cuál flota mejor?"), options: [L("Empty barrel", "Barril vacío"), L("Big stone", "Piedra grande"), L("Iron nail", "Clavo de hierro")], answer: 0, hook: L("It is full of air.", "Está lleno de aire.") },
    { q: L("Which tower stands up best in wind?", "¿Qué torre aguanta mejor el viento?"), options: [L("Wide at the bottom", "Ancha por abajo"), L("Thin at the bottom", "Estrecha por abajo"), L("Wide at the top", "Ancha por arriba")], answer: 0, hook: L("A wide base is steady.", "Una base ancha es firme.") },
    { q: "3 + 6 = ?", options: ["9", "8", "10"], answer: 0, hook: L("Planks hold 3, plus two posts make 6 more.", "Las tablas aguantan 3, y dos postes suman 6.") },
    { q: "2 + 2 + 2 = ?", options: ["6", "4", "8"], answer: 0, hook: L("Three baskets of 2.", "Tres cestas de 2.") },
    { type: "match", topic: L("Jobs", "Trabajos"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("bridge", "el puente"), L("cross a river", "cruzar un río")], [L("raft", "la balsa"), L("float", "flotar")], [L("tower", "la torre"), L("see far", "ver lejos")], [L("house", "la casa"), L("shelter", "refugio")]], hook: L("Every design solves a problem.", "Cada diseño resuelve un problema.") },
  ], onFinish() { st.explored.bonus = true; save(); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  render();
  initScene(view, { reduced, onPlace: placed, onGrab: () => { sfx.play("click"); say(L("Got it! Carry it to the ring.", "¡Cogido! Llévalo al aro.")); }, onMiss: k => say(k === "pile" ? L("Move the hook over the pile, near the yellow arrow.", "Lleva el gancho sobre el montón, junto a la flecha amarilla.") : L("Almost! Move the hook over the yellow ring.", "¡Casi! Lleva el gancho sobre el aro amarillo."), "bad") })
    .then(s => { scene = s; window.__cc = { st, scene, start, go };
      if (!s) view.innerHTML = `<p class="cc-nogl">${L("3D is not available here. You can still design and test.", "El 3D no está disponible. Aún puedes diseñar y probar.")}</p>`;
      else if (st.job && st.job !== "who") { s.setChallenge(st.job); if (st.step === "create") render(); } });
}
