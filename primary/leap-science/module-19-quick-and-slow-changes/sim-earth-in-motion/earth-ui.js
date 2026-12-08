/* Earth in Motion - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=26";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=22";
import { initScene, PADS } from "./earth-scene.js?v=6";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "volcano", icon: "🌋", name: () => L("Volcano", "Volcán") },
  { id: "quake", icon: "🏠", name: () => L("Earthquake", "Terremoto") },
  { id: "river", icon: "🏞️", name: () => L("River", "Río") },
  { id: "rock", icon: "⛰️", name: () => L("Rock", "Roca") },
  { id: "sort", icon: "⏱️", name: () => L("Quick or slow?", "¿Rápido o lento?") },
];
const RANKS = [[0, () => L("Cadet Pilot", "Piloto cadete")], [60, () => L("Earth Spotter", "Observador de la Tierra")], [140, () => L("Rock Ranger", "Guardabosques de rocas")], [230, () => L("Land Scientist", "Científico de la Tierra")], [320, () => L("Master Pilot", "Piloto experto")]];
const SORT = () => [
  { e: "🌋", t: L("A volcano erupts", "Un volcán entra en erupción"), q: true },
  { e: "🏚️", t: L("An earthquake shakes a town", "Un terremoto sacude un pueblo"), q: true },
  { e: "⛰️", t: L("A landslide falls", "Cae un deslizamiento de tierra"), q: true },
  { e: "🏞️", t: L("A river cuts a canyon", "Un río talla un cañón"), q: false },
  { e: "🌧️", t: L("Rain wears down a rock", "La lluvia desgasta una roca"), q: false },
  { e: "🧊", t: L("A glacier moves", "Un glaciar se mueve"), q: false },
];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.rock ??= 0; st.years ??= 0; st.sorted ??= {};
  const root = document.createElement("div"); root.className = "em";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🚁</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
      <div class="em-pad" aria-label="${L("Flight buttons", "Botones de vuelo")}">
        <button type="button" data-k="f" aria-label="${L("Forward", "Adelante")}">▲</button>
        <button type="button" data-k="l" aria-label="${L("Turn left", "Girar a la izquierda")}">◀</button>
        <button type="button" data-k="b" aria-label="${L("Back", "Atrás")}">▼</button>
        <button type="button" data-k="r" aria-label="${L("Turn right", "Girar a la derecha")}">▶</button>
      </div>
      <button type="button" class="em-land" id="land"></button>
      <div class="em-keys" id="keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${L("fly", "volar")} · <kbd>${L("Space", "Espacio")}</kbd> ${L("land", "aterrizar")}</div>
      <div class="em-panel" id="panel" hidden></div>
      <div class="em-fin" id="fin" hidden></div>
    </div>
    <div class="em-under"><span id="mute"></span><span class="em-tip">${L("Click the 3D view first, then use the arrow keys.", "Haz clic primero en la vista 3D y luego usa las flechas.")}</span></div>
    <div id="bonus"></div>
    <p class="em-credit">${L("Photos (Wikimedia Commons, CC BY-SA)", "Fotos (Wikimedia Commons, CC BY-SA)")}: <a href="https://commons.wikimedia.org/wiki/File:Happisburgh_coastal_erosion.jpg" target="_blank" rel="noopener">Solipsist</a> ·
      <a href="https://commons.wikimedia.org/wiki/File:Riverbank_Erosion_-_geograph.org.uk_-_2840657.jpg" target="_blank" rel="noopener">Tony Atkin</a> ·
      <a href="https://commons.wikimedia.org/wiki/File:Gully_erosion_in_Gombe_03.jpg" target="_blank" rel="noopener">Abdulazeez Taufeeq</a> ·
      <a href="https://commons.wikimedia.org/wiki/File:Eroded_footpath_-_geograph.org.uk_-_6754126.jpg" target="_blank" rel="noopener">Alan Hughes</a> ·
      <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a> / <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">4.0</a></p>`;
  host.append(root);
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel");
  q("#mute").append(muteButton(getLang()));
  q("#coach").append(speakerButton(() => q("#say").textContent));
  const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => api.save(), 150); }; })();
  const say = t => { q("#say").textContent = t; };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const pop = (txt, el) => { const r = (el || view).getBoundingClientRect(); const p = document.createElement("div"); p.className = "em-pop"; p.textContent = txt;
    p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + scrollY + 10 + "px"; document.body.append(p); setTimeout(() => p.remove(), 1300); };
  const xp = (n, el) => { st.xp += n; pop("+" + n + " XP", el); sfx.play("correct"); renderTop(); save(); };
  const nextId = () => (MISSIONS.find(m => !st.done[m.id]) || {}).id || null;
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1](); q("#xp").textContent = st.xp + " XP";
    q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS.map((m, i) => `<span class="em-chip ${st.done[m.id] ? "done" : ""} ${m.id === nextId() ? "next" : ""}"><b>${st.done[m.id] ? "✓" : i + 1}</b> ${m.icon} ${m.name()}</span>`).join("");
    if (scene) { scene.target = nextId(); scene.padsDone = st.done; }
  };
  const wrongFx = el => { sfx.play("wrong"); el.classList.remove("em-shake"); void el.offsetWidth; el.classList.add("em-shake"); };

  let scene = null, landedAt = null;
  const landBtn = q("#land");
  const updateLand = (near, landed) => {
    if (landed) { landBtn.hidden = true; return; }
    landBtn.hidden = !near; if (near) { const m = MISSIONS.find(x => x.id === near); landBtn.textContent = `⬇ ${L("Land", "Aterrizar")}: ${m.icon} ${m.name()}`; }
  };
  let lastNear = "";
  const land = id => {
    if (!id || landedAt) return; landedAt = id; scene && scene.land(id); scene && (scene.flying = false); sfx.play("thud");
    landBtn.hidden = true; q("#keys").hidden = true; setTimeout(() => openMission(id), reduced() ? 0 : 700);
  };
  const takeOff = () => { landedAt = null; panel.hidden = true; panel.innerHTML = ""; q("#keys").hidden = false; if (scene) { scene.takeOff(); scene.flying = true; } sfx.play("whoosh");
    const n = nextId(); say(n ? L(`Follow the yellow arrow to the ${MISSIONS.find(m => m.id === n).name().toLowerCase()} pad!`, `¡Sigue la flecha amarilla hasta la pista: ${MISSIONS.find(m => m.id === n).name().toLowerCase()}!`) : L("All missions done! Fly around and enjoy the view.", "¡Todas las misiones hechas! Vuela y disfruta del paisaje."));
    view.querySelector("canvas")?.focus(); };
  landBtn.onclick = () => land(lastNear);
  root.querySelectorAll(".em-pad button").forEach(b => {
    const k = b.dataset.k, on = e => { e.preventDefault(); scene && scene.hold(k, true); }, off = () => scene && scene.hold(k, false);
    b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, off));
  });
  addEventListener("keydown", e => { if (landedAt && e.code === "Space" && panel.querySelector("[data-go]") && !e.target.closest("input")) { e.preventDefault(); takeOff(); } });

  const finishMission = id => {
    if (!st.done[id]) { st.done[id] = true; st.explored[id] = true; xp(40); }
    renderTop(); save();
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Mission complete!", "¡Misión cumplida!")}</div><button type="button" class="btn btn--signal" data-go>🚁 ${L("Take off", "Despegar")} <kbd>${L("Space", "Espacio")}</kbd></button>`);
    panel.querySelector("[data-go]").onclick = takeOff; panel.querySelector("[data-go]").focus();
    if (MISSIONS.every(m => st.done[m.id])) showFinish();
  };
  const head = (icon, title, line) => `<h3>${icon} ${title}</h3><p class="em-line">${line}</p>`;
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
  const choice = (opts, onPick) => { const w = document.createElement("div"); w.className = "em-opts";
    shuffle(opts).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.innerHTML = o.html;
      b.onclick = () => { if (w.dataset.done) return; if (o.ok) { w.dataset.done = 1; b.classList.add("ok"); onPick(b); } else { b.classList.add("bad"); wrongFx(b); if (o.hook) say(o.hook); } }; w.append(b); });
    return w; };

  function openMission(id) {
    panel.hidden = false; panel.innerHTML = ""; const add = n => panel.append(n);
    if (id === "volcano") {
      panel.innerHTML = head("🌋", L("Volcano", "Volcán"), L("Hot melted rock is under the volcano. Fill the pressure!", "Debajo del volcán hay roca caliente y derretida. ¡Llena la presión!"));
      say(L("Maths first: how much pressure? 2 + 3 = ?", "Primero mates: ¿cuánta presión? 2 + 3 = ?"));
      const m = document.createElement("p"); m.className = "em-math"; m.textContent = "2 + 3 = ?"; add(m);
      add(choice([{ html: "5", ok: true }, { html: "4", hook: L("Count on: 3, 4, 5.", "Cuenta: 3, 4, 5.") }, { html: "6", hook: L("Try counting on fingers: 2 and 3 more.", "Cuenta con los dedos: 2 y 3 más.") }], b => {
        xp(10, b); say(L("Now type LAVA to make it erupt!", "¡Ahora escribe LAVA para que entre en erupción!"));
        add(typeWord("LAVA", () => { scene && (scene.erupt(), scene.shake(1.2)); sfx.play("thud"); xp(10);
          say(L("BOOM! A volcano changes the land QUICKLY, in hours or days. Lava cools into new rock.", "¡BUM! Un volcán cambia la tierra RÁPIDO, en horas o días. La lava se enfría y forma roca nueva."));
          add(document.createRange().createContextualFragment(`<p class="em-fact">⚡ ${L("Quick change: hours to days", "Cambio rápido: de horas a días")}</p>`));
          setTimeout(() => finishMission("volcano"), reduced() ? 0 : 2500); }));
      }));
    }
    if (id === "quake") {
      let n = 0, lastK = "";
      panel.innerHTML = head("🏠", L("Earthquake", "Terremoto"), L("Under the ground, big rocks slip. The ground shakes!", "Bajo el suelo, grandes rocas se deslizan. ¡El suelo tiembla!"));
      say(L("Press ← then → again and again to shake the ground (10 times).", "Pulsa ← y luego → una y otra vez para sacudir el suelo (10 veces)."));
      const bar = document.createElement("div"); bar.className = "em-meter"; bar.innerHTML = "<i></i>"; add(bar);
      const btns = document.createElement("div"); btns.className = "em-opts"; btns.innerHTML = `<button type="button" class="em-opt" data-s="L">← ${L("Left", "Izquierda")}</button><button type="button" class="em-opt" data-s="R">${L("Right", "Derecha")} →</button>`; add(btns);
      const step = k => { if (n >= 10) return; if (k === lastK) { wrongFx(bar); say(L("Swap sides: left, right, left, right!", "¡Cambia de lado: izquierda, derecha, izquierda, derecha!")); return; }
        lastK = k; n++; bar.firstChild.style.width = n * 10 + "%"; scene && scene.shake(.4 + n * .08); sfx.play("thud");
        if (n === 10) { scene && (scene.shake(2), scene.quakeDamage(1)); removeEventListener("keydown", kd); xp(10, bar);
          say(L("The ground cracked and some houses fell! That happened in seconds: a QUICK change. What is the safe thing to do?", "¡El suelo se agrietó y algunas casas cayeron! Pasó en segundos: un cambio RÁPIDO. ¿Qué es lo seguro?"));
          add(choice([{ html: "🛡️ " + L("Drop, cover and hold on", "Agáchate, cúbrete y sujétate"), ok: true },
            { html: "⚠️ " + L("Stand next to a window", "Ponte al lado de una ventana"), hook: L("Glass can break. Get under a strong table.", "El cristal se puede romper. Métete bajo una mesa fuerte.") },
            { html: "🪑 " + L("Climb on a chair", "Súbete a una silla"), hook: L("You could fall. Get low to the floor.", "Te puedes caer. Agáchate cerca del suelo.") }], b => { xp(10, b); finishMission("quake"); })); } };
      btns.querySelectorAll("button").forEach(b => b.onclick = () => step(b.dataset.s));
      const kd = e => { if (e.code === "ArrowLeft") { e.preventDefault(); step("L"); } if (e.code === "ArrowRight") { e.preventDefault(); step("R"); } };
      addEventListener("keydown", kd);
    }
    if (id === "river") {
      panel.innerHTML = head("🏞️", L("River canyon", "Cañón del río"), L("Water carries little bits of rock and soil away. This is erosion.", "El agua se lleva trocitos de roca y tierra. Esto es la erosión."));
      say(L("Predict! What will the river do to the land in a long, long time?", "¡Predice! ¿Qué le hará el río a la tierra en mucho, mucho tiempo?"));
      add(choice([{ html: "⬇️ " + L("Dig it deeper and wider", "Hacerla más honda y ancha"), ok: true },
        { html: "⬆️ " + L("Build a tall mountain", "Construir una montaña alta"), hook: L("Rivers take land AWAY. Let's test it!", "Los ríos se LLEVAN la tierra. ¡Vamos a probarlo!") },
        { html: "➖ " + L("Nothing will change", "No cambiará nada"), hook: L("Water never stops moving. Let's test it!", "El agua nunca deja de moverse. ¡Vamos a probarlo!") }], b => {
        xp(10, b); say(L("Now fast-forward time. Press the buttons in order.", "Ahora adelanta el tiempo. Pulsa los botones en orden."));
        const steps = [[10, "10"], [100, "100"], [1000, "1,000"], [1000000, "1,000,000"]];
        const w = document.createElement("div"); w.className = "em-opts em-time"; add(w);
        const yrs = document.createElement("p"); yrs.className = "em-math"; add(yrs);
        const show = () => { yrs.textContent = `⏳ ${st.years.toLocaleString()} ${L("years", "años")}`; };
        steps.forEach(([y, lab], i) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = `⏩ ${lab} ${L("years", "años")}`;
          b.onclick = () => { const need = i === 0 ? 0 : steps[i - 1][0]; if (st.years !== need) { wrongFx(b); say(L("Go in order: smallest number first!", "¡En orden: primero el número más pequeño!")); return; }
            st.years = y; save(); show(); scene && scene.setCanyon([.15, .35, .6, 1][i]); sfx.play("whoosh"); b.disabled = true; xp(5, b);
            if (i === 3) { say(L("Look! The canyon is deep and the house on the edge fell in. Erosion is SLOW: it takes many, many years.", "¡Mira! El cañón es profundo y la casa del borde se cayó. La erosión es LENTA: tarda muchísimos años."));
              add(document.createRange().createContextualFragment(`<p class="em-fact">🐢 ${L("Slow change: years to millions of years", "Cambio lento: de años a millones de años")}</p><p class="em-line">${L("Which number has more zeros?", "¿Qué número tiene más ceros?")}</p>`));
              add(choice([{ html: "1,000,000", ok: true }, { html: "1,000", hook: L("1,000 has 3 zeros. Count the other one!", "1.000 tiene 3 ceros. ¡Cuenta el otro!") }], b2 => { xp(10, b2);
                spotErosion(() => finishMission("river")); })); } };
          w.append(b); });
        show(); if (st.years) { st.years = 0; scene && scene.setCanyon(0); show(); }
      }));
    }
    if (id === "rock") {
      const tools = [["💧", L("Rain", "Lluvia")], ["❄️", L("Ice", "Hielo")], ["🌱", L("Roots", "Raíces")], ["💨", L("Wind", "Viento")]];
      panel.innerHTML = head("⛰️", L("Big rock", "Roca grande"), L("Weathering breaks rock into small pieces. Click each tool!", "La meteorización rompe la roca en trozos pequeños. ¡Haz clic en cada herramienta!"));
      say(L("Use the mouse: click Rain, Ice, Roots and Wind on the rock.", "Usa el ratón: haz clic en Lluvia, Hielo, Raíces y Viento sobre la roca."));
      st.rock = 0; scene && scene.setRock(0); const used = {};
      const w = document.createElement("div"); w.className = "em-opts em-tools"; add(w);
      tools.forEach(([e, n], i) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt big"; b.innerHTML = `<span>${e}</span>${n}`;
        b.onclick = () => { if (used[i]) { wrongFx(b); return; } used[i] = 1; b.disabled = true; scene && (i === 0 ? scene.rain() : 0);
          const c = Object.keys(used).length; st.rock = c === 1 ? 1 : c === 2 ? 1 : c === 3 ? 2 : 3; scene && scene.setRock(st.rock); sfx.play("thud"); xp(5, b); save();
          say([L("Crack! Rain gets into the rock.", "¡Crac! La lluvia entra en la roca."), L("Ice grows in the cracks and splits it!", "¡El hielo crece en las grietas y la parte!"), L("Roots push the pieces apart. Pebbles!", "Las raíces separan los trozos. ¡Piedrecitas!"), L("Wind rubs pebbles into tiny sand.", "El viento frota las piedras hasta hacer arena.")][c - 1]);
          if (c === 4) { panel.append(document.createRange().createContextualFragment(`<p class="em-line">🍂 ${L("Sand + dead leaves = soil! Type SOIL.", "¡Arena + hojas secas = suelo! Escribe SUELO.")}</p>`));
            add(typeWord(L("SOIL", "SUELO"), () => { st.rock = 4; scene && scene.setRock(4); xp(10); save();
              say(L("Weathering made soil, and plants can grow in it!", "¡La meteorización hizo suelo y las plantas pueden crecer en él!")); finishMission("rock"); })); } };
        w.append(b); });
    }
    if (id === "sort") {
      panel.innerHTML = head("⏱️", L("Quick or slow?", "¿Rápido o lento?"), L("Sort each change.", "Clasifica cada cambio."));
      say(L("Is it a QUICK change or a SLOW change?", "¿Es un cambio RÁPIDO o LENTO?"));
      const items = shuffle(SORT()); let i = 0; const card = document.createElement("div"); card.className = "em-card"; add(card);
      const btns = document.createElement("div"); btns.className = "em-opts"; btns.innerHTML = `<button type="button" class="em-opt big" data-q="1"><span>⚡</span>${L("Quick", "Rápido")}</button><button type="button" class="em-opt big" data-q="0"><span>🐢</span>${L("Slow", "Lento")}</button>`; add(btns);
      const show = () => { const it = items[i]; card.innerHTML = `<span>${it.e}</span>${it.t}<small>${i + 1} / ${items.length}</small>`; };
      btns.querySelectorAll("button").forEach(b => b.onclick = () => { const it = items[i]; if (!it) return;
        if ((b.dataset.q === "1") === it.q) { xp(5, b); i++; if (i < items.length) show(); else { card.innerHTML = "🏆 " + L("All sorted!", "¡Todo clasificado!"); btns.remove(); finishMission("sort"); } }
        else { wrongFx(b); say(it.q ? L("That one happens in minutes or days: quick!", "Ese pasa en minutos o días: ¡rápido!") : L("That one takes many years: slow!", "Ese tarda muchos años: ¡lento!")); } });
      show();
    }
    panel.querySelector("h3").after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }

  /* Real photos of erosion people can find near home: the student decides what wore each place away. */
  function spotErosion(done) {
    const CAUSES = [["waves", "🌊", L("Sea waves", "Las olas del mar")], ["river", "🏞️", L("River water", "El agua del río")], ["rain", "🌧️", L("Rain", "La lluvia")], ["feet", "👟", L("People walking", "La gente caminando")]];
    const PH = [
      { id: "coast", ans: "waves", alt: L("A cliff by the sea with houses on top. The cliff edge is broken.", "Un acantilado junto al mar con casas encima. El borde está roto."),
        why: L("Waves hit the cliff every day. Bit by bit, the land falls into the sea.", "Las olas golpean el acantilado cada día. Poco a poco, la tierra cae al mar.") },
      { id: "river", ans: "river", alt: L("A stream in a wood. The bank above it has a bare, brown scar.", "Un arroyo en un bosque. La orilla tiene una herida marrón sin plantas."),
        why: L("The flowing water washes soil from the bank, so the bank slips.", "El agua que corre se lleva tierra de la orilla y la orilla se desliza.") },
      { id: "gully", ans: "rain", alt: L("A deep ditch cut into bare soil next to houses.", "Una zanja profunda en la tierra desnuda, al lado de casas."),
        why: L("Heavy rain runs down bare soil and carves deep ditches called gullies.", "La lluvia fuerte corre por la tierra desnuda y talla zanjas llamadas cárcavas.") },
      { id: "path", ans: "feet", alt: L("A footpath worn into a deep hole with loose stones.", "Un camino gastado con un agujero hondo y piedras sueltas."),
        why: L("Many feet loosen the ground, then rain washes it away. Stay on paths!", "Muchos pies aflojan el suelo y luego la lluvia se lo lleva. ¡Camina por los senderos!") },
    ];
    let i = 0;
    const box = document.createElement("div"); box.className = "em-spot"; panel.append(box);
    say(L("Erosion is near you too! Look at each real photo. What wore the land away?", "¡La erosión también está cerca de ti! Mira cada foto real. ¿Qué desgastó la tierra?"));
    const show = () => {
      const p = PH[i];
      box.innerHTML = `<p class="em-line">📷 ${L("Spot the erosion", "Encuentra la erosión")} ${i + 1} / ${PH.length}</p>
        <img src="photos/${p.id}.jpg" alt="${p.alt}" class="em-photo">
        <p class="em-line"><b>${L("What wore this land away?", "¿Qué desgastó esta tierra?")}</b></p>`;
      box.append(choice(CAUSES.map(([id, e, n]) => ({ html: e + " " + n, ok: id === p.ans,
        hook: L("Look again: ", "Mira otra vez: ") + p.alt })), b => {
        xp(5, b); say(p.why); sfx.play("pickup");
        const nx = document.createElement("button"); nx.type = "button"; nx.className = "btn btn--signal"; nx.style.width = "100%";
        nx.textContent = i + 1 < PH.length ? L("Next photo ▶", "Siguiente foto ▶") : L("Done! ✓", "¡Hecho! ✓");
        nx.onclick = () => { i++; if (i < PH.length) show(); else { box.innerHTML = `<p class="em-fact">📷 ${L("You found 4 kinds of erosion!", "¡Encontraste 4 tipos de erosión!")}</p>`; done(); } };
        box.append(nx); nx.focus(); }));
    };
    show();
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Earth Explorer complete!", "¡Explorador de la Tierra completado!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Quick: volcanoes, earthquakes. Slow: erosion, weathering.", "Rápido: volcanes, terremotos. Lento: erosión, meteorización.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep flying", "Seguir volando")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("Which change is QUICK?", "¿Qué cambio es RÁPIDO?"), options: [L("An earthquake", "Un terremoto"), L("A canyon forming", "Un cañón formándose"), L("Rock turning to soil", "Roca haciéndose suelo")], answer: 0, hook: L("Earthquakes last seconds.", "Los terremotos duran segundos.") },
    { q: L("What comes out of a volcano?", "¿Qué sale de un volcán?"), options: [L("Lava", "Lava"), L("Snow", "Nieve"), L("Sand castles", "Castillos de arena")], answer: 0, hook: L("Lava is melted rock.", "La lava es roca derretida.") },
    { q: L("What moves soil away in erosion?", "¿Qué se lleva la tierra en la erosión?"), options: [L("Water and wind", "El agua y el viento"), L("Sunshine only", "Solo el sol"), L("Birds singing", "Los pájaros cantando")], answer: 0, hook: L("Water and wind carry bits away.", "El agua y el viento se llevan trocitos.") },
    { q: L("Ice in a crack can...", "El hielo en una grieta puede...") , options: [L("Split the rock", "Partir la roca"), L("Glue the rock", "Pegar la roca"), L("Paint the rock", "Pintar la roca")], answer: 0, hook: L("Ice grows bigger and pushes.", "El hielo crece y empuja.") },
    { q: L("Soil is made from tiny rock bits and...", "El suelo se hace con trocitos de roca y..."), options: [L("Dead leaves and plants", "Hojas y plantas muertas"), L("Plastic", "Plástico"), L("Metal", "Metal")], answer: 0, hook: L("Rotting plants make soil rich.", "Las plantas podridas enriquecen el suelo.") },
    { q: "10 + 10 = ?", options: ["20", "11", "100"], answer: 0, hook: L("Two tens make twenty.", "Dos decenas son veinte.") },
  ] }));

  renderTop();
  say(L("Hello, pilot! Click the view, then fly with the arrow keys. Follow the yellow arrow.", "¡Hola, piloto! Haz clic en la vista y vuela con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, rockStage: st.rock, label: L("3D landscape with a helicopter", "Paisaje 3D con un helicóptero"),
    onSpace: id => land(id),
    onNear: (id, landed) => { if (id !== lastNear) { lastNear = id; updateLand(id, landed); if (id && !landed) sfx.play("tick"); } },
  }).then(s => {
    scene = s; window.__emScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a mission below.", "Sin 3D aquí: elige una misión abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { landedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    if (st.years >= 1000000) s.setCanyon(1);
    s.padsDone = st.done; s.target = nextId();
    if (MISSIONS.some(m => st.done[m.id]) && st.done.quake) s.quakeDamage(1);
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
