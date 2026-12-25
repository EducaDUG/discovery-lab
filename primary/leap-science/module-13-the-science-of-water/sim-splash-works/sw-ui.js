/* Splash Works - find Earth's water, freeze and boil it, pour and measure it, chart it and save it. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { fmtTemp } from "../../../../engine/locale.js?v=4";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene, JARS } from "./sw-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const MISSIONS = () => [["drops", "🌍", L("Where is it?", "¿Dónde está?")], ["states", "🧊", L("Ice, water, gas", "Hielo, agua, gas")], ["pour", "💦", L("Pour & measure", "Vierte y mide")], ["save", "📊", L("Chart & save", "Gráfica y ahorro")]];
const RANKS = () => [[0, L("Drip Helper", "Ayudante gota")], [50, L("Puddle Pro", "Experto en charcos")], [130, L("River Ranger", "Guarda del río")], [210, L("Water Wizard", "Mago del agua")]];
const PLACES = () => [["🌊", L("Ocean", "Océano"), "salt"], ["🧊", L("Ice caps", "Casquetes de hielo"), "fresh"], ["🏞️", L("River", "Río"), "fresh"], ["🚰", L("Underground", "Bajo tierra"), "fresh"], ["🌅", L("Sea", "Mar"), "salt"], ["🌧️", L("Rain", "Lluvia"), "fresh"]];
const NAMES = () => [L("Tall jar", "Tarro alto"), L("Wide bowl", "Cuenco ancho"), L("Round pot", "Bote redondo")];
const USES = () => [["🛁", L("Bath", "Bañera"), 8], ["🚿", L("Short shower", "Ducha corta"), 4], ["🚽", L("A flush", "Una cisterna"), 1], ["🚰", L("Tap left on", "Grifo abierto"), 2]];
const TIPS = () => [["🚿", L("Take a short shower", "Ducharme rápido"), 1], ["🚰", L("Turn the tap off to brush", "Cerrar el grifo al cepillarme"), 1], ["🔧", L("Tell a grown-up about drips", "Avisar de los goteos"), 1], ["🌱", L("Water plants with rain", "Regar con agua de lluvia"), 1], ["💦", L("Leave the hose running", "Dejar la manguera abierta"), 0], ["🛁", L("Fill the bath to the top", "Llenar la bañera hasta arriba"), 0]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "drops"; st.dStep ??= 0; st.guess ??= 50; st.pl ??= 0; st.temp ??= 1; st.tStep ??= 0; st.lv ??= [0, 0, 0]; st.jar ??= 0; st.pStep ??= 0; st.full ??= {}; st.bk ??= [0, 0, 0, 0]; st.sStep ??= 0; st.tips ??= [];
  const root = document.createElement("div"); root.className = "sw";
  root.innerHTML = `
    <div class="sw-top"><div class="sw-rank"><span aria-hidden="true">💧</span><div><b id="rname"></b><div class="sw-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="sw-jobs sw-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="sw-game">
      <div><div class="sw-view" id="view"><div class="sw-badge" id="badge"></div></div></div>
      <div class="sw-side"><div class="sw-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="sw-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, pouring = false, pourT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "sw-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "sw-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const choices = (arr, attr) => `<div class="sw-choices">${arr.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
  const on = (attr, fn) => panel.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => fn(b.dataset[attr], b));
  const cups = n => `${n} ${n === 1 ? L("cup", "taza") : L("cups", "tazas")}`;

  function world() {
    const m = st.m; let badge = "";
    const colours = m === "drops" && st.dStep > 0 ? Array.from({ length: 100 }, (_, i) => i < 97 ? "salt" : i < 99 ? "ice" : "fresh") : m === "drops" ? Array.from({ length: 100 }, (_, i) => i >= 100 - st.guess ? "fresh" : "salt") : [];
    if (m === "drops") badge = st.dStep > 0 ? L("All Earth's water as 100 drops", "Toda el agua de la Tierra en 100 gotas") : `${L("My guess: fresh drops", "Mi idea: gotas dulces")} ${st.guess}/100`;
    if (m === "states") badge = `🌡️ ${[L("Freezer", "Congelador") + " " + fmtTemp(-10), L("Room", "Habitación") + " " + fmtTemp(20), L("Boiling", "Hirviendo") + " " + fmtTemp(100)][st.temp]}`;
    if (m === "pour") badge = `💦 ${NAMES()[st.jar]}: ${cups(st.lv[st.jar])}`;
    if (m === "save") badge = "📊 " + USES().map((u, i) => `${u[0]} ${st.bk[i]}`).join("  ");
    q("#badge").textContent = badge;
    scene?.set({ view: m, colours, temp: st.temp, jar: st.jar, levels: st.lv, buckets: st.bk, pouring: m === "pour" && pouring });
  }
  /* pouring: one cup every half second while held; a single tap pours one cup */
  function cup() { const max = JARS[st.jar][2]; if (st.lv[st.jar] >= max) { stop(); say(L("Full to the top!", "¡Lleno hasta arriba!"), "good"); return; } st.lv[st.jar]++; sfx.play("click"); if (st.lv[st.jar] === max) { st.full[st.jar] = max; st.explored.measure = true; } world(); render(); save(); }
  function stop() { clearInterval(pourT); if (!pouring) return; pouring = false; world(); }
  function start() { if (pouring || st.m !== "pour") return; pouring = true; cup(); if (pouring) { world(); pourT = setInterval(cup, 550); } }
  addEventListener("pointerup", stop); addEventListener("pointercancel", stop); addEventListener("blur", stop);

  function render() {
    top(); const m = st.m;
    if (m === "drops") {
      const P = PLACES(), p = P[st.pl];
      let h = `<h3>🌍 ${L("Where is Earth's water?", "¿Dónde está el agua?")}</h3>`;
      if (st.dStep === 0) h += `<p>${L("Pretend ALL the water on Earth is 100 drops. How many are fresh (not salty)? Make a guess.", "Imagina que TODA el agua de la Tierra son 100 gotas. ¿Cuántas son dulces (no saladas)? Adivina.")}</p><label class="sw-dial">🟢 ${st.guess}<input type="range" id="guess" min="0" max="100" value="${st.guess}"></label><button type="button" class="btn" id="rev">🔍 ${L("Show me", "Muéstrame")}</button>`;
      else if (p) h += `<p class="sw-got">🔵 97 ${L("salty", "saladas")} · ⚪ 2 ${L("frozen fresh", "dulces heladas")} · 🟢 1 ${L("liquid fresh (about)", "dulce líquida (aprox.)")}</p><p>${L("Where is water found? Is this water salty or fresh?", "¿Dónde hay agua? ¿Esta agua es salada o dulce?")}</p><p class="sw-big">${p[0]} ${p[1]}</p>${choices([["salt", "🧂 " + L("Salty", "Salada")], ["fresh", "🥛 " + L("Fresh", "Dulce")]], "pl")}<p>${st.pl + 1} / ${P.length}</p>`;
      else h += `<p class="sw-got">✅ ${L("Water is everywhere, but only a tiny share is fresh water we can easily use. It is limited.", "Hay agua por todas partes, pero muy poca es dulce y fácil de usar. Es limitada.")}</p>`;
      panel.innerHTML = h;
      panel.querySelector("#guess")?.addEventListener("input", e => { st.guess = +e.target.value; e.target.parentNode.firstChild.textContent = `🟢 ${st.guess}`; world(); });
      panel.querySelector("#rev")?.addEventListener("click", () => { st.dStep = 1; st.explored.guess = true; gain(10); world(); render(); say(st.guess <= 10 ? L("Great guess: very few!", "¡Gran idea: muy pocas!") : L("Surprise! Far fewer are fresh.", "¡Sorpresa! Hay muchas menos dulces."), "good"); });
      on("pl", (v, b) => { if (v !== p[2]) return nope(b, L("Would it taste salty? Try again.", "¿Sabría salada? Prueba otra vez.")); st.pl++; gain(5); render(); if (st.pl >= P.length) doneM("drops", L("You mapped Earth's water.", "Has localizado el agua de la Tierra.")); });
    }
    if (m === "states") {
      const T = [[L("Turn the water into a SOLID.", "Convierte el agua en un SÓLIDO."), 0, L("What is this change called?", "¿Cómo se llama este cambio?"), [L("Freezing", "Congelación"), L("Melting", "Fusión")], 0], [L("Now turn the solid back into a LIQUID.", "Ahora convierte el sólido en LÍQUIDO."), 1, L("What is this change called?", "¿Cómo se llama este cambio?"), [L("Freezing", "Congelación"), L("Melting", "Fusión")], 1], [L("Now turn the liquid into a GAS.", "Ahora convierte el líquido en GAS."), 2, L("What is this change called?", "¿Cómo se llama este cambio?"), [L("Evaporation", "Evaporación"), L("Freezing", "Congelación")], 0]][st.tStep];
      let h = `<h3>🧊 ${L("Ice, water, gas", "Hielo, agua, gas")}</h3><div class="sw-row">${[["❄️", L("Freeze", "Congelar")], ["🏠", L("Room", "Habitación")], ["🔥", L("Boil", "Hervir")]].map(([ic, n], i) => `<button type="button" data-t="${i}" aria-pressed="${st.temp === i}">${ic}<small>${n}</small></button>`).join("")}</div>`;
      h += T ? `<p><b>${T[0]}</b></p>${st.temp === T[1] ? `<p>${T[2]}</p>${choices(T[3].map((x, i) => [i, x]), "a")}` : ""}` : `<p class="sw-got">✅ ${L("Solid ice keeps its shape. Liquid water flows. Water vapour is a gas that spreads out. It is all water!", "El hielo sólido mantiene su forma. El agua líquida fluye. El vapor es un gas que se extiende. ¡Todo es agua!")}</p>`;
      h += `<p class="sw-tip">⚠️ ${L("Boiling water is very hot: only grown-ups boil real water.", "El agua hirviendo quema: solo los adultos hierven agua de verdad.")}</p>`;
      panel.innerHTML = h;
      on("t", v => { st.temp = +v; st.explored["t_" + v] = true; sfx.play("click"); world(); render(); save(); });
      on("a", (v, b) => { if (+v !== T[4]) return nope(b, L("Think about what you just saw.", "Piensa en lo que acabas de ver.")); st.tStep++; gain(8); render(); if (st.tStep >= 3) doneM("states", L("You changed water three ways.", "Has cambiado el agua de tres formas.")); });
    }
    if (m === "pour") {
      const N = NAMES(), full = Object.keys(st.full).length;
      let h = `<h3>💦 ${L("Pour & measure", "Vierte y mide")}</h3><div class="sw-row">${N.map((n, i) => `<button type="button" data-j="${i}" aria-pressed="${st.jar === i}">${["🥛", "🥣", "🍯"][i]}<small>${n}</small></button>`).join("")}</div><p><button type="button" class="btn sw-pourbtn" id="pour">💧 ${L("Hold to pour", "Mantén para verter")}</button> <button type="button" class="btn btn--ghost" id="empty">↩️ ${L("Empty", "Vaciar")}</button></p>`;
      if (st.pStep === 0) h += `<p><b>${L("Pour exactly 4 cups into the tall jar AND 4 cups into the wide bowl.", "Vierte justo 4 tazas en el tarro alto Y 4 tazas en el cuenco.")}</b></p>${st.lv[0] === 4 && st.lv[1] === 4 ? `<p>${L("The levels look different. Which has more water?", "Los niveles se ven distintos. ¿Cuál tiene más agua?")}</p>${choices([["0", L("The tall jar", "El tarro alto")], ["1", L("The wide bowl", "El cuenco")], ["s", L("They have the same", "Tienen lo mismo")]], "w")}` : `<p class="sw-got">🥛 ${st.lv[0]}/4 · 🥣 ${st.lv[1]}/4</p>`}`;
      else if (full < 3) h += `<p><b>${L("Now measure each one: fill it to the top and count the cups.", "Ahora mide cada uno: llénalo hasta arriba y cuenta las tazas.")}</b></p><p class="sw-got">📏 ${full}/3</p>`;
      else h += `<p>📊 ${N.map((n, i) => `${n}: <b>${st.full[i]}</b>`).join(" · ")}</p>${st.pStep === 1 ? `<p><b>${L("Which container holds the MOST?", "¿Cuál tiene MÁS capacidad?")}</b></p>${choices(N.map((n, i) => [i, n]), "c")}` : `<p class="sw-got">✅ ${L("Height can trick your eyes. Measure to be sure.", "La altura puede engañar. Mide para estar seguro.")}</p>`}`;
      panel.innerHTML = h;
      on("j", v => { st.jar = +v; world(); render(); });
      const pb = panel.querySelector("#pour"); pb.onpointerdown = e => { e.preventDefault(); start(); }; pb.onclick = e => { if (e.detail === 0) cup(); };
      if (pouring) pb.classList.add("on");
      panel.querySelector("#empty").onclick = () => { st.lv[st.jar] = 0; world(); render(); };
      on("w", (v, b) => { if (v !== "s") return nope(b, L("Count the cups you poured into each.", "Cuenta las tazas que echaste en cada uno.")); st.pStep = 1; st.explored.same = true; st.lv = [0, 0, 0]; st.full = {}; gain(10); world(); render(); say(L("Yes! Same water, different shape.", "¡Sí! La misma agua, distinta forma."), "good"); });
      on("c", (v, b) => { if (+v !== 1) return nope(b, L("Compare the numbers of cups.", "Compara los números de tazas.")); st.pStep = 2; gain(5); doneM("pour", L("You measured volume in cups.", "Has medido el volumen en tazas.")); });
    }
    if (m === "save") {
      const U = USES(), counted = st.bk.every((n, i) => n >= U[i][2]), T = TIPS(), need = T.filter(x => x[2]).length;
      let h = `<h3>📊 ${L("Chart & save", "Gráfica y ahorro")}</h3><p>${L("Collect data: tap each one until all its buckets have landed (pretend buckets).", "Recoge datos: toca cada uno hasta que caigan todos sus cubos (cubos imaginarios).")}</p><div class="sw-row">${U.map((u, i) => `<button type="button" data-u="${i}" ${st.bk[i] >= u[2] ? "disabled" : ""}>${u[0]}<small>${u[1]} ${st.bk[i] >= u[2] ? "✅" : ""}</small></button>`).join("")}</div>`;
      if (counted && st.sStep === 0) h += `<p><b>${L("Read your chart. Which used the MOST water?", "Lee tu gráfica. ¿Cuál gastó MÁS agua?")}</b></p>${choices(U.map((u, i) => [i, `${u[0]} ${u[1]}`]), "b")}`;
      if (st.sStep > 0) h += `<p><b>${L("Water is limited. Pick the 4 water savers.", "El agua es limitada. Elige las 4 ideas que ahorran.")}</b></p><div class="sw-choices">${T.map((x, i) => `<button type="button" data-tip="${i}" aria-pressed="${st.tips.includes(i)}">${x[0]} ${x[1]} ${st.tips.includes(i) ? "✅" : ""}</button>`).join("")}</div><p class="sw-got">💧 ${st.tips.length}/${need}</p>`;
      panel.innerHTML = h;
      on("u", v => { const i = +v; if (st.bk[i] >= U[i][2]) return; st.bk[i]++; st.explored.data = true; sfx.play("click"); world(); render(); save(); });
      on("b", (v, b) => { if (+v !== 0) return nope(b, L("Find the tallest tower.", "Busca la torre más alta.")); st.sStep = 1; gain(10); render(); say(L("Right: the tallest tower.", "Eso es: la torre más alta."), "good"); });
      on("tip", (v, b) => { const i = +v; if (!T[i][2]) return nope(b, L("Would that use more water or less?", "¿Gastaría más agua o menos?")); if (!st.tips.includes(i)) { st.tips.push(i); gain(3); } render(); if (st.tips.length >= need) doneM("save", L("You charted water use and found ways to save it.", "Has hecho la gráfica y sabes cómo ahorrar agua.")); });
    }
  }
  function finish() {
    if (view.querySelector(".sw-fin")) return; const f = document.createElement("div"); f.className = "sw-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("Splash Works is yours!", "¡La fábrica del agua es tuya!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Water is precious and it changes form. Now do the quiz below!", "El agua es valiosa y cambia de forma. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { stop(); st.m = id; view.querySelector(".sw-fin")?.remove(); world(); render(); save();
    say({ drops: L("A hundred drops. Guess first!", "Cien gotas. ¡Primero adivina!"), states: L("Change the temperature and watch.", "Cambia la temperatura y mira."), pour: L("Hold the button to pour cups.", "Mantén el botón para verter tazas."), save: L("Collect data, then read your chart.", "Recoge datos y lee tu gráfica.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Filling the tanks…", "Llenando los depósitos…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); window.__sw = { st, scene, go, cup }; go(st.m); });
}
