/* Bay Rescue - see what pollution does, use the Rs, repurpose a bottle and make a poster. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./bay-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JOBS = [
  { id: "harm", icon: "🌊", name: () => L("What harms?", "¿Qué daña?") },
  { id: "rs", icon: "♻️", name: () => L("Clean up", "Limpia") },
  { id: "make", icon: "🐦", name: () => L("Make new", "Crea") },
  { id: "share", icon: "📣", name: () => L("Tell others", "Cuéntalo") },
];
const RANKS = [[0, () => L("Beach Walker", "Paseante")], [60, () => L("Litter Picker", "Recogedor")], [150, () => L("Ranger", "Guarda")], [240, () => L("Protector", "Protector")], [320, () => L("Earth Champion", "Campeón de la Tierra")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🌍</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Turn the view", "Girar la vista")}"><button type="button" data-k="b" style="grid-column:1;grid-row:1" aria-label="${L("Look left", "Mirar a la izquierda")}">◀</button><button type="button" data-k="f" style="grid-column:2;grid-row:1" aria-label="${L("Look right", "Mirar a la derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Tap litter in the bay or use the buttons. Arrow keys turn the view and the space bar presses the big button.", "Toca la basura de la bahía o usa los botones. Las flechas giran la vista y la barra espaciadora pulsa el botón grande.")}</span></div>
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
  const act = label => `<button type="button" class="btn btn--signal" id="act" style="width:100%">${label}</button>`;

  /* 1: predict, then add each kind of pollution and watch the bay. */
  function harmJob() {
    run = { id: "harm" }; scene && scene.mode("bay"); scene && scene.litter([]);
    const reset = () => scene && scene.bay({ dirty: 0, fish: 12, smoke: false, oil: 0 }); reset();
    setPanel(head("🌊", L("What harms?", "¿Qué daña?"), L("Predict first. What happens to the fish if dirty waste flows into the bay?", "Predice. ¿Qué les pasa a los peces si entran residuos sucios en la bahía?")) + `<div id="box"></div>`);
    choice(panel.querySelector("#box"), L("My guess", "Mi predicción"), [L("There will be fewer", "Habrá menos"), L("There will be more", "Habrá más"), L("Nothing changes", "No cambia nada")].map(t => ({ t, ok: true })), () => test(0));
    const T = [
      ["litter", L("Drop litter", "Tirar basura"), () => { scene && scene.litter(["bottle", "can", "paper", "bag", "jar", "peel"]); scene && scene.bay({ fish: 9 }); }, L("How can litter hurt animals?", "¿Cómo daña la basura a los animales?"), L("They can get stuck or eat it", "Pueden atraparse o comérsela"), L("It teaches them to swim", "Les enseña a nadar"), "litter"],
      ["pipe", L("Open the dirty pipe", "Abrir la tubería sucia"), () => scene && scene.bay({ dirty: 1, fish: 4, oil: 1 }), L("What did the dirty water do?", "¿Qué ha hecho el agua sucia?"), L("Made it hard for fish to live", "Los peces no pueden vivir bien"), L("Made the fish grow bigger", "Ha hecho crecer a los peces")],
      ["smoke", L("Start the smoke", "Encender el humo"), () => scene && scene.bay({ smoke: true }), L("Smoke makes which thing dirty?", "¿Qué ensucia el humo?"), L("The air we breathe", "El aire que respiramos"), L("The inside of a rock", "El interior de una roca"), "smog"],
    ];
    function test(i) {
      const [, label, doIt, q2, good, bad, img] = T[i];
      setPanel(head("🌊", `${L("What harms?", "¿Qué daña?")} ${i + 1}/3`, L("Press the button and watch the bay.", "Pulsa el botón y observa la bahía.")) + act(label) + `<div id="box"></div>`);
      say(label);
      panel.querySelector("#act").onclick = e => { e.target.remove(); sfx.play("click"); doIt(); later(() => { const box = panel.querySelector("#box"); if (img) box.insertAdjacentHTML("beforebegin", photo(img, q2)); say(q2);
        choice(box, q2, [{ t: good, ok: true }, { t: bad, ok: false, hook: L("Look at the bay again.", "Mira la bahía otra vez.") }], () => i < 2 ? test(i + 1) : finishJob("harm")); }, 1600); };
    }
  }

  /* 2: pick litter out of the bay and choose what to do with it. */
  function rsJob() {
    run = { id: "rs", left: ["bottle", "can", "paper", "jar", "bag", "peel"], cur: null }; scene && scene.mode("bay");
    scene && scene.litter(run.left); scene && scene.bay({ dirty: .8, fish: 4, smoke: false, oil: 0 });
    const I = {
      bottle: [L("plastic bottle", "botella de plástico"), "recycle"], can: [L("metal can", "lata de metal"), "recycle"], paper: [L("sheet of paper", "hoja de papel"), "recycle"],
      jar: [L("glass jar with a lid", "tarro con tapa"), "reuse"], bag: [L("strong shopping bag", "bolsa resistente"), "reuse"], peel: [L("banana peel", "piel de plátano"), "rot"],
    };
    const R = { reuse: L("Reuse: use it again", "Reutilizar: usarlo otra vez"), recycle: L("Recycle: make new material", "Reciclar: hacer material nuevo"), rot: L("Compost: let it rot into soil", "Compostar: que se vuelva tierra") };
    const list = () => {
      setPanel(head("♻️", `${L("Clean up", "Limpia")} ${6 - run.left.length}/6`, L("Tap a piece of litter in the bay, or pick it here.", "Toca un objeto en la bahía o elígelo aquí.")) + `<div class="em-opts">${run.left.map(k => `<button type="button" class="em-opt" data-l="${k}">${I[k][0]}</button>`).join("")}</div><div id="box"></div>`);
      say(L("Choose a piece of litter.", "Elige un objeto.")); panel.querySelectorAll("[data-l]").forEach(b => b.onclick = () => take(b.dataset.l));
    };
    const take = k => {
      if (run.id !== "rs" || run.cur || !run.left.includes(k)) return; run.cur = k; scene && scene.pick(k); sfx.play("click");
      setPanel(head("♻️", I[k][0], L(`You picked up a ${I[k][0]}. What is the best thing to do with it?`, `Has cogido: ${I[k][0]}. ¿Qué es lo mejor que puedes hacer?`)) + `<div id="box"></div>`);
      choice(panel.querySelector("#box"), L("Choose", "Elige"), Object.entries(R).map(([r, t]) => ({ t, ok: r === I[k][1], hook: r === "rot" ? L("Only things from living things rot quickly.", "Solo lo que viene de seres vivos se pudre pronto.") : L("Could it be used just as it is, or must it be made new?", "¿Sirve tal como está o hay que hacerlo de nuevo?") })), () => {
        scene && scene.remove(k); run.left = run.left.filter(x => x !== k); run.cur = null; const n = 6 - run.left.length;
        scene && scene.bay({ dirty: .8 * run.left.length / 6, fish: 4 + Math.round(n * 1.34) });
        if (run.left.length) later(list, 600); else later(reduce, 900); });
    };
    run.take = take;
    const reduce = () => { setPanel(head("♻️", L("Reduce", "Reducir"), L("The bay is clean. How can we make less litter next time?", "La bahía está limpia. ¿Cómo generar menos basura la próxima vez?")) + photo("bins", L("recycling bins", "contenedores de reciclaje")) + `<div id="box"></div>`);
      say(L("Reduce means using less in the first place.", "Reducir es usar menos desde el principio."));
      choice(panel.querySelector("#box"), L("Best choice", "La mejor opción"), [{ t: L("Carry a bottle to refill", "Llevar una botella rellenable"), ok: true }, { t: L("Buy more bags each time", "Comprar más bolsas cada vez"), ok: false, hook: L("Does that use more or less?", "¿Eso usa más o menos?") }], () => finishJob("rs")); };
    list();
  }

  /* 3: repurpose a bottle into a bird feeder, part by part. */
  function makeJob() {
    run = { id: "make" }; scene && scene.mode("make"); scene && scene.unbuild();
    const steps = [
      ["bottle", L("We need something to hold seeds.", "Necesitamos algo que guarde semillas."), L("An empty plastic bottle", "Una botella vacía"), L("A paper napkin", "Una servilleta de papel")],
      ["perch", L("The bird needs a place to stand.", "El pájaro necesita dónde posarse."), L("An old wooden spoon", "Una cuchara vieja de madera"), L("A melting ice cube", "Un cubito de hielo")],
      ["seeds", L("Now fill it with food.", "Ahora llénalo de comida."), L("Bird seed", "Semillas para pájaros"), L("Small plastic beads", "Cuentas de plástico")],
      ["string", L("Hang it up safely.", "Cuélgalo con seguridad."), L("Left-over string", "Cuerda que sobró"), L("A strip of wet paper", "Una tira de papel mojado")],
    ];
    const one = i => { const [id, ask, good, bad] = steps[i]; setPanel(head("🐦", `${L("Make new", "Crea")} ${i + 1}/4`, ask) + `<div id="box"></div>`); say(ask);
      choice(panel.querySelector("#box"), L("Choose a material", "Elige un material"), [{ t: good, ok: true }, { t: bad, ok: false, hook: L("Would that work, or be safe for a bird?", "¿Funcionaría y sería seguro para un pájaro?") }], () => {
        scene && scene.build(id); if (i < 3) return later(() => one(i + 1), 900);
        later(() => { scene && scene.bird(); say(L("A visitor! The old bottle has a new job.", "¡Visita! La botella tiene un nuevo uso."));
          setPanel(head("🐦", L("It works!", "¡Funciona!"), L("Using an old thing for a new job is called repurposing.", "Dar un uso nuevo a algo viejo se llama reutilizar.")) + photo("feeder", L("a bird at a feeder", "un pájaro en un comedero")) + `<div id="box"></div>`);
          typeWord(panel.querySelector("#box"), L("CARE", "CUIDA"), () => finishJob("make")); }, 1000); }); };
    one(0);
  }

  /* 4: make a poster to share. */
  function shareJob() {
    run = { id: "share", pick: {} }; scene && scene.mode("bay"); scene && scene.litter([]); scene && scene.bay({ dirty: 0, fish: 12, smoke: false, oil: 0 });
    const G = [
      ["msg", L("Choose your message", "Elige tu mensaje"), [L("Keep our sea clean!", "¡Cuida nuestro mar!"), L("Fish need clean water", "Los peces quieren agua limpia"), L("Small acts help Earth", "Cada gesto ayuda")]],
      ["pic", L("Choose a picture", "Elige un dibujo"), ["🐟", "🐢", "🌍"]],
      ["do", L("What should people do?", "¿Qué deben hacer?"), [L("Put litter in the bin", "Tirar la basura a la papelera"), L("Refill your bottle", "Rellenar tu botella"), L("Reuse before you buy", "Reutilizar antes de comprar")]],
    ];
    setPanel(head("📣", L("Tell others", "Cuéntalo"), L("Make a poster that helps people care for the Earth.", "Haz un cartel para que la gente cuide la Tierra.")) + `<canvas class="poster" width="600" height="760" role="img" aria-label="${L("Your poster", "Tu cartel")}"></canvas>`
      + G.map(([k, t, o]) => `<p class="em-line"><b>${t}</b></p><div class="em-opts" role="group">${o.map(x => `<button type="button" class="em-opt" data-g="${k}" aria-pressed="false">${x}</button>`).join("")}</div>`).join("")
      + `<input class="pname" maxlength="20" autocomplete="off" placeholder="${L("Type your first name", "Escribe tu nombre")}" aria-label="${L("Your first name", "Tu nombre")}">` + act(L("Finish and save my poster", "Terminar y guardar el cartel")) + `<p class="em-fact" id="info" role="status"></p>`);
    say(L("Pick a message, a picture and an action.", "Elige mensaje, dibujo y acción."));
    const cv = panel.querySelector("canvas"), name = panel.querySelector(".pname");
    const wrap = (x, text, y, size) => { x.font = `bold ${size}px sans-serif`; let line = ""; const lines = []; text.split(" ").forEach(w => { if (line && x.measureText(line + " " + w).width > 540) { lines.push(line); line = w; } else line = line ? line + " " + w : w; }); lines.push(line); lines.forEach((l, i) => x.fillText(l, 300, y + i * size * 1.15, 560)); };
    const draw = () => { const x = cv.getContext("2d"), p = run.pick; const g = x.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, "#bfe8ff"); g.addColorStop(1, "#1f8a9e"); x.fillStyle = g; x.fillRect(0, 0, 600, 760); x.textAlign = "center"; x.fillStyle = "#0d2f45";
      wrap(x, p.msg || L("Your message", "Tu mensaje"), 90, 56); x.font = "220px sans-serif"; x.fillText(p.pic || "?", 300, 470); x.fillStyle = "#fff"; wrap(x, p.do || L("What to do", "Qué hacer"), 600, 40); x.font = "28px sans-serif"; x.fillText(name.value.trim() ? L("Made by ", "Hecho por ") + name.value.trim() : "", 300, 730); };
    panel.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { run.pick[b.dataset.g] = b.textContent; panel.querySelectorAll(`[data-g="${b.dataset.g}"]`).forEach(o => { o.classList.toggle("ok", o === b); o.setAttribute("aria-pressed", o === b); }); sfx.play("click"); draw(); });
    name.oninput = draw; draw();
    panel.querySelector("#act").onclick = e => { const p = run.pick; if (!p.msg || !p.pic || !p.do) { wrongFx(e.target); say(L("Choose a message, a picture and an action first.", "Elige primero mensaje, dibujo y acción.")); return; }
      draw(); const a = document.createElement("a"); a.download = L("my-earth-poster.png", "mi-cartel.png"); a.href = cv.toDataURL("image/png"); a.click(); e.target.remove();
      panel.querySelector("#info").textContent = L("Saved! Show it to your family or class.", "¡Guardado! Enséñaselo a tu familia o a tu clase."); say(panel.querySelector("#info").textContent); finishJob("share"); };
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
  function startJob(id) { panel.innerHTML = ""; ({ harm: harmJob, rs: rsJob, make: makeJob, share: shareJob })[id](); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Earth Champion!", "¡Campeón de la Tierra!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You found what harms a bay, cleaned it, made something new and told others.", "Has visto qué daña la bahía, la has limpiado, has creado algo nuevo y lo has contado.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("harm"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D bay", "Una bahía en 3D"), onPick: id => run?.take?.(id), onSpace: () => panel.querySelector("#act")?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__bay = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
