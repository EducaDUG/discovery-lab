/* Seed Flyer - fly a seed to good soil, care for four plants, then dim the sun. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./seed-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SPOTN = { soil: () => L("soft soil", "tierra blanda"), rock: () => L("hard rocks", "rocas duras"), pond: () => L("deep water", "agua honda"), road: () => L("the road", "la carretera"), grass: () => L("thick grass", "hierba espesa") };
const WHY = { rock: () => L("No soil for roots here.", "Aquí no hay tierra para las raíces."), pond: () => L("Too much water. This seed would rot.", "Demasiada agua. Esta semilla se pudriría."), road: () => L("No water and no soil.", "Ni agua ni tierra."), grass: () => L("The grass takes the light and water.", "La hierba se queda la luz y el agua.") };
const PL = [{ k: "cactus", n: () => L("Cactus", "Cactus"), water: 0, light: 1, clue: () => L("I store water in my fat stem. I come from the desert.", "Guardo agua en mi tallo gordo. Vengo del desierto.") },
  { k: "fern", n: () => L("Fern", "Helecho"), water: 1, light: 0, clue: () => L("I live on the damp floor of a shady forest.", "Vivo en el suelo húmedo de un bosque con sombra.") },
  { k: "lily", n: () => L("Water lily", "Nenúfar"), water: 2, light: 1, clue: () => L("My leaves float on a pond in the open.", "Mis hojas flotan en un estanque al descubierto.") },
  { k: "sunflower", n: () => L("Sunflower", "Girasol"), water: 1, light: 1, clue: () => L("I grow tall in open fields and turn to face the sky.", "Crezco alto en campos abiertos y miro al cielo.") }];
const WATER = [() => L("A few drops", "Unas gotas"), () => L("Keep soil damp", "Tierra húmeda"), () => L("Sit in water", "Dentro del agua")];
const LIGHT = [() => L("🌳 Shade", "🌳 Sombra"), () => L("☀️ Full sun", "☀️ Pleno sol")];
const JOBS = [{ id: "fly", icon: "🌬️", name: () => L("Fly a seed", "Vuela una semilla") }, { id: "nursery", icon: "🌵", name: () => L("Plant nursery", "Vivero") }, { id: "sun", icon: "☀️", name: () => L("No sun?", "¿Sin sol?") }];
const RANKS = [[0, () => L("Seed", "Semilla")], [60, () => L("Sprout", "Brote")], [130, () => L("Gardener", "Jardinero")], [210, () => L("Plant Carer", "Cuidador")], [280, () => L("Life Keeper", "Guardián de la vida")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.pos ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🌱</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="ss-day" id="day" hidden></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🌳</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Move buttons", "Botones de movimiento")}"><button type="button" data-k="f" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-k="b" aria-label="${L("Down", "Abajo")}">▼</button><button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button></div>
      <button type="button" class="ss-act" id="act" hidden></button>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Arrow keys steer the seed. Tap the buttons for everything else.", "Las flechas guían la semilla. Toca los botones para lo demás.")}</span></div>
    <p class="em-credit" id="credit"></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang())); q("#coach").append(speakerButton(() => q("#say").textContent));
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, x]) => `${k}: <a href="${x.source}" target="_blank" rel="noopener">${String(x.author).replace(/</g, "")}</a> (<a href="${x.licenseUrl || x.source}" target="_blank" rel="noopener">${x.license}</a>)`).join(" · "); }).catch(() => {});
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el || view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt; p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const renderTop = () => { const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1; const next = (JOBS.find(m => !st.done[m.id]) || {}).id;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP"; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = JOBS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === next ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join(""); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  const nextId = () => (JOBS.find(m => !st.done[m.id]) || {}).id || null;
  let scene = null, run = null;
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const setPanel = h => { panel.innerHTML = h; panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || "")); };
  const choice = (box, question, opts, onPick) => { box.innerHTML = `<p class="em-line"><b>${question}</b></p>`; const w = document.createElement("div"); w.className = "em-opts";
    shuffle(opts).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.innerHTML = o.html;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); xp(10, b); onPick(b); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); }); box.append(w); };
  const typeWord = (box, word, after) => { box.innerHTML = `<div class="em-type"><p>⌨️ ${L("Type the word:", "Escribe la palabra:")} <b class="em-word">${word.split("").map(c => `<span>${c}</span>`).join("")}</b></p><input type="text" autocomplete="off" spellcheck="false" maxlength="${word.length}" aria-label="${L("Type", "Escribe")} ${word}"></div>`;
    const inp = box.querySelector("input"), spans = box.querySelectorAll(".em-word span");
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase(); spans.forEach((s, i) => s.className = i < v.length ? (v[i] === word[i] ? "ok" : "bad") : ""); if (v && v !== word.slice(0, v.length)) wrongFx(inp); else if (v) sfx.play("click"); if (v === word) { inp.disabled = true; xp(10); later(after, 600); } });
    setTimeout(() => inp.focus(), 50); };
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };
  const img = k => `<img src="photos/${k}.jpg" alt="">`;
  const pad = on => { q("#pad").hidden = !on; q("#act").hidden = true; };
  const day = t => { q("#day").hidden = !t; q("#day").textContent = t || ""; };
  const meter = `<div class="em-meter"><i id="wm" style="width:0"></i></div><p class="em-math" id="cnt"></p>`;
  const setMeter = (v, n, txt) => { const m = panel.querySelector("#wm"), c = panel.querySelector("#cnt"); if (m) m.style.width = v / n * 100 + "%"; if (c) c.textContent = txt || `${v} / ${n}`; };

  /* 1. fly a seed */
  function flyJob() {
    run = { id: "fly", tries: 0 }; pad(true); day(""); scene && scene.set("fly");
    setPanel(head("🌬️", L("Fly a seed", "Vuela una semilla"), L("You are a dandelion seed on the wind. Steer with the arrow keys. Land where you can grow.", "Eres una semilla de diente de león en el viento. Guíate con las flechas. Aterriza donde puedas crecer.")) + `<div class="ss-stage">${img("dandelion")}<small>${L("Real dandelion seeds", "Semillas reales de diente de león")}</small></div><p class="em-math" id="cnt"></p><div id="box"></div>`);
    say(L("A seed needs soil and water to start. Where will you land?", "Una semilla necesita tierra y agua para empezar. ¿Dónde aterrizarás?")); view.querySelector("canvas")?.focus({ preventScroll: true });
  }
  function onLand(where) {
    if (run?.id !== "fly" || run.done) return; run.tries++;
    const c = panel.querySelector("#cnt"); if (c) c.textContent = L(`Flight ${run.tries}: ${SPOTN[where]()}`, `Vuelo ${run.tries}: ${SPOTN[where]()}`);
    const box = panel.querySelector("#box");
    if (where !== "soil") { sfx.play("wrong"); say(WHY[where]() + " " + L("Fly again!", "¡Vuela otra vez!")); box.innerHTML = ""; const b = nextBtn(L("🌬️ Fly again", "🌬️ Volar otra vez"), () => { scene.reseed(); view.querySelector("canvas")?.focus({ preventScroll: true }); }); box.append(b); b.focus({ preventScroll: true }); return; }
    run.done = true; pad(false); xp(20); say(L("Soft soil and a little rain: the seed sprouts!", "Tierra blanda y un poco de lluvia: ¡la semilla brota!"));
    later(() => choice(box, L("What did your seed need to start growing?", "¿Qué necesitaba tu semilla para empezar a crecer?"), [{ html: L("Soil, water and warmth", "Tierra, agua y calor"), ok: true }, { html: L("Rock and strong wind", "Roca y viento fuerte"), hook: L("The wind only carried you there.", "El viento solo te llevó.") }, { html: L("A road and no rain", "Una carretera sin lluvia"), hook: L("Think where you sprouted.", "Piensa dónde brotaste.") }], () => typeWord(box, L("SEED", "SEMILLA"), () => finishJob("fly"))), 1800);
  }

  /* 2. nursery */
  function nurseryJob() { run = { id: "nursery", i: 0 }; pad(false); day(""); scene && scene.set("nursery"); plantStep(); }
  function plantStep() {
    const p = PL[run.i]; let w = null, l = null; scene && scene.pick(run.i);
    setPanel(head("🌵", `${p.n()} (${run.i + 1}/4)`, p.clue()) + `<div class="ss-stage">${img(p.k)}<small>${L("The real plant", "La planta de verdad")}</small></div><p class="em-line"><b>${L("Water", "Agua")}</b></p><div class="em-opts" id="wat"></div><p class="em-line"><b>${L("Light", "Luz")}</b></p><div class="em-opts" id="lig"></div><div id="box"></div>`); say(p.clue());
    const btns = (sel, list, set) => list.forEach((t, v) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.dataset.v = v; b.textContent = t(); b.onclick = () => { if (run.busy) return; panel.querySelectorAll(sel + " .em-opt").forEach(x => x.classList.remove("ok", "bad")); set(v, b); }; panel.querySelector(sel).append(b); });
    const test = () => { if (w === null || l === null) return; const okW = w === p.water, okL = l === p.light;
      panel.querySelector(`#wat [data-v="${w}"]`).classList.add(okW ? "ok" : "bad"); panel.querySelector(`#lig [data-v="${l}"]`).classList.add(okL ? "ok" : "bad");
      scene && scene.care(run.i, okW && okL);
      if (okW && okL) { run.busy = true; xp(15); say(L(`The ${p.n().toLowerCase()} is thriving!`, `¡${p.n()}: crece de maravilla!`)); later(() => { run.busy = false; run.i++; run.i < PL.length ? plantStep() : nurseryEnd(); }, 1800); }
      else { sfx.play("wrong"); say(!okW ? L("It droops. Change the water. Read where it comes from.", "Se marchita. Cambia el agua. Lee de dónde viene.") : L("It droops. Change the light.", "Se marchita. Cambia la luz.")); } };
    btns("#wat", WATER, v => { w = v; panel.querySelector(`#wat [data-v="${v}"]`).classList.add("ok"); test(); });
    btns("#lig", LIGHT, v => { l = v; panel.querySelector(`#lig [data-v="${v}"]`).classList.add("ok"); test(); });
  }
  function nurseryEnd() {
    scene && scene.pick(-1); setPanel(head("🌵", L("Four happy plants", "Cuatro plantas felices"), L("Each one got something different.", "Cada una recibió algo distinto.")) + `<div id="box"></div>`); const box = panel.querySelector("#box");
    choice(box, L("What do ALL plants need?", "¿Qué necesitan TODAS las plantas?"), [{ html: L("Water, light and air", "Agua, luz y aire"), ok: true }, { html: L("The same amount of water", "La misma cantidad de agua"), hook: L("A cactus and a lily are very different.", "Un cactus y un nenúfar son muy distintos.") }, { html: L("A pot and a house", "Una maceta y una casa"), hook: L("Wild plants have no pots.", "Las plantas silvestres no tienen maceta.") }], () => later(() => choice(box, L("Which plant has a stem made for storing water?", "¿Qué planta tiene un tallo para guardar agua?"), ["cactus", "fern", "lily"].map(k => ({ html: PL.find(x => x.k === k).n(), ok: k === "cactus", hook: L("Think of the desert.", "Piensa en el desierto.") })), () => finishJob("nursery")), 900));
  }

  /* 3. dim the sun */
  function sunJob() {
    run = { id: "sun" }; pad(false); day(L("☀️ Bright sun", "☀️ Sol fuerte")); scene && scene.set("sun");
    setPanel(head("☀️", L("What if there is no sun?", "¿Y si no hay sol?"), L("Grass feeds the rabbit. The rabbit feeds the fox. Guess first!", "La hierba alimenta al conejo. El conejo alimenta al zorro. ¡Primero adivina!")) + `<div id="box"></div>`);
    say(L("Who will be hurt if the sun goes away?", "¿Quién sufrirá si se va el sol?")); const box = panel.querySelector("#box");
    box.innerHTML = `<p class="em-line"><b>${L("My guess: who will be hurt?", "Mi idea: ¿quién sufrirá?")}</b></p>`; const w = document.createElement("div"); w.className = "em-opts";
    [["grass", L("Only the grass", "Solo la hierba")], ["two", L("Grass and rabbit", "Hierba y conejo")], ["all", L("All three", "Los tres")]].forEach(([v, t]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = t; b.onclick = () => { run.guess = v; xp(5, b); dim(box); }; w.append(b); }); box.append(w);
  }
  function dim(box) {
    box.innerHTML = `<p class="em-line"><b>${L("Slide the sun all the way down.", "Baja el sol del todo.")}</b></p><input type="range" id="sunr" min="0" max="100" value="100" style="width:100%" aria-label="${L("Sunlight", "Luz del sol")}">` + meter;
    const r = box.querySelector("#sunr"); setMeter(100, 100, L("Sunlight: 100", "Luz: 100"));
    r.oninput = () => { const v = +r.value; scene && scene.sun(v / 100); setMeter(v, 100, L(`Sunlight: ${v}`, `Luz: ${v}`)); day(v > 60 ? L("☀️ Bright sun", "☀️ Sol fuerte") : v > 10 ? L("⛅ Dim", "⛅ Poca luz") : L("🌑 No sun", "🌑 Sin sol"));
      if (v <= 8 && !run.dark) { run.dark = true; r.disabled = true; say(L("First the grass fades. Then the rabbit has no food. Then the fox.", "Primero se apaga la hierba. Luego el conejo no tiene comida. Luego el zorro.")); later(() => sunAsk(box), 4500); } };
    r.focus({ preventScroll: true });
  }
  function sunAsk(box) {
    const tell = run.guess === "all" ? L("You guessed right: all three.", "Acertaste: los tres.") : L("Look: all three were hurt.", "Mira: los tres sufrieron."); say(tell);
    choice(box, L("Why did the fox suffer? It does not eat grass.", "¿Por qué sufrió el zorro? No come hierba."), [{ html: L("Its food needed the grass", "Su comida necesitaba la hierba"), ok: true }, { html: L("Foxes eat sunlight", "Los zorros comen luz"), hook: L("Animals cannot make food from light.", "Los animales no fabrican comida con luz.") }, { html: L("Its fur got too warm", "Su pelo se calentó mucho"), hook: L("It got darker and colder.", "Se puso más oscuro y frío.") }], () => later(() => {
      choice(box, L("What makes food using sunlight?", "¿Quién fabrica comida con la luz del sol?"), [{ html: L("Plants", "Las plantas"), ok: true }, { html: L("Rabbits", "Los conejos"), hook: L("Rabbits eat. They do not make food.", "Los conejos comen. No fabrican comida.") }, { html: L("Rocks", "Las rocas"), hook: L("Rocks are not alive.", "Las rocas no están vivas.") }], () => { const b = nextBtn(L("☀️ Bring the sun back", "☀️ Devuelve el sol"), () => { scene && scene.sun(1); day(L("☀️ Bright sun", "☀️ Sol fuerte")); say(L("The sun is back and life returns.", "Vuelve el sol y vuelve la vida.")); later(() => finishJob("sun"), 3000); }); box.append(b); }); }, 900));
  }
  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save(); panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; if (id === "fly") flyJob(); else if (id === "nursery") nurseryJob(); else sunJob(); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Life Keeper!", "¡Guardián de la vida!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You flew a seed, cared for four plants and tested life without sun.", "Volaste una semilla, cuidaste cuatro plantas y probaste la vida sin sol.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; startJob("fly"); }; }

  renderTop(); pad(false);
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D garden", "Un jardín en 3D"), onLand }).then(s => {
    if (!s) { view.classList.add("em-nogl"); scene = null; startJob(nextId() === "sun" ? "sun" : "nursery"); return; }
    scene = s; window.__seed = { st, scene: s, startJob, onLand, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
