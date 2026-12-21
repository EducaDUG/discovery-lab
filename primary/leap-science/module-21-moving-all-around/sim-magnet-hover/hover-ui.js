/* Magnet Hover - HUD, missions and progress. Everything the student finishes lives in api.state (st). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=29";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=29";
import { initScene } from "./hover-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const MISSIONS = [
  { id: "track", icon: "🏁", name: () => L("Motion Park", "Parque del movimiento") },
  { id: "magnet", icon: "🧲", name: () => L("Magnet Bay", "Bahía de imanes") },
  { id: "gravity", icon: "🗼", name: () => L("Gravity Tower", "Torre de la gravedad") },
];
const RANKS = [[0, () => L("New Pilot", "Piloto novato")], [60, () => L("Force Finder", "Buscador de fuerzas")], [140, () => L("Magnet Pro", "Experto en imanes")], [220, () => L("Gravity Scout", "Explorador de la gravedad")], [300, () => L("Master Pilot", "Piloto experto")]];

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.done ??= {}; st.rockLog ??= {};
  const root = document.createElement("div"); root.className = "em";
  root.innerHTML = `
    <div class="em-view" id="view">
      <div class="em-hud">
        <div class="em-rank"><span class="em-badge">🚤</span><div><b id="rname"></b><div class="em-xpbar"><i id="xpbar"></i></div><small id="xp"></small></div></div>
        <div class="em-miss" id="miss"></div>
      </div>
      <div class="em-coach" id="coach" role="status" aria-live="polite"><span class="em-bot">🤖</span><span id="say"></span></div>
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
    const n = nextId(); say(n ? L(`Drive to the ${MISSIONS.find(m => m.id === n).name()}. Follow the yellow arrow!`, `Conduce hasta: ${MISSIONS.find(m => m.id === n).name()}. ¡Sigue la flecha amarilla!`) : L("All jobs done! Zoom around the island.", "¡Todos los trabajos hechos! Conduce por la cantera."));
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
    panel.insertAdjacentHTML("beforeend", `<div class="em-done">🎉 ${L("Job done!", "¡Trabajo hecho!")}</div><button type="button" class="btn btn--signal" data-go>🚤 ${L("Drive on", "Seguir conduciendo")} <kbd>${L("Space", "Espacio")}</kbd></button>`);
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
    if (id === "track") motionPark(add);
    if (id === "magnet") magnetBay(add);
    if (id === "gravity") gravityTower(add);
    panel.querySelector("h3")?.after(speakerButton(() => panel.querySelector(".em-line")?.textContent || ""));
  }
  const ask = (add, q, opts, then, keep) => { add(frag(`<p class="em-line"><b>${q}</b></p>`)); add(choice(opts, then, keep)); };
  const act = (add, label, fn) => add(nextBtn(label, fn));
  const later = (fn, ms) => setTimeout(fn, reduced() ? 0 : ms);

  /* ---------- Mission 1: forces and movement patterns ---------- */
  function motionPark(add) {
    panel.innerHTML = head("🏁", L("Motion Park", "Parque del movimiento"), L("A push or a pull is a force. It makes things move!", "Empujar o tirar es una fuerza. ¡Hace que las cosas se muevan!"));
    say(L("Type GO to open the park!", "¡Escribe YA para abrir el parque!"));
    add(typeWord(L("GO", "YA"), () => {
      ask(add, L("Predict: which push sends the ball farther?", "Predice: ¿qué empujón lleva la bola más lejos?"),
        [{ html: "💪 " + L("A big push", "Un empujón fuerte"), ok: true }, { html: "🤏 " + L("A tiny push", "Un empujón suave"), hook: L("Think of kicking a ball softly or hard.", "Piensa en chutar flojo o fuerte.") }], () => {
          const out = add(document.createElement("div")); out.className = "em-bars"; let n = 0;
          const pushes = add(document.createElement("div")); pushes.className = "em-opts";
          [["🤏 " + L("Tiny push", "Empujón suave"), 3], ["💪 " + L("Big push", "Empujón fuerte"), 9]].forEach(([label, m]) => {
            const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = label;
            b.onclick = () => { b.disabled = true; scene && scene.roll(m); sfx.play("whoosh"); xp(3, b);
              later(() => { out.append(frag(`<div class="em-bar"><span>${label}</span><i style="width:${m * 10}%"></i><b>${m} m</b></div>`)); if (++n === 2) maths(); }, 2100); };
            pushes.append(b); });
        });
    }));
    function maths() {
      ask(add, L("9 metres take away 3 metres = how much farther?", "9 metros menos 3 metros: ¿cuánto más lejos?"),
        [{ html: "6 m", ok: true }, { html: "12 m", hook: L("Take away, don't add.", "Resta, no sumes.") }, { html: "3 m", hook: L("Count back 3 from 9.", "Cuenta 3 hacia atrás desde 9.") }], b => {
          xp(5, b); ask(add, L("You drag a toy wagon behind you. Is that a push or a pull?", "Arrastras un carrito detrás de ti. ¿Empujas o tiras?"),
            [{ html: L("A pull", "Tiras"), ok: true }, { html: L("A push", "Empujas"), hook: L("A pull brings things towards you.", "Tirar acerca las cosas hacia ti.") }], b2 => { xp(5, b2); patterns(); });
        });
    }
    function patterns() {
      const P = { straight: L("Straight line", "Línea recta"), zigzag: L("Zigzag", "Zigzag"), circle: L("Round and round", "Vueltas en círculo"), swing: L("Back and forth", "Vaivén") };
      const order = shuffle(Object.keys(P)); let i = 0;
      const box = add(document.createElement("div"));
      const DOTS = { straight: [[10, 40], [70, 40], [130, 40], [190, 40]], zigzag: [[10, 65], [55, 15], [100, 65], [145, 15], [190, 65]], circle: [[100, 8], [140, 40], [100, 72], [60, 40]], swing: [[40, 20], [100, 68], [160, 20]] };
      const show = () => {
        const k = order[i]; scene && scene.pattern(k); box.innerHTML = "";
        say(L("Watch the purple ball and its yellow trail. Which pattern?", "Mira la bola morada y su rastro amarillo. ¿Qué patrón?"));
        box.append(frag(`<p class="em-line">👀 ${i + 1} / 4</p>`));
        if (!scene) box.append(frag(`<p class="em-line">${{ straight: "• • • • •", zigzag: "╱╲╱╲╱╲", circle: "⟳", swing: "↔" }[k]}</p>`));
        box.append(choice(Object.keys(P).map(o => ({ html: P[o], ok: o === k, hook: L("Follow the yellow trail with your finger.", "Sigue el rastro amarillo con el dedo.") })), b => { xp(5, b); trace(k); }));
      };
      const trace = k => {
        say(L("Trace it! Click the dots in order: 1, 2, 3...", "¡Trázalo! Haz clic en los puntos en orden: 1, 2, 3..."));
        const d = DOTS[k], w = document.createElement("div"); w.className = "mh-trace"; let n = 0;
        w.innerHTML = `<svg viewBox="0 0 200 80" aria-hidden="true"><polyline fill="none" stroke="#7c3aed" stroke-width="3" points=""/></svg>` + d.map(([x, y], j) => `<button type="button" style="left:${x / 2}%;top:${y / .8}%" aria-label="${L("Dot", "Punto")} ${j + 1}">${j + 1}</button>`).join("");
        box.append(w); const line = w.querySelector("polyline");
        w.querySelectorAll("button").forEach((b, j) => b.onclick = () => { if (j !== n) { wrongFx(b); return; } n++; b.classList.add("ok"); sfx.play("click");
          line.setAttribute("points", d.slice(0, n).map(p => p.join(",")).join(" ") + (n === d.length && k === "circle" ? " " + d[0].join(",") : ""));
          if (n === d.length) { xp(5, b); box.append(nextBtn(i < 3 ? L("Next pattern ▶", "Siguiente patrón ▶") : L("Done ✓", "Hecho ✓"), () => { if (++i < 4) show(); else { box.innerHTML = ""; scene && scene.pattern(null); finishMission("track"); } })); } });
      };
      show();
    }
  }

  /* ---------- Mission 2: magnets ---------- */
  function magnetBay(add) {
    panel.innerHTML = head("🧲", L("Magnet Bay", "La bahía de los imanes"), L("Which things does a magnet pull? Test 6 things.", "¿Qué cosas atrae un imán? Prueba 6 cosas."));
    const THINGS = [["clip", L("Paper clips (steel)", "Clips (acero)"), true, 0xaab4c0], ["nail", L("Iron nails", "Clavos de hierro"), true, 0x8d949e], ["scissors", L("Scissors (steel)", "Tijeras (acero)"), true, 0xc9ced6],
      ["can", L("Drink can (aluminium)", "Lata (aluminio)"), false, 0xd6dbe2], ["blocks", L("Wooden blocks", "Bloques de madera"), false, 0xc8864a], ["duck", L("Rubber duck", "Pato de goma"), false, 0xffd21f]];
    const order = shuffle(THINGS); let i = 0, hits = 0; const box = add(document.createElement("div"));
    const test = () => {
      const [id, name, sticks, col] = order[i]; box.innerHTML = `<p class="em-line">${i + 1} / 6</p><div class="em-rockcard"><img class="em-photo" src="photos/${id}.jpg" alt="${name}"><b>${name}</b></div>
        <p class="em-line"><b>${L("Predict: will the magnet pull it?", "Predice: ¿lo atraerá el imán?")}</b></p>`;
      const o = document.createElement("div"); o.className = "em-opts"; box.append(o);
      [[true, "🧲 " + L("It sticks", "Se pega")], [false, "✋ " + L("It stays", "Se queda")]].forEach(([v, label]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = label;
        b.onclick = () => { o.querySelectorAll("button").forEach(x => x.disabled = true); scene && scene.magTest(sticks, col, sticks || id === "can");
          later(() => { const right = v === sticks; b.classList.add(right ? "ok" : "bad"); if (right) { hits++; xp(5, b); } else wrongFx(b);
            say((sticks ? L("CLICK! It sticks: it has iron in it.", "¡CLAC! Se pega: tiene hierro.") : id === "can" ? L("Surprise! It is metal, but aluminium does not stick.", "¡Sorpresa! Es metal, pero el aluminio no se pega.") : L("It stays. Not magnetic.", "Se queda. No es magnético.")));
            box.append(nextBtn(i < 5 ? L("Next thing ▶", "Siguiente cosa ▶") : L("Keep going ▶", "Sigue ▶"), () => { if (++i < 6) test(); else uses(); })); }, 1100); };
        o.append(b); });
    };
    say(L("Guess first, then watch the magnet!", "¡Primero adivina, luego mira el imán!")); test();
    function uses() {
      box.innerHTML = `<p class="em-line">🧲 ${L("Magnetic things here have iron or steel.", "Las cosas magnéticas aquí tienen hierro o acero.")}</p><img class="em-photo" src="photos/fridge.jpg" alt="${L("Magnets on a fridge door", "Imanes en la puerta de una nevera")}">`;
      box.append(choice([{ html: L("The magnet pulls the steel door", "El imán atrae la puerta de acero"), ok: true }, { html: L("Glue on the back holds it", "Tiene pegamento detrás"), hook: L("You can move it again and again. No glue!", "Puedes moverlo muchas veces. ¡No hay pegamento!") }], b => {
        xp(5, b); box.innerHTML = `<p class="em-line"><b>${L("What does the needle in this compass help you find?", "¿Qué te ayuda a encontrar la aguja de esta brújula?")}</b></p><img class="em-photo" src="photos/compass.jpg" alt="${L("A compass", "Una brújula")}">`;
        box.append(choice([{ html: "🧭 " + L("Which way is north", "Dónde está el norte"), ok: true }, { html: "🕒 " + L("What time it is", "Qué hora es"), hook: L("Look at the letters N, E, S, W.", "Mira las letras N, E, S, O.") }, { html: "🌡️ " + L("How hot it is", "El calor que hace"), hook: L("Look at the letters N, E, S, W.", "Mira las letras N, E, S, O.") }], b2 => { xp(5, b2); move(); }));
      }));
      box.lastChild.before(frag(`<p class="em-line"><b>${L("Why does a fridge magnet stay up?", "¿Por qué se sujeta el imán de la nevera?")}</b></p>`));
    }
    function move() {
      box.innerHTML = `<p class="em-line"><b>${L("No touching! Slide the red magnet UNDER the table. Drive the car to the green flag.", "¡Sin tocar! Desliza el imán rojo BAJO la mesa. Lleva el coche a la bandera verde.")}</b></p>
        <label class="mh-slide">🧲 <input type="range" min="-7" max="7" step="0.5" value="-7" aria-label="${L("Move the magnet", "Mueve el imán")}"></label>`;
      say(L("Drag the slider, or use the arrow keys on it.", "Arrastra el control o usa las flechas."));
      const r = box.querySelector("input"); let done = false; setTimeout(() => r.focus(), 50);
      r.addEventListener("input", () => { scene && scene.steer(+r.value); if (+r.value >= 7 && !done) { done = true; r.disabled = true; xp(10, r);
        later(() => { say(L("A magnet works THROUGH the table, without touching the car!", "¡El imán actúa A TRAVÉS de la mesa, sin tocar el coche!")); box.append(nextBtn(L("Two magnets ▶", "Dos imanes ▶"), poles)); }, 900); } });
    }
    function poles() {
      let step = 0; const R = [{ same: true, q: L("Red end faces red end. What happens?", "Rojo frente a rojo. ¿Qué pasa?") }, { same: false, q: L("Red end faces blue end. What happens?", "Rojo frente a azul. ¿Qué pasa?") }];
      const one = () => { const r = R[step]; box.innerHTML = `<p class="em-line"><b>${r.q}</b></p><p class="mh-poles">${r.same ? "🟦🟥 🟥🟦" : "🟦🟥 🟦🟥"}</p>`;
        const o = document.createElement("div"); o.className = "em-opts"; box.append(o);
        [[true, "↔️ " + L("Push apart", "Se alejan")], [false, "➡️⬅️ " + L("Pull together", "Se juntan")]].forEach(([v, label]) => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = label;
          b.onclick = () => { o.querySelectorAll("button").forEach(x => x.disabled = true); scene && scene.poles(r.same);
            later(() => { const right = v === r.same; b.classList.add(right ? "ok" : "bad"); if (right) xp(5, b); else wrongFx(b);
              say(r.same ? L("Same ends push apart.", "Los extremos iguales se alejan.") : L("Different ends pull together.", "Los extremos distintos se atraen."));
              box.append(nextBtn(step ? L("Done ✓", "Hecho ✓") : L("Try the other way ▶", "Prueba al revés ▶"), () => { if (++step < 2) one(); else { box.innerHTML = ""; finishMission("magnet"); } })); }, 1400); };
          o.append(b); }); };
      one();
    }
  }

  /* ---------- Mission 3: gravity ---------- */
  function gravityTower(add) {
    panel.innerHTML = head("🗼", L("Gravity Tower", "La torre de la gravedad"), L("Scientists start with a question we can test.", "Los científicos empiezan con una pregunta que se pueda probar."));
    say(L("Pick the question we can test at this tower.", "Elige la pregunta que podemos probar en esta torre."));
    ask(add, L("Which is a good science question?", "¿Cuál es una buena pregunta científica?"),
      [{ html: L("Does a heavy ball fall faster?", "¿Cae antes una bola pesada?"), ok: true }, { html: L("Is a red ball the prettiest?", "¿Es más bonita la bola roja?"), hook: L("That is what you like. We can't test it.", "Eso es un gusto. No se puede probar.") }, { html: L("Do you like tall towers?", "¿Te gustan las torres altas?"), hook: L("Ask about what things DO.", "Pregunta sobre lo que HACEN las cosas.") }], b => {
        xp(5, b);
        add(frag(`<p class="em-line"><b>${L("Predict: a heavy ball and a light ball drop together. Which lands first?", "Predice: caen juntas una bola pesada y una ligera. ¿Cuál llega antes?")}</b></p>`));
        const o = add(document.createElement("div")); o.className = "em-opts";
        [["heavy", L("The heavy one", "La pesada")], ["light", L("The light one", "La ligera")], ["same", L("Both together", "Las dos a la vez")]].forEach(([k, label]) => {
          const x = document.createElement("button"); x.type = "button"; x.className = "em-opt"; x.textContent = label;
          x.onclick = () => { st.gravGuess = k; save(); o.querySelectorAll("button").forEach(y => y.disabled = true); x.classList.add("ok"); sfx.play("pickup"); doDrop(); }; o.append(x); });
      });
    function doDrop() {
      say(L("Type DROP to let go!", "¡Escribe CAE para soltarlas!"));
      add(typeWord(L("DROP", "CAE"), () => { scene && scene.drop(false); sfx.play("whoosh");
        later(() => { sfx.play("thud"); say((st.gravGuess === "same" ? L("You were right! ", "¡Acertaste! ") : "") + L("Both landed at the same time!", "¡Llegaron a la vez!"));
          ask(add, L("Heavy ball: 2 seconds. Light ball: 2 seconds. What do we learn?", "Bola pesada: 2 segundos. Bola ligera: 2 segundos. ¿Qué aprendemos?"),
            [{ html: L("Mass does not change how fast they fall", "La masa no cambia la rapidez al caer"), ok: true }, { html: L("Heavy things always fall much faster", "Lo pesado cae mucho más rápido"), hook: L("Both times were 2 seconds.", "Las dos tardaron 2 segundos.") }], b => { xp(10, b); feather(); }); }, 2400); }));
    }
    function feather() {
      say(L("Now try a feather.", "Ahora prueba una pluma."));
      act(add, `🪶 ${L("Drop ball and feather", "Soltar bola y pluma")}`, () => { scene && scene.drop(true); sfx.play("whoosh");
        later(() => ask(add, L("Why did the feather float down slowly?", "¿Por qué la pluma bajó despacio?"),
          [{ html: L("The air pushed against it", "El aire la frenaba"), ok: true }, { html: L("Gravity forgot about it", "La gravedad la olvidó"), hook: L("Gravity pulls everything. Something else slowed it.", "La gravedad tira de todo. Otra cosa la frenó.") }], b => {
            xp(5, b); ask(add, L("What is gravity?", "¿Qué es la gravedad?"),
              [{ html: L("A pull towards the Earth", "Una fuerza que tira hacia la Tierra"), ok: true }, { html: L("A push up to the sky", "Un empujón hacia el cielo"), hook: L("Which way do the balls go?", "¿Hacia dónde van las bolas?") }, { html: L("A kind of magnet for wood", "Un imán para la madera"), hook: L("Gravity pulls every object, not only some.", "La gravedad tira de todos los objetos.") }], b2 => {
                xp(5, b2); say(L("Gravity pulls you down too. That is why you land after you jump!", "La gravedad también tira de ti. ¡Por eso caes al saltar!")); finishMission("gravity"); });
          }), 3600); });
    }
  }

  function showFinish() {
    const f = q("#fin"); f.hidden = false;
    f.innerHTML = `<div><div class="em-big">🏆</div><h3>${L("Magnet Hover complete!", "¡Misión aerodeslizador completada!")}</h3><p>${RANKS[rankOf()][1]()} · ${st.xp} XP</p>
      <p>${L("Forces move things. Magnets pull iron without touching. Gravity pulls everything down.", "Las fuerzas mueven las cosas. Los imanes atraen el hierro sin tocar. La gravedad tira de todo.")}</p>
      <button type="button" class="btn btn--signal" id="finok">${L("Keep driving", "Seguir conduciendo")}</button></div>`;
    f.querySelector("#finok").onclick = () => { f.hidden = true; }; sfx.play("win");
  }

  q("#bonus").append(mysteryCard({ lang: getLang(), onFinish: () => { st.explored.bonus = true; save(); }, questions: [
    { q: L("A push or a pull is called a...", "Empujar o tirar es una..."), options: [L('Force', 'Fuerza'), L('Magnet', 'Imán'), L('Shadow', 'Sombra')], answer: 0, hook: L("Forces move things.", "Las fuerzas mueven cosas.") },
    { q: L("Which one does a magnet pull?", "¿Cuál atrae un imán?"), options: [L('Iron nail', 'Clavo de hierro'), L('Wood stick', 'Palo'), L('Glass cup', 'Vaso')], answer: 0, hook: L("Iron is magnetic.", "El hierro es magnético.") },
    { q: L("A swing moves...", "Un columpio se mueve..."), options: [L('Back and forth', 'De un lado a otro'), L('Round and round', 'En círculos'), L('In zigzags', 'En zigzag')], answer: 0, hook: L("It goes there and back.", "Va y vuelve.") },
    { q: L("Two red magnet ends will...", "Dos extremos rojos..."), options: [L('Push apart', 'Se alejan'), L('Stick tight', 'Se pegan'), L('Melt away', 'Se derriten')], answer: 0, hook: L("Same ends push.", "Los iguales se repelen.") },
    { q: L("What pulls a ball down?", "¿Qué tira de la bola hacia abajo?"), options: [L('Gravity', 'Gravedad'), L('The wind', 'El viento'), L('Sunlight', 'La luz')], answer: 0, hook: L("Earth pulls everything.", "La Tierra tira de todo.") },
    { q: L("9 - 3 = ?", "9 - 3 = ?"), options: [L('6', '6'), L('12', '12'), L('5', '5')], answer: 0, hook: L("Count back three.", "Cuenta tres atrás.") },
  ] }));

  renderTop();
  say(L("Hello, pilot! Click the view, then fly with the arrow keys. Follow the yellow arrow.", "¡Hola, piloto! Haz clic en la vista y vuela con las flechas. Sigue la flecha amarilla."));
  initScene(view, {
    reduced, label: L("3D science island with a hovercraft", "Isla científica 3D con un aerodeslizador"),
    onSpace: id => park(id),
    onNear: (id, parked) => { if (id !== lastNear) { lastNear = id; landBtn.hidden = !id || parked;
      if (id && !parked) { const m = MISSIONS.find(x => x.id === id); landBtn.textContent = `⬇ ${L("Stop here", "Parar aquí")}: ${m.icon} ${m.name()}`; sfx.play("tick"); } } },
  }).then(s => {
    scene = s; window.__mhScene = s;
    if (!s) { view.classList.add("em-nogl"); say(L("No 3D here: pick a job below.", "Sin 3D aquí: elige un trabajo abajo."));
      const w = document.createElement("div"); w.className = "em-opts em-fallback";
      MISSIONS.forEach(m => { const b = document.createElement("button"); b.type = "button"; b.className = "em-opt"; b.textContent = m.icon + " " + m.name(); b.onclick = () => { parkedAt = m.id; openMission(m.id); }; w.append(b); });
      view.append(w); return; }
    s.done = st.done; s.target = nextId();
  });
  view.addEventListener("pointerdown", () => view.querySelector("canvas")?.focus());
}
