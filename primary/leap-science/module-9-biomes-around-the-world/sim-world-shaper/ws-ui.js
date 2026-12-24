/* World Shaper - shape warmth, rain and sea; discover biomes, rescue animals, sort biome/habitat, build a diorama. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene } from "./ws-scene.js?v=1";
import { biomeOf, feel, ANIMALS } from "./ws-model.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const MISSIONS = () => [["explore", "🌍", L("Discover biomes", "Descubre biomas")], ["rescue", "🧳", L("Animal rescue", "Rescata animales")], ["habitat", "🏠", L("Biome or habitat?", "¿Bioma o hábitat?")], ["diorama", "🖼️", L("My diorama", "Mi diorama")]];
const RANKS = () => [[0, L("Map Beginner", "Aprendiz de mapas")], [40, L("Explorer", "Explorador")], [100, L("Biome Expert", "Experto en biomas")], [170, L("World Shaper", "Creador de mundos")]];
const BIOMES = () => ({ desert: ["🏜️", L("Desert", "Desierto"), L("Very dry. Hot days, cold nights. Sand, rocks and cacti that store water.", "Muy seco. Días calurosos y noches frías. Arena, rocas y cactus que guardan agua.")], tundra: ["❄️", L("Tundra", "Tundra"), L("Very cold and windy. Snow, ice and tiny low plants. Few or no trees.", "Muy fría y con viento. Nieve, hielo y plantas pequeñas y bajas. Casi sin árboles.")], forest: ["🌲", L("Forest", "Bosque"), L("Lots of rain and many trees. Forests can be cold pine, leafy or hot rainforest.", "Mucha lluvia y muchos árboles. Puede ser de pinos, de hojas o selva cálida.")], grassland: ["🌾", L("Grassland", "Pradera"), L("Mostly grass, a few trees and some rain. Lots of room to run.", "Casi todo hierba, pocos árboles y algo de lluvia. Mucho espacio para correr.")], aquatic: ["🌊", L("Aquatic", "Acuático"), L("Covered in water: oceans, lakes and rivers. Water plants and swimmers.", "Cubierto de agua: océanos, lagos y ríos. Plantas acuáticas y nadadores.")] });
const NAMES = () => ({ camel: ["🐪", L("Camel", "Camello")], lizard: ["🦎", L("Lizard", "Lagarto")], bear: ["🐻", L("Polar bear", "Oso polar")], fox: ["🦊", L("Arctic fox", "Zorro ártico")], deer: ["🦌", L("Deer", "Ciervo")], monkey: ["🐒", L("Monkey", "Mono")], zebra: ["🦓", L("Zebra", "Cebra")], lion: ["🦁", L("Lion", "León")], fish: ["🐠", L("Fish", "Pez")], turtle: ["🐢", L("Sea turtle", "Tortuga marina")] });
const SAYS = () => ({ happy: L("I love it here!", "¡Me encanta!"), hot: L("Too hot for me!", "¡Demasiado calor!"), cold: L("Brr, too cold!", "¡Brr, demasiado frío!"), dry: L("Too dry for me!", "¡Demasiado seco!"), wet: L("Too much rain for me!", "¡Demasiada lluvia!"), flood: L("I cannot live under water!", "¡No puedo vivir bajo el agua!"), nowater: L("I need water to swim in!", "¡Necesito agua para nadar!") });
const WHY = () => ({ camel: L("A camel saves water and fat for long dry days.", "El camello guarda agua y grasa para los días secos."), monkey: L("A monkey needs a warm, rainy forest full of fruit.", "El mono necesita una selva cálida, lluviosa y con fruta."), bear: L("Thick fur and fat keep the polar bear warm.", "El pelaje grueso y la grasa abrigan al oso polar."), zebra: L("A zebra eats grass and needs open space to run.", "La cebra come hierba y necesita espacio para correr."), turtle: L("A sea turtle swims in warm water.", "La tortuga marina nada en aguas cálidas.") });
const RESCUE = ["camel", "bear", "monkey", "zebra", "turtle"];
const HAB = () => [["🌵", L("The hot, dry desert", "El desierto cálido y seco"), "biome"], ["🕳️", L("A lizard's burrow under a rock", "La madriguera de un lagarto bajo una roca"), "habitat"], ["❄️", L("The whole frozen tundra", "Toda la tundra helada"), "biome"], ["🪺", L("A bird's nest in one tree", "El nido de un pájaro en un árbol"), "habitat"], ["🌳", L("All the rainforests", "Todas las selvas"), "biome"], ["🪨", L("A crab's rock pool", "La charca de un cangrejo entre rocas"), "habitat"]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.found ??= {}; st.saved ??= {}; st.hab ??= 0; st.m ??= "explore"; st.w ??= 50; st.r ??= 50; st.s ??= 0; st.dio ??= { b: "", a: [] };
  const root = document.createElement("div"); root.className = "ws";
  root.innerHTML = `
    <div class="ws-top"><div class="ws-rank"><span aria-hidden="true">🌍</span><div><b id="rname"></b><div class="ws-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="ws-jobs ws-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="ws-game">
      <div><div class="ws-view" id="view"><div class="ws-badge" id="badge"></div><div class="ws-turn"><button type="button" data-t="-1" aria-label="${L("Turn left", "Girar a la izquierda")}">↺</button><button type="button" data-t="1" aria-label="${L("Turn right", "Girar a la derecha")}">↻</button></div></div>
        <div class="ws-dials">${[["w", "🌡️", L("Warmth", "Calor"), L("cold", "frío"), L("hot", "calor")], ["r", "🌧️", L("Rain", "Lluvia"), L("dry", "seco"), L("wet", "lluvioso")], ["s", "🌊", L("Sea", "Mar"), L("land", "tierra"), L("ocean", "océano")]].map(([k, ic, n, lo, hi]) => `<label><span>${ic} <b>${n}</b></span><input type="range" min="0" max="100" step="1" data-k="${k}" value="${st[k]}"><small><i>${lo}</i><i>${hi}</i></small></label>`).join("")}</div></div>
      <div class="ws-side"><div class="ws-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="ws-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, settle = 0, lastB = "";
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "ws-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "ws-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const bio = () => biomeOf(st.w, st.r, st.s);
  const animalsOn = () => st.m === "rescue" ? [RESCUE.find(a => !st.saved[a])].filter(Boolean) : st.m === "diorama" ? st.dio.a : st.m === "explore" ? { desert: ["camel", "lizard"], tundra: ["bear", "fox"], forest: st.w > 66 ? ["monkey"] : ["deer"], grassland: st.w >= 50 ? ["zebra", "lion"] : ["zebra"], aquatic: st.w >= 50 ? ["fish", "turtle"] : ["fish"] }[bio()] : [];
  let shown = [];
  function world() {
    const b = bio(), B = BIOMES()[b];
    q("#badge").textContent = `${B[0]} ${B[1]}`;
    if (!scene) return;
    scene.apply(st.w, st.r, st.s, b);
    const want = animalsOn(); shown.filter(a => !want.includes(a)).forEach(a => scene.removeAnimal(a)); want.forEach(a => { scene.addAnimal(a); scene.mood(a, feel(a, st.w, st.r, st.s)); }); shown = want;
  }
  function check() {
    const b = bio();
    if (st.m === "explore" && !st.found[b]) { st.found[b] = true; st.explored["b_" + b] = true; gain(10); say(`${BIOMES()[b][0]} ${BIOMES()[b][1]}: ${BIOMES()[b][2]}`, "good"); render(); if (Object.keys(st.found).length === 5) setTimeout(() => doneM("explore", L("You made all five biomes! Warmth and rain decide what can live there.", "¡Creaste los cinco biomas! El calor y la lluvia deciden qué puede vivir allí.")), 2600); }
    else if (st.m === "explore" && b !== lastB) say(`${BIOMES()[b][0]} ${BIOMES()[b][1]}: ${BIOMES()[b][2]}`);
    if (st.m === "rescue") { const a = RESCUE.find(x => !st.saved[x]); if (a) { const f = feel(a, st.w, st.r, st.s), N = NAMES()[a]; if (f === "happy") { st.saved[a] = true; st.explored["a_" + a] = true; gain(15); say(`${N[0]} ${SAYS().happy} ${WHY()[a]}`, "good"); if (RESCUE.every(x => st.saved[x])) setTimeout(() => doneM("rescue", L("Every animal is home. Each one is suited to its biome.", "Todos están en casa. Cada animal está adaptado a su bioma.")), 2600); else setTimeout(() => { render(); world(); }, 2800); } else say(`${N[0]} ${N[1]}: “${SAYS()[f]}”`, "bad"); } }
    if (st.m === "diorama") render();
    lastB = b;
  }
  const change = () => { world(); clearTimeout(settle); settle = setTimeout(check, 650); save(); };
  root.querySelectorAll("input[type=range]").forEach(i => { i.oninput = () => { st[i.dataset.k] = +i.value; world(); clearTimeout(settle); settle = setTimeout(check, 650); }; i.onchange = change; });
  root.querySelectorAll(".ws-turn button").forEach(b => b.onclick = () => scene && scene.turn(+b.dataset.t * .6));
  function render() {
    top(); const m = st.m;
    if (m === "explore") panel.innerHTML = `<h3>🌍 ${L("Discover biomes", "Descubre biomas")}</h3><p>${L("A BIOME is a huge part of Earth with its own weather, plants and animals. Move the sliders and make all five!", "Un BIOMA es una zona enorme de la Tierra con su propio clima, plantas y animales. Mueve los controles y crea los cinco.")}</p><div class="ws-cards">${Object.entries(BIOMES()).map(([k, v]) => `<div class="${st.found[k] ? "got" : ""}">${st.found[k] ? `<b>${v[0]} ${v[1]}</b><small>${v[2]}</small>` : "<b>❔</b>"}</div>`).join("")}</div>`;
    if (m === "rescue") { const a = RESCUE.find(x => !st.saved[x]); panel.innerHTML = `<h3>🧳 ${L("Animal rescue", "Rescata animales")}</h3>${a ? `<p class="ws-big">${NAMES()[a][0]} <b>${NAMES()[a][1]}</b> ${L("needs a home. Change the world until it is happy!", "necesita un hogar. ¡Cambia el mundo hasta que esté feliz!")}</p>` : `<p class="ws-got">✅ ${L("All rescued!", "¡Todos rescatados!")}</p>`}<p class="ws-row">${RESCUE.map(x => `<span class="${st.saved[x] ? "got" : ""}">${NAMES()[x][0]}${st.saved[x] ? "✅" : ""}</span>`).join("")}</p>`; }
    if (m === "habitat") { const H = HAB(), h = H[st.hab]; panel.innerHTML = `<h3>🏠 ${L("Biome or habitat?", "¿Bioma o hábitat?")}</h3><p>${L("A biome is HUGE. A habitat is the particular home where one animal lives, inside a biome.", "Un bioma es ENORME. Un hábitat es el hogar concreto donde vive un animal, dentro de un bioma.")}</p>${h ? `<p class="ws-big">${h[0]} ${h[1]}</p><div class="ws-choices"><button type="button" data-h="biome">🌍 ${L("Biome", "Bioma")}</button><button type="button" data-h="habitat">🏠 ${L("Habitat", "Hábitat")}</button></div><p>${st.hab + 1} / ${H.length}</p>` : `<p class="ws-got">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>`}`;
      panel.querySelectorAll("[data-h]").forEach(b => b.onclick = () => { if (b.dataset.h !== h[2]) { sfx.play("wrong"); b.disabled = true; b.classList.add("no"); say("💡 " + L("Is it a huge part of Earth, or one small home?", "¿Es una zona enorme de la Tierra o un hogar pequeño?"), "bad"); return; } st.hab++; st.explored.habitat = true; gain(5); say("✅ " + h[1], "good"); render(); if (st.hab >= H.length) doneM("habitat", L("Biomes are big. Habitats are the homes inside them.", "Los biomas son grandes. Los hábitats son los hogares que hay dentro.")); }); }
    if (m === "diorama") {
      const D = st.dio, ok = D.b && bio() === D.b, good = D.a.filter(a => feel(a, st.w, st.r, st.s) === "happy");
      panel.innerHTML = `<h3>🖼️ ${L("My biome diorama", "Mi diorama de bioma")}</h3><p>${L("1. Choose a biome. 2. Shape the world to match. 3. Add two animals that can live there.", "1. Elige un bioma. 2. Da forma al mundo. 3. Añade dos animales que puedan vivir allí.")}</p><div class="ws-row">${Object.entries(BIOMES()).map(([k, v]) => `<button type="button" data-b="${k}" aria-pressed="${D.b === k}">${v[0]} ${v[1]}</button>`).join("")}</div>${D.b ? `<p class="ws-got">${ok ? "✅" : "⬜"} ${L("The world matches", "El mundo coincide")} &nbsp; ${good.length >= 2 ? "✅" : "⬜"} ${L("Happy animals", "Animales felices")}: ${good.length}/2</p><div class="ws-row">${Object.entries(NAMES()).map(([k, v]) => `<button type="button" data-a="${k}" aria-pressed="${D.a.includes(k)}" aria-label="${v[1]}">${v[0]}<small>${v[1]}</small></button>`).join("")}</div>` : ""}${D.b && ok && good.length >= 2 && good.length === D.a.length && !st.done.diorama ? `<button type="button" class="btn" id="frame">🖼️ ${L("Finish my diorama", "Terminar mi diorama")}</button>` : ""}`;
      panel.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { D.b = b.dataset.b; sfx.play("click"); render(); world(); save(); });
      panel.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { const a = b.dataset.a; D.a = D.a.includes(a) ? D.a.filter(x => x !== a) : [...D.a, a].slice(-3); st.explored.build = true; sfx.play("click"); world(); render(); save(); if (D.a.includes(a)) { const f = feel(a, st.w, st.r, st.s); say(`${NAMES()[a][0]} “${SAYS()[f]}”`, f === "happy" ? "good" : "bad"); } });
      panel.querySelector("#frame")?.addEventListener("click", () => doneM("diorama", L("A real biome diorama: the right climate and animals that belong.", "Un diorama de verdad: el clima adecuado y animales que viven allí.")));
    }
  }
  function finish() {
    if (view.querySelector(".ws-fin")) return; const f = document.createElement("div"); f.className = "ws-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("World shaped!", "¡Mundo creado!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Warmth and rain make biomes, and every animal is suited to its own. Now do the quiz below!", "El calor y la lluvia crean los biomas, y cada animal está adaptado al suyo. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep playing", "Seguir jugando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; view.querySelector(".ws-fin")?.remove(); render(); world(); save();
    say({ explore: L("Hello! You are in charge of the climate. Try the sliders.", "¡Hola! Tú mandas en el clima. Prueba los controles."), rescue: L("An animal is waiting for a home.", "Un animal espera un hogar."), habitat: L("Big or small? Decide!", "¿Grande o pequeño? ¡Decide!"), diorama: L("Now build your own biome.", "Ahora construye tu bioma.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  render(); say(L("Loading your world…", "Cargando tu mundo…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced }) : null; if (!scene) view.classList.add("flat"); window.__ws = { st, scene, go, set(w, r, s) { st.w = w; st.r = r; st.s = s; root.querySelectorAll("input[type=range]").forEach(i => i.value = st[i.dataset.k]); change(); } }; go(st.m); });
}
