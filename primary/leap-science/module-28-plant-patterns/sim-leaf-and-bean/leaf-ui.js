/* Leaf & Bean - hunt leaves, send two trees through the seasons, raise a bean. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./leaf-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TREES = { oak: { n: () => L("Oak", "Roble"), t: () => L("wavy edges, like rounded bumps", "bordes ondulados, con bultos redondos") }, maple: { n: () => L("Maple", "Arce"), t: () => L("five points, like a hand", "cinco puntas, como una mano") }, birch: { n: () => L("Birch", "Abedul"), t: () => L("small and pointed at the tip", "pequeña y acabada en punta") }, pine: { n: () => L("Pine", "Pino"), t: () => L("thin needles", "agujas finas") } };
const JOBS = [{ id: "leaves", icon: "🍁", name: () => L("Leaf hunt", "Caza de hojas") }, { id: "seasons", icon: "❄️", name: () => L("Winter test", "Prueba de invierno") }, { id: "bean", icon: "🌱", name: () => L("Grow a bean", "Cultiva una alubia") }];
const RANKS = [[0, () => L("Seedling", "Plantita")], [60, () => L("Leaf Finder", "Busca hojas")], [130, () => L("Tree Watcher", "Observa árboles")], [210, () => L("Bean Grower", "Cultivador")], [280, () => L("Plant Expert", "Experto en plantas")]];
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
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Arrow keys walk in the park. You can also drag on the 3D picture. Tap the buttons for everything else.", "Las flechas caminan por el parque. También puedes arrastrar en la imagen 3D. Toca los botones para lo demás.")}</span></div>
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

  /* 1. leaf hunt and display board */
  function leavesJob() {
    run = { id: "leaves", got: [] }; pad(true); day(""); scene && scene.set("park");
    setPanel(head("🍁", L("Leaf hunt", "Caza de hojas"), L("Walk with the arrow keys. Collect the 8 leaves with glowing rings.", "Camina con las flechas. Recoge las 8 hojas con anillos brillantes.")) + meter + `<div id="box"></div>`);
    say(L("Each tree drops its own kind of leaf. Look at the shape!", "Cada árbol tiene su propio tipo de hoja. ¡Mira la forma!")); setMeter(0, 8); view.querySelector("canvas")?.focus({ preventScroll: true });
  }
  function onPick(kind) {
    if (run?.id !== "leaves" || run.got.length >= 8) return; run.got.push(kind); sfx.play("pickup"); setMeter(run.got.length, 8);
    say(L(`${kind === "oak" ? "An" : "A"} ${TREES[kind].n().toLowerCase()} leaf: ${TREES[kind].t()}.`, `Una hoja de ${TREES[kind].n().toLowerCase()}: ${TREES[kind].t()}.`));
    if (run.got.length === 8) { xp(20); later(board, 900); }
  }
  function board() {
    pad(false); const order = shuffle(Object.keys(TREES)); let i = 0;
    setPanel(head("📒", L("My leaf collection", "Mi colección de hojas"), L("Label your display. Read the clue and tap the tree.", "Pon las etiquetas. Lee la pista y toca el árbol.")) + `<div id="box"></div>`);
    const box = panel.querySelector("#box");
    const ask = () => { if (i >= order.length) return choice(box, L("Which leaf is a needle?", "¿Qué hoja es una aguja?"), ["pine", "oak", "maple"].map(k => ({ html: TREES[k].n(), ok: k === "pine", hook: L("Needles are long and very thin.", "Las agujas son largas y muy finas.") })), () => typeWord(box, L("LEAF", "HOJA"), () => finishJob("leaves")));
      const k = order[i]; say(L(`Leaf ${i + 1}: ${TREES[k].t()}.`, `Hoja ${i + 1}: ${TREES[k].t()}.`));
      choice(box, L(`Whose leaf has ${TREES[k].t()}?`, `¿De quién es la hoja con ${TREES[k].t()}?`), Object.keys(TREES).map(o => ({ html: `<img class="mc-mini" src="photos/${o}.jpg" alt=""> ${TREES[o].n()}`, ok: o === k, hook: L("Look at the shape in the photo again.", "Mira otra vez la forma en la foto.") })), () => later(() => { i++; ask(); }, 800)); };
    ask();
  }

  /* 2. two trees through the seasons */
  function seasonsJob() {
    run = { id: "seasons" }; pad(false); day(L("☀️ Summer", "☀️ Verano")); scene && scene.set("weather");
    setPanel(head("❄️", L("Winter test", "Prueba de invierno"), L("A maple is on the left. A pine is on the right. Guess first!", "A la izquierda hay un arce. A la derecha, un pino. ¡Primero adivina!")) + `<div id="box"></div>`);
    say(L("What will happen in winter?", "¿Qué pasará en invierno?")); const box = panel.querySelector("#box");
    box.innerHTML = `<p class="em-line"><b>${L("My guess: which tree keeps its leaves?", "Mi idea: ¿qué árbol conserva las hojas?")}</b></p>`; const w = document.createElement("div"); w.className = "em-opts";
    [["maple", L("Maple", "Arce")], ["pine", L("Pine", "Pino")], ["both", L("Both", "Los dos")]].forEach(([v, t]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = t; b.onclick = () => { run.guess = v; xp(5, b); seasonStep(box, 1); }; w.append(b); }); box.append(w);
  }
  function seasonStep(box, n) {
    box.innerHTML = ""; const b = nextBtn(n === 1 ? L("🍂 Bring autumn", "🍂 Trae el otoño") : L("❄️ Bring winter", "❄️ Trae el invierno"), () => {
      sfx.play("whoosh"); day(n === 1 ? L("🍂 Autumn", "🍂 Otoño") : L("❄️ Winter", "❄️ Invierno")); scene && scene.season(n);
      say(n === 1 ? L("The maple leaves change colour. The pine stays green.", "Las hojas del arce cambian de color. El pino sigue verde.") : L("Cold and snow. Watch the maple!", "Frío y nieve. ¡Mira el arce!"));
      later(() => n === 1 ? seasonStep(box, 2) : seasonAfter(box), 3200); }); box.append(b);
  }
  function seasonAfter(box) {
    const good = run.guess === "pine"; const tell = good ? L("Your guess was right: the pine kept its leaves.", "Acertaste: el pino conservó sus hojas.") : L("Now you know: the pine kept its leaves and the maple dropped them.", "Ahora lo sabes: el pino conservó sus hojas y el arce las soltó.");
    say(tell);
    choice(box, L("Why does the maple drop its leaves?", "¿Por qué el arce suelta las hojas?"), [{ html: L("To save water in winter", "Para ahorrar agua en invierno"), ok: true }, { html: L("Because it has stopped living", "Porque ha dejado de vivir"), hook: L("It grows new leaves in spring, so it is alive.", "En primavera le salen hojas nuevas: está vivo.") }, { html: L("To give the pine more room", "Para dejar sitio al pino"), hook: L("Think about cold, frozen ground.", "Piensa en el suelo frío y helado.") }], () => later(() => {
      choice(box, L("A tree that drops all its leaves is...", "Un árbol que pierde todas sus hojas es..."), [{ html: L("deciduous", "de hoja caduca"), ok: true }, { html: L("coniferous", "una conífera"), hook: L("Conifers have cones, like the pine.", "Las coníferas tienen piñas, como el pino.") }], () => later(() => {
        choice(box, L("Needles are thin and waxy. That helps the pine to...", "Las agujas son finas y cerosas. Así el pino..."), [{ html: L("keep water and shed snow", "guarda agua y deja caer la nieve"), ok: true }, { html: L("catch lots of heavy snow", "recoge mucha nieve pesada"), hook: L("Heavy snow can break branches.", "La nieve pesada puede romper ramas.") }, { html: L("drink more water", "bebe más agua"), hook: L("The wax keeps water in.", "La cera retiene el agua.") }], () => { day(L("🌸 Spring", "🌸 Primavera")); scene && scene.season(0); say(L("Spring: the maple grows new leaves. The pattern repeats every year.", "Primavera: al arce le salen hojas nuevas. El patrón se repite cada año.")); later(() => finishJob("seasons"), 1500); }); }, 800)); }, 800));
  }

  /* 3. bean life cycle */
  const BEAN = [
    { need: "water", photo: "seed", d: 1, say: () => L("A dry bean seed sleeps in the soil. What wakes it up?", "Una semilla de alubia duerme en la tierra. ¿Qué la despierta?") },
    { need: "water", photo: "sprout", d: 4, say: () => L("A root! Now the shoot wants to push up. What helps?", "¡Una raíz! Ahora el tallo quiere subir. ¿Qué le ayuda?") },
    { need: "sun", photo: "sprout", d: 10, say: () => L("The shoot is out. Leaves make food. What do they need?", "El tallo ha salido. Las hojas fabrican comida. ¿Qué necesitan?") },
    { need: "sun", photo: "flower", d: 40, say: () => L("A leafy plant! What gives it energy to flower?", "¡Una planta con hojas! ¿Qué le da energía para florecer?") },
    { need: "water", photo: "pod", d: 60, say: () => L("Flowers! Pods need something to swell fat. What?", "¡Flores! Las vainas necesitan algo para engordar. ¿Qué?") },
  ];
  function beanJob() { run = { id: "bean", s: 0, n: 0 }; pad(false); scene && scene.set("bean"); beanStep(); }
  function beanStep() {
    const b = BEAN[run.s]; run.n = 0; run.busy = false; day(L(`Day ${b.d}`, `Día ${b.d}`));
    setPanel(head("🌱", L("Grow a bean", "Cultiva una alubia"), b.say()) + `<div class="ss-stage">${img(b.photo)}<small>${L("The real thing", "Así es de verdad")}</small></div>` + meter + `<div class="em-opts" id="tools"></div>`); say(b.say()); setMeter(0, 3);
    const t = panel.querySelector("#tools");
    [["water", L("💧 Water", "💧 Agua")], ["sun", L("☀️ Sun", "☀️ Sol")], ["snow", L("❄️ Snow", "❄️ Nieve")]].forEach(([k, label]) => { const x = document.createElement("button"); x.type = "button"; x.className = "em-opt"; x.dataset.k = k; x.textContent = label;
      x.onclick = () => { if (run.busy) return; k === "water" ? scene && scene.water() : k === "sun" ? scene && scene.shine() : scene && scene.cold();
        if (k !== b.need) { wrongFx(x); say(k === "snow" ? L("Brr! Cold stops a bean growing.", "¡Brr! El frío no deja crecer a la alubia.") : run.s < 2 && k === "sun" ? L("It is under the soil. It cannot see the sun yet. Try something wet.", "Está bajo la tierra. Aún no ve el sol. Prueba con algo mojado.") : L("Good for plants, but not what it needs most now.", "Es bueno para las plantas, pero ahora necesita más otra cosa.")); return; }
        run.n++; sfx.play("click"); setMeter(run.n, 3);
        if (run.n >= 3) { run.busy = true; xp(10, x); run.s++; scene && scene.grow(run.s); later(() => run.s < BEAN.length ? beanStep() : beanCards(), 2300); } }; t.append(x); });
  }
  function beanCards() {
    day(""); const want = [["seed", L("Seed", "Semilla")], ["sprout", L("Sprout", "Brote")], ["flower", L("Flowering plant", "Planta con flores")], ["pod", L("Bean pods", "Vainas")]]; let got = 0;
    setPanel(head("🔁", L("Bean life cycle", "Ciclo de la alubia"), L("Tap the photos in order, starting with the seed.", "Toca las fotos en orden, empezando por la semilla.")) + `<div class="ss-cards" id="deck"></div><div id="box"></div>`); say(L("What came first?", "¿Qué fue primero?"));
    const deck = panel.querySelector("#deck"), box = panel.querySelector("#box");
    shuffle(want).forEach(w => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = img(w[0]) + `<span>${w[1]}</span>`;
      b.onclick = () => { if (w[0] !== want[got][0]) { wrongFx(b); say(L("Not yet. What did you see before that?", "Todavía no. ¿Qué viste antes?")); return; } got++; b.disabled = true; b.querySelector("span").textContent = `${got}. ${w[1]}`; sfx.play("pickup");
        if (got === 4) { xp(15, b); later(() => choice(box, L("What is inside a bean pod?", "¿Qué hay dentro de una vaina?"), [{ html: L("New seeds", "Semillas nuevas"), ok: true }, { html: L("Little leaves", "Hojas pequeñas"), hook: L("Open a pod and you find beans.", "Si abres una vaina encuentras alubias.") }, { html: L("Only water", "Solo agua"), hook: L("Beans are seeds.", "Las alubias son semillas.") }], () => typeWord(box, L("BEAN", "BROTE"), () => finishJob("bean"))), 700); } }; deck.append(b); });
  }
  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save(); panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; if (id === "leaves") leavesJob(); else if (id === "seasons") seasonsJob(); else beanJob(); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Plant Expert!", "¡Experto en plantas!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You collected leaves, tested winter and grew a bean.", "Recogiste hojas, probaste el invierno y cultivaste una alubia.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; startJob("leaves"); }; }

  renderTop(); pad(false);
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D garden", "Un jardín en 3D"), onPick }).then(s => {
    if (!s) { view.classList.add("em-nogl"); scene = null; startJob(nextId() === "leaves" || !nextId() ? "seasons" : nextId()); return; }
    scene = s; window.__leaf = { st, scene: s, startJob, onPick, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
