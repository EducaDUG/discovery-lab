/* Gadget Workshop - sort natural and human-made things, build a computer, pick the right tool and save resources at home. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./shop-scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JOBS = [
  { id: "sort", icon: "📦", name: () => L("Sort it", "Clasifica") },
  { id: "build", icon: "🖥️", name: () => L("Build it", "Monta") },
  { id: "tools", icon: "🔧", name: () => L("Right tool", "Herramienta") },
  { id: "save", icon: "💧", name: () => L("Save it", "Ahorra") },
];
const RANKS = [[0, () => L("Helper", "Ayudante")], [60, () => L("Sorter", "Clasificador")], [150, () => L("Builder", "Constructor")], [240, () => L("Engineer", "Ingeniero")], [320, () => L("Eco Inventor", "Eco inventor")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🛠️</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Turn the view", "Girar la vista")}"><button type="button" data-k="b" style="grid-column:1;grid-row:1" aria-label="${L("Look left", "Mirar a la izquierda")}">◀</button><button type="button" data-k="f" style="grid-column:2;grid-row:1" aria-label="${L("Look right", "Mirar a la derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Tap the buttons to play. Arrow keys turn the view, the space bar presses the big button, and you will type a few words.", "Toca los botones para jugar. Las flechas giran la vista, la barra espaciadora pulsa el botón grande y escribirás algunas palabras.")}</span></div>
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

  /* 1: natural or human-made, and which living thing it came from. */
  function sortJob() {
    run = { id: "sort" }; scene && scene.mode("bench"); let i = 0;
    const list = [
      ["rock", L("a rock", "una roca"), "natural"],
      ["boll", L("cotton on the plant", "algodón en la planta"), "natural"],
      ["paper", L("paper pages", "hojas de papel"), "made", L("trees", "árboles")],
      ["jumper", L("a wool jumper", "un jersey de lana"), "made", L("sheep", "ovejas")],
      ["cheese", L("cheese", "queso"), "made", L("cows", "vacas")],
      ["block", L("foam toy blocks", "bloques de juguete de gomaespuma"), "made"],
    ];
    const one = () => {
      const [img, name, kind, from] = list[i]; scene && scene.item();
      setPanel(head("📦", `${L("Sort it", "Clasifica")} ${i + 1}/${list.length}`, L(`Look: ${name}. Is it natural or human-made?`, `Mira: ${name}. ¿Es natural o hecho por personas?`)) + photo(img, name) + `<div id="box"></div>`);
      say(L("Natural means we find it in nature. Human-made means people changed it into something new.", "Natural: se encuentra en la naturaleza. Hecho por personas: la gente lo ha transformado en algo nuevo."));
      const next = () => { if (++i < list.length) one(); else finishJob("sort"); };
      choice(panel.querySelector("#box"), L("Send it to the bin", "Envíalo a la caja"), [
        { t: L("Natural", "Natural"), ok: kind === "natural", hook: L("Did people make this in a factory or kitchen?", "¿Lo han hecho personas en una fábrica o una cocina?") },
        { t: L("Human-made", "Hecho por personas"), ok: kind === "made", hook: L("Is this how you would find it in nature?", "¿Lo encontrarías así en la naturaleza?") }], () => {
        scene && scene.drop(kind);
        if (!from) return later(next, 700);
        const all = [L("trees", "árboles"), L("sheep", "ovejas"), L("cows", "vacas")];
        choice(panel.querySelector("#box"), L("Which living thing did it start from?", "¿De qué ser vivo viene?"), all.map(t => ({ t, ok: t === from, hook: L("Think about what it feels or tastes like.", "Piensa en cómo es al tocarlo o probarlo.") })), () => { say(L(`Yes: ${name} starts with ${from}.`, `Sí: ${name} viene de ${from}.`)); later(next, 500); });
      });
    };
    one();
  }

  /* 2: build a computer by fixing what is missing, then type on it. */
  function buildJob() {
    run = { id: "build" }; scene && scene.mode("desk"); scene && scene.unplug();
    const PARTS = { tower: L("Computer box", "Torre"), monitor: L("Screen", "Pantalla"), keyboard: L("Keyboard", "Teclado"), mouse: L("Mouse", "Ratón"), speaker: L("Speaker", "Altavoz") };
    const steps = [
      ["tower", L("The computer needs a part that does the thinking and keeps your work.", "El ordenador necesita una parte que piense y guarde tu trabajo.")],
      ["monitor", L("It is thinking, but you cannot see anything. What is missing?", "Está pensando, pero no ves nada. ¿Qué falta?")],
      ["keyboard", L("You want to write your name. What is missing?", "Quieres escribir tu nombre. ¿Qué falta?")],
      ["mouse", L("You want to point at a picture and click it. What is missing?", "Quieres señalar un dibujo y hacer clic. ¿Qué falta?")],
      ["speaker", L("A song is playing, but it is silent. What is missing?", "Suena una canción, pero no se oye. ¿Qué falta?")],
    ];
    let i = 0;
    const one = () => {
      const [id, ask] = steps[i];
      setPanel(head("🖥️", `${L("Build it", "Monta")} ${i + 1}/5`, ask) + `<div id="box"></div>`); say(ask);
      choice(panel.querySelector("#box"), L("Plug in a part", "Conecta una pieza"), Object.keys(PARTS).filter(k => k === id || !steps.slice(0, i).some(s => s[0] === k)).slice(0, 5).map(k => ({ t: PARTS[k], ok: k === id, hook: L(`The ${PARTS[k].toLowerCase()} does a different job. Read the problem again.`, `${PARTS[k]}: hace otra cosa. Lee el problema otra vez.`) })), () => {
        scene && scene.plug(id);
        if (id === "monitor") scene && scene.screen(L("HELLO!", "¡HOLA!"));
        if (id === "speaker") { scene && scene.screen("♪ ♫ ♪"); scene && scene.sound(); }
        if (id === "keyboard") { const w = L("HELLO", "HOLA"); scene && scene.screen("_"); return typeWord(panel.querySelector("#box"), w, () => { scene && scene.screen(w); next(); }); }
        later(next, 1200);
      });
    };
    const next = () => { if (++i < steps.length) one(); else later(inout, 800); };
    const inout = () => {
      let k = 0; const q2 = [["keyboard", true], ["monitor", false], ["mouse", true], ["speaker", false]];
      const ask = () => { const [id, inp] = q2[k]; setPanel(head("🖥️", `${L("In or out?", "¿Entra o sale?")} ${k + 1}/4`, PARTS[id]) + `<div id="box"></div>`);
        choice(panel.querySelector("#box"), L("Which way does information go?", "¿Hacia dónde va la información?"), [
          { t: L("In: I tell the computer", "Entra: yo le digo algo"), ok: inp, hook: L("Do you give it something with this part?", "¿Le das algo con esta pieza?") },
          { t: L("Out: the computer tells me", "Sale: el ordenador me dice"), ok: !inp, hook: L("Do you see or hear something from it?", "¿Ves u oyes algo con ella?") }], () => { if (++k < q2.length) ask(); else finishJob("build"); }); };
      ask();
    };
    one();
  }

  /* 3: pick a technology for a purpose, then judge how people use it. */
  function toolsJob() {
    run = { id: "tools" }; scene && scene.mode("bench"); scene && scene.item(); let i = 0;
    const T = { microscope: L("Microscope", "Microscopio"), thermometer: L("Thermometer", "Termómetro"), phone: L("Phone", "Teléfono") };
    const list = [["microscope", L("You want to see something too tiny for your eyes.", "Quieres ver algo demasiado pequeño para tus ojos.")], ["phone", L("You want to talk to Grandma, who lives far away.", "Quieres hablar con la abuela, que vive lejos.")], ["thermometer", L("You feel hot and ill. Do you have a fever?", "Tienes calor y malestar. ¿Tienes fiebre?")]];
    const one = () => { const [id, ask] = list[i]; setPanel(head("🔧", `${L("Right tool", "Herramienta")} ${i + 1}/3`, ask) + `<div id="box"></div>`); say(ask);
      choice(panel.querySelector("#box"), L("Which technology?", "¿Qué tecnología?"), Object.keys(T).map(k => ({ t: T[k], ok: k === id, hook: L("What is that tool made to do?", "¿Para qué está hecha esa herramienta?") })), () => {
        panel.querySelector("#box").innerHTML = photo(id, T[id]); scene && scene.drop("made"); later(() => { scene && scene.item(); if (++i < 3) one(); else judge(0); }, 1500); }); };
    const CASES = [
      [L("Sam uses a tablet in bed until very late, and is tired at school.", "Sam usa la tableta en la cama hasta muy tarde y en clase tiene sueño."), false, L("Turn it off before bedtime", "Apagarla antes de dormir")],
      [L("Ana video calls her cousin to practise reading together.", "Ana hace una videollamada a su primo para practicar lectura juntos."), true],
      [L("A walker looks at a phone while crossing the road.", "Una persona mira el móvil mientras cruza la calle."), false, L("Look up and put the phone away", "Mirar al frente y guardar el móvil")],
    ];
    function judge(k) { const [text, good, fix] = CASES[k]; setPanel(head("⚖️", `${L("Good use?", "¿Buen uso?")} ${k + 1}/3`, text) + `<div id="box"></div>`); say(text);
      const next = () => k < 2 ? judge(k + 1) : finishJob("tools");
      choice(panel.querySelector("#box"), L("What do you think?", "¿Qué te parece?"), [{ t: L("Helpful", "Ayuda"), ok: good, hook: L("Could someone get hurt or tired?", "¿Alguien puede hacerse daño o cansarse?") }, { t: L("A problem", "Es un problema"), ok: !good, hook: L("Who is helped here?", "¿A quién ayuda esto?") }], () => {
        if (good) return later(next, 500);
        choice(panel.querySelector("#box"), L("What would fix it?", "¿Cómo se arregla?"), [{ t: fix, ok: true }, { t: L("Make the screen brighter", "Subir el brillo"), ok: false, hook: L("Would that solve the problem?", "¿Eso lo soluciona?") }], next); }); }
    one();
  }

  /* 4: predict, change habits, run a week and compare the meters. */
  function saveJob() {
    run = { id: "save", on: { tap: false, lamp: false, jar: false }, ran: 0 }; scene && scene.mode("home");
    const reset = () => scene && scene.house({ water: 1, power: 1, tap: true, lamp: true, reuse: false });
    reset();
    setPanel(head("💧", L("Save it", "Ahorra"), L("Predict first. If we leave the tap running all week, what happens to the water?", "Predice. Si dejamos el grifo abierto toda la semana, ¿qué pasa con el agua?")) + `<div id="box"></div>`);
    choice(panel.querySelector("#box"), L("My guess", "Mi predicción"), [L("Lots is wasted", "Se gasta mucha"), L("Nothing changes", "No cambia nada"), L("We get more", "Tendremos más")].map(t => ({ t, ok: true })), play);
    function play() {
      const H = [["tap", L("Turn off the tap while brushing", "Cerrar el grifo al cepillarte")], ["lamp", L("Switch off lights in empty rooms", "Apagar luces en cuartos vacíos")], ["jar", L("Reuse an old jar for pencils", "Reutilizar un tarro para lápices")]];
      setPanel(head("💧", L("Save it", "Ahorra"), L("Run a week with no changes. Then switch habits on and run it again.", "Prueba una semana sin cambios. Después activa hábitos y prueba otra vez."))
        + H.map(([k, t]) => `<button type="button" class="em-opt sw" data-h="${k}" aria-pressed="false"><span>${t}</span><b>${L("OFF", "NO")}</b></button>`).join("")
        + `<button type="button" class="btn btn--signal" id="act" style="width:100%">▶ ${L("Run a week", "Pasar una semana")}</button>`
        + [["w", "💧", "#2f9fe8"], ["p", "⚡", "#52c23f"]].map(([k, ic, c]) => `<div class="meter">${ic}<i><b id="m${k}" style="width:100%;background:${c}"></b></i><span id="n${k}">100</span></div>`).join("")
        + `<p class="em-fact" id="info" role="status"></p><div id="box"></div>`);
      say(L("Watch the water tank and the battery.", "Observa el depósito de agua y la batería."));
      panel.querySelectorAll("[data-h]").forEach(b => b.onclick = () => { const k = b.dataset.h, on = run.on[k] = !run.on[k]; b.setAttribute("aria-pressed", on); b.classList.toggle("ok", on); b.querySelector("b").textContent = on ? L("ON", "SÍ") : L("OFF", "NO"); sfx.play("click"); reset(); scene && scene.house({ tap: !run.on.tap, lamp: !run.on.lamp, reuse: run.on.jar }); meters(100, 100); });
      const meters = (w, p) => { [["w", w], ["p", p]].forEach(([k, v]) => { panel.querySelector("#m" + k).style.width = v + "%"; panel.querySelector("#n" + k).textContent = v; }); };
      panel.querySelector("#act").onclick = () => {
        const o = run.on, w = o.tap ? 80 : 30, p = o.lamp ? 75 : 35, all = o.tap && o.lamp && o.jar;
        scene && scene.house({ water: w / 100, power: p / 100, tap: !o.tap, lamp: !o.lamp, reuse: o.jar }); meters(w, p); sfx.play("click");
        const info = panel.querySelector("#info");
        info.textContent = L(`Water left: ${w}. Electricity left: ${p}. ${o.jar ? "The jar has a new job, so less goes in the bin." : "The old jar went in the bin."}`, `Agua que queda: ${w}. Electricidad que queda: ${p}. ${o.jar ? "El tarro tiene un nuevo uso y hay menos basura." : "El tarro fue a la basura."}`);
        say(info.textContent); info.scrollIntoView({ block: "nearest" });
        if (!o.tap && !o.lamp && !o.jar && !run.base) { run.base = true; xp(10); }
        if (all && !run.solved) { run.solved = true; xp(20); if (!run.base) say(info.textContent + " " + L("Saving works!", "¡Ahorrar funciona!")); later(() => typeWord(panel.querySelector("#box"), L("REUSE", "REUSAR"), () => finishJob("save")), 900); }
        else if (!all) say(info.textContent + " " + L("Can you keep even more?", "¿Puedes guardar aún más?"));
      };
    }
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
  function startJob(id) { panel.innerHTML = ""; ({ sort: sortJob, build: buildJob, tools: toolsJob, save: saveJob })[id](); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Eco Inventor!", "¡Eco inventor!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You sorted, built a computer, chose tools and saved resources.", "Has clasificado, montado un ordenador, elegido herramientas y ahorrado recursos.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("sort"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D workshop", "Un taller en 3D"), natural: L("Natural", "Natural"), made: L("Human-made", "Hecho"), onSpace: () => panel.querySelector("#act")?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__shop = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
