/* Pollinator Patch - plant for pollinators, make compost, care for the garden and count visitors. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./patch-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JOBS = [
  { id: "plant", icon: "🌸", name: () => L("Plant", "Planta") },
  { id: "compost", icon: "🍂", name: () => L("Compost", "Composta") },
  { id: "care", icon: "💧", name: () => L("Care", "Cuida") },
  { id: "count", icon: "🐝", name: () => L("Count", "Cuenta") },
];
const RANKS = [[0, () => L("Seed Sower", "Sembrador")], [60, () => L("Digger", "Cavador")], [150, () => L("Gardener", "Jardinero")], [240, () => L("Bee Friend", "Amigo de las abejas")], [320, () => L("Garden Keeper", "Guardián del jardín")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {};
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud"><div class="em-rank"><span class="em-badge">🌻</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="em-miss" id="miss"></div></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Turn the view", "Girar la vista")}"><button type="button" data-k="b" style="grid-column:1;grid-row:1" aria-label="${L("Look left", "Mirar a la izquierda")}">◀</button><button type="button" data-k="f" style="grid-column:2;grid-row:1" aria-label="${L("Look right", "Mirar a la derecha")}">▶</button></div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Tap the buttons, or tap weeds in the garden. Arrow keys turn the view and the space bar presses the big button.", "Toca los botones o las malas hierbas del jardín. Las flechas giran la vista y la barra espaciadora pulsa el botón grande.")}</span></div>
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
  const GOOD = ["crocus", "lavender", "sunflower", "cosmos", "aster", "clover"];
  const bed = () => { scene && scene.plants(GOOD); };
  const quiz = (icon, title, text, q, good, bad, hook, next, img) => { setPanel(head(icon, title, text) + (img ? photo(img, title) : "") + `<div id="box"></div>`); say(q);
    choice(panel.querySelector("#box"), q, [{ t: good, ok: true }, { t: bad, ok: false, hook }], next); };

  /* 1: plant food for spring, summer and autumn. */
  function plantJob() {
    run = { id: "plant" }; scene && scene.mode("garden"); scene && scene.reset(); scene && scene.plants([]); scene && scene.bugs(0); scene && scene.soil(.6, false);
    const ask = [
      [L("Spring", "Primavera"), ["crocus", L("Crocus flowers", "Flores de azafrán")], ["gravel", L("Grey gravel", "Grava gris")]],
      [L("Spring", "Primavera"), ["clover", L("Clover", "Trébol")], ["fake", L("Shiny foil flowers", "Flores de aluminio")]],
      [L("Summer", "Verano"), ["lavender", L("Lavender", "Lavanda")], ["gravel", L("More gravel", "Más grava")]],
      [L("Summer", "Verano"), ["sunflower", L("Sunflowers", "Girasoles")], ["fake", L("Plastic flowers", "Flores de plástico")]],
      [L("Autumn", "Otoño"), ["cosmos", L("Cosmos flowers", "Flores cosmos")], ["fake", L("A paper flower", "Una flor de papel")]],
      [L("Autumn", "Otoño"), ["aster", L("Asters", "Ásteres")], ["gravel", L("A stone path", "Un camino de piedra")]],
    ];
    const one = i => { const [season, good, bad] = ask[i]; const q = L(`Which gives pollinators food in ${season.toLowerCase()}?`, `¿Qué da comida a los polinizadores en ${season.toLowerCase()}?`);
      setPanel(head("🌸", `${L("Plant", "Planta")} ${i + 1}/6 · ${season}`, L("Pollinators need real flowers with nectar and pollen.", "Los polinizadores necesitan flores de verdad con néctar y polen.")) + `<div id="box"></div>`); say(q);
      choice(panel.querySelector("#box"), q, [{ t: good[1], ok: true }, { t: bad[1], ok: false, hook: L("Is there any nectar or pollen there?", "¿Hay néctar o polen ahí?") }], () => { scene && scene.plant(good[0]); scene && scene.bugs((i + 1) * 2); sfx.play("good");
        later(() => i < 5 ? one(i + 1) : quiz("🦋", L("Visitors!", "¡Visitas!"), L("Bees and butterflies move pollen from flower to flower.", "Abejas y mariposas llevan polen de flor en flor."), L("Why plant flowers for three seasons?", "¿Por qué plantar flores para tres estaciones?"), L("So there is food for longer", "Para que haya comida más tiempo"), L("So the soil turns blue", "Para que la tierra sea azul"), L("Think about when bees get hungry.", "Piensa cuándo tienen hambre las abejas."), () => finishJob("plant"), "butterfly"), 900); }); };
    say(L("Before planting: how many visitors can you see? Watch.", "Antes de plantar: ¿ves visitantes? Observa.")); one(0);
  }

  /* 2: fill the compost bin, then wait. */
  function compostJob() {
    run = { id: "compost" }; scene && scene.mode("compost"); scene && scene.reset();
    const items = [["apple", L("an apple core", "un corazón de manzana"), true], ["leaf", L("dry leaves", "hojas secas"), true], ["bottle", L("a plastic bottle", "una botella de plástico"), false], ["peel", L("a banana peel", "una piel de plátano"), true], ["can", L("a metal can", "una lata de metal"), false], ["card", L("torn cardboard", "cartón roto"), true], ["egg", L("egg shells", "cáscaras de huevo"), true], ["grass", L("cut grass", "hierba cortada"), true]];
    const one = i => { if (i >= items.length) return wait(); const [id, name, yes] = items[i];
      setPanel(head("🍂", `${L("Compost", "Composta")} ${i + 1}/${items.length}`, L(`Here is ${name}. Should it go in the compost bin?`, `Tienes ${name}. ¿Va al compostador?`)) + `<div id="box"></div>`); say(name);
      choice(panel.querySelector("#box"), L("Choose", "Elige"), [{ t: L("Put it in", "Dentro"), ok: yes, hook: L("Will it rot? Did it come from a living thing?", "¿Se pudre? ¿Viene de un ser vivo?") }, { t: L("Keep it out", "Fuera"), ok: !yes, hook: L("It came from a plant or animal, so it can rot.", "Viene de una planta o animal, así que se pudre.") }], () => { if (yes) scene && scene.compost(id); later(() => one(i + 1), 500); }); };
    const wait = () => { scene && scene.worms(true);
      setPanel(head("🍂", L("Worms at work", "Gusanos trabajando"), L("Worms and tiny living things eat the scraps. Press to wait many weeks.", "Los gusanos y seres diminutos comen los restos. Pulsa para esperar muchas semanas.")) + photo("worm", L("an earthworm", "una lombriz")) + act(L("Wait many weeks", "Esperar muchas semanas")));
      say(L("Watch the pile.", "Mira el montón."));
      panel.querySelector("#act").onclick = e => { e.target.remove(); scene && scene.rot(); sfx.play("click"); later(() => quiz("🍂", L("New soil!", "¡Tierra nueva!"), L("The scraps broke down into dark compost.", "Los restos se han convertido en compost oscuro."), L("How does compost help a garden?", "¿Cómo ayuda el compost al jardín?"), L("It feeds the soil and plants", "Alimenta la tierra y las plantas"), L("It stops all rain falling", "Impide que llueva"), L("Think about what plants need from soil.", "Piensa qué necesitan las plantas."), () => typeWord(panel.querySelector("#box"), L("SOIL", "SUELO"), () => finishJob("compost")), "compost"), 2600); }; };
    one(0);
  }

  /* 3: look after the patch for four days. */
  function careJob() {
    run = { id: "care" }; scene && scene.mode("garden"); scene && scene.reset(); bed(); scene && scene.bugs(6); scene && scene.soil(0, false);
    const water = () => quiz("💧", L("Day 1: hot and dry", "Día 1: calor y sequía"), L("The soil is pale and dusty.", "La tierra está clara y polvorienta."), L("What should you do?", "¿Qué haces?"), L("Water near the roots", "Regar junto a las raíces"), L("Pour sand on top", "Echar arena encima"), L("What are the plants missing?", "¿Qué les falta?"), () => { scene && scene.water(); later(weed, 2200); });
    const weed = () => { run.weeds = ["w0", "w1", "w2", "w3"]; scene && scene.weeds(true);
      const list = () => { setPanel(head("🌿", `${L("Day 2: weeds", "Día 2: malas hierbas")} ${4 - run.weeds.length}/4`, L("Weeds take water and space. Tap each tall weed, or use the button.", "Quitan agua y espacio. Toca cada hierba alta o usa el botón.")) + act(L("Pull one weed", "Arrancar una"))); panel.querySelector("#act").onclick = () => run.pull(run.weeds[0]); };
      run.pull = id => { if (run.id !== "care" || !run.weeds?.includes(id)) return; run.weeds = run.weeds.filter(x => x !== id); scene && scene.pull(id); sfx.play("good"); xp(5); list(); if (!run.weeds.length) { run.pull = null; panel.querySelector("#act").remove(); later(mulch, 900); } };
      list(); say(L("Pull the weeds.", "Arranca las malas hierbas.")); };
    const mulch = () => quiz("🍂", L("Day 3: bare soil", "Día 3: tierra desnuda"), L("The sun is drying the bare soil again.", "El sol seca otra vez la tierra."), L("How can you keep water in?", "¿Cómo guardas el agua?"), L("Cover the soil with straw", "Cubrir la tierra con paja"), L("Rake it into the sunshine", "Removerla bajo el sol"), L("A blanket keeps things from drying.", "Una manta evita que se seque."), () => { scene && scene.soil(.9, true); later(aphid, 1800); });
    const aphid = () => quiz("🐞", L("Day 4: tiny pests", "Día 4: plagas"), L("Small greenflies are on some stems.", "Hay pulgones en algunos tallos."), L("Which helps and keeps bees safe?", "¿Qué ayuda sin dañar a las abejas?"), L("Let ladybirds eat them", "Dejar que las mariquitas los coman"), L("Spray poison on flowers", "Echar veneno en las flores"), L("Bees visit those flowers too.", "Las abejas también visitan esas flores."), () => { scene && scene.bugs(10); finishJob("care"); });
    water();
  }

  /* 4: count the visitors and compare. */
  function countJob() {
    run = { id: "count" }; scene && scene.mode("garden"); scene && scene.reset(); scene && scene.soil(.8, true);
    const beds = [[["gravel", "gravel", "gravel", "gravel", "gravel", "gravel"], 0, L("Bed A: gravel", "Parcela A: grava")], [["lavender", "gravel", "gravel", "gravel", "gravel", "gravel"], 3, L("Bed B: one kind of flower", "Parcela B: una flor")], [GOOD, 9, L("Bed C: many flowers", "Parcela C: muchas flores")]];
    const seen = [];
    const one = i => { const [list, n, name] = beds[i]; scene && scene.plants(list); scene && scene.bugs(n);
      const opts3 = [...new Set([n, n + 2, n ? n - 2 : 5])].sort((a, b) => a - b);
      setPanel(head("🐝", `${L("Count", "Cuenta")} ${i + 1}/3`, `${name}. ${L("Count the flying visitors.", "Cuenta los visitantes que vuelan.")}`) + `<div id="box"></div>`); say(name);
      choice(panel.querySelector("#box"), L("How many?", "¿Cuántos?"), opts3.map(v => ({ t: String(v), ok: v === n, hook: L("Count again, slowly.", "Cuenta otra vez, despacio.") })), () => { seen.push([name, n]); later(() => i < 2 ? one(i + 1) : done(), 500); }); };
    const done = () => { setPanel(head("📊", L("What we found", "Lo que vimos"), L("Each square is one visitor.", "Cada cuadro es un visitante.")) + seen.map(([name, n]) => `<p class="em-line"><b>${name}</b><br>${"🟨".repeat(n) || "–"} ${n}</p>`).join("") + photo("bee", L("a bee flying to a flower", "una abeja volando a una flor")) + `<div id="box"></div>`);
      choice(panel.querySelector("#box"), L("Which bed helped pollinators most?", "¿Qué parcela ayudó más?"), [{ t: L("The one with many flowers", "La de muchas flores"), ok: true }, { t: L("The one with only gravel", "La que solo tiene grava"), ok: false, hook: L("Look at the squares.", "Mira los cuadros.") }], () => finishJob("count")); };
    one(0);
  }

  function finishJob(id) { st.done[id] = true; st.explored[id] = true; xp(30); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Done!", "¡Hecho!")}</div>`); const n = nextId(); if (!n) return showFinish(); const b = nextBtn(L("Next", "Siguiente"), () => startJob(n)); panel.append(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
  function startJob(id) { panel.innerHTML = ""; ({ plant: plantJob, compost: compostJob, care: careJob, count: countJob })[id](); }
  function showFinish() { const f = q("#fin"); f.hidden = false; f.innerHTML = `<div role="dialog" aria-label="${L("All done", "Todo hecho")}"><div class="em-big">🏅</div><h2>${L("Garden Keeper!", "¡Guardián del jardín!")}</h2><p class="em-line">${RANKS[rankOf()][1]()} · ${st.xp} XP</p><p class="em-line">${L("You planted for pollinators, made compost, cared for the garden and counted visitors.", "Has plantado para polinizadores, hecho compost, cuidado el jardín y contado visitantes.")}</p><button type="button" class="btn btn--signal" id="again">${L("Play again", "Jugar otra vez")}</button></div>`; sfx.play("correct"); f.querySelector("#again").onclick = () => { f.hidden = true; st.done = {}; renderTop(); startJob("plant"); }; }

  renderTop();
  const hold = (el, down, up) => { el.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => el.addEventListener(ev, up)); };
  q("#pad").querySelectorAll("button").forEach(b => hold(b, () => scene && scene.hold(b.dataset.k, true), () => scene && scene.hold(b.dataset.k, false)));
  initScene(view, { label: L("A 3D garden", "Un jardín en 3D"), onPick: id => run?.pull?.(id), onSpace: () => panel.querySelector("#act")?.click() }).then(s => {
    scene = s; if (!s) view.classList.add("em-nogl");
    window.__patch = { st, scene: s, startJob, cur: () => run };
    const first = nextId(); if (first) startJob(first); else showFinish(); });
}
