/* Resource Railway - fetch natural resources by train, make products, and see what comes back over time. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./rail-scene.js?v=3";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SITES = {
  factory: { i: "🏭", n: () => L("Factory", "Fábrica") },
  forest: { i: "🌲", n: () => L("Forest", "Bosque"), res: () => L("wood", "madera"), col: 0x9a6a3a, job: () => L("Forester", "Guarda forestal"), back: true },
  farm: { i: "🐑", n: () => L("Sheep farm", "Granja de ovejas"), res: () => L("wool", "lana"), col: 0xf7f3ea, job: () => L("Farmer", "Granjero"), back: true },
  quarry: { i: "⛱️", n: () => L("Sand quarry", "Cantera de arena"), res: () => L("sand", "arena"), col: 0xecd48f, job: () => L("Quarry worker", "Cantero"), back: false },
  mine: { i: "⛏️", n: () => L("Metal mine", "Mina de metal"), res: () => L("metal ore", "mineral de metal"), col: 0xb5763e, job: () => L("Miner", "Minero"), back: false },
  coal: { i: "🪨", n: () => L("Coal", "Carbón"), col: 0x222222, back: false, use: () => L("burned to make electricity", "se quema para hacer electricidad") },
  oil: { i: "🛢️", n: () => L("Oil", "Petróleo"), col: 0x2d3a55, back: false, use: () => L("fuel for cars and making plastic", "combustible y plástico") },
  wind: { i: "🌬️", n: () => L("Wind", "Viento"), back: true, use: () => L("turns turbines for electricity", "mueve turbinas para dar electricidad") },
};
const ORDERS = [["table", "forest", () => L("a wooden chair", "una silla de madera")], ["jumper", "farm", () => L("a wool jumper", "un jersey de lana")], ["jar", "quarry", () => L("a glass jar", "un tarro de cristal")], ["spoon", "mine", () => L("a metal spoon", "una cuchara de metal")]];
const JOBS = [
  { id: "make", icon: "🏭", name: () => L("Make it", "Fabricar") },
  { id: "time", icon: "⏳", name: () => L("Time ride", "El tiempo") },
  { id: "extra", icon: "♻️", name: () => L("Leftovers", "Sobrantes") },
  { id: "home", icon: "🏠", name: () => L("My things", "Mis cosas") },
];
const RANKS = [[0, () => L("Loader", "Cargador")], [60, () => L("Driver", "Maquinista")], [140, () => L("Engineer", "Ingeniero")], [230, () => L("Station Chief", "Jefe de estación")], [320, () => L("Resource Hero", "Héroe de los recursos")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🚂</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Train buttons", "Botones del tren")}"><button type="button" data-k="b" style="grid-column:1;grid-row:1" aria-label="${L("Back", "Atrás")}">◀</button><button type="button" data-k="f" style="grid-column:2;grid-row:1" aria-label="${L("Go", "Avanzar")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Drive with the arrow keys and press the space bar to load. You can also tap the buttons.", "Conduce con las flechas y pulsa la barra espaciadora para cargar. También puedes tocar los botones.")}</span></div>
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

  const btns = (list, cls = "ec-row") => `<div class="${cls}" role="group">${list.join("")}</div>`;
  const places = ids => btns(ids.map((k, i) => `<button type="button" data-s="${i}">${SITES[k].i}<br>${SITES[k].n()}</button>`));
  const mark = i => panel.querySelectorAll("[data-s]").forEach(b => b.classList.toggle("on", +b.dataset.s === i));
  const wirePlaces = () => panel.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { scene ? scene.goto(+b.dataset.s) : 0; arrive(+b.dataset.s); });
  function arrive(i) { if (!run?.ids) return; run.at = i; mark(i); run.onArrive?.(i); }

  /* 1: read the order, drive to the right site, load, bring it to the factory, name the job. */
  function makeJob() {
    const ids = ["factory", "forest", "farm", "quarry", "mine"]; run = { id: "make", ids, n: 0, at: 0, cargo: null };
    scene && scene.set(ids); scene && scene.cargo(null);
    const order = () => {
      const [img, src, name] = ORDERS[run.n]; run.cargo = null;
      setPanel(head("🏭", `${L("Order", "Pedido")} ${run.n + 1}/4`, L(`The factory must make ${name()}. Which natural resource does it need? Drive there.`, `La fábrica debe hacer ${name()}. ¿Qué recurso natural necesita? Ve allí.`))
        + `<img class="ec-photo" src="photos/${img}.jpg" alt="${name()}">` + places(ids) + `<button type="button" class="btn btn--signal" id="act" style="width:100%">📦 ${L("Load / unload", "Cargar / descargar")}</button><div id="box"></div>`);
      say(L(`Find what ${name()} is made from.`, `Busca de qué está hecho: ${name()}.`)); wirePlaces(); mark(run.at);
      panel.querySelector("#act").onclick = () => {
        const here = ids[run.at];
        if (run.cargo && here === "factory") {
          scene && scene.cargo(null); xp(15); panel.querySelector("#act").remove(); run.cargo = null;
          say(L(`You made ${name()} from ${SITES[src].res()}!`, `¡Hiciste ${name()} con ${SITES[src].res()}!`));
          const jobs = shuffle(["forest", "farm", "quarry", "mine"]);
          choice(panel.querySelector("#box"), L(`Who gets ${SITES[src].res()} for us?`, `¿Quién consigue ${SITES[src].res()}?`), jobs.map(k => ({ t: SITES[k].job(), ok: k === src, hook: L("Think about where you drove.", "Piensa adónde fuiste.") })), () => { if (++run.n < ORDERS.length) later(order, 700); else finishJob("make"); });
        } else if (run.cargo) say(L("The wagon is full. Take it to the factory.", "El vagón está lleno. Llévalo a la fábrica."));
        else if (here === src) { run.cargo = src; scene && scene.cargo(SITES[src].col); sfx.play("correct"); say(L(`${SITES[src].res()} loaded. Now drive to the factory.`, `Cargado: ${SITES[src].res()}. Ahora ve a la fábrica.`)); }
        else { wrongFx(panel.querySelector("#act")); say(here === "factory" ? L("The factory needs a resource from nature. Drive to one.", "La fábrica necesita un recurso natural. Ve a buscarlo.") : L(`Here you get ${SITES[here].res()}. For ${name()} you need something else.`, `Aquí se consigue ${SITES[here].res()}. Para ${name()} hace falta otra cosa.`)); }
      };
    };
    order();
  }

  /* 2: take loads, then let years pass. Only some come back. */
  function timeJob() {
    const ids = ["forest", "coal", "oil", "wind"]; run = { id: "time", ids, at: 0, left: [4, 4, 4, 4], tried: [false, false, false, false] };
    scene && scene.set(ids); scene && scene.cargo(null);
    setPanel(head("⏳", L("Time ride", "Viaje en el tiempo"), L("Guess first. If we keep taking coal, what happens after many years?", "Predice. Si seguimos sacando carbón, ¿qué pasa en muchos años?")) + `<div id="box"></div>`);
    choice(panel.querySelector("#box"), L("My guess", "Mi predicción"), [L("It gets used up", "Se gasta"), L("It grows back fast", "Vuelve a crecer rápido"), L("It stays the same", "Se queda igual")].map(t => ({ t, ok: true })), ride);
    function ride() {
      setPanel(head("⏳", L("Time ride", "Viaje en el tiempo"), L("At each place: take some, then jump 10 years. Watch the pile.", "En cada lugar: saca un poco y salta 10 años. Mira el montón.")) + places(ids)
        + `<p class="em-fact" id="info" role="status"></p>` + btns([`<button type="button" id="take">📦 ${L("Take some", "Sacar")}</button>`, `<button type="button" id="years">⏩ ${L("10 years", "10 años")}</button>`]) + `<div id="box"></div>`);
      wirePlaces(); run.onArrive = i => { const k = ids[i]; panel.querySelector("#info").textContent = `${SITES[k].n()}: ${k === "forest" ? L("wood for homes and paper", "madera para casas y papel") : SITES[k].use()}.`; say(panel.querySelector("#info").textContent); };
      panel.querySelector("#take").onclick = () => { const i = run.at, k = ids[i]; if (k === "wind") { say(L("Use as much wind as you like. More keeps blowing.", "Usa todo el viento que quieras. Sigue soplando.")); run.took = i; return; }
        if (!run.left[i]) { wrongFx(panel.querySelector("#take")); say(L("There is none left to take.", "No queda nada que sacar.")); return; }
        run.left[i] = Math.max(0, run.left[i] - 2); run.took = i; scene && scene.stock(i, run.left[i]); scene && scene.cargo(SITES[k].col); sfx.play("click"); say(L("The pile is smaller now.", "Ahora el montón es más pequeño.")); };
      panel.querySelector("#years").onclick = () => { const i = run.at, k = ids[i]; if (run.took !== i && !run.tried[i] && run.left[i]) { wrongFx(panel.querySelector("#years")); say(L("Take some here first.", "Primero saca algo aquí.")); return; }
        scene && scene.cargo(null);
        if (SITES[k].back) { run.left[i] = 4; scene && scene.stock(i, 4); say(k === "forest" ? L("New trees were planted and grew. Wood comes back!", "Se plantaron árboles y crecieron. ¡La madera vuelve!") : L("The wind is still blowing. It does not run out.", "El viento sigue soplando. No se acaba.")); }
        else say(L(`10 years later: no new ${SITES[k].n().toLowerCase()}. It takes millions of years to form.`, `10 años después: no hay más ${SITES[k].n().toLowerCase()}. Tarda millones de años en formarse.`));
        if (!run.tried[i]) { run.tried[i] = true; xp(10); panel.querySelector(`[data-s="${i}"]`).classList.add("done"); }
        if (run.tried.every(Boolean) && !run.asked) { run.asked = true; later(sort, 2200); } };
      scene && scene.goto(0); arrive(0);
    }
    function sort() {
      let i = 0; const list = ["coal", "forest", "oil", "wind"];
      const one = () => { const k = list[i]; setPanel(head("⏳", `${L("Sort it", "Clasifica")} ${i + 1}/4`, `${SITES[k].i} ${SITES[k].n()}`) + `<div id="box"></div>`);
        choice(panel.querySelector("#box"), L("Which kind?", "¿De qué tipo?"), [{ t: L("Renewable: it can be replaced", "Renovable: se puede reponer"), ok: SITES[k].back, hook: L("Did the pile come back?", "¿Volvió el montón?") }, { t: L("Nonrenewable: it runs out", "No renovable: se acaba"), ok: !SITES[k].back, hook: L("Remember what happened after 10 years.", "Recuerda lo que pasó en 10 años.") }], () => { if (++i < 4) one(); else typeWord(panel.querySelector("#box"), L("RENEW", "RENOVAR"), () => finishJob("time")); }); };
      one();
    }
  }

  /* 3 and 4: real things. */
  function cards(id, icon, title, list, done) {
    run = { id }; let i = 0;
    const one = () => { const c = list[i]; setPanel(head(icon, `${title} ${i + 1}/${list.length}`, c.ask) + `<img class="ec-photo" src="photos/${c.img}.jpg" alt="${c.alt}"><div id="box"></div>`);
      say(c.ask); choice(panel.querySelector("#box"), c.q, c.opts, () => { if (++i < list.length) one(); else done(); }); };
    one();
  }
  function extraJob() {
    scene && scene.set(["forest", "factory", "farm"]); scene && scene.cargo(0xd9b36a);
    const yes = L("Product: what we wanted to make", "Producto: lo que queríamos hacer"), no = L("By-product: left over, but useful", "Subproducto: sobra, pero sirve");
    const card = (img, alt, ask, main) => ({ img, alt, ask, q: L("Which is it?", "¿Qué es?"), opts: [{ t: yes, ok: main, hook: L("Was it the thing they set out to make?", "¿Era lo que querían hacer?") }, { t: no, ok: !main, hook: L("Was it left over from making something else?", "¿Sobró al hacer otra cosa?") }] });
    cards("extra", "♻️", L("Sawmill and farm", "Aserradero y granja"), [
      card("planks", L("wooden planks", "tablones"), L("The sawmill cuts trees to make planks.", "El aserradero corta árboles para hacer tablones."), true),
      card("sawdust", L("sawdust", "serrín"), L("Cutting also leaves sawdust. It can go in animal beds.", "Al cortar también queda serrín. Sirve de cama para animales."), false),
      card("jumper", L("a wool jumper", "un jersey"), L("Farmers keep these sheep for wool to make jumpers.", "Los granjeros crían estas ovejas para hacer jerséis de lana."), true),
      card("manure", L("manure", "estiércol"), L("Farm animals also leave manure. It helps crops grow.", "Los animales de granja también dejan estiércol. Ayuda a los cultivos."), false),
    ], () => finishJob("extra"));
  }
  function homeJob() {
    scene && scene.set(["factory", "forest", "mine", "oil"]); scene && scene.cargo(null);
    const card = (img, alt, right, others) => ({ img, alt, ask: L(`Look around your home. What is ${alt} made from?`, `Mira en tu casa. ¿De qué está hecho: ${alt}?`), q: L("Pick the resource", "Elige el recurso"), opts: shuffle([{ t: right, ok: true }, ...others.map(t => ({ t, ok: false, hook: L("Look closely at the material.", "Fíjate en el material.") }))]) });
    const w = L("Wood, renewable", "Madera, renovable"), m = L("Metal, nonrenewable", "Metal, no renovable"), o = L("Oil, nonrenewable", "Petróleo, no renovable");
    cards("home", "🏠", L("My things", "Mis cosas"), [card("table", L("a chair like this", "una silla así"), w, [m, o]), card("spoon", L("a spoon", "una cuchara"), m, [w, o]), card("bottle", L("a plastic bottle", "una botella de plástico"), o, [w, m])], () => finishJob("home"));
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; ({ make: makeJob, time: timeJob, extra: extraJob, home: homeJob })[id](); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Resource Hero!", "¡Héroe de los recursos!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You turned natural resources into products and found which ones run out.", "Convertiste recursos naturales en productos y descubriste cuáles se acaban.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("make"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D toy railway between resource sites", "Un tren de juguete en 3D entre lugares con recursos"), onNear: i => { arrive(i); sfx.play("click"); }, onSpace: () => (panel.querySelector("#act") || panel.querySelector("#take"))?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__rail = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
