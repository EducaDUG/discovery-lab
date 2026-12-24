/* Sky Machine - move the Sun, spin the Earth, swing the Moon, turn the seasons, sort quick and slow Earth changes. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { hemisphere } from "../../../../engine/locale.js?v=4";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene } from "./sm-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const south = () => hemisphere() === "south";
const MISSIONS = () => [["sun", "☀️", L("Sun patterns", "El Sol")], ["moon", "🌙", L("Moon patterns", "La Luna")], ["season", "🍂", L("Seasons", "Estaciones")], ["change", "🌋", L("Earth changes", "La Tierra cambia")]];
const RANKS = () => [[0, L("Sky Spotter", "Mirador del cielo")], [50, L("Star Scout", "Explorador de estrellas")], [130, L("Moon Mapper", "Cartógrafo lunar")], [210, L("Sky Master", "Maestro del cielo")]];
const PHASES = () => [[0, L("New moon", "Luna nueva")], [90, L("First quarter", "Cuarto creciente")], [180, L("Full moon", "Luna llena")], [270, L("Last quarter", "Cuarto menguante")]];
const SEASONS = () => ({ spring: ["🌸", L("Spring", "Primavera"), "06:00", "18:00", L("Milder days, new leaves and blossom, some showers.", "Días más suaves, hojas nuevas, flores y algunas lluvias.")], summer: ["☀️", L("Summer", "Verano"), "05:00", "20:00", L("Warmest season. The Sun rises early, climbs high and sets late.", "La estación más cálida. El Sol sale pronto, sube mucho y se pone tarde.")], autumn: ["🍂", L("Autumn", "Otoño"), "06:00", "18:00", L("Cooler days; many leaves change colour and fall.", "Días más frescos; muchas hojas cambian de color y caen.")], winter: ["❄️", L("Winter", "Invierno"), "08:00", "16:00", L("Coldest season. The Sun rises late, stays low and sets early.", "La estación más fría. El Sol sale tarde, queda bajo y se pone pronto.")] });
const EVENTS = () => [["🌋", L("A volcano erupts", "Un volcán entra en erupción"), "q"], ["🏞️", L("A river carves a deep valley", "Un río excava un valle profundo"), "s"], ["🌊", L("A flood washes a bank away", "Una inundación arrastra una orilla"), "q"], ["⛰️", L("Wind and rain wear down a mountain", "El viento y la lluvia desgastan una montaña"), "s"], ["💥", L("An earthquake cracks a road", "Un terremoto agrieta una carretera"), "q"], ["🏖️", L("Waves turn rocks into sand", "Las olas convierten rocas en arena"), "s"]];
const READY = () => [["🔦", L("Torch", "Linterna"), 1], ["💧", L("Drinking water", "Agua para beber"), 1], ["🩹", L("First aid kit", "Botiquín"), 1], ["📻", L("Radio", "Radio"), 1], ["🥫", L("Tinned food", "Comida en lata"), 1], ["🎮", L("Video game", "Videojuego"), 0], ["🍦", L("Ice cream", "Helado"), 0], ["🪁", L("Kite", "Cometa"), 0]];

/* what the Moon looks like from Earth at a given angle (0 new, 180 full) */
function moonSVG(a, size = 120) {
  const r = 46, c = Math.cos(a * Math.PI / 180), rx = Math.abs(c) * r, wax = a <= 180;
  const lit = `M50 ${50 - r} A${r} ${r} 0 0 1 50 ${50 + r} A${rx} ${r} 0 0 ${c > 0 ? 0 : 1} 50 ${50 - r}Z`;
  const flip = wax === south();
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="#2b3050"/><path d="${lit}" fill="#f6f1d5"${flip ? ' transform="matrix(-1,0,0,1,100,0)"' : ""}/></svg>`;
}

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "sun"; st.sunStep ??= 0; st.seenH ??= {}; st.hour ??= 9; st.spin ??= .5; st.moon ??= 90; st.mStep ??= 0; st.order ??= []; st.season ??= "summer"; st.seenS ??= {}; st.sq ??= 0; st.ev ??= 0; st.kit ??= [];
  const root = document.createElement("div"); root.className = "sm";
  root.innerHTML = `
    <div class="sm-top"><div class="sm-rank"><span aria-hidden="true">🔭</span><div><b id="rname"></b><div class="sm-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="sm-jobs sm-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="sm-game">
      <div><div class="sm-view" id="view"><div class="sm-badge" id="badge"></div><div class="sm-moonview" id="mv" hidden></div></div><label class="sm-dial" id="dialw"><span id="dialn"></span><input type="range" id="dial"></label></div>
      <div class="sm-side"><div class="sm-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="sm-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach"), dial = q("#dial");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "sm-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "sm-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const choices = (arr, attr) => `<div class="sm-choices">${arr.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
  const on = (attr, fn) => panel.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => fn(b.dataset[attr], b));
  const hh = h => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;
  const spinTime = () => hh(Math.round(st.spin * 48) / 2 % 24);
  const spinWord = () => { const h = st.spin * 24 % 24; return h < 5 || h > 19 ? L("night", "noche") : h < 8 ? L("sunrise", "amanecer") : h > 16 ? L("sunset", "atardecer") : L("day", "día"); };
  const spinMode = () => st.m === "sun" && st.sunStep >= 2;

  function world() {
    const m = st.m, w = q("#dialw"), mv = q("#mv"); let badge = "", cfg = null;
    mv.hidden = m !== "moon";
    if (m === "sun" && !spinMode()) cfg = [5, 19, .5, st.hour, "🕘 " + L("Time of day", "Hora del día")];
    if (spinMode()) cfg = [0, 1, .0208, st.spin, "🌍 " + L("Spin the Earth", "Gira la Tierra")];
    if (m === "moon") cfg = [0, 360, 45, st.moon, "🌙 " + L("Move the Moon around the Earth", "Mueve la Luna alrededor de la Tierra")];
    w.hidden = !cfg; if (cfg) { [dial.min, dial.max, dial.step] = cfg; dial.value = cfg[3]; q("#dialn").textContent = cfg[4]; }
    const space = spinMode() || m === "moon";
    if (m === "sun") badge = spinMode() ? `🔴 ${L("You", "Tú")}: ${spinTime()} · ${spinWord()}` : `🕘 ${hh(st.hour)}`;
    if (m === "moon") { const p = PHASES().find(x => x[0] === st.moon % 360); badge = "🌍 " + L("Seen from above", "Visto desde arriba"); mv.innerHTML = `<small>${L("From Earth you see", "Desde la Tierra se ve")}</small>${moonSVG(st.moon % 360, 96)}<b>${p ? p[1] : st.moon % 360 < 180 ? L("growing", "creciendo") : L("shrinking", "menguando")}</b>`; }
    if (m === "season") { const s = SEASONS()[st.season]; badge = `${s[0]} ${s[1]} · 🌅 ${s[2]} · 🌇 ${s[3]}`; }
    if (m === "change") badge = "🌋 " + L("Earth keeps changing", "La Tierra no deja de cambiar");
    q("#badge").textContent = badge;
    scene?.set({ view: space ? "space" : "ground", moonOn: m === "moon", hour: m === "season" ? 12 : m === "change" ? 10 : st.hour, season: m === "season" ? st.season : "summer", spin: st.spin, moon: st.moon });
  }
  function move(v) {
    if (spinMode()) { st.spin = ((v % 1) + 1) % 1; const w = spinWord(); st.seenH["p_" + w] = true; if (Object.keys(st.seenH).filter(k => k.startsWith("p_")).length >= 4) st.explored.spin = true; }
    else if (st.m === "sun") { st.hour = v; if (v <= 7) st.seenH.m = 1; if (v >= 11 && v <= 13) st.seenH.n = 1; if (v >= 17) st.seenH.e = 1; }
    else if (st.m === "moon") { st.moon = v; if (PHASES().some(p => p[0] === v % 360)) st.explored["ph_" + (v % 360)] = true; }
    world(); save(); if (st.m === "moon" || (st.m === "sun" && (st.sunStep === 0 || spinMode()))) render();
  }
  dial.oninput = () => move(+dial.value);

  function render() {
    top(); const m = st.m;
    if (m === "sun") {
      const s = st.sunStep, got = ["m", "n", "e"].filter(k => st.seenH[k]).length, modes = Object.keys(st.seenH).filter(k => k.startsWith("p_")).length;
      let h = `<h3>☀️ ${L("Sun patterns", "El Sol")}</h3>`;
      if (s === 0) h += `<p>${L("Slide the time. Watch where the Sun is in the morning, at midday and in the evening.", "Mueve la hora. Mira dónde está el Sol por la mañana, a mediodía y por la tarde.")}</p><p class="sm-got">👀 ${got}/3</p>${got === 3 ? `<p><b>${L("Why does the Sun SEEM to move? Predict!", "¿Por qué PARECE que el Sol se mueve? ¡Predice!")}</b></p>${choices([["a", L("The Sun flies round our garden", "El Sol vuela alrededor del jardín")], ["b", L("The Earth is spinning", "La Tierra está girando")], ["c", L("Clouds push the Sun", "Las nubes empujan el Sol")]], "pr")}` : ""}`;
      if (s === 2) h += `<p>${L("Now you are in space. The red person is YOU. Spin the Earth (slide or drag) until you have had day, sunset, night and sunrise.", "Ahora estás en el espacio. La persona roja eres TÚ. Gira la Tierra (desliza o arrastra) hasta pasar por el día, el atardecer, la noche y el amanecer.")}</p><p class="sm-got">🌍 ${modes}/4</p>${modes >= 4 ? `<p><b>${L("When is it night for you?", "¿Cuándo es de noche para ti?")}</b></p>${choices([["a", L("When your side faces away from the Sun", "Cuando tu lado mira en dirección contraria al Sol")], ["b", L("When the Sun switches off", "Cuando el Sol se apaga")]], "nt")}` : ""}<p class="sm-tip">🧍 ${L("Try it with your body: a lamp is the Sun, you are the Earth. Turn slowly on the spot.", "Pruébalo con tu cuerpo: una lámpara es el Sol y tú eres la Tierra. Gira despacio.")}</p>`;
      if (s === 3) h += `<p class="sm-got">✅ ${L("The Sun seems to cross the sky because the Earth spins once a day. It rises in the east and sets in the west.", "El Sol parece cruzar el cielo porque la Tierra gira una vez al día. Sale por el este y se pone por el oeste.")}</p>`;
      panel.innerHTML = h;
      on("pr", (v, b) => { st.explored.predict = true; if (v !== "b") return nope(b, L("Good try. Think: what are we standing on?", "Buen intento. Piensa: ¿sobre qué estamos?")); st.sunStep = 2; st.spin = .5; gain(10); world(); render(); say(L("Yes! Let's go to space and check.", "¡Sí! Vamos al espacio a comprobarlo."), "good"); });
      on("nt", (v, b) => { if (v !== "a") return nope(b, L("The Sun is always shining. Spin again and look.", "El Sol siempre brilla. Gira otra vez y mira.")); st.sunStep = 3; world(); render(); doneM("sun", L("Day and night happen because the Earth spins.", "El día y la noche ocurren porque la Tierra gira.")); });
    }
    if (m === "moon") {
      const P = PHASES(), t = P[st.mStep];
      let h = `<h3>🌙 ${L("Moon patterns", "La Luna")}</h3>`;
      if (t) h += `<p>${L("The Moon does not make its own light: the Sun lights half of it. Move it round and make this shape:", "La Luna no da luz propia: el Sol ilumina la mitad. Muévela y consigue esta forma:")}</p><p class="sm-target">${moonSVG(t[0], 90)}<b>${t[1]}</b></p><button type="button" class="btn" id="chk">📸 ${L("That's it!", "¡Ya está!")}</button>`;
      else if (st.order.length < 4) h += `<p><b>${L("Illustrate the pattern: tap the phases in order, starting with the new moon.", "Dibuja el patrón: toca las fases en orden, empezando por la luna nueva.")}</b></p><p class="sm-row">${st.order.map(a => moonSVG(a, 48)).join("") || "…"}</p><div class="sm-row">${[180, 0, 270, 90].filter(a => !st.order.includes(a)).map(a => `<button type="button" data-o="${a}">${moonSVG(a, 56)}<small>${P.find(x => x[0] === a)[1]}</small></button>`).join("")}</div>`;
      else h += `<p class="sm-row">${st.order.map(a => moonSVG(a, 56)).join("")}</p><p class="sm-got">✅ ${L("The phases repeat about once a month.", "Las fases se repiten más o menos cada mes.")}</p><p class="sm-tip">🌌 ${L("With a grown-up, look for the real Moon tonight and draw what you see.", "Con un adulto, busca la Luna esta noche y dibuja lo que veas.")}</p>`;
      panel.innerHTML = h;
      panel.querySelector("#chk")?.addEventListener("click", () => { if (st.moon % 360 !== t[0]) return nope(null, L("Not quite. Compare the small picture with yours.", "Casi. Compara el dibujo pequeño con el tuyo.")); st.mStep++; gain(5); render(); say(L("Snap! You made it.", "¡Clic! Lo lograste."), "good"); });
      on("o", (v, b) => { const want = P[st.order.length][0]; if (+v !== want) return nope(b, L("What comes next as the Moon goes round?", "¿Qué viene después al girar la Luna?")); st.order.push(+v); gain(5); render(); if (st.order.length === 4) doneM("moon", L("You drew the moon's repeating pattern.", "Has ordenado el patrón de la Luna.")); });
    }
    if (m === "season") {
      const S = SEASONS(), seen = Object.keys(st.seenS).length, Q = [[L("In which season are days longest?", "¿En qué estación son más largos los días?"), "summer"], [L("In which season does the Sun set earliest?", "¿En qué estación se pone antes el Sol?"), "winter"], [L("In which season do many leaves fall?", "¿En qué estación caen muchas hojas?"), "autumn"]][st.sq];
      panel.innerHTML = `<h3>🍂 ${L("Seasons", "Estaciones")}</h3><p>${L("Visit every season. Watch the tree, the Sun's height and the sunrise and sunset times (example times).", "Visita cada estación. Mira el árbol, la altura del Sol y las horas de salida y puesta (ejemplos).")}</p><div class="sm-row">${Object.entries(S).map(([k, v]) => `<button type="button" data-s="${k}" aria-pressed="${st.season === k}">${v[0]}<small>${v[1]}</small></button>`).join("")}</div><p class="sm-got">${S[st.season][4]}</p>${seen >= 4 ? (Q ? `<p><b>${Q[0]}</b></p>${choices(Object.entries(S).map(([k, v]) => [k, `${v[0]} ${v[1]}`]), "a")}` : `<p class="sm-got">✅ ${L("Seasons come round in the same order every year.", "Las estaciones vuelven en el mismo orden cada año.")}</p>`) : `<p>${seen}/4</p>`}`;
      on("s", v => { st.season = v; st.seenS[v] = true; st.explored["se_" + v] = true; sfx.play("click"); world(); render(); save(); });
      on("a", (v, b) => { if (v !== Q[1]) return nope(b, L("Visit the seasons again and compare the times.", "Vuelve a las estaciones y compara las horas.")); st.sq++; gain(5); render(); if (st.sq >= 3) doneM("season", L("Sunrise, sunset and weather follow a yearly pattern.", "La salida, la puesta y el tiempo siguen un patrón anual.")); });
    }
    if (m === "change") {
      const E = EVENTS(), e = E[st.ev], R = READY(), need = R.filter(r => r[2]).length;
      panel.innerHTML = `<h3>🌋 ${L("Earth changes", "La Tierra cambia")}</h3>${e ? `<p>${L("Weather and other forces change the Earth. Is this QUICK (minutes or days) or SLOW (many, many years)?", "El tiempo y otras fuerzas cambian la Tierra. ¿Es RÁPIDO (minutos o días) o LENTO (muchísimos años)?")}</p><p class="sm-big">${e[0]} ${e[1]}</p>${choices([["q", "⚡ " + L("Quick", "Rápido")], ["s", "🐢 " + L("Slow", "Lento")]], "c")}<p>${st.ev + 1} / ${E.length}</p>` : `<p><b>${L("Get ready for a big storm: pack the 5 useful things.", "Prepárate para una gran tormenta: mete las 5 cosas útiles.")}</b></p><div class="sm-row">${R.map((r, i) => `<button type="button" data-k="${i}" aria-pressed="${st.kit.includes(i)}">${r[0]}<small>${r[1]}</small></button>`).join("")}</div><p class="sm-got">🎒 ${st.kit.length}/${need}</p>`}`;
      on("c", (v, b) => { if (v !== e[2]) return nope(b, L("How long would that take to happen?", "¿Cuánto tardaría en pasar?")); st.ev++; st.explored.events = true; gain(5); render(); say(v === "q" ? L("Quick: you could watch it happen.", "Rápido: podrías verlo pasar.") : L("Slow: it takes many lifetimes.", "Lento: tarda muchísimas vidas."), "good"); });
      on("k", (v, b) => { const i = +v; if (!R[i][2]) return nope(b, L("Would that help in an emergency?", "¿Ayudaría en una emergencia?")); if (!st.kit.includes(i)) { st.kit.push(i); gain(3); } render(); if (st.kit.length >= need) doneM("change", L("Some changes are quick, some slow, and we can be prepared.", "Unos cambios son rápidos, otros lentos, y podemos prepararnos.")); });
    }
  }
  function finish() {
    if (view.querySelector(".sm-fin")) return; const f = document.createElement("div"); f.className = "sm-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("Sky machine mastered!", "¡Máquina del cielo dominada!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Day, month and year all have patterns. Now do the quiz below!", "El día, el mes y el año tienen patrones. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; view.querySelector(".sm-fin")?.remove(); world(); render(); save();
    say({ sun: L("Good morning! Move the time and watch the Sun.", "¡Buenos días! Mueve la hora y mira el Sol."), moon: L("Swing the Moon round the Earth.", "Mueve la Luna alrededor de la Tierra."), season: L("Turn the year.", "Recorre el año."), change: L("Quick or slow?", "¿Rápido o lento?") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Winding up the sky machine…", "Dando cuerda a la máquina del cielo…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced, south }) : null; if (!scene) view.classList.add("flat"); else scene.onDrag(d => { if (spinMode()) move(st.spin + d); }); window.__sm = { st, scene, go, move }; go(st.m); });
}
