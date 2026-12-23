/* Pip's Heat Wand - the game around the 3D cabin: six missions, a live particle lens, a states tracker, and a "can it go back?" argument. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./pip-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const NAME = () => ({ pond: L("the stream", "el arroyo"), fish: L("the ice block", "el bloque de hielo"), kettle: L("the kettle", "la tetera"), choc: L("the chocolate", "el chocolate"), egg: L("the egg", "el huevo") });
const STATE = () => ({ solid: ["🧊", L("Solid", "Sólido")], melting: ["💧", L("Melting", "Derritiéndose")], freezing: ["🧊", L("Freezing", "Congelándose")], liquid: ["💧", L("Liquid", "Líquido")], boiling: ["♨️", L("Boiling", "Hirviendo")], condensing: ["💧", L("Turning back to water", "Volviendo a agua")], gas: ["☁️", L("Gas", "Gas")], raw: ["🥚", L("Raw", "Crudo")], cooked: ["🍳", L("Cooked", "Cocinado")] });
const CLASSOF = s => (s === "solid" ? "solid" : s === "liquid" ? "liquid" : s === "gas" ? "gas" : null);
const MISSIONS = () => [["bridge", "🌉", L("Bridge", "Puente")], ["fish", "🐟", L("Fish", "Pez")], ["kettle", "☕", L("Kettle", "Tetera")], ["choc", "🍫", L("Chocolate", "Chocolate")], ["egg", "🥚", L("Egg", "Huevo")], ["argue", "🤔", L("Can it go back?", "¿Puede volver?")]];
const HINT = () => ({
  bridge: L("Pip cannot swim across! Switch to ❄️ Cool and hold the wand over the stream until it turns into ice.", "¡Pip no puede cruzar nadando! Cambia a ❄️ Frío y mantén la varita sobre el arroyo hasta que se haga hielo."),
  fish: L("A fish is trapped in the ice! Switch to 🔥 Heat and hold the wand over the ice block until it is all water.", "¡Hay un pez atrapado en el hielo! Cambia a 🔥 Calor y mantén la varita sobre el bloque hasta que sea todo agua."),
  kettle: L("Heat the kettle until you see steam. Then switch to ❄️ Cool. What happens to the steam?", "Calienta la tetera hasta ver vapor. Luego cambia a ❄️ Frío. ¿Qué pasa con el vapor?"),
  choc: L("Heat the chocolate until it melts. Then cool it. Can it go back to a bar?", "Calienta el chocolate hasta que se derrita. Luego enfríalo. ¿Vuelve a ser una barra?"),
  egg: L("Heat the egg until it is cooked. Then cool it down. Can you make it raw again?", "Calienta el huevo hasta que se cocine. Luego enfríalo. ¿Puedes volver a hacerlo crudo?"),
  argue: L("Use what you saw. Which things can go back, and which cannot?", "Usa lo que viste. ¿Qué cosas pueden volver y cuáles no?"),
});
/* the three things a child should be able to name */
const CLS = () => ({ solid: [L("Solid", "Sólido"), L("keeps its own shape", "mantiene su forma")], liquid: [L("Liquid", "Líquido"), L("flows and takes the shape of its container", "fluye y toma la forma del recipiente")], gas: [L("Gas", "Gas"), L("spreads out to fill the space", "se expande y llena el espacio")] });
const EX = () => ({ solid: L("ice, a rock, a toy", "hielo, una piedra, un juguete"), liquid: L("water, milk, juice", "agua, leche, jugo"), gas: L("steam, air, helium", "vapor, aire, helio") });
const RANKS = () => [[0, L("Cold Cub", "Cachorro helado")], [40, L("Thaw Scout", "Explorador del deshielo")], [100, L("Heat Helper", "Ayudante del calor")], [170, L("Matter Master", "Maestro de la materia")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.named ??= {}; st.ev ??= {}; st.arg ??= {}; st.uses ??= 0;
  const root = document.createElement("div"); root.className = "pw";
  root.innerHTML = `
    <div class="pw-top"><div class="pw-rank"><span class="pw-av" aria-hidden="true">🐧</span><div><b id="rname"></b><div class="pw-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="pw-jobs pw-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="pw-game">
      <div class="pw-view" id="view">
        <div class="pw-modes" role="group" aria-label="${L("Wand mode", "Modo de la varita")}"><button type="button" id="mHeat" aria-pressed="true">🔥 ${L("Heat", "Calor")}</button><button type="button" id="mCool" aria-pressed="false">❄️ ${L("Cool", "Frío")}</button></div>
        <div class="pw-cams"><button type="button" id="camL" aria-label="${L("Turn the view left", "Girar la vista a la izquierda")}">↺</button><button type="button" id="camR" aria-label="${L("Turn the view right", "Girar la vista a la derecha")}">↻</button></div>
        <div class="pw-keys" aria-hidden="true">${L("Move the wand (mouse, finger or arrows) · hold click or <b>Space</b> to use it · <b>H</b> heat · <b>C</b> cool", "Mueve la varita (ratón, dedo o flechas) · mantén clic o <b>Espacio</b> para usarla · <b>H</b> calor · <b>C</b> frío")}</div>
        <div class="pw-tag" id="tag" hidden></div>
      </div>
      <div class="pw-side">
        <div class="pw-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🐧</span><span id="say"></span></div>
        <div class="pw-lens"><div class="pw-lens__h"><b id="lensName"></b><span id="lensState"></span><span id="lensT"></span></div><canvas id="lens" width="360" height="190" role="img" aria-label="${L("A zoomed-in view of the tiny particles inside the thing you are heating or cooling", "Vista ampliada de las partículas diminutas dentro de lo que calientas o enfrías")}"></canvas><div class="pw-lens__s" id="lensSay"></div></div>
        <div class="pw-states" id="states"></div>
        <div class="pw-panel" id="panel"></div>
      </div>
    </div>
    <div class="pw-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, cur = null, focus = null, mode = 1; const prevH = {}, dirs = {}, queue = [];
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "pw-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), R = RANKS(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a; q("#rname").textContent = R[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (R[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === cur}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const before = rankOf(); st.xp += n; sfx.play("correct", { streak: before + 1 }); const p = document.createElement("div"); p.className = "pw-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > before) sfx.play("levelup"); top(); save(); };
  const doneM = id => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + ({ bridge: L("The ice bridge is ready! Watch Pip waddle across.", "¡El puente de hielo está listo! Mira a Pip cruzar."), fish: L("The fish is free! Cooling made ice, heating made water: heat moves between things.", "¡El pez está libre! Enfriar hizo hielo, calentar hizo agua."), kettle: L("Steam turned back into water when it cooled. That change can go back!", "¡El vapor volvió a ser agua al enfriarse! ¡Ese cambio puede volver!"), choc: L("The chocolate went solid again. That change can go back!", "¡El chocolate volvió a ser sólido! ¡Ese cambio puede volver!"), egg: L("You cooled the egg, but it is still cooked. That change cannot go back!", "¡Enfriaste el huevo, pero sigue cocinado! ¡Ese cambio no puede volver!"), argue: L("You argued with evidence like a real scientist!", "¡Argumentaste con evidencia como un científico!") }[id]), "good"); if (Object.keys(st.done).length === 6) setTimeout(finish, 1400); render(); };
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));

  /* ---- states tracker + "name it" cards ---- */
  const trackStates = () => { q("#states").innerHTML = ["solid", "liquid", "gas"].map(c => `<span class="${st.named[c] ? "on" : ""}">${{ solid: "🧊", liquid: "💧", gas: "☁️" }[c]} ${CLS()[c][0]}${st.named[c] ? " ✅" : ""}</span>`).join(""); };
  const ask = cls => { if (st.named[cls] || queue.includes(cls)) return; queue.push(cls); if (!document.getElementById("askcard")) nextAsk(); };
  function nextAsk() { const cls = queue.shift(); if (!cls) return; const card = document.createElement("div"); card.id = "askcard"; card.className = "pw-ask";
    const opts = ["solid", "liquid", "gas"].sort(() => Math.random() - .5);
    card.innerHTML = `<b>${{ solid: "🧊 " + L("You made ice! What state of matter is ice?", "¡Hiciste hielo! ¿Qué estado de la materia es el hielo?"), liquid: "💧 " + L("You made water! What state of matter is water?", "¡Hiciste agua! ¿Qué estado de la materia es el agua?"), gas: "☁️ " + L("You made steam! What state of matter is steam?", "¡Hiciste vapor! ¿Qué estado de la materia es el vapor?") }[cls]}</b><div class="pw-choices pw-three"></div>`;
    opts.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>${{ solid: "🧊", liquid: "💧", gas: "☁️" }[o]}</b>${CLS()[o][0]}`;
      b.onclick = () => { if (o !== cls) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + L(`A ${CLS()[cls][0].toLowerCase()} ${CLS()[cls][1]}.`, `Un ${CLS()[cls][0].toLowerCase()} ${CLS()[cls][1]}.`), "bad"); return; }
        b.classList.add("yes"); st.named[cls] = true; gain(10); trackStates(); say(`${CLS()[cls][0]}: ${CLS()[cls][1]}. ${L("Examples", "Ejemplos")}: ${EX()[cls]}.`, "good"); setTimeout(() => { card.remove(); nextAsk(); }, 1400); };
      card.querySelector(".pw-choices").append(b); });
    q(".pw-side").insertBefore(card, q("#states")); }

  /* ---- particle lens ---- */
  const lc = q("#lens"), lg = lc.getContext("2d"), NPT = 30, P = Array.from({ length: NPT }, (_, i) => ({ hx: 40 + (i % 6) * 56, hy: 40 + Math.floor(i / 6) * 28, x: 40 + (i % 6) * 56, y: 40 + Math.floor(i / 6) * 28, vx: 0, vy: 0 }));
  let lensT = performance.now();
  const lensFrame = now => {
    requestAnimationFrame(lensFrame); const dt = Math.min(.05, (now - lensT) / 1000); lensT = now; const th = focus ? scene && scene.things[focus] : null; const W = lc.width, H = lc.height;
    lg.fillStyle = "#0a1f3d"; lg.fillRect(0, 0, W, H); lg.strokeStyle = "#ffffff22"; lg.strokeRect(1, 1, W - 2, H - 2);
    if (!th) { lg.fillStyle = "#9fc4ee"; lg.font = "16px system-ui"; lg.textAlign = "center"; lg.fillText(L("Aim the wand at something to look inside", "Apunta la varita para mirar adentro"), W / 2, H / 2); return; }
    const s = th.state, T = th.T, hot = Math.max(0, Math.min(1, (T + 15) / 135)), sp = .25 + hot * 1.5;
    const cls = th.kind === "egg" ? (th.cook >= 1 ? "net" : "liquid") : (s === "solid" ? "solid" : s === "melting" ? "melt" : s === "liquid" ? "liquid" : s === "boiling" ? "boil" : "gas");
    const melt = th.kind === "egg" ? 0 : Math.max(0, Math.min(1, th.H / th.m.Lm)), boil = s === "boiling" ? Math.max(0, Math.min(1, (th.H - th.m.Lm - th.m.cl * (th.m.Tb - th.m.Tm)) / th.m.Lv)) : 0;
    P.forEach((p, i) => { const jit = (Math.random() - .5);
      if (cls === "solid" || cls === "net") { p.vx += ((p.hx - p.x) * 14 + jit * 90 * sp) * dt; p.vy += ((p.hy - p.y) * 14 + (Math.random() - .5) * 90 * sp) * dt; p.vx *= .86; p.vy *= .86; }
      else if (cls === "melt") { const k = 14 * (1 - melt); p.vx += ((p.hx - p.x) * k + jit * 160 * sp) * dt; p.vy += ((p.hy + 40 * melt - p.y) * k + (Math.random() - .5) * 160 * sp + 60 * melt) * dt; p.vx *= .9; p.vy *= .9; }
      else if (cls === "liquid") { p.vx += (jit * 380 * sp) * dt; p.vy += ((Math.random() - .5) * 380 * sp + 220) * dt; p.vx *= .93; p.vy *= .93; }
      else if (cls === "boil") { const out = i < NPT * (.25 + .75 * boil); p.vx += (jit * 600 * sp) * dt; p.vy += ((Math.random() - .5) * 600 * sp + (out ? -420 : 220)) * dt; p.vx *= .95; p.vy *= .95; }
      else { p.vx += jit * 900 * dt; p.vy += (Math.random() - .5) * 900 * dt; const m = Math.hypot(p.vx, p.vy), mx = 150 * (.6 + sp); if (m > mx) { p.vx *= mx / m; p.vy *= mx / m; } }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 10) { p.x = 10; p.vx = Math.abs(p.vx); } if (p.x > W - 10) { p.x = W - 10; p.vx = -Math.abs(p.vx); } if (p.y < 10) { p.y = 10; p.vy = Math.abs(p.vy); } if (p.y > H - 10) { p.y = H - 10; p.vy = -Math.abs(p.vy) * .4; } });
    if (cls === "net") { lg.strokeStyle = "#ffe08a"; lg.lineWidth = 2; P.forEach((a, i) => { const b = P[i + 1], c = P[i + 6]; if (b && i % 6 < 5) { lg.beginPath(); lg.moveTo(a.x, a.y); lg.lineTo(b.x, b.y); lg.stroke(); } if (c) { lg.beginPath(); lg.moveTo(a.x, a.y); lg.lineTo(c.x, c.y); lg.stroke(); } }); }
    if (cls === "solid") { lg.strokeStyle = "#9fd8ff55"; lg.lineWidth = 1.5; P.forEach((a, i) => { const b = P[i + 1], c = P[i + 6]; if (b && i % 6 < 5) { lg.beginPath(); lg.moveTo(a.x, a.y); lg.lineTo(b.x, b.y); lg.stroke(); } if (c) { lg.beginPath(); lg.moveTo(a.x, a.y); lg.lineTo(c.x, c.y); lg.stroke(); } }); }
    P.forEach(p => { const r = Math.round(60 + 195 * hot), b = Math.round(255 - 200 * hot); lg.fillStyle = `rgb(${r},${Math.round(150 - 60 * Math.abs(hot - .45))},${b})`; lg.beginPath(); lg.arc(p.x, p.y, 8, 0, 7); lg.fill(); lg.fillStyle = "#ffffff66"; lg.beginPath(); lg.arc(p.x - 2.5, p.y - 2.5, 2.6, 0, 7); lg.fill(); });
  };
  requestAnimationFrame(lensFrame);
  const LENSTXT = () => ({ solid: L("Solid: particles are packed tight and only wiggle.", "Sólido: las partículas están pegadas y solo tiemblan."), melting: L("Melting: heat makes them wiggle so much they start to break free.", "Derritiéndose: el calor las agita y empiezan a soltarse."), freezing: L("Freezing: they slow down and lock back into place.", "Congelándose: van más lento y se vuelven a fijar."), liquid: L("Liquid: particles slide past each other.", "Líquido: las partículas se deslizan unas sobre otras."), boiling: L("Boiling: the fastest ones fly away.", "Hirviendo: las más rápidas salen volando."), condensing: L("Cooling: the gas particles slow down and join the liquid.", "Enfriando: las partículas del gas se frenan y se unen al líquido."), gas: L("Gas: particles zoom about and spread out everywhere.", "Gas: las partículas vuelan y se esparcen por todas partes."), raw: L("Raw egg: the tiny parts move about freely.", "Huevo crudo: las partes diminutas se mueven libres."), cooked: L("Cooked egg: heat made new links. Cooling cannot break them!", "Huevo cocinado: el calor creó nuevos enlaces. ¡Enfriar no los rompe!") });

  /* ---- panels ---- */
  const h = html => { panel.innerHTML = html; panel.scrollTop = 0; return panel; };
  function render() { top(); trackStates();
    if (!cur) return h(`<h3>🐧 ${L("Pip's Ice Cabin", "La cabaña de hielo de Pip")}</h3><p class="pw-big">${L("Heat and cool things with the magic wand and watch how matter changes. Pick a mission above!", "Calienta y enfría cosas con la varita mágica y mira cómo cambia la materia. ¡Elige una misión arriba!")}</p>`);
    if (cur === "argue") return argue();
    h(`<h3>${MISSIONS().find(m => m[0] === cur)[1]} ${MISSIONS().find(m => m[0] === cur)[2]}</h3><p class="pw-big">${HINT()[cur]}</p>${st.done[cur] ? `<p class="pw-big pw-ok">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>` : ""}`); }
  function argue() {
    const rows = [["ice", "🧊→💧→🧊", L("Ice and water", "Hielo y agua"), true, !!(st.ev.pond || st.ev.fish)], ["kettle", "☁️→💧", L("Steam and water", "Vapor y agua"), true, !!st.ev.kettle], ["choc", "🍫", L("Chocolate", "Chocolate"), true, !!st.ev.choc], ["egg", "🍳", L("Cooked egg", "Huevo cocinado"), false, !!st.ev.egg]];
    h(`<h3>🤔 ${L("Can it go back?", "¿Puede volver?")}</h3><p class="pw-big">${L("Use what you saw in the cabin. Argue with evidence!", "Usa lo que viste en la cabaña. ¡Argumenta con evidencia!")}</p>`);
    rows.forEach(([id, ic, name, back, seen]) => { const r = document.createElement("div"); r.className = "pw-arg";
      r.innerHTML = `<div><b>${ic} ${name}</b><small>${seen ? L("You tried it. What happened when you cooled it down?", "Lo probaste. ¿Qué pasó al enfriarlo?") : L("Try it in the cabin first (heat it, then cool it).", "Pruébalo primero en la cabaña (caliéntalo y luego enfríalo).")}</small></div><div class="pw-two"><button type="button" data-a="yes" ${seen ? "" : "disabled"}>↩ ${L("Can go back", "Puede volver")}</button><button type="button" data-a="no" ${seen ? "" : "disabled"}>✖ ${L("Cannot go back", "No puede volver")}</button></div>`;
      if (st.arg[id]) r.classList.add("ok"), r.querySelector(`[data-a="${back ? "yes" : "no"}"]`).classList.add("yes");
      r.querySelectorAll("button").forEach(b => b.onclick = () => { const right = (b.dataset.a === "yes") === back; if (!right) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + (id === "egg" ? L("Remember: you cooled the egg. Did it become raw again?", "Recuerda: enfriaste el huevo. ¿Volvió a estar crudo?") : L("Remember what happened when you cooled it down.", "Recuerda qué pasó cuando lo enfriaste.")), "bad"); return; }
        b.classList.add("yes"); sfx.play("correct"); st.arg[id] = true; gain(10); r.classList.add("ok"); r.querySelectorAll("button").forEach(x => x.disabled = true); say("✅ " + (back ? L("Yes! Cooling it brought it back. Its particles just slowed down again.", "¡Sí! Al enfriarlo volvió. Sus partículas solo se frenaron.") : L("Yes! Cooking made something new. You cannot un-cook an egg.", "¡Sí! Cocinar creó algo nuevo. No se puede des-cocinar un huevo.")), "good"); if (Object.keys(st.arg).length === 4) doneM("argue"); });
      panel.append(r); }); }

  function finish() {
    if (st.finished) return; st.finished = true; save(); sfx.play("win");
    const c = document.createElement("div"); c.className = "pw-fin"; c.innerHTML = `<div><div style="font-size:60px">🏅</div><h3>${L("All missions complete!", "¡Todas las misiones completadas!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Heating and cooling can change matter. Some changes go back. Some cannot. Now do the quiz below!", "Calentar y enfriar puede cambiar la materia. Algunos cambios vuelven. Otros no. ¡Ahora haz el quiz de abajo!")}</p><button type="button" class="btn">${L("Keep playing", "Seguir jugando")}</button></div>`;
    c.querySelector("button").onclick = () => c.remove(); view.append(c); }

  /* ---- scene events ---- */
  const first = {};
  function onEvent(e) {
    if (e.type === "mode") { mode = e.m; q("#mHeat").setAttribute("aria-pressed", e.m > 0); q("#mCool").setAttribute("aria-pressed", e.m < 0); return; }
    if (e.type === "use") { if (!st.uses) { st.uses = 1; st.explored.wand = true; save(); } return; }
    if (e.type === "state") { const c = CLASSOF(e.state); if (!first[e.id]) { first[e.id] = true; return; } if (c) ask(c); if (e.state === "boiling" || e.state === "gas") ask("gas"); return; }
    if (e.type === "bridge") { st.ev.pond = st.ev.pond || null; doneM("bridge"); }
    else if (e.type === "fishfree") doneM("fish");
    else if (e.type === "pipacross") say("🐧 " + L("Pip crossed on the ice! Frozen water is solid, so it can hold a penguin.", "¡Pip cruzó sobre el hielo! El agua congelada es sólida y aguanta a un pingüino."), "good");
    else if (e.type === "pipfed") { sfx.play("win"); say("🐟 " + L("Yum! Pip ate the fish. Thank you!", "¡Ñam! Pip se comió el pez. ¡Gracias!"), "good"); }
    else if (e.type === "boiled") { say("♨️ " + L("Steam! Now try ❄️ Cool on the kettle.", "¡Vapor! Ahora prueba ❄️ Frío sobre la tetera."), "good"); st.ev.kettleHot = true; save(); }
    else if (e.type === "reversed") { const id = e.id === "fish" || e.id === "pond" ? "pond" : e.id; st.ev[id] = e.back ? "back" : "stayed"; if (e.id === "fish") st.ev.fish = "back"; save();
      if (e.id === "kettle") doneM("kettle"); else if (e.id === "choc") doneM("choc"); else if (e.id === "egg") doneM("egg"); else if (e.id === "fish") say("🧊 " + L("It froze again! Ice can go back to water and water back to ice.", "¡Se congeló otra vez! El hielo vuelve a agua y el agua a hielo."), "good"); }
    else if (e.type === "cooked") say("🍳 " + L("The egg is cooked! Now cool it down. Will it be raw again?", "¡El huevo está cocinado! Ahora enfríalo. ¿Volverá a estar crudo?"), "good");
  }
  function onTick({ focusId, label, things }) {
    focus = focusId; const tag = q("#tag"), th = focusId && things[focusId];
    if (th) { for (const t of Object.values(things)) { const d = t.H - (prevH[t.id] ?? t.H); if (Math.abs(d) > .01) dirs[t.id] = d > 0 ? 1 : -1; prevH[t.id] = t.H; }
      let s = th.state; if (s === "melting" && dirs[th.id] < 0) s = "freezing"; if (s === "boiling" && dirs[th.id] < 0) s = "condensing"; const S = STATE()[s] || ["", s];
      tag.hidden = false; tag.style.left = label.x + "%"; tag.style.top = label.y + "%"; tag.innerHTML = `${S[0]} <b>${S[1]}</b> · ${Math.round(th.T)} °C`;
      q("#lensName").textContent = NAME()[focusId].replace(/^./, c => c.toUpperCase()); q("#lensState").textContent = `${S[0]} ${S[1]}`; q("#lensT").textContent = `${Math.round(th.T)} °C`; q("#lensSay").textContent = LENSTXT()[s] || ""; }
    else { tag.hidden = true; q("#lensName").textContent = ""; q("#lensState").textContent = ""; q("#lensT").textContent = ""; q("#lensSay").textContent = L("Tip: look inside things with the particle lens.", "Consejo: mira dentro de las cosas con la lente de partículas."); }
  }

  q("#quests").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (!b) return; cur = b.dataset.q; sfx.play("click"); const at = { bridge: [-2, 1], fish: [3.6, -3.3], kettle: [7.6, -2.4], choc: [6, 4.4], egg: [1.2, 4.6] }[cur]; if (at && scene) scene.place(...at); if (scene && cur !== "argue") scene.setMode(cur === "bridge" ? -1 : 1); render(); say(HINT()[cur]); });
  q("#mHeat").onclick = () => scene && scene.setMode(1); q("#mCool").onclick = () => scene && scene.setMode(-1); q("#camL").onclick = () => scene && scene.setCam(-1); q("#camR").onclick = () => scene && scene.setCam(1);

  host.append(root); top(); trackStates(); render();
  say(L("Hi! I'm Pip. Move the wand and hold to use it. Can you freeze the stream so I can cross?", "¡Hola! Soy Pip. Mueve la varita y mantenla pulsada para usarla. ¿Puedes congelar el arroyo para que cruce?"));
  q("#credit").textContent = L("All art in this simulation is drawn by code: no photos needed.", "Todo el arte de esta simulación está dibujado por código.");
  initScene(view, { reduced, onEvent, onTick }).then(s => { scene = s; window.__pw = { st, get scene() { return scene; }, doneM, onEvent };
    if (!s) view.innerHTML = `<p class="pw-nogl">${L("3D is not available here. Open this on a computer or tablet with 3D support.", "El 3D no está disponible aquí. Ábrelo en un ordenador o tablet con soporte 3D.")}</p>`; });
}
