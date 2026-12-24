/* Energy Copter - beam light, heat, sound and movement over a town and watch what changes. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./copter-scene.js?v=3";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TYPES = { light: { i: "💡", n: () => L("Light", "Luz") }, heat: { i: "🔥", n: () => L("Heat", "Calor") }, sound: { i: "🔔", n: () => L("Sound", "Sonido") }, motion: { i: "💨", n: () => L("Movement", "Movimiento") } };
const AMT = [() => L("Off", "Nada"), () => L("A little", "Un poco"), () => L("Medium", "Medio"), () => L("A lot", "Mucho")];
/* each place: start = level when you arrive, want = the level that solves it */
const P = {
  library: { n: () => L("Library", "Biblioteca"), start: 0, want: 3, ask: () => L("It is too dark to read.", "Está muy oscuro para leer."), low: () => L("Still too dim to read.", "Aún falta luz para leer."), high: () => "" },
  sunflower: { n: () => L("Sunflower", "Girasol"), start: 0, want: 3, ask: () => L("The flower is drooping in the dark.", "La flor está caída en la oscuridad."), low: () => L("It lifts a little. It wants more.", "Se levanta un poco. Quiere más."), high: () => "" },
  owl: { n: () => L("Owl", "Búho"), start: 3, want: 0, ask: () => L("The lamp is too bright. The owl cannot sleep.", "La farola brilla demasiado. El búho no puede dormir."), low: () => "", high: () => L("The owl still has its eyes open.", "El búho sigue con los ojos abiertos.") },
  pond: { n: () => L("Frozen pond", "Estanque helado"), start: 0, want: 3, ask: () => L("The duck cannot swim on ice.", "El pato no puede nadar en el hielo."), low: () => L("Some ice melts. Look, it is smaller.", "Se derrite algo de hielo. Mira, es más pequeño."), high: () => "" },
  icecream: { n: () => L("Ice cream van", "Camión de helados"), start: 3, want: 0, ask: () => L("The giant ice cream is melting!", "¡El helado gigante se derrite!"), low: () => "", high: () => L("It is still dripping. Less heat.", "Sigue goteando. Menos calor.") },
  greenhouse: { n: () => L("Tomato house", "Invernadero"), start: 0, want: 2, ask: () => L("The tomatoes are cold. Warm, but not too hot.", "Los tomates tienen frío. Tibio, no demasiado caliente."), low: () => L("Still too chilly for big tomatoes.", "Aún hace frío para los tomates."), high: () => L("Too hot! The leaves go brown.", "¡Demasiado calor! Las hojas se secan.") },
  lighthouse: { n: () => L("Lighthouse", "Faro"), need: "light", ask: () => L("A boat cannot see the rocks.", "Un barco no ve las rocas.") },
  pipe: { n: () => L("Frozen pipe", "Tubería helada"), need: "heat", ask: () => L("The water is stuck as ice.", "El agua está atascada en forma de hielo.") },
  sleeper: { n: () => L("Sleepy farmer", "Granjero dormido"), need: "sound", ask: () => L("The farmer must wake up.", "El granjero tiene que despertar.") },
  windmill: { n: () => L("Windmill", "Molino"), need: "motion", ask: () => L("The sails are not turning.", "Las aspas no giran.") },
};
const JOBS = [
  { id: "light", icon: "💡", type: "light", sites: ["library", "sunflower", "owl"], name: () => L("Light it", "Luz") },
  { id: "heat", icon: "🔥", type: "heat", sites: ["pond", "icecream", "greenhouse"], name: () => L("Warm and cool", "Calor y frío") },
  { id: "calls", icon: "📻", sites: ["lighthouse", "pipe", "sleeper", "windmill"], name: () => L("Rescue calls", "Rescates") },
  { id: "day", icon: "🏠", sites: ["library", "greenhouse", "windmill"], name: () => L("My energy day", "Mi día") },
];
const RANKS = [[0, () => L("Cadet", "Cadete")], [60, () => L("Pilot", "Piloto")], [140, () => L("Spark Pilot", "Piloto Chispa")], [230, () => L("Energy Captain", "Capitán de la energía")], [320, () => L("Town Hero", "Héroe del pueblo")]];
const CARDS = [["lamp", "light", () => L("a reading lamp", "una lámpara de leer")], ["toaster", "heat", () => L("a toaster", "una tostadora")], ["radio", "sound", () => L("a radio", "una radio")], ["bike", "motion", () => L("a bicycle wheel going round", "la rueda de una bici girando")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🚁</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Fly buttons", "Botones de vuelo")}"><button type="button" data-k="f" aria-label="${L("Forward", "Adelante")}">▲</button><button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-k="b" aria-label="${L("Back", "Atrás")}">▼</button><button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Fly with the arrow keys and press the space bar to beam. You can also tap the buttons.", "Vuela con las flechas y pulsa la barra espaciadora para enviar. También puedes tocar los botones.")}</span></div>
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
  const day = t => { q("#day").hidden = !t; q("#day").textContent = t || ""; };

  /* 1 and 2: turn one kind of energy up or down until each place is just right. 3: pick the right kind. */
  function flyJob(job) {
    run = { id: job.id, job, at: 0, type: job.type || "light", levels: job.sites.map(k => P[k].start ?? 0), level: 3, done: job.sites.map(() => false), guessed: false };
    if (!job.type) run.levels = job.sites.map(() => 0);
    scene && scene.set(job.sites.map((k, i) => ({ id: k, level: run.levels[i] })));
    if (job.id === "calls") return mission();
    setPanel(head(job.icon, job.name(), job.id === "light" ? L("Guess first. If you shine more light, what happens to a dark room?", "Primero predice. Si das más luz, ¿qué pasa en un cuarto oscuro?") : L("Guess first. If you give ice more heat, what happens?", "Primero predice. Si das más calor al hielo, ¿qué pasa?")) + `<div id="box"></div>`);
    say(L("A good pilot makes a guess, then tests it.", "Primero una predicción, luego la prueba."));
    const box = panel.querySelector("#box"), w = document.createElement("div"); w.className = "em-opts";
    (job.id === "light" ? [L("It gets brighter", "Se ve más"), L("It gets darker", "Se oscurece"), L("Nothing changes", "No cambia nada")] : [L("It melts", "Se derrite"), L("It gets harder", "Se endurece"), L("Nothing changes", "No cambia nada")]).forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = t; b.onclick = () => { if (w.dataset.done) return; w.dataset.done = 1; run.guess = i; xp(5, b); mission(); }; w.append(b); });
    box.append(w);
  }
  function mission() {
    const job = run.job;
    setPanel(head(job.icon, job.name(), job.type ? L("Visit each place. Turn the dial up or down, then beam.", "Visita cada lugar. Sube o baja el nivel y envía.") : L("Which kind of energy does each place need? Pick it, then beam.", "¿Qué energía necesita cada lugar? Elígela y envía."))
      + `<div class="ec-row" id="sites" role="group" aria-label="${L("Places", "Lugares")}">${job.sites.map((k, i) => `<button type="button" data-s="${i}">${P[k].n()}</button>`).join("")}</div><p class="em-fact" id="ask"></p>`
      + (job.type ? `<div class="ec-dial"><button type="button" id="less" aria-label="${L("Less", "Menos")}">−</button><output id="amt" aria-live="polite"></output><button type="button" id="more" aria-label="${L("More", "Más")}">+</button></div>`
        : `<div class="ec-row" id="types" role="group" aria-label="${L("Kind of energy", "Tipo de energía")}">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-t="${k}">${t.i}<br>${t.n()}</button>`).join("")}</div>`)
      + `<button type="button" class="btn btn--signal" id="beam" style="width:100%">📡 ${L("Beam it", "Enviar")}</button><div id="box"></div>`);
    panel.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { pick(+b.dataset.s); scene && scene.goto(+b.dataset.s); });
    if (job.type) { const step = d => { run.level = Math.max(0, Math.min(3, run.level + d)); sfx.play("click"); dial(); };
      panel.querySelector("#less").onclick = () => step(-1); panel.querySelector("#more").onclick = () => step(1); }
    else panel.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { run.type = b.dataset.t; sfx.play("click"); panel.querySelectorAll("[data-t]").forEach(x => x.classList.toggle("on", x === b)); });
    if (!job.type) { run.type = null; }
    panel.querySelector("#beam").onclick = beam;
    pick(0); scene && scene.goto(0);
  }
  function dial() { const o = panel.querySelector("#amt"); if (o) o.textContent = `${TYPES[run.type].i} ${"●".repeat(run.level)}${"○".repeat(3 - run.level)} ${AMT[run.level]()}`; }
  function pick(i) {
    if (!run.done || !panel.querySelector("#sites")) return; run.at = i; const k = run.job.sites[i];
    panel.querySelectorAll("[data-s]").forEach(b => { const n = +b.dataset.s; b.classList.toggle("on", n === i); b.classList.toggle("done", run.done[n]); });
    panel.querySelector("#ask").textContent = run.done[i] ? "✅ " + L("Sorted!", "¡Resuelto!") : P[k].ask();
    if (run.job.type) { run.level = run.levels[i]; dial(); }
    say(P[k].ask());
  }
  function beam() {
    const i = run.at, k = run.job.sites[i], p = P[k];
    if (run.done[i]) return;
    if (!run.type) { wrongFx(panel.querySelector("#types")); say(L("Choose a kind of energy first.", "Primero elige un tipo de energía.")); return; }
    if (run.job.type) {
      const was = run.levels[i], now = run.level; run.levels[i] = now; scene && scene.beam(i, run.type, now);
      if (now === p.want) solve(i, now > was ? L("More energy made a change!", "¡Más energía produjo un cambio!") : L("Less energy made a change!", "¡Menos energía produjo un cambio!"));
      else { sfx.play("wrong"); say(now === was ? L("Turn the dial with minus or plus first.", "Primero cambia el nivel con menos o más.") : now < p.want ? p.low() : p.high()); }
    } else if (run.type === p.need) { scene && scene.beam(i, run.type, 3); solve(i, L(`${TYPES[run.type].n()} energy did it!`, `¡Lo consiguió la energía: ${TYPES[run.type].n().toLowerCase()}!`)); }
    else { wrongFx(panel.querySelector("#beam")); scene && scene.beam(i, run.type, 0); say(L(`${TYPES[run.type].n()} does not fix this. Think about what must change.`, `${TYPES[run.type].n()} no lo arregla. Piensa qué debe cambiar.`)); }
  }
  function solve(i, msg) {
    run.done[i] = true; xp(15); say(msg);
    const next = run.done.indexOf(false);
    pick(i);
    say(msg);
    if (next >= 0) { later(() => { pick(next); scene && scene.goto(next); }, 2200); return; }
    later(() => { panel.querySelector("#beam")?.remove(); ending(); }, 1500);
  }
  function ending() {
    const box = panel.querySelector("#box"), id = run.id;
    const Q = id === "light" ? [L("What did changing the light do?", "¿Qué hizo cambiar la luz?"), [[L("It changed what we see and how living things act", "Cambió lo que vemos y lo que hacen los seres vivos"), true], [L("It changed the names of the places", "Cambió el nombre de los lugares"), false, L("Look at the owl and the flower.", "Mira el búho y la flor.")], [L("It did nothing at all to the town", "No le hizo nada de nada al pueblo"), false, L("The room, flower and owl all changed.", "Cambiaron el cuarto, la flor y el búho.")]]]
      : id === "heat" ? [L("What happened to ice when you added heat?", "¿Qué le pasó al hielo al dar calor?"), [[L("It melted into liquid water", "Se derritió y quedó agua"), true], [L("It froze into a harder block", "Se congeló en un bloque más duro"), false, L("Remember the duck.", "Recuerda el pato.")], [L("It turned straight into wood", "Se convirtió en madera"), false, L("It became something a duck can swim in.", "Se volvió algo donde nada un pato.")]]]
      : [L("What can energy do?", "¿Qué puede hacer la energía?"), [[L("It can make things change or move", "Puede hacer cambiar o mover las cosas"), true], [L("It can only be kept in a box", "Solo se puede guardar en una caja"), false, L("You saw sails turn and ice melt.", "Viste girar aspas y derretirse hielo.")], [L("It can only make things colder", "Solo puede enfriar las cosas"), false, L("Heat warmed the pipe.", "El calor calentó la tubería.")]]];
    choice(box, Q[0], Q[1].map(([t, ok, hook]) => ({ t, ok, hook })), () => id === "calls" ? typeWord(box, L("ENERGY", "ENERGIA"), () => finishJob(id)) : finishJob(id));
  }

  /* 4: energy in your own day, with real things. */
  function dayJob() {
    run = { id: "day" }; scene && scene.set([{ id: "library", level: 3 }, { id: "greenhouse", level: 2 }, { id: "windmill", level: 2 }]);
    let i = 0;
    const step = () => {
      const [img, type, name] = CARDS[i];
      setPanel(head("🏠", `${L("My energy day", "Mi día con energía")} (${i + 1}/4)`, L(`You use ${name()}. What does it give you?`, `Usas ${name()}. ¿Qué te da?`)) + `<img class="ec-photo" src="photos/${img}.jpg" alt="${name()}"><div id="box"></div>`);
      say(L("Look for energy at home.", "Busca la energía en casa."));
      choice(panel.querySelector("#box"), L("Which energy?", "¿Qué energía?"), Object.entries(TYPES).map(([k, t]) => ({ t: `${t.i} ${t.n()}`, ok: k === type, hook: L("Think: what do you notice when you use it?", "Piensa: ¿qué notas al usarlo?") })), () => { if (++i < CARDS.length) step(); else favourite(); });
    };
    const favourite = () => {
      setPanel(head("🏠", L("Your own use", "Tu propio uso"), L("Which energy helped you most today? Any answer is fine.", "¿Qué energía te ayudó más hoy? Cualquier respuesta vale.")) + `<div id="box"></div>`);
      const box = panel.querySelector("#box"); choice(box, L("Pick one", "Elige una"), Object.values(TYPES).map(t => ({ t: `${t.i} ${t.n()}`, ok: true })), () => finishJob("day"));
    };
    step();
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; if (id === "day") dayJob(); else flyJob(JOBS.find(j => j.id === id)); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Town Hero!", "¡Héroe del pueblo!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You used light, heat, sound and movement to change things.", "Usaste luz, calor, sonido y movimiento para cambiar las cosas.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("light"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D town at night and a little helicopter", "Un pueblo 3D de noche y un helicóptero"), onNear: i => { if (run?.done && !run.done[i] && run.at !== i) { pick(i); sfx.play("click"); } }, onSpace: () => panel.querySelector("#beam")?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__copter = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
