/* Cold-Blooded Rangers - HUD and game logic. Everything the student progresses through lives in api.state. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { fmtTemp } from "../../../../engine/locale.js?v=4";
import { initScene, islandPos } from "./rangers-scene.js?v=10";
import { mountHunt, DIET } from "./hunt.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* the five reptile groups. find = the spot to tap on the real photo (fractions of the image width/height). */
const ANIMALS = [
  { id: "croc", hab: 0, name: L("Crocodile", "Cocodrilo"), find: { x: .80, y: .62, r: .11, en: "bumpy scaly skin", es: "la piel con escamas" }, w: 960, h: 446,
    clue: { skin: L("Dry, bumpy scales.", "Escamas secas y rugosas."), lungs: L("Breathes air with lungs.", "Respira aire con pulmones."), eggs: L("Lays eggs in a nest.", "Pone huevos en un nido."), cold: L("Warms up in the Sun.", "Se calienta al sol.") },
    home: L("A warm, muddy river. It hunts in the water!", "Un río cálido y con barro. ¡Caza en el agua!"), hint: L("Crocodiles need lots of water.", "Los cocodrilos necesitan mucha agua.") },
  { id: "turtle", hab: 1, name: L("Turtle", "Tortuga"), find: { x: .45, y: .51, r: .09, en: "hard shell", es: "el caparazón duro" }, w: 960, h: 640,
    clue: { skin: L("Scaly skin and a hard shell.", "Piel con escamas y caparazón duro."), lungs: L("Breathes air. It swims up!", "Respira aire. ¡Sube a nadar!"), eggs: L("Lays eggs in beach sand.", "Pone huevos en la arena."), cold: L("Warms up in the warm sea.", "Se calienta en el mar cálido.") },
    home: L("A warm ocean. It swims and lays eggs on the beach!", "Un océano cálido. ¡Nada y pone huevos en la playa!"), hint: L("Turtles are great swimmers.", "Las tortugas nadan muy bien.") },
  { id: "tuatara", hab: 2, name: L("Tuatara", "Tuátara"), find: { x: .50, y: .26, r: .07, en: "eye", es: "el ojo" }, w: 960, h: 640,
    clue: { skin: L("Spiky back and scaly skin.", "Espalda con púas y piel con escamas."), lungs: L("Breathes air with lungs.", "Respira aire con pulmones."), eggs: L("Lays eggs in a burrow.", "Pone huevos en una madriguera."), cold: L("Likes cool days. Warms in the Sun.", "Le gustan los días frescos. Se calienta al sol.") },
    home: L("A New Zealand forest. It hides in a burrow!", "Un bosque de Nueva Zelanda. ¡Se esconde en una madriguera!"), hint: L("Tuataras live only in New Zealand.", "Los tuátaras solo viven en Nueva Zelanda.") },
  { id: "lizard", hab: 3, name: L("Lizard", "Lagartija"), find: { x: .365, y: .61, r: .09, en: "claws", es: "las garras" }, w: 960, h: 720,
    clue: { skin: L("Dry, rough scales.", "Escamas secas y ásperas."), lungs: L("Breathes air with lungs.", "Respira aire con pulmones."), eggs: L("Lays eggs in the sand.", "Pone huevos en la arena."), cold: L("Sits on rocks to get warm.", "Se sube a las rocas para calentarse.") },
    home: L("A hot desert. Lots of Sun to warm up!", "Un desierto caliente. ¡Mucho sol para calentarse!"), hint: L("This lizard loves hot, dry places.", "A esta lagartija le encantan los lugares secos y calientes.") },
  { id: "snake", hab: 4, name: L("Snake", "Serpiente"), find: { x: .48, y: .40, r: .08, en: "head", es: "la cabeza" }, w: 960, h: 640,
    clue: { skin: L("Smooth, dry scales.", "Escamas lisas y secas."), lungs: L("Breathes air with lungs.", "Respira aire con pulmones."), eggs: L("Lays eggs under leaves.", "Pone huevos bajo las hojas."), cold: L("Rests on a warm branch.", "Descansa en una rama caliente.") },
    home: L("A rainforest. It climbs trees and hides in leaves!", "Una selva. ¡Trepa a los árboles y se esconde entre las hojas!"), hint: L("Snakes like trees and leaves.", "A las serpientes les gustan los árboles y las hojas.") },
];
const HABS = [
  { id: "river", i: "🌿", n: L("Muddy river", "Río con barro") }, { id: "ocean", i: "🌊", n: L("Warm ocean", "Océano cálido") },
  { id: "forest", i: "🌲", n: L("NZ forest", "Bosque de N. Zelanda") }, { id: "desert", i: "🌵", n: L("Hot desert", "Desierto caliente") },
  { id: "jungle", i: "🌴", n: L("Rainforest", "Selva") },
];
const CLUES = [["skin", "🛡️", L("Skin", "Piel")], ["lungs", "💨", L("Lungs", "Pulmones")], ["eggs", "🥚", L("Eggs", "Huevos")], ["cold", "☀️", L("Cold-blooded", "Sangre fría")]];
const CARDS = [
  { id: "frog", g: "amp", photo: "frog" }, { id: "croc", g: "rep", photo: "croc" }, { id: "fish", g: "fish", photo: "fish" }, { id: "snake", g: "rep", photo: "snake" },
  { id: "frog2", g: "amp", photo: "frog2" }, { id: "turtle", g: "rep", photo: "turtle" }, { id: "fish2", g: "fish", photo: "fish2" }, { id: "tuatara", g: "rep", photo: "tuatara" }, { id: "lizard", g: "rep", photo: "lizard" },
];
const GROUP = {
  rep: { n: L("Reptile", "Reptil"), i: "🐊", c: [L("Dry scaly skin", "Piel seca con escamas"), L("Lungs for air", "Pulmones para respirar aire")] },
  amp: { n: L("Amphibian", "Anfibio"), i: "🐸", c: [L("Smooth wet skin", "Piel lisa y húmeda"), L("Babies live in water", "Las crías viven en el agua")] },
  fish: { n: L("Fish", "Pez"), i: "🐟", c: [L("Fins and scales", "Aletas y escamas"), L("Gills in water", "Branquias en el agua")] },
};
const CARDNAME = { frog: L("Frog", "Rana"), frog2: L("Tree frog", "Rana arborícola"), fish: L("Clownfish", "Pez payaso"), fish2: L("Goldfish", "Pez dorado") };
const RANKS = [[0, L("Cub Ranger", "Ranger cachorro")], [60, L("Scout Ranger", "Ranger explorador")], [150, L("Ranger", "Ranger")], [260, L("Senior Ranger", "Ranger veterano")], [380, L("Chief Ranger", "Ranger jefe")]];
const MISSIONS = [["spot", L("Spot", "Descubre")], ["home", L("Homes", "Hogares")], ["warm", L("Warm up", "Calentar")], ["sort", L("Sort", "Clasificar")], ["hunt", L("Hunt", "Caza")]];
const SPOT_GOAL = 8;

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.clues ??= {}; st.finds ??= {}; st.placed ??= {}; st.sorted ??= {};
  st.tab ??= "spot"; st.sel ??= "croc"; st.temp ??= 16; st.energy ??= 0; st.where ??= "shade"; st.streak ??= 0; st.warmDone ??= false; st.finShown ??= false; st.hunt ??= {};
  const $ = h => { const n = document.createElement("div"); n.innerHTML = h.trim(); return n.firstElementChild; };
  const root = $(`<div></div>`);
  root.innerHTML = `
    <div class="rg-top"><div class="rg-rank"><div class="rg-badge">🦎</div><div><div class="rg-rname" id="rname"></div><div class="rg-xpbar"><i id="xpbar"></i></div><div class="rg-xp" id="xp"></div></div></div><div class="rg-miss" id="miss" aria-live="polite"></div></div>
    <div class="rg-tabs" role="group" aria-label="${L("Missions", "Misiones")}" id="tabs"></div>
    <div class="rg-main"><div class="rg-left"><div class="rg-view" id="view"><div class="rg-hint">${L("Drag to look around", "Arrastra para mirar")}</div>
      <div class="rg-cams"><button type="button" id="cam-all">${L("🌍 All", "🌍 Todo")}</button></div><div class="rg-fin" id="fin"></div></div></div>
      <div class="rg-right"><div class="rg-coach" id="coach" role="status" aria-live="polite"><span class="av">🧑‍🌾</span><span id="say"></span></div><div id="panel"></div></div></div>
    <div class="rg-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent));
  coach.lastChild.classList.add("speak");
  let scene = null, busy = false, saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, kind = "") => { q("#say").textContent = t; coach.className = "rg-coach " + kind; };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const done = {
    spot: () => spotCount() >= SPOT_GOAL, home: () => ANIMALS.every(a => st.placed[a.id]), warm: () => !!st.warmDone, sort: () => CARDS.every(c => st.sorted[c.id]), hunt: () => Object.keys(st.hunt).length >= 2,
  };
  const spotCount = () => Object.values(st.clues).reduce((n, o) => n + Object.keys(o).length, 0) + Object.keys(st.finds).length;
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1]; q("#xp").textContent = `${st.xp} XP`; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS.map(m => `<span class="rg-chip ${done[m[0]]() ? "done" : ""}">${done[m[0]]() ? "✓" : "○"} ${m[1]}</span>`).join("");
    q("#tabs").querySelectorAll(".rg-tab").forEach(b2 => { b2.setAttribute("aria-pressed", String(b2.dataset.t === st.tab)); });
  };
  const pop = (txt, x, y) => { const p = document.createElement("div"); p.className = "rg-pop"; p.textContent = txt; p.style.left = x + "px"; p.style.top = y + "px"; document.body.append(p); setTimeout(() => p.remove(), 1200); };
  const burst = (x, y, em = "✨", n = 9) => { if (reduced()) n = 3; for (let i = 0; i < n; i++) { const b = document.createElement("div"); b.className = "rg-bit"; b.textContent = em; b.style.left = x + "px"; b.style.top = y + "px";
    const a = Math.random() * 6.28, d = 40 + Math.random() * 70; b.style.setProperty("--dx", Math.cos(a) * d + "px"); b.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); document.body.append(b); setTimeout(() => b.remove(), 1000); } };
  const centre = () => { const r = view.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const gain = (n, at) => { const before = rankOf(); st.xp += n; const c = at || centre(); pop("+" + n + " XP", c.x, c.y); if (rankOf() > before) { burst(c.x, c.y, "⭐", 14); setTimeout(() => say(L(`You are now a ${RANKS[rankOf()][1]}!`, `¡Ahora eres ${RANKS[rankOf()][1]}!`), "good"), 600); } renderTop(); save(); checkFinish(); };
  const shake = el => { el.classList.remove("rg-shake"); void el.offsetWidth; el.classList.add("rg-shake"); };
  const checkFinish = () => {
    if (st.finShown || !MISSIONS.every(m => done[m[0]]())) return; st.finShown = true; save();
    const f = q("#fin"); f.innerHTML = `<div><h3>🏆 ${L("Mission complete!", "¡Misión cumplida!")}</h3><p>${RANKS[rankOf()][1]} · ${st.xp} XP</p><p>${L("You know reptiles, amphibians and fish are cold-blooded!", "¡Sabes que reptiles, anfibios y peces son de sangre fría!")}</p><p>${L("Now answer the Ranger quiz below.", "Ahora responde el quiz de Ranger de abajo.")}</p><button type="button" id="fin-x">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.classList.add("on"); f.querySelector("#fin-x").onclick = () => f.classList.remove("on"); burst(centre().x, centre().y, "🎉", 18);
  };

  /* ---------------- tabs ---------------- */
  const tabs = q("#tabs");
  [["spot", "🔍", L("Spot", "Descubre")], ["home", "🏝️", L("Homes", "Hogares")], ["warm", "☀️", L("Warm up", "Calentar")], ["sort", "🧺", L("Sort", "Clasificar")], ["hunt", "🐊", L("Hunt", "Caza")]].forEach(([k, i, n]) => {
    const b = $(`<button type="button" class="rg-tab" data-t="${k}" aria-pressed="false"><span>${i}</span>${n}</button>`); b.onclick = () => go(k); tabs.append(b); });
  const go = t => { st.tab = t; save(); busy = false; renderTop(); ({ spot: viewSpot, home: viewHome, warm: viewWarm, sort: viewSort, hunt: viewHunt })[t](); };
  q("#cam-all").onclick = () => scene && scene.overview();
  const aniBtn = (a, mode) => `<button type="button" class="rg-ani" data-a="${a.id}" aria-pressed="${st.sel === a.id}" aria-label="${esc(a.name)}"><img src="photos/${a.id}.jpg" alt="" loading="lazy">${a.name}${mode === "home" && st.placed[a.id] ? '<span class="ok">✓</span>' : ""}</button>`;
  const selectAni = id => { st.sel = id; save(); scene && (scene.select(id), scene.faceCamera(id)); };

  /* ---------------- 1 SPOT ---------------- */
  function viewSpot() {
    const a = ANIMALS.find(x => x.id === st.sel) || ANIMALS[0]; st.clues[a.id] ??= {};
    const got = st.clues[a.id], f = a.find, found = !!st.finds[a.id];
    panel.innerHTML = `<div class="rg-h">${L("Pick a reptile", "Elige un reptil")}</div><div class="rg-row" id="row">${ANIMALS.map(x => aniBtn(x)).join("")}</div>
      <div class="rg-h">${L("Find the clues", "Busca las pistas")}</div><div class="rg-clues">${CLUES.map(c => `<button type="button" class="rg-clue ${got[c[0]] ? "got" : ""}" data-c="${c[0]}"><span class="i">${c[1]}</span>${c[2]}</button>`).join("")}</div>
      <div class="rg-h">📷 ${L("Real photo", "Foto real")}</div><div class="rg-ask">${L("Tap the", "Toca")} <b>${f[getLang() === "es" ? "es" : "en"]}</b>!</div>
      <div class="rg-photo" id="photo"><img src="photos/${a.id}.jpg" alt="${esc(a.name)}" width="${a.w}" height="${a.h}" draggable="false"></div>
      <div class="rg-h">${L("Ranger badges", "Insignias de Ranger")}: ${Math.min(spotCount(), SPOT_GOAL)}/${SPOT_GOAL}</div><div class="rg-prog"><i style="width:${Math.min(100, spotCount() / SPOT_GOAL * 100)}%"></i></div>`;
    panel.querySelectorAll(".rg-ani").forEach(b => b.onclick = () => { selectAni(b.dataset.a); say(L(`This is the ${ANIMALS.find(x => x.id === b.dataset.a).name}. Tap the clues!`, `Este es: ${ANIMALS.find(x => x.id === b.dataset.a).name}. ¡Toca las pistas!`)); viewSpot(); });
    panel.querySelectorAll(".rg-clue").forEach(b => b.onclick = e => {
      const k = b.dataset.c, first = !got[k]; got[k] = true; save();
      const pos = scene ? scene.worldPos(scene.animals[a.id].pos, 1.4) : { x: 100, y: 100 }, vr = view.getBoundingClientRect(), at = { x: vr.left + pos.x, y: vr.top + pos.y };
      if (scene) { if (k === "skin") scene.pulse(a.id); if (k === "lungs") scene.xray(a.id, true); if (k === "eggs") { scene.eggs(a.id, true); } if (k === "cold") scene.sunGlow(a.id, true); scene.punch();
        if (k !== "lungs") scene.xray(a.id, false); if (k !== "eggs") scene.eggs(a.id, false); if (k !== "cold") scene.sunGlow(a.id, false); }
      say(a.clue[k], "good"); burst(at.x, at.y, { skin: "🛡️", lungs: "💨", eggs: "🥚", cold: "☀️" }[k], 7);
      b.classList.add("got"); if (first) { gain(10, at); mark("spot"); if (done.spot()) { mark("spot"); say(L("Spot mission complete! 🎉", "¡Misión Descubre completa! 🎉"), "good"); } viewSpotProgress(); }
    });
    const ph = panel.querySelector("#photo");
    ph.addEventListener("click", e => {
      const r = ph.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const ping = document.createElement("div"); ping.className = "rg-ping"; ping.style.left = x * 100 + "%"; ping.style.top = y * 100 + "%";
      const hit = Math.hypot((x - f.x) * r.width, (y - f.y) * r.height) <= f.r * r.width; ping.classList.toggle("no", !hit); ph.append(ping); setTimeout(() => ping.remove(), 950);
      if (hit) { say(L(`Yes! That is the ${f.en}!`, `¡Sí! ¡Eso es ${f.es}!`), "good"); burst(e.clientX, e.clientY, "⭐", 8); if (!st.finds[a.id]) { st.finds[a.id] = true; gain(15, { x: e.clientX, y: e.clientY }); mark("spot"); viewSpotProgress(); } }
      else { shake(ph); say(L("Not there. Look closer! Try again.", "Ahí no. ¡Mira más de cerca! Inténtalo otra vez."), "bad"); ph.dataset.miss = (+ph.dataset.miss || 0) + 1;
        if (+ph.dataset.miss >= 2 && !ph.querySelector(".hint")) { const h = document.createElement("div"); h.className = "rg-ping hint"; h.style.left = f.x * 100 + "%"; h.style.top = f.y * 100 + "%"; ph.append(h); } }
    });
    if (found) { const h = document.createElement("div"); h.className = "rg-ping"; h.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;animation:none;opacity:.9`; ph.append(h); }
    scene && (scene.select(a.id), scene.faceCamera(a.id));
    say(done.spot() ? L("Spot mission complete! 🎉", "¡Misión Descubre completa! 🎉") : L(`Meet the ${a.name}! Tap the clues.`, `¡Conoce: ${a.name}! Toca las pistas.`));
  }
  function viewSpotProgress() { const p = panel.querySelector(".rg-prog i"); if (p) p.style.width = Math.min(100, spotCount() / SPOT_GOAL * 100) + "%"; const h = panel.querySelectorAll(".rg-h")[3]; if (h) h.textContent = `${L("Ranger badges", "Insignias de Ranger")}: ${Math.min(spotCount(), SPOT_GOAL)}/${SPOT_GOAL}`; renderTop(); }

  /* ---------------- 2 HOMES ---------------- */
  function nextUnplaced() { return ANIMALS.find(a => !st.placed[a.id]); }
  function viewHome() {
    if (st.placed[st.sel] && nextUnplaced()) st.sel = nextUnplaced().id;
    panel.innerHTML = `<div class="rg-h">${L("1. Pick a reptile", "1. Elige un reptil")}</div><div class="rg-row" id="row">${ANIMALS.map(x => aniBtn(x, "home")).join("")}</div>
      <div class="rg-h">${L("2. Tap its home", "2. Toca su hogar")}</div><div class="rg-homes">${HABS.map((h, i) => `<button type="button" class="rg-home" data-h="${h.id}" data-i="${i}"><span class="i">${h.i}</span>${h.n}</button>`).join("")}</div>`;
    const rowEl = panel.querySelector("#row");
    panel.querySelectorAll(".rg-ani").forEach(b => b.onclick = () => { if (busy) { st.sel = b.dataset.a; save(); panel.querySelectorAll(".rg-ani").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return; } selectAni(b.dataset.a); const A = ANIMALS.find(x => x.id === b.dataset.a);
      say(st.placed[A.id] ? L(`${A.name} is already home! ✓`, `¡${A.name} ya está en casa! ✓`) : L(`Where does the ${A.name} live? Tap a home!`, `¿Dónde vive: ${A.name}? ¡Toca un hogar!`)); panel.querySelectorAll(".rg-ani").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    panel.querySelectorAll(".rg-home").forEach(b => b.onclick = () => place(+b.dataset.i, rowEl));
    scene && (scene.onPick = i => place(i, rowEl));
    if (scene) { scene.select(st.sel); scene.overview(); setTimeout(() => scene.select(st.sel), 50); }
    say(done.home() ? L("Every reptile is home! 🎉", "¡Todos los reptiles están en casa! 🎉") : L("Pick a reptile. Then tap its home!", "Elige un reptil. ¡Luego toca su hogar!"));
  }
  function place(hi, rowEl) {
    if (busy || st.tab !== "home") return; const a = ANIMALS.find(x => x.id === st.sel);
    if (!a || st.placed[a.id]) { shake(rowEl); say(L("Pick a reptile that is still waiting!", "¡Elige un reptil que todavía espera!"), "bad"); return; }
    if (!scene) { // no-3D fallback still plays
      if (a.hab === hi) { st.placed[a.id] = true; gain(30); say(a.home, "good"); mark("home"); const n = nextUnplaced(); if (n) st.sel = n.id; viewHome(); } else { shake(rowEl); say(L(`Hmm! ${a.hint} Try again!`, `¡Hmm! ${a.hint} ¡Inténtalo otra vez!`), "bad"); } return; }
    busy = true; panel.querySelectorAll(".rg-home").forEach(b => b.disabled = true);
    const ip = islandPos(hi), idx = ANIMALS.indexOf(a), home = scene.animals[a.id].home;
    scene.focus({ x: ip.x, y: 1.5, z: ip.z }, 15, 1.0); scene.select(null);
    scene.hop(a.id, { x: ip.x + (a.hab === hi ? 0 : 0), y: .95, z: ip.z }, 2.2, () => {
      const pos = scene.worldPos(scene.animals[a.id].pos, 1.6), vr = view.getBoundingClientRect(), at = { x: vr.left + pos.x, y: vr.top + pos.y };
      if (a.hab === hi) {
        const first = !st.wrong?.[a.id]; st.placed[a.id] = true; st.streak++; scene.homeFlash(hi); scene.punch(); burst(at.x, at.y, "❤️", 10); gain(30 + (first ? 10 : 0), at); say(L("Home sweet home! ", "¡Hogar, dulce hogar! ") + a.home, "good"); mark("home");
        scene.animals[a.id].group.rotation.y = Math.atan2(-ip.x, -ip.z + 0); busy = false;
        setTimeout(() => { const n = nextUnplaced(); if (n && st.sel === a.id) { st.sel = n.id; save(); } if (st.tab === "home") viewHome(); }, 2600);
      } else {
        st.streak = 0; st.wrong ??= {}; st.wrong[a.id] = true; scene.wobble(a.id); burst(at.x, at.y, "💧", 6); say(L(`Oh no! The ${a.name} is not happy here. ${a.hint} Try again!`, `¡Oh no! ${a.name} no está feliz aquí. ${a.hint} ¡Inténtalo otra vez!`), "bad");
        setTimeout(() => { scene.hop(a.id, { x: home.x, y: .72, z: home.z }, 1.8, () => { busy = false; if (st.tab === "home") { scene.overview(); viewHome(); say(L(`${a.hint} Try again!`, `${a.hint} ¡Inténtalo otra vez!`)); } }); scene.focus({ x: 0, y: 1, z: 0 }, 22, 1.0); }, 1700);
      }
    });
  }

  /* ---------------- 3 WARM UP ---------------- */
  const ZONE = [28, 35], TMIN = 10, TMAX = 42;
  const pct = t => (t - TMIN) / (TMAX - TMIN) * 100;
  function viewWarm() {
    panel.innerHTML = `<div class="rg-h">${L("Help the lizard get just right!", "¡Ayuda a la lagartija a estar en su punto!")}</div>
      <div class="rg-btns"><button type="button" class="rg-big sun" id="b-sun" aria-pressed="${st.where === "sun"}"><span>☀️</span>${L("Sun", "Sol")}</button><button type="button" class="rg-big shade" id="b-shade" aria-pressed="${st.where === "shade"}"><span>☁️</span>${L("Shade", "Sombra")}</button></div>
      <div class="rg-meters"><div class="rg-meter"><span>🦎 ${L("Lizard", "Lagartija")}</span><div class="rg-track"><div class="rg-zone" style="left:${pct(ZONE[0])}%;width:${pct(ZONE[1]) - pct(ZONE[0])}%"></div><div class="rg-needle" id="nd"></div></div><b id="tv"></b></div>
        <div class="rg-meter"><span>🧒 ${L("You", "Tú")}</span><div class="rg-track"><div class="rg-needle" style="left:${pct(37)}%"></div></div><b>${fmtTemp(37)}</b></div></div>
      <div class="rg-wp"><img id="wp" src="photos/${st.where === "sun" ? "sun" : "shade"}.jpg" alt=""><b id="wpc"></b></div><div class="rg-face" id="face"></div>
      <div class="rg-h">${L("Hunting energy", "Energía para cazar")}</div><div class="rg-prog"><i id="en" style="width:${st.energy}%"></i></div>`;
    const set = w => { if (st.warmDone) return; st.where = w; save(); panel.querySelector("#b-sun").setAttribute("aria-pressed", String(w === "sun")); panel.querySelector("#b-shade").setAttribute("aria-pressed", String(w === "shade")); scene && scene.setBaskX(w === "sun" ? scene.SUN_X : scene.SHADE_X); wph();
      say(w === "sun" ? L("Into the Sun! The lizard warms up.", "¡Al sol! La lagartija se calienta.") : L("Into the shade! The lizard cools down.", "¡A la sombra! La lagartija se enfría.")); mark("warm"); };
    panel.querySelector("#b-sun").onclick = () => set("sun"); panel.querySelector("#b-shade").onclick = () => set("shade");
    scene && (scene.baskView(), scene.setBaskX(st.where === "sun" ? scene.SUN_X : scene.SHADE_X), scene.select(null));
    wph(); paintWarm(); say(st.warmDone ? L("The lizard is full of energy! 🎉", "¡La lagartija está llena de energía! 🎉") : L("The lizard is cold. Tap the Sun!", "La lagartija tiene frío. ¡Toca el Sol!"));
  }
  function wph() { const i = panel.querySelector("#wp"); if (!i) return; i.src = "photos/" + (st.where === "sun" ? "sun" : "shade") + ".jpg"; panel.querySelector("#wpc").textContent = st.where === "sun" ? L("Real lizard warming up in the Sun", "Una lagartija real calentándose al sol") : L("Cool, shady place", "Un lugar fresco y con sombra"); }
  function paintWarm() {
    const nd = panel.querySelector("#nd"); if (!nd) return; nd.style.left = pct(st.temp) + "%"; panel.querySelector("#tv").textContent = fmtTemp(Math.round(st.temp));
    const cold = st.temp < 22, hot = st.temp > ZONE[1], ok = !cold && !hot && st.temp >= ZONE[0];
    panel.querySelector("#face").textContent = st.warmDone ? "🤩" : hot ? "🥵" : cold ? "🥶" : ok ? "😎" : "🙂";
    panel.querySelector("#en").style.width = Math.min(100, st.energy) + "%";
    scene && scene.baskState(Math.max(0, Math.min(1, (24 - st.temp) / 12)), Math.max(0, Math.min(1, (st.temp - ZONE[1]) / 6)));
  }
  let lastTick = performance.now(), lastSnap = 0;
  const warmTimer = setInterval(() => {   /* wall-clock game state, never requestAnimationFrame */
    const now = performance.now(), dt = Math.min(.5, (now - lastTick) / 1000); lastTick = now;
    if (st.tab !== "warm" || st.warmDone || !panel.querySelector("#nd")) return;
    st.temp = Math.max(TMIN, Math.min(TMAX, st.temp + (st.where === "sun" ? 2.3 : -2.1) * dt));
    const inZone = st.temp >= ZONE[0] && st.temp <= ZONE[1];
    if (inZone) { st.energy = Math.min(100, st.energy + 100 / 12 * dt); const snap = Math.floor(st.energy / 25); if (snap > lastSnap) { lastSnap = snap; scene && scene.baskSnap(); const c = centre(); burst(c.x, c.y, "🪲", 6); gain(5, c); say(L("Snap! The lizard caught a bug! 🪲", "¡Ñam! ¡La lagartija atrapó un bicho! 🪲"), "good"); } }
    else if (st.temp > ZONE[1] + 1.5 && Math.random() < dt * .6) say(L("Too hot! Go to the shade.", "¡Demasiado calor! Ve a la sombra."), "bad");
    else if (st.temp < 22 && Math.random() < dt * .4) say(L("Brrr! Too cold to move. Go to the Sun.", "¡Brrr! Demasiado frío para moverse. Ve al sol."), "bad");
    paintWarm();
    if (st.energy >= 100) { st.warmDone = true; scene && scene.punch(); const c = centre(); burst(c.x, c.y, "🎉", 16); say(L("Great job! A cold-blooded lizard uses Sun and shade to stay just right.", "¡Buen trabajo! Una lagartija de sangre fría usa el sol y la sombra para estar en su punto."), "good"); mark("warm"); gain(40, c); }
    if (Math.random() < .1) save();
  }, 100);

  /* ---------------- 4 SORT ---------------- */
  function viewHunt() {
    const n = Object.keys(st.hunt).length;
    panel.innerHTML = `<div class="rg-h">${L("Hunt! Play with 2 different reptiles", "¡A cazar! Juega con 2 reptiles distintos")}: ${Math.min(2, n)}/2</div>
      <div class="rg-anis">${ANIMALS.map(a => aniBtn(a, "hunt").replace("</button>", st.hunt[a.id] != null ? `<span class="ok">⭐${st.hunt[a.id]}</span></button>` : "</button>")).join("")}</div>
      <div class="rg-diet" id="diet"></div><button type="button" class="rg-go" id="play">🎮 ${L("Play (100 seconds)", "Jugar (100 segundos)")}</button>`;
    const info = () => { const a = ANIMALS.find(x => x.id === st.sel), d = DIET[a.id]; panel.querySelector("#diet").innerHTML = `<div>${L("Eats", "Come")}: <b>${d.food.map(f => f[0]).join(" ")}</b></div><div>${L("Danger", "Peligro")}: <b>${d.pred.e}</b></div><div>${L("Bushes hide you. Water is fast for swimmers!", "Los arbustos te esconden. ¡El agua es rápida para nadadores!")}</div>`; };
    panel.querySelectorAll(".rg-ani").forEach(b => b.onclick = () => { st.sel = b.dataset.a; save(); panel.querySelectorAll(".rg-ani").forEach(x => x.setAttribute("aria-pressed", String(x === b))); info(); });
    info(); scene && (scene.overview(), scene.select(null)); say(L("Pick a reptile, then play!", "¡Elige un reptil y juega!"));
    panel.querySelector("#play").onclick = () => { const a = ANIMALS.find(x => x.id === st.sel); mark("hunt");
      mountHunt(view, { id: a.id, name: a.name.toLowerCase(), L, onEnd: r => { const first = st.hunt[a.id] == null; st.hunt[a.id] = Math.max(st.hunt[a.id] || 0, r.score); save(); gain(Math.min(60, 10 + Math.round(r.score / 3)), centre()); if (done.hunt()) say(L("Hunt mission complete! 🎉", "¡Misión Caza completa! 🎉"), "good"); renderTop(); }, onClose: () => st.tab === "hunt" && viewHunt() }); };
  }
  function viewSort() {
    const left = CARDS.filter(c => !st.sorted[c.id]), cur = left[0];
    const dots = `<div class="rg-dots">${CARDS.map(c => `<i class="${st.sorted[c.id] ? "on" : ""}"></i>`).join("")}</div>`;
    if (!cur) { panel.innerHTML = `<div class="rg-h">${L("All sorted!", "¡Todo clasificado!")}</div>${dots}<div class="rg-ask">${L("Reptiles, amphibians and fish are all <b>cold-blooded</b>.", "Reptiles, anfibios y peces son todos de <b>sangre fría</b>.")}</div>`; say(L("Reptiles, amphibians and fish are all cold-blooded! 🎉", "¡Reptiles, anfibios y peces son todos de sangre fría! 🎉")); scene && scene.overview(); return; }
    const g = GROUP[cur.g], nm = (ANIMALS.find(a => a.id === cur.id) || {}).name || CARDNAME[cur.id];
    panel.innerHTML = `<div class="rg-h">${L("Which group?", "¿Qué grupo es?")}</div><div class="rg-card" id="card"><img src="photos/${cur.photo}.jpg" alt="${esc(nm)}"><div class="chips">${g.c.map(x => `<b>${x}</b>`).join("")}</div></div>
      <div class="rg-bins">${["rep", "amp", "fish"].map(k => `<button type="button" class="rg-bin" data-b="${k}"><span>${GROUP[k].i}</span>${GROUP[k].n}</button>`).join("")}</div>${dots}`;
    panel.querySelectorAll(".rg-bin").forEach(b => b.onclick = e => {
      if (b.dataset.b === cur.g) { st.sorted[cur.id] = true; st.streak++; mark("sort"); burst(e.clientX, e.clientY, g.i, 8); say(L(`Yes! The ${nm} is a ${g.n}. ${g.c[0]}!`, `¡Sí! ${nm}: ${g.n}. ${g.c[0]}.`), "good"); gain(10 + Math.min(10, st.streak), { x: e.clientX, y: e.clientY }); save(); setTimeout(() => st.tab === "sort" && viewSort(), 900); }
      else { st.streak = 0; shake(panel.querySelector("#card")); shake(b); say(L(`Look closely: ${g.c[0]}. Try again!`, `Mira bien: ${g.c[0]}. ¡Inténtalo otra vez!`), "bad"); }
    });
    scene && (scene.overview(), scene.select(null)); say(L("Look at the clues. Which group?", "Mira las pistas. ¿Qué grupo es?"));
  }

  host.append(root); renderTop();
  const sh = document.querySelector(".site-head"); const setTop = () => { q(".rg-left").style.top = ((sh && getComputedStyle(sh).position === "sticky") ? sh.getBoundingClientRect().height : 0) + "px"; }; setTop(); addEventListener("resize", setTop);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos: ", "Fotos: ") + Object.entries(c).map(([k, v]) => `<a href="${esc(v.page)}" target="_blank" rel="noopener">${esc(v.file.replace(/\.[a-z]+$/i, "").slice(0, 34))}</a> (${esc(v.author)}, <a href="${esc(v.licenseUrl || v.page)}" target="_blank" rel="noopener">${esc(v.license)}</a>)`).join(" · "); }).catch(() => {});
  const start = () => go(st.tab);
  initScene(view, { reduced }).then(s => {
    scene = s;
    if (!s) { view.prepend($(`<div class="rg-nogl">${L("The 3D world cannot show on this device, but you can still play!", "El mundo en 3D no se ve en este dispositivo, ¡pero puedes jugar!")}</div>`)); start(); return; }
    ANIMALS.forEach(a => { if (st.placed[a.id]) { const ip = islandPos(a.hab); s.animals[a.id].pos.set(ip.x, .95, ip.z); } });
    start();
  }).catch(e => { console.error("3D failed", e); start(); });
  window.__rg = { st, go, get scene() { return scene; }, ANIMALS };
}
