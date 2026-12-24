/* Sprout Lab - set up fair tests on soil, water and sunlight with a robot gardener, then plan your own. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./sprout-scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Each factor: the three choices and how many blocks tall the plant gets (model values). */
const F = {
  soil: { icon: "🟤", name: () => L("Soil", "Tierra"), opts: { sand: { i: "🏖️", n: () => L("Sand", "Arena"), h: 3 }, clay: { i: "🧱", n: () => L("Clay", "Arcilla"), h: 2 }, garden: { i: "🍂", n: () => L("Garden soil", "Tierra de jardín"), h: 7 } } },
  water: { icon: "💧", name: () => L("Water", "Agua"), opts: { none: { i: "🚫", n: () => L("None", "Nada"), h: 1 }, some: { i: "💧", n: () => L("A little", "Un poco"), h: 7 }, lots: { i: "🌊", n: () => L("A flood", "Inundada"), h: 2 } } },
  light: { icon: "☀️", name: () => L("Sun", "Sol"), opts: { dark: { i: "📦", n: () => L("Dark box", "Caja oscura"), h: 2 }, shade: { i: "⛅", n: () => L("Shade", "Sombra"), h: 4 }, full: { i: "☀️", n: () => L("Full sun", "Pleno sol"), h: 7 } } },
};
const BASE = { soil: "garden", water: "some", light: "full" };
const JOBS = [
  { id: "soil", icon: "🟤", key: "soil", name: () => L("Soil test", "Prueba de tierra"), q: () => L("Which soil is best for a bean plant?", "¿Qué tierra es mejor para una alubia?"), sneak: "water" },
  { id: "water", icon: "💧", key: "water", name: () => L("Water test", "Prueba de agua"), q: () => L("How much water does a bean plant need?", "¿Cuánta agua necesita una alubia?"), sneak: "light" },
  { id: "light", icon: "☀️", key: "light", name: () => L("Sun test", "Prueba de sol"), q: () => L("How much sunlight does a bean plant need?", "¿Cuánto sol necesita una alubia?"), sneak: "soil" },
  { id: "plan", icon: "📝", name: () => L("My own test", "Mi prueba") },
];
const RANKS = [[0, () => L("Helper", "Ayudante")], [60, () => L("Tester", "Probador")], [140, () => L("Plant Detective", "Detective de plantas")], [230, () => L("Scientist", "Científico")], [320, () => L("Fair-Test Champion", "Campeón del juego limpio")]];
const PICS = { soil: ["sand", "clay", "soil"], water: ["watering"], light: ["seedling"] };

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🔬</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="ss-day" id="day" hidden></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Move buttons", "Botones de movimiento")}"><button type="button" data-k="f" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-k="b" aria-label="${L("Down", "Abajo")}">▼</button><button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Drive the robot with the arrow keys, or tap a pot number.", "Mueve el robot con las flechas, o toca el número de una maceta.")}</span></div>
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
  const pics = key => `<div class="sl-pics">${(PICS[key] || []).map((k, i) => `<figure><img src="photos/${k}.jpg" alt="${key === "soil" ? F.soil.opts[["sand", "clay", "garden"][i]].n() : key === "water" ? L("A watering can", "Una regadera") : L("A young plant", "Una planta joven")}">${key === "soil" ? `<figcaption>${F.soil.opts[["sand", "clay", "garden"][i]].n()}</figcaption>` : ""}</figure>`).join("")}</div>`;
  const showPots = () => { run.pots.forEach((p, i) => scene && scene.setPot(i, p)); };

  /* A test job: guess, set up three pots fairly, grow, measure, conclude. */
  function testJob(job) {
    scene && scene.reset(); day("");
    run = { id: job.id, job, key: job.key, at: 0, fixed: false, pots: [0, 1, 2].map(() => ({ ...BASE })) };
    showPots();
    setPanel(head(job.icon, job.name(), job.q()) + pics(job.key) + `<div id="box"></div>`);
    say(L("Scientists guess first. What do you think?", "Primero se hace una predicción. ¿Qué crees tú?"));
    const box = panel.querySelector("#box");
    box.innerHTML = `<p class="em-line"><b>${L("My guess: the tallest plant will have…", "Mi idea: la planta más alta tendrá…")}</b></p>`;
    const w = document.createElement("div"); w.className = "em-opts";
    Object.entries(F[job.key].opts).forEach(([k, o]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `${o.i} ${o.n()}`; b.onclick = () => { if (w.dataset.done) return; w.dataset.done = 1; run.guess = k; xp(5, b); setup(); }; w.append(b); });
    box.append(w);
  }

  /* The fair-test bench. The tested thing must differ in all pots; the other two must match. */
  function problems(key, pots) {
    const bad = [];
    Object.keys(F).forEach(k => { const vals = pots.map(p => p[k]), n = new Set(vals).size; if (k === key ? n !== 3 : n !== 1) bad.push(k); });
    return bad;
  }
  function setup(free) {
    const key = run.key;
    if (!free) { const k = run.job.sneak; run.pots[1][k] = k === "water" ? "none" : k === "light" ? "shade" : "sand"; showPots(); }
    setPanel(head("🧪", L("Set up a fair test", "Prepara una prueba justa"), L(`Change only the ${F[key].name().toLowerCase()}. Keep the other two the same in all pots.`, `Cambia solo: ${F[key].name().toLowerCase()}. Lo demás debe ser igual en las tres macetas.`))
      + `<div class="sl-go" role="group" aria-label="${L("Go to a pot", "Ir a una maceta")}">${[0, 1, 2].map(i => `<button type="button" data-p="${i}">🪴 ${i + 1}</button>`).join("").replace(/🪴/g, "🌱")}</div><div id="potbox"></div><div class="sl-lamp" id="lamp" role="status"></div><div id="box"></div>`);
    if (!free) say(L("Someone sneaky changed pot 2! Check every pot before you start.", "¡Alguien cambió la maceta 2! Revisa todas las macetas antes de empezar."));
    panel.querySelectorAll(".sl-go button").forEach(b => b.onclick = () => { run.at = +b.dataset.p; scene && scene.goto(run.at); potCard(); });
    run.setting = true; potCard(); lamp();
  }
  function potCard() {
    const i = run.at, box = panel.querySelector("#potbox"); if (!box) return;
    panel.querySelectorAll(".sl-go button").forEach(b => b.classList.toggle("on", +b.dataset.p === i));
    box.innerHTML = `<div class="sl-pot"><b>${L("Pot", "Maceta")} ${i + 1}</b> <small>${L("(tap to change)", "(toca para cambiar)")}</small><div class="sl-set">${Object.keys(F).map(k => { const o = F[k].opts[run.pots[i][k]]; return `<button type="button" data-f="${k}" class="${k === run.key ? "test" : ""}" aria-label="${F[k].name()}: ${o.n()}"><span aria-hidden="true">${o.i}</span>${F[k].name()}: ${o.n()}</button>`; }).join("")}</div></div>`;
    box.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { const k = b.dataset.f, keys = Object.keys(F[k].opts); run.pots[i][k] = keys[(keys.indexOf(run.pots[i][k]) + 1) % 3]; sfx.play("click"); showPots(); scene && scene.sparkle(i, 0x9fe8ff); potCard(); box.querySelector(`[data-f="${k}"]`)?.focus({ preventScroll: true }); lamp(); });
  }
  function lamp() {
    const el = panel.querySelector("#lamp"), box = panel.querySelector("#box"); if (!el) return;
    const bad = problems(run.key, run.pots);
    el.classList.toggle("ok", !bad.length);
    el.textContent = !bad.length ? L("✅ Fair test! Only one thing is different.", "✅ ¡Prueba justa! Solo cambia una cosa.")
      : bad[0] === run.key ? L(`⚠️ Give each pot a different ${F[run.key].name().toLowerCase()}.`, `⚠️ Cada maceta necesita algo distinto en: ${F[run.key].name().toLowerCase()}.`)
      : L(`⚠️ Not fair: the ${F[bad[0]].name().toLowerCase()} is not the same in all pots.`, `⚠️ No es justa: ${F[bad[0]].name().toLowerCase()} no es igual en todas.`);
    if (bad.length) { box.innerHTML = ""; return; }
    if (!box.firstChild) { sfx.play("correct"); box.append(nextBtn(L("🌱 Start growing", "🌱 Empezar a crecer"), grow)); b0(box); }
  }

  const heightOf = p => Math.min(...Object.keys(F).map(k => F[k].opts[p[k]].h));
  const sickOf = p => p.light === "dark" ? 1 : heightOf(p) <= 2 ? .75 : heightOf(p) <= 4 ? .35 : 0;
  function grow() {
    run.setting = false; run.day = 0; run.h = run.pots.map(heightOf); xp(15);
    setPanel(head("📅", L("Let the days pass", "Que pasen los días"), L("Press the sun button for each new day. Watch the three plants.", "Pulsa el botón del sol por cada día. Mira las tres plantas.")) + `<div class="em-meter"><i id="wm" style="width:0"></i></div><div id="box"></div>`);
    say(L("Plants grow slowly. Scientists watch day after day.", "Las plantas crecen despacio. Se observan día tras día."));
    const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = L("☀️ Next day", "☀️ Otro día");
    b.onclick = () => { if (run.day >= 5) return; run.day++; day(L(`Day ${run.day} of 5`, `Día ${run.day} de 5`)); panel.querySelector("#wm").style.width = run.day * 20 + "%"; sfx.play("click");
      run.pots.forEach((p, i) => scene && scene.grow(i, .5 + (run.h[i] - .5) * run.day / 5, sickOf(p) * run.day / 5));
      if (run.day === 5) { b.remove(); xp(10); later(measure, 1600); } };
    panel.querySelector("#box").append(b); b.focus({ preventScroll: true });
  }
  function measure() {
    let i = 0; const key = run.key;
    const ask = () => {
      const n = run.h[i]; scene && (scene.cubes(i, n), scene.goto(i));
      setPanel(head("📏", L(`Measure pot ${i + 1}`, `Mide la maceta ${i + 1}`), L("Count the blocks beside the plant. How tall is it?", "Cuenta los bloques junto a la planta. ¿Cuánto mide?")) + `<p class="em-math" aria-label="${n} ${L("blocks", "bloques")}">${"🟨".repeat(n)}</p><div id="box"></div>`);
      const nums = [n, n + 1, n === 1 ? 3 : n - 1];
      choice(panel.querySelector("#box"), L("How many blocks?", "¿Cuántos bloques?"), nums.map(v => ({ t: String(v), ok: v === n, hook: L("Count again, one block at a time.", "Cuenta otra vez, de uno en uno.") })), () => { if (++i < 3) ask(); else conclude(key); });
    };
    ask();
  }
  function conclude(key) {
    const best = run.h.indexOf(Math.max(...run.h)), bk = run.pots[best][key], o = F[key].opts;
    setPanel(head("📊", L("What did you find?", "¿Qué descubriste?"), L("Look at your results.", "Mira tus resultados.")) + `<p class="em-fact">${run.pots.map((p, i) => `${o[p[key]].i} ${o[p[key]].n()}: ${run.h[i]} ${L("blocks", "bloques")}`).join("<br>")}</p><div id="box"></div>`);
    choice(panel.querySelector("#box"), L("Which plant grew the tallest?", "¿Qué planta creció más?"), run.pots.map(p => ({ t: o[p[key]].n(), ok: p[key] === bk, hook: L("Compare the number of blocks.", "Compara el número de bloques.") })), () => {
      say(run.guess === bk ? L("Your guess matched the result.", "Tu predicción coincidió con el resultado.") : L("The result was different from your guess. That is how we learn!", "El resultado fue distinto de tu idea. ¡Así se aprende!"));
      const box = panel.querySelector("#box");
      if (key === "soil") typeWord(box, L("FAIR", "JUSTA"), () => finishJob(run.id));
      else if (key === "water") choice(box, L("Why did the flooded plant do badly?", "¿Por qué le fue mal a la planta inundada?"), [{ t: L("Its roots could not get air", "Sus raíces no tenían aire"), ok: true }, { t: L("Water is poison for plants", "El agua es veneno para ellas"), hook: L("A little water helped a lot.", "Un poco de agua ayudó mucho.") }, { t: L("It was too heavy to stand", "Pesaba mucho para estar de pie"), hook: L("Think about what is under the soil.", "Piensa en lo que hay bajo la tierra.") }], () => finishJob(run.id));
      else choice(box, L("Why was the box plant pale and weak?", "¿Por qué la planta de la caja estaba pálida?"), [{ t: L("No light, so it could not make food", "Sin luz no pudo hacer comida"), ok: true }, { t: L("The box took away all its water", "La caja le quitó toda el agua"), hook: L("It had the same water as the others.", "Tenía la misma agua que las demás.") }, { t: L("It was shy of the other pots", "Le daban vergüenza las otras"), hook: L("Plants do not feel shy. Think about light.", "Las plantas no sienten vergüenza. Piensa en la luz.") }], () => finishJob(run.id));
    });
  }

  /* Project: choose what to test and set the bench up from nothing. */
  function planJob() {
    scene && scene.reset(); day(""); run = { id: "plan", at: 0, pots: [0, 1, 2].map(() => ({ ...BASE })) }; showPots();
    setPanel(head("📝", L("Plan your own test", "Planea tu prueba"), L("You are the scientist now. What will you change?", "Ahora tú eres la persona científica. ¿Qué vas a cambiar?")) + `<div id="box"></div>`);
    say(L("Pick one thing to test. Only one!", "Elige una cosa para probar. ¡Solo una!"));
    const box = panel.querySelector("#box"), w = document.createElement("div"); w.className = "em-opts";
    Object.entries(F).forEach(([k, f]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `${f.icon} ${f.name()}`; b.onclick = () => { if (w.dataset.done) return; w.dataset.done = 1; run.key = k; run.job = JOBS.find(j => j.id === k); xp(5, b);
      choice(box, L("What will you keep the same?", "¿Qué dejarás igual?"), [{ t: L("The other two things", "Las otras dos cosas"), ok: true }, { t: L("Nothing, change it all", "Nada, cambio todo"), hook: L("Then you cannot tell what made the difference.", "Así no sabrás qué causó la diferencia.") }, { t: L("Only the pot colour", "Solo el color de la maceta"), hook: L("Soil, water and sun all matter to a plant.", "La tierra, el agua y el sol importan.") }], () => guessOwn(box)); }; w.append(b); });
    box.append(w);
  }
  function guessOwn(box) {
    box.innerHTML = `<p class="em-line"><b>${L("My guess: the tallest plant will have…", "Mi idea: la planta más alta tendrá…")}</b></p>`; const w = document.createElement("div"); w.className = "em-opts";
    Object.entries(F[run.key].opts).forEach(([k, o]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `${o.i} ${o.n()}`; b.onclick = () => { if (w.dataset.done) return; w.dataset.done = 1; run.guess = k; xp(5, b); setup(true); }; w.append(b); });
    box.append(w); b0(box);
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save(); day("");
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; if (id === "plan") planJob(); else testJob(JOBS.find(j => j.id === id)); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Fair-Test Champion!", "¡Campeón del juego limpio!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You tested soil, water and sun, and planned your own experiment.", "Probaste tierra, agua y sol, y planeaste tu propio experimento.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("soil"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  const onNear = i => { if (run?.setting && run.at !== i) { run.at = i; potCard(); sfx.play("click"); } };
  initScene(view, { label: L("A 3D greenhouse with three pots and a robot gardener", "Un invernadero 3D con tres macetas y un robot"), onNear }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__sprout = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
