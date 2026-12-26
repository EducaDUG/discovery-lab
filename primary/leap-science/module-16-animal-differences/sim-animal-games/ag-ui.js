/* Animal Games - characteristics, backbones, warm and cold blood, sorting. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene } from "./ag-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const A = () => ({ elephant: ["🐘", L("Elephant", "Elefante")], camel: ["🐫", L("Camel", "Camello")], rabbit: ["🐇", L("Rabbit", "Conejo")], fish: ["🐟", L("Fish", "Pez")], frog: ["🐸", L("Frog", "Rana")], snake: ["🐍", L("Snake", "Serpiente")], snail: ["🐌", L("Snail", "Caracol")], spider: ["🕷️", L("Spider", "Araña")], bird: ["🐦", L("Bird", "Ave")] });
const MISSIONS = () => [["games", "🏅", L("The games", "Las pruebas")], ["xray", "🦴", L("Backbones", "Columnas")], ["heat", "🌡️", L("Warm or cold", "Temperatura")], ["sort", "🧺", L("Sort them", "Clasifica")]];
const RANKS = () => [[0, L("New Coach", "Entrenador nuevo")], [50, L("Animal Spotter", "Observador")], [130, L("Classifier", "Clasificador")], [210, L("Animal Expert", "Experto en animales")]];
const EVENTS = () => [["strength", "🏋️", L("Strength: push the heavy crate. Who is the strongest?", "Fuerza: empuja la caja pesada. ¿Quién es el más fuerte?"), "elephant", ["elephant", "rabbit", "frog"], L("Strength means being able to push, pull or lift heavy things.", "Fuerza es poder empujar, tirar o levantar cosas pesadas.")], ["stamina", "🏜️", L("Stamina: a very long walk across the desert. Who can keep going?", "Resistencia: una caminata muy larga por el desierto. ¿Quién aguanta?"), "camel", ["snail", "camel", "frog"], L("Stamina means being able to keep going for a long time.", "Resistencia es poder seguir mucho tiempo.")], ["gentle", "🤲", L("Gentleness: a small child wants to hold a pet. Who is usually calm and soft to stroke?", "Docilidad: un niño quiere acariciar una mascota. ¿Cuál suele ser tranquila y suave?"), "rabbit", ["snake", "spider", "rabbit"], L("Gentle animals are calm. Always ask an adult first and be gentle too.", "Los animales dóciles son tranquilos. Pregunta antes a un adulto y sé cuidadoso.")]];
const SCAN = ["fish", "snail", "frog", "spider", "snake", "bird"], VERT = ["fish", "frog", "snake", "bird"];
const TEMP = ["bird", "snake", "rabbit", "frog", "elephant", "fish"], WARM = ["bird", "rabbit", "elephant"];
/* sorting: each round a new rule */
const ROUNDS = () => [[L("Which of these have a backbone? Choose them all.", "¿Cuáles tienen columna vertebral? Elígelos todos."), ["spider", "camel", "snail", "frog", "rabbit"], ["camel", "frog", "rabbit"]], [L("Which are invertebrates? Choose them all.", "¿Cuáles son invertebrados? Elígelos todos."), ["snail", "snake", "spider", "fish", "bird"], ["snail", "spider"]], [L("Which are warm-blooded? Choose them all.", "¿Cuáles son de sangre caliente? Elígelos todos."), ["frog", "elephant", "fish", "bird", "snake"], ["elephant", "bird"]]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "games"; st.ev ??= 0; st.sc ??= 0; st.ti ??= 0; st.rd ??= 0; st.pick ??= [];
  const root = document.createElement("div"); root.className = "ag";
  root.innerHTML = `
    <div class="ag-top"><div class="ag-rank"><span aria-hidden="true">🏅</span><div><b id="rname"></b><div class="ag-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="ag-jobs ag-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="ag-game">
      <div><div class="ag-view" id="view"><div class="ag-badge" id="badge"></div></div></div>
      <div class="ag-side"><div class="ag-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="ag-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, run = null, scanned = false;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "ag-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "ag-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const btn = (v, t, attr) => `<button type="button" data-${attr}="${v}">${t}</button>`;
  const on = (attr, fn) => panel.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => fn(b.dataset[attr], b));
  const label = n => `${A()[n][0]} ${A()[n][1]}`;

  function world() {
    const m = st.m; let o = { view: m, look: null, run: null, crate: false, hop: false };
    if (m === "games") { const e = EVENTS()[st.ev]; o.show = e ? (run ? [e[3]] : e[4]) : ["elephant", "camel", "rabbit"]; if (run) { o.run = run.k; o.crate = e[0] === "strength"; } o.badge = e ? `${e[1]} ${st.ev + 1} / 3` : "🏅"; }
    if (m === "xray") { const n = SCAN[st.sc]; o.show = n ? [n] : VERT; o.look = scanned || !n ? "xray" : null; o.badge = n ? "🦴 " + label(n) : "🦴"; }
    if (m === "heat") { const n = TEMP[st.ti]; o.show = n ? [n] : TEMP; o.look = scanned || !n ? "heat" : null; o.badge = n ? "🌡️ " + label(n) : "🌡️"; }
    if (m === "sort") { const r = ROUNDS()[st.rd]; o.show = r ? r[1] : ["fish", "frog", "snail", "spider", "bird", "rabbit"]; o.hop = !r; o.badge = "🧺 " + Math.min(st.rd + 1, 3) + " / 3"; }
    scene?.set(o); q("#badge").textContent = o.badge;
  }
  /* the winning animal does its event */
  const timer = setInterval(() => { if (!run) return; run.k = Math.min(1, run.k + (reduced() ? .1 : .025)); scene?.set({ run: run.k }); if (run.k >= 1) { const msg = run.msg; run = null; st.ev++; world(); render(); save(); say("✅ " + msg, "good"); if (st.ev >= 3) doneM("games", L("Different animals have different strengths.", "Cada animal destaca en algo distinto.")); } }, 60);

  function render() {
    top(); const m = st.m;
    if (m === "games") {
      const e = EVENTS()[st.ev];
      panel.innerHTML = e ? `<h3>${e[1]} ${L("The animal games", "Las pruebas animales")}</h3><p><b>${e[2]}</b></p><div class="ag-choices">${e[4].map(n => btn(n, label(n), "a")).join("")}</div>` : `<h3>🏅 ${L("Prizes given!", "¡Premios entregados!")}</h3><p class="ag-got">🐘 ${L("strength", "fuerza")} · 🐫 ${L("stamina", "resistencia")} · 🐇 ${L("gentleness", "docilidad")}</p>`;
      on("a", (v, b) => { if (run) return; if (v !== e[3]) return nope(b, e[5]); st.explored[e[0]] = true; gain(8); run = { k: 0, msg: e[5] }; world(); panel.querySelectorAll("[data-a]").forEach(x => x.disabled = true); });
    }
    if (m === "xray" || m === "heat") {
      const x = m === "xray", list = x ? SCAN : TEMP, i = x ? st.sc : st.ti, n = list[i];
      const title = x ? "🦴 " + L("X-ray booth", "Cabina de rayos X") : "🌡️ " + L("Heat camera", "Cámara de calor");
      if (!n) panel.innerHTML = `<h3>${title}</h3><p class="ag-got">✅ ${x ? L("Vertebrates have a backbone: fish, frog, snake, bird. Invertebrates have none: snail, spider.", "Los vertebrados tienen columna: pez, rana, serpiente, ave. Los invertebrados no: caracol, araña.") : L("Warm-blooded animals keep their bodies warm by themselves. Cold-blooded animals change temperature with their surroundings.", "Los de sangre caliente mantienen su calor solos. Los de sangre fría cambian de temperatura con el ambiente.")}</p>`;
      else panel.innerHTML = `<h3>${title}</h3><p class="ag-big">${label(n)}</p>` + (!scanned ? `<p><b>${x ? L("Predict: will the X-ray show a backbone?", "Predice: ¿los rayos X mostrarán una columna?") : L("It is a cold day. Predict: will its body stay warm?", "Hace frío. Predice: ¿su cuerpo seguirá caliente?")}</b></p><div class="ag-row">${btn("y", "👍 " + L("Yes", "Sí"), "g")}${btn("n", "👎 " + L("No", "No"), "g")}</div>` : `<p>${x ? L("Look at the scan. What is it?", "Mira la imagen. ¿Qué es?") : L("Orange is warm. Blue is as cold as the air. What is it?", "Naranja es caliente. Azul está tan frío como el aire. ¿Qué es?")}</p><div class="ag-choices">${x ? btn("v", "🦴 " + L("Vertebrate (backbone)", "Vertebrado (con columna)"), "k") + btn("i", "🐌 " + L("Invertebrate (no backbone)", "Invertebrado (sin columna)"), "k") : btn("v", "🔥 " + L("Warm-blooded", "Sangre caliente"), "k") + btn("i", "❄️ " + L("Cold-blooded", "Sangre fría"), "k")}</div>`) + `<p>${i + 1} / ${list.length}</p>`;
      on("g", () => { scanned = true; sfx.play("click"); world(); render(); });
      on("k", (v, b) => { const yes = (x ? VERT : WARM).includes(n); if ((v === "v") !== yes) return nope(b, x ? L("Look for the row of white bones along the back.", "Busca la fila de huesos blancos en la espalda.") : L("Check the colour on the heat camera.", "Fíjate en el color de la cámara.")); scanned = false; if (x) st.sc++; else st.ti++; st.explored[(x ? "x_" : "t_") + n] = true; gain(5); world(); render(); if ((x ? st.sc : st.ti) >= list.length) doneM(m, x ? L("You found who has a backbone.", "Has descubierto quién tiene columna.") : L("You sorted warm from cold.", "Has distinguido sangre caliente y fría.")); });
    }
    if (m === "sort") {
      const r = ROUNDS()[st.rd];
      panel.innerHTML = r ? `<h3>🧺 ${L("Sort them", "Clasifícalos")}</h3><p><b>${r[0]}</b></p><div class="ag-row">${r[1].map(n => `<button type="button" data-p="${n}" aria-pressed="${st.pick.includes(n)}">${label(n)}</button>`).join("")}</div><p><button type="button" class="btn" id="chk">✔️ ${L("Check my group", "Comprobar mi grupo")}</button></p>` : `<h3>🧺 ${L("All sorted!", "¡Todo clasificado!")}</h3><p class="ag-got">✅ ${L("Scientists put animals into groups by the features they share.", "Los científicos agrupan los animales por los rasgos que comparten.")}</p>`;
      on("p", v => { st.pick = st.pick.includes(v) ? st.pick.filter(x => x !== v) : [...st.pick, v]; sfx.play("click"); render(); save(); });
      panel.querySelector("#chk")?.addEventListener("click", () => { const miss = r[2].filter(n => !st.pick.includes(n)).length, extra = st.pick.filter(n => !r[2].includes(n)).length; if (miss || extra) return nope(null, L(`${miss} still missing, ${extra} that do not belong.`, `Faltan ${miss} y sobran ${extra}.`)); st.pick = []; st.rd++; st.explored["s" + st.rd] = true; gain(10); world(); render(); if (st.rd >= 3) doneM("sort", L("You classified animals three ways.", "Has clasificado animales de tres formas.")); });
    }
  }
  function finish() {
    if (view.querySelector(".ag-fin")) return; const f = document.createElement("div"); f.className = "ag-fin";
    f.innerHTML = `<div><span>🏆</span><h3>${L("The games are complete!", "¡Pruebas completadas!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("You can tell animals apart by their features. Now do the quiz below!", "Sabes distinguir animales por sus rasgos. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; scanned = false; run = null; view.querySelector(".ag-fin")?.remove(); world(); render(); save();
    say({ games: L("Who will win each prize?", "¿Quién ganará cada premio?"), xray: L("Look inside. Is there a backbone?", "Mira dentro. ¿Hay columna?"), heat: L("Who stays warm on a cold day?", "¿Quién sigue caliente un día frío?"), sort: L("Make the group, then check it.", "Forma el grupo y compruébalo.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Opening the games…", "Abriendo las pruebas…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); window.__ag = { st, scene, go }; go(st.m); });
}
