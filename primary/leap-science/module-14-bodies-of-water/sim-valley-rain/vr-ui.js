/* Valley Rain - make rain and follow it, move the mountain, run the water cycle, model your own water. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene, lakeOf } from "./vr-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const MISSIONS = () => [["shed", "🌧️", L("Follow the rain", "Sigue la lluvia")], ["move", "⛰️", L("Move the mountain", "Mueve la montaña")], ["cycle", "🔁", L("Water cycle", "Ciclo del agua")], ["home", "🏡", L("My water", "Mi agua")]];
const RANKS = () => [[0, L("Raindrop", "Gotita")], [50, L("Stream Scout", "Explorador de arroyos")], [130, L("River Guide", "Guía del río")], [210, L("Valley Keeper", "Guardián del valle")]];
const LAKES = () => [L("Blue lake", "Lago azul"), L("Orange lake", "Lago naranja")];
const SPOTS = [[2, 3], [18, 6], [8, 2], [12, 11]];
const STEPS = () => [["☀️", L("Evaporation", "Evaporación"), L("The Sun warms the lake. Water rises as vapour.", "El Sol calienta el lago. El agua sube como vapor.")], ["☁️", L("Condensation", "Condensación"), L("High up it cools into tiny drops: a cloud.", "Arriba se enfría en gotitas: una nube.")], ["🌧️", L("Precipitation", "Precipitación"), L("Drops get heavy and fall as rain or snow.", "Las gotas pesan y caen como lluvia o nieve.")], ["🏞️", L("Collection", "Acumulación"), L("Water runs downhill into rivers, lakes and seas.", "El agua baja a ríos, lagos y mares.")]];
const BODIES = () => [["pond", "🐸", L("Pond", "Estanque"), L("small, still water", "agua quieta y pequeña")], ["lake", "🛶", L("Lake", "Lago"), L("big water with land all round", "agua grande rodeada de tierra")], ["river", "🏞️", L("River", "Río"), L("water that flows along", "agua que corre")], ["ocean", "🌊", L("Ocean", "Océano"), L("huge salty water", "agua salada enorme")]];
const THINGS = () => [["house", "🏠", L("Home", "Casa")], ["tree", "🌳", L("Tree", "Árbol")], ["duck", "🦆", L("Duck", "Pato")], ["boat", "⛵", L("Boat", "Barco")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "shed"; st.sp ??= 0; st.pick ??= null; st.ridge ??= 10; st.mStep ??= 0; st.stage ??= 0; st.cq ??= 0; st.order ??= []; st.body ??= "pond"; st.seenB ??= {}; st.bq ??= 0; st.things ??= [];
  const root = document.createElement("div"); root.className = "vr";
  root.innerHTML = `
    <div class="vr-top"><div class="vr-rank"><span aria-hidden="true">🌧️</span><div><b id="rname"></b><div class="vr-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="vr-jobs vr-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="vr-game">
      <div><div class="vr-view" id="view"><div class="vr-badge" id="badge"></div></div></div>
      <div class="vr-side"><div class="vr-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="vr-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "vr-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "vr-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const choices = (arr, attr) => `<div class="vr-choices">${arr.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
  const on = (attr, fn) => panel.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => fn(b.dataset[attr], b));

  function world() {
    const m = st.m;
    const spots = m === "shed" && SPOTS[st.sp] ? [[...SPOTS[st.sp], "#e0342a"]] : m === "move" ? [[9, 7, "#e0342a"]] : [];
    scene?.set({ view: m === "home" ? "home" : m === "cycle" ? "cycle" : "land", ridge: m === "move" ? st.ridge : 10, colour: m === "move" || (m === "shed" && st.sp >= SPOTS.length), spots, stage: st.stage, body: st.body, things: st.things });
    q("#badge").textContent = m === "shed" ? "🔵 " + LAKES()[0] + " · 🟠 " + LAKES()[1] : m === "move" ? "🏠 " + L("Farm water goes to the", "El agua de la granja va al") + " " + LAKES()[lakeOf(9, 7, st.ridge)] : m === "cycle" ? (STEPS()[st.stage - 1] ? STEPS()[st.stage - 1][0] + " " + STEPS()[st.stage - 1][1] : "🏞️ " + L("A sunny day", "Un día de sol")) : "🏡 " + L("My model", "Mi maqueta") + ": " + BODIES().find(b => b[0] === st.body)[2];
  }
  const rainAt = (x, z, muddy) => { scene?.rain(x, z, muddy); sfx.play("click"); st.explored.rain = true; save(); };

  function render() {
    top(); const m = st.m;
    if (m === "shed") {
      const s = SPOTS[st.sp];
      let h = `<h3>🌧️ ${L("Follow the rain", "Sigue la lluvia")}</h3>`;
      if (s) h += `<p>${L("A raindrop will fall on the red flag. Predict: which lake will it reach?", "Caerá una gota en la bandera roja. Predice: ¿a qué lago llegará?")}</p>${st.pick == null ? choices(LAKES().map((n, i) => [i, `${i ? "🟠" : "🔵"} ${n}`]), "p") : `<p class="vr-got">${lakeOf(...s, 10) === st.pick ? "✅ " + L("You were right!", "¡Acertaste!") : "👀 " + L("Surprise! It ran to the other side of the mountain.", "¡Sorpresa! Fue al otro lado de la montaña.")}</p><button type="button" class="btn" id="next">➡️ ${L("Next raindrop", "Siguiente gota")}</button>`}<p>${st.sp + 1} / ${SPOTS.length}</p>`;
      else h += `<p class="vr-got">✅ ${L("All the land that drains into one lake is its watershed. The mountain ridge splits them.", "Toda la tierra que manda agua a un lago es su cuenca. La cresta de la montaña las separa.")}</p><p><b>${L("A farmer spills mud at the far right of the map. Which lake gets muddy?", "Un granjero derrama barro en la derecha del mapa. ¿Qué lago se ensucia?")}</b></p>${st.done.shed ? "" : choices(LAKES().map((n, i) => [i, `${i ? "🟠" : "🔵"} ${n}`]), "mud")}`;
      h += `<p><button type="button" class="btn btn--ghost" id="free">🌧️ ${L("Make it rain anywhere", "Haz llover donde sea")}</button></p><p class="vr-tip">👆 ${L("You can also tap the land.", "También puedes tocar el terreno.")}</p>`;
      panel.innerHTML = h;
      on("p", v => { st.pick = +v; st.explored.predict = true; rainAt(...s); gain(lakeOf(...s, 10) === +v ? 10 : 5); render(); });
      on("mud", (v, b) => { scene?.rain(18, 3, true); if (+v !== 1) return nope(b, L("Watch the muddy drop. Which way is downhill?", "Mira la gota de barro. ¿Hacia dónde baja?")); gain(5); doneM("shed", L("You mapped two watersheds.", "Has descubierto dos cuencas.")); });
      panel.querySelector("#next")?.addEventListener("click", () => { st.sp++; st.pick = null; scene?.clear(); world(); render(); save(); });
      panel.querySelector("#free").onclick = () => { for (let i = 0; i < 6; i++) rainAt(Math.floor(Math.random() * 21), Math.floor(Math.random() * 12)); };
    }
    if (m === "move") {
      const want = [1, 0][st.mStep];
      panel.innerHTML = `<h3>⛰️ ${L("Move the mountain", "Mueve la montaña")}</h3><p>${L("Mountains shape watersheds. The colours show which lake each bit of land drains into.", "Las montañas dan forma a las cuencas. Los colores muestran a qué lago va cada trozo.")}</p><label class="vr-dial">⛰️ ${L("Where is the mountain ridge?", "¿Dónde está la cresta?")}<input type="range" id="ridge" min="7" max="13" step="1" value="${st.ridge}"></label><p><button type="button" class="btn btn--ghost" id="pour">🌧️ ${L("Rain on the farm", "Llueve en la granja")}</button></p>${want != null ? `<p><b>${L("Send the farm's water to the", "Haz que el agua de la granja vaya al")} ${want ? "🟠" : "🔵"} ${LAKES()[want]}.</b></p><button type="button" class="btn" id="chk">✅ ${L("Test it", "Probar")}</button>` : `<p class="vr-got">✅ ${L("Move a ridge and the water takes a new path.", "Si cambia la cresta, el agua toma otro camino.")}</p>`}`;
      panel.querySelector("#ridge").oninput = e => { st.ridge = +e.target.value; st.explored.ridge = true; scene?.clear(); world(); save(); };
      panel.querySelector("#pour").onclick = () => rainAt(9, 7);
      panel.querySelector("#chk")?.addEventListener("click", () => { rainAt(9, 7); if (lakeOf(9, 7, st.ridge) !== want) return nope(null, L("Watch the drop, then move the ridge to the other side of the farm.", "Mira la gota y pasa la cresta al otro lado de la granja.")); st.mStep++; gain(10); render(); say(L("It worked!", "¡Funcionó!"), "good"); if (st.mStep >= 2) doneM("move", L("You changed a watershed.", "Has cambiado una cuenca.")); });
    }
    if (m === "cycle") {
      const S = STEPS(), now = S[st.stage - 1], mixed = [2, 0, 3, 1];
      const ring = `<div class="vr-ring">${S.map((s, i) => `<span class="${st.cq === 0 ? (i < st.stage ? "lit" : "") : st.order.includes(i) ? "lit" : ""}">${st.cq === 0 ? (i < st.stage ? s[0] + " " + s[1] : "❔") : st.order.includes(i) ? s[0] + " " + s[1] : "❔"}</span>`).join("<i>➡️</i>")}<i>↩️</i></div>`;
      let h = `<h3>🔁 ${L("The water cycle", "El ciclo del agua")}</h3>${ring}`;
      if (st.cq === 0) h += st.stage < 4 ? `${now ? `<p class="vr-got">${now[2]}</p>` : `<p>${L("Run the cycle one step at a time and watch the water travel.", "Haz el ciclo paso a paso y mira cómo viaja el agua.")}</p>`}<button type="button" class="btn" id="step">${S[st.stage][0]} ${[L("Turn up the Sun", "Calienta el Sol"), L("Cool the air", "Enfría el aire"), L("Blow and rain", "Sopla y que llueva"), L("Let it flow", "Deja que corra")][st.stage]}</button>` : `<p class="vr-got">${now[2]}</p><button type="button" class="btn" id="draw">✏️ ${L("Now draw the diagram from memory", "Ahora dibuja el esquema de memoria")}</button>`;
      else if (st.order.length < 4) h += `<p><b>${L("Fill the diagram: tap the steps in order, starting with the Sun.", "Completa el esquema: toca los pasos en orden, empezando por el Sol.")}</b></p>${choices(mixed.filter(i => !st.order.includes(i)).map(i => [i, `${S[i][0]} ${S[i][1]}`]), "o")}`;
      else h += `<p class="vr-got">✅ ${L("The same water goes round and round.", "La misma agua da vueltas una y otra vez.")}</p>`;
      panel.innerHTML = h;
      panel.querySelector("#step")?.addEventListener("click", () => { st.stage++; st.explored["c_" + st.stage] = true; sfx.play("click"); if (st.stage === 4) for (let i = 0; i < 8; i++) scene?.rain(2 + i * 2, 2 + i % 3); world(); render(); save(); });
      panel.querySelector("#draw")?.addEventListener("click", () => { st.cq = 1; st.stage = 0; world(); render(); save(); });
      on("o", (v, b) => { if (+v !== st.order.length) return nope(b, L("What happens to the water next?", "¿Qué le pasa al agua después?")); st.order.push(+v); st.stage = st.order.length; gain(5); world(); render(); if (st.order.length === 4) doneM("cycle", L("You drew the water cycle.", "Has dibujado el ciclo del agua.")); });
    }
    if (m === "home") {
      const B = BODIES(), seen = Object.keys(st.seenB).length, Q = [["river", L("Which one flows along?", "¿Cuál corre?")], ["ocean", L("Which one is huge and salty?", "¿Cuál es enorme y salada?")], ["lake", L("Which is big, with land all round?", "¿Cuál es grande y rodeada de tierra?")]][st.bq], b0 = B.find(x => x[0] === st.body);
      let h = `<h3>🏡 ${L("My water", "Mi agua")}</h3><p>${L("Which water is near where you live? Build a model of it. Visit all four first.", "¿Qué agua hay cerca de donde vives? Haz su maqueta. Visita primero las cuatro.")}</p><div class="vr-row">${B.map(x => `<button type="button" data-b="${x[0]}" aria-pressed="${st.body === x[0]}">${x[1]}<small>${x[2]}</small></button>`).join("")}</div><p class="vr-got">${b0[2]}: ${b0[3]}</p>`;
      if (seen >= 4 && Q) h += `<p><b>${Q[1]}</b></p>${choices(B.map(x => [x[0], `${x[1]} ${x[2]}`]), "a")}`;
      else if (!Q) h += `<p><b>${L("Now add 4 things to YOUR model.", "Ahora añade 4 cosas a TU maqueta.")}</b></p><div class="vr-row">${THINGS().map(x => `<button type="button" data-th="${x[0]}">${x[1]}<small>${x[2]}</small></button>`).join("")}</div><p>${Math.min(4, st.things.length)}/4 ${st.things.length ? `<button type="button" class="btn btn--ghost" id="undo">↩️</button>` : ""}</p>`;
      else h += `<p>${seen}/4</p>`;
      panel.innerHTML = h;
      on("b", v => { st.body = v; st.seenB[v] = true; st.explored["b_" + v] = true; sfx.play("click"); world(); render(); save(); });
      on("a", (v, b) => { if (v !== Q[0]) return nope(b, L("Read the words under each model.", "Lee lo que dice cada maqueta.")); st.bq++; gain(5); render(); });
      on("th", v => { if (st.things.length >= 6) return; st.things = [...st.things, v]; st.explored.model = true; sfx.play("click"); world(); render(); if (st.things.length >= 4) doneM("home", L("You built a model of a body of water.", "Has hecho la maqueta de una masa de agua.")); save(); });
      panel.querySelector("#undo")?.addEventListener("click", () => { st.things = st.things.slice(0, -1); world(); render(); save(); });
    }
  }
  function finish() {
    if (view.querySelector(".vr-fin")) return; const f = document.createElement("div"); f.className = "vr-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("The valley is yours!", "¡El valle es tuyo!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Water travels round and round, always downhill on land. Now do the quiz below!", "El agua viaja en círculo y en la tierra siempre baja. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; view.querySelector(".vr-fin")?.remove(); scene?.clear(); world(); render(); save();
    say({ shed: L("Predict first, then let it rain.", "Primero predice y luego que llueva."), move: L("Slide the mountain and watch the colours.", "Mueve la montaña y mira los colores."), cycle: L("Follow one drop all the way round.", "Sigue a una gota en toda su vuelta."), home: L("Build the water near your home.", "Construye el agua cerca de tu casa.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Gathering clouds…", "Juntando nubes…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); else scene.onTap((x, z) => { if (st.m === "shed" || st.m === "move") rainAt(x, z); }); window.__vr = { st, scene, go }; go(st.m); });
}
