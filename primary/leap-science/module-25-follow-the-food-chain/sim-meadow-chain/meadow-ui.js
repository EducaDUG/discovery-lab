/* Meadow Chain - HUD and the four ranger jobs. Everything the student finishes lives in api.state (st).
   The meadow itself is a living sandbox (meadow-sim.js); the jobs just ask the student to change it and watch what happens. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { createWorld, startingMeadow, KINDS, R } from "./meadow-sim.js?v=2";
import { initScene } from "./meadow-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);

const NAME = { grass: () => L("grass", "hierba"), rabbit: () => L("rabbit", "conejo"), mouse: () => L("mouse", "ratón"), fox: () => L("fox", "zorro"), hawk: () => L("hawk", "halcón") };
const TOOLS = ["seed", "rabbit", "mouse", "fox", "hawk"];
const TOOLPIC = { seed: "t-grass", rabbit: "t-rabbit", mouse: "t-mouse", fox: "t-fox", hawk: "t-hawk" };
const TOOLNAME = { seed: () => L("Seeds", "Semillas"), rabbit: () => L("Rabbit", "Conejo"), mouse: () => L("Mouse", "Ratón"), fox: () => L("Fox", "Zorro"), hawk: () => L("Hawk", "Halcón") };
const JOBS = [
  { id: "chain", icon: "🌱", name: () => L("Build a chain", "Crea una cadena") },
  { id: "balance", icon: "⚖️", name: () => L("Take a link away", "Quita un eslabón") },
  { id: "look", icon: "🔍", name: () => L("Look closer", "Mira de cerca") },
  { id: "hawk", icon: "🦅", name: () => L("Be the hawk", "Sé el halcón") },
];
const RANKS = [[0, () => L("Seedling Scout", "Explorador brote")], [60, () => L("Meadow Helper", "Ayudante del prado")], [140, () => L("Chain Builder", "Creador de cadenas")], [220, () => L("Wild Ranger", "Guardabosques")], [300, () => L("Meadow Master", "Maestro del prado")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.placed ??= {}; st.looked ??= {};
  const root = document.createElement("div"); root.className = "em mc";
  const tray = TOOLS.map((t, i) => `<button type="button" class="mc-tool" data-t="${t}" aria-label="${TOOLNAME[t]()}"><img src="photos/${TOOLPIC[t]}.jpg" alt=""><b>${TOOLNAME[t]()}</b><kbd>${i + 1}</kbd></button>`).join("");
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🌿</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="mc-count" id="count" aria-label="${L("Animals in the meadow", "Animales en el prado")}"></div>
      <div class="mc-chain" id="chains" aria-live="polite"></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🌿</span><span id="say"></span></div>
      <div class="mc-tray" id="tray">${tray}</div>
      <div class="em-pad" aria-label="${L("Move buttons", "Botones de movimiento")}">
        <button type="button" data-k="f" aria-label="${L("Up", "Arriba")}">▲</button>
        <button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Down", "Abajo")}">▼</button>
        <button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button>
      </div>
      <button type="button" class="em-land" id="act">${L("Place", "Poner")} <kbd>${L("Space", "Espacio")}</kbd></button>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("move", "mover")} · <kbd>1</kbd>-<kbd>5</kbd> ${L("choose", "elegir")} · <kbd>Q</kbd><kbd>E</kbd> ${L("turn view", "girar vista")}</div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Click the 3D view first, then use the arrow keys. Tap the grass to place too.", "Haz clic primero en la vista 3D y luego usa las flechas. También puedes tocar el prado.")}</span></div>
    <p class="em-credit" id="credit"></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang()));
  q("#coach").append(speakerButton(() => q("#say").textContent));
  fetch("photos/credits.json").then(r => r.json()).then(c => {
    const names = { rabbit: 1, fox: 1, hawk: 1, mouse: 1, grass: 1 };
    q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).filter(([k]) => names[k]).map(([k, x]) => `${k}: <a href="${x.source}" target="_blank" rel="noopener">${x.author.replace(/</g, "")}</a> (<a href="${x.licenseUrl || x.source}" target="_blank" rel="noopener">${x.license}</a>)`).join(" · ") + L(" · Fox model: Quaternius (CC0).", " · Modelo del zorro: Quaternius (CC0).");
  }).catch(() => {});
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);
  const frag = h => document.createRange().createContextualFragment(h);
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el || view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt; p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  const nextId = () => (JOBS.find(m => !st.done[m.id]) || {}).id || null;

  // ---- the living world ----
  const world = createWorld();
  const populate = () => { [[-8, -6], [6, -9], [10, 5], [-5, 9], [0, 0], [-12, 2]].forEach(([x, z]) => world.addGrass(x, z, .7)); world.addAnimal("rabbit", -3, 3, 70); world.addAnimal("rabbit", 4, -3, 70); world.addAnimal("rabbit", 7, 6, 70); world.addAnimal("fox", -12, -8, 70); world.drain(); };
  if (st.done.chain) populate(); else { world.addGrass(-8, -6, .5); world.addGrass(7, 5, .5); world.drain(); }
  let tool = "seed", jobId = null, hawkRound = null, scene = null, active = true;
  const scn = () => scene;
  const place = (x, z) => {
    if (hawkRound) return;
    if (tool === "seed") { world.addGrass(x + rnd(-.6, .6), z + rnd(-.6, .6), .3); st.placed.seed = (st.placed.seed || 0) + 1; sfx.play("pickup"); }
    else { const a = world.addAnimal(tool, x, z, 70); if (a) { st.placed[tool] = (st.placed[tool] || 0) + 1; sfx.play("pickup"); } else { say(L(`The meadow is full of ${NAME[tool]()}s for now!`, "¡El prado ya está lleno de esos animales!")); sfx.play("wrong"); } }
    save(); drainEvents(); check(); };
  const pickTool = t => { tool = t; scn() && scn().setTool(t); root.querySelectorAll(".mc-tool").forEach(b => b.classList.toggle("on", b.dataset.t === t)); };
  root.querySelectorAll(".mc-tool").forEach(b => b.onclick = () => { pickTool(b.dataset.t); sfx.play("click"); view.querySelector("canvas")?.focus(); });
  addEventListener("keydown", e => { if (e.target.closest && e.target.closest("input,textarea")) return; const i = "12345".indexOf(e.key); if (i >= 0 && !hawkRound) pickTool(TOOLS[i]); });
  root.querySelectorAll(".em-pad button").forEach(b => { const k = b.dataset.k, on = e => { e.preventDefault(); scene && scene.hold(k, true); }, off = () => scene && scene.hold(k, false); b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, off)); });
  const act = q("#act"); act.addEventListener("pointerdown", e => { e.preventDefault(); scene && scene.hold("a", true); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => act.addEventListener(ev, () => scene && scene.hold("a", false)));

  // ---- top bar, counts and the live chain strip ----
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP"; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = JOBS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === nextId() ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join("");
  };
  let lastCount = "", lastChain = "";
  const renderCounts = () => {
    const c = ["rabbit", "mouse", "fox", "hawk"].map(k => [k, world.count(k)]); const g = world.grassPatches();
    const key = c.map(x => x[1]).join(",") + "|" + g; if (key === lastCount) return; lastCount = key;
    q("#count").innerHTML = `<span><img src="photos/t-grass.jpg" alt="${L("grass patches", "montones de hierba")}"><b>${g}</b></span>` + c.map(([k, n]) => `<span><img src="photos/${TOOLPIC[k]}.jpg" alt="${NAME[k]()}"><b>${n}</b></span>`).join("");
    const ch = world.chain().map(c => c.join(">")).join("|"); if (ch !== lastChain) { lastChain = ch;
      q("#chains").innerHTML = world.chain().map(c => `<div class="mc-ch">${c.map(k => `<img src="photos/${TOOLPIC[k === "grass" ? "seed" : k]}.jpg" alt="${NAME[k]()}">`).join('<i class="mc-arrow" aria-hidden="true"></i>')}</div>`).join("") || `<div class="mc-ch mc-empty">${L("No food chain yet", "Aún no hay cadena")}</div>`; }
  };
  const drainEvents = () => { for (const e of world.drain()) { scn() && scn().fx(e.type, e);
    if (e.type === "eat" && Math.random() < .5) sfx.play("click");
    if (e.type === "catch") { sfx.play("thud"); if (hawkRound && e.player) { hawkRound.n++; renderHawk(); say(L(`Caught a mouse! The mouse ate grass. Now the hawk has the energy.`, "¡Atrapaste un ratón! El ratón comió hierba. Ahora el halcón tiene la energía.")); xp(3); } else if (!hawkRound) say(L(`A ${NAME[e.to]()} caught a ${NAME[e.from]()}. Energy moved on!`, `Un ${NAME[e.to]()} atrapó a un ${NAME[e.from]()}. ¡La energía siguió su camino!`)); }
    if (e.type === "leave" && e.why === "hungry" && !hawkRound) say(L(`A hungry ${NAME[e.kind]()} left to find food.`, `Un ${NAME[e.kind]()} con hambre se fue a buscar comida.`));
    if (e.type === "baby" && !hawkRound) say(L(`A new baby ${NAME[e.kind]()}! Lots of food helps animals grow.`, `¡Un ${NAME[e.kind]()} bebé! Con mucha comida los animales crecen.`)); } };
  setInterval(() => { world.step(.1); drainEvents(); renderCounts(); check(); }, 100);

  // ---- panel helpers ----
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const setPanel = (h, lineSel = ".em-line") => { panel.innerHTML = h; panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(lineSel)?.textContent || "")); };
  const choice = (opts, onPick, keep) => { const w = document.createElement("div"); w.className = "em-opts";
    (keep ? opts : shuffle(opts)).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.innerHTML = o.html;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); onPick(b); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); }); return w; };
  const typeWord = (word, after) => {
    const box = document.createElement("div"); box.className = "em-type";
    box.innerHTML = `<p>⌨️ ${L("Type the word:", "Escribe la palabra:")} <b class="em-word">${word.split("").map(c => `<span>${c}</span>`).join("")}</b></p><input type="text" autocomplete="off" spellcheck="false" maxlength="${word.length}" aria-label="${L("Type", "Escribe")} ${word}">`;
    const inp = box.querySelector("input"), spans = box.querySelectorAll(".em-word span");
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase(); let ok = true; spans.forEach((s, i) => { s.className = i < v.length ? (v[i] === word[i] ? "ok" : "bad") : ""; if (i < v.length && v[i] !== word[i]) ok = false; });
      if (!ok) wrongFx(inp); else if (v.length) sfx.play("click"); if (v === word) { inp.disabled = true; after(); } });
    setTimeout(() => inp.focus(), 50); return box; };
  const photo = (id, alt) => `<img class="em-photo" src="photos/${id}.jpg" alt="${alt}">`;
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };
  const finishJob = id => { if (!st.done[id]) { st.done[id] = true; st.explored[id] = true; xp(40); } renderTop(); save(); jobId = null; panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Job done!", "¡Trabajo hecho!")}</div>`);
    const n = nextId(); if (!n) { showFinish(); return; } const b = nextBtn(L("Next job", "Siguiente trabajo"), () => startJob(n)); panel.append(b); b.focus(); };
  const chip = k => `<span class="mc-link"><img src="photos/${TOOLPIC[k === "grass" ? "seed" : k]}.jpg" alt="">${NAME[k]()}</span>`;

  /* ---------- Job 1: build a chain ---------- */
  let stepChain = 0;
  const goal = (ok, txt) => `<li class="${ok ? "ok" : ""}"><b>${ok ? "✓" : "○"}</b> ${txt}</li>`;
  function chainJob() {
    stepChain = 0; setPanel(head("🌱", L("Build a food chain", "Crea una cadena alimentaria"), L("A food chain shows who eats what. Make one that really works!", "Una cadena alimentaria muestra quién come a quién. ¡Haz una que funcione!")) + `<ul class="mc-goals" id="goals"></ul><div id="box"></div>`);
    say(L("Pick Seeds (key 1). Move the ring with the arrow keys. Press Space to plant!", "Elige Semillas (tecla 1). Mueve el aro con las flechas. ¡Pulsa Espacio para plantar!")); pickTool("seed"); check();
  }
  const chainGoals = () => { const s0 = st.placed.seed >= 3, r0 = world.count("rabbit") >= 2, f0 = world.count("fox") >= 1; const g = panel.querySelector("#goals"); if (!g) return [s0, r0, f0];
    g.innerHTML = goal(s0, L(`Plant 3 seeds (${Math.min(3, st.placed.seed || 0)}/3)`, `Planta 3 semillas (${Math.min(3, st.placed.seed || 0)}/3)`)) + goal(r0, L(`Add 2 rabbits (${Math.min(2, world.count("rabbit"))}/2)`, `Pon 2 conejos (${Math.min(2, world.count("rabbit"))}/2)`)) + goal(f0, L("Add a fox", "Pon un zorro")); return [s0, r0, f0]; };
  function chainStep() {
    stepChain = 1; const box = panel.querySelector("#box"); sfx.play("correct");
    box.innerHTML = `<p class="em-line"><b>${L("Watch the rabbits eat the grass. Look at the yellow arrows!", "Mira cómo comen los conejos la hierba. ¡Mira las flechas amarillas!")}</b></p>`;
    say(L("Yellow arrows show where the energy goes.", "Las flechas amarillas muestran adónde va la energía."));
    later(() => { box.innerHTML = `<p class="em-line"><b>${L("The rabbit eats the grass. Which arrow is right?", "El conejo come hierba. ¿Qué flecha es la correcta?")}</b></p>`;
      const arrowRow = (a, b) => `<span class="mc-pair">${chip(a)}<i class="mc-arrow"></i>${chip(b)}</span>`;
      box.append(choice([{ html: arrowRow("grass", "rabbit"), ok: true }, { html: arrowRow("rabbit", "grass"), hook: L("The arrow points to the one that gets the energy.", "La flecha apunta a quien recibe la energía.") }], b => { xp(10, b); say(L("Yes! The arrow points to the eater.", "¡Sí! La flecha apunta a quien come.")); later(order, 900); }, true)); }, 1800);
  }
  function order() {
    stepChain = 2; const box = panel.querySelector("#box"); const want = ["grass", "rabbit", "fox"]; let got = [];
    box.innerHTML = `<p class="em-line"><b>${L("Build the chain. Tap the cards in order, starting with the plant.", "Crea la cadena. Toca las tarjetas en orden, empezando por la planta.")}</b></p><div class="mc-slots" id="slots"></div><div class="mc-deck" id="deck"></div>`;
    const slots = box.querySelector("#slots"), deck = box.querySelector("#deck");
    const draw = () => { slots.innerHTML = want.map((k, i) => `<span class="mc-slot ${got[i] ? "full" : ""}">${got[i] ? chip(got[i]) : i + 1}</span>`).join('<i class="mc-arrow"></i>'); };
    draw(); shuffle(want).forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "mc-card"; b.innerHTML = `<img src="photos/${TOOLPIC[k === "grass" ? "seed" : k]}.jpg" alt=""><b>${NAME[k]()}</b>`;
      b.onclick = () => { if (b.disabled) return; if (k === want[got.length]) { got.push(k); b.disabled = true; sfx.play("pickup"); draw(); if (got.length === 3) { xp(15, b); box.innerHTML = `<p class="em-fact">${L("grass", "hierba")} <i class="mc-arrow"></i> ${L("rabbit", "conejo")} <i class="mc-arrow"></i> ${L("fox", "zorro")}</p><p class="em-line"><b>${L("A food chain starts with a plant. The plant gets energy from the Sun.", "Una cadena alimentaria empieza con una planta. La planta recibe energía del Sol.")}</b></p>`; later(() => finishJob("chain"), 600); } }
        else { wrongFx(b); say(L("Start with the plant. Plants make their own food. Then the animal that eats it.", "Empieza por la planta. Las plantas fabrican su alimento. Luego el animal que se la come.")); got = []; deck.querySelectorAll("button").forEach(x => x.disabled = false); draw(); } }; deck.append(b); });
  }

  /* ---------- Job 2: take a link away ---------- */
  let balStage = 0, balHold = 0;
  function balanceJob() {
    balStage = 0; balHold = 0; setPanel(head("⚖️", L("Take a link away", "Quita un eslabón"), L("What happens when the foxes go away? Try it!", "¿Qué pasa cuando se van los zorros? ¡Pruébalo!")) + `<div id="box"></div>`);
    const box = panel.querySelector("#box"); if (world.count("fox") < 1 && !st.done.balance) world.addAnimal("fox", -14, -8, 70);
    const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = "🦊 " + L("Send the foxes away", "Mandar los zorros lejos");
    b.onclick = () => { b.remove(); const n = world.sendAway("fox"); sfx.play("whoosh"); drainEvents(); balStage = 1; st.balStart = world.count("rabbit"); say(L("The foxes are gone. Watch the rabbits and the grass...", "Los zorros se fueron. Mira los conejos y la hierba...")); box.innerHTML = `<p class="em-line"><b>${L("Watch for about 30 seconds. Counts are at the top left.", "Mira unos 30 segundos. Los números están arriba a la izquierda.")}</b></p><div class="em-meter"><i id="wm"></i></div>`; balT0 = performance.now(); };
    box.append(b); say(L("Press the button to send the foxes away. Then just watch!", "Pulsa el botón para mandar los zorros lejos. ¡Y mira!"));
  }
  let balT0 = 0;
  function balanceTick() {
    const box = panel.querySelector("#box"); if (!box) return;
    if (balStage === 1) { const t = (performance.now() - balT0) / 1000, m = panel.querySelector("#wm"); if (m) m.style.width = Math.min(100, t / 30 * 100) + "%";
      if (t > 9 && !st.balSaid1 && world.count("rabbit") >= 6) { st.balSaid1 = 1; say(L("So many rabbits! With no fox, nothing stops them.", "¡Cuántos conejos! Sin zorro, nada los frena.")); }
      if (t > 30 || world.count("rabbit") >= 11 || world.grassPatches() <= 1) { balStage = 2; balQuestion(); } }
    if (balStage === 3) { const ok = world.count("rabbit") >= 3 && world.count("rabbit") <= 10 && world.grassPatches() >= 3 && world.count("fox") >= 1; balHold = ok ? balHold + .1 : 0; const m = panel.querySelector("#wm"); if (m) m.style.width = Math.min(100, balHold / 15 * 100) + "%";
      if (balHold >= 15) { balStage = 4; sfx.play("correct"); xp(15); say(L("Balanced! Every link helps the others.", "¡Equilibrio! Cada eslabón ayuda a los demás.")); later(balCount, 800); } }
  }
  function balQuestion() {
    const box = panel.querySelector("#box"); const r = world.count("rabbit"), g = world.grassPatches(); say(L(`Now there are ${r} rabbits and ${g} patches of grass.`, `Ahora hay ${r} conejos y ${g} montones de hierba.`));
    box.innerHTML = `<p class="em-line"><b>${L(`${r} rabbits, ${g} patches of grass. What happened to the grass?`, `${r} conejos, ${g} montones de hierba. ¿Qué pasó con la hierba?`)}</b></p>`;
    box.append(choice([{ html: L("The rabbits ate lots of it", "Los conejos se comieron mucha"), ok: true }, { html: L("The foxes ate it", "Los zorros se la comieron"), hook: L("Foxes eat meat, not grass.", "Los zorros comen carne, no hierba.") }, { html: L("It was not eaten at all", "Nadie la comió"), hook: L("Look at the grass: it got shorter.", "Mira la hierba: se hizo más baja.") }], b => { xp(5, b); later(() => { box.innerHTML = `<p class="em-line"><b>${L("Fix the meadow! Bring a fox back and plant seeds. Keep 3 to 10 rabbits and 3+ patches of grass for 15 seconds.", "¡Arregla el prado! Trae un zorro y planta semillas. Mantén 3 a 10 conejos y 3+ montones de hierba durante 15 segundos.")}</b></p><div class="em-meter"><i id="wm"></i></div>`; balStage = 3; balHold = 0; pickTool("fox"); say(L("Choose the Fox (key 3) or Seeds (key 1) and place them.", "Elige el Zorro (tecla 4) o las Semillas (tecla 1) y colócalos.")); }, 700); }));
  }
  function balCount() {
    const box = panel.querySelector("#box"), n = world.count("rabbit");
    box.innerHTML = `<p class="em-line"><b>${L("Count the rabbits in the meadow now and type the number.", "Cuenta los conejos del prado ahora y escribe el número.")}</b></p><input class="mc-num" type="number" min="0" max="30" aria-label="${L("Number of rabbits", "Número de conejos")}"><button type="button" class="btn btn--signal" style="width:100%;margin-top:8px">${L("Check", "Comprobar")}</button>`;
    const inp = box.querySelector("input"), btn = box.querySelector("button"); inp.focus();
    btn.onclick = () => { const v = +inp.value, now = world.count("rabbit"); if (Math.abs(v - now) <= 1 && inp.value !== "") { btn.remove(); inp.disabled = true; xp(10, btn); box.insertAdjacentHTML("beforeend", `<p class="em-fact">${L(`Rabbits ${now}. Foxes ${world.count("fox")}. A fox keeps the rabbits from eating all the grass.`, `Conejos ${now}. Zorros ${world.count("fox")}. Un zorro evita que los conejos se coman toda la hierba.`)}</p>`); later(() => finishJob("balance"), 900); } else { wrongFx(inp); say(L("Look at the numbers at the top left and count again.", "Mira los números de arriba a la izquierda y cuenta otra vez.")); } };
  }

  /* ---------- Job 3: look closer (real photos) ---------- */
  const LOOK = [
    { id: "rabbit", kind: "herb", spots: [{ x: .40, y: .34, t: () => L("Eyes on the SIDES of its head. A rabbit can see almost all the way round to spot a fox.", "Ojos a los LADOS de la cabeza. El conejo ve casi todo alrededor para descubrir al zorro.") }, { x: .49, y: .17, t: () => L("Long ears turn like dishes to hear danger coming.", "Orejas largas que giran para oír el peligro.") }, { x: .36, y: .45, t: () => L("Flat front teeth for nibbling grass and plants.", "Dientes planos de delante para mordisquear hierba y plantas.") }] },
    { id: "fox", kind: "carn", spots: [{ x: .42, y: .50, t: () => L("Both eyes face the FRONT. This helps a hunter judge how far away its food is.", "Los dos ojos miran al FRENTE. Ayuda a un cazador a calcular a qué distancia está su comida.") }, { x: .27, y: .36, t: () => L("Pointy ears hear tiny rustles in the grass.", "Orejas puntiagudas oyen pequeños ruidos en la hierba.") }, { x: .445, y: .64, t: () => L("A strong nose sniffs out prey. Inside the mouth are sharp teeth for tearing meat (not seen in this photo).", "Un buen olfato encuentra a la presa. Dentro de la boca hay dientes afilados para desgarrar carne (no se ven en esta foto).") }] },
    { id: "hawk", kind: "prey", spots: [{ x: .81, y: .50, t: () => L("A sharp hooked beak for tearing meat.", "Un pico afilado y curvo para desgarrar carne.") }, { x: .46, y: .34, t: () => L("Huge sharp eyes can spot a mouse from high in the sky.", "Ojos enormes y agudos ven un ratón desde muy alto.") }, { x: .30, y: .62, t: () => L("Strong feathers for gliding on the wind. A hawk is a bird of prey.", "Plumas fuertes para planear con el viento. El halcón es un ave rapaz.") }] },
  ];
  function lookJob() {
    let idx = LOOK.findIndex(x => !st.looked[x.id]); if (idx < 0) idx = 0; showLook(idx);
  }
  function showLook(idx) {
    const a = LOOK[idx]; const found = new Set();
    setPanel(head("🔍", L("Look closer", "Mira de cerca"), L(`Tap the glowing dots on the ${NAME[a.id]()}.`, `Toca los puntos brillantes del ${NAME[a.id]()}.`)) + `<div class="mc-ph" id="ph"><img src="photos/${a.id}.jpg" alt="${L("A real " + a.id, "Un " + NAME[a.id]() + " de verdad")}">${a.spots.map((s, i) => `<button type="button" class="mc-dot" data-i="${i}" style="left:${s.x * 100}%;top:${s.y * 100}%" aria-label="${L("Look here", "Mira aquí")} ${i + 1}"><span>${i + 1}</span></button>`).join("")}</div><p class="em-fact" id="fact" hidden></p><div id="box"></div>`);
    say(L("Tap each dot to learn what it is for.", "Toca cada punto para saber para qué sirve."));
    panel.querySelectorAll(".mc-dot").forEach(d => d.onclick = () => { const i = +d.dataset.i, f = panel.querySelector("#fact"); f.hidden = false; f.textContent = a.spots[i].t(); d.classList.add("seen"); found.add(i); sfx.play("pickup"); say(a.spots[i].t());
      if (found.size === a.spots.length && !panel.querySelector("#box").children.length) { xp(5, d); later(() => ask(a, idx), 900); } });
  }
  function ask(a, idx) {
    const box = panel.querySelector("#box"), nm = NAME[a.id]();
    const Q = { rabbit: [L("A rabbit eats only plants. It is a...", "El conejo come solo plantas. Es un..."), L("herbivore (plant-eater)", "herbívoro (come plantas)"), L("carnivore (meat-eater)", "carnívoro (come carne)"), L("A herbivore eats plants.", "Un herbívoro come plantas.")],
      fox: [L("A fox eats rabbits and other animals. It is a...", "El zorro come conejos y otros animales. Es un..."), L("carnivore (meat-eater)", "carnívoro (come carne)"), L("herbivore (plant-eater)", "herbívoro (come plantas)"), L("A carnivore eats other animals.", "Un carnívoro come otros animales.")],
      hawk: [L("A hawk hunts mice from the sky. What kind of animal is it?", "El halcón caza ratones desde el cielo. ¿Qué tipo de animal es?"), L("a bird of prey", "un ave rapaz"), L("a plant-eater", "un comeplantas"), L("A bird of prey hunts other animals.", "Un ave rapaz caza otros animales.")] }[a.id];
    box.innerHTML = `<p class="em-line"><b>${Q[0]}</b></p>`;
    box.append(choice([{ html: Q[1], ok: true }, { html: Q[2], hook: Q[3] }], b => { xp(5, b); st.looked[a.id] = true; save(); later(() => { if (idx + 1 < LOOK.length && !st.looked[LOOK[idx + 1].id]) showLook(idx + 1); else compare(); }, 800); }));
  }
  function compare() {
    setPanel(head("🔍", L("Eyes tell a story", "Los ojos cuentan una historia"), L("Think about the three photos.", "Piensa en las tres fotos.")) + `<div id="box"></div>`); const box = panel.querySelector("#box");
    box.innerHTML = `<p class="em-line"><b>${L("Which animal has its eyes at the FRONT, to hunt?", "¿Qué animal tiene los ojos al FRENTE, para cazar?")}</b></p>`;
    const opt = k => ({ html: `<img class="mc-mini" src="photos/${TOOLPIC[k]}.jpg" alt=""> ${NAME[k]()}`, ok: k === "fox", hook: L("The rabbit has eyes on the sides to watch for danger.", "El conejo tiene los ojos a los lados para vigilar el peligro.") });
    box.append(choice([opt("rabbit"), opt("fox")], b => { xp(10, b); box.insertAdjacentHTML("beforeend", `<p class="em-fact">${L("Plant-eaters (herbivores) watch for danger. Meat-eaters (carnivores) look for food.", "Los comeplantas (herbívoros) vigilan el peligro. Los comecarne (carnívoros) buscan comida.")}</p>`); later(() => finishJob("look"), 900); }));
  }

  /* ---------- Job 4: be the hawk (the game) ---------- */
  const HAWK_SECS = 100;
  function hawkJob() {
    setPanel(head("🦅", L("Be the hawk", "Sé el halcón"), L("A hawk is a bird of prey. Fly over the meadow and catch mice to feed the chain!", "El halcón es un ave rapaz. ¡Vuela sobre el prado y atrapa ratones para alimentar la cadena!")) + photo("hawk", L("A real hawk", "Un halcón de verdad")) + `<div id="box"></div>`);
    const box = panel.querySelector("#box"); say(L("Type HAWK to take off!", "¡Escribe HALCON para despegar!")); box.append(typeWord(L("HAWK", "HALCON"), () => { box.innerHTML = `<p class="em-line"><b>${L("Left and right turn. Up goes faster. Hold Space to dive and grab a mouse!", "Izquierda y derecha giran. Arriba va más rápido. ¡Mantén Espacio para bajar en picado y atrapar un ratón!")}</b></p>`; const b = nextBtn("🦅 " + L("Fly!", "¡Volar!"), startHawk); box.append(b); b.focus(); }));
  }
  function startHawk() {
    world.sendAway("hawk"); while (world.count("mouse") < 6) world.addAnimal("mouse", rnd(-22, 22), rnd(-22, 22), 70); world.drain();
    const h = world.addAnimal("hawk", 0, -14, 90); h.player = true; h.y = 7; h.yaw = 0; h.dive = 0; hawkRound = { h, n: 0, t0: performance.now() }; scene && scene.playHawk(h); act.innerHTML = L("Dive", "Picar") + ` <kbd>${L("Space", "Espacio")}</kbd>`; q("#tray").hidden = true; q("#keys").innerHTML = `<kbd>←</kbd><kbd>→</kbd> ${L("turn", "girar")} · <kbd>↑</kbd> ${L("faster", "más rápido")} · <kbd>${L("Space", "Espacio")}</kbd> ${L("dive", "picar")}`;
    renderHawk(); say(L("Fly over a mouse, then hold Space to dive!", "¡Vuela sobre un ratón y mantén Espacio para picar!")); view.querySelector("canvas")?.focus();
    hawkRound.timer = setInterval(() => { const left = HAWK_SECS - (performance.now() - hawkRound.t0) / 1000; while (world.count("mouse") < 5) { let x, z, tries = 0; do { x = rnd(-24, 24); z = rnd(-24, 24); } while (Math.hypot(x - h.x, z - h.z) < 12 && ++tries < 20); world.addAnimal("mouse", x, z, 70); } renderHawk(); if (left <= 0) endHawk(); }, 200);
  }
  function renderHawk() { if (!hawkRound) return; const left = Math.max(0, Math.ceil(HAWK_SECS - (performance.now() - hawkRound.t0) / 1000)); setPanelHawk(left); }
  function setPanelHawk(left) { panel.innerHTML = `<h3>🦅 ${L("Hawk dive", "Picada del halcón")}</h3><div class="em-meter"><i style="width:${left / HAWK_SECS * 100}%"></i></div><p class="em-math">${hawkRound.n} <small>${L("mice caught", "ratones")}</small></p><p class="em-fact"><span class="mc-link"><img src="photos/t-grass.jpg" alt="">${NAME.grass()}</span><i class="mc-arrow"></i><span class="mc-link"><img src="photos/t-mouse.jpg" alt="">${NAME.mouse()}</span><i class="mc-arrow"></i><span class="mc-link"><img src="photos/t-hawk.jpg" alt="">${NAME.hawk()}</span></p><p class="em-line">${left}s</p>`; }
  function endHawk() {
    const r = hawkRound; clearInterval(r.timer); hawkRound = null; world.animals = world.animals.filter(a => a !== r.h); scene && scene.rangerMode(); act.innerHTML = L("Place", "Poner") + ` <kbd>${L("Space", "Espacio")}</kbd>`; q("#tray").hidden = false; q("#keys").innerHTML = `<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("move", "mover")} · <kbd>1</kbd>-<kbd>5</kbd> ${L("choose", "elegir")}`; sfx.play("correct");
    st.hawkBest = Math.max(st.hawkBest || 0, r.n); st.hawkLast = r.n; save();
    setPanel(head("🦅", L("Great flying!", "¡Qué buen vuelo!"), L(`You caught ${r.n} mice. The mice ate grass. The hawk ate the mice.`, `Atrapaste ${r.n} ratones. Los ratones comieron hierba. El halcón comió ratones.`)) + `<div id="box"></div>`); say(L("Energy moved from the grass to the mouse to the hawk.", "La energía pasó de la hierba al ratón y al halcón."));
    const box = panel.querySelector("#box"); const n = r.n;
    box.innerHTML = `<p class="em-line"><b>${L(`You caught ${n} mice. A friend catches 2 more. How many mice is that?`, `Atrapaste ${n} ratones. Un amigo atrapa 2 más. ¿Cuántos ratones son?`)}</b></p>`;
    const mk = v => ({ html: String(v), ok: v === n + 2, hook: L("Count on 2 from your number.", "Cuenta 2 más desde tu número.") });
    box.append(choice([mk(n + 2), mk(n + 1), mk(n + 3)], b => { xp(10, b); later(() => { box.innerHTML = `<p class="em-line"><b>${L("In grass → mouse → hawk, who is at the END of the chain?", "En hierba → ratón → halcón, ¿quién está al FINAL de la cadena?")}</b></p>`;
      box.append(choice([{ html: chip("hawk"), ok: true }, { html: chip("grass"), hook: L("The grass is where the chain starts.", "La hierba es donde empieza la cadena.") }, { html: chip("mouse"), hook: L("The hawk eats the mouse, so it comes after it.", "El halcón come al ratón, así que va después.") }], b2 => { xp(5, b2); later(() => finishJob("hawk"), 700); })); }, 700); }));
  }

  function startJob(id) { jobId = id; panel.innerHTML = ""; ({ chain: chainJob, balance: balanceJob, look: lookJob, hawk: hawkJob })[id](); }
  function check() {
    if (jobId === "chain" && stepChain === 0) { const [a, b, c] = chainGoals(); if (a && b && c && world.chain().some(x => x.length === 3)) chainStep(); }
    if (jobId === "balance") balanceTick();
  }
  function showFinish() {
    const f = q("#fin"); f.hidden = false; const r = rankOf(); const total = (st.placed.seed || 0) + (st.placed.rabbit || 0) + (st.placed.fox || 0) + (st.placed.mouse || 0);
    f.innerHTML = `<div role="dialog" aria-label="${L("All jobs done", "Todos los trabajos hechos")}"><div class="em-big">🏅</div><h2>${L("Meadow Ranger!", "¡Guardabosques del prado!")}</h2><p class="em-line">${RANKS[r][1]()} · ${st.xp} XP</p><p class="em-line">${L("You built a chain, fixed a broken one, looked closely and flew as a hawk.", "Creaste una cadena, arreglaste una rota, miraste de cerca y volaste como halcón.")}</p><p class="em-fact">${chip("grass")}<i class="mc-arrow"></i>${chip("rabbit")}<i class="mc-arrow"></i>${chip("fox")}</p><button type="button" class="btn btn--signal" id="again">${L("Keep playing in the meadow", "Seguir jugando en el prado")}</button></div>`;
    sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; panel.innerHTML = `<h3>🌿 ${L("Free play", "Juego libre")}</h3><p class="em-line">${L("Add animals and seeds and watch the chains. What happens if you add lots of foxes?", "Pon animales y semillas y mira las cadenas. ¿Qué pasa si pones muchos zorros?")}</p>`; };
  }

  // ---- start the 3D scene (the game still works with buttons if WebGL is missing) ----
  renderTop(); renderCounts(); pickTool("seed");
  initScene(view, world, { label: L("A 3D meadow with a rabbit, a fox and a hawk", "Un prado en 3D con un conejo, un zorro y un halcón"), active: () => active && !document.querySelector(".em-opt:focus"), onPlace: place, foxYaw: 0 }).then(s => {
    if (!s) { view.classList.add("em-nogl"); say(L("This device cannot show the 3D meadow. You can still play with the buttons.", "Este dispositivo no puede mostrar el prado en 3D. Aún puedes jugar con los botones.")); return; }
    scene = s; window.__meadow = { world, scene: s, st, startJob, place }; s.setTool(tool); view.querySelector("canvas").focus(); });
  const first = nextId(); if (first) later(() => startJob(first), 400); else { panel.innerHTML = `<h3>🌿 ${L("Free play", "Juego libre")}</h3><p class="em-line">${L("All jobs done! Add animals and seeds and watch the chains.", "¡Todos los trabajos hechos! Pon animales y semillas y mira las cadenas.")}</p>`; }
  if (first) say(L("Welcome, Meadow Ranger! Let's build a food chain.", "¡Bienvenido, guardabosques del prado! Vamos a crear una cadena alimentaria."));
}
