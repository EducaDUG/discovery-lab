/* Discovery Lab game kit - mystery.js  ("Mystery Bonus")
   Students should never be able to predict the next game. Every kit format takes the SAME question
   schema ({q, options, answer, hook}), so a sim only supplies questions and this picker chooses the
   game. Choice is random but remembers, per device, the last 3 formats this student played
   (localStorage "dl-gk-recent") and never repeats them while other formats are available; the sky/
   world colours also change per play. A short "what will it be?" reveal builds anticipation.
   Usage: await mountMystery(hostEl, { lang, questions, onFinish, exclude:[ids] })
   Add a new format by adding one entry to FORMATS (and to formats.json). */
const FORMATS = {
  obby: { file: "./obby.js?v=24", fn: "mountObby", en: ["Question Climb", "Jump up the platforms - each answer is a platform!"], es: ["Escalada de Preguntas", "¡Salta por las plataformas: cada respuesta es una!"], icon: "🧗" },
  hubquest: { file: "./quest-hub.js?v=24", fn: "mountVillageQuest", en: ["Village Quests", "Villagers need help - carry them the right answer!"], es: ["Misiones del Pueblo", "¡Los aldeanos necesitan ayuda: llévales la respuesta!"], icon: "🏘️" },
  cannon: { file: "./cannon-quiz.js?v=24", fn: "mountCrateCannon", en: ["Crate Cannon", "Aim, fire and knock down the right crate!"], es: ["Cañón de Cajas", "¡Apunta, dispara y derriba la caja correcta!"], icon: "💥" },
  boss: { file: "./boss-quiz.js?v=24", fn: "mountBossQuiz", en: ["Boss Quiz", "A boss blocks the way - stand on the right pad!"], es: ["Jefe Final", "¡Un jefe bloquea el paso: párate en la plataforma correcta!"], icon: "👹" },
  runner: { file: "./door-runner.js?v=24", fn: "mountDoorRunner", en: ["Door Runner", "Run down the track and pick the right door!"], es: ["Corredor de Puertas", "¡Corre por la pista y elige la puerta correcta!"], icon: "🏃" },
  claw: { file: "./claw-quiz.js?v=24", fn: "mountClawQuiz", en: ["Claw Machine", "Time your drop and grab the right prize!"], es: ["Máquina de Garra", "¡Calcula el momento y atrapa el premio correcto!"], icon: "🕹️" },
  popup: { file: "./popup-quiz.js?v=24", fn: "mountPopUpGarden", en: ["Pop-Up Garden", "Crates pop up - tap the right one!"], es: ["Jardín Sorpresa", "¡Salen cajas: toca la correcta!"], icon: "🌱" },
  tilt: { file: "./tilt-quiz.js?v=27", fn: "mountTiltMarble", en: ["Marble Tilt", "Tilt the board and roll the marble home!"], es: ["Canica Inclinada", "¡Inclina el tablero y lleva la canica a su hueco!"], icon: "🎱" },
  balloon: { file: "./balloon-quiz.js?v=24", fn: "mountBalloonShoot", en: ["Balloon Shoot", "Aim and pop the balloon with the right answer!"], es: ["Tiro a los Globos", "¡Apunta y revienta el globo con la respuesta correcta!"], icon: "🎈" },
  push: { file: "./push-quiz.js?v=24", fn: "mountCratePush", en: ["Crate Push", "Shove the right crate into the golden ring!"], es: ["Empuja la Caja", "¡Empuja la caja correcta hasta el anillo dorado!"], icon: "📦" },
  hopper: { file: "./hopper-quiz.js?v=24", fn: "mountHopperDrop", en: ["Hopper Drop", "Drag the right crate into the machine!"], es: ["Tolva Mágica", "¡Arrastra la caja correcta a la máquina!"], icon: "🏭" },
  flash: { file: "./flash-quiz.js?v=24", fn: "mountFlashlightNight", en: ["Flashlight Night", "Sweep your torch in the dark and find the answer coin!"], es: ["Noche de Linterna", "¡Mueve tu linterna en la oscuridad y encuentra la moneda!"], icon: "🔦" },
  wheel: { file: "./wheel-quiz.js?v=24", fn: "mountPrizeWheel", en: ["Prize Wheel", "Brake the wheel on the right answer!"], es: ["Rueda de Premios", "¡Frena la rueda en la respuesta correcta!"], icon: "🎡" },
  basket: { file: "./basket-quiz.js?v=24", fn: "mountBasketCatch", en: ["Basket Catch", "Slide the basket and catch the right crate!"], es: ["Atrapa en la Cesta", "¡Desliza la cesta y atrapa la caja correcta!"], icon: "🧺" },
  glider: { file: "./glider-quiz.js?v=24", fn: "mountSkyGlider", en: ["Sky Glider", "Fly your glider through the right ring!"], es: ["Planeador", "¡Vuela con tu planeador por el aro correcto!"], icon: "🪂" },
  maze: { file: "./maze-quiz.js?v=24", fn: "mountMazeWalk", en: ["Maze Walk", "Walk the hedge maze to the answer coin!"], es: ["Laberinto", "¡Recorre el laberinto hasta la moneda con la respuesta!"], icon: "🌿" },
  lift: { file: "./lift-quiz.js?v=24", fn: "mountElevatorExpress", en: ["Elevator Express", "Ride the lift to the right floor!"], es: ["Ascensor Exprés", "¡Sube en el ascensor al piso correcto!"], icon: "🛗" },
  order: { file: "./order-quiz.js?v=24", fn: "mountSortLine", needs: "order", en: ["Sort Line", "Drag the blocks into the right order!"], es: ["Línea de Orden", "¡Arrastra los bloques al orden correcto!"], icon: "🔢" },
  match: { file: "./match-quiz.js?v=24", fn: "mountMatchBoard", needs: "match", en: ["Match Board", "Link each crate with its partner!"], es: ["Tablero de Parejas", "¡Une cada caja con su pareja!"], icon: "🔗" },
  hunt: { file: "./hunt-quiz.js?v=24", fn: "mountTreasureHunt", en: ["Treasure Hunt", "Search the island for the golden answer coin!"], es: ["Caza del Tesoro", "¡Busca en la isla la moneda dorada con la respuesta!"], icon: "🔍" },
};
const THEMES = [
  { skyTop: "#4a90ff", skyMid: "#a9dcff", skyLow: "#ffe9b8", fogColor: 0xc4e6ff },
  { skyTop: "#ff7a45", skyMid: "#ffb97a", skyLow: "#ffe3b0", fogColor: 0xffd3a8 },
  { skyTop: "#1a1f5e", skyMid: "#5b4fa8", skyLow: "#e79ad0", fogColor: 0x8b78b8 },
  { skyTop: "#2fb7a3", skyMid: "#9be8d6", skyLow: "#f3fbd0", fogColor: 0xb8f0e0 },
  { skyTop: "#6a8fb5", skyMid: "#cfe0ee", skyLow: "#ffffff", fogColor: 0xe3eef7 },
  { skyTop: "#d94f8a", skyMid: "#ff9fb8", skyLow: "#ffe2c9", fogColor: 0xffc0cf },
];
const KEY = "dl-gk-recent", WKEY = "dl-gk-worlds", TKEY = "dl-gk-twist";
const TWIST_IDS = ["double", "speed", "fever"];
const TWIST_NAMES = { double: ["Double points!", "¡Puntos dobles!"], speed: ["Speed round: bonus x2", "Ronda veloz: bono x2"], fever: ["Combo fever!", "¡Fiebre de combos!"] };
const SHELL_FORMATS_NO = ["obby", "hubquest", "cannon"]; // older modules without the speed clock / twists
function pickTwist() { let last = null; try { last = localStorage.getItem(TKEY); } catch {} const pool = TWIST_IDS.filter((t) => t !== last); const t = pool[Math.floor(Math.random() * pool.length)]; try { localStorage.setItem(TKEY, t); } catch {} return t; }

/** Question SHAPES. Plain {q, options, answer, hook} still works. Extra shapes are expanded into pick-one items
    FRESH on every play (new distractors, new pair, new position), so the same bank never looks the same twice:
      {type:"tf",    q, answer:true|false, hook}                         -> True / False
      {type:"num",   q, answer:12, unit:"min", step:2, hook}             -> the number plus two near numbers
      {type:"order", q:"Which comes {pos}?", items:[first,second,third,fourth], pos:{first|last|second|third}, hook}   items are in the CORRECT order
      {type:"match", q:"Which goes with {a}?", pairs:[[a,b],[a,b],...], hook}   picks a random pair, other pairs' b are the distractors
    Authors write the text with L(en, es) as usual (tf uses built-in True/False in both languages). */
const rnd = (n) => Math.floor(Math.random() * n);
const ORD = { first: [0, "first", "primero"], second: [1, "second", "segundo"], third: [2, "third", "tercero"], last: [-1, "last", "último"] };
export function expandQuestions(qs, es = false) {
  const pick = (arr, k, not) => { const pool = arr.filter((x) => x !== not); const out = []; while (out.length < k && pool.length) out.push(pool.splice(rnd(pool.length), 1)[0]); return out; };
  return qs.map((q) => {
    if (!q.type || q.type === "mc") return q;
    if (q.type === "tf") return { q: q.q, options: es ? ["Verdadero", "Falso"] : ["True", "False"], answer: q.answer ? 0 : 1, hook: q.hook };
    if (q.type === "num") {
      const step = q.step || Math.max(1, Math.round(Math.abs(q.answer) * 0.25)), u = q.unit ? " " + q.unit : "";
      const cand = [q.answer - step, q.answer + step, q.answer + 2 * step, q.answer - 2 * step, q.answer * 2].filter((v) => v !== q.answer && v >= 0 && (q.answer >= 0 || true));
      const others = pick([...new Set(cand)], 2);
      const opts = [q.answer, ...others].map((v) => String(+v.toFixed(2)) + u);
      return { q: q.q, options: opts, answer: 0, hook: q.hook };
    }
    if (q.type === "order") {
      const it = q.items, key = ORD[q.pos || "first"], idx = key[0] < 0 ? it.length - 1 : key[0];
      const text = (q.topic ? q.topic + " - " : "") + String(q.q).replace("{pos}", es ? key[2] : key[1]);
      return { q: text, options: it.slice(), answer: idx === undefined ? 0 : (key[0] < 0 ? it.length - 1 : key[0]), hook: q.hook, _order: true, _correct: it[idx] };
    }
    if (q.type === "match") {
      const i = rnd(q.pairs.length), a = q.pairs[i][0], b = q.pairs[i][1];
      const others = pick(q.pairs.map((p) => p[1]), 2, b);
      return { q: String(q.q).replace("{a}", a), options: [b, ...others], answer: 0, hook: q.hook };
    }
    return q;
  });
}

/** Fresh order every play: shuffle the questions AND each question's options (answer index remapped). */
export function shuffleQuestions(qs) {
  const sh = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return sh(qs).map((q) => { const idx = sh(q.options.map((_, i) => i)); return { ...q, options: idx.map((i) => q.options[i]), answer: idx.indexOf(q.answer) }; });
}
const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
const remember = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...recent().filter((x) => x !== id), id].slice(-3))); } catch {} };

const recentW = () => { try { return JSON.parse(localStorage.getItem(WKEY) || "[]"); } catch { return []; } };
function pickWorld(ids) { const rec = recentW(); const pool = ids.filter((i) => !rec.includes(i)); const w = (pool.length ? pool : ids)[Math.floor(Math.random() * (pool.length || ids.length))]; try { localStorage.setItem(WKEY, JSON.stringify([...rec.filter((x) => x !== w), w].slice(-3))); } catch {} return w; }
export const mysteryFormats = Object.keys(FORMATS);
export function pickFormat(exclude = [], questions = []) {
  const has = (t) => questions.some((q) => q.type === t && (t === "order" ? q.items && q.items.length >= 3 : q.pairs && q.pairs.length >= 3));
  const ids = Object.keys(FORMATS).filter((i) => !FORMATS[i].needs || has(FORMATS[i].needs)), rec = recent();
  let pool = ids.filter((i) => !rec.includes(i) && !exclude.includes(i));
  if (!pool.length) pool = ids.filter((i) => i !== rec[rec.length - 1]);
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function mountMystery(host, opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const id = opts.force || pickFormat(opts.exclude || [], opts.questions || []);
  const f = FORMATS[id], names = Object.values(FORMATS); const twist = SHELL_FORMATS_NO.includes(id) || FORMATS[id].needs === 'x' ? null : (opts.twist || pickTwist());
  const reduced = document.documentElement.dataset.reducedMotion === "on";
  host.innerHTML = "";
  const card = document.createElement("div");
  card.style.cssText = "min-height:300px;border-radius:16px;background:linear-gradient(135deg,#2a1a6e,#7a2f9e);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:20px;font-family:system-ui,sans-serif;";
  card.innerHTML = `<div id="gk-q" style="font-size:72px;line-height:1">❓</div><div id="gk-t" style="font-size:20px;font-weight:800;min-height:28px">${L("A mystery game is loading…", "Se está cargando un juego sorpresa…")}</div><div id="gk-d" style="opacity:.85;min-height:22px"></div><div id="gk-w" style="color:#ffd23f;font-weight:800;min-height:22px"></div>`;
  host.appendChild(card);
  const t = card.querySelector("#gk-t"), d = card.querySelector("#gk-d"), q = card.querySelector("#gk-q");
  if (!reduced) { let i = 0; const spin = setInterval(() => { const n = names[i++ % names.length]; q.textContent = n.icon; t.textContent = L(n.en[0], n.es[0]) + " ?"; }, 140); await new Promise((r) => setTimeout(r, 1300)); clearInterval(spin); }
  q.textContent = f.icon; t.textContent = L(f.en[0], f.es[0]); d.textContent = L(f.en[1], f.es[1]); if (twist) card.querySelector("#gk-w").textContent = (es ? "Giro de hoy: " : "Today's twist: ") + TWIST_NAMES[twist][es ? 1 : 0];
  await new Promise((r) => setTimeout(r, reduced ? 600 : 1200));
  remember(id);
  const mod = await import(f.file);
  const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
  const { worldIds } = await import("./common.js?v=24"); const world = opts.world || pickWorld(worldIds);
  const api = await mod[f.fn](host, { ...opts, questions: f.needs ? opts.questions.filter((q) => q.type === f.needs).sort(() => Math.random() - 0.5) : shuffleQuestions(expandQuestions(opts.questions, es)), twist, replay: () => mountMystery(host, { ...opts, force: undefined }), world, stage: { ...theme, ...(opts.stage || {}) } });
  if (api && api.destroy) { const d0 = api.destroy; api.destroy = () => d0(); }
  window.__lastMystery = id;
  return api;
}
export default mountMystery;

/** One-call card for a sim's bonus area: title, blurb, Reveal/Skip buttons, credit. Returns the element.
    Usage: host.append(mysteryCard({ lang, questions, onFinish })) */
export function mysteryCard(opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const box = document.createElement("div"); box.style.marginTop = "var(--sp-4, 16px)";
  /* Bonus unlock: inside a Discovery Lab lab (engine.js sets window.__dlTrialCount) the card stays hidden until the
     first reading is logged, then a one-time firework "unlocked" pop-up announces it. Elsewhere (portable kit) it is
     simply visible. Pass unlock:false to opt out. */
  if (opts.unlock !== false && typeof window.__dlTrialCount === "number" && window.__dlTrialCount === 0) {
    box.hidden = true;
    const onTrial = () => { document.removeEventListener("dl-trial", onTrial); box.hidden = false;
      import("../unlock.js?v=2").then(m => m.showUnlock({ lang: opts.lang, title: L("Mystery Game unlocked!", "¡Juego Sorpresa desbloqueado!"), sub: L("A bonus game with a surprise every time. Optional, no marks, just for fun.", "Un juego extra con sorpresa cada vez. Opcional, sin notas, solo por diversión."), onGo: () => box.scrollIntoView({ behavior: "smooth", block: "center" }) })).catch(() => {}); };
    document.addEventListener("dl-trial", onTrial);
  }
  const paint = () => {
    box.innerHTML = `<div class="card" style="padding:var(--sp-4,16px);text-align:center"><h3 style="margin:0 0 6px">${L("Bonus round 2 — Mystery Game", "Ronda extra 2 — Juego Sorpresa")}</h3>
      <p style="margin:0 0 12px">${L("A surprise game every time - you never know which one you will get! Optional, no marks.", "¡Un juego sorpresa cada vez: nunca sabes cuál te tocará! Opcional, sin notas.")}</p>
      <button type="button" class="btn btn--signal" data-m="play">${L("Reveal my mystery game!", "¡Descubre mi juego sorpresa!")}</button>
      <button type="button" class="btn" data-m="skip" style="margin-left:8px">${L("Skip", "Saltar")}</button>
      <p style="font-size:.8rem;opacity:.75;margin:10px 0 0">${L("Mystery game models: Kenney (CC0, public domain).", "Modelos del juego sorpresa: Kenney (CC0, dominio público).")}</p></div>`;
    box.querySelector('[data-m="skip"]').onclick = () => { box.innerHTML = ""; };
    box.querySelector('[data-m="play"]').onclick = () => { const gh = document.createElement("div"); box.innerHTML = ""; box.append(gh); mountMystery(gh, opts); };
  };
  paint(); return box;
}
