/* Cocoa Cabin Lab - the game around the 3D workbench: four missions (make heat, heat vs temperature, mix and predict, insulation race) with thermal vision. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./cc-scene.js?v=1";
import { AMB, WRAP, tempAfter, addCube, spoonStep, MIX } from "./cc-model.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const MISSIONS = () => [["heat", "🔥", L("Make heat", "Haz calor")], ["temp", "🌡️", L("Heat or temperature?", "¿Calor o temperatura?")], ["mix", "🧪", L("Mix and predict", "Mezcla y predice")], ["ins", "🧣", L("Keep it warm", "Mantén el calor")]];
const RANKS = () => [[0, L("Cold Hands", "Manos frías")], [40, L("Cosy Helper", "Ayudante acogedor")], [90, L("Heat Scientist", "Científico del calor")], [150, L("Thermal Master", "Maestro térmico")]];
const MIXNAMES = () => ({ water: L("water", "agua"), salt: L("salt", "sal"), vinegar: L("vinegar", "vinagre"), soda: L("baking soda", "bicarbonato"), oil: L("oil", "aceite"), sand: L("sand", "arena") });
const OUTS = () => ({ dissolves: [L("Dissolves", "Se disuelve"), "🧂"], fizzes: [L("Fizzes", "Burbujea"), "🫧"], floats: [L("Floats on top", "Flota arriba"), "🛢️"], sinks: [L("Sinks", "Se hunde"), "⏬"] });
const WHY = () => ({ salt: L("The salt broke into tiny bits you cannot see. Water and salt made a solution.", "La sal se rompió en trocitos invisibles. El agua y la sal hicieron una disolución."), soda: L("Vinegar and baking soda made a NEW gas (bubbles). That is a change you cannot undo.", "El vinagre y el bicarbonato hicieron un gas NUEVO (burbujas). Ese cambio no se puede deshacer."), oil: L("Oil is lighter than water and does not mix, so it floats on top.", "El aceite es más ligero que el agua y no se mezcla, así que flota."), sand: L("Sand is heavier than water and does not dissolve, so it sinks to the bottom.", "La arena es más pesada que el agua y no se disuelve, así que se hunde.") });

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.tried ??= {}; st.cubes ??= { cup: 0, pot: 0 }; st.mix ??= {}; st.run ??= { mugT: [85, 85, 85, 85], t: 0, spoonT: AMB, waterT: AMB, cupT: 60, potT: 60 }; st.ins ??= {};
  const R = st.run;
  const root = document.createElement("div"); root.className = "cc";
  root.innerHTML = `
    <div class="cc-top"><div class="cc-rank"><span class="cc-av" aria-hidden="true">🧑‍🔬</span><div><b id="rname"></b><div class="cc-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="cc-jobs cc-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="cc-game">
      <div class="cc-view" id="view">
        <button type="button" class="cc-thermal" id="thermal" aria-pressed="false">🔥 ${L("Thermal vision", "Visión térmica")} <kbd>T</kbd></button>
        <div class="cc-scale" aria-hidden="true"><span>${L("cold", "frío")}</span><i></i><span>${L("hot", "caliente")}</span></div>
      </div>
      <div class="cc-side"><div class="cc-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧑‍🔬</span><span id="say"></span></div><div class="cc-panel" id="panel"></div></div>
    </div>
    <div class="cc-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), panel = q("#panel"), view = q("#view"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, cur = null, saveT = 0, running = false, speed = 1, srcNow = null, thermal = false; const lastSync = {};
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "cc-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === cur}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "cc-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); if (Object.keys(st.done).length === 4) setTimeout(finish, 1500); setTimeout(() => cur === id && render(), 60); };
  const choiceRow = (opts, onPick, cls = "") => { const d = document.createElement("div"); d.className = "cc-choices " + cls; opts.forEach(([val, html]) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = html; b.onclick = () => onPick(val, b, d); d.append(b); }); return d; };
  const h = html => { panel.innerHTML = html; return panel; };
  const therm = (T, max = 100) => `<div class="cc-thermo" role="img" aria-label="${Math.round(T)} °C"><i style="height:${Math.max(4, Math.min(100, (T - 0) / max * 100))}%;background:${T > 60 ? "#ff3b30" : T > 35 ? "#ffa31a" : "#34c8ff"}"></i></div>`;
  const rd = (n, T) => `<span class="cc-rd"><b>${n}</b> ${Math.round(T)} °C</span>`;

  /* ---------- mission 1: make heat ---------- */
  function heat() {
    const names = { candle: L("🕯️ Candle flame", "🕯️ Llama de vela"), rub: L("🧣 Rub with a cloth", "🧣 Frotar con un paño"), sun: L("💡 Sun lamp", "💡 Lámpara solar") };
    h(`<h3>🔥 ${L("Make heat", "Haz calor")}</h3><p class="cc-big">${L("Hold a button to warm the metal spoon. Which things can make heat?", "Mantén un botón para calentar la cuchara de metal. ¿Qué cosas pueden hacer calor?")}</p>
      <div class="cc-row"><div id="th1">${therm(R.spoonT)}</div><div><div class="cc-heat" id="srcs"></div><div id="rdh" class="cc-rds"></div></div></div><div id="hx"></div>`);
    const box = panel.querySelector("#srcs");
    Object.entries(names).forEach(([k, n]) => { const b = document.createElement("button"); b.type = "button"; b.className = "cc-hold"; b.innerHTML = n + (st.tried[k] ? " ✅" : ""); b.dataset.k = k;
      const on = () => { srcNow = k; scene && scene.source(k); b.classList.add("on"); sfx.play("click"); }, off = () => { srcNow = null; scene && scene.source(null); b.classList.remove("on"); };
      b.addEventListener("pointerdown", e => { e.preventDefault(); on(); }); ["pointerup", "pointerleave", "pointercancel", "blur"].forEach(ev => b.addEventListener(ev, off));
      b.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); on(); } }); b.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") off(); }); box.append(b); });
    const dip = document.createElement("button"); dip.type = "button"; dip.className = "cc-hold dip"; dip.textContent = "🥶 " + L("Dip the spoon in cold water", "Meter la cuchara en agua fría") + (st.tried.dip ? " ✅" : ""); dip.onclick = () => {
      if (R.spoonT < 35) return say(L("Heat the spoon first! Hold the candle button.", "¡Calienta primero la cuchara! Mantén el botón de la vela."), "bad");
      const s0 = R.spoonT, w0 = R.waterT; const eq = (s0 + w0 * 3) / 4; R.spoonT = eq; R.waterT = eq; st.tried.dip = true; sfx.play("splash" in sfx ? "splash" : "click"); render(); save(); say("💧 " + L(`The spoon cooled from ${Math.round(s0)} to ${Math.round(eq)} °C and the water warmed up. Heat moves from hot things to cold things!`, `La cuchara bajó de ${Math.round(s0)} a ${Math.round(eq)} °C y el agua se calentó. ¡El calor pasa de lo caliente a lo frío!`), "good"); };
    box.append(dip);
    if (Object.keys(names).every(k => st.tried[k]) && st.tried.dip && !st.done.heat) {
      const qd = document.createElement("div"); qd.className = "cc-quiz"; qd.innerHTML = `<b>${L("When the hot spoon went into cold water, where did the heat go?", "Cuando la cuchara caliente entró en el agua fría, ¿adónde fue el calor?")}</b>`;
      qd.append(choiceRow([["no", L("It disappeared", "Desapareció")], ["ok", L("From the hot spoon into the cold water", "De la cuchara caliente al agua fría")], ["bad", L("From the cold water into the spoon", "Del agua fría a la cuchara")]].sort(() => Math.random() - .5), (v, b) => { if (v !== "ok") { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + L("Think: which one cooled down?", "Piensa: ¿cuál se enfrió?"), "bad"); return; } b.classList.add("yes"); doneM("heat", L("Heat moves from hot to cold. Candles, rubbing and sunlight all make heat!", "El calor pasa de lo caliente a lo frío. ¡Las velas, el frotamiento y el sol hacen calor!")); })); panel.querySelector("#hx").append(qd); }
    else if (st.done.heat) panel.querySelector("#hx").innerHTML = `<p class="cc-big cc-ok">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>`;
    updateReads();
  }
  /* ---------- mission 2: heat vs temperature ---------- */
  function temp() {
    h(`<h3>🌡️ ${L("Heat or temperature?", "¿Calor o temperatura?")}</h3><p class="cc-big">${L("A little cup and a big pot of water are both at 60 °C. Drop ice cubes in. What happens?", "Una taza pequeña y una olla grande de agua están a 60 °C. Echa cubitos de hielo. ¿Qué pasa?")}</p>
      <div class="cc-row"><div id="th2a">${therm(R.cupT)}</div><div id="th2b">${therm(R.potT)}</div><div id="rd2" class="cc-rds"></div></div>
      <div class="cc-heat"><button type="button" class="cc-hold" data-c="cup">🧊 ${L("Ice cube into the little cup", "Cubito en la taza pequeña")} (${st.cubes.cup})</button><button type="button" class="cc-hold" data-c="pot">🧊 ${L("Ice cube into the big pot", "Cubito en la olla grande")} (${st.cubes.pot})</button><button type="button" class="cc-hold" id="again">↻ ${L("Reset both to 60 °C", "Volver a 60 °C")}</button></div><div id="tx"></div>`);
    panel.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { scene && scene.dropCube(b.dataset.c); sfx.play("click"); b.disabled = true; setTimeout(() => b.disabled = false, 900); });
    panel.querySelector("#again").onclick = () => { R.cupT = 60; R.potT = 60; st.cubes = { cup: 0, pot: 0 }; render(); save(); };
    const tx = panel.querySelector("#tx");
    if (st.cubes.cup >= 2 && st.cubes.pot >= 2 && !st.done.temp) {
      tx.innerHTML = `<div class="cc-quiz"><b>${L("Both started at 60 °C. Which one has MORE heat energy?", "Las dos empezaron a 60 °C. ¿Cuál tiene MÁS energía de calor?")}</b></div>`;
      tx.firstChild.append(choiceRow([["no", L("The little cup", "La taza pequeña")], ["ok", L("The big pot (there is more water to heat)", "La olla grande (hay más agua que calentar)")], ["no2", L("They have the same", "Tienen lo mismo")]], (v, b) => { if (v !== "ok") { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + L("Look at how much each ice cube cooled them. Which one hardly changed?", "Mira cuánto los enfrió cada cubito. ¿Cuál casi no cambió?"), "bad"); return; } b.classList.add("yes"); doneM("temp", L("Temperature says how hot something is. Heat is how much energy it holds, so a big pot holds more!", "La temperatura dice cuán caliente está algo. El calor es la energía que guarda, ¡por eso la olla grande guarda más!")); }));
    } else if (st.done.temp) tx.innerHTML = `<p class="cc-big cc-ok">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>`;
    else tx.innerHTML = `<p class="cc-big">${L("Drop at least 2 cubes in each.", "Echa al menos 2 cubitos en cada una.")}</p>`;
    updateReads();
  }
  /* ---------- mission 3: mix and predict ---------- */
  let mixI = 0, mixPred = null, mixBusy = false;
  function mix() {
    const N = MIXNAMES(), O = OUTS(); mixI = MIX.findIndex(m => !st.mix[m.id]); const all = mixI < 0; if (all) mixI = MIX.length - 1; const m = MIX[mixI];
    h(`<h3>🧪 ${L("Mix and predict", "Mezcla y predice")}</h3><p class="cc-big">${all ? "✅ " + L("You tested all four mixtures!", "¡Probaste las cuatro mezclas!") : L(`Trial ${mixI + 1} of 4: pour <b>${N[m.b]}</b> into <b>${N[m.a]}</b>. What will happen?`, `Prueba ${mixI + 1} de 4: echa <b>${N[m.b]}</b> en <b>${N[m.a]}</b>. ¿Qué pasará?`)}</p><div id="mx"></div><div id="mo"></div>`);
    scene && !mixBusy && scene.resetJar();
    if (all) { panel.querySelector("#mo").innerHTML = MIX.map(t => `<div class="cc-mixrow">${OUTS()[t.out][1]} <b>${N[t.b]} + ${N[t.a]}</b>: ${OUTS()[t.out][0]} ${st.mix[t.id].ok ? "✅" : "❌"}</div>`).join(""); return; }
    mixPred = null; const mx = panel.querySelector("#mx");
    mx.append(choiceRow(Object.entries(O).map(([k, v]) => [k, `<b>${v[1]}</b>${v[0]}`]), (v, b, d) => { if (mixBusy) return; mixPred = v; d.querySelectorAll("button").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); sfx.play("click"); pour.disabled = false; }, "cc-four"));
    const pour = document.createElement("button"); pour.type = "button"; pour.className = "btn cc-pour"; pour.disabled = true; pour.textContent = "🫗 " + L("Pour!", "¡Echar!"); mx.append(pour);
    pour.onclick = () => { if (!mixPred || mixBusy) return; mixBusy = true; pour.disabled = true; scene && scene.pour(m.id); sfx.play("splash" in sfx ? "splash" : "click"); say(L("Watch the jar…", "Mira el frasco…"), "");
      setTimeout(() => { const ok = mixPred === m.out; st.mix[m.id] = { pred: mixPred, ok }; save(); if (ok) { sfx.play("correct"); gain(10); } else sfx.play("wrong");
        panel.querySelector("#mo").innerHTML = `<div class="cc-quiz ${ok ? "good" : ""}"><b>${ok ? "✅ " + L("Your prediction was right!", "¡Tu predicción fue correcta!") : "💡 " + L(`It ${OUTS()[m.out][0].toLowerCase()}. You predicted ${OUTS()[mixPred][0].toLowerCase()}.`, `Pasó: ${OUTS()[m.out][0].toLowerCase()}. Predijiste: ${OUTS()[mixPred][0].toLowerCase()}.`)}</b><p>${WHY()[m.id]}</p><button type="button" class="btn" id="nx">${MIX.every(t => st.mix[t.id]) ? L("Finish", "Terminar") : L("Next mixture", "Siguiente mezcla")}</button></div>`;
        panel.querySelector("#nx").onclick = () => { mixBusy = false; if (MIX.every(t => st.mix[t.id])) { st.explored.mix = true; doneM("mix", L("Some mixtures dissolve, some float, some sink and some make something new!", "¡Algunas mezclas se disuelven, otras flotan, otras se hunden y otras crean algo nuevo!")); } render(); }; say(WHY()[m.id], ok ? "good" : "bad"); }, 4800); };
  }
  /* ---------- mission 4: insulation race ---------- */
  const COLS = ["#d9a066", "#c9783c", "#e0434d", "#9ad0ff"];
  function ins() {
    const W = WRAP.map((w, i) => [L(["Plain mug", "Paper sleeve", "Wool cosy", "Foam jacket"][i], ["Taza normal", "Funda de papel", "Funda de lana", "Chaqueta de espuma"][i]), COLS[i]]);
    h(`<h3>🧣 ${L("Keep it warm", "Mantén el calor")}</h3><p class="cc-big">${L("Four mugs of cocoa start at 85 °C. Start the clock and see which keeps the cocoa warmest. It is a fair test: same cocoa, same room (10 °C).", "Cuatro tazas de cacao empiezan a 85 °C. Pon en marcha el reloj y mira cuál conserva más el calor. Es una prueba justa: mismo cacao, misma habitación (10 °C).")}</p>
      <div class="cc-heat"><button type="button" class="cc-hold" id="go">${running ? "⏸" : "▶"} ${running ? L("Pause", "Pausa") : L("Start the clock", "Iniciar reloj")}</button><button type="button" class="cc-hold" id="spd">⏩ ${speed}x</button><button type="button" class="cc-hold" id="rst">↻ ${L("Reset", "Reiniciar")}</button></div>
      <canvas id="graph" width="420" height="190" role="img" aria-label="${L("Graph of the temperature of the four mugs over time", "Gráfica de la temperatura de las cuatro tazas con el tiempo")}"></canvas>
      <div class="cc-legend">${W.map(([n, c], i) => `<span><i style="background:${c}"></i>${n} <b id="lg${i}"></b></span>`).join("")}</div><div class="cc-clock" id="clk"></div><div id="ix"></div>`);
    panel.querySelector("#go").onclick = () => { running = !running; if (running) { st.explored.ins = true; sfx.play("click"); } render(); };
    panel.querySelector("#spd").onclick = () => { speed = speed === 1 ? 3 : speed === 3 ? 6 : 1; render(); };
    panel.querySelector("#rst").onclick = () => { running = false; R.t = 0; R.mugT = [85, 85, 85, 85]; st.ins = {}; render(); save(); };
    updateReads(); drawGraph();
    const ix = panel.querySelector("#ix");
    if (R.t >= 40 && !st.done.ins) {
      running = false; const rank = R.mugT.map((T, i) => [T, i]).sort((a, b) => b[0] - a[0]);
      ix.innerHTML = `<div class="cc-quiz"><b>${L("Which mug kept the cocoa WARMEST?", "¿Qué taza mantuvo el cacao MÁS caliente?")}</b></div>`;
      ix.firstChild.append(choiceRow(W.map(([n], i) => [i, n]), (v, b) => { if (v !== rank[0][1]) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + L("Look at the graph: which line is highest at the end?", "Mira la gráfica: ¿qué línea queda más alta al final?"), "bad"); return; } b.classList.add("yes"); sfx.play("correct"); ix.innerHTML = `<div class="cc-quiz"><b>${L("Why did it work so well?", "¿Por qué funcionó tan bien?")}</b></div>`;
        ix.firstChild.append(choiceRow([["no", L("Foam makes the cocoa hotter", "La espuma calienta más el cacao")], ["ok", L("Foam traps heat so it escapes slowly (an insulator)", "La espuma atrapa el calor y se escapa despacio (aislante)")], ["no2", L("Foam makes the room colder", "La espuma enfría la habitación")]].sort(() => Math.random() - .5), (w, b2) => { if (w !== "ok") { sfx.play("wrong"); b2.classList.add("no"); b2.disabled = true; say("💡 " + L("Look at the thermal view: the foam mug is cool on the OUTSIDE.", "Mira la vista térmica: la taza de espuma está fría por FUERA."), "bad"); return; } b2.classList.add("yes"); doneM("ins", L("Insulators slow down heat moving out. Thick, trapped-air materials keep drinks warm longer!", "Los aislantes frenan el calor que se escapa. ¡Los materiales gruesos con aire atrapado mantienen las bebidas calientes más tiempo!")); })); }));
    } else if (st.done.ins) ix.innerHTML = `<p class="cc-big cc-ok">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>`;
    else ix.innerHTML = `<p class="cc-big">${L("Run the clock to 40 minutes, then answer. Try thermal vision (T)!", "Deja correr el reloj hasta 40 minutos y responde. ¡Prueba la visión térmica (T)!")}</p>`;
  }
  function drawGraph() {
    const c = panel.querySelector("#graph"); if (!c) return; const g = c.getContext("2d"), W = c.width, H = c.height, px = 34, py = 14; g.clearRect(0, 0, W, H); g.fillStyle = "#fffaf0"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#d6c8ac"; g.lineWidth = 1; g.fillStyle = "#6a5a40"; g.font = "11px system-ui"; for (let T = 10; T <= 90; T += 20) { const y = H - py - (T - 10) / 80 * (H - 2 * py); g.beginPath(); g.moveTo(px, y); g.lineTo(W - 6, y); g.stroke(); g.fillText(T + "°", 4, y + 4); }
    for (let m = 0; m <= 40; m += 10) { const x = px + m / 40 * (W - px - 8); g.fillText(m + "m", x - 8, H - 2); }
    WRAP.forEach((w, i) => { g.strokeStyle = COLS[i]; g.lineWidth = 3; g.beginPath(); for (let m = 0; m <= Math.min(40, R.t); m += 1) { const T = tempAfter(85, w.k, m), x = px + m / 40 * (W - px - 8), y = H - py - (T - 10) / 80 * (H - 2 * py); m ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
  }
  function updateReads() {
    const set = (id, v) => { const e = panel.querySelector(id); if (e) e.innerHTML = v; };
    if (cur === "heat") { set("#th1", therm(R.spoonT)); set("#rdh", rd(L("Spoon", "Cuchara"), R.spoonT) + (st.tried.dip ? rd(L("Water", "Agua"), R.waterT) : "")); }
    if (cur === "temp") { set("#th2a", therm(R.cupT)); set("#th2b", therm(R.potT)); set("#rd2", rd(L("Cup", "Taza"), R.cupT) + rd(L("Pot", "Olla"), R.potT)); }
    if (cur === "ins") { R.mugT.forEach((T, i) => set("#lg" + i, Math.round(T) + " °C")); set("#clk", `⏱ ${Math.round(R.t)} ${L("min", "min")}`); }
  }
  function render() { top(); if (!cur) return h(`<h3>☕ ${L("Cocoa Cabin Lab", "Laboratorio de la cabaña")}</h3><p class="cc-big">${L("Four experiments about heat. Press 🔥 Thermal vision to see heat like a camera. Pick a mission!", "Cuatro experimentos sobre el calor. Pulsa 🔥 Visión térmica para ver el calor como una cámara. ¡Elige una misión!")}</p>`);
    ({ heat, temp, mix, ins })[cur](); }
  function finish() {
    if (st.finished) return; st.finished = true; save(); sfx.play("win"); const c = document.createElement("div"); c.className = "cc-fin"; c.innerHTML = `<div><div style="font-size:60px">🏅</div><h3>${L("All missions complete!", "¡Todas las misiones completadas!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Heat moves from hot to cold, insulators slow it down, and some mixtures make new things. Now do the quiz below!", "El calor pasa de lo caliente a lo frío, los aislantes lo frenan y algunas mezclas crean cosas nuevas. ¡Ahora haz el quiz de abajo!")}</p><button type="button" class="btn">${L("Keep playing", "Seguir jugando")}</button></div>`; c.querySelector("button").onclick = () => c.remove(); view.append(c); }

  /* ---------- clock: physics runs on setInterval, never on rAF ---------- */
  const tick = () => {
    R.spoonT = spoonStep(R.spoonT, srcNow, .25); if (srcNow && R.spoonT >= 30 && !st.tried[srcNow]) { st.tried[srcNow] = true; st.explored[srcNow] = true; gain(5); save(); say("🔥 " + ({ candle: L("A flame makes heat by burning!", "¡Una llama hace calor al quemar!"), rub: L("Rubbing makes heat from friction!", "¡Frotar hace calor por fricción!"), sun: L("Light from the Sun warms things up!", "¡La luz del Sol calienta las cosas!") })[srcNow], "good"); if (cur === "heat") setTimeout(render, 50); }
    if (!srcNow && R.spoonT > AMB) R.spoonT = Math.max(AMB, R.spoonT - .15);
    if (running && R.t < 40) { R.t = Math.min(40, R.t + .1 * speed); R.mugT = WRAP.map(w => tempAfter(85, w.k, R.t)); if (R.t >= 40) { running = false; save(); cur === "ins" && render(); } }
    if (cur === "ins") { updateReads(); drawGraph(); } else if (cur === "heat" || cur === "temp") updateReads();
    scene && scene.sync({ mugT: R.mugT, spoonT: R.spoonT, cupT: R.cupT, potT: R.potT });
    if ((tick.n = (tick.n || 0) + 1) % 25 === 0) save();
  };
  const iv = setInterval(tick, 100); api.onDispose && api.onDispose(() => clearInterval(iv));
  const camFor = { heat: "heat", temp: "temp", mix: "mix", ins: "ins" };
  q("#quests").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (!b) return; cur = b.dataset.q; sfx.play("click"); scene && scene.cam(camFor[cur]); srcNow = null; scene && scene.source(null); render(); say({ heat: L("Hold a button to warm the spoon!", "¡Mantén un botón para calentar la cuchara!"), temp: L("Drop ice cubes into both and compare!", "¡Echa cubitos en las dos y compara!"), mix: L("Predict first, then pour!", "¡Predice primero y luego echa!"), ins: L("Start the clock and watch the graph!", "¡Pon en marcha el reloj y mira la gráfica!") }[cur]); });
  const setTherm = on => { thermal = on; scene && scene.setThermal(on); q("#thermal").setAttribute("aria-pressed", on); q("#thermal").classList.toggle("on", on); if (on) { st.explored.thermal = true; sfx.play("click"); } };
  q("#thermal").onclick = () => setTherm(!thermal);
  document.addEventListener("keydown", e => { if ((e.key === "t" || e.key === "T") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) setTherm(!thermal); });

  host.append(root); top(); render();
  say(L("Welcome to the cabin! Pick a mission, then press 🔥 Thermal vision to see heat.", "¡Bienvenido a la cabaña! Elige una misión y pulsa 🔥 Visión térmica para ver el calor."));
  q("#credit").textContent = L("All art in this simulation is drawn by code: no photos needed.", "Todo el arte de esta simulación está dibujado por código.");
  initScene(view, { reduced, labels: { heat: L("Make heat", "Haz calor"), temp: L("Heat or temperature?", "¿Calor o temperatura?"), mix: L("Mix and predict", "Mezcla y predice"), mugs: [L("Plain", "Normal"), L("Paper", "Papel"), L("Wool", "Lana"), L("Foam", "Espuma")] } }).then(s => { scene = s; if (!s) { view.innerHTML = `<p class="cc-nogl">${L("3D is not available here. Open this on a computer or tablet with 3D support.", "El 3D no está disponible aquí. Ábrelo en un ordenador o tablet con soporte 3D.")}</p>`; return; }
    s.onEvent = ev => { if (ev === "cup" || ev === "pot") { const key = ev === "cup" ? "cupT" : "potT"; R[key] = addCube(R[key], ev === "cup" ? .2 : 5); st.cubes[ev]++; st.explored.cubes = true; save(); say("🧊 " + L(`${ev === "cup" ? "The little cup" : "The big pot"} is now ${Math.round(R[key])} °C.`, `${ev === "cup" ? "La taza pequeña" : "La olla grande"} está ahora a ${Math.round(R[key])} °C.`), ""); if (cur === "temp") render(); } };
    window.__cc = { st, scene: s, R, setTherm, doneM }; s.cam(camFor[cur] || "all"); });
}
