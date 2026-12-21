/* Bug Patrol - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=29";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./bug-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "bugs", icon: "🔎", name: () => L("Bug Garden", "Jardín de bichos") },
  { id: "ants", icon: "🐜", name: () => L("Ant Hill", "Hormiguero") },
  { id: "web", icon: "🕸️", name: () => L("Web Corner", "Telaraña") },
];
const RANKS = [[0, () => L("Baby Bee", "Abejita")], [60, () => L("Bug Spotter", "Buscabichos")], [140, () => L("Ant Expert", "Experto en hormigas")], [220, () => L("Web Watcher", "Vigía de telarañas")], [300, () => L("Queen of the Garden", "Estrella del jardín")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.rockLog ??= {};
  const root = document.createElement("div"); root.className = "em";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🐝</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🐝</span><span id="say"></span></div>
      <div class="em-pad" aria-label="${L("Flying buttons", "Botones para volar")}">
        <button type="button" data-k="f" aria-label="${L("Forward", "Adelante")}">▲</button>
        <button type="button" data-k="l" aria-label="${L("Turn left", "Girar a la izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Back", "Atrás")}">▼</button>
        <button type="button" data-k="r" aria-label="${L("Turn right", "Girar a la derecha")}">▶</button>
      </div>
      <button type="button" class="em-land" id="land" hidden></button>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("fly", "volar")} · <kbd>${L("Space", "Espacio")}</kbd> ${L("land", "posarse")}</div>
      <div class="em-panel" id="panel" hidden></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Click the 3D view first, then use the arrow keys.", "Haz clic primero en la vista 3D y luego usa las flechas.")}</span></div>
    <div id="bonus"></div>
    <p class="em-credit" id="credit"></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang()));
  q("#coach").append(speakerButton(() => q("#say").textContent));
  fetch("photos/credits.json").then(r => r.json()).then(c => {
    q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.values(c).map(x => `<a href="${x.page}" target="_blank" rel="noopener">${x.author.replace(/</g, "")}</a> (<a href="${x.licenseUrl || x.page}" target="_blank" rel="noopener">${x.license}</a>)`).join(" · ");
  }).catch(() => {});
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el || view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt;
    p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const nextId = () => (MISSIONS.find(m => !st.done[m.id]) || {}).id || null;
  let scene = null, parkedAt = null, lastNear = null;
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP";
    q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === nextId() ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join("");
    if (scene) { scene.target = nextId(); scene.done = st.done; }
  };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  const landBtn = q("#land");
  const park = id => {
    if (!id || parkedAt) return; parkedAt = id; if (scene) { scene.park(id); scene.driving = false; } sfx.play("thud");
    landBtn.hidden = true; q("#keys").hidden = true; setTimeout(() => openMission(id), reduced() ? 0 : 600);
  };
  const leave = () => { parkedAt = null; panel.hidden = true; panel.innerHTML = ""; q("#keys").hidden = false; if (scene) { scene.leave(); scene.driving = true; } sfx.play("whoosh");
    const n = nextId(); say(n ? L(`Fly to the ${MISSIONS.find(m => m.id === n).name()}. Follow the yellow arrow!`, `Vuela hasta: ${MISSIONS.find(m => m.id === n).name()}. ¡Sigue la flecha amarilla!`) : L("All jobs done! Buzz around the garden.", "¡Todos los trabajos hechos! Conduce por la cantera."));
    view.querySelector("canvas")?.focus(); };
  landBtn.onclick = () => park(lastNear);
  root.querySelectorAll(".em-pad button").forEach(b => {
    const k = b.dataset.k, on = e => { e.preventDefault(); scene && scene.hold(k, true); }, off = () => scene && scene.hold(k, false);
    b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, off));
  });
  addEventListener("keydown", e => { if (parkedAt && e.code === "Space" && panel.querySelector("[data-go]") && !e.target.closest("input")) { e.preventDefault(); leave(); } });

  const finishMission = id => {
    if (!st.done[id]) { st.done[id] = true; st.explored[id] = true; xp(40); }
    renderTop(); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Job done!", "¡Trabajo hecho!")}</div><button type="button" class="btn btn--signal" data-go>🐝 ${L("Fly on", "Seguir volando")} <kbd>${L("Space", "Espacio")}</kbd></button>`);
    panel.querySelector("[data-go]").onclick = leave; panel.querySelector("[data-go]").focus();
    if (MISSIONS.every(m => st.done[m.id])) showFinish();
  };
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const frag = h => document.createRange().createContextualFragment(h);
  const typeWord = (word, after) => {
    const box = document.createElement("div"); box.className = "em-type";
    box.innerHTML = `<p>⌨️ ${L("Type the word:", "Escribe la palabra:")} <b class="em-word">${word.split("").map(c => `<span>${c}</span>`).join("")}</b></p>
      <input type="text" autocomplete="off" spellcheck="false" maxlength="${word.length}" aria-label="${L("Type", "Escribe")} ${word}">`;
    const inp = box.querySelector("input"), spans = box.querySelectorAll(".em-word span");
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase(); let ok = true;
      spans.forEach((s, i) => { s.className = i < v.length ? (v[i] === word[i] ? "ok" : "bad") : ""; if (i < v.length && v[i] !== word[i]) ok = false; });
      if (!ok) wrongFx(inp); else if (v.length) sfx.play("click");
      if (v === word) { inp.disabled = true; after(); } });
    setTimeout(() => inp.focus(), 50); return box;
  };
  const choice = (opts, onPick, keep) => { const w = document.createElement("div"); w.className = "em-opts";
    (keep ? opts : shuffle(opts)).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt" + (o.big ? " big" : ""); b.innerHTML = o.html;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); onPick(b); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); });
    return w; };
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };

  function openMission(id) {
    panel.hidden = false; panel.innerHTML = ""; const add = n => (panel.append(n), n);
    if (id === "bugs") bugGarden(add);
    if (id === "ants") antHill(add);
    if (id === "web") spiderWeb(add);
    panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }
  const ask = (add, q, opts, then, keep) => { add(frag(`<p class="em-line"><b>${q}</b></p>`)); add(choice(opts, then, keep)); };
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);
  const photo = (id, alt) => `<img class="em-photo" src="photos/${id}.jpg" alt="${alt}">`;

  /* ---------- Mission 1: what makes an insect ---------- */
  function bugGarden(add) {
    panel.innerHTML = head("🔎", L("Bug Garden", "Jardín de bichos"), L("Look closely. What makes an insect?", "Mira bien. ¿Qué hace que algo sea un insecto?"));
    const box = add(document.createElement("div"));
    const PARTS = [L("Head", "Cabeza"), L("Thorax (middle)", "Tórax (medio)"), L("Abdomen (tail)", "Abdomen (cola)")]; let n = 0;
    say(L("Click the body parts in order: front, middle, back.", "Haz clic en las partes en orden: delante, medio, detrás."));
    box.append(frag(`<p class="em-line">${L("Front ➜ middle ➜ back", "Delante ➜ medio ➜ detrás")}</p>`));
    const row = document.createElement("div"); row.className = "em-opts"; box.append(row);
    shuffle([0, 1, 2]).forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = PARTS[k];
      b.onclick = () => { if (k !== n) { wrongFx(b); return; } n++; b.classList.add("ok"); b.disabled = true; sfx.play("pickup"); scene && scene.insect(n); if (n === 3) { xp(10, b); later(legs, 700); } }; row.append(b); });
    function legs() {
      box.innerHTML = ""; say(L("Count the legs on one side, then both sides.", "Cuenta las patas de un lado y luego de los dos."));
      box.append(choice([{ html: "3 + 3 = 6", ok: true }, { html: "3 + 3 = 8", hook: L("Count on from 3: 4, 5, 6.", "Sigue desde 3: 4, 5, 6.") }, { html: "3 + 3 = 4", hook: L("Count on from 3: 4, 5, 6.", "Sigue desde 3: 4, 5, 6.") }], b => { xp(5, b); hunt(); }));
      box.prepend(frag(`<p class="em-line"><b>${L("3 legs on each side. How many legs?", "3 patas a cada lado. ¿Cuántas patas?")}</b></p>`));
    }
    function hunt() {
      const THINGS = shuffle([["ant", L("Ant", "Hormiga"), true], ["ladybird", L("Ladybird", "Mariquita"), true], ["butterfly", L("Butterfly", "Mariposa"), true], ["spider", L("Spider", "Araña"), false], ["snail", L("Snail", "Caracol"), false], ["bee", L("Bee", "Abeja"), true]]);
      let i = 0;
      const one = () => {
        const [id, name, is] = THINGS[i]; box.innerHTML = `<p class="em-line">${i + 1} / 6</p><div class="em-rockcard">${photo(id, name)}<b>${name}</b></div><p class="em-line"><b>${L("Is it an insect?", "¿Es un insecto?")}</b></p>`;
        const o = document.createElement("div"); o.className = "em-opts"; box.append(o);
        [[true, "✅ " + L("Insect", "Insecto")], [false, "❌ " + L("Not an insect", "No es insecto")]].forEach(([v, label]) => {
          const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = label;
          b.onclick = () => { o.querySelectorAll("button").forEach(x => x.disabled = true); const right = v === is; b.classList.add(right ? "ok" : "bad"); if (right) xp(5, b); else wrongFx(b);
            say(is ? L("Insect: 6 legs and 3 body parts.", "Insecto: 6 patas y 3 partes.") : id === "spider" ? L("A spider has 8 legs, so it is not an insect.", "La araña tiene 8 patas: no es un insecto.") : L("A snail has no legs at all!", "¡El caracol no tiene patas!"));
            box.append(nextBtn(i < 5 ? L("Next bug ▶", "Siguiente bicho ▶") : L("Keep going ▶", "Sigue ▶"), () => { if (++i < 6) one(); else compare(); })); };
          o.append(b); });
      };
      one();
    }
    function compare() {
      box.innerHTML = `<p class="em-line"><b>${L("Who has big colourful wings and sips from flowers?", "¿Quién tiene alas grandes de colores y bebe de las flores?")}</b></p>`;
      box.append(choice([{ html: photo("butterfly", L("Butterfly", "Mariposa")) + L("Butterfly", "Mariposa"), ok: true }, { html: photo("ant", L("Ant", "Hormiga")) + L("Ant", "Hormiga"), hook: L("This ant has no wings.", "Esta hormiga no tiene alas.") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("Both are insects. What is the SAME for an ant and a butterfly?", "Los dos son insectos. ¿Qué tienen IGUAL la hormiga y la mariposa?")}</b></p>`;
        box.append(choice([{ html: L("6 legs", "6 patas"), ok: true }, { html: L("Big wings", "Alas grandes"), hook: L("Look at the ant again.", "Mira otra vez la hormiga.") }, { html: L("Same colour", "Mismo color"), hook: L("One is orange, one is brown-red.", "Los colores son distintos.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("bugs"); }));
      }));
    }
  }

  /* ---------- Mission 2: ants ---------- */
  function antHill(add) {
    panel.innerHTML = head("🐜", L("Ant Hill", "Hormiguero"), L("Ants live in a big family called a colony.", "Las hormigas viven en una gran familia: la colonia."));
    add(frag(photo("anthill", L("A real ant nest mound", "Un hormiguero real"))));
    const box = add(document.createElement("div"));
    say(L("Type ANT to knock on the door!", "¡Escribe HORMIGA para llamar a la puerta!"));
    box.append(typeWord(L("ANT", "HORMIGA"), () => jobs(0)));
    function jobs(i) {
      panel.querySelector(".em-photo")?.remove();
      const R = [["queen", L("Who lays all the eggs?", "¿Quién pone todos los huevos?")], ["worker", L("Who goes out to find food?", "¿Quién sale a buscar comida?")], ["soldier", L("Who guards the nest with a big head?", "¿Quién defiende el nido con su gran cabeza?")]];
      const NAMES = { queen: "👑 " + L("The queen", "La reina"), worker: "🍓 " + L("A worker", "Una obrera"), soldier: "🛡️ " + L("A soldier", "Una soldado") };
      const [job, q] = R[i]; box.innerHTML = `<p class="em-line"><b>${q}</b></p>`;
      box.append(choice(Object.keys(NAMES).map(k => ({ html: NAMES[k], ok: k === job, hook: L("Queen: eggs. Worker: food. Soldier: guard.", "Reina: huevos. Obrera: comida. Soldado: defensa.") })), b => { xp(5, b); scene && scene.cheer(job); later(() => i < 2 ? jobs(i + 1) : trail(), 900); }));
    }
    function trail() {
      say(L("Ants leave a smell trail. Click the dots in order to lay it!", "Las hormigas dejan un rastro de olor. ¡Haz clic en los puntos en orden!"));
      const d = [[14, 60], [52, 20], [96, 60], [142, 22], [188, 58]]; let n = 0; box.innerHTML = `<p class="em-line">🏠 ➜ 🍓</p>`;
      const w = document.createElement("div"); w.className = "mh-trace";
      w.innerHTML = `<svg viewBox="0 0 200 80" aria-hidden="true"><polyline fill="none" stroke="#b45309" stroke-width="3" stroke-dasharray="6 4" points=""/></svg>` + d.map(([x, y], j) => `<button type="button" style="left:${x / 2}%;top:${y / .8}%" aria-label="${L("Dot", "Punto")} ${j + 1}">${j + 1}</button>`).join("");
      box.append(w); const line = w.querySelector("polyline");
      w.querySelectorAll("button").forEach((b, j) => b.onclick = () => { if (j !== n) { wrongFx(b); return; } n++; b.classList.add("ok"); sfx.play("click"); scene && scene.scent(n); line.setAttribute("points", d.slice(0, n).map(p => p.join(",")).join(" "));
        if (n === d.length) { xp(10, b); scene && scene.march(); later(follow, 1600); } });
    }
    function follow() {
      say(L("Watch them march! They go out empty and come back with food.", "¡Míralas! Van vacías y vuelven con comida."));
      box.innerHTML = `<p class="em-line"><b>${L("How do the other ants know the way to the food?", "¿Cómo saben las otras hormigas dónde está la comida?")}</b></p>`;
      box.append(choice([{ html: L("They follow the smell trail", "Siguen el rastro de olor"), ok: true }, { html: L("They read a map", "Leen un mapa"), hook: L("Ants use their feelers to smell.", "Huelen con las antenas.") }, { html: L("They wait for the queen", "Esperan a la reina"), hook: L("The queen stays in the nest.", "La reina se queda en el nido.") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("5 ants carry crumbs. 4 more join. How many now?", "5 hormigas llevan migas. Llegan 4 más. ¿Cuántas hay?")}</b></p>`;
        box.append(choice([{ html: "9", ok: true }, { html: "1", hook: L("They join: add.", "Llegan más: suma.") }, { html: "8", hook: L("Count on 4 from 5.", "Cuenta 4 desde 5.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("ants"); }));
      }));
    }
  }

  /* ---------- Mission 3: spiders and webs ---------- */
  function spiderWeb(add) {
    panel.innerHTML = head("🕸️", L("Web Corner", "El rincón de la telaraña"), L("Help the spider build its home.", "Ayuda a la araña a construir su casa."));
    const box = add(document.createElement("div"));
    const STEPS = [L("Outside frame", "Marco de fuera"), L("Spokes from the middle", "Radios desde el centro"), L("Round and round spiral", "Espiral dando vueltas")]; let n = 0;
    say(L("Build the web in order: frame, spokes, spiral.", "Construye en orden: marco, radios, espiral."));
    box.append(frag(`<p class="em-line">1 ▢ ➜ 2 ✳ ➜ 3 🌀</p>`));
    const row = document.createElement("div"); row.className = "em-opts"; box.append(row);
    shuffle([0, 1, 2]).forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = STEPS[k];
      b.onclick = () => { if (k !== n) { wrongFx(b); return; } n++; b.classList.add("ok"); b.disabled = true; sfx.play("whoosh"); scene && scene.web(n); if (n === 3) { xp(10, b); later(why, 1200); } }; row.append(b); });
    function why() {
      box.innerHTML = photo("web", L("A real spider web with drops", "Una telaraña real con gotas")) + `<p class="em-line"><b>${L("Why does a spider make a web?", "¿Para qué hace la araña su telaraña?")}</b></p>`;
      box.append(choice([{ html: L("To catch food and live there", "Para cazar y vivir en ella"), ok: true }, { html: L("To keep warm like a blanket", "Para abrigarse como manta"), hook: L("Think what flies into it.", "Piensa qué choca con ella.") }, { html: L("To store water to drink", "Para guardar agua"), hook: L("The drops are just morning dew.", "Las gotas son rocío.") }], b => {
        xp(5, b); scene && scene.catchFly(); sfx.play("thud"); say(L("Snap! The sticky silk caught a fly.", "¡Zas! La seda pegajosa atrapó una mosca.")); later(compare, 1400); }));
    }
    function compare() {
      const R = [["8", "6", L("legs", "patas")], ["2", "3", L("body parts", "partes del cuerpo")]]; let i = 0;
      const one = () => { const [sp, ins, what] = R[i]; box.innerHTML = `<div class="em-rockcard">${photo("spider", L("A garden spider", "Una araña de jardín"))}<b>${L("Spider", "Araña")}</b></div><p class="em-line"><b>${i ? L("A spider's body has how many main parts?", "¿Cuántas partes tiene el cuerpo de la araña?") : L("How many legs has a spider?", "¿Cuántas patas tiene una araña?")}</b></p>`;
        box.append(choice([{ html: `${sp} ${what}`, ok: true }, { html: `${ins} ${what}`, hook: L("That is an insect. Count the spider again.", "Eso es un insecto. Cuenta otra vez.") }], b => { xp(5, b); say(L(`Spider: ${sp}. Insect: ${ins}.`, `Araña: ${sp}. Insecto: ${ins}.`)); later(() => { if (++i < 2) one(); else maths(); }, 800); })); };
      one();
      function maths() { box.innerHTML = `<p class="em-line"><b>${L("Spider 8 legs, ant 6 legs. How many more has the spider?", "Araña 8 patas, hormiga 6. ¿Cuántas más tiene la araña?")}</b></p>`;
        box.append(choice([{ html: "2", ok: true }, { html: "14", hook: L("How many more: take away.", "Cuántas más: resta.") }, { html: "1", hook: L("Count from 6 up to 8.", "Cuenta de 6 a 8.") }], b => { xp(5, b); box.innerHTML = ""; finishMission("web"); })); }
    }
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Bug Patrol complete!", "¡Patrulla de bichos completada!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Insects have 6 legs and 3 body parts. Ants share jobs. Spiders have 8 legs.", "Los insectos tienen 6 patas y 3 partes. Las hormigas reparten tareas. Las arañas tienen 8 patas.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep flying", "Seguir volando")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("How many legs has an insect?", "¿Cuántas patas tiene un insecto?"), options: [L('6', '6'), L('8', '8'), L('4', '4')], answer: 0, hook: L("Three on each side.", "Tres a cada lado.") },
    { q: L("Which one is an insect?", "¿Cuál es un insecto?"), options: [L('A bee', 'Una abeja'), L('A spider', 'Una araña'), L('A snail', 'Un caracol')], answer: 0, hook: L("6 legs and 3 parts.", "6 patas y 3 partes.") },
    { q: L("Who lays eggs in an ant colony?", "¿Quién pone huevos en el hormiguero?"), options: [L('The queen', 'La reina'), L('A soldier', 'Una soldado'), L('A worker', 'Una obrera')], answer: 0, hook: L("The queen is the mother.", "La reina es la madre.") },
    { q: L("How do ants find food again?", "¿Cómo encuentran otra vez la comida?"), options: [L('A smell trail', 'Un rastro de olor'), L('A tiny map', 'Un mapa'), L('A loud song', 'Una canción')], answer: 0, hook: L("They smell with feelers.", "Huelen con las antenas.") },
    { q: L("How many legs has a spider?", "¿Cuántas patas tiene una araña?"), options: [L('8', '8'), L('6', '6'), L('10', '10')], answer: 0, hook: L("Four on each side.", "Cuatro a cada lado.") },
    { q: L("8 - 6 = ?", "8 - 6 = ?"), options: [L('2', '2'), L('14', '14'), L('3', '3')], answer: 0, hook: L("Count from 6 to 8.", "Cuenta de 6 a 8.") },
  ] }));

  renderTop();
  say(L("Hello, little bee! Click the view, then fly with the arrow keys. Follow the yellow arrow.", "¡Hola, abejita! Haz clic en la vista y vuela con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, label: L("3D giant garden with a bee", "Jardín gigante 3D con una abeja"),
    onSpace: id => park(id),
    onNear: (id, parked) => { if (id !== lastNear) { lastNear = id; landBtn.hidden = !id || parked;
      if (id && !parked) { const m = MISSIONS.find(x => x.id === id); landBtn.textContent = `⬇ ${L("Land here", "Posarse aquí")}: ${m.icon} ${m.name()}`; sfx.play("tick"); } } },
  }).then(s => {
    scene = s; window.__bugScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a job below.", "Sin 3D aquí: elige un trabajo abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { parkedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    s.done = st.done; s.target = nextId();
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
