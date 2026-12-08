/* Dig Crew - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=26";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=22";
import { initScene } from "./dig-scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "rocks", icon: "🪨", name: () => L("Rock Lab", "Laboratorio de rocas") },
  { id: "soil", icon: "🟫", name: () => L("Soil Lab", "Laboratorio de suelo") },
  { id: "hill", icon: "⛰️", name: () => L("Save the Hill", "Salva la colina") },
];
const RANKS = [[0, () => L("New Digger", "Excavador novato")], [60, () => L("Rock Finder", "Buscador de rocas")], [140, () => L("Soil Tester", "Probador de suelos")], [220, () => L("Land Engineer", "Ingeniero del terreno")], [300, () => L("Master Digger", "Excavador experto")]];
const TYPES = () => ({
  fire: { e: "🌋", n: L("Fire rock", "Roca de fuego"), d: L("made from hot melted rock", "hecha de roca caliente derretida") },
  layer: { e: "🥪", n: L("Layer rock", "Roca de capas"), d: L("made of tiny bits pressed in layers", "hecha de trocitos apretados en capas") },
  changed: { e: "🗜️", n: L("Changed rock", "Roca cambiada"), d: L("squeezed and heated deep underground", "apretada y calentada bajo tierra") },
});
const ROCKS = () => [
  { id: "granite", n: L("Granite", "Granito"), col: 0xb9b3ad, type: "fire", hard: 3, floats: false, look: L("Speckles of shiny crystals", "Motitas de cristales brillantes") },
  { id: "pumice", n: L("Pumice", "Piedra pómez"), col: 0x9aa39a, type: "fire", hard: 1, floats: true, look: L("Lots of tiny holes, full of air", "Muchos agujeritos llenos de aire") },
  { id: "sandstone", n: L("Sandstone", "Arenisca"), col: 0xc0704a, type: "layer", hard: 1, floats: false, look: L("Stripes of sand grains, in layers", "Rayas de granos de arena, en capas") },
  { id: "marble", n: L("Marble", "Mármol"), col: 0xd9e8c0, type: "changed", hard: 2, floats: false, look: L("Smooth, with swirly colours", "Lisa, con colores en remolino") },
];
const HARD = () => [L("Soft: easy to scratch", "Blanda: se raya fácil"), L("Soft: easy to scratch", "Blanda: se raya fácil"), L("Medium: a little scratch", "Media: se raya un poco"), L("Hard: no scratch!", "Dura: ¡no se raya!")];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.rockLog ??= {};
  const root = document.createElement("div"); root.className = "em";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🚜</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">👷</span><span id="say"></span></div>
      <div class="em-pad" aria-label="${L("Driving buttons", "Botones para conducir")}">
        <button type="button" data-k="f" aria-label="${L("Forward", "Adelante")}">▲</button>
        <button type="button" data-k="l" aria-label="${L("Turn left", "Girar a la izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Back", "Atrás")}">▼</button>
        <button type="button" data-k="r" aria-label="${L("Turn right", "Girar a la derecha")}">▶</button>
      </div>
      <button type="button" class="em-land" id="land" hidden></button>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("drive", "conducir")} · <kbd>${L("Space", "Espacio")}</kbd> ${L("stop", "parar")}</div>
      <div class="em-panel" id="panel" hidden></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Click the 3D view first, then use the arrow keys.", "Haz clic primero en la vista 3D y luego usa las flechas.")}</span></div>
    <div id="bonus"></div>
    <p class="em-credit" id="credit"></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang()));
  q("#coach").append(speakerButton(() => q("#say").textContent));
  fetch("photos/credits.json").then(r => r.json()).then(c => {
    q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.values(c).map(x => `<a href="${x.page}" target="_blank" rel="noopener">${x.author.replace(/</g, "")}</a> (<a href="${x.licenseUrl || x.page}" target="_blank" rel="noopener">${x.license}</a>)`).join(" · ");
  }).catch(() => {});
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el || view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt;
    p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const nextId = () => (MISSIONS.find(m => !st.done[m.id]) || {}).id || null;
  let scene = null, parkedAt = null, lastNear = null;
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP";
    q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === nextId() ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join("");
    if (scene) { scene.target = nextId(); scene.done = st.done; }
  };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };
  const landBtn = q("#land");
  const park = id => {
    if (!id || parkedAt) return; parkedAt = id; if (scene) { scene.park(id); scene.driving = false; } sfx.play("thud");
    landBtn.hidden = true; q("#keys").hidden = true; setTimeout(() => openMission(id), reduced() ? 0 : 600);
  };
  const leave = () => { parkedAt = null; panel.hidden = true; panel.innerHTML = ""; q("#keys").hidden = false; if (scene) { scene.leave(); scene.driving = true; } sfx.play("whoosh");
    const n = nextId(); say(n ? L(`Drive to the ${MISSIONS.find(m => m.id === n).name()}. Follow the yellow arrow!`, `Conduce hasta: ${MISSIONS.find(m => m.id === n).name()}. ¡Sigue la flecha amarilla!`) : L("All jobs done! Drive around the quarry.", "¡Todos los trabajos hechos! Conduce por la cantera."));
    view.querySelector("canvas")?.focus(); };
  landBtn.onclick = () => park(lastNear);
  root.querySelectorAll(".em-pad button").forEach(b => {
    const k = b.dataset.k, on = e => { e.preventDefault(); scene && scene.hold(k, true); }, off = () => scene && scene.hold(k, false);
    b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, off));
  });
  addEventListener("keydown", e => { if (parkedAt && e.code === "Space" && panel.querySelector("[data-go]") && !e.target.closest("input")) { e.preventDefault(); leave(); } });

  const finishMission = id => {
    if (!st.done[id]) { st.done[id] = true; st.explored[id] = true; xp(40); }
    renderTop(); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Job done!", "¡Trabajo hecho!")}</div><button type="button" class="btn btn--signal" data-go>🚜 ${L("Drive on", "Seguir conduciendo")} <kbd>${L("Space", "Espacio")}</kbd></button>`);
    panel.querySelector("[data-go]").onclick = leave; panel.querySelector("[data-go]").focus();
    if (MISSIONS.every(m => st.done[m.id])) showFinish();
  };
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
  const frag = h => document.createRange().createContextualFragment(h);
  const typeWord = (word, after) => {
    const box = document.createElement("div"); box.className = "em-type";
    box.innerHTML = `<p>⌨️ ${L("Type the word:", "Escribe la palabra:")} <b class="em-word">${word.split("").map(c => `<span>${c}</span>`).join("")}</b></p>
      <input type="text" autocomplete="off" spellcheck="false" maxlength="${word.length}" aria-label="${L("Type", "Escribe")} ${word}">`;
    const inp = box.querySelector("input"), spans = box.querySelectorAll(".em-word span");
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase(); let ok = true;
      spans.forEach((s, i) => { s.className = i < v.length ? (v[i] === word[i] ? "ok" : "bad") : ""; if (i < v.length && v[i] !== word[i]) ok = false; });
      if (!ok) wrongFx(inp); else if (v.length) sfx.play("click");
      if (v === word) { inp.disabled = true; after(); } });
    setTimeout(() => inp.focus(), 50); return box;
  };
  const choice = (opts, onPick, keep) => { const w = document.createElement("div"); w.className = "em-opts";
    (keep ? opts : shuffle(opts)).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt" + (o.big ? " big" : ""); b.innerHTML = o.html;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); onPick(b); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); });
    return w; };
  const nextBtn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--signal"; b.style.width = "100%"; b.textContent = label; b.onclick = () => { b.remove(); fn(); }; return b; };

  function openMission(id) {
    panel.hidden = false; panel.innerHTML = ""; const add = n => (panel.append(n), n);
    if (id === "rocks") rockLab(add);
    if (id === "soil") soilLab(add);
    if (id === "hill") hillLab(add);
    panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }

  /* ---------- Mission 1: rocks - dig, test properties, sort into types ---------- */
  function rockLab(add) {
    panel.innerHTML = head("🪨", L("Rock Lab", "Laboratorio de rocas"), L("Dig up 4 rocks. Test each one, then find its rock family.", "Desentierra 4 rocas. Prueba cada una y busca su familia."));
    const T = TYPES(), H = HARD(), rocks = shuffle(ROCKS()); let i = 0;
    const tbl = document.createElement("table"); tbl.className = "em-tbl";
    tbl.innerHTML = `<thead><tr><th>${L("Rock", "Roca")}</th><th>🔨</th><th>💧</th><th>${L("Family", "Familia")}</th></tr></thead><tbody></tbody>`;
    say(L("Type DIG to start the digger!", "¡Escribe DIG para encender la excavadora!"));
    add(typeWord("DIG", () => next()));
    const work = document.createElement("div");
    function next() {
      if (i >= rocks.length) return compare();
      const r = rocks[i]; work.innerHTML = ""; add(work);
      say(L("Press Dig to scoop up a rock!", "¡Pulsa Excavar para sacar una roca!"));
      work.append(nextBtn(`⛏️ ${L("Dig", "Excavar")} (${i + 1}/4)`, () => {
        scene && scene.digUp(r.col); sfx.play("thud");
        setTimeout(() => {
          scene && scene.showRock(r.col, r.id === "marble" ? .25 : .95);
          work.innerHTML = `<div class="em-rockcard"><img class="em-photo" src="photos/${r.id}.jpg" alt="${r.n}"><b>${r.n}</b></div>
            <p class="em-line">${L("Do all 3 tests:", "Haz las 3 pruebas:")}</p>`;
          const res = document.createElement("div"); res.className = "em-res";
          const tests = document.createElement("div"); tests.className = "em-opts"; const did = {};
          const T3 = [["look", "🔍", L("Look", "Mirar")], ["scratch", "🔨", L("Scratch", "Rayar")], ["water", "💧", L("Water", "Agua")]];
          T3.forEach(([k, e, n]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt big"; b.innerHTML = `<span>${e}</span>${n}`;
            b.onclick = () => { if (did[k]) return; did[k] = 1; b.disabled = true; xp(3, b);
              if (k === "look") res.append(frag(`<p>🔍 ${r.look}</p>`));
              if (k === "scratch") { scene && scene.scratch(); sfx.play("click"); res.append(frag(`<p>🔨 ${H[r.hard]}</p>`)); }
              if (k === "water") { scene && scene.dunk(r.floats); sfx.play("splash"); res.append(frag(`<p>💧 ${r.floats ? L("It FLOATS! The holes are full of air.", "¡FLOTA! Los agujeros están llenos de aire.") : L("It sinks.", "Se hunde.")}</p>`)); }
              if (Object.keys(did).length === 3) family(); };
            tests.append(b); });
          work.append(tests, res);
          function family() {
            work.append(frag(`<p class="em-line"><b>${L("Which rock family is it?", "¿De qué familia es?")}</b></p>`));
            work.append(choice(Object.entries(T).map(([k, t]) => ({ big: true, html: `<span>${t.e}</span>${t.n}<small>${t.d}</small>`, ok: k === r.type,
              hook: r.type === "layer" ? L("Look for stripes: layers!", "Busca rayas: ¡capas!") : r.type === "changed" ? L("Smooth swirls come from squeezing and heating.", "Los remolinos lisos vienen de apretar y calentar.") : L("Crystals or holes come from hot melted rock.", "Cristales o agujeros vienen de roca derretida.") })), b => {
              xp(5, b); st.rockLog[r.id] = 1; save();
              { const tp=document.createElement('template'); tp.innerHTML=`<table><tbody><tr><td>${r.n}</td><td>${H[r.hard].split(":")[0]}</td><td>${r.floats ? L("floats", "flota") : L("sinks", "se hunde")}</td><td>${T[r.type].e} ${T[r.type].n}</td></tr></tbody></table>`; tbl.tBodies[0].append(tp.content.querySelector('tr')); }
              if (!tbl.isConnected) panel.insertBefore(tbl, work);
              say(`${r.n}: ${T[r.type].n} - ${T[r.type].d}.`);
              work.append(nextBtn(i + 1 < rocks.length ? L("Next rock ▶", "Siguiente roca ▶") : L("Compare ▶", "Comparar ▶"), () => { i++; next(); }));
            }, true));
          }
        }, reduced() ? 0 : 1300);
      }));
    }
    function compare() {
      work.innerHTML = ""; say(L("Look at your table. Compare the rocks!", "Mira tu tabla. ¡Compara las rocas!"));
      work.append(frag(`<p class="em-line"><b>${L("Which rock floats?", "¿Qué roca flota?")}</b></p>`));
      work.append(choice(ROCKS().map(r => ({ html: r.n, ok: r.floats, hook: L("Check the 💧 column.", "Mira la columna 💧.") })), b => {
        xp(5, b); work.append(frag(`<p class="em-line"><b>${L("Which rock is the hardest?", "¿Qué roca es la más dura?")}</b></p>`));
        work.append(choice(ROCKS().map(r => ({ html: r.n, ok: r.hard === 3, hook: L("Check the 🔨 column.", "Mira la columna 🔨.") })), b2 => {
          xp(5, b2); say(L("Granite is hard, so we build with it. Pumice is light, so we scrub feet with it!", "El granito es duro y construimos con él. La pómez es ligera: ¡frotamos los pies con ella!"));
          finishMission("rocks"); }));
      }));
    }
  }

  /* ---------- Mission 2: soil - how it forms, water test, classify photos ---------- */
  function soilLab(add) {
    panel.innerHTML = head("🟫", L("Soil Lab", "Laboratorio de suelo"), L("How is soil made? Click the steps in order.", "¿Cómo se forma el suelo? Haz clic en los pasos en orden."));
    say(L("Put the 4 steps in order, from first to last.", "Ordena los 4 pasos, del primero al último."));
    const steps = [["🪨", L("Big rock", "Roca grande")], ["🪨➡️🔹", L("Rain and ice break it into small bits", "La lluvia y el hielo la rompen en trocitos")], ["🍂🐛", L("Dead leaves and worms mix in", "Se mezclan hojas muertas y gusanos")], ["🌱", L("Soil! Plants can grow", "¡Suelo! Las plantas pueden crecer")]];
    let n = 0; const ord = document.createElement("div"); ord.className = "em-opts"; add(ord); const line = add(document.createElement("ol")); line.className = "em-order";
    shuffle(steps.map((s, i) => [...s, i])).forEach(([e, t, k]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.innerHTML = `${e} ${t}`;
      b.onclick = () => { if (k !== n) { wrongFx(b); say(n === 0 ? L("Soil starts as rock!", "¡El suelo empieza siendo roca!") : L("What comes next?", "¿Qué viene después?")); return; }
        n++; b.disabled = true; b.classList.add("ok"); line.append(frag(`<li>${e} ${t}</li>`)); sfx.play("pickup");
        if (n === 4) { xp(10, b); ord.remove(); water(); } };
      ord.append(b); });
    function water() {
      add(frag(`<p class="em-line"><b>💧 ${L("Water test: pour 10 cups of water on each soil.", "Prueba de agua: echa 10 vasos de agua en cada suelo.")}</b></p>`));
      say(L("Pour water on each soil. How much comes through?", "Echa agua en cada suelo. ¿Cuánta pasa?"));
      const DATA = { sand: 8, clay: 2, loam: 5 }, nm = { sand: L("Sand", "Arena"), clay: L("Clay", "Arcilla"), loam: L("Loam", "Tierra fértil") };
      const w = add(document.createElement("div")); w.className = "em-opts"; const out = add(document.createElement("div")); out.className = "em-bars"; let poured = 0;
      Object.keys(DATA).forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `🫗 ${nm[k]}`;
        b.onclick = () => { b.disabled = true; poured++; scene && scene.pour(k, DATA[k]); sfx.play("splash");
          setTimeout(() => { out.append(frag(`<div class="em-bar"><span>${nm[k]}</span><i style="width:${DATA[k] * 10}%"></i><b>${DATA[k]}</b></div>`));
            if (poured === 3) math(); }, reduced() ? 0 : 1400); };
        w.append(b); });
      function math() {
        add(frag(`<p class="em-line"><b>${L("Which soil let the MOST water through?", "¿Qué suelo dejó pasar MÁS agua?")}</b></p>`));
        add(choice(Object.keys(DATA).map(k => ({ html: nm[k], ok: k === "sand", hook: L("Find the longest bar.", "Busca la barra más larga.") })), b => {
          xp(5, b); say(L("Sand has big grains with gaps, so water runs through fast.", "La arena tiene granos grandes con huecos: el agua pasa rápido."));
          add(frag(`<p class="em-line"><b>${L("Sand 8 cups, clay 2 cups. How many more through sand?", "Arena 8 vasos, arcilla 2. ¿Cuántos más pasaron por la arena?")}</b> 8 − 2 = ?</p>`));
          add(choice([{ html: "6", ok: true }, { html: "10", hook: L("Take away, don't add: 8 take away 2.", "Resta, no sumes: 8 menos 2.") }, { html: "4", hook: L("Count back from 8: 7, 6.", "Cuenta hacia atrás desde 8: 7, 6.") }], b2 => { xp(5, b2); photos(); }));
        }));
      }
    }
    function photos() {
      const P = shuffle([["sand", L("Gritty grains, water runs through", "Granos ásperos, el agua pasa")], ["clay", L("Sticky when wet, cracks when dry", "Pegajosa mojada, se agrieta seca")], ["loam", L("Dark and crumbly, best for plants", "Oscura y suelta, la mejor para plantas")]]);
      const nm = { sand: L("Sand", "Arena"), clay: L("Clay", "Arcilla"), loam: L("Loam", "Tierra fértil") };
      const box = document.createElement("div"); panel.append(box); let i = 0;
      say(L("Real photos! Which kind of soil is it?", "¡Fotos reales! ¿Qué tipo de suelo es?"));
      const show = () => { const [id, clue] = P[i];
        box.innerHTML = `<p class="em-line">📷 ${i + 1} / 3</p><img class="em-photo" src="photos/${id}.jpg" alt="${L("A soil sample", "Una muestra de suelo")}">`;
        box.append(choice(["sand", "clay", "loam"].map(k => ({ html: nm[k], ok: k === id, hook: L("Clue: ", "Pista: ") + clue })), b => {
          xp(5, b); say(`${nm[id]}: ${clue}.`);
          box.append(nextBtn(i < 2 ? L("Next photo ▶", "Siguiente foto ▶") : L("Done ✓", "Hecho ✓"), () => { i++; if (i < 3) show(); else { box.innerHTML = ""; finishMission("soil"); } }));
        }, true)); };
      show();
    }
  }

  /* ---------- Mission 3: hill - design erosion fixes, test with rain, read the data ---------- */
  function hillLab(add) {
    panel.innerHTML = head("⛰️", L("Save the Hill", "Salva la colina"), L("Rain washes soil off the hill onto the village. Test 4 ideas on 4 plots!", "La lluvia arrastra tierra de la colina al pueblo. ¡Prueba 4 ideas en 4 parcelas!"));
    const COV = [["bare", "🟫", L("Nothing (bare)", "Nada (desnuda)")], ["grass", "🌱", L("Grass", "Hierba")], ["wall", "🧱", L("Rock wall", "Muro de rocas")], ["straw", "🌾", L("Straw", "Paja")]];
    const LOSS = { bare: 9, straw: 4, wall: 3, grass: 1 };
    const pick = [null, null, null, null];
    scene && scene.resetPlots();
    say(L("Give each plot a different cover. Click a plot, then a cover.", "Pon una cubierta distinta en cada parcela. Elige parcela y luego cubierta."));
    const grid = add(document.createElement("div")); grid.className = "em-plots";
    const draw = () => { grid.innerHTML = pick.map((p, i) => `<div class="em-plot"><b>${L("Plot", "Parcela")} ${i + 1}</b><div>${COV.map(([k, e, n]) =>
      `<button type="button" class="em-cv ${p === k ? "on" : ""}" data-p="${i}" data-k="${k}" aria-pressed="${p === k}" title="${n}" aria-label="${L("Plot", "Parcela")} ${i + 1}: ${n}">${e}</button>`).join("")}</div></div>`).join("") +
      `<p class="em-key">${COV.map(([, e, n]) => `${e} ${n}`).join(" · ")}</p>`;
      grid.querySelectorAll(".em-cv").forEach(b => b.onclick = () => { const i = +b.dataset.p, k = b.dataset.k; const other = pick.indexOf(k);
        if (other >= 0 && other !== i) pick[other] = null; pick[i] = k; scene && scene.setCover(i, k); if (other >= 0 && other !== i) scene && scene.setCover(other, null); sfx.play("click"); draw();
        if (pick.every(Boolean) && !q(".em-predict")) predict(); }); };
    draw();
    function predict() {
      const w = add(document.createElement("div")); w.className = "em-predict";
      w.append(frag(`<p class="em-line"><b>${L("Predict: which plot will lose the LEAST soil?", "Predice: ¿qué parcela perderá MENOS tierra?")}</b></p>`));
      const o = document.createElement("div"); o.className = "em-opts"; w.append(o);
      COV.forEach(([k, e, n]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `${e} ${n}`;
        b.onclick = () => { st.hillGuess = k; save(); o.querySelectorAll("button").forEach(x => x.disabled = true); b.classList.add("ok"); sfx.play("pickup"); rain(); }; o.append(b); });
      say(L("Make a guess. Any answer is fine: then we test it!", "Haz una predicción. Vale cualquier respuesta: ¡luego la probamos!"));
    }
    function rain() {
      grid.querySelectorAll("button").forEach(b => b.disabled = true);
      say(L("Type RAIN to start the storm!", "¡Escribe LLUVIA para empezar la tormenta!"));
      add(typeWord(L("RAIN", "LLUVIA"), () => {
        scene && scene.rain(pick.map(k => LOSS[k])); sfx.play("whoosh");
        setTimeout(() => {
          const ch = add(document.createElement("div")); ch.className = "em-bars";
          ch.innerHTML = `<p class="em-line"><b>🪣 ${L("Cups of soil washed into each bucket", "Vasos de tierra en cada cubo")}</b></p>` + pick.map((k, i) => { const c = COV.find(x => x[0] === k);
            return `<div class="em-bar"><span>${i + 1}. ${c[1]}</span><i style="width:${LOSS[k] * 10}%"></i><b>${LOSS[k]}</b></div>`; }).join("");
          const right = st.hillGuess === "grass";
          say(right ? L("Your prediction was right! Roots hold the soil.", "¡Tu predicción era correcta! Las raíces sujetan la tierra.") : L("Look at the data. Was your prediction right?", "Mira los datos. ¿Acertaste tu predicción?"));
          analyse();
        }, reduced() ? 0 : 3500);
      }));
    }
    function analyse() {
      add(frag(`<p class="em-line"><b>${L("Which cover lost the LEAST soil?", "¿Qué cubierta perdió MENOS tierra?")}</b></p>`));
      add(choice(COV.map(([k, e, n]) => ({ html: `${e} ${n}`, ok: k === "grass", hook: L("Find the shortest bar.", "Busca la barra más corta.") })), b => {
        xp(5, b);
        add(frag(`<p class="em-line"><b>${L("Bare lost 9 cups. Grass lost 1. How many more did bare lose?", "La desnuda perdió 9 vasos. La hierba, 1. ¿Cuántos más perdió la desnuda?")}</b> 9 − 1 = ?</p>`));
        add(choice([{ html: "8", ok: true }, { html: "10", hook: L("Take away: 9 take away 1.", "Resta: 9 menos 1.") }, { html: "7", hook: L("Count back one from 9.", "Cuenta uno hacia atrás desde 9.") }], b2 => {
          xp(5, b2);
          add(frag(`<p class="em-line"><b>${L("Best plan to protect the village?", "¿El mejor plan para proteger el pueblo?")}</b></p>`));
          add(choice([{ html: "🌳🌱 " + L("Plant grass and trees on the hill", "Plantar hierba y árboles en la colina"), ok: true },
            { html: "🟫 " + L("Dig away all the plants", "Quitar todas las plantas"), hook: L("Bare soil washed away the most!", "¡La tierra desnuda fue la que más se perdió!") },
            { html: "💦 " + L("Water the hill more often", "Regar más la colina"), hook: L("More water means more soil washed away.", "Más agua arrastra más tierra.") }], b3 => {
            xp(10, b3); [0, 1, 2, 3].forEach(i => scene && scene.setCover(i, "grass"));
            say(L("Great engineering! Plant roots hold soil like a net.", "¡Gran ingeniería! Las raíces sujetan la tierra como una red."));
            finishMission("hill"); }));
        }));
      }));
    }
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Dig Crew complete!", "¡Equipo de excavación completado!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Rocks have families. Soil is made from rock. Plants stop erosion.", "Las rocas tienen familias. El suelo viene de la roca. Las plantas frenan la erosión.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep driving", "Seguir conduciendo")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("Which rock has layers?", "¿Qué roca tiene capas?"), options: [L("Sandstone", "Arenisca"), L("Pumice", "Pómez"), L("Granite", "Granito")], answer: 0, hook: L("Sand bits pressed in layers.", "Granos de arena en capas.") },
    { q: L("Which rock can float?", "¿Qué roca puede flotar?"), options: [L("Pumice", "Pómez"), L("Granite", "Granito"), L("Marble", "Mármol")], answer: 0, hook: L("Its holes are full of air.", "Sus agujeros tienen aire.") },
    { q: L("Soil is made from rock and...", "El suelo se hace de roca y..."), options: [L("Dead plants", "Plantas muertas"), L("Plastic", "Plástico"), L("Glass", "Vidrio")], answer: 0, hook: L("Rotting leaves feed the soil.", "Las hojas podridas alimentan el suelo.") },
    { q: L("Which soil cracks when dry?", "¿Qué suelo se agrieta al secarse?"), options: [L("Clay", "Arcilla"), L("Sand", "Arena"), L("Loam", "Tierra fértil")], answer: 0, hook: L("Clay is sticky and tight.", "La arcilla es pegajosa y compacta.") },
    { q: L("What stops soil washing away?", "¿Qué impide que la tierra se vaya?"), options: [L("Plant roots", "Las raíces"), L("More rain", "Más lluvia"), L("Bare ground", "Suelo desnudo")], answer: 0, hook: L("Roots hold soil like a net.", "Las raíces sujetan como una red.") },
    { q: "9 − 1 = ?", options: ["8", "10", "7"], answer: 0, hook: L("Count back one.", "Cuenta uno hacia atrás.") },
  ] }));

  renderTop();
  say(L("Hello, digger driver! Click the view, then drive with the arrow keys. Follow the yellow arrow.", "¡Hola, conductor! Haz clic en la vista y conduce con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, label: L("3D quarry with a digger", "Cantera 3D con una excavadora"),
    onSpace: id => park(id),
    onNear: (id, parked) => { if (id !== lastNear) { lastNear = id; landBtn.hidden = !id || parked;
      if (id && !parked) { const m = MISSIONS.find(x => x.id === id); landBtn.textContent = `⬇ ${L("Stop here", "Parar aquí")}: ${m.icon} ${m.name()}`; sfx.play("tick"); } } },
  }).then(s => {
    scene = s; window.__digScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a job below.", "Sin 3D aquí: elige un trabajo abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { parkedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    s.done = st.done; s.target = nextId();
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
