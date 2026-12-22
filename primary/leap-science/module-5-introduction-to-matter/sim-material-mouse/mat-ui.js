/* Material Mouse - four quests in a giant playroom: Scan (properties), Float or Sink (predict + test), Sort (hard / soft), Design (pick the right material). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=29";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./mat-scene.js?v=2";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const img = (id, alt, cls = "mm-photo") => `<img class="${cls}" src="photos/${id}.jpg" alt="${alt}" onerror="this.style.display='none'">`;

const IDS = ["wood", "ball", "spoon", "marble", "sponge", "duck"];
const TOY = () => ({
  wood: { name: L("Wooden block", "Bloque de madera"), colour: L("brown", "marrón"), shape: L("square", "cuadrado"), feel: "hard", shine: "dull", see: "no", floats: true, sort: "hard" },
  ball: { name: L("Rubber ball", "Pelota de goma"), colour: L("red", "roja"), shape: L("round", "redonda"), feel: "soft", shine: "shiny", see: "no", floats: true, sort: "soft" },
  spoon: { name: L("Metal spoon", "Cuchara de metal"), colour: L("silver", "plateada"), shape: L("long", "larga"), feel: "hard", shine: "shiny", see: "no", floats: false, sort: "hard" },
  marble: { name: L("Glass marble", "Canica de vidrio"), colour: L("blue", "azul"), shape: L("round", "redonda"), feel: "hard", shine: "shiny", see: "yes", floats: false, sort: "hard" },
  sponge: { name: L("Sponge", "Esponja"), colour: L("yellow", "amarilla"), shape: L("square", "cuadrada"), feel: "soft", shine: "dull", see: "no", floats: true, sort: "soft" },
  duck: { name: L("Rubber duck", "Patito de goma"), colour: L("yellow", "amarillo"), shape: L("round", "redondo"), feel: "soft", shine: "shiny", see: "no", floats: true, sort: "soft" },
});
const W = () => ({ hard: L("hard", "duro"), soft: L("soft", "blando"), shiny: L("shiny", "brillante"), dull: L("dull", "mate"), yes: L("see-through", "transparente"), no: L("not see-through", "opaco") });
/* one check question per toy: [question, [options], answer index] */
const SCANQ = () => ({
  wood: [L("Is the wooden block hard or soft?", "¿El bloque de madera es duro o blando?"), [L("Hard", "Duro"), L("Soft", "Blando")], 0],
  ball: [L("What shape is the ball?", "¿Qué forma tiene la pelota?"), [L("Round", "Redonda"), L("Flat", "Plana")], 0],
  spoon: [L("Is the spoon shiny or dull?", "¿La cuchara es brillante o mate?"), [L("Shiny", "Brillante"), L("Dull", "Mate")], 0],
  marble: [L("Can you see through the marble?", "¿Puedes ver a través de la canica?"), [L("No", "No"), L("Yes", "Sí")], 1],
  sponge: [L("Is the sponge soft or hard?", "¿La esponja es blanda o dura?"), [L("Hard", "Dura"), L("Soft", "Blanda")], 1],
  duck: [L("What colour is the duck?", "¿De qué color es el patito?"), [L("Blue", "Azul"), L("Yellow", "Amarillo")], 1],
});
const DESIGNS = () => [
  { id: "umbrella", icon: "☂️", title: L("Umbrella for the mouse", "Paraguas para el ratón"), need: L("Rain must NOT soak through.", "La lluvia NO debe atravesarlo."), opts: [["paper", L("Paper", "Papel")], ["cotton", L("Cloth", "Tela")], ["plastic", L("Plastic", "Plástico")]], good: "plastic",
    why: L("Plastic does not let water soak in. Paper and cloth drink water.", "El plástico no deja pasar el agua. El papel y la tela se empapan."), bad: { paper: L("The paper got soggy and the mouse got wet!", "¡El papel se empapó y el ratón se mojó!"), cotton: L("The cloth soaked up the rain. Wet mouse!", "¡La tela absorbió la lluvia! Ratón mojado.") } },
  { id: "boat", icon: "⛵", title: L("Boat for the mouse", "Barco para el ratón"), need: L("A solid block must FLOAT on water.", "Un bloque macizo debe FLOTAR en el agua."), opts: [["wood", L("Wood", "Madera")], ["metal", L("Metal", "Metal")], ["glass", L("Glass", "Vidrio")]], good: "wood",
    why: L("Wood is light for its size, so it floats. Solid metal and glass sink.", "La madera es ligera para su tamaño y flota. El metal y el vidrio macizos se hunden."), bad: { metal: L("Splash! The solid metal sank like the spoon.", "¡Plaf! El metal macizo se hundió como la cuchara."), glass: L("Glug glug! The glass sank like the marble.", "¡Glub glub! El vidrio se hundió como la canica.") } },
  { id: "window", icon: "🪟", title: L("Window for the mouse house", "Ventana para la casa del ratón"), need: L("Sunlight must get IN, so we can see through it.", "La luz debe ENTRAR y se debe ver a través."), opts: [["wood", L("Wood", "Madera")], ["glass", L("Glass", "Vidrio")], ["metal", L("Metal", "Metal")]], good: "glass",
    why: L("Glass is see-through. Light passes through it.", "El vidrio es transparente. La luz lo atraviesa."), bad: { wood: L("It is dark inside. Wood is not see-through.", "Está oscuro. La madera no es transparente."), metal: L("It is dark inside. Metal is not see-through.", "Está oscuro. El metal no es transparente.") } },
];
const PH = { plastic: "umbrella", paper: "paper", cotton: "cotton", wood: "wood", metal: "spoon", glass: "marble" };
const QUESTS = () => [["scan", "🔍", L("Scan toys", "Escanea")], ["float", "🛁", L("Float or sink", "Flota o se hunde")], ["sort", "🧺", L("Sort", "Ordena")], ["design", "🏠", L("Design", "Diseña")]];
const RANKS = () => [[0, L("Tiny Scout", "Explorador diminuto")], [60, L("Matter Detective", "Detective de la materia")], [140, L("Material Master", "Maestro de materiales")], [220, L("Super Scientist", "Supercientífico")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.quest ??= null; st.scanned ??= {}; st.checked ??= {}; st.floatRes ??= {}; st.sorted ??= {}; st.designs ??= {}; st.done ??= {}; st.tries ??= 0;
  const root = document.createElement("div"); root.className = "mm";
  root.innerHTML = `
    <div class="mm-top"><div class="mm-rank"><span class="mm-av" aria-hidden="true">🐭</span><div><b id="rname"></b><div class="mm-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="mm-jobs mm-quests" id="quests" role="group" aria-label="${L("Quests", "Misiones")}"></div><span id="mute"></span></div>
    <div class="mm-game">
      <div class="mm-view" id="view"><div class="mm-keys" aria-hidden="true">⬅️➡️ ${L("turn", "gira")} · ⬆️⬇️ ${L("roll", "rueda")} · <b>${L("Space", "Espacio")}</b> ${L("scan / hop", "escanear / saltar")}</div></div>
      <div class="mm-side"><div class="mm-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🐭</span><span id="say"></span></div><div class="mm-panel" id="panel"></div></div></div>
    <div id="bonus"></div><div class="mm-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, run = 0, saveT = 0, cur = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "mm-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), R = RANKS(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a;
    q("#rname").textContent = R[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (R[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = QUESTS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.quest}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const before = rankOf(); st.xp += n; sfx.play("correct", { streak: before + 1 }); const p = document.createElement("div"); p.className = "mm-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > before) sfx.play("levelup"); top(); save(); };
  const h = html => { panel.innerHTML = html; panel.scrollTop = 0; return panel; };
  const btn = (label, fn, cls = "btn mm-wide") => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = label; b.onclick = fn; panel.append(b); return b; };
  function choose(opts, hint, onRight, keep, host2 = panel) {
    const row = document.createElement("div"); row.className = "mm-choices"; if (opts.length === 2) row.classList.add("mm-two");
    (keep ? opts : shuffle(opts)).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = o.html;
      b.onclick = () => { if (!o.ok) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + hint, "bad"); return; }
        if (row.dataset.done) return; row.dataset.done = 1; b.classList.add("yes"); const r = run; setTimeout(() => { if (r === run) onRight(o); }, 600); };
      row.append(b); });
    host2.append(row); return row;
  }
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  const count = o => Object.keys(o).length;
  const finishQuest = id => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); if (Object.keys(st.done).length === 4) setTimeout(finish, 900); };
  const cards = (done, onTap, extra = () => "") => `<div class="mm-cards">${IDS.map(id => `<button type="button" class="mm-card${done[id] ? " ok" : ""}" data-id="${id}" ${onTap ? "" : "disabled"}>${img(id, TOY()[id].name, "mm-thumb")}<span>${TOY()[id].name}</span>${done[id] ? "<i>✅</i>" : ""}${extra(id)}</button>`).join("")}</div>`;

  /* ---- Quest 1: scan ---- */
  function scanQuest() {
    h(`<h3>🔍 ${L("Scan the toys", "Escanea los juguetes")}</h3><p class="mm-big">${L("Roll next to a toy and press Space. Or tap a toy below.", "Rueda junto a un juguete y pulsa Espacio. O toca un juguete abajo.")}</p><p class="mm-count" id="cnt">${count(st.checked)} / 6</p><div id="cardbox">${cards(st.checked, true)}</div><div id="detail"></div>`);
    say(L("Which toy will you scan first?", "¿Qué juguete escanearás primero?"));
    panel.querySelectorAll(".mm-card").forEach(b => b.onclick = () => pickToy(b.dataset.id));
    scene && scene.setScanned(st.scanned);
  }
  async function pickToy(id, fromScene) {
    if (st.quest !== "scan") return; cur = id; const T = TOY()[id], w = W();
    if (scene && !fromScene) { await scene.goTo(id); scene.scan(id); }
    st.scanned[id] = true; scene && scene.setScanned(st.scanned); sfx.play("pickup"); save();
    const d = q("#detail"); if (!d) return;
    d.innerHTML = `<div class="mm-scan">${img(id, T.name)}<div><h4>${T.name}</h4><ul class="mm-chips"><li>🎨 ${T.colour}</li><li>🔷 ${T.shape}</li><li>✋ ${w[T.feel]}</li><li>✨ ${w[T.shine]}</li><li>👀 ${w[T.see]}</li></ul></div></div>`;
    if (st.checked[id]) { say(L("Already checked!", "¡Ya lo comprobaste!"), "good"); return; }
    const [qq, opts, ans] = SCANQ()[id]; say(qq); const r = run;
    d.insertAdjacentHTML("beforeend", `<p class="mm-big">${qq}</p>`);
    choose(opts.map((o, i) => ({ html: `<span>${o}</span>`, ok: i === ans })), L("Look at the scan words above.", "Mira las palabras del escaneo arriba."), () => { if (r !== run) return; st.checked[id] = true; save(); sfx.play("win"); gain(10); q("#cnt").textContent = `${count(st.checked)} / 6`;
      q("#cardbox").innerHTML = cards(st.checked, true); panel.querySelectorAll(".mm-card").forEach(b => b.onclick = () => pickToy(b.dataset.id)); d.innerHTML = ""; say(L("Great scanning!", "¡Muy bien escaneado!"), "good");
      if (count(st.checked) === 6) { finishQuest("scan"); d.innerHTML = `<p class="mm-big">${L("All 6 scanned! Now try the water tub.", "¡Los 6 escaneados! Ahora prueba la tina de agua.")}</p>`; btn("🛁 " + L("Float or sink ➜", "Flota o se hunde ➜"), () => start("float")); } }, true, d);
  }

  /* ---- Quest 2: float or sink ---- */
  function floatQuest() {
    const left = IDS.filter(id => !(id in st.floatRes)), fl = IDS.filter(id => st.floatRes[id] === true).length, sk = IDS.filter(id => st.floatRes[id] === false).length;
    h(`<h3>🛁 ${L("Float or sink?", "¿Flota o se hunde?")}</h3><div class="mm-tally"><span>🟢 ${L("Floated", "Flotó")}: <b>${fl}</b></span><span>🔴 ${L("Sank", "Se hundió")}: <b>${sk}</b></span><span>${fl} + ${sk} = <b>${fl + sk}</b></span></div>`);
    if (!left.length) return floatEnd(fl, sk);
    const id = left[0], T = TOY()[id]; say(L(`Guess first: will the ${T.name.toLowerCase()} float?`, `Adivina primero: ¿flotará ${T.name.toLowerCase()}?`));
    panel.insertAdjacentHTML("beforeend", `<div class="mm-scan">${img(id, T.name)}<div><h4>${T.name}</h4><p>${L("Will it float or sink?", "¿Flotará o se hundirá?")}</p></div></div>`);
    const r = run; choose([{ html: `<b>🟢</b><span>${L("Float", "Flota")}</span>`, ok: true, g: true }, { html: `<b>🔴</b><span>${L("Sink", "Se hunde")}</span>`, ok: true, g: false }], "", async o => {
      panel.querySelectorAll("button").forEach(b => b.disabled = true); say(L("Here it goes…", "Allá va…")); sfx.play("whoosh");
      if (scene) await scene.drop(id); else await sleep(600); if (r !== run) return;
      const res = T.floats; st.floatRes[id] = res; const right = o.g === res; save(); sfx.play(res ? "pickup" : "wrong");
      say(res ? L("It floats!", "¡Flota!") : L("It sinks!", "¡Se hunde!"), right ? "good" : "bad"); if (right) gain(8); else save();
      panel.insertAdjacentHTML("beforeend", `<p class="mm-fact">${right ? "🔮 " + L("Your guess was right!", "¡Tu predicción acertó!") : "💡 " + L("Not what you guessed. Great clue!", "No era lo que pensabas. ¡Buena pista!")}</p>`);
      btn(left.length > 1 ? L("Next toy ➜", "Siguiente juguete ➜") : L("See results ➜", "Ver resultados ➜"), () => { scene && scene.resetToys(); floatQuest(); }); }, true);
  }
  function floatEnd(fl, sk) {
    say(L("What did we find out?", "¿Qué descubrimos?"));
    panel.insertAdjacentHTML("beforeend", `<p class="mm-big">${L("How many toys floated?", "¿Cuántos juguetes flotaron?")}</p>`);
    choose([fl - 1, fl, fl + 1].map(n => ({ html: `<b>${n}</b>`, ok: n === fl })), L("Count the green ones.", "Cuenta los verdes."), () => { sfx.play("win"); gain(10); finishQuest("float"); panel.querySelector(".mm-choices").remove();
      panel.insertAdjacentHTML("beforeend", `<p class="mm-fact">${L(`${fl} floated and ${sk} sank. ${fl} + ${sk} = 6.`, `${fl} flotaron y ${sk} se hundieron. ${fl} + ${sk} = 6.`)}</p><p class="mm-big">${L("Light things made of wood or rubber floated. Solid metal and glass sank.", "Lo ligero de madera o goma flotó. El metal y el vidrio macizos se hundieron.")}</p>`);
      btn("🧺 " + L("Sort the toys ➜", "Ordenar los juguetes ➜"), () => start("sort")); btn("🔁 " + L("Play again", "Jugar otra vez"), () => { st.floatRes = {}; save(); scene && scene.resetToys(); floatQuest(); }, "mm-link"); });
  }

  /* ---- Quest 3: sort hard / soft ---- */
  function sortQuest() {
    const left = IDS.filter(id => !st.sorted[id]);
    h(`<h3>🧺 ${L("Sort: hard or soft?", "Ordena: ¿duro o blando?")}</h3><p class="mm-count">${count(st.sorted)} / 6</p>`);
    if (!left.length) { say(L("All sorted!", "¡Todo ordenado!"), "good"); finishQuest("sort"); panel.insertAdjacentHTML("beforeend", `<p class="mm-big">${L("Hard things keep their shape. Soft things squish when you press them.", "Lo duro mantiene su forma. Lo blando se aplasta al presionarlo.")}</p>`); return btn("🏠 " + L("Design for the mouse ➜", "Diseña para el ratón ➜"), () => start("design")); }
    const id = left[0], T = TOY()[id]; say(L(`Where does the ${T.name.toLowerCase()} go?`, `¿Dónde va ${T.name.toLowerCase()}?`));
    panel.insertAdjacentHTML("beforeend", `<div class="mm-scan">${img(id, T.name)}<div><h4>${T.name}</h4><p>${L("Press it. Does it squish?", "Presiónalo. ¿Se aplasta?")}</p></div></div>`);
    choose([{ html: `<b>🟥</b><span>${L("Hard box", "Caja dura")}</span>`, ok: T.sort === "hard" }, { html: `<b>🟦</b><span>${L("Soft box", "Caja blanda")}</span>`, ok: T.sort === "soft" }], T.sort === "soft" ? L("It squishes a little when you press it.", "Se aplasta un poco al presionarlo.") : L("It does not squish. It keeps its shape.", "No se aplasta. Mantiene su forma."), () => {
      st.sorted[id] = T.sort; save(); scene && scene.toBin(id, T.sort); gain(8); sleep(1100).then(() => st.quest === "sort" && sortQuest()); }, true);
  }

  /* ---- Quest 4: design ---- */
  function designQuest() {
    const todo = DESIGNS().filter(d => !st.designs[d.id]);
    h(`<h3>🏠 ${L("Design for the mouse", "Diseña para el ratón")}</h3><p class="mm-count">${count(st.designs)} / 3</p>`);
    if (!todo.length) { say(L("Every design works!", "¡Todos los diseños funcionan!"), "good"); finishQuest("design"); return panel.insertAdjacentHTML("beforeend", `<p class="mm-big">${L("Good engineers pick materials with the right properties.", "Los buenos ingenieros eligen materiales con las propiedades correctas.")}</p>`); }
    const d = todo[0]; say(d.need);
    panel.insertAdjacentHTML("beforeend", `<p class="mm-big">${d.icon} ${d.title}</p><p class="mm-fact">${d.need}</p>`);
    const row = document.createElement("div"); row.className = "mm-choices"; panel.append(row);
    shuffle(d.opts).forEach(([key, name]) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${img(PH[key], name, "mm-thumb")}<span>${name}</span>`;
      b.onclick = async () => { if (row.dataset.busy) return; row.dataset.busy = 1; row.querySelectorAll("button").forEach(x => x.disabled = true); const ok = key === d.good; say(L("Testing…", "Probando…")); sfx.play("whoosh"); const r = run;
        scene ? await scene.designTest(d.id, key, ok) : await sleep(800); if (r !== run) return; st.tries++; sfx.play(ok ? "win" : "wrong");
        if (ok) { st.designs[d.id] = key; save(); gain(15); say(L("It works!", "¡Funciona!"), "good"); panel.insertAdjacentHTML("beforeend", `<p class="mm-fact">🎉 ${d.why}</p>`); btn(L("Next ➜", "Siguiente ➜"), designQuest); }
        else { say(L("Not this one. Try another!", "Este no. ¡Prueba otro!"), "bad"); panel.insertAdjacentHTML("beforeend", `<p class="mm-fact">💦 ${d.bad[key]}</p>`); b.dataset.bad = 1; panel.querySelectorAll(".mm-fact").forEach((f, n, all) => n < all.length - 1 && n > 0 && f.remove()); delete row.dataset.busy; row.querySelectorAll("button").forEach(x => x.disabled = !!x.dataset.bad); } };
      row.append(b); });
  }

  const welcome = () => { h(`<h3>🐭 ${L("Material Mouse's Playroom", "El cuarto de juegos del Ratón")}</h3><p class="mm-big">${L("Everything is made of matter. Scan toys, test them, sort them, then design for the mouse. Pick a quest above!", "Todo está hecho de materia. Escanea, prueba y ordena juguetes, y luego diseña para el ratón. ¡Elige una misión arriba!")}</p>`); say(L("Roll the ball with the arrow keys!", "¡Rueda la bola con las flechas!")); };
  function render() { run++; top(); ({ scan: scanQuest, float: floatQuest, sort: sortQuest, design: designQuest }[st.quest] || welcome)(); }
  function start(id) { st.quest = id; save(); if (scene && ((id === "float" && !Object.keys(st.floatRes).length) || (id === "sort" && !Object.keys(st.sorted).length))) scene.resetToys(); render(); }
  q("#quests").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) start(b.dataset.q); });
  function finish() {
    if (st.finished) return; st.finished = true; save(); sfx.play("win");
    const c = document.createElement("div"); c.className = "mm-fin"; c.innerHTML = `<div><div style="font-size:60px">🏅</div><h3>${L("All quests complete!", "¡Todas las misiones completadas!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Now do the quiz below and play the bonus game!", "¡Ahora haz el quiz y juega al juego extra!")}</p><button type="button" class="btn">${L("Keep playing", "Seguir jugando")}</button></div>`;
    c.querySelector("button").onclick = () => c.remove(); view.append(c);
  }

  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, v]) => `${k}: ${v.author.replace(/</g, "&lt;")} (<a href="${v.page}" target="_blank" rel="noopener">${v.license}</a>)`).join(" · "); }).catch(() => {});
  q("#bonus").append(mysteryCard({ lang: getLang(), exclude: [], questions: [
    { type: "match", topic: L("Properties", "Propiedades"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("sponge", "esponja"), L("soft", "blanda")], [L("spoon", "cuchara"), L("shiny", "brillante")], [L("marble", "canica"), L("see-through", "transparente")], [L("wood", "madera"), L("floats", "flota")]], hook: L("Words that describe things are properties.", "Las palabras que describen cosas son propiedades.") },
    { type: "order", topic: L("Matter", "Materia"), q: L("Put these in order, softest first", "Ordena de más blando a más duro"), items: [L("Cotton ball", "Bola de algodón"), L("Rubber duck", "Patito de goma"), L("Wooden block", "Bloque de madera"), L("Metal spoon", "Cuchara de metal")], hook: L("Cotton squishes most. Metal hardly at all.", "El algodón se aplasta más. El metal casi nada.") },
    { q: L("Which one will SINK in water?", "¿Cuál se HUNDE en el agua?"), options: [L("Glass marble", "Canica de vidrio"), L("Rubber duck", "Patito de goma"), L("Wooden block", "Bloque de madera")], answer: 0, hook: L("A solid glass marble is heavy for its size.", "Una canica de vidrio es pesada para su tamaño.") },
    { q: L("Which material makes a good raincoat?", "¿Qué material sirve para un impermeable?"), options: [L("Plastic", "Plástico"), L("Paper", "Papel"), L("Sponge", "Esponja")], answer: 0, hook: L("Plastic keeps water out.", "El plástico no deja pasar el agua.") },
    { q: L("Which one is see-through?", "¿Cuál es transparente?"), options: [L("Glass window", "Ventana de vidrio"), L("Wooden door", "Puerta de madera"), L("Metal pan", "Sartén de metal")], answer: 0, hook: L("Light passes through glass.", "La luz atraviesa el vidrio.") },
    { q: "3 + 2 = ?", options: ["5", "4", "6"], answer: 0, hook: L("3 floated and 2 sank is 5 toys.", "3 flotaron y 2 se hundieron: 5 juguetes.") },
    { q: L("Which is a property of a rubber ball?", "¿Cuál es una propiedad de una pelota de goma?"), options: [L("Round", "Redonda"), L("Square", "Cuadrada"), L("Flat", "Plana")], answer: 0, hook: L("Shape is a property you can see.", "La forma es una propiedad que se ve.") },
  ], onFinish() { st.explored.bonus = true; save(); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  render();
  initScene(view, { reduced, onScan: id => { sfx.play("click"); if (st.quest === "scan") pickToy(id, true); else say(L("That is the " + TOY()[id].name.toLowerCase() + "!", "¡Es " + TOY()[id].name.toLowerCase() + "!")); }, onNear: id => { if (id && st.quest === "scan" && !busyPick()) say(L("Press Space to scan the " + TOY()[id].name.toLowerCase() + "!", "¡Pulsa Espacio para escanear " + TOY()[id].name.toLowerCase() + "!")); } })
    .then(s => { scene = s; window.__mm = { st, scene, start, pickToy };
      if (!s) view.innerHTML = `<p class="mm-nogl">${L("3D is not available here. You can still scan, test and sort.", "El 3D no está disponible. Aún puedes escanear, probar y ordenar.")}</p>`; else s.setScanned(st.scanned); });
  const busyPick = () => false;
}
