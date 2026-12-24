/* Shape Shifter - the student lives three life cycles. Body changes change the controls; that IS the lesson. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./shifter-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const press = (n, say) => ({ type: "press", n, say });
const get = (item, n, say, speed, tongue) => ({ type: "collect", item, n, say, speed, tongue });
// each life stage: photo, 3D body, when it happens, and what the student must do with that body
const CYCLES = {
  frog: { icon: "🐸", habitat: "pond", name: () => L("Frog", "Rana"), word: () => L("FROG", "RANA"), stages: [
    { id: "frog-egg", form: "frogegg", n: () => L("Egg", "Huevo"), day: () => L("Day 1", "Día 1"), steps: [press(5, () => L("You are inside frogspawn. Press Space 5 times to hatch!", "Estás dentro de los huevos. ¡Pulsa Espacio 5 veces para nacer!"))] },
    { id: "tadpole", form: "tadpole", n: () => L("Tadpole", "Renacuajo"), day: () => L("Week 2", "Semana 2"), steps: [get("algae", 5, () => L("No legs yet! Swim with your tail and eat 5 green algae.", "¡Aún sin patas! Nada con la cola y come 5 algas verdes."), 4.5)] },
    { id: "froglet", form: "froglet", n: () => L("Froglet", "Ranita con cola"), day: () => L("Week 12", "Semana 12"), steps: [get("bug", 4, () => L("Legs have grown! Kick and catch 4 water bugs. Your tail is shrinking.", "¡Te salieron patas! Patalea y atrapa 4 bichos de agua. Tu cola se encoge."), 5.5)] },
    { id: "frog", form: "frog", n: () => L("Adult frog", "Rana adulta"), day: () => L("Year 2", "Año 2"), steps: [get("fly", 4, () => L("No tail! Get close to a fly, face it and press Space to shoot your tongue.", "¡Sin cola! Acércate a una mosca, mírala y pulsa Espacio para sacar la lengua."), 6, true)] },
  ] },
  butterfly: { icon: "🦋", habitat: "garden", name: () => L("Butterfly", "Mariposa"), word: () => L("WINGS", "ALAS"), stages: [
    { id: "bf-egg", form: "bfegg", n: () => L("Egg", "Huevo"), day: () => L("Day 1", "Día 1"), steps: [press(5, () => L("A tiny egg on a leaf. Press Space 5 times to hatch!", "Un huevo diminuto en una hoja. ¡Pulsa Espacio 5 veces para nacer!"))] },
    { id: "caterpillar", form: "caterpillar", n: () => L("Caterpillar", "Oruga"), day: () => L("Week 1", "Semana 1"), steps: [get("leaf", 6, () => L("Crawl and munch 6 leaves. Watch yourself grow!", "Arrástrate y come 6 hojas. ¡Mira cómo creces!"), 3.5)] },
    { id: "chrysalis", form: "chrysalis", n: () => L("Chrysalis", "Crisálida"), day: () => L("10 days", "10 días"), steps: [{ type: "hold", say: () => L("You cannot walk or eat now. HOLD Space and let 5 days and nights pass while your body changes.", "Ahora no puedes andar ni comer. MANTÉN Espacio y deja pasar 5 días y noches mientras tu cuerpo cambia.") }] },
    { id: "butterfly", form: "butterfly", n: () => L("Butterfly", "Mariposa"), day: () => L("Week 4", "Semana 4"), steps: [get("nectar", 5, () => L("Wings! Fly and sip nectar from 5 pink flowers.", "¡Alas! Vuela y bebe néctar de 5 flores rosas."), 7)] },
  ] },
  hopper: { icon: "🦗", habitat: "meadow", name: () => L("Grasshopper", "Saltamontes"), word: () => L("NYMPH", "NINFA"), stages: [
    { id: "hop-egg", photo: "nymph", form: "hopegg", n: () => L("Egg", "Huevo"), day: () => L("Winter", "Invierno"), steps: [press(5, () => L("Eggs buried in the soil. Press Space 5 times to push out!", "Huevos enterrados en la tierra. ¡Pulsa Espacio 5 veces para salir!"))] },
    { id: "nymph", form: "nymph", n: () => L("Nymph", "Ninfa"), day: () => L("Spring", "Primavera"), steps: [
      get("grass", 3, () => L("You look like a tiny grasshopper with no wings. Hop and eat 3 grass.", "Pareces un saltamontes pequeño sin alas. Salta y come 3 hierbas."), 5),
      press(4, () => L("Your skin is too tight! Press Space 4 times to moult out of it.", "¡Tu piel te queda pequeña! Pulsa Espacio 4 veces para mudarla.")),
      get("grass", 3, () => L("Bigger now! Eat 3 more grass.", "¡Ya eres más grande! Come 3 hierbas más."), 5.5),
      press(4, () => L("Too tight again! Press Space 4 times to moult.", "¡Otra vez apretada! Pulsa Espacio 4 veces para mudar."))] },
    { id: "grasshopper", form: "grasshopper", n: () => L("Adult grasshopper", "Saltamontes adulto"), day: () => L("Summer", "Verano"), steps: [get("grass", 4, () => L("Now you have wings! Make big jumps and eat 4 grass.", "¡Ya tienes alas! Da grandes saltos y come 4 hierbas."), 7.5)] },
  ] },
};
const JOBS = [...Object.keys(CYCLES).map(id => ({ id, icon: CYCLES[id].icon, name: () => CYCLES[id].name() })), { id: "compare", icon: "🔎", name: () => L("Compare", "Comparar") }];
const RANKS = [[0, () => L("Tiny Egg", "Huevito")], [60, () => L("Hatchling", "Recién nacido")], [160, () => L("Grower", "Creciendo")], [260, () => L("Shape Shifter", "Cambiaformas")], [360, () => L("Life Cycle Master", "Maestro de los ciclos")]];
const sid = s => s.photo || s.id;

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.pos ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🥚</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="ss-day" id="day" hidden></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🐸</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Move buttons", "Botones de movimiento")}"><button type="button" data-k="f" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-k="b" aria-label="${L("Down", "Abajo")}">▼</button><button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button></div>
      <button type="button" class="ss-act" id="act" hidden>${L("Space", "Espacio")}</button>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Arrow keys move. Space bar acts. You can also drag on the 3D picture and use the yellow button.", "Las flechas mueven. La barra espaciadora actúa. También puedes arrastrar en la imagen 3D y usar el botón amarillo.")}</span></div>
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
  const controls = step => { q("#pad").hidden = !step || step.type !== "collect"; const a = q("#act"); a.hidden = !step || (step.type === "collect" && !step.tongue); if (step) a.textContent = step.type === "hold" ? L("Hold: time passes", "Mantén: pasa el tiempo") : step.tongue ? L("Tongue!", "¡Lengua!") : L("Push!", "¡Empuja!"); };

  /* ---------- live one life ---------- */
  function cycleJob(id) { run = { id, c: CYCLES[id], si: Math.min(st.pos[id] || 0, CYCLES[id].stages.length), k: 0, got: 0 }; stageStart(); }
  const sizeOf = () => run.c.stages[run.si].id === "nymph" ? .7 + .25 * Math.floor(run.k / 2) : run.c.stages[run.si].id === "grasshopper" ? 1.3 : 1;
  function stageStart() {
    if (run.si >= run.c.stages.length) return orderCycle();
    run.k = 0; stepStart();
  }
  function stepStart(keep) {
    const s = run.c.stages[run.si], step = s.steps[run.k]; run.got = 0; controls(step);
    q("#day").hidden = false; q("#day").textContent = `⏱ ${s.day()}`;
    setPanel(head(run.c.icon, `${run.c.name()}: ${s.n()}`, step.say()) + `<div class="ss-stage"><img src="photos/${sid(s)}.jpg" alt="${L("A real photo", "Una foto real")}"><small>${s.id === "hop-egg" ? L("Real photo of a young grasshopper. This is what hatches!", "Foto real de una cría de saltamontes. ¡Esto es lo que nace!") : L("The real thing", "Así es de verdad")}</small></div><div class="em-meter"><i id="wm" style="width:0"></i></div><p class="em-math" id="cnt"></p><div id="box"></div>`);
    say(step.say()); count();
    if (!keep) scene && scene.setStage({ habitat: run.c.habitat, form: s.form, size: sizeOf(), step: { ...step, speed: step.speed } });
    view.querySelector("canvas")?.focus({ preventScroll: true });
  }
  function count() { const s = run.c.stages[run.si], step = s.steps[run.k]; const n = step.n; const el = panel.querySelector("#cnt"), m = panel.querySelector("#wm"); if (!el) return; if (step.type === "hold") return; el.textContent = `${run.got} / ${n}`; m.style.width = run.got / n * 100 + "%"; }
  function onStep(e) {
    if (!run || run.busy) return; const s = run.c.stages[run.si]; if (!s) return; const step = s.steps[run.k];
    if (e.type === "hold" && step.type === "hold") { const el = panel.querySelector("#cnt"), m = panel.querySelector("#wm"); if (!el) return; const d = Math.min(5, Math.floor(e.done * 5)); el.textContent = L(`Days gone by: ${d} of 5`, `Días que han pasado: ${d} de 5`); m.style.width = e.done * 100 + "%"; if (e.done >= 1) stepDone(); return; }
    if ((e.type === "press" && step.type === "press") || (e.type === "eat" && step.type === "collect")) { run.got++; sfx.play(e.type === "eat" ? "pickup" : "click"); if (s.id === "caterpillar") scene && (scene.peek().S.size = 1 + run.got * .1); count(); if (run.got >= step.n) stepDone(); }
  }
  function stepDone() {
    const s = run.c.stages[run.si], step = s.steps[run.k]; run.busy = true; controls(null); sfx.play("correct"); scene && scene.cheer();
    if (s.id === "nymph" && step.type === "press") { scene && scene.shed(.7 + .25 * Math.floor((run.k + 1) / 2)); say(L("You moulted! Your old skin stays behind.", "¡Mudaste! Tu piel vieja se queda atrás.")); }
    xp(10);
    later(() => { run.busy = false; if (run.k < s.steps.length - 1) { run.k++; stepStart(true); scene && scene.setStage({ habitat: run.c.habitat, form: s.form, size: sizeOf(), step: s.steps[run.k] }); return; }
      run.si++; st.pos[run.id] = run.si; save(); if (run.si < run.c.stages.length) { const n = run.c.stages[run.si]; setPanel(head("✨", L("You changed!", "¡Has cambiado!"), L(`Next body: ${n.n()}.`, `Nuevo cuerpo: ${n.n()}.`)) + `<div class="ss-stage"><img src="photos/${sid(s)}.jpg" alt="">➜<img src="photos/${sid(n)}.jpg" alt=""></div>`); say(L(`${s.n()} becomes ${n.n()}!`, `¡${s.n()} se convierte en ${n.n()}!`)); const b = nextBtn(L("Change!", "¡Transformar!"), () => { sfx.play("whoosh"); stageStart(); }); panel.append(b); b.focus({ preventScroll: true }); } else orderCycle(); }, 1000);
  }
  function orderCycle() {
    controls(null); q("#day").hidden = true; const c = run.c, want = c.stages; let got = 0;
    setPanel(head(c.icon, L(`${c.name()} life cycle`, `Ciclo de vida: ${c.name()}`), L("Tap the stages in the order you lived them. Start with the egg.", "Toca las etapas en el orden en que las viviste. Empieza por el huevo.")) + `<div class="ss-cards" id="deck"></div><div id="box"></div>`);
    say(L("What came first? What came next?", "¿Qué fue primero? ¿Qué vino después?")); const deck = panel.querySelector("#deck"), box = panel.querySelector("#box");
    shuffle(want).forEach(s => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = (s.id === "hop-egg" ? `<span style="font-size:3rem;display:block;height:68px">🥚</span>` : `<img src="photos/${sid(s)}.jpg" alt="">`) + `<span>${s.n()}</span>`;
      b.onclick = () => { if (s !== want[got]) { wrongFx(b); say(L("Not yet. Think about which body came before.", "Todavía no. Piensa qué cuerpo vino antes.")); return; } got++; b.disabled = true; b.querySelector("span:last-child").textContent = `${got}. ${s.n()}`; sfx.play("pickup");
        if (got === want.length) { xp(15, b); say(L("It goes round again: the adult lays eggs.", "Y vuelve a empezar: el adulto pone huevos.")); later(() => choice(box, L("The adult lays eggs. So what happens to the cycle?", "El adulto pone huevos. ¿Qué pasa con el ciclo?"), [{ html: L("It starts again", "Empieza otra vez"), ok: true }, { html: L("It stops forever", "Se para para siempre"), hook: L("New eggs mean new babies.", "Huevos nuevos significan crías nuevas.") }, { html: L("It goes backwards", "Va hacia atrás"), hook: L("An adult never turns back into a baby.", "Un adulto nunca vuelve a ser cría.") }], () => typeWord(box, c.word(), () => finishJob(run.id))), 700); } }; deck.append(b); });
  }

  /* ---------- compare ---------- */
  function compareJob() {
    run = null; controls(null); q("#day").hidden = true;
    const Q = [
      [L("Which one rests inside a chrysalis?", "¿Cuál descansa dentro de una crisálida?"), "butterfly", L("Remember who had to wait 5 days without moving.", "Recuerda quién esperó 5 días sin moverse.")],
      [L("Which young one looks like a small copy of the adult?", "¿Qué cría parece una copia pequeña del adulto?"), "hopper", L("The nymph already had six legs and the same shape.", "La ninfa ya tenía seis patas y la misma forma.")],
      [L("Which one starts life breathing under water with a tail?", "¿Cuál empieza la vida respirando bajo el agua y con cola?"), "frog", L("Think about the tadpole in the pond.", "Piensa en el renacuajo del estanque.")],
    ];
    const ph = { frog: "frog", butterfly: "butterfly", hopper: "grasshopper" };
    setPanel(head("🔎", L("Compare the three", "Compara los tres"), L("You lived all three lives. Answer from what happened to YOU.", "Has vivido las tres vidas. Responde según lo que te pasó a TI.")) + `<div id="box"></div>`); const box = panel.querySelector("#box"); say(L("Think back to your three lives.", "Recuerda tus tres vidas."));
    const ask = i => { if (i >= Q.length) return choice(box, L("Frog, butterfly, grasshopper: 4 stages + 4 stages + 3 stages = ?", "Rana, mariposa y saltamontes: 4 etapas + 4 etapas + 3 etapas = ?"), [11, 10, 12].map(v => ({ html: String(v), ok: v === 11, hook: L("Count on: 4, then 4 more, then 3 more.", "Cuenta: 4, luego 4 más y luego 3 más.") })), () => finishJob("compare"));
      choice(box, Q[i][0], Object.keys(ph).map(k => ({ html: `<img class="mc-mini" src="photos/${ph[k]}.jpg" alt=""> ${CYCLES[k].name()}`, ok: k === Q[i][1], hook: Q[i][2] })), () => later(() => ask(i + 1), 900)); }; ask(0);
  }
  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save(); panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Life cycle complete!", "¡Ciclo completo!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); }
  function startJob(id) { panel.innerHTML = ""; if (id === "compare") compareJob(); else cycleJob(id); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Shape Shifter!", "¡Cambiaformas!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You lived as a frog, a butterfly and a grasshopper.", "Viviste como rana, mariposa y saltamontes.")}</p><button type="button" class="btn btn--signal" id="again">${L("Live again", "Vivir otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.pos = {}; save(); startJob("frog"); }; }

  renderTop(); controls(null);
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  hold(q("#act"), () => scene && scene.action(true), () => scene && scene.action(false));
  q("#act").addEventListener("keydown", e => { if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); if (!e.repeat) scene && scene.action(true); } });
  q("#act").addEventListener("keyup", () => scene && scene.action(false));
  initScene(view, { label: L("A 3D habitat where your creature lives", "Un hábitat en 3D donde vive tu animal"), onStep }).then(s => {
    if (!s) { view.classList.add("em-nogl"); setPanel(head("🐸", L("3D not available", "3D no disponible"), L("This device cannot show the 3D life. You can still order the life cycles.", "Este dispositivo no puede mostrar la vida en 3D. Aún puedes ordenar los ciclos."))); panel.append(nextBtn(L("Order the life cycles", "Ordenar los ciclos"), () => { run = { id: nextId() === "compare" ? "frog" : nextId() || "frog" }; run.c = CYCLES[run.id]; run.si = 9; orderCycle(); })); return; }
    scene = s; window.__shifter = { st, scene: s, startJob, onStep, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
