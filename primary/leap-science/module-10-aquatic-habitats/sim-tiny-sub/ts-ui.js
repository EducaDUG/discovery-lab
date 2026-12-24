/* Tiny Sub - scan salt water and a wetland (living / not living), compare the waters, then plan and build an aquatic habitat. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene } from "./ts-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
/* id: [emoji, name, living, waters(s,f), fact] */
const T = () => ({
  clownfish: ["🐠", L("Clownfish", "Pez payaso"), 1, "s", L("It swims, eats and has babies: it is living.", "Nada, come y tiene crías: es un ser vivo.")],
  turtle: ["🐢", L("Sea turtle", "Tortuga marina"), 1, "s", L("It breathes air and lives in the sea.", "Respira aire y vive en el mar.")],
  octopus: ["🐙", L("Octopus", "Pulpo"), 1, "s", L("A living animal with eight arms.", "Un animal con ocho brazos.")],
  coral: ["🌺", L("Coral", "Coral"), 1, "s", L("It looks like rock, but coral is made of tiny living animals!", "Parece una roca, ¡pero el coral son animales diminutos!")],
  seaweed: ["🌿", L("Seaweed", "Alga marina"), 1, "s", L("It grows using sunlight: it is living.", "Crece con la luz del sol: es un ser vivo.")],
  crab: ["🦀", L("Crab", "Cangrejo"), 1, "s", L("It moves and eats: it is living.", "Se mueve y come: es un ser vivo.")],
  frog: ["🐸", L("Frog", "Rana"), 1, "f", L("A frog lives in wetlands and lays eggs in water.", "La rana vive en humedales y pone huevos en el agua.")],
  duck: ["🦆", L("Duck", "Pato"), 1, "f", L("It paddles and eats water plants.", "Nada y come plantas acuáticas.")],
  dragonfly: ["🦟", L("Dragonfly", "Libélula"), 1, "f", L("Its babies grow under the water.", "Sus crías crecen bajo el agua.")],
  minnow: ["🐟", L("Minnow", "Pececillo de río"), 1, "f", L("A small fresh-water fish.", "Un pez pequeño de agua dulce.")],
  lily: ["🌸", L("Water lily", "Nenúfar"), 1, "f", L("A plant with leaves that float.", "Una planta con hojas que flotan.")],
  cattail: ["🌾", L("Cattail", "Totora"), 1, "f", L("A tall wetland plant.", "Una planta alta de humedal.")],
  rock: ["⛰️", L("Rock", "Roca"), 0, "sf", L("It does not eat or grow: not living. It makes a good hiding place.", "No come ni crece: no está vivo. Sirve de escondite.")],
  sand: ["🏖️", L("Sand", "Arena"), 0, "s", L("Tiny bits of rock and shell: not living.", "Trocitos de roca y concha: no está viva.")],
  mud: ["🟤", L("Mud", "Barro"), 0, "f", L("Soil and water: not living, but plants root in it.", "Tierra y agua: no está vivo, pero las plantas echan raíces en él.")],
  shell: ["🐚", L("Empty shell", "Concha vacía"), 0, "s", L("An animal made it, but the empty shell is not alive.", "La hizo un animal, pero la concha vacía no está viva.")],
  bubbles: ["💨", L("Air bubbles", "Burbujas de aire"), 0, "sf", L("Air is not living, but animals need it.", "El aire no está vivo, pero los animales lo necesitan.")],
  log: ["🌲", L("Fallen log", "Tronco caído"), 0, "f", L("The tree it came from was alive; this dead log is a non-living home now.", "Vino de un árbol vivo; ahora es un tronco muerto que sirve de refugio.")],
});
/* [id,x,y(null=floor),z,scale] */
const SITES = {
  sea: ["salt", [["clownfish", -3, .6], ["turtle", 4.5, 1.8, -.5], ["octopus", -7.5, null], ["coral", -3.5, null, -.6], ["seaweed", 8.5, null, -.8], ["crab", 1, null, .8], ["rock", 5, null, -.8], ["shell", -1.4, null, 1], ["bubbles", 9.8, -2], ["sand", -9.8, null]]],
  wet: ["fresh", [["frog", -3.4, null, .6], ["duck", 3.5, 3.55], ["dragonfly", -7, 2.6], ["minnow", 0, -.6], ["lily", -1.4, 3.6, -.6], ["cattail", 9, null, -.8], ["mud", 3.5, null, .4], ["log", -8, null], ["rock", 6.4, null, -.8], ["bubbles", -10, -2]]],
};
const MISSIONS = () => [["sea", "🌊", L("Salt water dive", "Inmersión en el mar")], ["wet", "🐸", L("Wetland dive", "Inmersión en el humedal")], ["compare", "🧂", L("Salt or fresh?", "¿Salada o dulce?")], ["build", "🛠️", L("Build a habitat", "Construye un hábitat")]];
const RANKS = () => [[0, L("Cabin Cadet", "Grumete")], [50, L("Diver", "Buceador")], [130, L("Reef Ranger", "Guardián del arrecife")], [210, L("Captain", "Capitán")]];
const SORT = () => [["clownfish", "s"], ["frog", "f"], ["rock", "b"], ["coral", "s"], ["cattail", "f"], ["bubbles", "b"], ["crab", "s"], ["mud", "f"]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.log ??= {}; st.m ??= "sea"; st.sort ??= 0; st.plan ??= { w: "", add: [] };
  const I = T(), root = document.createElement("div"); root.className = "ts";
  root.innerHTML = `
    <div class="ts-top"><div class="ts-rank"><span aria-hidden="true">🤿</span><div><b id="rname"></b><div class="ts-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="ts-jobs ts-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="ts-game">
      <div><div class="ts-view" id="view"><div class="ts-badge" id="badge"></div></div>
        <div class="ts-ctrl" id="ctrl"><div class="ts-arrows">${[["0,1", "▲", L("up", "arriba")], ["-1,0", "◀", L("left", "izquierda")], ["0,-1", "▼", L("down", "abajo")], ["1,0", "▶", L("right", "derecha")]].map(([d, s, n]) => `<button type="button" data-d="${d}" aria-label="${L("Steer", "Mover")} ${n}">${s}</button>`).join("")}</div><button type="button" class="ts-scan" id="scan">📡 ${L("Scan (Space)", "Escanear (Espacio)")}</button><div class="ts-find" id="find" role="group" aria-label="${L("Steer to", "Ir a")}"></div></div></div>
      <div class="ts-side"><div class="ts-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🧭</span><span id="say"></span></div><div class="ts-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, saveT = 0, pending = null;
  const held = new Set(), keys = {};
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 200); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "ts-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "ts-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); render(); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); };
  const isDive = () => st.m === "sea" || st.m === "wet";
  const logged = m => SITES[m][1].filter(s => st.log[m + ":" + s[0]]);
  function world() {
    q("#ctrl").hidden = st.m === "compare" || st.m === "build";
    q("#badge").textContent = st.m === "wet" ? L("🐸 Wetland: fresh water", "🐸 Humedal: agua dulce") : st.m === "build" && st.plan.w === "f" ? L("🛠️ My fresh-water tank", "🛠️ Mi acuario de agua dulce") : st.m === "build" ? L("🛠️ My salt-water tank", "🛠️ Mi acuario de agua salada") : L("🌊 Sea: salt water", "🌊 Mar: agua salada");
    if (!scene) return;
    if (isDive()) { const [w, list] = SITES[st.m]; scene.load(w, list.map(s => [s[0], ...s])); logged(st.m).forEach(s => scene.mark(s[0], I[s[0]][2] ? "💚" : "⚪")); }
    else if (st.m === "compare") { const s = SORT()[st.sort]; scene.load(s && s[1] === "f" ? "fresh" : "salt", []); if (s) scene.add(["c", s[0], 0, ["rock", "mud", "coral", "cattail", "crab"].includes(s[0]) ? null : 0, 0, 1.8]); }
    else { scene.load(st.plan.w === "f" ? "fresh" : "salt", []); st.plan.add.forEach(place); }
  }
  function place(id, i) { const floorish = ["coral", "seaweed", "crab", "rock", "sand", "mud", "shell", "log", "cattail", "frog", "octopus"].includes(id); scene.add([id, id, [-7, 4.5, -2.5, 7.5, 1, -5, 8.8, -9][i % 8], floorish ? null : id === "lily" || id === "duck" ? 3.55 : [-.5, 1.6, .4, -1.8][i % 4], 0, 1]); }
  function doScan() {
    if (!isDive() || !scene || pending) return; scene.ping(); sfx.play("click");
    const id = scene.near(); if (!id) return say(L("Nothing close. Steer nearer and scan again.", "No hay nada cerca. Acércate y escanea otra vez."));
    if (st.log[st.m + ":" + id]) return say(`${I[id][0]} ${I[id][1]}: ${I[id][4]}`);
    pending = id; say(`📡 ${I[id][0]} ${I[id][1]}. ${L("Is it living or not living?", "¿Está vivo o no está vivo?")}`); render(); panel.querySelector("[data-l]")?.focus({ preventScroll: true });
  }
  function answer(living) {
    const id = pending; if (!id) return;
    if (!!I[id][2] !== living) { sfx.play("wrong"); say("💡 " + L("Living things eat, grow and make more of their kind. Think again!", "Los seres vivos comen, crecen y se reproducen. ¡Piensa otra vez!"), "bad"); return; }
    pending = null; st.log[st.m + ":" + id] = true; st.explored["x_" + id] = true; scene.mark(id, living ? "💚" : "⚪"); gain(5); say("✅ " + I[id][4], "good"); render();
    if (logged(st.m).length >= 7) setTimeout(() => doneM(st.m, st.m === "sea" ? L("Salt water has living things like fish and coral, and non-living things like sand and rocks.", "En el agua salada hay seres vivos, como peces y coral, y cosas sin vida, como arena y rocas.") : L("A wetland has frogs, ducks and reeds, plus mud, logs and rocks.", "Un humedal tiene ranas, patos y juncos, además de barro, troncos y rocas.")), 2000);
  }
  function render() {
    top(); const m = st.m;
    if (isDive()) {
      const list = SITES[m][1], got = logged(m);
      panel.innerHTML = `<h3>${m === "sea" ? "🌊 " + L("Salt water dive", "Inmersión en el mar") : "🐸 " + L("Wetland dive", "Inmersión en el humedal")}</h3>${pending ? `<p class="ts-big">${I[pending][0]} <b>${I[pending][1]}</b></p><div class="ts-choices"><button type="button" data-l="1">💚 ${L("Living", "Vivo")}</button><button type="button" data-l="0">⚪ ${L("Not living", "Sin vida")}</button></div>` : `<p>${L("Steer your sub with the arrows (or tap the water). Get close and SCAN. Log 7 things!", "Mueve el submarino con las flechas (o toca el agua). Acércate y ESCANEA. ¡Registra 7 cosas!")}</p>`}<p class="ts-got">📋 ${got.length}/7</p><div class="ts-log"><div><b>💚 ${L("Living", "Vivos")}</b>${got.filter(s => I[s[0]][2]).map(s => `<span>${I[s[0]][0]} ${I[s[0]][1]}</span>`).join("")}</div><div><b>⚪ ${L("Not living", "Sin vida")}</b>${got.filter(s => !I[s[0]][2]).map(s => `<span>${I[s[0]][0]} ${I[s[0]][1]}</span>`).join("")}</div></div>`;
      panel.querySelectorAll("[data-l]").forEach(b => b.onclick = () => answer(b.dataset.l === "1"));
      q("#find").innerHTML = `<small>${L("Or steer to:", "O ve hacia:")}</small>` + list.map(s => `<button type="button" data-go="${s[0]}" aria-label="${I[s[0]][1]}">${I[s[0]][0]}</button>`).join("");
    }
    if (m === "compare") {
      const S = SORT(), s = S[st.sort];
      panel.innerHTML = `<h3>🧂 ${L("Salt or fresh?", "¿Salada o dulce?")}</h3><p>${L("The sea is SALT water. Wetlands like ponds and marshes often have FRESH water (some are salty). Where could you find this?", "El mar es agua SALADA. Los humedales, como charcas y pantanos, suelen tener agua DULCE (algunos son salados). ¿Dónde encontrarías esto?")}</p>${s ? `<p class="ts-big">${I[s[0]][0]} ${I[s[0]][1]}</p><div class="ts-choices"><button type="button" data-w="s">🌊 ${L("Sea", "Mar")}</button><button type="button" data-w="f">🐸 ${L("Fresh wetland", "Humedal dulce")}</button><button type="button" data-w="b">✨ ${L("Both", "Los dos")}</button></div><p>${st.sort + 1} / ${S.length}</p>` : `<p class="ts-got">✅ ${L("Sorted!", "¡Clasificado!")}</p>`}`;
      panel.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { if (b.dataset.w !== s[1]) { sfx.play("wrong"); b.disabled = true; b.classList.add("no"); return say("💡 " + L("Think about where you saw it on your dives.", "Piensa dónde lo viste en tus inmersiones."), "bad"); } st.sort++; st.explored.sorting = true; gain(5); say("✅ " + I[s[0]][4], "good"); world(); render(); if (st.sort >= S.length) doneM("compare", L("Both waters have living and non-living things, but many creatures can only live in one of them.", "Las dos aguas tienen seres vivos y cosas sin vida, pero muchos animales solo pueden vivir en una.")); });
    }
    if (m === "build") {
      const P = st.plan, ok = id => !P.w || I[id][3].includes(P.w), live = P.add.filter(i => I[i][2]), non = P.add.filter(i => !I[i][2]);
      const need = [[!!P.w, L("Water chosen", "Agua elegida")], [non.length >= 2, `${L("2 non-living things", "2 cosas sin vida")} (${Math.min(non.length, 2)}/2)`], [live.some(i => ["seaweed", "coral", "lily", "cattail"].includes(i)), L("A plant or coral for food and shelter", "Una planta o coral para comer y esconderse")], [live.filter(i => !["seaweed", "coral", "lily", "cattail"].includes(i)).length >= 2, L("2 animals that belong there", "2 animales que vivan allí")], [P.add.includes("bubbles"), L("Air bubbles to breathe", "Burbujas de aire para respirar")]];
      panel.innerHTML = `<h3>🛠️ ${L("Plan and build", "Planea y construye")}</h3><p>${L("Choose your water, then add what your animals need.", "Elige el agua y añade lo que necesitan tus animales.")}</p><div class="ts-choices two"><button type="button" data-pw="s" aria-pressed="${P.w === "s"}">🌊 ${L("Salt water", "Agua salada")}</button><button type="button" data-pw="f" aria-pressed="${P.w === "f"}">🐸 ${L("Fresh water", "Agua dulce")}</button></div><ul class="ts-plan">${need.map(n => `<li>${n[0] ? "✅" : "⬜"} ${n[1]}</li>`).join("")}</ul>${P.w ? `<div class="ts-row">${Object.entries(I).map(([k, v]) => `<button type="button" data-add="${k}" aria-pressed="${P.add.includes(k)}" class="${ok(k) ? "" : "other"}">${v[0]}<small>${v[1]}</small></button>`).join("")}</div>` : ""}${need.every(n => n[0]) && !st.done.build ? `<button type="button" class="btn" id="launch">🐠 ${L("Open my habitat", "Abrir mi hábitat")}</button>` : ""}`;
      panel.querySelectorAll("[data-pw]").forEach(b => b.onclick = () => { P.w = b.dataset.pw; P.add = P.add.filter(ok); sfx.play("click"); world(); render(); save(); });
      panel.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { const id = b.dataset.add; if (P.add.includes(id)) P.add = P.add.filter(x => x !== id); else { if (!ok(id)) { sfx.play("wrong"); return say(`${I[id][0]} “${P.w === "s" ? L("I cannot live in salt water, or do not belong there!", "¡No soy de agua salada!") : L("I cannot live in fresh water, or do not belong there!", "¡No soy de agua dulce!")}”`, "bad"); } if (P.add.length >= 8) return say(L("The tank is full. Take something out first.", "El acuario está lleno. Quita algo primero.")); P.add.push(id); st.explored.build_try = true; sfx.play("click"); say(`${I[id][0]} ${I[id][4]}`, "good"); } world(); render(); save(); });
      panel.querySelector("#launch")?.addEventListener("click", () => doneM("build", L("A working habitat: the right water, non-living things and living things that belong.", "Un hábitat que funciona: el agua adecuada, cosas sin vida y seres vivos que viven allí.")));
    }
  }
  function finish() {
    if (view.querySelector(".ts-fin")) return; const f = document.createElement("div"); f.className = "ts-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("Voyage complete!", "¡Viaje completado!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Habitats have living and non-living things. Now do the quiz below!", "Los hábitats tienen seres vivos y cosas sin vida. ¡Ahora haz el quiz!")}</p><button type="button" class="btn">${L("Keep diving", "Seguir buceando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; pending = null; view.querySelector(".ts-fin")?.remove(); world(); render(); save();
    say({ sea: L("Dive, Captain! Find out what is in the salt water.", "¡Al agua, capitán! Descubre qué hay en el mar."), wet: L("Now a wetland. The water here is fresh.", "Ahora un humedal. Aquí el agua es dulce."), compare: L("Sea, wetland or both?", "¿Mar, humedal o los dos?"), build: L("Your turn to make a home.", "Te toca crear un hogar.") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  q("#find").onclick = e => { const b = e.target.closest("[data-go]"); if (!b || !scene) return; const o = scene.things.get(b.dataset.go); scene.goTo(o.g.position.x, o.floorish ? o.y + 1.2 : o.y); setTimeout(() => say(L("Arrived? Press Scan.", "¿Has llegado? Pulsa Escanear.")), 900); };
  q("#scan").onclick = doScan;
  root.querySelectorAll("[data-d]").forEach(b => { const d = b.dataset.d; b.onpointerdown = e => { e.preventDefault(); held.add(d); }; ["pointerup", "pointerleave", "pointercancel"].forEach(v => b.addEventListener(v, () => held.delete(d))); b.onclick = e => { if (e.detail === 0 && scene) { const [x, y] = d.split(",").map(Number); scene.goTo(scene.pos.x + x * 1.5, scene.pos.y + y * 1.5); } }; });
  const ARROW = { ArrowUp: "0,1", ArrowDown: "0,-1", ArrowLeft: "-1,0", ArrowRight: "1,0" };
  const inView = () => { const r = view.getBoundingClientRect(); return r.bottom > 100 && r.top < innerHeight - 100; };
  addEventListener("keydown", e => { if (!isDive() || !inView() || e.target.closest("input,textarea,select")) return; if (ARROW[e.key]) { e.preventDefault(); keys[ARROW[e.key]] = 1; } else if (e.code === "Space" && !e.target.closest("button,a")) { e.preventDefault(); doScan(); } });
  addEventListener("keyup", e => { if (ARROW[e.key]) delete keys[ARROW[e.key]]; });
  const input = () => { let x = 0, y = 0; if (!isDive() || pending) return { x, y }; for (const d of new Set([...held, ...Object.keys(keys)])) { const [a, b] = d.split(",").map(Number); x += a; y += b; } return { x, y }; };
  render(); say(L("Filling the ocean…", "Llenando el océano…"));
  loadThree().then(ok => { scene = ok ? initScene(view, { reduced, onFrame: input }) : null; if (!scene) view.classList.add("flat"); window.__ts = { st, scene, go, scan: doScan }; go(st.m); });
}
