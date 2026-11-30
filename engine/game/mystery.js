/* Discovery Lab game kit - mystery.js  ("Mystery Bonus")
   Students should never be able to predict the next game. Every kit format takes the SAME question
   schema ({q, options, answer, hook}), so a sim only supplies questions and this picker chooses the
   game. Choice is random but remembers, per device, the last 3 formats this student played
   (localStorage "dl-gk-recent") and never repeats them while other formats are available; the sky/
   world colours also change per play. A short "what will it be?" reveal builds anticipation.
   Usage: await mountMystery(hostEl, { lang, questions, onFinish, exclude:[ids] })
   Add a new format by adding one entry to FORMATS (and to formats.json). */
const FORMATS = {
  obby: { file: "./obby.js?v=1", fn: "mountObby", en: ["Question Climb", "Jump up the platforms - each answer is a platform!"], es: ["Escalada de Preguntas", "¡Salta por las plataformas: cada respuesta es una!"], icon: "🧗" },
  hubquest: { file: "./quest-hub.js?v=1", fn: "mountVillageQuest", en: ["Village Quests", "Villagers need help - carry them the right answer!"], es: ["Misiones del Pueblo", "¡Los aldeanos necesitan ayuda: llévales la respuesta!"], icon: "🏘️" },
  cannon: { file: "./cannon-quiz.js?v=1", fn: "mountCrateCannon", en: ["Crate Cannon", "Aim, fire and knock down the right crate!"], es: ["Cañón de Cajas", "¡Apunta, dispara y derriba la caja correcta!"], icon: "💥" },
  boss: { file: "./boss-quiz.js?v=1", fn: "mountBossQuiz", en: ["Boss Quiz", "A boss blocks the way - stand on the right pad!"], es: ["Jefe Final", "¡Un jefe bloquea el paso: párate en la plataforma correcta!"], icon: "👹" },
  runner: { file: "./door-runner.js?v=1", fn: "mountDoorRunner", en: ["Door Runner", "Run down the track and pick the right door!"], es: ["Corredor de Puertas", "¡Corre por la pista y elige la puerta correcta!"], icon: "🏃" },
  hunt: { file: "./hunt-quiz.js?v=1", fn: "mountTreasureHunt", en: ["Treasure Hunt", "Search the island for the golden answer coin!"], es: ["Caza del Tesoro", "¡Busca en la isla la moneda dorada con la respuesta!"], icon: "🔍" },
};
const THEMES = [
  { skyTop: "#4a90ff", skyMid: "#a9dcff", skyLow: "#ffe9b8", fogColor: 0xc4e6ff },
  { skyTop: "#ff7a45", skyMid: "#ffb97a", skyLow: "#ffe3b0", fogColor: 0xffd3a8 },
  { skyTop: "#1a1f5e", skyMid: "#5b4fa8", skyLow: "#e79ad0", fogColor: 0x8b78b8 },
  { skyTop: "#2fb7a3", skyMid: "#9be8d6", skyLow: "#f3fbd0", fogColor: 0xb8f0e0 },
  { skyTop: "#6a8fb5", skyMid: "#cfe0ee", skyLow: "#ffffff", fogColor: 0xe3eef7 },
  { skyTop: "#d94f8a", skyMid: "#ff9fb8", skyLow: "#ffe2c9", fogColor: 0xffc0cf },
];
const KEY = "dl-gk-recent";
const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
const remember = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...recent().filter((x) => x !== id), id].slice(-3))); } catch {} };

export const mysteryFormats = Object.keys(FORMATS);
export function pickFormat(exclude = []) {
  const ids = Object.keys(FORMATS), rec = recent();
  let pool = ids.filter((i) => !rec.includes(i) && !exclude.includes(i));
  if (!pool.length) pool = ids.filter((i) => i !== rec[rec.length - 1]);
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function mountMystery(host, opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const id = opts.force || pickFormat(opts.exclude || []);
  const f = FORMATS[id], names = Object.values(FORMATS);
  const reduced = document.documentElement.dataset.reducedMotion === "on";
  host.innerHTML = "";
  const card = document.createElement("div");
  card.style.cssText = "min-height:300px;border-radius:16px;background:linear-gradient(135deg,#2a1a6e,#7a2f9e);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:20px;font-family:system-ui,sans-serif;";
  card.innerHTML = `<div id="gk-q" style="font-size:72px;line-height:1">❓</div><div id="gk-t" style="font-size:20px;font-weight:800;min-height:28px">${L("A mystery game is loading…", "Se está cargando un juego sorpresa…")}</div><div id="gk-d" style="opacity:.85;min-height:22px"></div>`;
  host.appendChild(card);
  const t = card.querySelector("#gk-t"), d = card.querySelector("#gk-d"), q = card.querySelector("#gk-q");
  if (!reduced) { let i = 0; const spin = setInterval(() => { const n = names[i++ % names.length]; q.textContent = n.icon; t.textContent = L(n.en[0], n.es[0]) + " ?"; }, 140); await new Promise((r) => setTimeout(r, 1300)); clearInterval(spin); }
  q.textContent = f.icon; t.textContent = L(f.en[0], f.es[0]); d.textContent = L(f.en[1], f.es[1]);
  await new Promise((r) => setTimeout(r, reduced ? 600 : 1200));
  remember(id);
  const mod = await import(f.file);
  const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
  const api = await mod[f.fn](host, { ...opts, replay: () => mountMystery(host, { ...opts, force: undefined }), stage: { ...theme, ...(opts.stage || {}) } });
  if (api && api.destroy) { const d0 = api.destroy; api.destroy = () => d0(); }
  window.__lastMystery = id;
  return api;
}
export default mountMystery;
