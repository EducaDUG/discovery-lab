/* Bug Patrol - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=28";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=22";
import { initScene } from "./hive-scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "hive", icon: "🏠", name: () => L("The Hive", "La colmena") },
  { id: "comb", icon: "⬡", name: () => L("Honeycomb", "Panal") },
  { id: "seeds", icon: "🌱", name: () => L("Pollen and Seeds", "Polen y semillas") },
];
const RANKS = [[0, () => L("Baby Bee", "Abejita")], [60, () => L("Hive Helper", "Ayudante de colmena")], [140, () => L("Honey Maker", "Hacedora de miel")], [220, () => L("Pollen Pro", "Experta en polen")], [300, () => L("Queen of the Hive", "Reina de la colmena")]];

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
    const n = nextId(); say(n ? L(`Fly to the ${MISSIONS.find(m => m.id === n).name()}. Follow the yellow arrow!`, `Vuela hasta: ${MISSIONS.find(m => m.id === n).name()}. ¡Sigue la flecha amarilla!`) : L("All jobs done! Buzz around the garden.", "¡Todos los trabajos hechos! Vuela por el jardín."));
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
    if (id === "hive") hiveMission(add);
    if (id === "comb") combMission(add);
    if (id === "seeds") seedMission(add);
    panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }
  const ask = (add, q, opts, then, keep) => { add(frag(`<p class="em-line"><b>${q}</b></p>`)); add(choice(opts, then, keep)); };
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);
  const photo = (id, alt) => `<img class="em-photo" src="photos/${id}.jpg" alt="${alt}">`;

  /* ---------- Mission 1: inside the hive ---------- */
  function hiveMission(add) {
    panel.innerHTML = head("🏠", L("The Hive", "La colmena"), L("A hive is a bee family home.", "La colmena es la casa de la familia de abejas."));
    add(frag(photo("queen", L("A real queen bee among her workers", "Una abeja reina real entre sus obreras"))));
    const box = add(document.createElement("div"));
    say(L("Type BEE to buzz in through the door!", "¡Escribe ABEJA para entrar por la puerta!"));
    box.append(typeWord(L("BEE", "ABEJA"), () => jobs(0)));
    function jobs(i) {
      panel.querySelector(".em-photo")?.remove();
      const R = [["queen", L("Who lays all the eggs?", "¿Quién pone todos los huevos?")], ["nurse", L("Who feeds the baby bees (larvae)?", "¿Quién da de comer a las abejas bebé (larvas)?")], ["forager", L("Who flies out to find flowers and food?", "¿Quién sale a buscar flores y comida?")]];
      const NAMES = { queen: "👑 " + L("The queen", "La reina"), nurse: "🍼 " + L("A nurse bee", "Una abeja nodriza"), forager: "🌼 " + L("A forager bee", "Una abeja recolectora") };
      const [job, qq] = R[i]; box.innerHTML = i === 1 ? photo("larva", L("Real baby bees in wax cells", "Abejas bebé reales en celdas de cera")) : ""; box.append(frag(`<p class="em-line"><b>${qq}</b></p>`));
      box.append(choice(Object.keys(NAMES).map(k => ({ html: NAMES[k], ok: k === job, hook: L("Queen: eggs. Nurse: babies. Forager: flowers.", "Reina: huevos. Nodriza: bebés. Recolectora: flores.") })), b => { xp(5, b); scene && scene.cheer(job); later(() => i < 2 ? jobs(i + 1) : team(), 900); }));
    }
    function team() {
      box.innerHTML = `<p class="em-line"><b>${L("Every bee has a job. What is this called?", "Cada abeja tiene su trabajo. ¿Cómo se llama esto?")}</b></p>`;
      box.append(choice([{ html: L("Working together", "Trabajar en equipo"), ok: true }, { html: L("Playing alone", "Jugar sola"), hook: L("Bees share the work.", "Las abejas reparten el trabajo.") }, { html: L("Sleeping", "Dormir"), hook: L("Bees are busy all day.", "Las abejas trabajan todo el día.") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("6 bees are inside. 3 fly out. How many are inside now?", "Hay 6 abejas dentro. Salen 3. ¿Cuántas quedan dentro?")}</b></p>`;
        box.append(choice([{ html: "3", ok: true }, { html: "9", hook: L("Flying out: take away.", "Salen: resta.") }, { html: "4", hook: L("Count back 3 from 6.", "Cuenta hacia atrás 3 desde 6.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("hive"); }));
      }));
    }
  }

  /* ---------- Mission 2: build a honeycomb ---------- */
  function combMission(add) {
    panel.innerHTML = head("⬡", L("Honeycomb", "Panal"), L("Bees build wax rooms called cells.", "Las abejas hacen cuartitos de cera: las celdas."));
    add(frag(photo("comb", L("A real honeycomb", "Un panal real"))));
    const box = add(document.createElement("div"));
    say(L("Look at the cells. What shape are they?", "Mira las celdas. ¿Qué forma tienen?"));
    box.append(frag(`<p class="em-line"><b>${L("What shape are the cells?", "¿Qué forma tienen las celdas?")}</b></p>`));
    box.append(choice([{ html: "⬡ " + L("Hexagon (6 sides)", "Hexágono (6 lados)"), ok: true }, { html: "⚪ " + L("Circle", "Círculo"), hook: L("A circle leaves gaps. Count the sides!", "El círculo deja huecos. ¡Cuenta los lados!") }, { html: "🔺 " + L("Triangle", "Triángulo"), hook: L("A triangle has 3 sides. These have more.", "El triángulo tiene 3 lados. Estas tienen más.") }], b => { xp(5, b); panel.querySelector(".em-photo")?.remove(); build(); }));
    function build() {
      let n = 0; const GOAL = 7; box.innerHTML = `<p class="em-line"><b>${L("Make wax cells! Tap the button 7 times.", "¡Haz celdas de cera! Toca el botón 7 veces.")}</b></p><p class="em-line" id="cn">0 / ${GOAL}</p>`;
      say(L("1 in the middle, then 6 around it.", "1 en el medio y 6 alrededor."));
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = "⬡ " + L("Add a cell", "Añadir una celda");
      b.onclick = () => { n++; sfx.play("pickup"); scene && scene.comb(n); box.querySelector("#cn").textContent = n + " / " + GOAL; if (n === GOAL) { b.remove(); xp(10, b); later(fill, 900); } };
      box.append(b);
    }
    function fill() {
      box.innerHTML = `<p class="em-line"><b>${L("Now bees store honey. Type the word!", "Ahora las abejas guardan miel. ¡Escribe la palabra!")}</b></p>`;
      box.append(typeWord(L("HONEY", "MIEL"), () => { scene && scene.honey(7); xp(5); later(why, 1000); }));
    }
    function why() {
      box.innerHTML = `<p class="em-line"><b>${L("Why do bees use hexagons?", "¿Por qué usan hexágonos las abejas?")}</b></p>`;
      box.append(choice([{ html: L("They fit together with no gaps", "Encajan sin dejar huecos"), ok: true }, { html: L("Because they look pretty", "Porque quedan bonitos"), hook: L("It is about space and wax.", "Es por el espacio y la cera.") }, { html: L("Because circles are too hard", "Porque los círculos son difíciles"), hook: L("Circles leave gaps between them.", "Los círculos dejan huecos.") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("One cell has 6 sides. Two cells: how many sides?", "Una celda tiene 6 lados. Dos celdas: ¿cuántos lados?")}</b></p>`;
        box.append(choice([{ html: "12", ok: true }, { html: "8", hook: L("6 + 6: count on from 6.", "6 + 6: cuenta desde 6.") }, { html: "10", hook: L("6 + 6: count on from 6.", "6 + 6: cuenta desde 6.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("comb"); }));
      }));
    }
  }

  /* ---------- Mission 3: pollen and travelling seeds ---------- */
  function seedMission(add) {
    panel.innerHTML = head("🌱", L("Pollen and Seeds", "Polen y semillas"), L("Bees help plants make seeds.", "Las abejas ayudan a las plantas a hacer semillas."));
    add(frag(photo("pollen", L("A real bee with yellow pollen on its legs", "Una abeja real con polen amarillo en las patas"))));
    const box = add(document.createElement("div"));
    say(L("Pollen sticks to a bee like glitter.", "El polen se pega a la abeja como purpurina."));
    box.append(frag(`<p class="em-line"><b>${L("What is the yellow dust on the bee's legs?", "¿Qué es el polvo amarillo de las patas de la abeja?")}</b></p>`));
    box.append(choice([{ html: L("Pollen", "Polen"), ok: true }, { html: L("Sand", "Arena"), hook: L("It comes from flowers.", "Viene de las flores.") }, { html: L("Paint", "Pintura"), hook: L("It comes from flowers.", "Viene de las flores.") }], b => { xp(5, b); scene && scene.pollinate(); sfx.play("pickup"); say(L("The bee carries pollen to the next flower. That makes seeds!", "La abeja lleva el polen a otra flor. ¡Así salen semillas!")); later(travel, 1500); }));
    const WAYS = [["dandelion", "wind", L("Wind", "Viento"), "💨", L("A fluffy dandelion seed", "Una semilla de diente de león"), L("Light parachutes float on the wind.", "Los paracaídas ligeros flotan con el viento.")],
      ["burr", "animal", L("Animal fur", "Pelo de animales"), "🐕", L("A prickly burr with hooks", "Un cardillo con ganchos"), L("Hooks stick to fur and travel!", "¡Los ganchos se pegan al pelo y viajan!")],
      ["berries", "bird", L("A bird eats it", "Un ave se la come"), "🐦", L("Juicy red berries", "Bayas rojas y jugosas"), L("Birds eat berries and drop the seeds far away.", "Las aves comen bayas y sueltan las semillas lejos.")],
      ["coconut", "water", L("Water", "Agua"), "🌊", L("A coconut that floats", "Un coco que flota"), L("A coconut floats on the sea to a new beach.", "El coco flota por el mar hasta otra playa.")]];
    function travel() {
      panel.querySelector(".em-photo")?.remove(); let i = 0; const order = shuffle([0, 1, 2, 3]).map(k => WAYS[k]);
      const one = () => { const [img, kind, , , name, why] = order[i];
        box.innerHTML = `<p class="em-line">${i + 1} / 4</p><div class="em-rockcard">${photo(img, name)}<b>${name}</b></div><p class="em-line"><b>${L("How does this seed travel?", "¿Cómo viaja esta semilla?")}</b></p>`;
        box.append(choice(WAYS.map(w => ({ html: w[3] + " " + w[2], ok: w[1] === kind, hook: L("Look at the picture again.", "Mira otra vez la foto.") })), b => { xp(5, b); scene && scene.seed(kind); say(why); box.append(nextBtn(i < 3 ? L("Next seed ▶", "Siguiente semilla ▶") : L("Keep going ▶", "Sigue ▶"), () => { if (++i < 4) one(); else design(); })); })); };
      one();
    }
    function design() {
      box.innerHTML = `<p class="em-line"><b>${L("You design a seed that must fly far on the wind. Which is best?", "Diseñas una semilla que debe volar lejos con el viento. ¿Cuál es mejor?")}</b></p>`;
      box.append(choice([{ html: "🪂 " + L("Small and light with fluff", "Pequeña y ligera con pelusa"), ok: true }, { html: "🪨 " + L("Big and heavy", "Grande y pesada"), hook: L("Heavy things drop fast.", "Lo pesado cae rápido.") }, { html: "🧲 " + L("Sticky and wet", "Pegajosa y mojada"), hook: L("That would stick to the ground.", "Se pegaría al suelo.") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("4 seeds blow away. 3 more blow away. How many seeds?", "Vuelan 4 semillas. Vuelan 3 más. ¿Cuántas semillas?")}</b></p>`;
        box.append(choice([{ html: "7", ok: true }, { html: "1", hook: L("More seeds: add.", "Más semillas: suma.") }, { html: "6", hook: L("Count on 3 from 4.", "Cuenta 3 desde 4.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("seeds"); }));
      }));
    }
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Hive Helper complete!", "¡Ayudante de colmena completado!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Bees share jobs in the hive, build hexagon cells and carry pollen. Seeds travel by wind, fur, birds and water.", "Las abejas reparten tareas, hacen celdas hexagonales y llevan polen. Las semillas viajan con viento, pelo, aves y agua.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep flying", "Seguir volando")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("Who lays the eggs in a hive?", "¿Quién pone los huevos en la colmena?"), options: [L('The queen', 'La reina'), L('A forager', 'Una recolectora'), L('A nurse', 'Una nodriza')], answer: 0, hook: L("The queen is the mother.", "La reina es la madre.") },
    { q: L("What shape are honeycomb cells?", "¿Qué forma tienen las celdas del panal?"), options: [L('Hexagons', 'Hexágonos'), L('Circles', 'Círculos'), L('Stars', 'Estrellas')], answer: 0, hook: L("6 sides, no gaps.", "6 lados, sin huecos.") },
    { q: L("What sticks to a bee at a flower?", "¿Qué se pega a la abeja en la flor?"), options: [L('Pollen', 'Polen'), L('Sand', 'Arena'), L('Snow', 'Nieve')], answer: 0, hook: L("Pollen is yellow dust.", "El polen es polvo amarillo.") },
    { q: L("How does a dandelion seed travel?", "¿Cómo viaja la semilla del diente de león?"), options: [L('On the wind', 'Con el viento'), L('By swimming', 'Nadando'), L('By rolling', 'Rodando')], answer: 0, hook: L("Its fluff is a parachute.", "Su pelusa es un paracaídas.") },
    { q: L("Which seed floats across the sea?", "¿Qué semilla flota por el mar?"), options: [L('A coconut', 'Un coco'), L('A burr', 'Un cardillo'), L('A berry', 'Una baya')], answer: 0, hook: L("Coconuts float.", "Los cocos flotan.") },
    { q: L("6 + 6 = ?", "6 + 6 = ?"), options: [L('12', '12'), L('10', '10'), L('14', '14')], answer: 0, hook: L("Count on from 6.", "Cuenta desde 6.") },
  ] }));

  renderTop();
  say(L("Hello, little bee! Click the view, then fly with the arrow keys. Follow the yellow arrow.", "¡Hola, abejita! Haz clic en la vista y vuela con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, label: L("3D giant garden with a hive", "Jardín gigante 3D con una abeja"),
    onSpace: id => park(id),
    onNear: (id, parked) => { if (id !== lastNear) { lastNear = id; landBtn.hidden = !id || parked;
      if (id && !parked) { const m = MISSIONS.find(x => x.id === id); landBtn.textContent = `⬇ ${L("Land here", "Posarse aquí")}: ${m.icon} ${m.name()}`; sfx.play("tick"); } } },
  }).then(s => {
    scene = s; window.__hiveScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a job below.", "Sin 3D aquí: elige un trabajo abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { parkedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    s.done = st.done; s.target = nextId();
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
