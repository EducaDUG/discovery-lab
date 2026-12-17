/* Night Tracker - missions and HUD. All progress lives in api.state.
   1 Track Trails (tracks): follow real trails, measure the print, name the maker, compare sizes.
   2 Super Senses: owl ears, dog nose, bat echo - find a hidden thing, say which sense did it.
   3 Animal Signals: copy a wolf howl, a firefly flash and a bee dance, then say why.
   4 Guess the Animal: uncover clues, guess, then show how it meets its needs where it lives. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=28";
import { sfx, muteButton } from "../../../../engine/game/audio.js?v=28";
import { initScene, TRAIL_END, HIDE } from "./night-scene.js?v=1";

const L = (en, es) => (getLang() === "es" ? es : en);
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

const NAME = () => ({ rabbit: L("Rabbit", "Conejo"), deer: L("Deer", "Ciervo"), fox: L("Fox", "Zorro"), duck: L("Duck", "Pato"), bear: L("Bear", "Oso"), owl: L("Owl", "Búho"), bat: L("Bat", "Murciélago"), dog: L("Dog", "Perro"), wolf: L("Wolf", "Lobo"), firefly: L("Firefly", "Luciérnaga"), bee: L("Bee", "Abeja") });
const TRACKS = () => [
  { id: "rabbit", size: 4, clue: L("Two LONG prints and two small ones. This animal hops!", "Dos huellas LARGAS y dos pequeñas. ¡Este animal salta!"), wrong: ["deer", "duck"] },
  { id: "deer", size: 6, clue: L("Two pointed halves, like a split heart. It has hooves.", "Dos mitades puntiagudas. Tiene pezuñas."), wrong: ["fox", "bear"] },
  { id: "fox", size: 5, clue: L("Four toes with tiny claws, in a neat line.", "Cuatro dedos con uñas pequeñas, en línea recta."), wrong: ["rabbit", "deer"] },
  { id: "duck", size: 7, clue: L("A triangle shape: the toes are joined by skin for swimming.", "Forma de triángulo: los dedos están unidos para nadar."), wrong: ["fox", "rabbit"] },
  { id: "bear", size: 9, clue: L("HUGE print with five toes and long claws.", "Huella ENORME con cinco dedos y garras largas."), wrong: ["duck", "deer"] },
];
const SENSES = () => [
  { id: "owl", icon: "🦉", sense: "hear", title: L("Owl ears", "Oídos de búho"), act: L("Listen", "Escuchar"), story: L("A mouse squeaks under the snow. Listen like an owl and follow the rings!", "Un ratón chilla bajo la nieve. ¡Escucha como un búho y sigue los anillos!"), found: L("You found the mouse!", "¡Encontraste el ratón!"), fact: L("Owls hear tiny sounds, even under snow.", "Los búhos oyen sonidos muy pequeños, incluso bajo la nieve.") },
  { id: "dog", icon: "🐶", sense: "smell", title: L("Dog nose", "Nariz de perro"), act: L("Sniff", "Olfatear"), story: L("A bone is buried somewhere. Sniff and follow the green smell trail!", "Hay un hueso enterrado. ¡Olfatea y sigue el rastro verde!"), found: L("You found the bone!", "¡Encontraste el hueso!"), fact: L("A dog's nose smells far better than ours.", "La nariz de un perro huele mucho mejor que la nuestra.") },
  { id: "bat", icon: "🦇", sense: "echo", title: L("Bat echo", "Eco de murciélago"), act: L("Squeak!", "¡Chillar!"), story: L("It is very dark. Squeak like a bat: the echo bounces back from the moth!", "Está muy oscuro. ¡Chilla como un murciélago: el eco rebota en la polilla!"), found: L("You found the moth!", "¡Encontraste la polilla!"), fact: L("Bats squeak and listen for the echo to find food in the dark.", "Los murciélagos chillan y escuchan el eco para cazar en la oscuridad.") },
];
const SENSE_OPTS = () => ({ hear: ["👂", L("Hearing", "Oído")], smell: ["👃", L("Smell", "Olfato")], echo: ["📡", L("Echoes (sound bouncing back)", "Eco (sonido que rebota)")], sight: ["👁️", L("Sight", "Vista")] });
const MYSTERY = () => [
  { id: "owl", clues: [L("I am awake at night.", "Estoy despierto de noche."), L("I have feathers and two big eyes.", "Tengo plumas y dos ojos grandes."), L("I turn my head very far.", "Giro muchísimo la cabeza."), L("I hoot or screech and eat mice.", "Ululo o chillo y como ratones.")],
    needs: [[L("Food", "Comida"), L("Mice", "Ratones"), [L("Ice cream", "Helado"), L("Rocks", "Piedras")]], [L("Water", "Agua"), L("Mostly from its food and puddles", "De su comida y de charcos"), [L("A tap", "Un grifo"), L("It never needs water", "Nunca necesita agua")]], [L("Shelter", "Refugio"), L("A hole in a tree or a barn", "Un hueco de árbol o un granero"), [L("Under the sea", "Bajo el mar"), L("A car", "Un coche")]]] },
  { id: "bear", clues: [L("I am very big and furry.", "Soy muy grande y peludo."), L("I have long claws.", "Tengo garras largas."), L("I sleep for much of the winter.", "Duermo gran parte del invierno."), L("I love berries and fish.", "Me encantan las bayas y los peces.")],
    needs: [[L("Food", "Comida"), L("Berries, roots and fish", "Bayas, raíces y peces"), [L("Sand", "Arena"), L("Toys", "Juguetes")]], [L("Water", "Agua"), L("Rivers and streams", "Ríos y arroyos"), [L("A bottle shop", "Una tienda"), L("Only snow forever", "Nunca bebe")]], [L("Shelter", "Refugio"), L("A warm den", "Una guarida abrigada"), [L("A spider web", "Una telaraña"), L("A bird nest", "Un nido de pájaro")]]] },
  { id: "duck", clues: [L("I have feathers.", "Tengo plumas."), L("My feet are joined with skin.", "Mis patas tienen los dedos unidos."), L("I swim on ponds.", "Nado en estanques."), L("I say quack!", "¡Hago cuac!")],
    needs: [[L("Food", "Comida"), L("Water plants and bugs", "Plantas de agua e insectos"), [L("Pizza", "Pizza"), L("Bones", "Huesos")]], [L("Water", "Agua"), L("Ponds and rivers", "Estanques y ríos"), [L("Desert sand", "Arena del desierto"), L("It never drinks", "Nunca bebe")]], [L("Shelter", "Refugio"), L("A nest hidden near water", "Un nido escondido junto al agua"), [L("A deep burrow in a desert", "Una madriguera en el desierto"), L("A fridge", "Una nevera")]]] },
];
const RANKS = () => [[0, L("New Tracker", "Rastreador novato")], [70, L("Trail Finder", "Buscador de rastros")], [170, L("Night Scout", "Explorador nocturno")], [300, L("Master Tracker", "Maestro rastreador")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.tracks ??= {}; st.cmp ??= false; st.senses ??= {}; st.signals ??= {}; st.myst ??= null; st.mystDone ??= false;
  const root = document.createElement("div"); root.className = "nt";
  root.innerHTML = `
    <div class="nt-top"><div class="nt-rank"><span class="nt-av" aria-hidden="true">🔦</span><div><b id="rname"></b><div class="nt-bar"><i id="xpbar"></i></div><small id="xp"></small></div></div><div class="nt-miss" id="miss"></div><span id="mute"></span></div>
    <div class="nt-game">
      <div class="nt-view" id="view"><div class="nt-keys" aria-hidden="true">⬆️ ${L("walk", "anda")} · ⬅️➡️ ${L("turn", "gira")} · <b>${L("Space", "Espacio")}</b> ${L("jump", "salta")}</div></div>
      <div class="nt-side">
        <div class="nt-coach" id="coach" role="status" aria-live="polite"><span aria-hidden="true">🦊</span><span id="say"></span></div>
        <div class="nt-go" role="group" aria-label="${L("Missions", "Misiones")}">
          <button type="button" data-go="tracks">🐾 ${L("Track Trails", "Huellas")}</button><button type="button" data-go="senses">👂 ${L("Super Senses", "Súper sentidos")}</button>
          <button type="button" data-go="signals">📣 ${L("Animal Signals", "Señales")}</button><button type="button" data-go="guess">❓ ${L("Guess the Animal", "Adivina")}</button></div>
        <div class="nt-panel" id="panel"></div></div></div>
    <div id="bonus"></div><div class="nt-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent));
  q("#mute").append(muteButton(getLang()));
  let scene = null, mode = null, saveT = 0, run = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, k = "") => { q("#say").textContent = t; coach.className = "nt-coach " + k; };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };
  const img = (id, cls = "nt-photo") => `<img class="${cls}" src="photos/${id}.jpg" alt="${NAME()[id]}">`;
  const rankOf = () => RANKS().reduce((r, x, i) => st.xp >= x[0] ? i : r, 0);
  const done = {
    tracks: () => TRACKS().every(t => st.tracks[t.id]) && st.cmp,
    senses: () => SENSES().every(s => st.senses[s.id]),
    signals: () => ["wolf", "firefly", "bee"].every(k => st.signals[k]),
    guess: () => st.mystDone,
  };
  const top = () => { const r = rankOf(), R = RANKS(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a;
    q("#rname").textContent = R[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`; q("#xpbar").style.width = (R[r + 1] ? (st.xp - a) / (b - a) * 100 : 100) + "%";
    q("#miss").innerHTML = [["tracks", "🐾", L("Tracks", "Huellas")], ["senses", "👂", L("Senses", "Sentidos")], ["signals", "📣", L("Signals", "Señales")], ["guess", "❓", L("Mystery", "Misterio")]]
      .map(m => `<span class="nt-chip ${done[m[0]]() ? "done" : ""}">${m[1]} ${m[2]} ${done[m[0]]() ? "✅" : ""}</span>`).join(""); };
  const gain = n => { const before = rankOf(); st.xp += n; sfx.play("correct", { streak: rankOf() + 1 }); const p = document.createElement("div"); p.className = "nt-pop"; p.textContent = `+${n} XP ⭐`; view.append(p); setTimeout(() => p.remove(), 1300); scene && scene.ring();
    if (rankOf() > before) { sfx.play("levelup"); setTimeout(() => say(L(`New rank: ${RANKS()[rankOf()][1]}!`, `¡Nuevo rango: ${RANKS()[rankOf()][1]}!`), "good"), 900); }
    top(); save(); finish(); };
  const finish = () => { if (st.finished || !Object.values(done).every(f => f())) return; st.finished = true; save(); sfx.play("win");
    const c = document.createElement("div"); c.className = "nt-fin"; c.innerHTML = `<div><div style="font-size:60px">🏅</div><h3>${L("Night Tracker complete!", "¡Misión nocturna completada!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Now do the quiz below and play the bonus game!", "¡Ahora haz el quiz y juega al juego extra!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    c.querySelector("button").onclick = () => c.remove(); view.append(c); };

  /* a row of big answer buttons; wrong = shake + clue, try again */
  function choose(box, opts, hint, onRight) {
    const row = document.createElement("div"); row.className = "nt-choices";
    shuffle(opts).forEach(o => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = o.html;
      b.onclick = () => { if (!o.ok) { sfx.play("wrong"); b.classList.add("no"); b.disabled = true; say("💡 " + hint, "bad"); return; }
        if (row.dataset.done) return; row.dataset.done = 1; b.classList.add("yes"); const r = run; setTimeout(() => { if (r === run) onRight(); }, 700); gain(10); };
      row.append(b); });
    box.append(row);
  }
  const h = (html) => { panel.innerHTML = html; return panel; };
  const btn = (label, fn, cls = "btn nt-wide") => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = label; b.onclick = fn; panel.append(b); return b; };

  /* ---------- 1 tracks ---------- */
  let cur = null, curSense = null;
  function tracks(go = true) {
    run++; mode = "tracks"; const t = TRACKS().find(x => !st.tracks[x.id]);
    if (!t) return compare();
    cur = t; const n = TRACKS().filter(x => st.tracks[x.id]).length + 1;
    h(`<h3>🐾 ${L("Trail", "Rastro")} ${n} ${L("of", "de")} 5</h3><p class="nt-big">${L("Follow the footprints in the snow to the end of the trail!", "¡Sigue las huellas en la nieve hasta el final!")}</p>`);
    btn("⏩ " + L("Take me to the end", "Llévame al final"), () => { scene && scene.jumpTo(...TRAIL_END[t.id]); trailEnd(t); }, "nt-link");
    if (scene && go) scene.goTo(t.id);
    say(L("Find the yellow lantern and follow the prints.", "Busca el farol amarillo y sigue las huellas."));
    if (!scene) trailEnd(t);
  }
  function trailEnd(t) {
    run++;
    h(`<h3>📏 ${L("Measure the print", "Mide la huella")}</h3><div class="nt-ruler" role="img" aria-label="${L("Print drawn on squares", "Huella dibujada sobre cuadros")}"><div class="nt-print p-${t.id}"></div><div class="nt-sq">${Array.from({ length: t.size }, (_, i) => `<i>${i + 1}</i>`).join("")}</div></div>
      <p class="nt-big">${L("Count the squares. How long is the print?", "Cuenta los cuadros. ¿Cuánto mide la huella?")}</p>`);
    choose(panel, [t.size, t.size + 2, t.size - 2].map(v => ({ html: String(v), ok: v === t.size })), L("Point at each square and count: 1, 2, 3...", "Señala cada cuadro y cuenta: 1, 2, 3..."), () => whoMade(t));
  }
  function whoMade(t) {
    run++; h(`<h3>🔍 ${L("Who made it?", "¿Quién la hizo?")}</h3><p class="nt-big">${t.clue}</p>`);
    choose(panel, [t.id, ...t.wrong].map(id => ({ html: `${img(id, "nt-thumb")}<span>${NAME()[id]}</span>`, ok: id === t.id })), t.clue, () => {
      st.tracks[t.id] = true; save(); top(); scene && scene.reveal(t.id);
      h(`<h3>✅ ${NAME()[t.id]}!</h3>${img(t.id)}<p>${L("Print length", "Largo de la huella")}: <b>${t.size}</b> ${L("squares", "cuadros")}</p>`);
      btn(L("Next trail ➜", "Siguiente rastro ➜"), () => tracks()); finish(); });
  }
  function compare() {
    run++; if (st.cmp) { h(`<h3>🐾 ${L("All trails solved!", "¡Todos los rastros resueltos!")}</h3><p class="nt-big">${L("Big animals usually leave big prints.", "Los animales grandes suelen dejar huellas grandes.")}</p>`); return; }
    const order = TRACKS().slice().sort((a, b) => a.size - b.size); let i = 0;
    h(`<h3>⚖️ ${L("Compare the prints", "Compara las huellas")}</h3><p class="nt-big">${L("Tap them from SMALLEST to BIGGEST.", "Tócalas de la MÁS PEQUEÑA a la MÁS GRANDE.")}</p>`);
    const row = document.createElement("div"); row.className = "nt-choices"; panel.append(row);
    shuffle(order).forEach(t => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<span>${NAME()[t.id]}</span><small>${t.size} ${L("squares", "cuadros")}</small>`;
      b.onclick = () => { if (t !== order[i]) { sfx.play("wrong"); b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 500); say(L("💡 Look at the numbers: find the smallest one left.", "💡 Mira los números: busca el más pequeño que queda."), "bad"); return; }
        b.classList.add("yes"); b.disabled = true; sfx.play("pickup"); i++; if (i === order.length) { st.cmp = true; mark("tracks"); gain(20); say(L("Yes! Bigger animals usually leave bigger prints.", "¡Sí! Los animales grandes suelen dejar huellas más grandes."), "good"); } };
      row.append(b); });
  }

  /* ---------- 2 senses ---------- */
  function senses(go = true) {
    run++; mode = "senses"; const s = SENSES().find(x => !st.senses[x.id]); curSense = s || null;
    if (!s) { h(`<h3>👂 ${L("Super senses complete!", "¡Súper sentidos completado!")}</h3><p class="nt-big">${L("Animals use their senses to find food and stay safe.", "Los animales usan sus sentidos para encontrar comida y estar a salvo.")}</p>`); return; }
    h(`<h3>${s.icon} ${s.title}</h3>${img(s.id)}<p class="nt-big">${s.story}</p>`);
    btn(`${s.icon} ${s.act}`, () => { if (!scene) return found(s); if (s.id === "owl") { [0, 500, 1000].forEach(d => setTimeout(() => { scene.wave("owl", 0x6ee7ff); sfx.play("tick"); }, d)); } else if (s.id === "dog") { scene.scent("dog"); sfx.play("whoosh"); } else { scene.ping(); sfx.play("pickup"); } say(L("Now walk to the signal!", "¡Ahora camina hacia la señal!")); });
    btn("⏩ " + L("Take me there", "Llévame allí"), () => { scene && scene.jumpTo(...HIDE[s.id]); found(s); }, "nt-link");
    if (scene && go) scene.goTo(s.id);
    say(s.story);
  }
  function found(s) {
    run++; scene && scene.reveal(s.id); sfx.play("pickup");
    h(`<h3>🎉 ${s.found}</h3><p class="nt-big">${L("Which sense helped you?", "¿Qué sentido te ayudó?")}</p>`);
    const o = SENSE_OPTS();
    choose(panel, [s.sense, "sight", s.sense === "smell" ? "hear" : "smell"].map(k => ({ html: `<b>${o[k][0]}</b><span>${o[k][1]}</span>`, ok: k === s.sense })), L("It was dark, so eyes did not help much. What did you do?", "Estaba oscuro, así que los ojos no ayudaban. ¿Qué hiciste?"), () => {
      st.senses[s.id] = true; if (done.senses()) mark("senses"); save(); top(); h(`<h3>✅ ${s.title}</h3>${img(s.id)}<p class="nt-big">${s.fact}</p>`); btn(L("Next sense ➜", "Siguiente sentido ➜"), () => senses()); finish(); });
  }

  /* ---------- 3 signals ---------- */
  let ac = null;
  const howl = long => { if (!sfx.isOn()) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, d = long ? .8 : .28, o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(520, t + d * .4); o.frequency.linearRampToValueAtTime(330, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05); } catch (e) { } };
  function signals(go = true) {
    run++; mode = "signals"; const k = ["wolf", "firefly", "bee"].find(x => !st.signals[x]);
    if (!k) { h(`<h3>📣 ${L("You speak animal!", "¡Hablas animal!")}</h3><p class="nt-big">${L("Animals send messages with sound, light and movement.", "Los animales envían mensajes con sonido, luz y movimiento.")}</p>`); return; }
    if (scene && go) scene.goTo(k);
    ({ wolf: () => copy("wolf", ["long", "short"], { long: ["〰️", L("Long howl", "Aullido largo")], short: ["•", L("Short yip", "Ladrido corto")] }, 4, L("Wolf howl", "Aullido de lobo")),
      firefly: () => copy("firefly", ["left", "mid", "right"], { left: ["🟡", L("Left", "Izquierda")], mid: ["🟢", L("Middle", "Centro")], right: ["🟠", L("Right", "Derecha")] }, 4, L("Firefly flashes", "Luces de luciérnaga")),
      bee: bee })[k]();
  }
  function copy(id, keys, look, len, title) {
    const seq = Array.from({ length: len }, () => keys[(Math.random() * keys.length) | 0]); let i = 0, playing = false;
    h(`<h3>📣 ${title}</h3>${img(id)}<p class="nt-big">${L("Watch and listen. Then copy the message in the same order.", "Mira y escucha. Luego copia el mensaje en el mismo orden.")}</p><div class="nt-seq" id="seq">${seq.map(() => "<i></i>").join("")}</div>`);
    const slots = [...panel.querySelectorAll("#seq i")];
    const play = () => { if (playing) return; playing = true; i = 0; const r = run; slots.forEach(s => { s.textContent = ""; s.className = ""; });
      seq.forEach((v, n) => setTimeout(() => { if (r !== run) return; slots[n].textContent = look[v][0]; slots[n].className = "on"; if (id === "wolf") howl(v === "long"); else sfx.play("tick"); }, n * 1000));
      setTimeout(() => { if (r !== run) return; slots.forEach(s => { s.textContent = "?"; s.className = ""; }); playing = false; say(L("Your turn!", "¡Te toca!")); }, len * 1000 + 700); };
    btn("▶ " + L("Play the message", "Escuchar el mensaje"), play);
    const row = document.createElement("div"); row.className = "nt-choices"; panel.append(row);
    keys.forEach(k => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>${look[k][0]}</b><span>${look[k][1]}</span>`;
      b.onclick = () => { if (playing || i >= len || !slots[0].textContent) { if (!playing) say(L("Press Play first.", "Pulsa Escuchar primero.")); return; }
        if (k !== seq[i]) { sfx.play("wrong"); b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 500); say(L("Not quite. Press Play to see it again.", "Casi. Pulsa Escuchar para verlo otra vez."), "bad"); return; }
        if (id === "wolf") howl(k === "long"); else sfx.play("pickup"); slots[i].textContent = look[k][0]; slots[i].className = "on"; i++; if (i === len) { const r = run; setTimeout(() => r === run && why(id), 700); } };
      row.append(b); });
  }
  function bee() {
    const goal = { x: 1 + (Math.random() * 3 | 0), y: 1 + (Math.random() * 3 | 0) }; const pos = { x: 0, y: 0 };
    h(`<h3>🐝 ${L("The bee dance", "El baile de la abeja")}</h3>${img("bee")}<p class="nt-big">${L(`The dancing bee says: "Flowers are <b>${goal.x}</b> steps RIGHT and <b>${goal.y}</b> steps UP."`, `La abeja bailarina dice: "Las flores están <b>${goal.x}</b> pasos a la DERECHA y <b>${goal.y}</b> pasos hacia ARRIBA."`)}</p><div class="nt-grid" id="grid"></div>`);
    const g = panel.querySelector("#grid");
    const draw = () => { g.innerHTML = ""; for (let y = 3; y >= 0; y--) for (let x = 0; x < 4; x++) g.insertAdjacentHTML("beforeend", `<i>${pos.x === x && pos.y === y ? "🐝" : x === 0 && y === 0 ? "🏠" : ""}</i>`); }; draw();
    const row = document.createElement("div"); row.className = "nt-choices"; panel.append(row);
    [["⬅️", L("Left", "Izquierda"), -1, 0], ["⬆️", L("Up", "Arriba"), 0, 1], ["⬇️", L("Down", "Abajo"), 0, -1], ["➡️", L("Right", "Derecha"), 1, 0]].forEach(([e, n, dx, dy]) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>${e}</b><span>${n}</span>`;
      b.onclick = () => { pos.x = Math.max(0, Math.min(3, pos.x + dx)); pos.y = Math.max(0, Math.min(3, pos.y + dy)); sfx.play("click"); draw(); }; row.append(b); });
    btn("🌼 " + L("Land here!", "¡Aterrizar aquí!"), () => { if (pos.x === goal.x && pos.y === goal.y) { sfx.play("win"); gain(10); why("bee"); } else { sfx.play("wrong"); say(L(`No flowers here. Start at home: ${goal.x} right, ${goal.y} up.`, `Aquí no hay flores. Desde casa: ${goal.x} a la derecha, ${goal.y} arriba.`), "bad"); } });
  }
  function why(id) {
    run++; const Q = {
      wolf: [L("Why does a wolf howl?", "¿Por qué aúlla un lobo?"), L("To call its family group", "Para llamar a su manada"), [L("To go to sleep", "Para dormirse"), L("To read a map", "Para leer un mapa")], L("Wolves live in a group. A howl travels very far.", "Los lobos viven en grupo. Un aullido llega muy lejos.")],
      firefly: [L("Why does a firefly glow?", "¿Por qué brilla una luciérnaga?"), L("To find a partner in the dark", "Para encontrar pareja en la oscuridad"), [L("To cook food", "Para cocinar"), L("To keep warm", "Para calentarse")], L("In the dark, light is easy to see.", "En la oscuridad, la luz se ve muy bien.")],
      bee: [L("Why does a bee dance?", "¿Por qué baila una abeja?"), L("To tell others where food is", "Para decir dónde hay comida"), [L("Because it hears music", "Porque oye música"), L("To dry its feet", "Para secarse las patas")], L("Think: where did the dance lead you?", "Piensa: ¿a dónde te llevó el baile?")] }[id];
    h(`<h3>🤔 ${Q[0]}</h3>${img(id)}`);
    choose(panel, [{ html: Q[1], ok: true }, ...Q[2].map(x => ({ html: x }))], Q[3], () => { st.signals[id] = true; if (done.signals()) mark("signals"); save(); top(); signals(); finish(); });
  }

  /* ---------- 4 guess the animal ---------- */
  function guess(go = true) {
    run++; mode = "guess"; if (scene && go) scene.goTo("den");
    if (st.mystDone) { h(`<h3>❓ ${L("Mystery solved!", "¡Misterio resuelto!")}</h3>${img(st.myst)}<p class="nt-big">${NAME()[st.myst]}: ${L("its home gives it food, water and shelter.", "su hogar le da comida, agua y refugio.")}</p>`);
      btn("🔁 " + L("Try another mystery", "Probar otro misterio"), () => { st.mystDone = false; st.myst = null; save(); guess(false); }, "nt-link"); return; }
    if (!st.myst) { h(`<h3>❓ ${L("Guess the Animal", "Adivina el animal")}</h3><p class="nt-big">${L("Pick a secret envelope.", "Elige un sobre secreto.")}</p>`);
      const row = document.createElement("div"); row.className = "nt-choices"; panel.append(row);
      shuffle(MYSTERY()).forEach((m, i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>✉️</b><span>${i + 1}</span>`; b.onclick = () => { st.myst = m.id; save(); guess(false); }; row.append(b); });
      return; }
    const m = MYSTERY().find(x => x.id === st.myst); let shown = 1;
    const view1 = () => { h(`<h3>🕵️ ${L("Clues", "Pistas")}</h3><ol class="nt-clues">${m.clues.slice(0, shown).map(c => `<li>${c}</li>`).join("")}</ol>`);
      if (shown < 4) btn("🔎 " + L("Another clue", "Otra pista"), () => { shown++; view1(); }, "nt-link");
      choose(panel, ["owl", "bear", "duck", "fox"].map(id => ({ html: `${img(id, "nt-thumb")}<span>${NAME()[id]}</span>`, ok: id === m.id })), L("Read the clues again, or open one more.", "Lee las pistas otra vez o abre una más."), () => needs(m, 0)); };
    view1();
  }
  function needs(m, i) {
    run++; if (i >= m.needs.length) { st.mystDone = true; mark("guess"); save(); top(); guess(false); finish(); return; }
    const [need, right, wrong] = m.needs[i];
    h(`<h3>${NAME()[m.id]} · ${need}</h3>${img(m.id)}<p class="nt-big">${L(`How does it get what it needs: <b>${need.toLowerCase()}</b>?`, `¿Cómo consigue lo que necesita: <b>${need.toLowerCase()}</b>?`)}</p>`);
    choose(panel, [{ html: right, ok: true }, ...wrong.map(x => ({ html: x }))], L("Think about where this animal lives.", "Piensa dónde vive este animal."), () => needs(m, i + 1));
  }

  const GO = { tracks, senses, signals, guess };
  q(".nt-go").addEventListener("click", e => { const g = e.target.closest("[data-go]")?.dataset.go; if (g) { GO[g](); root.querySelectorAll(".nt-go button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.go === g))); } });
  function near(id) {
    const [kind, k] = id.split(":");
    if (kind === "end" && mode === "tracks" && cur && cur.id === k && !st.tracks[k] && !panel.querySelector(".nt-ruler")) return trailEnd(cur);
    if (kind === "find" && mode === "senses" && curSense && curSense.id === k && !st.senses[k]) { const s = curSense; curSense = null; return found(s); }
    if (k) return;
    const m = TRAIL_END[id] ? "tracks" : HIDE[id] ? "senses" : id === "den" ? "guess" : "signals";
    if (m !== mode && (!mode || done[mode]())) { GO[m](false); root.querySelectorAll(".nt-go button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.go === m))); } /* never pull a child out of an unfinished mission */
  }

  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, v]) => `${NAME()[k] || k}: ${v.author.replace(/</g, "&lt;")} (<a href="${v.page}" target="_blank" rel="noopener">${v.license}</a>)`).join(" · ") + L(" · 3D explorer: Kenney (CC0)", " · Explorador 3D: Kenney (CC0)"); }).catch(() => {});
  q("#bonus").append(mysteryCard({ lang: getLang(), exclude: [], questions: [
    { q: L("Which sense does a dog use to follow a trail?", "¿Qué sentido usa un perro para seguir un rastro?"), options: [L("Smell", "Olfato"), L("Taste", "Gusto"), L("Touch", "Tacto")], answer: 0, hook: L("Its nose is amazing!", "¡Su nariz es increíble!") },
    { q: L("Joined toes leave a ... print", "Los dedos unidos dejan huella de..."), options: [L("Duck", "Pato"), L("Deer", "Ciervo"), L("Bear", "Oso")], answer: 0, hook: L("Webbed feet help ducks swim.", "Las patas palmeadas ayudan a nadar.") },
    { q: L("How does a bat find food at night?", "¿Cómo encuentra comida un murciélago?"), options: [L("Echoes", "Eco"), L("A torch", "Linterna"), L("A map", "Mapa")], answer: 0, hook: L("It listens for sound bouncing back.", "Escucha el sonido que rebota.") },
    { q: L("A bee dances to...", "La abeja baila para..."), options: [L("Show where food is", "Decir dónde hay comida"), L("Have a party", "Hacer una fiesta"), L("Go to sleep", "Dormir")], answer: 0, hook: L("It is a message.", "Es un mensaje.") },
    { q: L("Why does a wolf howl?", "¿Por qué aúlla un lobo?"), options: [L("To call its group", "Para llamar a su manada"), L("To eat", "Para comer"), L("To swim", "Para nadar")], answer: 0, hook: L("Howls travel far.", "Los aullidos llegan lejos.") },
    { q: "9 - 5 = ?", options: ["4", "3", "5"], answer: 0, hook: L("A bear print of 9 is 4 squares longer than a fox print of 5.", "La huella del oso (9) mide 4 cuadros más que la del zorro (5).") },
    { type: "match", topic: L("Animal messages", "Mensajes animales"), q: L("How does the {a} send a message?", "¿Cómo envía mensajes {a}?"), pairs: [[L("wolf", "el lobo"), L("howl", "aullido")], [L("firefly", "la luciérnaga"), L("light", "luz")], [L("bee", "la abeja"), L("dance", "baile")], [L("bird", "el pájaro"), L("song", "canto")]], hook: L("Sound, light and movement are all messages.", "Sonido, luz y movimiento son mensajes.") },
  ], onFinish() { mark("bonus"); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  top(); h(`<h3>🔦 ${L("Choose a mission", "Elige una misión")}</h3><p class="nt-big">${L("Walk to a lantern, or tap a mission above.", "Camina hasta un farol o toca una misión.")}</p>`);
  say(L("Welcome, Tracker! It is night in the snowy forest. Walk to a yellow lantern.", "¡Bienvenido, rastreador! Es de noche en el bosque nevado. Camina hasta un farol amarillo."));
  initScene(view, { reduced, onNear: near, onJump: () => sfx.play("whoosh") }).then(s => { scene = s; window.__nt = { st, scene, go: GO, near };
    if (!s) view.innerHTML = `<p class="nt-nogl">${L("3D is not available here. Use the mission buttons.", "El 3D no está disponible. Usa los botones de misión.")}</p>`; });
}
