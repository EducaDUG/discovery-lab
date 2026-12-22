/* Buddy Boat - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=29";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./buddy-scene.js?v=4";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "pod", icon: "🐬", name: () => L("Dolphin Bay", "Bahía de delfines") },
  { id: "reef", icon: "🐠", name: () => L("Helper Reef", "Arrecife amigo") },
  { id: "harbour", icon: "⚓", name: () => L("Friends Harbour", "Puerto de amigos") },
];
const RANKS = [[0, () => L("Cabin Kid", "Grumete")], [60, () => L("Boat Buddy", "Amigo del barco")], [140, () => L("Team Sailor", "Marinero de equipo")], [220, () => L("Reef Ranger", "Guardián del arrecife")], [300, () => L("Captain of Friends", "Capitán de los amigos")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; 
  const root = document.createElement("div"); root.className = "em";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">⛵</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">⛵</span><span id="say"></span></div>
      <div class="em-pad" aria-label="${L("Sailing buttons", "Botones para navegar")}">
        <button type="button" data-k="f" aria-label="${L("Forward", "Adelante")}">▲</button>
        <button type="button" data-k="l" aria-label="${L("Turn left", "Girar a la izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Back", "Atrás")}">▼</button>
        <button type="button" data-k="r" aria-label="${L("Turn right", "Girar a la derecha")}">▶</button>
      </div>
      <button type="button" class="em-land" id="land" hidden></button>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("sail", "navegar")} · <kbd>${L("Space", "Espacio")}</kbd> ${L("anchor", "anclar")}</div>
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
    const n = nextId(); say(n ? L(`Sail to the ${MISSIONS.find(m => m.id === n).name()}. Follow the yellow arrow!`, `Navega hasta: ${MISSIONS.find(m => m.id === n).name()}. ¡Sigue la flecha amarilla!`) : L("All trips done! Sail around the sea.", "¡Todos los viajes hechos! Navega por el mar."));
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
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Trip done!", "¡Viaje hecho!")}</div><button type="button" class="btn btn--signal" data-go>⛵ ${L("Sail on", "Seguir navegando")} <kbd>${L("Space", "Espacio")}</kbd></button>`);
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
    if (id === "pod") podMission(add);
    if (id === "reef") reefMission(add);
    if (id === "harbour") harbourMission(add);
    panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }
  const ask = (add, q, opts, then, keep) => { add(frag(`<p class="em-line"><b>${q}</b></p>`)); add(choice(opts, then, keep)); };
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);
  const photo = (id, alt) => `<img class="em-photo" src="photos/${id}.jpg" alt="${alt}">`;

  /* ---------- Trip 1: dolphins hunt as a team ---------- */
  function podMission(add) {
    panel.innerHTML = head("🐬", L("Dolphin Bay", "Bahía de delfines"), L("Dolphins live and hunt as a team.", "Los delfines viven y cazan en equipo."));
    add(frag(photo("pod", L("A real group of dolphins swimming together", "Un grupo real de delfines nadando juntos"))));
    const box = add(document.createElement("div"));
    say(L("Type TEAM to join the dolphins!", "¡Escribe EQUIPO para unirte a los delfines!"));
    box.append(typeWord(L("TEAM", "EQUIPO"), name));
    function name() {
      box.innerHTML = `<p class="em-line"><b>${L("A group of dolphins swimming together is called a...", "Un grupo de delfines que nadan juntos se llama...")}</b></p>`;
      box.append(choice([{ html: L("Pod", "Manada"), ok: true }, { html: L("Hive", "Colmena"), hook: L("A hive is for bees.", "La colmena es de las abejas.") }, { html: L("Nest", "Nido"), hook: L("A nest is for birds.", "El nido es de las aves.") }], b => { xp(5, b); panel.querySelector(".em-photo")?.remove(); later(herd, 700); }));
    }
    function herd() {
      let n = 0; const GOAL = 5; box.innerHTML = `<p class="em-line"><b>${L("Hunt like a pod! Tap the button 5 times to herd the fish into a ball.", "¡Caza como una manada! Toca el botón 5 veces para juntar los peces en una bola.")}</b></p><p class="em-line" id="cn">0 / ${GOAL}</p>`;
      say(L("The dolphins swim round the fish. The fish bunch up.", "Los delfines rodean a los peces. Los peces se juntan."));
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = "🐬 " + L("Herd the fish", "Juntar los peces");
      b.onclick = () => { n++; sfx.play("pickup"); scene && scene.herd(n / GOAL); box.querySelector("#cn").textContent = n + " / " + GOAL; if (n === GOAL) { b.remove(); xp(10, b); say(L("Now they swim through the ball and eat!", "¡Ahora cruzan la bola y comen!")); later(why, 3400); } };
      box.append(b);
    }
    function why() {
      box.innerHTML = `<p class="em-line"><b>${L("Why do dolphins hunt together?", "¿Por qué cazan juntos los delfines?")}</b></p>`;
      box.append(choice([{ html: L("Together they catch fish more easily", "Juntos atrapan peces con más facilidad"), ok: true }, { html: L("They are scared of the dark", "Tienen miedo a la oscuridad"), hook: L("Hunting is easier in a team.", "Cazar es más fácil en equipo.") }, { html: L("They cannot swim alone", "No pueden nadar solos"), hook: L("They can swim alone, but a team catches more.", "Pueden nadar solos, pero en equipo atrapan más.") }], b => { xp(5, b); later(talk, 900); }));
    }
    function talk() {
      box.innerHTML = `<p class="em-line"><b>${L("How do dolphins talk to their team?", "¿Cómo hablan los delfines con su equipo?")}</b></p>`;
      box.append(choice([{ html: "📞 " + L("On a phone", "Por teléfono"), hook: L("Dolphins use sounds.", "Los delfines usan sonidos.") }, { html: "🔊 " + L("With clicks and whistles", "Con chasquidos y silbidos"), ok: true }, { html: "✍️ " + L("By writing", "Escribiendo"), hook: L("Dolphins use sounds.", "Los delfines usan sonidos.") }], b => { xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("3 dolphins are hunting. 2 more join the pod. How many dolphins?", "3 delfines cazan. Se unen 2 más a la manada. ¿Cuántos delfines hay?")}</b></p>`;
        box.append(choice([{ html: "5", ok: true }, { html: "6", hook: L("Count on 2 from 3.", "Cuenta 2 desde 3.") }, { html: "1", hook: L("More dolphins: add.", "Más delfines: suma.") }], b2 => { xp(5, b2); scene && scene.pod(5); box.innerHTML = ""; later(() => finishMission("pod"), 700); })); }));
    }
  }

  /* ---------- Trip 2: helpers on the reef ---------- */
  function reefMission(add) {
    panel.innerHTML = head("🐠", L("Helper Reef", "Arrecife amigo"), L("Some animals help each other.", "Algunos animales se ayudan."));
    add(frag(photo("cleaner", L("A real little cleaner fish cleaning a big fish", "Un pececito limpiador real limpiando a un pez grande"))));
    const box = add(document.createElement("div"));
    say(L("Type HELP to meet the cleaner fish!", "¡Escribe AYUDA para conocer al pez limpiador!"));
    box.append(typeWord(L("HELP", "AYUDA"), job));
    function job() {
      box.innerHTML = `<p class="em-line"><b>${L("What does the little blue fish do?", "¿Qué hace el pececito azul?")}</b></p>`;
      box.append(choice([{ html: L("Eats tiny bugs off the big fish", "Se come bichitos del pez grande"), ok: true }, { html: L("Paints the big fish", "Pinta al pez grande"), hook: L("It cleans the skin.", "Le limpia la piel.") }, { html: L("Sleeps on the big fish", "Duerme sobre el pez grande"), hook: L("It is working!", "¡Está trabajando!") }], b => { xp(5, b); panel.querySelector(".em-photo")?.remove(); later(clean, 700); }));
    }
    function clean() {
      let n = 0; const GOAL = 6; box.innerHTML = `<p class="em-line"><b>${L("Be the cleaner! Tap 6 times to clean off the bugs.", "¡Sé el limpiador! Toca 6 veces para quitar los bichitos.")}</b></p><p class="em-line" id="cn">0 / ${GOAL}</p>`;
      say(L("The cleaner fish nibbles each bug.", "El pez limpiador mordisquea cada bichito."));
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = "🧼 " + L("Clean a spot", "Limpiar un punto");
      b.onclick = () => { n++; sfx.play("pickup"); scene && scene.clean(n); box.querySelector("#cn").textContent = n + " / " + GOAL; if (n === GOAL) { b.remove(); xp(10, b); later(both, 1000); } };
      box.append(b);
    }
    function both() {
      box.innerHTML = `<p class="em-line"><b>${L("The big fish gets clean. The little fish gets food. Who is helped?", "El pez grande queda limpio. El pequeño consigue comida. ¿A quién ayudan?")}</b></p>`;
      box.append(choice([{ html: L("Only the big fish", "Solo al pez grande"), hook: L("The little fish eats too!", "¡El pequeño también come!") }, { html: L("Both of them", "A los dos"), ok: true }, { html: L("Only the little fish", "Solo al pez pequeño"), hook: L("The big fish is cleaned!", "¡El grande queda limpio!") }], b => { xp(5, b); box.insertAdjacentHTML("afterbegin", ""); later(clown, 900); }));
    }
    function clown() {
      box.innerHTML = photo("clown", L("A real clownfish in a sea anemone", "Un pez payaso real en una anémona")) + `<p class="em-line"><b>${L("A big hungry fish comes! Where does the clownfish hide?", "¡Llega un pez grande y hambriento! ¿Dónde se esconde el pez payaso?")}</b></p>`;
      box.append(choice([{ html: "🪸 " + L("In the anemone", "En la anémona"), ok: true }, { html: "🏖️ " + L("In the sand", "En la arena"), hook: L("The anemone stings other fish. It keeps the clownfish safe.", "La anémona pica a otros peces. Protege al pez payaso.") }, { html: "⛵ " + L("In the boat", "En el barco"), hook: L("Fish cannot climb into boats!", "¡Los peces no suben a los barcos!") }], b => { xp(5, b); scene && scene.danger(); say(L("The anemone keeps it safe. The clownfish keeps the anemone clean. Friends!", "La anémona lo protege. El pez payaso la mantiene limpia. ¡Amigos!")); box.append(nextBtn(L("Next ▶", "Siguiente ▶"), ox)); }));
    }
    function ox() {
      box.innerHTML = photo("oxpecker", L("A real oxpecker bird on a buffalo", "Un pájaro picabuey real sobre un búfalo")) + `<p class="em-line"><b>${L("This bird eats bugs off the buffalo. When animals help each other it is...", "Este pájaro se come los bichitos del búfalo. Cuando los animales se ayudan, es...")}</b></p>`;
      box.append(choice([{ html: "🤝 " + L("Teamwork", "Trabajo en equipo"), ok: true }, { html: "🥊 " + L("Fighting", "Pelea"), hook: L("They are friends.", "Son amigos.") }, { html: "🙈 " + L("Hiding", "Esconderse"), hook: L("They are helping.", "Se están ayudando.") }], b => { xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("8 fish wait for the cleaner. 3 are cleaned. How many still wait?", "8 peces esperan al limpiador. 3 quedan limpios. ¿Cuántos siguen esperando?")}</b></p>`;
        box.append(choice([{ html: "5", ok: true }, { html: "11", hook: L("Cleaned fish leave: take away.", "Los limpios se van: resta.") }, { html: "4", hook: L("Count back 3 from 8.", "Cuenta hacia atrás 3 desde 8.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("reef"); })); }));
    }
  }

  /* ---------- Trip 3: people and animals ---------- */
  function harbourMission(add) {
    panel.innerHTML = head("⚓", L("Friends Harbour", "Puerto de amigos"), L("People and animals help each other.", "Las personas y los animales se ayudan."));
    add(frag(photo("sheepdog", L("A real sheepdog with sheep", "Un perro pastor real con ovejas"))));
    const box = add(document.createElement("div"));
    say(L("Type DOG to call the sheepdog!", "¡Escribe PERRO para llamar al perro pastor!"));
    box.append(typeWord(L("DOG", "PERRO"), herd));
    function herd() {
      box.innerHTML = `<p class="em-line"><b>${L("How does the dog help the farmer?", "¿Cómo ayuda el perro al granjero?")}</b></p>`;
      box.append(choice([{ html: L("It drives the sheep into the pen", "Lleva las ovejas al corral"), ok: true }, { html: L("It bakes bread", "Hace pan"), hook: L("Look at the sheep!", "¡Mira las ovejas!") }, { html: L("It drives a car", "Conduce un coche"), hook: L("Look at the sheep!", "¡Mira las ovejas!") }], b => { xp(5, b); scene && scene.herdSheep(); say(L("The dog runs round and the sheep go in the pen.", "El perro corre alrededor y las ovejas entran al corral.")); panel.querySelector(".em-photo")?.remove(); later(horse, 5200); }));
    }
    function horse() {
      box.innerHTML = photo("horse", L("Real horses pulling a plough on a farm", "Caballos reales tirando de un arado en una granja")) + `<p class="em-line"><b>${L("What job is the horse doing?", "¿Qué trabajo hace el caballo?")}</b></p>`;
      box.append(choice([{ html: L("Pulling a plough to dig the field", "Tira de un arado para abrir la tierra"), ok: true }, { html: L("Painting the barn", "Pinta el establo"), hook: L("Look at what it pulls.", "Mira de qué tira.") }, { html: L("Flying a kite", "Vuela una cometa"), hook: L("Look at what it pulls.", "Mira de qué tira.") }], b => { xp(5, b); scene && scene.plough(); say(L("The plough makes rows for seeds.", "El arado hace surcos para las semillas.")); later(guide, 5600); }));
    }
    function guide() {
      box.innerHTML = photo("guide", L("A real guide dog in a yellow vest", "Un perro guía real con chaleco amarillo")) + `<p class="em-line"><b>${L("What is this dog's job?", "¿Cuál es el trabajo de este perro?")}</b></p>`;
      box.append(choice([{ html: L("Hunting fish", "Cazar peces"), hook: L("Look at the vest.", "Mira el chaleco.") }, { html: L("Guiding its owner safely", "Guiar a su dueño con seguridad"), ok: true }, { html: L("Pulling a boat", "Tirar de un barco"), hook: L("Look at the vest.", "Mira el chaleco.") }], b => { xp(5, b); scene && scene.wag(); later(care, 1500); }));
    }
    function care() {
      box.innerHTML = `<p class="em-line"><b>${L("Animals help us. How can we help them? Type the word!", "Los animales nos ayudan. ¿Cómo los ayudamos? ¡Escribe la palabra!")}</b></p>`;
      box.append(typeWord(L("CARE", "CUIDA"), () => { xp(5); later(how, 600); }));
    }
    function how() {
      box.innerHTML = `<p class="em-line"><b>${L("Which is a kind way to help animals?", "¿Cuál es una forma amable de ayudar a los animales?")}</b></p>`;
      box.append(choice([{ html: "🍽️ " + L("Give food and fresh water", "Darles comida y agua fresca"), ok: true }, { html: "🗑️ " + L("Drop litter in the sea", "Tirar basura al mar"), hook: L("Litter hurts sea animals.", "La basura daña a los animales marinos.") }, { html: "📢 " + L("Chase and shout at them", "Perseguirlos y gritarles"), hook: L("That scares them.", "Eso los asusta.") }], b => { xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("5 sheep are in the pen. 2 are still outside. How many sheep?", "5 ovejas están en el corral. 2 siguen fuera. ¿Cuántas ovejas hay?")}</b></p>`;
        box.append(choice([{ html: "7", ok: true }, { html: "3", hook: L("Put them together: add.", "Júntalas: suma.") }, { html: "8", hook: L("Count on 2 from 5.", "Cuenta 2 desde 5.") }], b2 => { xp(5, b2); box.innerHTML = ""; finishMission("harbour"); })); }));
    }
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Buddy Boat complete!", "¡Barco amigo completado!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Animals help each other: dolphins hunt as a team, cleaner fish and clownfish have friends, and people and animals work together.", "Los animales se ayudan: los delfines cazan en equipo, el pez limpiador y el pez payaso tienen amigos, y las personas y los animales trabajan juntos.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep sailing", "Seguir navegando")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("What is a group of dolphins called?", "¿Cómo se llama un grupo de delfines?"), options: [L('A pod', 'Una manada'), L('A hive', 'Una colmena'), L('A nest', 'Un nido')], answer: 0, hook: L("Dolphins live in pods.", "Los delfines viven en manadas.") },
    { q: L("Which little fish cleans big fish?", "¿Qué pececito limpia a los peces grandes?"), options: [L('The cleaner fish', 'El pez limpiador'), L('The shark', 'El tiburón'), L('The jellyfish', 'La medusa')], answer: 0, hook: L("It eats tiny bugs off their skin.", "Se come los bichitos de su piel.") },
    { q: L("Where does a clownfish hide?", "¿Dónde se esconde el pez payaso?"), options: [L('In an anemone', 'En una anémona'), L('Up a tree', 'En un árbol'), L('In a boat', 'En un barco')], answer: 0, hook: L("The anemone keeps it safe.", "La anémona lo protege.") },
    { q: L("Which dog helps move sheep?", "¿Qué perro ayuda a mover las ovejas?"), options: [L('A sheepdog', 'Un perro pastor'), L('A lapdog', 'Un perro faldero'), L('A sled dog', 'Un perro de trineo')], answer: 0, hook: L("It drives them into the pen.", "Las lleva al corral.") },
    { q: L("A guide dog helps a person who...", "Un perro guía ayuda a una persona que..."), options: [L('cannot see', 'no puede ver'), L('is hungry', 'tiene hambre'), L('is sleepy', 'tiene sueño')], answer: 0, hook: L("It guides them safely.", "La guía con seguridad.") },
    { q: L("4 + 4 = ?", "4 + 4 = ?"), options: [L('8', '8'), L('6', '6'), L('9', '9')], answer: 0, hook: L("Double 4 is 8.", "El doble de 4 es 8.") },
  ] }));

  renderTop();
  say(L("Ahoy, captain! Click the view, then sail with the arrow keys. Follow the yellow arrow.", "¡Ahoy, capitán! Haz clic en la vista y navega con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, label: L("3D sea with a little boat", "Mar 3D con un barquito"),
    onSpace: id => park(id),
    onNear: (id, parked) => { if (id !== lastNear) { lastNear = id; landBtn.hidden = !id || parked;
      if (id && !parked) { const m = MISSIONS.find(x => x.id === id); landBtn.textContent = `⬇ ${L("Anchor here", "Anclar aquí")}: ${m.icon} ${m.name()}`; sfx.play("tick"); } } },
  }).then(s => {
    scene = s; window.__buddyScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a trip below.", "Sin 3D aquí: elige un viaje abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { parkedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    s.done = st.done; s.target = nextId();
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
