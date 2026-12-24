/* Weather Yard - read instruments and chart 10 days, find patterns, dress for the weather, compare weather with climate. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { fmtTemp } from "../../../../engine/locale.js?v=4";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene, KIND_COL } from "./wy-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const KINDS = () => ({ sunny: ["☀️", L("Sunny", "Soleado")], cloudy: ["☁️", L("Cloudy", "Nublado")], rainy: ["🌧️", L("Rainy", "Lluvioso")], windy: ["🌬️", L("Windy", "Ventoso")], snowy: ["❄️", L("Snowy", "Nevado")] });
/* kind, temp C, rain 0-1, wind 0-1 */
const DAYS = [["sunny", 24, 0, .1], ["sunny", 26, 0, .2], ["cloudy", 19, 0, .2], ["rainy", 15, .7, .3], ["sunny", 22, 0, .1], ["windy", 17, 0, 1], ["sunny", 25, 0, .15], ["rainy", 14, .9, .5], ["snowy", 0, .3, .2], ["sunny", 21, 0, .1]];
const MISSIONS = () => [["diary", "📋", L("Weather diary", "Diario del tiempo")], ["pattern", "📊", L("Find patterns", "Busca patrones")], ["dress", "🧥", L("Get ready", "Prepárate")], ["climate", "🗺️", L("Weather or climate?", "¿Tiempo o clima?")]];
const RANKS = () => [[0, L("Cloud Watcher", "Mirador de nubes")], [50, L("Weather Helper", "Ayudante del tiempo")], [130, L("Forecaster", "Meteorólogo")], [210, L("Climate Expert", "Experto en clima")]];
const WEAR = () => ({ tshirt: ["👕", L("T-shirt", "Camiseta")], coat: ["🧥", L("Coat", "Abrigo")], shorts: ["🩳", L("Shorts", "Pantalón corto")], trousers: ["👖", L("Trousers", "Pantalón largo")], sunhat: ["👒", L("Sun hat", "Gorro de sol")], woolhat: ["🧶", L("Woolly hat", "Gorro de lana")], glasses: ["🕶️", L("Sunglasses", "Gafas de sol")], umbrella: ["☂️", L("Umbrella", "Paraguas")], boots: ["👢", L("Boots", "Botas")], gloves: ["🧤", L("Gloves", "Guantes")] });
/* weather, question, needed, not allowed, activity options [emoji,en,es], good index */
const SCEN = () => [
  [["sunny", 30, 0, .1], L("A very hot, sunny day at the park.", "Un día muy caluroso y soleado en el parque."), ["tshirt", "shorts", "sunhat"], ["coat", "woolhat", "gloves"], [["⛸️", L("Ice skating outside", "Patinar sobre hielo al aire libre")], ["💦", L("Water play in the shade", "Jugar con agua a la sombra")]], 1],
  [["rainy", 12, .8, .4], L("A cool, rainy walk to school.", "Un paseo fresco y lluvioso al cole."), ["coat", "boots", "umbrella"], ["shorts", "sunhat", "glasses"], [["🚌", L("Take the bus", "Ir en autobús")], ["🚲", L("Fast bike ride down a slippery hill", "Bajar rápido en bici una cuesta resbaladiza")]], 0],
  [["snowy", -2, .3, .2], L("A freezing, snowy morning.", "Una mañana helada y con nieve."), ["coat", "trousers", "woolhat", "gloves", "boots"], ["shorts", "tshirt", "sunhat"], [["🏖️", L("A picnic on the beach", "Un picnic en la playa")], ["⛄", L("Build a snowman", "Hacer un muñeco de nieve")]], 1],
  [["windy", 16, 0, 1], L("A very windy afternoon.", "Una tarde con mucho viento."), ["coat", "trousers"], ["sunhat", "umbrella"], [["🪁", L("Fly a kite", "Volar una cometa")], ["🃏", L("Build a card tower outside", "Hacer una torre de cartas fuera")]], 0],
];
const PLACES = () => [["🏜️", L("Sunville", "Villa Sol"), ["sunny", "sunny", "sunny", "sunny", "cloudy", "sunny", "windy", "sunny", "sunny", "sunny", "sunny", "rainy"]], ["🌧️", L("Drizzle Bay", "Bahía Llovizna"), ["rainy", "cloudy", "rainy", "rainy", "sunny", "rainy", "windy", "rainy", "cloudy", "rainy", "rainy", "rainy"]]];
const STATEMENTS = () => [[L("It is raining here right now.", "Ahora mismo está lloviendo aquí."), "w"], [L("Deserts are usually dry, year after year.", "Los desiertos suelen ser secos, año tras año."), "c"], [L("Tomorrow will be windy.", "Mañana hará viento."), "w"], [L("Where I live, summers are usually warmer than winters.", "Donde vivo, los veranos suelen ser más cálidos que los inviernos."), "c"], [L("This afternoon feels chilly.", "Esta tarde hace fresco."), "w"], [L("It snows most winters near the North Pole.", "Cerca del Polo Norte nieva casi todos los inviernos."), "c"]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.m ??= "diary"; st.days ??= []; st.pq ??= 0; st.sc ??= 0; st.wear ??= []; st.cl ??= 0; st.seen ??= {}; st.local ??= "";
  const K = KINDS(), W = WEAR(), root = document.createElement("div"); root.className = "wy";
  root.innerHTML = `
    <div class="wy-top"><div class="wy-rank"><span aria-hidden="true">🌦️</span><div><b id="rname"></b><div class="wy-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="wy-jobs wy-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="wy-game">
      <div><div class="wy-view" id="view"><div class="wy-badge" id="badge"></div></div></div>
      <div class="wy-side"><div class="wy-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="wy-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, step = 0, busy = false;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "wy-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "wy-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const nope = (b, msg) => { sfx.play("wrong"); if (b) { b.disabled = true; b.classList.add("no"); } say("💡 " + msg, "bad"); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const tempWord = t => t < 8 ? "cold" : t < 20 ? "mild" : "warm";
  const count = () => st.days.reduce((n, k) => (n[k] = (n[k] || 0) + 1, n), {});
  function world() {
    if (!scene) return; let d = ["sunny", 20, 0, .1], badge = "", wear = [], chart = [];
    if (st.m === "diary") { const i = Math.min(st.days.length, 9); d = DAYS[i]; badge = `📅 ${L("Day", "Día")} ${i + 1}`; chart = st.days; }
    if (st.m === "pattern") { chart = st.days.length ? st.days : DAYS.map(x => x[0]); badge = L("📊 Our weather chart", "📊 Nuestra gráfica"); }
    if (st.m === "dress") { const s = SCEN()[st.sc]; if (s) d = s[0]; wear = st.wear; badge = s ? `${K[d[0]][0]} ${fmtTemp(d[1])}` : "✅"; }
    if (st.m === "climate") { const p = PLACES()[st.cl]; if (p) { chart = p[2].slice(0, st.seen[st.cl] || 0); d = [chart[chart.length - 1] || "sunny", st.cl ? 13 : 29, st.cl ? .6 : 0, .2]; badge = `${p[0]} ${p[1]}`; } else badge = L("🗺️ Climate", "🗺️ Clima"); }
    scene.set({ kind: d[0], t: d[1], rain: d[2], wind: d[3] }); scene.dress(wear.length ? wear : ["tshirt", "trousers"]); scene.setChart(chart); q("#badge").textContent = badge;
  }
  const chartHTML = list => { const n = list.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {}); return `<table class="wy-chart"><caption>${L("Days of each weather", "Días de cada tiempo")}</caption><tbody>${Object.keys(K).map(k => `<tr><th scope="row">${K[k][0]} ${K[k][1]}</th><td><i style="width:${(n[k] || 0) * 14}px;background:${KIND_COL[k]}"></i> ${n[k] || 0}</td></tr>`).join("")}</tbody></table>`; };
  const choices = (arr, attr) => `<div class="wy-choices">${arr.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
  function render() {
    top(); const m = st.m;
    if (m === "diary") {
      const i = st.days.length, d = DAYS[i];
      if (!d) panel.innerHTML = `<h3>📋 ${L("Weather diary", "Diario del tiempo")}</h3><p class="wy-got">✅ ${L("10 days recorded!", "¡10 días registrados!")}</p>${chartHTML(st.days)}`;
      else {
        panel.innerHTML = `<h3>📋 ${L("Day", "Día")} ${i + 1} / 10</h3><p>${L("Look out of the window and at your instruments, then record the day.", "Mira el cielo y tus instrumentos y anota el día.")}</p><ul class="wy-ins"><li>🌡️ ${L("Thermometer", "Termómetro")}: <b>${fmtTemp(d[1])}</b></li><li>🌧️ ${L("Rain gauge", "Pluviómetro")}: <b>${d[2] ? (d[2] > .5 ? L("lots of water", "mucha agua") : L("a little", "un poco")) : L("empty", "vacío")}</b></li><li>🚩 ${L("Windsock", "Manga de viento")}: <b>${d[3] > .7 ? L("sticking straight out", "bien estirada") : d[3] > .25 ? L("lifting a little", "un poco levantada") : L("hanging down", "caída")}</b></li></ul>` +
          (step === 0 ? `<p><b>${L("What is the weather?", "¿Qué tiempo hace?")}</b></p>${choices(Object.entries(K).map(([k, v]) => [k, `${v[0]} ${v[1]}`]), "k")}` : `<p><b>${L("Is it cold, mild or warm?", "¿Hace frío, templado o calor?")}</b></p>${choices([["cold", "🥶 " + L("Cold", "Frío")], ["mild", "🙂 " + L("Mild", "Templado")], ["warm", "🥵 " + L("Warm", "Calor")]], "t")}`);
        panel.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { if (b.dataset.k !== d[0]) return nope(b, L("Look at the sky, the rain gauge and the windsock again.", "Vuelve a mirar el cielo, el pluviómetro y la manga de viento.")); step = 1; st.explored["w_" + d[0]] = true; sfx.play("click"); render(); });
        panel.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { if (b.dataset.t !== tempWord(d[1])) return nope(b, L("Check the thermometer: a tall red line means warm.", "Mira el termómetro: una línea roja alta significa calor.")); step = 0; st.days.push(d[0]); gain(5); say(L("Recorded! Watch your chart grow.", "¡Anotado! Mira cómo crece tu gráfica."), "good"); world(); render(); if (st.days.length === 10) doneM("diary", L("You collected ten days of weather data and made a chart.", "Has recogido diez días de datos y has hecho una gráfica.")); });
      }
    }
    if (m === "pattern") {
      const n = count(), list = st.days.length === 10 ? st.days : DAYS.map(x => x[0]);
      const Qs = [[L("Which weather happened most often?", "¿Qué tiempo hubo más veces?"), [["sunny", "☀️ " + L("Sunny", "Soleado")], ["rainy", "🌧️ " + L("Rainy", "Lluvioso")], ["snowy", "❄️ " + L("Snowy", "Nevado")]], "sunny"],
        [L("How many days were rainy?", "¿Cuántos días llovió?"), [["1", "1"], ["2", "2"], ["5", "5"]], "2"],
        [L("Rainy days compared with sunny days were…", "Comparados con los días de sol, los de lluvia fueron…"), [["cool", L("cooler", "más fríos")], ["hot", L("hotter", "más calurosos")], ["same", L("just the same", "igual")]], "cool"],
        [L("So what will tomorrow most likely be?", "Entonces, ¿cómo será probablemente mañana?"), [["sunny", "☀️ " + L("Sunny", "Soleado")], ["snowy", "❄️ " + L("Snowy", "Nevado")]], "sunny"]];
      const Q = Qs[st.pq];
      panel.innerHTML = `<h3>📊 ${L("Find patterns", "Busca patrones")}</h3>${chartHTML(list)}${Q ? `<p><b>${Q[0]}</b></p>${choices(Q[1], "a")}` : `<p class="wy-got">✅ ${L("Patterns help us make a good guess, but weather can still surprise us.", "Los patrones ayudan a predecir, aunque el tiempo puede sorprendernos.")}</p>`}`;
      panel.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { if (b.dataset.a !== Q[2]) return nope(b, L("Count the blocks in the chart.", "Cuenta los bloques de la gráfica.")); st.pq++; st.explored.pattern_q = true; gain(5); render(); if (st.pq >= Qs.length) doneM("pattern", L("You drew conclusions from your own data.", "Has sacado conclusiones de tus propios datos.")); });
    }
    if (m === "dress") {
      const S = SCEN(), s = S[st.sc];
      if (!s) panel.innerHTML = `<h3>🧥 ${L("Get ready", "Prepárate")}</h3><p class="wy-got">✅ ${L("Ready for any weather!", "¡Listos para cualquier tiempo!")}</p>`;
      else {
        const good = s[2].every(x => st.wear.includes(x)), bad = st.wear.filter(x => s[3].includes(x));
        panel.innerHTML = `<h3>🧥 ${st.sc + 1} / ${S.length}</h3><p class="wy-big">${s[1]}</p><p>${L("Tap clothes to dress your friend.", "Toca la ropa para vestir a tu amigo.")} ${L("Needed", "Faltan")}: ${s[2].filter(x => !st.wear.includes(x)).length}</p><div class="wy-row">${Object.entries(W).map(([k, v]) => `<button type="button" data-c="${k}" aria-pressed="${st.wear.includes(k)}">${v[0]}<small>${v[1]}</small></button>`).join("")}</div>${good && !bad.length ? `<p><b>${L("Now pick a good activity:", "Ahora elige una buena actividad:")}</b></p>${choices(s[4].map((a, i) => [i, `${a[0]} ${a[1]}`]), "act")}` : ""}`;
        panel.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const id = b.dataset.c; if (st.wear.includes(id)) st.wear = st.wear.filter(x => x !== id); else if (s[3].includes(id)) return nope(null, `${W[id][0]} ${L("Not a good idea in this weather!", "¡No es buena idea con este tiempo!")}`); else st.wear.push(id); sfx.play("click"); world(); render(); save(); });
        panel.querySelectorAll("[data-act]").forEach(b => b.onclick = () => { if (+b.dataset.act !== s[5]) return nope(b, L("Is that safe and fun in this weather?", "¿Es seguro y divertido con este tiempo?")); st.sc++; st.wear = []; st.explored["s_" + s[0][0]] = true; gain(10); say(L("Great choice!", "¡Gran elección!"), "good"); world(); render(); if (st.sc >= S.length) doneM("dress", L("You chose clothes and activities to suit the weather.", "Has elegido ropa y actividades según el tiempo.")); });
      }
    }
    if (m === "climate") {
      const P = PLACES(), p = P[st.cl];
      if (p) {
        const n = st.seen[st.cl] || 0;
        panel.innerHTML = `<h3>🗺️ ${p[0]} ${p[1]}</h3><p>${L("WEATHER is what the sky is doing today. CLIMATE is what it is usually like over many years. Watch a whole year here.", "El TIEMPO es lo que hace hoy. El CLIMA es como suele ser durante muchos años. Mira un año entero aquí.")}</p>${chartHTML(p[2].slice(0, n))}${n < 12 ? `<button type="button" class="btn" id="run">▶ ${L("Watch a year", "Ver un año")}</button>` : `<p><b>${L("What is the climate like?", "¿Cómo es el clima?")}</b></p>${choices([["dry", "🏜️ " + L("Mostly sunny and dry", "Casi siempre soleado y seco")], ["wet", "🌧️ " + L("Mostly rainy and cool", "Casi siempre lluvioso y fresco")]], "cl")}`}`;
        panel.querySelector("#run")?.addEventListener("click", () => { if (busy) return; busy = true; const at = st.cl; const tick = () => { if (!root.isConnected || st.m !== "climate" || st.cl !== at) { busy = false; return; } st.seen[at] = (st.seen[at] || 0) + 1; world(); if (st.seen[at] >= 12) { busy = false; render(); save(); } else setTimeout(tick, 300); }; tick(); });
        panel.querySelectorAll("[data-cl]").forEach(b => b.onclick = () => { if (b.dataset.cl !== (st.cl ? "wet" : "dry")) return nope(b, L("Which weather appears the most over the year?", "¿Qué tiempo aparece más en todo el año?")); st.explored["c_" + st.cl] = true; st.cl++; gain(10); say(st.cl === 1 ? L("Right. Sunville still had one rainy month: that was weather, not climate.", "Correcto. Villa Sol tuvo un mes de lluvia: eso fue el tiempo, no el clima.") : L("Right!", "¡Correcto!"), "good"); world(); render(); });
      } else {
        const S = STATEMENTS(), i = st.cl - P.length, s = S[i];
        panel.innerHTML = `<h3>🗺️ ${L("Weather or climate?", "¿Tiempo o clima?")}</h3>${s ? `<p class="wy-big">“${s[0]}”</p>${choices([["w", "🌦️ " + L("Weather", "Tiempo")], ["c", "🗺️ " + L("Climate", "Clima")]], "wc")}<p>${i + 1} / ${S.length}</p>` : `<p class="wy-got">✅ ${L("Sorted!", "¡Clasificado!")}</p>`}<label class="wy-local">${L("My local climate: around here it is usually…", "Mi clima: por aquí suele hacer…")}<input id="local" maxlength="80" value="${st.local.replace(/"/g, "&quot;")}"></label>`;
        panel.querySelectorAll("[data-wc]").forEach(b => b.onclick = () => { if (b.dataset.wc !== s[1]) return nope(b, L("One day or moment is weather. Usual, year after year, is climate.", "Un día o un momento es el tiempo. Lo habitual, año tras año, es el clima.")); st.cl++; gain(5); render(); if (i + 1 >= S.length) doneM("climate", L("Weather changes day to day; climate is the long-term pattern.", "El tiempo cambia cada día; el clima es el patrón a largo plazo.")); });
        const inp = panel.querySelector("#local"); inp.oninput = () => { st.local = inp.value; if (inp.value.trim()) st.explored.local = true; save(); };
      }
    }
  }
  function finish() {
    if (view.querySelector(".wy-fin")) return; const f = document.createElement("div"); f.className = "wy-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("Forecast complete!", "¡Previsión completada!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Weather changes daily; climate is the long pattern. Now do the quiz below!", "El tiempo cambia cada día; el clima es el patrón. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; step = 0; view.querySelector(".wy-fin")?.remove(); render(); world(); save();
    say({ diary: L("Welcome to your weather station!", "¡Bienvenido a tu estación del tiempo!"), pattern: L("What does your chart tell you?", "¿Qué te dice tu gráfica?"), dress: L("What should we wear today?", "¿Qué nos ponemos hoy?"), climate: L("One day, or many years?", "¿Un día o muchos años?") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Opening your weather station…", "Abriendo tu estación…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); window.__wy = { st, scene, go }; go(st.m); });
}
