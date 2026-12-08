/* Ranger Home Rescue - HUD and four different game types, all progress in api.state.
   1 Supply Run (Animal Needs): drive-and-deliver. Read the animal's clue, pick its need, solve a small sum
     at the depot, carry the load in the truck, deliver. Then draw a conclusion: what do ALL animals need?
   2 Home Spotter (Animal Homes): drive to 5 real photos of homes, say whose home it is and where it is
     (up high / on the ground / under the ground), then compare in a sorted table.
   3 Nest Builder (make a model): follow a recipe card, count materials onto a growing 3D nest, reject bad ones.
   4 Woodlouse Lab (investigate needs): predict, release 10 woodlice in a choice chamber, tap to count, conclude. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=26";
import { initScene, SPOTS } from "./valley-scene.js?v=7";
import { unitSystem } from "../../../../engine/locale.js?v=4";

const L = (en, es) => (getLang() === "es" ? es : en);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

const NEED = () => ({ food: ["🍎", L("Food", "Comida"), "food"], water: ["💧", L("Water", "Agua"), "water"], shelter: ["🏠", L("Shelter", "Refugio"), "wood"] });
const ANIMALS = () => [
  { id: "rabbit", e: "🐰", name: L("Rabbit", "Conejo"), need: "food", clue: L("The rabbit's tummy rumbles. It nibbles at the bare ground.", "Al conejo le ruge la tripa. Mordisquea el suelo pelado."),
    sum: [2, 3], sumQ: L("It eats 2 carrots now and 3 later. Load how many carrots?", "Come 2 zanahorias ahora y 3 después. ¿Cuántas zanahorias cargas?"), load: "🥕" },
  { id: "deer", e: "🦌", name: L("Deer", "Ciervo"), need: "water", clue: L("The deer pants. The pond is dry and its tongue hangs out.", "El ciervo jadea. La charca está seca y saca la lengua."),
    sum: [4, 2], sumQ: L("It needs 4 buckets now and 2 tonight. How many buckets?", "Necesita 4 cubos ahora y 2 esta noche. ¿Cuántos cubos?"), load: "🥛" },
  { id: "bird", e: "🐦", name: L("Bird", "Pájaro"), need: "shelter", clue: L("Wind blew the bird's tree down. It shivers with nowhere to hide.", "El viento tiró el árbol del pájaro. Tiembla sin dónde esconderse."),
    sum: [6, 2], sumQ: L("A nest box needs 6 planks and 2 nails. How many pieces?", "Una caja nido necesita 6 tablas y 2 clavos. ¿Cuántas piezas?"), load: "🌲" },
  { id: "squirrel", e: "🐿️", name: L("Squirrel", "Ardilla"), need: "food", clue: L("Winter is coming. The squirrel's store of nuts is empty.", "Llega el invierno. La despensa de nueces de la ardilla está vacía."),
    sum: [5, 4], sumQ: L("It hides 5 acorns under a log and 4 in a tree. How many acorns?", "Esconde 5 bellotas bajo un tronco y 4 en un árbol. ¿Cuántas bellotas?"), load: "🌰" },
];
const HOMES = () => [
  { id: "nest", who: "bird", where: "high", name: L("Nest", "Nido") },
  { id: "burrow", who: "rabbit", where: "under", name: L("Burrow", "Madriguera") },
  { id: "web", who: "spider", where: "ground", name: L("Web", "Telaraña") },
  { id: "drey", who: "squirrel", where: "high", name: L("Drey", "Nido de ardilla") },
  { id: "den", who: "fox", where: "under", name: L("Den", "Guarida") },
];
const WHO = () => ({ bird: ["🐦", L("Bird", "Pájaro")], rabbit: ["🐰", L("Rabbit", "Conejo")], spider: ["🕷️", L("Spider", "Araña")], squirrel: ["🐿️", L("Squirrel", "Ardilla")], fox: ["🦊", L("Fox", "Zorro")] });
const WHERE = () => ({ high: ["⬆️", L("Up high", "En lo alto")], ground: ["➡️", L("Near the ground", "Cerca del suelo")], under: ["⬇️", L("Under the ground", "Bajo tierra")] });
const RECIPE = () => [["twig", "🌲", L("Twigs", "Ramitas"), 4], ["grass", "🌾", L("Grass", "Hierba"), 3], ["mud", "🟤", L("Mud", "Barro"), 2], ["feather", "🕊️", L("Feathers", "Plumas"), 1]];
const BAD = () => [["plastic", "🛍️", L("Plastic bag", "Bolsa de plástico"), L("Plastic can trap chicks and gets too hot. Birds use natural things.", "El plástico atrapa a los pollitos y se calienta. Las aves usan cosas naturales.")],
  ["glass", "🍾", L("Glass jar", "Tarro de cristal"), L("Glass is hard and can break. Not safe for eggs!", "El cristal es duro y se rompe. ¡No es seguro para los huevos!")]];
/* ---- speed + units quiz: the only way (with missions) to refill the fuel tank ---- */
const US = () => unitSystem() === "us";
const UN = () => US() ? ["mph", L("miles", "millas"), L("miles per hour", "millas por hora")] : ["km/h", L("kilometres", "kilómetros"), L("kilometres per hour", "kilómetros por hora")];
const pick = a => a[(Math.random() * a.length) | 0];
function speedQ() {
  const [u, dist, long] = UN(), du = US() ? "mi" : "km";
  const road = (S, h) => `<div class="rv-road">🚚${Array.from({ length: h }, (_, i) => `<span><i>${L("hour", "hora")} ${i + 1}</i><b>${S} ${du}</b></span>`).join("")}🏁</div>`;
  const T = pick(["one", "two", "three", "speed", "which", "faster", "units"]);
  if (T === "one") { const S = pick([10, 20, 30, 40, 50]); return { q: L(`Your truck drives at <b>${S} ${u}</b>. How far does it go in <b>1 hour</b>?`, `Tu camión va a <b>${S} ${u}</b>. ¿Qué distancia recorre en <b>1 hora</b>?`),
    opts: [`${S} ${du}`, `${S + 10} ${du}`, `1 ${du}`], clue: L(`${u} means "${long}": how many ${dist} you drive in ONE hour.`, `${u} significa "${long}": cuántos ${dist} recorres en UNA hora.`), pic: road(S, 1) }; }
  if (T === "two") { const S = pick([10, 20, 30]); return { q: L(`At <b>${S} ${u}</b>, how far do you go in <b>2 hours</b>?`, `A <b>${S} ${u}</b>, ¿qué distancia recorres en <b>2 horas</b>?`),
    opts: [`${2 * S} ${du}`, `${S} ${du}`, `${S + 2} ${du}`], clue: L(`Each hour you go ${S} ${du}. Two hours: ${S} + ${S}.`, `Cada hora recorres ${S} ${du}. Dos horas: ${S} + ${S}.`), pic: road(S, 2) }; }
  if (T === "three") { const S = pick([10, 20]); return { q: L(`At <b>${S} ${u}</b>, how far do you go in <b>3 hours</b>?`, `A <b>${S} ${u}</b>, ¿qué distancia recorres en <b>3 horas</b>?`),
    opts: [`${3 * S} ${du}`, `${2 * S} ${du}`, `${S + 3} ${du}`], clue: L(`Add one ${S} for every hour: ${S} + ${S} + ${S}.`, `Suma ${S} por cada hora: ${S} + ${S} + ${S}.`), pic: road(S, 3) }; }
  if (T === "speed") { const D = pick([20, 30, 40, 60]); return { q: L(`You drove <b>${D} ${dist}</b> in <b>1 hour</b>. What was your speed?`, `Recorriste <b>${D} ${dist}</b> en <b>1 hora</b>. ¿Cuál fue tu velocidad?`),
    opts: [`${D} ${u}`, `${D} ${du}`, `${D} ${L("hours", "horas")}`], clue: L(`A speed has two parts: distance AND time, like "${u}".`, `Una velocidad tiene dos partes: distancia Y tiempo, como "${u}".`), pic: road(D, 1) }; }
  if (T === "which") { const n = pick([20, 30, 50]); return { q: L("Which one is a <b>speed</b>?", "¿Cuál es una <b>velocidad</b>?"), opts: [`${n} ${u}`, `${n} ${du}`, `${n} ${L("minutes", "minutos")}`],
    clue: L(`A speed says how far you go in some time. Look for "per hour" (${u}).`, `Una velocidad dice cuánto recorres en un tiempo. Busca "por hora" (${u}).`) }; }
  if (T === "faster") { const a = pick([20, 30, 40]), b = a + pick([10, 20]); return { q: L(`The bus goes <b>${a} ${u}</b>. The truck goes <b>${b} ${u}</b>. Which is faster?`, `El autobús va a <b>${a} ${u}</b>. El camión va a <b>${b} ${u}</b>. ¿Cuál es más rápido?`),
    opts: [L("The truck 🚚", "El camión 🚚"), L("The bus 🚌", "El autobús 🚌"), L("They are the same", "Son iguales")], clue: L(`Faster means more ${dist} every hour. Which number is bigger?`, `Más rápido significa más ${dist} cada hora. ¿Qué número es mayor?`) }; }
  return { q: L("Your speedometer shows a number and <b>" + u + "</b>. What does it tell you?", "Tu velocímetro muestra un número y <b>" + u + "</b>. ¿Qué te dice?"),
    opts: [L("How fast the truck is going", "Lo rápido que va el camión"), L("How much fuel is left", "Cuánta gasolina queda"), L("How heavy the truck is", "Cuánto pesa el camión")], clue: L(`${u} = ${long}. It measures speed.`, `${u} = ${long}. Mide la velocidad.`) };
}
const RANKS = () => [[0, L("Junior Ranger", "Guardabosques junior")], [70, L("Valley Ranger", "Guardabosques del valle")], [170, L("Wild Helper", "Ayudante salvaje")], [300, L("Chief Ranger", "Guardabosques jefe")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.fuel ??= 100; st.damage ??= 0; st.speedRight ??= 0; st.xp ??= 0; st.fed ??= {}; st.concl ??= false; st.homes ??= {}; st.cmp ??= false; st.nest ??= {}; st.nestDone ??= false; st.lab ??= null; st.rings ??= [];
  let job = null; /* current delivery {animal, loaded} (not saved: a delivery restarts after reload) */
  const $ = h => { const n = document.createElement("div"); n.innerHTML = h.trim(); return n.firstElementChild; };
  const root = $(`<div class="rv"></div>`);
  root.innerHTML = `
    <div class="rv-top"><div class="rv-rank"><div class="rv-av">🧢</div><div><div class="rv-rname" id="rname"></div><div class="rv-xpbar"><i id="xpbar"></i></div><div class="rv-xp" id="xp"></div></div></div>
      <div class="rv-speedo" aria-hidden="true"><b id="kmh">0</b><span id="unit">${UN()[0]}</span><i id="boost"></i></div>
      <div class="rv-gauges"><div class="rv-gauge" title="${L("Fuel", "Gasolina")}"><span>⛽</span><div><i id="fuelbar"></i></div><b id="fuelpc"></b></div>
        <div class="rv-gauge dmg" title="${L("Damage", "Daños")}"><span>🔧</span><div><i id="dmgbar"></i></div><b id="dmgpc"></b></div></div>
      <div class="rv-miss" id="miss"></div></div>
    <div class="rv-game">
      <div class="rv-view" id="view"><div class="rv-keys" aria-hidden="true">⬆️ ${L("drive", "avanza")} · ⬇️ ${L("brake", "frena")} · ⬅️➡️ ${L("steer", "gira")} · <b>${L("Space", "Espacio")}</b> 🚀 ${L("turbo", "turbo")}</div>
        <div class="rv-job" id="jobchip" hidden></div><div class="rv-fq" id="fq" hidden></div><div class="rv-fin" id="fin"></div></div>
      <div class="rv-side">
        <div class="rv-coach" id="coach" role="status" aria-live="polite"><span class="rv-bot">🦉</span><span id="say"></span></div>
        <div class="rv-go" role="group" aria-label="${L("Missions", "Misiones")}">
          <button type="button" data-go="needs">🚚 ${L("Supply Run", "Reparto")}</button><button type="button" data-go="homes">🏡 ${L("Home Spotter", "Casas")}</button>
          <button type="button" data-go="build">🐣 ${L("Nest Builder", "Constructor")}</button><button type="button" data-go="lab">🔬 ${L("Woodlouse Lab", "Cochinillas")}</button>
          <button type="button" data-go="fuel" class="sm">⛽ ${L("Fuel quiz", "Gasolina")}</button><button type="button" data-go="garage" class="sm">🔧 ${L("Garage", "Taller")}</button></div>
        <div class="rv-panel" id="panel"></div></div></div>
    <div id="bonus"></div><div class="rv-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); coach.lastChild.classList.add("rv-speak");
  let scene = null, saveT = 0, typingNum = false;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "rv-coach " + k; };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };
  const rankOf = () => { let r = 0; RANKS().forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const done = {
    needs: () => ANIMALS().every(a => st.fed[a.id]) && st.concl,
    homes: () => HOMES().every(h => st.homes[h.id] === 2) && st.cmp,
    build: () => st.nestDone,
    lab: () => !!(st.lab && st.lab.concl),
  };
  const MISS = () => [["needs", "🚚", L("Animal Needs", "Necesidades")], ["homes", "🏡", L("Animal Homes", "Casas de animales")], ["build", "🐣", L("Build a Home", "Construir")], ["lab", "🔬", L("Investigate", "Investigar")]];
  const renderTop = () => { const R = RANKS(), r = rankOf(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a + 1;
    q("#rname").textContent = R[r][1]; q("#xp").textContent = `🍂 ${st.xp} XP`; q("#xpbar").style.width = (R[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISS().map(m => `<span class="rv-chip ${done[m[0]]() ? "done" : ""}">${m[1]} ${m[2]} ${done[m[0]]() ? "✅" : ""}</span>`).join(""); };
  const pop = (txt, x, y) => { const p = document.createElement("div"); p.className = "rv-pop"; p.textContent = txt; p.style.left = x + "px"; p.style.top = y + "px"; document.body.append(p); setTimeout(() => p.remove(), 1200); };
  const burst = (x, y, em = "🍂", n = 10) => { if (reduced()) n = 3; for (let i = 0; i < n; i++) { const b = document.createElement("div"); b.className = "rv-bit"; b.textContent = em; b.style.left = x + "px"; b.style.top = y + "px";
    const a = Math.random() * 6.28, d = 40 + Math.random() * 70; b.style.setProperty("--dx", Math.cos(a) * d + "px"); b.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); document.body.append(b); setTimeout(() => b.remove(), 1000); } };
  const atEl = el => { const r = (el || view).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const gain = (n, el) => { const before = rankOf(); st.xp += n; if (scene) { scene.refuel(Math.min(25, n)); st.fuel = scene.state.fuel; } renderGauges(); const c = atEl(el); pop("+" + n + " XP", c.x, c.y); burst(c.x, c.y, "🍂", 8);
    if (rankOf() > before) setTimeout(() => say(L(`Promotion! You are now a ${RANKS()[rankOf()][1]}!`, `¡Ascenso! ¡Ahora eres ${RANKS()[rankOf()][1]}!`), "good"), 600);
    renderTop(); save(); checkFinish(); };
  const renderGauges = () => { const f = scene ? scene.state.fuel : st.fuel, d = scene ? scene.state.damage : st.damage;
    const fb = q("#fuelbar"); if (!fb) return; fb.style.width = f + "%"; fb.parentNode.parentNode.classList.toggle("low", f < 25); q("#fuelpc").textContent = Math.round(f) + "%";
    q("#dmgbar").style.width = d + "%"; q("#dmgbar").parentNode.parentNode.classList.toggle("bad", d >= 60); q("#dmgpc").textContent = Math.round(d) + "%"; };
  /* fuel quiz: big, visible over the 3D view; a wrong answer gives a clue, never a penalty */
  let fqOpen = false;
  function fuelQuiz(forced) {
    const box = q("#fq"); fqOpen = true; mark("speed"); const Q = speedQ(), right = Q.opts[0];
    box.hidden = false;
    box.innerHTML = `<div class="rv-fqcard"><div class="rv-fqhead">⛽ ${forced ? L("Out of fuel! Answer to fill the tank", "¡Sin gasolina! Responde para llenar el depósito") : L("Fuel quiz: each right answer = +35% fuel", "Quiz de gasolina: cada acierto = +35% de gasolina")}</div>
      <p class="rv-fqq">${Q.q}</p>${Q.pic || ""}<div class="rv-choices">${shuffle(Q.opts).map(o => `<button type="button" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>
      <p class="rv-clue" id="clue" hidden></p>${forced ? "" : `<button type="button" class="rv-link" id="fqx">✖ ${L("Close", "Cerrar")}</button>`}</div>`;
    say(L("Fuel quiz! Read the question and tap your answer.", "¡Quiz de gasolina! Lee la pregunta y toca tu respuesta."));
    box.querySelectorAll(".rv-choices button").forEach(b => b.onclick = () => {
      if (b.dataset.v !== right) { shake(b); b.disabled = true; const c = q("#clue"); c.hidden = false; c.innerHTML = "💡 " + Q.clue; say(Q.clue, "bad"); return; }
      b.classList.add("yes"); st.speedRight++; mark("speedok"); if (scene) scene.refuel(35); gain(5, b);
      say(L(`Correct! +35% fuel. Speed answers so far: ${st.speedRight}.`, `¡Correcto! +35% de gasolina. Aciertos de velocidad: ${st.speedRight}.`), "good");
      setTimeout(() => { if ((scene ? scene.state.fuel : 100) < 30) fuelQuiz(true); else { box.hidden = true; fqOpen = false; } }, 900); });
    const x = q("#fqx"); if (x) x.onclick = () => { box.hidden = true; fqOpen = false; };
  }
  let fixing = false;
  function garage() {
    if (fixing) return; mark("garage"); const d = scene ? scene.state.damage : 0;
    if (d < 5) { say(L("Mechanic Mo: your truck is in great shape! Keep driving carefully.", "Mecánica Mo: ¡tu camión está perfecto! Sigue conduciendo con cuidado."), "good"); return; }
    say(L("Mechanic Mo is fixing your truck. Careful driving keeps it safe!", "La mecánica Mo arregla tu camión. ¡Conducir con cuidado lo protege!"));
    panel.innerHTML = `<h3>🔧 ${L("Garage", "Taller")}</h3><div class="rv-mech"><div class="rv-mechface">👩‍🔧</div><p class="rv-big">${L(`Damage: <b>${Math.round(d)}%</b>. Fixing the bumper, wheels and engine...`, `Daños: <b>${Math.round(d)}%</b>. Arreglando el parachoques, las ruedas y el motor...`)}</p>
      <div class="rv-fix"><i id="fixbar"></i></div><p class="rv-small">${L("Tip: slow down before trees and turn early. Good drivers look ahead!", "Consejo: frena antes de los árboles y gira pronto. ¡Los buenos conductores miran lejos!")}</p></div>`;
    fixing = true; setTimeout(() => { fixing = false; }, 6000); scene && scene.repair(); const t0 = Date.now(); const iv = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / 4000); const fb = q("#fixbar"); if (fb) fb.style.width = k * 100 + "%"; if (k >= 1) clearInterval(iv); }, 100);
  }
  let crashMsgT = 0;
  const shake = el => { if (!el) return; el.classList.remove("rv-shake"); void el.offsetWidth; el.classList.add("rv-shake"); };
  const jobChip = () => { const c = q("#jobchip"); if (!job) { c.hidden = true; scene && scene.setCargo(null); return; } c.hidden = false;
    c.textContent = job.loaded ? L(`Deliver ${job.a.load} to the ${job.a.name} ${job.a.e}`, `Lleva ${job.a.load} al ${job.a.name} ${job.a.e}`) : L(`Drive to the ${NEED()[job.a.need][1]} depot ${NEED()[job.a.need][0]}`, `Conduce al depósito de ${NEED()[job.a.need][1]} ${NEED()[job.a.need][0]}`); };
  const checkFinish = () => { if (!Object.values(done).every(f => f())) return;
    const f = q("#fin"); f.innerHTML = `<div class="rv-fincard"><div style="font-size:64px">🏅</div><h3>${L("Valley saved!", "¡Valle salvado!")}</h3><p>${RANKS()[rankOf()][1]} · 🍂 ${st.xp} XP</p><p>${L("Now do the quiz below and play the bonus game!", "¡Ahora haz el quiz y juega al juego extra!")}</p><button type="button" class="btn">${L("Keep driving", "Seguir conduciendo")}</button></div>`;
    f.classList.add("on"); f.querySelector("button").onclick = () => f.classList.remove("on"); const c = atEl(view); burst(c.x, c.y, "🎉", 18); };

  /* number keypad (maths, mouse or keyboard) */
  function numPad(target, onRight, hint) {
    panel.insertAdjacentHTML("beforeend", `<div class="rv-np"><output id="npv" aria-live="polite">?</output><div class="rv-npk">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-n="${n}">${n}</button>`).join("")}<button type="button" data-n="del">⌫</button><button type="button" data-n="ok" class="ok">✔</button></div></div>`);
    let v = ""; typingNum = true; const out = q("#npv");
    const press = (k, el) => { if (k === "del") v = v.slice(0, -1); else if (k === "ok") { if (+v === target && v !== "") { typingNum = false; removeEventListener("keydown", kd); onRight(); } else { shake(out); say(hint, "bad"); v = ""; } }
      else if (v.length < 2) v += k; out.textContent = v || "?"; };
    const kd = e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("del"); else if (e.key === "Enter") press("ok"); };
    addEventListener("keydown", kd); panel._kd = kd;
    panel.querySelectorAll(".rv-npk button").forEach(b => b.onclick = () => press(b.dataset.n, b));
  }
  const clearKeys = () => { if (panel._kd) removeEventListener("keydown", panel._kd); panel._kd = null; typingNum = false; };

  /* ---------------- 1 Supply Run ---------------- */
  function needsHome() {
    mark("needs"); clearKeys();
    const left = ANIMALS().filter(a => !st.fed[a.id]);
    panel.innerHTML = `<h3>🚚 ${L("Supply Run", "Reparto")}</h3><p class="rv-big">${L("Drive to the <b>red rings</b>. Find out what each animal needs!", "Conduce a los <b>anillos rojos</b>. ¡Descubre qué necesita cada animal!")}</p>
      <div class="rv-row">${ANIMALS().map(a => `<button type="button" class="rv-tok ${st.fed[a.id] ? "got" : ""}" data-a="${a.id}">${st.fed[a.id] ? "✅" : a.e}</button>`).join("")}</div>
      ${!left.length && !st.concl ? concludeHtml() : st.concl ? `<p class="rv-good">✅ ${L("All animals need food, water, air and shelter.", "Todos los animales necesitan comida, agua, aire y refugio.")}</p>` : ""}`;
    panel.querySelectorAll(".rv-tok").forEach(b => b.onclick = () => { scene && scene.teleport(b.dataset.a); openAnimal(b.dataset.a); });
    if (!left.length && !st.concl) wireConclude();
  }
  function openAnimal(id) {
    const a = ANIMALS().find(x => x.id === id); mark("needs"); clearKeys();
    if (st.fed[id]) { say(L(`The ${a.name} is happy now!`, `¡El ${a.name} ya está feliz!`), "good"); return needsHome(); }
    if (job && job.a.id === id && job.loaded) { /* delivery! */
      st.fed[id] = true; job = null; jobChip(); scene && (scene.animalHappy(id), scene.setDone(id)); gain(25, panel);
      say(L(`Delivered! The ${a.name} has the ${NEED()[a.need][1].toLowerCase()} it needs.`, `¡Entregado! El ${a.name} tiene lo que necesita.`), "good"); return needsHome(); }
    if (job && job.a.id === id) { say(L("First get the load from the depot!", "¡Primero recoge la carga en el depósito!"), "bad"); return; }
    say(a.clue);
    panel.innerHTML = `<h3>${a.e} ${esc(a.name)}</h3><p class="rv-big">${esc(a.clue)}</p><p><b>${L("What does it need?", "¿Qué necesita?")}</b></p>
      <div class="rv-choices">${shuffle(Object.entries(NEED())).map(([k, n]) => `<button type="button" data-k="${k}"><span>${n[0]}</span>${esc(n[1])}</button>`).join("")}</div>`;
    panel.querySelectorAll(".rv-choices button").forEach(b => b.onclick = () => {
      if (b.dataset.k !== a.need) { shake(b); say(L("Read the clue again. What is missing?", "Lee la pista otra vez. ¿Qué le falta?"), "bad"); return; }
      b.classList.add("yes"); job = { a, loaded: false }; jobChip();
      say(L(`Yes! Drive to the ${NEED()[a.need][1]} depot ${NEED()[a.need][0]} and load up.`, `¡Sí! Conduce al depósito de ${NEED()[a.need][1]} ${NEED()[a.need][0]} y carga.`), "good");
      panel.insertAdjacentHTML("beforeend", `<button type="button" class="rv-link" id="skip">⏩ ${L("Take me to the depot", "Llévame al depósito")}</button>`);
      q("#skip").onclick = () => { scene && scene.teleport(NEED()[a.need][2]); openDepot(NEED()[a.need][2]); };
    });
  }
  function openDepot(dep) {
    if (!job || job.loaded) { say(L("A supply depot. Find an animal that needs help first!", "Un depósito. ¡Primero busca un animal que necesite ayuda!")); return; }
    if (NEED()[job.a.need][2] !== dep) { say(L("Wrong depot for this job. Look at the job card!", "Depósito equivocado. ¡Mira la tarjeta del trabajo!"), "bad"); return; }
    const a = job.a, n = a.sum[0] + a.sum[1]; clearKeys();
    panel.innerHTML = `<h3>${NEED()[a.need][0]} ${L("Load the truck", "Carga el camión")}</h3><p class="rv-big">${esc(a.sumQ)}</p>
      <div class="rv-count">${a.load.repeat(a.sum[0])} <b>+</b> ${a.load.repeat(a.sum[1])}</div><p class="rv-eq">${a.sum[0]} + ${a.sum[1]} = </p>`;
    say(a.sumQ);
    numPad(n, () => { job.loaded = true; jobChip(); scene && (scene.setCargo(a.load), scene.flash(dep)); gain(10, panel);
      say(L(`Loaded ${n}! Now drive back to the ${a.name}.`, `¡Cargadas ${n}! Vuelve con el ${a.name}.`), "good");
      panel.innerHTML = `<h3>✅ ${L("Loaded!", "¡Cargado!")}</h3><p class="rv-big">${L(`Drive the truck to the ${a.name} ${a.e}.`, `Conduce el camión hasta el ${a.name} ${a.e}.`)}</p><button type="button" class="rv-link" id="skip">⏩ ${L("Take me there", "Llévame allí")}</button>`;
      q("#skip").onclick = () => { scene && scene.teleport(a.id); openAnimal(a.id); }; }, L(`Count all the ${a.load}: ${a.sum[0]} and ${a.sum[1]} more.`, `Cuenta todos: ${a.sum[0]} y ${a.sum[1]} más.`));
  }
  const ALL = () => [["food", "🍎", L("Food", "Comida"), 1], ["water", "💧", L("Water", "Agua"), 1], ["air", "🌬️", L("Air", "Aire"), 1], ["shelter", "🏠", L("Shelter", "Refugio"), 1], ["toys", "🧸", L("Toys", "Juguetes"), 0], ["tv", "📺", L("Television", "Televisión"), 0]];
  const concludeHtml = () => `<div class="rv-q"><p><b>${L("Conclusion! What do ALL animals need? Pick 4.", "¡Conclusión! ¿Qué necesitan TODOS los animales? Elige 4.")}</b></p>
    <div class="rv-choices six">${shuffle(ALL()).map(([k, e, l]) => `<button type="button" data-k="${k}" aria-pressed="false"><span>${e}</span>${esc(l)}</button>`).join("")}</div><button type="button" class="btn" id="cc">${L("Check", "Comprobar")}</button></div>`;
  function wireConclude() {
    panel.querySelectorAll(".six button").forEach(b => b.onclick = () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")));
    q("#cc").onclick = () => { const picked = [...panel.querySelectorAll('.six [aria-pressed="true"]')].map(b => b.dataset.k).sort().join();
      if (picked !== "air,food,shelter,water") { shake(q("#cc")); say(L("Think: what kept every animal alive? Toys and TV are not needs.", "Piensa: ¿qué mantuvo vivo a cada animal? Juguetes y tele no son necesidades."), "bad"); return; }
      st.concl = true; gain(20, q("#cc")); say(L("Great conclusion! Every animal needs food, water, air and shelter.", "¡Gran conclusión! Todo animal necesita comida, agua, aire y refugio."), "good"); needsHome(); };
  }

  /* ---------------- 2 Home Spotter ---------------- */
  function homesHome() {
    mark("homes"); clearKeys(); const H = HOMES(), W = WHERE();
    const allSeen = H.every(h => st.homes[h.id] === 2);
    panel.innerHTML = `<h3>🏡 ${L("Home Spotter", "Busca casas")}</h3><p class="rv-big">${L("Drive to the <b>purple photo signs</b>. Whose home is it?", "Conduce a los <b>carteles morados</b>. ¿De quién es la casa?")}</p>
      <div class="rv-row">${H.map(h => `<button type="button" class="rv-thumb ${st.homes[h.id] === 2 ? "got" : ""}" data-h="${h.id}"><img src="photos/${h.id}.jpg" alt="${esc(h.name)}">${st.homes[h.id] === 2 ? "<b>✅</b>" : ""}</button>`).join("")}</div>
      ${allSeen ? `<div class="rv-sort">${Object.entries(W).map(([k, w]) => `<div><h4>${w[0]} ${esc(w[1])}</h4>${H.filter(h => h.where === k).map(h => `<span>${WHO()[h.who][0]} ${esc(h.name)}</span>`).join("")}</div>`).join("")}</div>
        ${st.cmp ? `<p class="rv-good">✅ ${L("Burrow and den: both under the ground, both keep babies safe.", "Madriguera y guarida: las dos bajo tierra, las dos protegen a las crías.")}</p>` : `<div class="rv-q"><p><b>${L("Compare: how are a burrow and a den the SAME?", "Compara: ¿en qué se PARECEN una madriguera y una guarida?")}</b></p><div class="rv-choices" id="cmp">${shuffle([
          ["y", L("Both are dug under the ground", "Las dos están bajo tierra")], ["n1", L("Both hang high up in trees", "Las dos cuelgan de los árboles")], ["n2", L("Both are made of sticky silk", "Las dos son de seda pegajosa")]]).map(([k, l]) => `<button type="button" data-k="${k}">${esc(l)}</button>`).join("")}</div></div>`}` : ""}`;
    panel.querySelectorAll(".rv-thumb").forEach(b => b.onclick = () => { scene && scene.teleport(b.dataset.h); openHome(b.dataset.h); });
    panel.querySelectorAll("#cmp button").forEach(b => b.onclick = () => { if (b.dataset.k !== "y") { shake(b); say(L("Look at the table: where are both of them?", "Mira la tabla: ¿dónde están las dos?"), "bad"); return; }
      st.cmp = true; gain(20, b); homesHome(); });
  }
  function openHome(id) {
    const h = HOMES().find(x => x.id === id); mark("homes"); clearKeys(); const stage = st.homes[id] || 0;
    if (stage === 2) { say(L(`This is a ${h.name.toLowerCase()}. Spotted!`, `Esto es: ${h.name.toLowerCase()}. ¡Encontrado!`), "good"); return homesHome(); }
    const ask = stage === 0 ? [L("Whose home is this?", "¿De quién es esta casa?"), WHO(), h.who] : [L(`Where is this ${h.name.toLowerCase()}?`, `¿Dónde está? (${h.name.toLowerCase()})`), WHERE(), h.where];
    say(ask[0]);
    panel.innerHTML = `<h3>🔍 ${stage === 0 ? L("Whose home?", "¿De quién?") : esc(h.name)}</h3><img class="rv-photo" src="photos/${id}.jpg" alt="${L("Photo of an animal home", "Foto de una casa de animal")}">
      <p><b>${esc(ask[0])}</b></p><div class="rv-choices">${shuffle(Object.entries(ask[1])).map(([k, v]) => `<button type="button" data-k="${k}"><span>${v[0]}</span>${esc(v[1])}</button>`).join("")}</div>`;
    panel.querySelectorAll(".rv-choices button").forEach(b => b.onclick = () => {
      if (b.dataset.k !== ask[2]) { shake(b); say(stage === 0 ? L("Look closely at the photo. What is it made of?", "Mira bien la foto. ¿De qué está hecha?") : L("Is it in a tree, near the ground, or dug into the earth?", "¿Está en un árbol, cerca del suelo o excavada en la tierra?"), "bad"); return; }
      b.classList.add("yes"); st.homes[id] = stage + 1; gain(10, b);
      if (stage === 0) { say(L(`Yes! A ${WHO()[h.who][1].toLowerCase()} lives in a ${h.name.toLowerCase()}.`, `¡Sí! Aquí vive: ${WHO()[h.who][1].toLowerCase()}.`), "good"); setTimeout(() => openHome(id), 900); }
      else { scene && (scene.setDone(id), scene.flash(id)); setTimeout(homesHome, 900); }
    });
  }

  /* ---------------- 3 Nest Builder ---------------- */
  function buildHome() {
    mark("build"); clearKeys(); const R = RECIPE();
    const count = k => st.nest[k] || 0, total = R.reduce((s, r) => s + count(r[0]), 0), ready = R.every(r => count(r[0]) === r[3]);
    say(st.nestDone ? L("Your nest is warm and strong. The eggs are safe!", "Tu nido es cálido y fuerte. ¡Los huevos están a salvo!") : L("Build a model nest! Follow the recipe card. Tap each material the right number of times.", "¡Construye un nido! Sigue la receta. Toca cada material las veces justas."));
    panel.innerHTML = `<h3>🐣 ${L("Nest Builder", "Constructor de nidos")}</h3>
      <div class="rv-recipe">${R.map(r => `<div class="${count(r[0]) === r[3] ? "ok" : ""}"><span>${r[1]}</span>${esc(r[2])}<b>${count(r[0])} / ${r[3]}</b></div>`).join("")}</div>
      ${st.nestDone ? "" : `<div class="rv-mats">${shuffle([...R.map(r => [r[0], r[1], r[2]]), ...BAD().map(b => [b[0], b[1], b[2]])]).map(([k, e, l]) => `<button type="button" data-k="${k}"><span>${e}</span>${esc(l)}</button>`).join("")}</div>
      <button type="button" class="rv-link" id="redo">↻ ${L("Start again", "Empezar otra vez")}</button>`}
      ${ready && !st.nestDone ? `<div class="rv-q"><p><b>${L("How many pieces in your nest altogether?", "¿Cuántas piezas tiene tu nido en total?")}</b> 4 + 3 + 2 + 1</p></div>` : ""}`;
    if (st.nestDone) return;
    panel.querySelectorAll(".rv-mats button").forEach(b => b.onclick = () => {
      const k = b.dataset.k, bad = BAD().find(x => x[0] === k), r = R.find(x => x[0] === k);
      if (bad) { shake(b); say(bad[3], "bad"); return; }
      if (count(k) >= r[3]) { shake(b); say(L(`You already have ${r[3]} ${r[2].toLowerCase()}. Check the card!`, `Ya tienes ${r[3]}. ¡Mira la receta!`), "bad"); return; }
      st.nest[k] = count(k) + 1; save(); scene && scene.addNestPart(k); const c = atEl(b); burst(c.x, c.y, r[1], 5); buildHome();
    });
    q("#redo").onclick = () => { st.nest = {}; save(); scene && scene.clearNest(); buildHome(); };
    if (ready) numPad(10, () => { st.nestDone = true; scene && (scene.showEggs(), scene.setDone("build"), scene.flash("build")); gain(30, panel);
      say(L("10 pieces! A bird lays its eggs in your nest. A home gives shelter and keeps babies safe.", "¡10 piezas! Un pájaro pone sus huevos en tu nido. Un hogar da refugio y protege a las crías."), "good"); setTimeout(buildHome, 1500); },
      L("Add them up: 4 + 3 is 7, then + 2, then + 1.", "Súmalas: 4 + 3 son 7, luego + 2 y + 1."));
  }

  /* ---------------- 4 Woodlouse Lab ---------------- */
  let labIv = 0;
  function labHome() {
    mark("lab"); clearKeys(); clearInterval(labIv);
    const lab = st.lab || {};
    if (!lab.pred) {
      say(L("Woodlice live under logs. Which side will they choose? Make a prediction!", "Las cochinillas viven bajo troncos. ¿Qué lado elegirán? ¡Haz una predicción!"));
      panel.innerHTML = `<h3>🔬 ${L("Woodlouse Lab", "Laboratorio de cochinillas")}</h3><img class="rv-photo" src="photos/woodlouse.jpg" alt="${L("A real woodlouse", "Una cochinilla real")}">
        <p><b>${L("Prediction: where will most woodlice go?", "Predicción: ¿adónde irán la mayoría?")}</b></p>
        <div class="rv-choices">${shuffle([["damp", "💧🌑", L("Damp and dark", "Húmedo y oscuro")], ["dry", "☀️🏜️", L("Dry and bright", "Seco y luminoso")]]).map(([k, e, l]) => `<button type="button" data-k="${k}"><span>${e}</span>${esc(l)}</button>`).join("")}</div>`;
      panel.querySelectorAll(".rv-choices button").forEach(b => b.onclick = () => { st.lab = { pred: b.dataset.k }; save(); gain(5, b); labHome(); });
      return;
    }
    panel.innerHTML = `<h3>🔬 ${L("Choice chamber", "Cámara de elección")}</h3>
      <div class="rv-tray"><canvas id="tray" width="440" height="260" aria-label="${L("Tray with a damp dark side and a dry bright side", "Bandeja con un lado húmedo y oscuro y otro seco y luminoso")}"></canvas>
        <span class="rv-l">💧🌑 ${L("damp + dark", "húmedo + oscuro")}</span><span class="rv-r">☀️🏜️ ${L("dry + bright", "seco + luminoso")}</span></div>
      <div id="labctl"></div>`;
    const cv = q("#tray"), g = cv.getContext("2d"), img = new Image(); img.src = "photos/woodlouse.jpg";
    let bugs = lab.bugs || Array.from({ length: 10 }, (_, i) => ({ x: 200 + Math.random() * 40, y: 40 + i * 20, a: Math.random() * 6.28, c: false }));
    const draw = () => { g.fillStyle = "#4a3a2a"; g.fillRect(0, 0, 220, 260); g.fillStyle = "#f2dc9a"; g.fillRect(220, 0, 220, 260);
      g.fillStyle = "rgba(120,180,220,.25)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(20 + (i * 53) % 190, 20 + (i * 97) % 220, 8, 0, 7); g.fill(); }
      g.strokeStyle = "#fff"; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(220, 0); g.lineTo(220, 260); g.stroke(); g.setLineDash([]);
      bugs.forEach(b => { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = "#8a8f98"; g.beginPath(); g.ellipse(0, 0, 11, 7, 0, 0, 7); g.fill(); g.strokeStyle = "#5b606a"; g.lineWidth = 1.5;
        for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 3.5, -6.5); g.lineTo(k * 3.5, 6.5); g.stroke(); } g.restore();
        if (b.c) { g.fillStyle = "#2bb673"; g.beginPath(); g.arc(b.x, b.y - 12, 7, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText("✓", b.x, b.y - 8.5); } }); };
    draw();
    const ctl = q("#labctl");
    if (!lab.ran) {
      ctl.innerHTML = `<button type="button" class="btn rv-wide" id="go">🐛 ${L("Release the woodlice!", "¡Suelta las cochinillas!")}</button><p class="rv-small" id="tleft"></p>`;
      say(L("Release them and watch for 15 seconds.", "Suéltalas y observa 15 segundos."));
      q("#go").onclick = () => { q("#go").disabled = true; const t0 = Date.now();
        labIv = setInterval(() => { const el = (Date.now() - t0) / 1000;
          bugs.forEach((b, i) => { const pull = b.x > 220 ? -.6 : (i === 7 ? .5 : -.15); b.a += (Math.random() - .5) * .7; b.x += Math.cos(b.a) * 2.2 + pull * 1.6; b.y += Math.sin(b.a) * 2.2;
            b.x = Math.max(12, Math.min(428, b.x)); b.y = Math.max(12, Math.min(248, b.y)); if (i === 7 && b.x < 240) b.x += 4; });
          draw(); const tl = q("#tleft"); if (tl) tl.textContent = Math.max(0, 15 - Math.floor(el)) + " s";
          if (el >= 15) { clearInterval(labIv); st.lab = { ...st.lab, ran: true, bugs }; save(); labHome(); } }, 60); };
      return;
    }
    const left = bugs.filter(b => b.x < 220).length;
    if (!lab.counted) {
      say(L("Tap each woodlouse on the DAMP, DARK side to count it.", "Toca cada cochinilla del lado HÚMEDO y OSCURO para contarla."));
      ctl.innerHTML = `<p class="rv-big">${L("Counted:", "Contadas:")} <b id="cnt">${bugs.filter(b => b.c).length}</b></p>`;
      cv.style.cursor = "pointer";
      cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
        const b = bugs.find(b2 => Math.hypot(b2.x - x, b2.y - y) < 16); if (!b) return;
        if (b.x > 220) { shake(cv); say(L("That one is on the dry side. Only count the damp side!", "¡Esa está en el lado seco! Cuenta solo el lado húmedo."), "bad"); return; }
        if (!b.c) { b.c = true; draw(); q("#cnt").textContent = bugs.filter(b2 => b2.c).length; if (bugs.filter(b2 => b2.c).length === left) { st.lab = { ...st.lab, counted: left, bugs }; gain(15, cv); setTimeout(labHome, 600); } } };
      ctl.insertAdjacentHTML("beforeend", `<button type="button" class="rv-link" id="kb">⌨️ ${L("Count with the keyboard instead", "Contar con el teclado")}</button>`);
      q("#kb").onclick = () => { ctl.innerHTML = `<p><b>${L("How many on the damp, dark side?", "¿Cuántas en el lado húmedo y oscuro?")}</b></p>`; numPad(left, () => { st.lab = { ...st.lab, counted: left, bugs }; gain(15, cv); labHome(); }, L("Count again slowly, one by one.", "Cuenta otra vez despacio, una a una.")); };
      return;
    }
    if (!lab.concl) {
      const right = 10 - lab.counted;
      ctl.innerHTML = `<div class="rv-tally"><div>💧🌑 <b>${lab.counted}</b> ${"🐛".repeat(lab.counted)}</div><div>☀️🏜️ <b>${right}</b> ${"🐛".repeat(right)}</div></div>
        <p class="rv-small">${lab.pred === "damp" ? L("Your prediction was right!", "¡Tu predicción fue correcta!") : L("Your prediction was different. That is OK: scientists test to find out!", "Tu predicción fue distinta. ¡No pasa nada: los científicos prueban para saberlo!")}</p>
        <div class="rv-q"><p><b>${L("What do woodlice need?", "¿Qué necesitan las cochinillas?")}</b></p><div class="rv-choices" id="lc">${shuffle([["y", L("Damp, dark places, like under a log", "Lugares húmedos y oscuros, como bajo un tronco")], ["n1", L("Hot, sunny places, like a beach", "Lugares cálidos y soleados, como una playa")], ["n2", L("Nothing at all, they never move", "Nada, nunca se mueven")]]).map(([k, l]) => `<button type="button" data-k="${k}">${esc(l)}</button>`).join("")}</div></div>`;
      say(L("Look at your results. Most went to one side. Why?", "Mira tus resultados. La mayoría fue a un lado. ¿Por qué?"));
      ctl.querySelectorAll("#lc button").forEach(b => b.onclick = () => { if (b.dataset.k !== "y") { shake(b); say(L("Which side had more woodlice?", "¿Qué lado tenía más cochinillas?"), "bad"); return; }
        st.lab = { ...st.lab, concl: true }; gain(25, b); scene && (scene.setDone("lab"), scene.flash("lab")); say(L("Yes! Woodlice dry out in the sun. Their home must be damp and dark.", "¡Sí! Las cochinillas se secan al sol. Su casa debe ser húmeda y oscura."), "good"); labHome(); });
      return;
    }
    ctl.innerHTML = `<p class="rv-good">✅ ${L(`${lab.counted} of 10 chose damp and dark. Woodlice need damp, dark homes.`, `${lab.counted} de 10 eligieron húmedo y oscuro. Las cochinillas necesitan casas húmedas y oscuras.`)}</p><button type="button" class="rv-link" id="again">↻ ${L("Run the test again", "Repetir la prueba")}</button>`;
    q("#again").onclick = () => { st.lab = { pred: lab.pred }; save(); labHome(); };
  }

  /* ---------------- routing ---------------- */
  const DEP = { food: 1, water: 1, wood: 1 };
  const open = id => { if (id === "fuel") return fuelQuiz(false); if (id === "garage") return garage(); if (typingNum && !DEP[id]) return;
    if (DEP[id]) return openDepot(id); if (ANIMALS().some(a => a.id === id)) return openAnimal(id); if (HOMES().some(h => h.id === id)) return openHome(id);
    if (id === "build") return buildHome(); if (id === "lab") return labHome(); };
  q(".rv-go").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; clearKeys(); const g = b.dataset.go;
    if (g === "needs") needsHome(); if (g === "homes") homesHome(); if (g === "build") { scene && scene.teleport("build"); buildHome(); } if (g === "lab") { scene && scene.teleport("lab"); labHome(); }
    if (g === "fuel") fuelQuiz(false); if (g === "garage") { scene && scene.teleport("garage"); garage(); } });

  /* ---------------- mount ---------------- */
  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, v]) => `${esc(k)}: ${esc(v.author)} (<a href="${esc(v.page)}" target="_blank" rel="noopener">${esc(v.license)}</a>)`).join(" · ") + L(" · 3D models: Kenney (CC0)", " · Modelos 3D: Kenney (CC0)"); }).catch(() => {});
  q("#bonus").append(mysteryCard({ lang: getLang(), exclude: [], questions: [
    { q: L("What do ALL animals need?", "¿Qué necesitan TODOS los animales?"), options: [L("Food and water", "Comida y agua"), L("Toys and games", "Juguetes y juegos"), L("Shoes and hats", "Zapatos y gorros")], answer: 0, hook: L("Plus air and shelter!", "¡Y también aire y refugio!") },
    { q: L("Which animal lives in a burrow?", "¿Qué animal vive en una madriguera?"), options: [L("Rabbit", "Conejo"), L("Spider", "Araña"), L("Bird", "Pájaro")], answer: 0, hook: L("Rabbits dig burrows under the ground.", "Los conejos excavan madrigueras.") },
    { q: L("A spider's home is a...", "La casa de una araña es una..."), options: [L("Web", "Telaraña"), L("Den", "Guarida"), L("Nest", "Nido")], answer: 0, hook: L("Spiders spin silk webs.", "Las arañas tejen telarañas de seda.") },
    { q: L("Why do animals need shelter?", "¿Por qué necesitan refugio los animales?"), options: [L("To stay safe and warm", "Para estar a salvo y calientes"), L("To watch TV", "Para ver la tele"), L("To get wet", "Para mojarse")], answer: 0, hook: L("Homes protect from weather and predators.", "Las casas protegen del tiempo y de los depredadores.") },
    { q: L("Woodlice choose places that are...", "Las cochinillas eligen lugares..."), options: [L("Damp and dark", "Húmedos y oscuros"), L("Hot and sunny", "Cálidos y soleados"), L("Windy and high", "Ventosos y altos")], answer: 0, hook: L("They dry out in the sun.", "Se secan al sol.") },
    { q: "3 + 4 = ?", options: ["7", "6", "8"], answer: 0, hook: L("Count on from 3: 4, 5, 6, 7.", "Cuenta desde 3: 4, 5, 6, 7.") },
    { type: "match", topic: L("Animal homes", "Casas de animales"), q: L("Who lives in a {a}?", "¿Quién vive en {a}?"), pairs: [[L("nest", "un nido"), L("bird", "pájaro")], [L("burrow", "una madriguera"), L("rabbit", "conejo")], [L("den", "una guarida"), L("fox", "zorro")], [L("drey", "un nido de ardilla"), L("squirrel", "ardilla")]], hook: L("Every animal has its own kind of home.", "Cada animal tiene su tipo de casa.") },
  ], onFinish() { mark("bonus"); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  renderTop(); needsHome();
  say(L("Hello Ranger! Animals in the valley need help. Drive your truck to the red rings!", "¡Hola, guardabosques! Los animales del valle necesitan ayuda. ¡Conduce hasta los anillos rojos!"));
  let lastSave = 0;
  initScene(view, { reduced, frozen: () => typingNum || fqOpen, fuel: st.fuel, damage: st.damage,
    onCrash: (what, hit, dmg) => { renderGauges(); if (Date.now() - crashMsgT < 2500) return; crashMsgT = Date.now(); mark("crash");
      const thing = { tree: L("a tree", "un árbol"), rock: L("a rock", "una roca"), fence: L("the fence", "la valla"), wall: L("the garage wall", "la pared del taller") }[what] || what;
      say(dmg >= 60 ? L(`Bump! The engine is smoking (${Math.round(dmg)}% damage). Drive slowly to the Garage 🔧.`, `¡Golpe! El motor echa humo (${Math.round(dmg)}% de daños). Ve despacio al Taller 🔧.`)
        : L(`Ouch, you hit ${thing}! Slow down and steer around it. Damage ${Math.round(dmg)}%.`, `¡Ay, chocaste con ${thing}! Frena y esquívalo. Daños ${Math.round(dmg)}%.`), "bad"); },
    onEmpty: () => { renderGauges(); fuelQuiz(true); },
    onSplash: () => { mark("water"); },
    onRepaired: () => { renderGauges(); gain(5, view); say(L("All fixed! Drive safely, Ranger.", "¡Arreglado! Conduce con cuidado, guardabosques."), "good"); },
    labels: { garage: L("Garage", "Taller"), fuel: L("Fuel quiz", "Gasolina"), food: L("Food", "Comida"), water: L("Water", "Agua"), wood: L("Wood", "Madera"), build: L("Nest Builder", "Constructor"), lab: L("Woodlouse Lab", "Laboratorio") },
    onNear: id => open(id),
    onRing: i => { if (!st.rings.includes(i)) { st.rings.push(i); gain(5, view); say(L(`Turbo ring! ${st.rings.length} of 8.`, `¡Anillo turbo! ${st.rings.length} de 8.`), "good"); } },
    onTick: s => { if (Date.now() - lastSave > 3000) { lastSave = Date.now(); st.fuel = Math.round(s.fuel * 10) / 10; st.damage = Math.round(s.damage); renderGauges(); save();
        if (s.fuel < 20 && !s.warned) { s.warned = true; say(L("Fuel is low! Answer a Fuel quiz ⛽ or finish a mission to fill up.", "¡Queda poca gasolina! Haz un quiz de gasolina ⛽ o termina una misión."), "bad"); } if (s.fuel > 30) s.warned = false; }
      const k0 = Math.abs(s.speed) * 3.6 * .8, k = Math.round(US() ? k0 / 1.609 : k0); const el = q("#kmh"); if (el && el.textContent !== String(k)) el.textContent = k; const bo = q("#boost"); if (bo) bo.style.width = (s.boost > 0 ? 100 : Math.max(0, (1.5 + s.boost) / 1.5 * 100)) + "%"; },
  }).then(s => { scene = s;
    if (!s) { view.classList.add("rv-nogl"); view.insertAdjacentHTML("beforeend", `<div class="rv-nogl-msg">🚚 ${L("Use the mission buttons on the right to play.", "Usa los botones de misión de la derecha para jugar.")}</div>`); return; }
    s.restoreRings(st.rings); ANIMALS().forEach(a => st.fed[a.id] && s.setDone(a.id)); HOMES().forEach(h => st.homes[h.id] === 2 && s.setDone(h.id));
    Object.entries(st.nest).forEach(([k, n]) => { for (let i = 0; i < n; i++) s.addNestPart(k); }); if (st.nestDone) { s.showEggs(); s.setDone("build"); } if (done.lab()) s.setDone("lab");
    renderGauges(); if (s.state.fuel <= 0) fuelQuiz(true); window.__rv = { st, scene: s, fuelQuiz, garage };
  });
}
