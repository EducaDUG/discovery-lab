/* Squirrel Year - be a squirrel through the seasons: find what a habitat gives, cache acorns, find them under snow, build a habitat. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { loadThree, initScene, SPOTS } from "./sq-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
const MISSIONS = () => [["home", "🏡", L("Find a home", "Busca un hogar")], ["autumn", "🍂", L("Autumn: get ready", "Otoño: prepárate")], ["winter", "❄️", L("Winter: remember", "Invierno: recuerda")], ["spring", "🌸", L("Spring: build a habitat", "Primavera: crea un hábitat")]];
const RANKS = () => [[0, L("Tiny Kit", "Cría pequeña")], [40, L("Nut Finder", "Buscadora de nueces")], [90, L("Wise Squirrel", "Ardilla sabia")], [150, L("Habitat Hero", "Héroe del hábitat")]];
const NEEDS = () => ({ food: ["🌰", L("Food", "Comida"), "grove", L("Oak trees drop acorns. That is FOOD.", "Los robles dejan caer bellotas. Eso es COMIDA.")], water: ["💧", L("Water", "Agua"), "pond", L("The pond gives WATER to drink.", "El estanque da AGUA para beber.")], shelter: ["🕳️", L("Shelter", "Refugio"), "oak", L("The hole in the big oak is SHELTER from rain and cold.", "El hueco del gran roble es un REFUGIO de la lluvia y el frío.")], space: ["🌲", L("Space to be safe", "Espacio seguro"), "pines", L("Tall trees close together give SPACE to leap away from foxes.", "Los árboles altos y juntos dan ESPACIO para saltar y huir de los zorros.")] });
const SIGNS = () => ({ grove: L("🌰 Oak grove", "🌰 Robledal"), pond: L("💧 Pond", "💧 Estanque"), oak: L("🕳️ Big oak", "🕳️ Gran roble"), pines: L("🌲 Pines", "🌲 Pinos"), road: L("🚗 Road", "🚗 Carretera"), lot: L("🟡 Empty patch", "🟡 Terreno vacío") });
const SIGHT = () => ({ fox: ["🦊", L("The fox", "El zorro"), L("The fox grew a thick winter coat to stay warm.", "Al zorro le creció un pelaje grueso de invierno para no pasar frío.")], hedgehog: ["🦔", L("The hedgehog", "El erizo"), L("The hedgehog is hibernating: a long, deep sleep until it is warm again.", "El erizo está hibernando: un sueño largo y profundo hasta que vuelva el calor.")], geese: ["🦆", L("The geese", "Los gansos"), L("The geese are migrating: flying somewhere warmer with more food.", "Los gansos están migrando: vuelan a un lugar más cálido y con más comida.")] });
const PIECES = () => ({ tree: ["🌳", L("Tree", "Árbol"), "shelter"], nuts: ["🌰", L("Nut bush", "Arbusto de nueces"), "food"], water: ["💧", L("Water dish", "Plato de agua"), "water"], slide: ["🎠", L("Slide", "Tobogán"), ""], lamp: ["💡", L("Street lamp", "Farola"), ""], bin: ["🗑️", L("Bin", "Papelera"), ""] });
const GATHER = [["twig", "🌿"], ["leaves", "🍂"], ["moss", "🟢"]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.needs ??= {}; st.caches ??= []; st.drey ??= {}; st.seen ??= {}; st.built ??= []; st.m ??= "home"; st.found ??= 0;
  const root = document.createElement("div"); root.className = "sq";
  root.innerHTML = `
    <div class="sq-top"><div class="sq-rank"><span aria-hidden="true">🐿️</span><div><b id="rname"></b><div class="sq-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="sq-jobs sq-quests" id="quests" role="group" aria-label="${L("Missions", "Misiones")}"></div><span id="mute"></span></div>
    <div class="sq-game">
      <div class="sq-view" id="view" tabindex="0" aria-label="${L("The wood. Use the arrow keys to move and Space to act.", "El bosque. Usa las flechas para moverte y Espacio para actuar.")}">
        <div class="sq-hud" id="hud"></div>
        <div class="sq-pad" id="pad"><button type="button" data-k="up" aria-label="${L("Up", "Arriba")}">▲</button><button type="button" data-k="left" aria-label="${L("Left", "Izquierda")}">◀</button><button type="button" data-k="down" aria-label="${L("Down", "Abajo")}">▼</button><button type="button" data-k="right" aria-label="${L("Right", "Derecha")}">▶</button></div>
        <button type="button" class="sq-act" id="act"></button>
      </div>
      <div class="sq-side"><div class="sq-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🦉</span><span id="say"></span></div><div class="sq-panel" id="panel"></div></div>
    </div>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach"), actB = q("#act");
  coach.append(speakerButton(() => q("#say").textContent)); q("#mute").append(muteButton(getLang()));
  let scene = null, dead = false, carry = [], items = [], action = null, walkTo = null, saveT = 0;
  const keys = {};
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "sq-coach " + k; };
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const top = () => { const r = rankOf(), RK = RANKS(), a = RK[r][0], b = RK[r + 1] ? RK[r + 1][0] : a; q("#rname").textContent = RK[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (RK[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#quests").innerHTML = MISSIONS().map(([id, ic, n]) => `<button type="button" data-q="${id}" aria-pressed="${id === st.m}">${ic} ${n}${st.done[id] ? " ✅" : ""}</button>`).join(""); };
  const gain = n => { const b = rankOf(); st.xp += n; sfx.play("correct", { streak: b + 1 }); const p = document.createElement("div"); p.className = "sq-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); if (rankOf() > b) sfx.play("levelup"); top(); save(); };
  const doneM = (id, msg) => { if (st.done[id]) return; st.done[id] = true; st.explored[id] = true; gain(30); say("🎉 " + msg, "good"); if (MISSIONS().every(m => st.done[m[0]])) setTimeout(finish, 1800); render(); };
  const quiz = (box, text, opts, onRight, hint) => { const d = document.createElement("div"); d.className = "sq-quiz"; d.innerHTML = `<b>${text}</b>`; const row = document.createElement("div"); row.className = "sq-choices"; [...opts].sort(() => Math.random() - .5).forEach(([ok, label]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => { if (!ok) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + hint, "bad"); return; } b.classList.add("yes"); onRight(); }; row.append(b); }); d.append(row); box.append(d); };
  const goBtn = (box, label, x, z) => { const b = document.createElement("button"); b.type = "button"; b.className = "sq-go"; b.textContent = "🐾 " + label; b.onclick = () => { walkTo = [x, z]; view.focus({ preventScroll: true }); sfx.play("click"); }; box.append(b); };
  const near = (x, z, r = 2.4) => { if (!scene) return false; const p = scene.pos(); return Math.hypot(p.x - x, p.z - z) < r; };

  /* ---------- world set-up per mission ---------- */
  const clear = () => { items.forEach(i => i.remove()); items = []; carry = []; };
  const put = (kind, x, z, y) => { if (!scene) return null; const i = scene.add(kind, x, z, y); items.push(i); return i; };
  const ACORNS = [[-11, 3], [-10, -1], [-14, 3], [-12, -3], [-9, 2], [-15, -1], [-10, 5], [-13, 6]];
  const MATS = { twig: [6, 8], leaves: [-6, -9], moss: [10, 8] };
  const dreyAt = [1.6, -4.2];
  function setup() {
    clear(); walkTo = null; const m = st.m;
    if (!scene) return;
    scene.setSeason({ home: "summer", autumn: "autumn", winter: "winter", spring: "spring" }[m]); scene.setFixed(m === "spring" ? { p: [15, 13, 1], l: [15, .5, -14] } : null); scene.showSigns(m !== "winter");
    if (m === "home") ACORNS.forEach(([x, z]) => put("acorn", x, z));
    if (m === "autumn") { ACORNS.forEach(([x, z]) => put("acorn", x, z)); GATHER.forEach(([k]) => { if (!st.drey[k]) put(k, ...MATS[k]); }); st.caches.filter(c => !c.found).forEach(c => put("mound", c.x, c.z)); }
    if (m !== "home" && st.done.autumn) put("drey", dreyAt[0], -4.9, 3.6);
    if (m === "spring") { st.caches.filter(c => !c.found).forEach(c => put("sapling", c.x, c.z)); st.built.forEach((k, i) => putPiece(k, i)); }
  }
  const SLOT = [[13, -15], [17, -13], [15, -17], [12.5, -12], [17.5, -16.5], [15, -11.5]];
  const putPiece = (k, i) => put(k, ...SLOT[i % SLOT.length]);

  /* ---------- contextual action ---------- */
  function findAction() {
    if (!scene) return null; const m = st.m;
    if (m === "home") { for (const [k, n] of Object.entries(NEEDS())) { const s = SPOTS[n[2]]; if (!st.needs[k] && near(s[0], s[1], k === "water" ? 5 : 3.8)) return [`${n[0]} ${L("Look here", "Mirar aquí")}`, () => { st.needs[k] = true; st.explored["need_" + k] = true; gain(10); say(n[0] + " " + n[3], "good"); render(); }]; } return null; }
    if (m === "autumn") {
      const it = items.find(i => ["acorn", "twig", "leaves", "moss"].includes(i.kind) && near(i.x, i.z, 1.8));
      if (it && it.kind !== "acorn" && !carry.length) return [L("Pick up", "Recoger"), () => { it.remove(); items = items.filter(i => i !== it); st.drey[it.kind] = "carried"; sfx.play("click"); say(L("Take it to the big oak to build your nest, called a DREY.", "Llévalo al gran roble para construir tu nido."), "good"); render(); save(); }];
      if (Object.values(st.drey).includes("carried") && near(SPOTS.oak[0], SPOTS.oak[1], 3.6)) return [L("Add to the nest", "Añadir al nido"), () => { Object.keys(st.drey).forEach(k => { if (st.drey[k] === "carried") st.drey[k] = "in"; }); gain(10); say(L("Your nest is growing. Sticks make it strong, leaves and moss keep it warm.", "Tu nido crece. Los palos lo hacen fuerte; las hojas y el musgo, calentito."), "good"); render(); }];
      if (it && carry.length < 1) return [`🌰 ${L("Pick up the acorn", "Coger la bellota")}`, () => { it.remove(); items = items.filter(i => i !== it); carry.push("acorn"); sfx.play("click"); say(L("Run somewhere you will remember, then bury it!", "Corre a un sitio que puedas recordar y ¡entiérrala!"), ""); render(); }];
      if (carry.length && st.caches.length < 5) return [`⛏️ ${L("Bury it here", "Enterrar aquí")}`, () => { const p = scene.pos(); if (st.caches.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 2.5)) { say(L("You already buried one here. Spread them out, so a thief cannot take them all.", "Ya enterraste una aquí. Repártelas, así un ladrón no se las lleva todas."), "bad"); return; } carry.pop(); st.caches.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2) }); put("mound", p.x, p.z); st.explored.cache = true; gain(10); render(); }];
      return null;
    }
    if (m === "winter") {
      for (const [k, s] of Object.entries(SIGHT())) { const a = scene.animals[k], r = k === "geese" ? 99 : 3.4; if (!st.seen[k] && k !== "geese" && near(a.position.x, a.position.z, r)) return [`${s[0]} ${L("Look", "Mirar")}`, () => see(k)]; }
      if (st.found >= st.caches.length) return null;
      return [`⛏️ ${L("Dig here", "Cavar aquí")}`, () => { const p = scene.pos(); let best = null, d = 1e9; st.caches.forEach(c => { if (c.found) return; const e = Math.hypot(c.x - p.x, c.z - p.z); if (e < d) { d = e; best = c; } });
        if (best && d < 2) { best.found = true; st.found++; const a = put("acorn", p.x, p.z); setTimeout(() => a && a.remove(), 1600); st.explored.dig = true; gain(10); say(L(`You found it! ${st.found} of 3 acorns.`, `¡La encontraste! ${st.found} de 3 bellotas.`), "good"); render(); }
        else { sfx.play("click"); put("mound", p.x, p.z); say(d < 5 ? L("Sniff, sniff… very warm! It is close.", "Snif, snif… ¡muy caliente! Está cerca.") : d < 10 ? L("Sniff, sniff… warm. Think where you buried them.", "Snif, snif… templado. Piensa dónde las enterraste.") : L("Sniff, sniff… cold. No acorn near here.", "Snif, snif… frío. No hay bellotas cerca."), d < 5 ? "good" : "bad"); } }];
    }
    return null;
  }
  const see = k => { if (st.seen[k]) return; st.seen[k] = true; st.explored[k] = true; const s = SIGHT()[k]; gain(10); say(s[0] + " " + s[2], "good"); render(); };
  const act = () => { const a = action; if (a) a[1](); };

  /* ---------- panels ---------- */
  function render() {
    top(); const m = st.m; let h = "";
    if (m === "home") h = `<h3>🏡 ${L("Find a home", "Busca un hogar")}</h3><p>${L("A HABITAT is the place where an animal lives and finds what it needs. Hop around and find the 4 things a squirrel needs.", "Un HÁBITAT es el lugar donde un animal vive y encuentra lo que necesita. Salta por el bosque y encuentra las 4 cosas que necesita una ardilla.")}</p><div class="sq-list" id="ls"></div><div id="qx"></div>`;
    if (m === "autumn") h = `<h3>🍂 ${L("Get ready for winter", "Prepárate para el invierno")}</h3><p>${L("Bury 3 acorns. Remember where! Then build a warm nest with sticks, leaves and moss.", "Entierra 3 bellotas. ¡Recuerda dónde! Después construye un nido calentito con palos, hojas y musgo.")}</p><p class="sq-count">🌰 ${L("Buried", "Enterradas")}: ${st.caches.length}/3+ &nbsp; ${GATHER.map(([k, ic]) => `${ic}${st.drey[k] === "in" ? "✅" : st.drey[k] ? "🐿️" : "⬜"}`).join(" ")}</p><div class="sq-list" id="ls"></div><div id="qx"></div>`;
    if (m === "winter") h = `<h3>❄️ ${L("Snow!", "¡Nieve!")}</h3><p>${L("The mounds are hidden. Remember your places and dig. Look at the other animals too.", "Los montones están ocultos. Recuerda tus sitios y cava. Mira también a los otros animales.")}</p><p class="sq-count">🌰 ${st.found}/3 &nbsp; 👀 ${Object.keys(st.seen).length}/3</p><div class="sq-list" id="ls"></div><div id="qx"></div>`;
    if (m === "spring") h = `<h3>🌸 ${L("Build a habitat", "Crea un hábitat")}</h3><p id="sap"></p><p>${L("A young squirrel needs a new home. Add things to the empty patch. Which ones does it really need?", "Una ardilla joven necesita un hogar. Añade cosas al terreno vacío. ¿Cuáles necesita de verdad?")}</p><div class="sq-list" id="ls"></div><div id="qx"></div>`;
    panel.innerHTML = h; const ls = panel.querySelector("#ls"), qx = panel.querySelector("#qx");
    if (m === "home") {
      Object.entries(NEEDS()).forEach(([k, n]) => { if (st.needs[k]) { const d = document.createElement("div"); d.className = "sq-got"; d.textContent = `✅ ${n[0]} ${n[1]}`; ls.append(d); } else goBtn(ls, `${n[1]}?`, SPOTS[n[2]][0] + (n[2] === "pond" ? -3 : 0), SPOTS[n[2]][1] + 2.4); });
      if (Object.keys(st.needs).length === 4 && !st.done.home) quiz(qx, L("Why is this wood a good habitat for a squirrel? Choose the best evidence.", "¿Por qué este bosque es un buen hábitat para una ardilla? Elige la mejor prueba."), [[1, L("It has acorns, water, a hollow tree and tall trees", "Tiene bellotas, agua, un árbol hueco y árboles altos")], [0, L("It is a very pretty colour in summer", "Es de un color muy bonito en verano")], [0, L("It is next to a busy road with cars", "Está junto a una carretera con muchos coches")]], () => doneM("home", L("Yes! A habitat gives food, water, shelter and space. That is your evidence.", "¡Sí! Un hábitat da comida, agua, refugio y espacio. Esa es tu prueba.")), L("Think about what keeps a squirrel alive.", "Piensa en lo que mantiene viva a una ardilla."));
    }
    if (m === "autumn") {
      const c = Object.values(st.drey).includes("carried");
      if (carry.length) { /* free choice: walk anywhere */ } else if (st.caches.length < 5) { const a = items.find(i => i.kind === "acorn"); if (a && st.caches.length < 3) goBtn(ls, L("Hop to an acorn", "Saltar hasta una bellota"), a.x, a.z); }
      if (carry.length) [[-4, 3], [6, 3], [-6, -11], [8, 10], [-3, 10]].slice(0, 3 + 2).filter(([x, z]) => !st.caches.some(k => Math.hypot(k.x - x, k.z - z) < 2.5)).slice(0, 2).forEach(([x, z], i) => goBtn(ls, L(`Hiding place ${i + 1}`, `Escondite ${i + 1}`), x, z));
      if (st.caches.length >= 3) { if (c) goBtn(ls, L("Take it to the big oak", "Llevarlo al gran roble"), 0, -3.6); else GATHER.filter(([k]) => !st.drey[k]).forEach(([k, ic]) => goBtn(ls, ic + " " + L("Fetch", "Traer"), ...MATS[k])); }
      if (st.caches.length >= 3 && GATHER.every(([k]) => st.drey[k] === "in") && !st.done.autumn) quiz(qx, L("Why do squirrels bury nuts in autumn?", "¿Por qué las ardillas entierran nueces en otoño?"), [[1, L("So they have food when winter comes", "Para tener comida cuando llegue el invierno")], [0, L("To keep the ground tidy", "Para que el suelo quede ordenado")], [0, L("Because nuts are too heavy to eat", "Porque las nueces pesan demasiado")]], () => { doneM("autumn", L("Right! The season changes, so the squirrel changes what it does.", "¡Correcto! Cambia la estación, así que la ardilla cambia lo que hace.")); put("drey", dreyAt[0], -4.9, 3.6); }, L("What will be hard to find in the snow?", "¿Qué será difícil de encontrar en la nieve?"));
    }
    if (m === "winter") {
      if (!st.done.autumn && !st.caches.length) { ls.innerHTML = `<p class="sq-got">${L("First bury some acorns in Autumn.", "Primero entierra bellotas en Otoño.")}</p>`; return; }
      Object.entries(SIGHT()).forEach(([k, s]) => { if (st.seen[k]) { const d = document.createElement("div"); d.className = "sq-got"; d.textContent = `✅ ${s[0]} ${s[2]}`; ls.append(d); } else { const b = document.createElement("button"); b.type = "button"; b.className = "sq-go"; b.textContent = "👀 " + L("Watch ", "Mirar: ") + s[1]; b.onclick = () => { if (k === "geese") return see(k); const a = scene.animals[k]; walkTo = [a.position.x + (k === "fox" ? -2 : 1.6), a.position.z + 1.6]; }; ls.append(b); } });
      if (st.found >= 3) { const h = document.createElement("button"); h.type = "button"; h.hidden = true; ls.append(h); }
      else if (st.caches.length) { const b = document.createElement("button"); b.type = "button"; b.className = "sq-go"; b.textContent = "👃 " + L("Follow my nose", "Seguir mi olfato"); b.onclick = () => { const c = st.caches.find(c => !c.found); if (c) walkTo = [c.x, c.z]; }; ls.append(b); }
      if (st.found >= 3 && Object.keys(st.seen).length === 3 && !st.done.winter) quiz(qx, L("The hedgehog sleeps, the geese fly away, you dig up nuts. Why?", "El erizo duerme, los gansos se van, tú desentierras nueces. ¿Por qué?"), [[1, L("Winter is cold and food is hard to find", "En invierno hace frío y cuesta encontrar comida")], [0, L("All animals get bored of the wood", "Todos los animales se aburren del bosque")], [0, L("Snow is good to eat", "La nieve está muy rica")]], () => doneM("winter", L("Yes! Animals have patterns that follow the seasons.", "¡Sí! Los animales tienen patrones que siguen las estaciones.")), L("What changed outside?", "¿Qué cambió fuera?"));
    }
    if (m === "spring") {
      const n = st.caches.filter(c => !c.found).length;
      panel.querySelector("#sap").textContent = n ? L(`🌱 Look! ${n} acorn${n > 1 ? "s" : ""} you never dug up grew into new little oak${n > 1 ? "s" : ""}. Squirrels plant forests!`, `🌱 ¡Mira! ${n > 1 ? n + " bellotas que no desenterraste son ahora robles pequeños" : "Una bellota que no desenterraste es ahora un roble pequeño"}. ¡Las ardillas plantan bosques!`) : L("🌱 Spring is here. Acorns that squirrels forget can grow into new oak trees.", "🌱 Llegó la primavera. Las bellotas que las ardillas olvidan pueden convertirse en robles.");
      Object.entries(PIECES()).forEach(([k, p]) => { const b = document.createElement("button"); b.type = "button"; b.className = "sq-go"; const on = st.built.includes(k); b.setAttribute("aria-pressed", on); b.textContent = `${p[0]} ${p[1]}${on ? " ✓" : ""}`; b.onclick = () => { if (on) st.built = st.built.filter(x => x !== k); else st.built.push(k); sfx.play("click"); st.explored.model = true; setup(); render(); save(); }; ls.append(b); });
      const test = document.createElement("button"); test.type = "button"; test.className = "btn"; test.textContent = "🐿️ " + L("Invite the squirrel", "Invitar a la ardilla"); test.onclick = () => { const have = st.built.map(k => PIECES()[k][2]); const miss = [["food", L("food", "comida")], ["water", L("water", "agua")], ["shelter", L("shelter", "refugio")]].filter(x => !have.includes(x[0])).map(x => x[1]);
        if (miss.length) { sfx.play("wrong"); say("🐿️ " + L(`"I cannot live here yet. I need ${miss.join(" and ")}."`, `«Todavía no puedo vivir aquí. Necesito ${miss.join(" y ")}».`), "bad"); return; }
        scene && scene.place(15, -13.5); doneM("spring", st.built.some(k => !PIECES()[k][2]) ? L("I moved in! The other things do no harm, but I did not need them to live.", "¡Me mudo! Las otras cosas no molestan, pero no las necesitaba para vivir.") : L("I moved in! Food, water and shelter: a real habitat.", "¡Me mudo! Comida, agua y refugio: un hábitat de verdad.")); };
      qx.append(test); if (st.done.spring) qx.insertAdjacentHTML("beforeend", `<p class="sq-got">✅ ${L("Mission complete!", "¡Misión cumplida!")}</p>`);
    }
  }
  function finish() {
    if (dead || view.querySelector(".sq-fin")) return; const f = document.createElement("div"); f.className = "sq-fin";
    f.innerHTML = `<div><span>🏅</span><h3>${L("A whole squirrel year!", "¡Un año entero de ardilla!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("A habitat gives food, water, shelter and space. Animals change what they do as the seasons change. Now do the quiz below!", "Un hábitat da comida, agua, refugio y espacio. Los animales cambian lo que hacen con las estaciones. ¡Ahora haz el quiz de abajo!")}</p><button type="button" class="btn">${L("Keep playing", "Seguir jugando")}</button></div>`;
    f.querySelector("button").onclick = () => f.remove(); view.append(f); sfx.play("levelup");
  }
  const go = id => { st.m = id; view.querySelector(".sq-fin")?.remove(); setup(); render(); save(); if (scene && id !== "spring") scene.place(0, -1);
    say({ home: L("Hoo! You are a squirrel today. Use the arrows, or press a button to hop.", "¡Uh, uh! Hoy eres una ardilla. Usa las flechas o pulsa un botón para saltar."), autumn: L("The leaves are turning. Winter is coming!", "Las hojas cambian de color. ¡Viene el invierno!"), winter: L("Brr! Where did you bury your acorns? Press Space to dig.", "¡Brr! ¿Dónde enterraste las bellotas? Pulsa Espacio para cavar."), spring: L("It is warm again!", "¡Vuelve el calor!") }[id]); };
  q("#quests").onclick = e => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q); };
  actB.onclick = act;

  /* ---------- controls ---------- */
  const MAP = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
  const inGame = e => root.contains(document.activeElement) && !/input|textarea|select/i.test(document.activeElement.tagName);
  const kd = e => { if (!inGame(e)) return; const k = MAP[e.key.toLowerCase()]; if (k) { keys[k] = true; walkTo = null; e.preventDefault(); } else if (e.key === " " && document.activeElement === view) { e.preventDefault(); if (!e.repeat) act(); } };
  const ku = e => { const k = MAP[e.key.toLowerCase()]; if (k) keys[k] = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", () => Object.keys(keys).forEach(k => keys[k] = false));
  root.querySelectorAll("#pad button").forEach(b => { const k = b.dataset.k; b.addEventListener("pointerdown", e => { e.preventDefault(); keys[k] = true; walkTo = null; }); ["pointerup", "pointerleave", "pointercancel"].forEach(v => b.addEventListener(v, () => keys[k] = false)); });
  view.addEventListener("pointerdown", e => { if (e.target.tagName === "CANVAS") view.focus({ preventScroll: true }); });

  let last = Date.now();
  const tick = setInterval(() => {
    if (!root.isConnected) { dead = true; clearInterval(tick); removeEventListener("keydown", kd); removeEventListener("keyup", ku); scene && scene.dispose(); return; }
    const now = Date.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (!scene) return;
    let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), dz = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (!dx && !dz && walkTo) { const p = scene.pos(), ex = walkTo[0] - p.x, ez = walkTo[1] - p.z, d = Math.hypot(ex, ez); if (d < .5 || (walkTo.stuck = d > (walkTo.last ?? 1e9) - .02 ? (walkTo.stuck || 0) + 1 : 0) > 12) { if (d >= .5) scene.place(walkTo[0], walkTo[1]); walkTo = null; } else { walkTo.last = d; dx = ex / d; dz = ez / d; } }
    if (st.m !== "spring") { if (dx || dz) scene.move(dx, dz, dt); else scene.stop(); }
    action = findAction(); actB.hidden = !action; if (action && actB.textContent !== action[0] + " ␣") actB.textContent = action[0] + " ␣";
    q("#pad").hidden = st.m === "spring";
    if (st.m === "winter" && !st.seen.geese && scene.animals.geese.position.x > -4 && scene.animals.geese.position.x < 4 && near(0, -1, 3)) { /* geese are also on the panel */ }
  }, 33);

  if (!MISSIONS().some(m => m[0] === st.m)) st.m = "home";
  render(); say(L("Loading the wood…", "Cargando el bosque…"));
  loadThree().then(ok => { if (dead) return; scene = ok ? initScene(view, { reduced, labels: SIGNS() }) : null; window.__sq = { st, scene, go, act, carry: () => carry, action: () => action };
    if (!scene) { say(L("3D is not available here, so the buttons will do the hopping.", "Aquí no hay 3D: los botones saltarán por ti.")); scene = flat(); window.__sq.scene = scene; }
    go(st.m); });
  /* no-WebGL fallback: same rules, no pictures */
  function flat() { let p = { x: 0, z: -1 }; const an = { fox: { position: { x: 9, z: -5 } }, hedgehog: { position: { x: -6, z: 8 } }, geese: { position: { x: 0, z: -14 } } };
    return { animals: an, add: (kind, x, z) => ({ kind, x, z, remove() {} }), setSeason() {}, setFixed() {}, showSigns() {}, dispose() {}, stop() {}, pos: () => p, place: (x, z) => { p = { x, z }; }, move: (dx, dz, dt) => { p = { x: p.x + dx * 7 * dt, z: p.z + dz * 7 * dt }; } }; }
}
