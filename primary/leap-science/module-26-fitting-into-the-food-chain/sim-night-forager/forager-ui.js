/* Night Forager - HUD and the four jobs. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./forager-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const JOBS = [
  { id: "forage", icon: "🦝", name: () => L("Forage at night", "Busca comida de noche") },
  { id: "zoo", icon: "🥕", name: () => L("Feed the zoo", "Da de comer al zoo") },
  { id: "lunch", icon: "🥪", name: () => L("Lunch trail", "Ruta del almuerzo") },
  { id: "chain", icon: "🔗", name: () => L("My food chain", "Mi cadena alimentaria") },
];
const RANKS = [[0, () => L("Night Pup", "Cachorro nocturno")], [60, () => L("Berry Finder", "Buscador de moras")], [140, () => L("Diet Detective", "Detective de dietas")], [220, () => L("Food Chain Pro", "Experto en cadenas")], [300, () => L("Omnivore Expert", "Experto omnívoro")]];
// animals for the zoo: what they really eat (plants, meat, or both)
const ZOO = [
  { id: "rabbit", p: true, m: false, name: () => L("Rabbit", "Conejo") },
  { id: "fox", p: false, m: true, name: () => L("Fox", "Zorro") },
  { id: "raccoon", p: true, m: true, name: () => L("Raccoon", "Mapache") },
  { id: "bear", p: true, m: true, name: () => L("Brown bear", "Oso pardo") },
  { id: "pig", p: true, m: true, name: () => L("Pig", "Cerdo") },
];
const diet = a => a.p && a.m ? "omni" : a.p ? "herb" : "carn";
const DIETNAME = { omni: () => L("Eats both", "Come de todo"), herb: () => L("Plant-eater", "Come plantas"), carn: () => L("Meat-eater", "Come carne") };
const DIETCOL = { omni: "#7b4bd6", herb: "#2f9a3f", carn: "#d1432e" };
const FOODSET = [
  { id: "bread", e: "🍞", src: "wheat", name: () => L("bread", "pan"), from: () => L("wheat, a plant", "trigo, una planta") },
  { id: "egg", e: "🥚", src: "hen", name: () => L("egg", "huevo"), from: () => L("a hen, an animal", "una gallina, un animal") },
  { id: "milk", e: "🥛", src: "cow", name: () => L("milk", "leche"), from: () => L("a cow, an animal", "una vaca, un animal") },
  { id: "apple", e: "🍎", src: "apple", name: () => L("apple", "manzana"), from: () => L("an apple tree, a plant", "un manzano, una planta") },
];
const SRC = { wheat: () => L("Wheat field", "Campo de trigo"), hen: () => L("Hen", "Gallina"), cow: () => L("Cow", "Vaca"), apple: () => L("Apple tree", "Manzano") };
// the food chain behind each food, from the first plant to me
const CHAINS = {
  bread: [["wheat"], "me"], apple: [["apple"], "me"],
  egg: [["wheat"], ["hen"], "me"], milk: [["grass"], ["cow"], "me"],
};
const CARD = { wheat: { img: "wheat", n: () => L("Wheat", "Trigo") }, apple: { img: "apple", n: () => L("Apple tree", "Manzano") }, hen: { img: "hen", n: () => L("Hen", "Gallina") }, cow: { img: "cow", n: () => L("Cow", "Vaca") }, grass: { e: "🌱", n: () => L("Grass", "Hierba") }, me: { e: "🧒", n: () => L("Me", "Yo") } };

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.zoo ??= {}; st.lunch ??= []; st.eaten ??= { plant: 0, animal: 0 };
  const root = document.createElement("div"); root.className = "em mc nf";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🦝</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="mc-count nf-diet" id="diet" hidden></div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🦝</span><span id="say"></span></div>
      <div class="em-pad" id="pad" aria-label="${L("Move buttons", "Botones de movimiento")}">
        <button type="button" data-k="f" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-k="l" aria-label="${L("Left", "Izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Down", "Abajo")}">▼</button><button type="button" data-k="r" aria-label="${L("Right", "Derecha")}">▶</button>
      </div>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("walk", "caminar")}</div>
      <div class="em-panel mc-panel" id="panel"></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Click the 3D view first, then use the arrow keys. You can also drag on the garden.", "Haz clic primero en la vista 3D y luego usa las flechas. También puedes arrastrar por el jardín.")}</span></div>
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
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  const nextId = () => (JOBS.find(m => !st.done[m.id]) || {}).id || null;
  let scene = null, jobId = null, active = true;
  const renderTop = () => { const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP"; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = JOBS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === nextId() ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join(""); };
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const setPanel = h => { panel.innerHTML = h; panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || "")); };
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
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };
  const finishJob = id => { if (!st.done[id]) { st.done[id] = true; st.explored[id] = true; xp(40); } renderTop(); save(); jobId = null; panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Job done!", "¡Trabajo hecho!")}</div>`);
    const n = nextId(); if (!n) { showFinish(); return; } const b = nextBtn(L("Next job", "Siguiente trabajo"), () => startJob(n)); panel.append(b); b.focus(); };
  const ph = (id, cls = "p") => `<img class="${cls}" src="photos/${id}.jpg" alt="">`;

  /* ---------- Job 1: forage as an omnivore ---------- */
  const NEED = 3; let fStage = 0;
  const dietBar = () => { const d = q("#diet"); d.hidden = false; const p = Math.min(NEED, st.fp || 0), a = Math.min(NEED, st.fa || 0);
    d.innerHTML = `<span>🌱 ${L("Plants", "Plantas")} ${p}/${NEED}<i><b style="width:${p / NEED * 100}%"></b></i></span><span class="an">🐛 ${L("Animals", "Animales")} ${a}/${NEED}<i><b style="width:${a / NEED * 100}%"></b></i></span>`; };
  const onEat = (type, kind) => {
    if (!jobId || jobId !== "forage" || fStage !== 0) return; sfx.play("pickup");
    if (kind === "plant") { st.fp = (st.fp || 0) + 1; st.eaten.plant++; } else { st.fa = (st.fa || 0) + 1; st.eaten.animal++; } save(); dietBar();
    pop(kind === "plant" ? "🌱 +1" : "🐛 +1", view);
    if ((st.fp || 0) >= 1 && (st.fa || 0) === 0 && kind === "plant" && st.fp === 2) say(L("Yum, plants! Raccoons eat animal foods too. Find a worm, an egg or a beetle.", "¡Ñam, plantas! Los mapaches también comen animales. Busca un gusano, un huevo o un escarabajo."));
    if (st.fp >= NEED && st.fa >= NEED) forageDone();
  };
  function forageJob() {
    fStage = 0; st.fp = 0; st.fa = 0; dietBar();
    setPanel(head("🦝", L("Forage at night", "Busca comida de noche"), L("Walk the raccoon. Eat 3 plant foods and 3 animal foods!", "Camina con el mapache. ¡Come 3 comidas de plantas y 3 de animales!")) + `<p class="em-line">${L("Round shapes and tall shapes are plants. Wiggly and oval things are animal foods.", "Las formas redondas y altas son plantas. Lo que se mueve o es ovalado es comida animal.")}</p>`);
    say(L("Use the arrow keys to walk. Eat the glowing food!", "Usa las flechas para caminar. ¡Come la comida brillante!")); scene && scene.setForage(true); view.querySelector("canvas")?.focus();
  }
  function forageDone() {
    fStage = 1; scene && (scene.setForage(false), scene.cheer()); q("#diet").hidden = true; sfx.play("correct");
    setPanel(head("🦝", L("Great foraging!", "¡Qué buena búsqueda!"), L(`The raccoon ate ${st.fp} plant foods and ${st.fa} animal foods.`, `El mapache comió ${st.fp} comidas de plantas y ${st.fa} de animales.`)) + `<div id="box"></div>`);
    const box = panel.querySelector("#box"); box.innerHTML = `<p class="em-line"><b>${L("An animal that eats plants AND animals is called an…", "Un animal que come plantas Y animales se llama…")}</b></p>`;
    box.append(choice([{ html: L("omnivore", "omnívoro"), ok: true }, { html: L("herbivore", "herbívoro"), hook: L("A herbivore eats only plants. The raccoon ate more than that.", "Un herbívoro come solo plantas. El mapache comió más cosas.") }, { html: L("carnivore", "carnívoro"), hook: L("A carnivore eats only meat. The raccoon ate plants too.", "Un carnívoro come solo carne. El mapache también comió plantas.") }], b => { xp(10, b); say(L("Omni means all. Omnivores eat all kinds of food.", "Omni significa todo. Los omnívoros comen de todo."));
      later(() => { box.innerHTML = `<p class="em-line"><b>${L("Say it with your keyboard!", "¡Dilo con tu teclado!")}</b></p>`; box.append(typeWord(L("OMNIVORE", "OMNIVORO"), () => { xp(10); later(() => { box.innerHTML = `<p class="em-line"><b>${L(`The raccoon ate ${st.fp} plant foods and ${st.fa} animal foods. How many foods is that?`, `El mapache comió ${st.fp} comidas de plantas y ${st.fa} de animales. ¿Cuántas comidas son?`)}</b></p>`; const n = st.fp + st.fa;
        const mk = v => ({ html: String(v), ok: v === n, hook: L("Add the two numbers together.", "Suma los dos números.") });
        box.append(choice([mk(n), mk(n - 1), mk(n + 1)], b2 => { xp(10, b2); box.insertAdjacentHTML("beforeend", `<p class="em-fact">${st.fp} + ${st.fa} = ${n}</p>`); finishJob("forage"); })); }, 600); })); }, 1100); }));
  }

  /* ---------- Job 2: feed the zoo ---------- */
  function zooJob() {
    setPanel(head("🥕", L("Feed the zoo", "Da de comer al zoo"), L("Give each animal plants and meat. What does it really eat?", "Dale a cada animal plantas y carne. ¿Qué come de verdad?")) + `<div class="nf-zoo" id="zoo"></div><div id="box"></div>`);
    say(L("Tap 🥕 for plants or 🥩 for meat. Watch what each animal does!", "Toca 🥕 para plantas o 🥩 para carne. ¡Mira qué hace cada animal!"));
    const zoo = panel.querySelector("#zoo");
    const draw = () => { zoo.innerHTML = ""; ZOO.forEach(a => { const s = st.zoo[a.id] || {}, both = s.p !== undefined && s.m !== undefined; const c = document.createElement("div"); c.className = "nf-card" + (both ? " full" : ""); c.id = "z-" + a.id;
      c.innerHTML = `${ph(a.id)}<b>${a.name()}</b><div class="bowls"><button type="button" class="${s.p !== undefined ? "tried" : ""}" data-f="p" aria-label="${L("Give plants to the", "Dar plantas a")} ${a.name()}">🥕</button><button type="button" class="${s.m !== undefined ? "tried" : ""}" data-f="m" aria-label="${L("Give meat to the", "Dar carne a")} ${a.name()}">🥩</button></div><small>${both ? `<span class="nf-badge" style="background:${DIETCOL[diet(a)]}">${DIETNAME[diet(a)]()}</span>` : ""}</small>`;
      c.querySelectorAll("button").forEach(b => b.onclick = () => feed(a, b.dataset.f, c)); zoo.append(c); }); };
    const feed = (a, f, c) => { const s = st.zoo[a.id] ??= {}; const ok = a[f]; s[f] = ok; save(); sfx.play(ok ? "pickup" : "wrong"); c.classList.remove("eat", "no"); void c.offsetWidth; c.classList.add(ok ? "eat" : "no");
      say(ok ? L(`The ${a.name().toLowerCase()} eats the ${f === "p" ? "plants" : "meat"}. Yum!`, `El/la ${a.name().toLowerCase()} come ${f === "p" ? "las plantas" : "la carne"}. ¡Ñam!`) : L(`The ${a.name().toLowerCase()} turns away from the ${f === "p" ? "plants" : "meat"}. Not its food!`, `El/la ${a.name().toLowerCase()} rechaza ${f === "p" ? "las plantas" : "la carne"}. ¡No es su comida!`));
      pop(ok ? "😋" : "🚫", c); draw(); if (ZOO.every(z => st.zoo[z.id] && st.zoo[z.id].p !== undefined && st.zoo[z.id].m !== undefined) && !panel.querySelector("#box").children.length) { xp(10); later(zooQ, 900); } };
    draw();
    if (ZOO.every(z => st.zoo[z.id] && st.zoo[z.id].p !== undefined && st.zoo[z.id].m !== undefined)) zooQ();
  }
  function zooQ() {
    const box = panel.querySelector("#box"); box.innerHTML = `<p class="em-line"><b>${L("Which animal eats BOTH plants and meat?", "¿Qué animal come plantas Y carne?")}</b></p>`;
    const o = (id, ok) => ({ html: `<img class="mc-mini" src="photos/t-${id}.jpg" alt=""> ${ZOO.find(z => z.id === id).name()}`, ok, hook: id === "rabbit" ? L("The rabbit refused the meat.", "El conejo rechazó la carne.") : L("The fox refused the plants.", "El zorro rechazó las plantas.") });
    box.append(choice([o("bear", true), o("rabbit", false), o("fox", false)], b => { xp(10, b); later(() => { box.innerHTML = `<p class="em-line"><b>${L("How many omnivores did you find in the zoo?", "¿Cuántos omnívoros encontraste en el zoo?")}</b></p>`;
      const mk = v => ({ html: String(v), ok: v === 3, hook: L("Count the animals with the purple badge: Eats both.", "Cuenta los animales con la insignia morada: Come de todo.") });
      box.append(choice([mk(3), mk(2), mk(4)], b2 => { xp(10, b2); box.insertAdjacentHTML("beforeend", `<p class="em-fact">${L("Raccoon, bear and pig are omnivores. Rabbit is a herbivore. Fox is a carnivore.", "Mapache, oso y cerdo son omnívoros. El conejo es herbívoro. El zorro es carnívoro.")}</p>`); finishJob("zoo"); })); }, 900); }));
  }

  /* ---------- Job 3: lunch trail ---------- */
  function lunchJob() {
    st.lunch = st.lunch.length === 3 ? st.lunch : []; setPanel(head("🥪", L("Lunch trail", "Ruta del almuerzo"), L("Pick 3 foods for your lunch box. Then find where each one comes from.", "Elige 3 comidas para tu almuerzo. Luego busca de dónde viene cada una.")) + `<div class="nf-lunch" id="lb"></div><div id="box"></div>`);
    say(L("Tap 3 foods to fill your lunch box.", "Toca 3 comidas para llenar tu almuerzo.")); const lb = panel.querySelector("#lb");
    const draw = () => { lb.innerHTML = ""; FOODSET.forEach(f => { const b = document.createElement("button"); b.type = "button"; b.className = st.lunch.includes(f.id) ? "on" : ""; b.innerHTML = `<span style="font-size:1.8rem">${f.e}</span> ${f.name()}`; b.onclick = () => { if (st.lunch.includes(f.id)) st.lunch = st.lunch.filter(x => x !== f.id); else if (st.lunch.length < 3) st.lunch.push(f.id); else { wrongFx(b); say(L("Your lunch box is full. Tap a food to put it back.", "Tu almuerzo está lleno. Toca una comida para quitarla.")); return; } sfx.play("pickup"); save(); draw(); if (st.lunch.length === 3) { lb.querySelectorAll("button").forEach(x => x.disabled = true); later(() => trace(0), 700); } }; lb.append(b); }); }; draw();
    if (st.lunch.length === 3) { lb.querySelectorAll("button").forEach(x => x.disabled = true); trace(0); }
  }
  function trace(i) {
    const box = panel.querySelector("#box"); if (i >= 3) { box.innerHTML = `<p class="em-line"><b>${L("Your lunch trail:", "Tu ruta del almuerzo:")}</b></p>` + st.lunch.map(id => { const f = FOODSET.find(x => x.id === id); return `<div class="nf-trail">${ph(f.src, "")}<i class="mc-arrow"></i><span class="e">${f.e}</span><span>${f.name()} ← ${f.from()}</span></div>`; }).join(""); xp(10); finishJob("lunch"); return; }
    const f = FOODSET.find(x => x.id === st.lunch[i]); const others = shuffle(Object.keys(SRC).filter(k => k !== f.src)).slice(0, 2);
    box.innerHTML = `<p class="em-line"><b>${f.e} ${L(`Where does your ${f.name()} come from?`, `¿De dónde viene tu ${f.name()}?`)}</b> (${i + 1}/3)</p><div class="nf-src" id="src"></div>`; const src = box.querySelector("#src"); let done = false;
    shuffle([f.src, ...others]).forEach(k => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${ph(k, "")}<span>${SRC[k]()}</span>`; b.onclick = () => { if (done) return; if (k === f.src) { done = true; b.classList.add("ok"); xp(8, b); say(L(`Yes! ${f.name()} comes from ${f.from()}.`, `¡Sí! ${f.name()} viene de ${f.from()}.`)); later(() => trace(i + 1), 1100); } else { wrongFx(b); say(L("Not that one. Think about what makes it.", "Esa no. Piensa en qué lo produce.")); } }; src.append(b); });
  }

  /* ---------- Job 4: my food chain ---------- */
  function chainJob() {
    const ids = st.lunch.length ? st.lunch : ["bread", "egg", "milk"]; setPanel(head("🔗", L("My food chain", "Mi cadena alimentaria"), L("Choose one lunch food and build its food chain, from the plant to you.", "Elige una comida de tu almuerzo y crea su cadena alimentaria, de la planta a ti.")) + `<div class="nf-lunch" id="pick"></div><div id="box"></div>`);
    say(L("Which food do you want to follow?", "¿Qué comida quieres seguir?")); const pick = panel.querySelector("#pick");
    ids.forEach(id => { const f = FOODSET.find(x => x.id === id); const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<span style="font-size:1.8rem">${f.e}</span> ${f.name()}`; b.onclick = () => { pick.querySelectorAll("button").forEach(x => x.disabled = true); b.classList.add("on"); sfx.play("pickup"); build(id); }; pick.append(b); });
  }
  function build(id) {
    const box = panel.querySelector("#box"), want = CHAINS[id].map(c => Array.isArray(c) ? c[0] : c); let got = [];
    box.innerHTML = `<p class="em-line"><b>${L("Tap the cards in order. Start with the plant. The last card is you!", "Toca las tarjetas en orden. Empieza por la planta. ¡La última tarjeta eres tú!")}</b></p><div class="mc-slots" id="slots"></div><div class="mc-deck" id="deck"></div>`;
    const slots = box.querySelector("#slots"), deck = box.querySelector("#deck");
    const cardHtml = k => { const c = CARD[k]; return c.img ? `<img src="photos/t-${c.img}.jpg" alt="">` : `<span style="font-size:1.6rem">${c.e}</span>`; };
    const draw = () => { slots.innerHTML = want.map((k, i) => `<span class="mc-slot ${got[i] ? "full" : ""}">${got[i] ? `<span class="mc-link">${cardHtml(got[i])}${CARD[got[i]].n()}</span>` : i + 1}</span>`).join('<i class="mc-arrow"></i>'); };
    draw(); const pool = shuffle([...new Set([...want, "wheat", "hen"])].slice(0, 4).concat(want.filter(k => !["wheat", "hen"].includes(k)))); [...new Set(pool)].forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "mc-card"; b.innerHTML = `${cardHtml(k)}<b>${CARD[k].n()}</b>`;
      b.onclick = () => { if (b.disabled) return; if (k === want[got.length]) { got.push(k); b.disabled = true; sfx.play("pickup"); draw(); if (got.length === want.length) { xp(15, b); box.insertAdjacentHTML("beforeend", `<p class="em-fact">${want.map(x => CARD[x].n()).join(" → ")}</p>`); sfx.play("correct"); later(finalQ, 900); } }
        else { wrongFx(b); say(L("Start with the plant, then the animal that eats it, and end with you.", "Empieza por la planta, luego el animal que se la come, y termina contigo.")); } }; deck.append(b); });
  }
  function finalQ() {
    const box = panel.querySelector("#box"); box.innerHTML = `<p class="em-line"><b>${L("People eat plants and animals. So people are…", "Las personas comen plantas y animales. Entonces somos…")}</b></p>`;
    box.append(choice([{ html: L("omnivores", "omnívoros"), ok: true }, { html: L("herbivores", "herbívoros"), hook: L("We eat meat, eggs and milk too.", "También comemos carne, huevos y leche.") }, { html: L("carnivores", "carnívoros"), hook: L("We eat fruit and bread too.", "También comemos fruta y pan.") }], b => { xp(10, b); finishJob("chain"); }));
  }

  function startJob(id) { jobId = id; panel.innerHTML = ""; scene && id !== "forage" && scene.setForage(false); q("#diet").hidden = id !== "forage"; q("#pad").hidden = q("#keys").hidden = id !== "forage"; ({ forage: forageJob, zoo: zooJob, lunch: lunchJob, chain: chainJob })[id](); }
  function showFinish() {
    const f = q("#fin"); f.hidden = false; const r = rankOf();
    f.innerHTML = `<div role="dialog" aria-label="${L("All jobs done", "Todos los trabajos hechos")}"><div class="em-big">🏅</div><h2>${L("Omnivore Expert!", "¡Experto omnívoro!")}</h2><p class="em-line">${RANKS[r][1]()} · ${st.xp} XP</p><p class="em-line">${L("You foraged, fed the zoo, followed your lunch and built a food chain.", "Buscaste comida, diste de comer al zoo, seguiste tu almuerzo y creaste una cadena.")}</p><button type="button" class="btn btn--signal" id="again">${L("Close", "Cerrar")}</button></div>`;
    sfx.play("correct"); scene && scene.cheer(); f.querySelector("#again").onclick = () => { f.hidden = true; panel.innerHTML = `<h3>🦝 ${L("Free play", "Juego libre")}</h3><p class="em-line">${L("Walk the raccoon and eat. Try only plants, or only animals. What does it need?", "Camina con el mapache y come. Prueba solo plantas o solo animales. ¿Qué necesita?")}</p>`; q("#pad").hidden = q("#keys").hidden = false; scene && scene.setForage(true); view.querySelector("canvas")?.focus(); };
  }

  renderTop(); q("#pad").hidden = q("#keys").hidden = true;
  q("#pad").querySelectorAll("button").forEach(b => { const k = b.dataset.k, on = e => { e.preventDefault(); scene && scene.hold(k, true); }, off = () => scene && scene.hold(k, false); b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, off)); });
  initScene(view, { label: L("A 3D moonlit garden with a raccoon", "Un jardín en 3D a la luz de la luna con un mapache"), active: () => active && !document.querySelector(".em-opt:focus"), onEat }).then(s => {
    if (!s) { view.classList.add("em-nogl"); say(L("This device cannot show the 3D garden. You can still do the other jobs.", "Este dispositivo no puede mostrar el jardín en 3D. Aún puedes hacer los otros trabajos.")); return; }
    scene = s; window.__forager = { st, scene: s, startJob, onEat }; if (jobId === "forage") { s.setForage(true); } });
  const first = nextId(); if (first) { later(() => startJob(first), 400); say(L("Welcome, night forager! Let's find out what raccoons eat.", "¡Bienvenido, buscador nocturno! Vamos a descubrir qué comen los mapaches.")); }
  else { panel.innerHTML = `<h3>🦝 ${L("Free play", "Juego libre")}</h3><p class="em-line">${L("All jobs done! Walk the raccoon and eat.", "¡Todos los trabajos hechos! Camina con el mapache y come.")}</p>`; }
}
