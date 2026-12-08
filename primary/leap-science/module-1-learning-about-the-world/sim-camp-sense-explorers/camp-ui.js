/* Camp Sense Explorers - HUD and missions. Everything the student progresses through lives in api.state.
   Mission 1 Sense Trail: walk to 5 clues, pick the sense (real photos of eye, ear, nose, tongue, hand), type the sense word.
   Mission 2 Body Lab: match body parts to needs, then Heart Hop (press Space for 10 s), read a bar chart, subtract.
   Mission 3 Talk to Max: Max acts out a need, the student reads his signal, ticks the checklist and helps him;
   then the student talks back to Max (voice, hand sign, touch). Bonus: Mystery video game. */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=26";
import { initScene, SPOTS } from "./camp-scene.js?v=1";

const ES = () => getLang() === "es";
const L = (en, es) => (ES() ? es : en);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);

const SENSES = () => [
  { id: "see", photo: "eye", word: L("SEE", "VER"), part: L("eyes", "ojos") },
  { id: "hear", photo: "ear", word: L("HEAR", "OÍR"), part: L("ears", "orejas") },
  { id: "smell", photo: "nose", word: L("SMELL", "OLER"), part: L("nose", "nariz") },
  { id: "taste", photo: "tongue", word: L("TASTE", "GUSTO"), part: L("tongue", "lengua") },
  { id: "touch", photo: "hand", word: L("TOUCH", "TOCAR"), part: L("hands", "manos") },
];
const CLUES = () => ({
  bird: { e: "🐦", sense: "hear", q: L("A bird sings in the tree. Tweet tweet!", "Un pájaro canta en el árbol. ¡Pío pío!"), why: L("We hear sounds with our ears.", "Oímos los sonidos con las orejas.") },
  flower: { e: "🌸", sense: "smell", q: L("Pretty flowers. Mmm, what a sweet smell!", "Flores bonitas. ¡Mmm, qué olor tan dulce!"), why: L("We smell with our nose.", "Olemos con la nariz.") },
  berry: { e: "🍓", sense: "taste", q: L("A grown-up gives you a safe berry. Yum!", "Un adulto te da una fresa segura. ¡Ñam!"), why: L("We taste with our tongue. Only eat food a grown-up says is safe!", "Saboreamos con la lengua. ¡Come solo lo que un adulto diga que es seguro!") },
  cone: { e: "🌰", sense: "touch", q: L("A pine cone. Is it rough or smooth?", "Una piña. ¿Es rugosa o lisa?"), why: L("We feel rough and smooth with our skin and hands.", "Sentimos lo rugoso y lo liso con la piel y las manos.") },
  butterfly: { e: "🦋", sense: "see", q: L("A butterfly with orange wings!", "¡Una mariposa con alas naranjas!"), why: L("We see colours and shapes with our eyes.", "Vemos colores y formas con los ojos.") },
});
const NEEDS = () => ({
  water: { e: "💧", label: L("Water", "Agua") }, food: { e: "🍖", label: L("Food", "Comida") },
  shelter: { e: "⛺", label: L("Shelter", "Refugio") }, play: { e: "🎾", label: L("Play", "Jugar") }, love: { e: "❤️", label: L("Companionship", "Compañía") },
});
/* Max's signals: what he does, where he goes, what he needs */
const SIGNALS = () => [
  { need: "food", spot: "bowl", e: "🥣", say: L("Max runs to his empty bowl and looks at you.", "Max corre a su cuenco vacío y te mira.") },
  { need: "water", spot: "water", e: "👅", say: L("Max pants with his tongue out. It is hot!", "Max jadea con la lengua fuera. ¡Hace calor!") },
  { need: "play", spot: "ball", e: "🎾", say: L("Max drops his ball at your feet and wags his tail.", "Max deja la pelota a tus pies y mueve la cola.") },
  { need: "shelter", spot: "tent", e: "🌧️", say: L("Rain! Max whines at the tent door.", "¡Lluvia! Max gime en la puerta de la tienda.") },
  { need: "love", spot: "rug", e: "🥺", say: L("Max nudges your hand and lies down next to you.", "Max empuja tu mano y se tumba a tu lado.") },
];
const BODY = () => [
  { need: "food", e: "🍎", part: "mouth", label: L("Eat food", "Comer") },
  { need: "air", e: "🌬️", part: "lungs", label: L("Breathe air", "Respirar aire") },
  { need: "water", e: "💧", part: "legs", label: L("Walk to the river for water", "Caminar al río por agua") },
  { need: "shelter", e: "⛺", part: "hands", label: L("Build a shelter", "Construir un refugio") },
];
const PARTS = () => ({ mouth: ["👄", L("Mouth", "Boca")], lungs: ["🫁", L("Nose + lungs", "Nariz + pulmones")], legs: ["🦵", L("Legs", "Piernas")], hands: ["✋", L("Hands", "Manos")] });
const TALK = () => [
  { e: "🗣️", label: L("Use your voice: \"Sit, Max!\"", "Usa tu voz: \"¡Sienta, Max!\""), react: "🐕", ok: L("Max hears you and sits. Dogs learn words!", "Max te oye y se sienta. ¡Los perros aprenden palabras!") },
  { e: "✋", label: L("Show a hand sign: palm down = stay", "Haz una seña: mano abajo = quieto"), react: "👀", ok: L("Max sees your hand and stays. Dogs read signs!", "Max ve tu mano y se queda. ¡Los perros leen señas!") },
  { e: "🤗", label: L("Gentle pat on his back", "Una caricia suave en el lomo"), react: "💛", ok: L("Max feels your pat. Touch says \"I love you\".", "Max siente tu caricia. El tacto dice \"te quiero\".") },
];
const RANKS = () => [[0, L("Camp Rookie", "Novato del campamento")], [60, L("Trail Scout", "Explorador del sendero")], [150, L("Sense Ranger", "Guardián de los sentidos")], [260, L("Camp Hero", "Héroe del campamento")]];

export function mkSim(host, api) {
  const st = api.state;
  st.explored ??= {}; st.xp ??= 0; st.clues ??= {}; st.body ??= {}; st.hop ??= null; st.hopAns ??= {}; st.max ??= {}; st.talk ??= {}; st.stars ??= []; st.typed ??= 0;
  const $ = h => { const n = document.createElement("div"); n.innerHTML = h.trim(); return n.firstElementChild; };
  const root = $(`<div class="cs"></div>`);
  root.innerHTML = `
    <div class="cs-top">
      <div class="cs-rank"><div class="cs-av">🧭</div><div><div class="cs-rname" id="rname"></div><div class="cs-xpbar"><i id="xpbar"></i></div><div class="cs-xp" id="xp"></div></div></div>
      <div class="cs-miss" id="miss"></div>
    </div>
    <div class="cs-game">
      <div class="cs-view" id="view">
        <div class="cs-keys" aria-hidden="true"><b>⬆️⬇️⬅️➡️</b> ${L("walk", "caminar")} · <b>${L("Space", "Espacio")}</b> ${L("jump", "saltar")}</div>
        <div class="cs-fin" id="fin"></div>
      </div>
      <div class="cs-side">
        <div class="cs-coach" id="coach" role="status" aria-live="polite"><span class="cs-bot">🤖</span><span id="say"></span></div>
        <div class="cs-go" role="group" aria-label="${L("Go to", "Ir a")}">
          <button type="button" data-go="sense">👂 ${L("Sense Trail", "Sendero")}</button>
          <button type="button" data-go="lab">💓 ${L("Body Lab", "Laboratorio")}</button>
          <button type="button" data-go="max">🐶 Max</button>
        </div>
        <div class="cs-panel" id="panel"></div>
      </div>
    </div>
    <div id="bonus"></div>
    <div class="cs-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); coach.lastChild.classList.add("cs-speak");
  let scene = null, saveT = 0, busy = false, typing = false, typeKd = null, numKd = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, kind = "") => { q("#say").textContent = t; coach.className = "cs-coach " + kind; };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };
  const rankOf = () => { let r = 0; RANKS().forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const done = {
    sense: () => Object.keys(CLUES()).every(k => st.clues[k]),
    body: () => BODY().every(b => st.body[b.need]) && st.hopAns.faster && st.hopAns.diff,
    max: () => SIGNALS().every(s => st.max[s.need]) && TALK().every((t, i) => st.talk[i]),
  };
  const MISSIONS = () => [["sense", "1", L("Five Senses", "Cinco sentidos")], ["body", "2", L("Human Patterns", "Patrones humanos")], ["max", "3", L("Talk with Pets", "Hablar con mascotas")]];
  const renderTop = () => {
    const R = RANKS(), r = rankOf(), a = R[r][0], b = R[r + 1] ? R[r + 1][0] : a + 1;
    q("#rname").textContent = R[r][1]; q("#xp").textContent = `⭐ ${st.xp} XP`;
    q("#xpbar").style.width = (R[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS().map(m => `<span class="cs-chip ${done[m[0]]() ? "done" : ""}"><b>${m[1]}</b> ${m[2]} ${done[m[0]]() ? "✅" : "○"}</span>`).join("");
  };
  const pop = (txt, x, y) => { const p = document.createElement("div"); p.className = "cs-pop"; p.textContent = txt; p.style.left = x + "px"; p.style.top = y + "px"; document.body.append(p); setTimeout(() => p.remove(), 1200); };
  const burst = (x, y, em = "✨", n = 10) => { if (reduced()) n = 3; for (let i = 0; i < n; i++) { const b = document.createElement("div"); b.className = "cs-bit"; b.textContent = em; b.style.left = x + "px"; b.style.top = y + "px";
    const a = Math.random() * 6.28, d = 40 + Math.random() * 70; b.style.setProperty("--dx", Math.cos(a) * d + "px"); b.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); document.body.append(b); setTimeout(() => b.remove(), 1000); } };
  const atEl = el => { const r = (el || view).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const gain = (n, el) => { const before = rankOf(); st.xp += n; const c = atEl(el); pop("+" + n + " XP", c.x, c.y); burst(c.x, c.y, "⭐", 8);
    if (rankOf() > before) setTimeout(() => say(L(`Level up! You are a ${RANKS()[rankOf()][1]}!`, `¡Subes de nivel! ¡Eres ${RANKS()[rankOf()][1]}!`), "good"), 600);
    renderTop(); save(); checkFinish(); };
  const shake = el => { if (!el) return; el.classList.remove("cs-shake"); void el.offsetWidth; el.classList.add("cs-shake"); };
  const photo = k => `photos/${k}.jpg`;
  const checkFinish = () => {
    if (!(done.sense() && done.body() && done.max())) return;
    const f = q("#fin"); f.innerHTML = `<div class="cs-fincard"><div class="cs-trophy">🏆</div><h3>${L("Mission complete!", "¡Misión cumplida!")}</h3><p>${RANKS()[rankOf()][1]} · ⭐ ${st.xp} XP</p><p>${L("Now answer the quiz below and play the bonus game!", "¡Ahora responde el quiz de abajo y juega al juego extra!")}</p><button type="button" class="btn">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.classList.add("on"); f.querySelector("button").onclick = () => f.classList.remove("on"); const c = atEl(view); burst(c.x, c.y, "🎉", 18);
  };

  /* ---------------- Mission 1: Sense Trail ---------------- */
  function senseIntro() {
    const left = Object.entries(CLUES()).filter(([k]) => !st.clues[k]);
    panel.innerHTML = `<h3>👂 ${L("Sense Trail", "Sendero de los sentidos")}</h3>
      <p class="cs-big">${L("Walk to the <b>orange rings</b>. Find 5 clues!", "Camina a los <b>anillos naranjas</b>. ¡Encuentra 5 pistas!")}</p>
      <div class="cs-clues">${Object.entries(CLUES()).map(([k, c]) => `<button type="button" class="cs-clue ${st.clues[k] ? "got" : ""}" data-k="${k}" aria-label="${k}">${st.clues[k] ? "✅" : c.e}</button>`).join("")}</div>
      <p class="cs-small">${L("Tap a clue to fly there.", "Toca una pista para volar allí.")} ${left.length ? "" : "🎉"}</p>`;
    panel.querySelectorAll(".cs-clue").forEach(b => b.onclick = () => { scene ? (scene.teleport(b.dataset.k), openClue(b.dataset.k)) : openClue(b.dataset.k); });
  }
  function openClue(k) {
    const c = CLUES()[k]; if (!c) return; mark("sense");
    if (st.clues[k]) { say(c.why, "good"); senseIntro(); return; }
    busy = true; say(c.q);
    panel.innerHTML = `<h3>${c.e} ${L("Which sense?", "¿Qué sentido?")}</h3><p class="cs-big">${esc(c.q)}</p>
      <div class="cs-senses">${SENSES().map((s, i) => `<button type="button" class="cs-sense" data-s="${s.id}"><img src="${photo(s.photo)}" alt="${esc(s.part)}"><span><kbd>${i + 1}</kbd> ${esc(s.word)}</span></button>`).join("")}</div>`;
    panel.querySelectorAll(".cs-sense").forEach(b => b.onclick = () => pickSense(k, b));
    if (numKd) removeEventListener("keydown", numKd);
    numKd = e => { if (typing || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const n = +e.key; const bs = panel.querySelectorAll(".cs-sense");
      if (n >= 1 && n <= 5 && bs.length) { e.preventDefault(); bs[n - 1].click(); } else if (!bs.length) { removeEventListener("keydown", numKd); numKd = null; } };
    addEventListener("keydown", numKd);
  }
  function pickSense(k, b) {
    const c = CLUES()[k], s = SENSES().find(x => x.id === b.dataset.s);
    if (s.id !== c.sense) { shake(b); b.classList.add("no"); const right = SENSES().find(x => x.id === c.sense); say(L(`Not quite. Hint: use your ${right.part}!`, `Casi. Pista: ¡usa tu ${right.part}!`), "bad"); return; }
    b.classList.add("yes"); burst(...Object.values(atEl(b)), "✨"); say(c.why, "good");
    setTimeout(() => typeWord(k, s), 700);
  }
  /* typing practice: type the sense word, letter by letter */
  function typeWord(k, s) {
    const w = s.word; let i = 0; typing = true;
    panel.innerHTML = `<h3>⌨️ ${L("Type the word!", "¡Escribe la palabra!")}</h3>
      <div class="cs-type" id="tw">${[...w].map(ch => `<span>${ch}</span>`).join("")}</div>
      <p class="cs-small">${L("Use the keyboard, or tap the letters.", "Usa el teclado o toca las letras.")}</p>
      <div class="cs-keypad">${[...new Set([...w, ...shuffle("AEIOUTRSNL".split("")).slice(0, 4)])].sort(() => Math.random() - .5).map(ch => `<button type="button" data-ch="${ch}">${ch}</button>`).join("")}</div>`;
    const spans = panel.querySelectorAll("#tw span"); spans[0].classList.add("cur");
    const press = (ch, el) => {
      ch = ch.toUpperCase(); const want = w[i];
      const norm = x => x.normalize("NFD").replace(/[̀-ͯ]/g, "");
      if (norm(ch) === norm(want)) { spans[i].classList.remove("cur"); spans[i].classList.add("ok"); i++;
        if (i >= w.length) { removeEventListener("keydown", kd); typing = false; st.typed++; st.clues[k] = true; busy = false; scene && scene.setDone(k); scene && scene.flash(k); gain(20, panel); setTimeout(senseIntro, 900);
          if (done.sense()) say(L("You used all 5 senses! Senses help us understand the world.", "¡Usaste los 5 sentidos! Los sentidos nos ayudan a entender el mundo."), "good"); }
        else spans[i].classList.add("cur"); }
      else { shake(el || spans[i]); }
    };
    const kd = e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key.length === 1 && /\p{L}/u.test(e.key)) { e.preventDefault(); press(e.key); } };
    typeKd = kd; addEventListener("keydown", kd);
    panel.querySelectorAll(".cs-keypad button").forEach(b => b.onclick = () => press(b.dataset.ch, b));
  }
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q2) => p[0] - q2[0]).map(x => x[1]);

  /* ---------------- Mission 2: Body Lab ---------------- */
  function bodyLab() {
    mark("body"); const P = PARTS(); const left = BODY().filter(b => !st.body[b.need]);
    if (left.length) {
      const b = left[0];
      say(L("Your body helps you meet your needs. Which part helps?", "Tu cuerpo te ayuda a cubrir tus necesidades. ¿Qué parte ayuda?"));
      panel.innerHTML = `<h3>💓 ${L("Body Lab", "Laboratorio del cuerpo")}</h3>
        <div class="cs-need"><span>${b.e}</span>${esc(b.label)}</div>
        <div class="cs-parts">${shuffle(Object.entries(P)).map(([id, [e, l]]) => `<button type="button" data-p="${id}"><span>${e}</span>${esc(l)}</button>`).join("")}</div>
        <p class="cs-small">${BODY().length - left.length} / ${BODY().length}</p>`;
      panel.querySelectorAll(".cs-parts button").forEach(btn => btn.onclick = () => {
        if (btn.dataset.p !== b.part) { shake(btn); say(L("Try another part. Think: what do you use to " + b.label.toLowerCase() + "?", "Prueba otra parte. Piensa: ¿qué usas para " + b.label.toLowerCase() + "?"), "bad"); return; }
        st.body[b.need] = true; btn.classList.add("yes"); gain(10, btn); setTimeout(bodyLab, 700);
      });
      return;
    }
    if (!st.hop) return heartHop();
    hopChart();
  }
  function heartHop() {
    say(L("Heart Hop! Press SPACE (or the button) to hop for 10 seconds. Watch your heart!", "¡Salto del corazón! Pulsa ESPACIO (o el botón) para saltar 10 segundos. ¡Mira tu corazón!"));
    panel.innerHTML = `<h3>💓 ${L("Heart Hop", "Salto del corazón")}</h3>
      <div class="cs-heart" id="heart">❤️</div><div class="cs-hopn"><b id="hops">0</b> ${L("hops", "saltos")} · <b id="secs">10</b> s</div>
      <button type="button" class="btn cs-hopbtn" id="hopbtn">${L("Start hopping!", "¡Empieza a saltar!")}</button>`;
    let hops = 0, running = false, t0 = 0, iv = 0;
    const heart = q("#heart");
    const hop = () => { if (!running) return; hops++; q("#hops").textContent = hops; heart.style.transform = `scale(${1 + Math.min(hops, 40) / 40})`; setTimeout(() => heart.style.transform = "", 120); };
    const kd = e => { if (e.code === "Space" && running) { e.preventDefault(); hop(); } };
    q("#hopbtn").onclick = () => {
      if (!running) { running = true; t0 = Date.now(); q("#hopbtn").textContent = L("HOP! (or Space)", "¡SALTA! (o Espacio)"); addEventListener("keydown", kd);
        iv = setInterval(() => { const left = Math.max(0, 10 - Math.floor((Date.now() - t0) / 1000)); q("#secs") && (q("#secs").textContent = left);
          if (left <= 0) { clearInterval(iv); running = false; removeEventListener("keydown", kd);
            const rest = 80, after = Math.min(140, rest + 20 + hops * 2); st.hop = { hops, rest, after }; save(); gain(15, panel); hopChart(); } }, 200); }
      else hop();
    };
  }
  function hopChart() {
    const { rest, after, hops } = st.hop, h = v => Math.round(v / 150 * 150);
    say(L("Look at your data! Read the bar chart.", "¡Mira tus datos! Lee el gráfico de barras."));
    panel.innerHTML = `<h3>📊 ${L("Your heart data", "Datos de tu corazón")}</h3>
      <div class="cs-chart"><div class="cs-bar"><i style="height:${h(rest)}px"></i><b>${rest}</b><span>😌 ${L("Resting", "En reposo")}</span></div>
      <div class="cs-bar hot"><i style="height:${h(after)}px"></i><b>${after}</b><span>🤸 ${L(`After ${hops} hops`, `Tras ${hops} saltos`)}</span></div></div>
      <p class="cs-small">${L("Heart beats in one minute", "Latidos en un minuto")}</p>
      <div class="cs-q"><p>${L("After hopping, your heart beats...", "Después de saltar, tu corazón late...")}</p>
        <div class="cs-two">${shuffle([["f", L("faster ⬆️", "más rápido ⬆️")], ["s", L("slower ⬇️", "más lento ⬇️")]]).map(([v, l]) => `<button type="button" data-v="${v}" ${st.hopAns.faster ? "disabled" : ""}>${l}</button>`).join("")}</div></div>
      <div class="cs-q"><p>${L(`How many MORE beats? ${after} − ${rest} =`, `¿Cuántos latidos MÁS? ${after} − ${rest} =`)}</p>
        <div class="cs-num"><input id="diff" inputmode="numeric" maxlength="3" aria-label="${L("Answer", "Respuesta")}" value="${st.hopAns.diff ? after - rest : ""}" ${st.hopAns.diff ? "disabled" : ""}><button type="button" class="btn" id="chk">${L("Check", "Comprobar")}</button></div></div>
      <button type="button" class="cs-link" id="again">↻ ${L("Hop again", "Saltar otra vez")}</button>`;
    panel.querySelectorAll(".cs-two button").forEach(b => b.onclick = () => {
      if (b.dataset.v !== "f") { shake(b); say(L("Look at the bars: which one is taller?", "Mira las barras: ¿cuál es más alta?"), "bad"); return; }
      st.hopAns.faster = true; b.classList.add("yes"); gain(10, b); say(L("Yes! Moving makes your heart pump faster to send more blood.", "¡Sí! Moverte hace que tu corazón bombee más rápido."), "good"); });
    q("#chk").onclick = () => { const v = parseInt(q("#diff").value, 10);
      if (v !== after - rest) { shake(q("#diff")); say(L(`Count on from ${rest} to ${after}. Try again!`, `Cuenta desde ${rest} hasta ${after}. ¡Inténtalo otra vez!`), "bad"); return; }
      st.hopAns.diff = true; q("#diff").disabled = true; gain(15, q("#chk")); say(L(`Great maths! ${after - rest} more beats.`, `¡Buenas mates! ${after - rest} latidos más.`), "good");
      if (done.body()) scene && (scene.setDone("lab"), scene.flash("lab")); };
    q("#diff").addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") q("#chk").click(); });
    q("#again").onclick = () => { st.hop = null; save(); heartHop(); };
  }

  /* ---------------- Mission 3: Talk to Max ---------------- */
  function maxHome() {
    mark("max"); const N = NEEDS();
    const next = SIGNALS().find(s => !st.max[s.need]);
    panel.innerHTML = `<h3>🐶 ${L("What does Max need?", "¿Qué necesita Max?")}</h3>
      <div class="cs-maxrow"><img src="${photo("dog")}" alt="${L("Max the beagle", "Max, el beagle")}"><ul class="cs-check">${SIGNALS().map(s => `<li class="${st.max[s.need] ? "got" : ""}"><span>${N[s.need].e}</span>${esc(N[s.need].label)}<b>${st.max[s.need] ? "✅" : "⬜"}</b></li>`).join("")}</ul></div>
      ${next ? `<button type="button" class="btn" id="watch">👀 ${L("Watch Max", "Observa a Max")}</button>` : talkHtml()}`;
    if (next) q("#watch").onclick = () => watchMax(next); else wireTalk();
  }
  async function watchMax(sig) {
    if (busy) return; busy = true; const N = NEEDS();
    say(sig.say); q("#watch") && (q("#watch").disabled = true);
    if (scene) { await scene.maxGo(SPOTS[sig.spot], sig.e); scene.maxEmo(sig.e, 30); }
    panel.insertAdjacentHTML("beforeend", `<div class="cs-q"><p>${esc(sig.say)}<br><b>${L("What is Max telling you?", "¿Qué te está diciendo Max?")}</b></p>
      <div class="cs-needs">${shuffle(Object.entries(N)).map(([k, n]) => `<button type="button" data-n="${k}"><span>${n.e}</span>${esc(n.label)}</button>`).join("")}</div></div>`);
    panel.querySelectorAll(".cs-needs button").forEach(b => b.onclick = () => helpMax(sig, b));
  }
  async function helpMax(sig, b) {
    if (b.dataset.n !== sig.need) { shake(b); say(L("Watch again: where did Max go, and what is he doing?", "Mira otra vez: ¿adónde fue Max y qué hace?"), "bad"); return; }
    b.classList.add("yes"); panel.querySelectorAll(".cs-needs button").forEach(x => x.disabled = true);
    if (scene) {
      if (sig.need === "food") scene.showFood(true);
      if (sig.need === "play") { say(L("Throw the ball! Max fetches it.", "¡Lanza la pelota! Max la trae.")); await scene.throwBall(); }
      scene.maxEmo("❤️", 3); scene.burstAt(sig.spot, sig.need === "love" ? "💛" : "✨");
    }
    st.max[sig.need] = true; gain(15, b); busy = false;
    say(L(`You understood Max! Human pattern: you need ${NEEDS()[sig.need].label.toLowerCase()} too.`, `¡Entendiste a Max! Patrón humano: tú también necesitas ${NEEDS()[sig.need].label.toLowerCase()}.`), "good");
    setTimeout(() => { scene && (scene.showFood(false), scene.maxFollow()); maxHome(); }, 2200);
  }
  const talkHtml = () => `<div class="cs-q"><p><b>${L("Now YOU talk to Max!", "¡Ahora TÚ hablas con Max!")}</b></p><div class="cs-needs talk">${TALK().map((t, i) => `<button type="button" data-t="${i}" class="${st.talk[i] ? "yes" : ""}"><span>${t.e}</span>${esc(t.label)}</button>`).join("")}</div></div>`;
  function wireTalk() {
    panel.querySelectorAll(".talk button").forEach(b => b.onclick = () => { const t = TALK()[b.dataset.t]; scene && scene.maxEmo(t.react, 2.5); say(t.ok, "good");
      if (!st.talk[b.dataset.t]) { st.talk[b.dataset.t] = true; b.classList.add("yes"); gain(10, b); if (done.max()) scene && (scene.setDone("max"), scene.flash("max")); } });
  }

  /* ---------------- routing ---------------- */
  const open = id => { if (busy && id !== "max") return; if (CLUES()[id]) return openClue(id); if (id === "lab") return bodyLab(); if (id === "max") return maxHome(); };
  q(".cs-go").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const g = b.dataset.go; busy = false; typing = false; if (typeKd) removeEventListener("keydown", typeKd);
    if (g === "sense") { const k = Object.keys(CLUES()).find(x => !st.clues[x]); if (k && scene) scene.teleport(k); k ? openClue(k) : senseIntro(); }
    else { scene && scene.teleport(g === "lab" ? "lab" : "max"); open(g); } });

  /* ---------------- mount ---------------- */
  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + Object.entries(c).map(([k, v]) => `${esc(k)}: ${esc(v.author)} (<a href="${esc(v.page)}" target="_blank" rel="noopener">${esc(v.license)}</a>)`).join(" · ") + L(" · 3D models: Kenney (CC0)", " · Modelos 3D: Kenney (CC0)"); }).catch(() => {});
  q("#bonus").append(mysteryCard({ lang: getLang(), questions: [
    { q: L("Which body part do you use to hear?", "¿Con qué parte del cuerpo oyes?"), options: [L("Ears", "Orejas"), L("Nose", "Nariz"), L("Hands", "Manos")], answer: 0, hook: L("Ears catch sounds.", "Las orejas captan los sonidos.") },
    { q: L("You smell a flower with your...", "Hueles una flor con la..."), options: [L("Nose", "Nariz"), L("Eyes", "Ojos"), L("Tongue", "Lengua")], answer: 0, hook: L("The nose smells.", "La nariz huele.") },
    { q: L("A dog wags its tail and brings a ball. It wants to...", "Un perro mueve la cola y trae la pelota. Quiere..."), options: [L("Play", "Jugar"), L("Sleep", "Dormir"), L("Hide", "Esconderse")], answer: 0, hook: L("A ball means: play with me!", "La pelota dice: ¡juega conmigo!") },
    { q: L("After running, your heart beats...", "Después de correr, tu corazón late..."), options: [L("Faster", "Más rápido"), L("Slower", "Más lento"), L("The same", "Igual")], answer: 0, hook: L("Moving makes the heart pump faster.", "Moverse hace latir más rápido el corazón.") },
    { q: L("What do people AND pets both need?", "¿Qué necesitan las personas Y las mascotas?"), options: [L("Water", "Agua"), L("A phone", "Un teléfono"), L("Toys only", "Solo juguetes")], answer: 0, hook: L("All animals need water.", "Todos los animales necesitan agua.") },
    { q: L("How many senses do we have?", "¿Cuántos sentidos tenemos?"), options: ["5", "3", "10"], answer: 0, hook: L("See, hear, smell, taste, touch.", "Ver, oír, oler, gustar, tocar.") },
    { type: "match", topic: L("Senses", "Sentidos"), q: L("Which part for {a}?", "¿Qué parte para {a}?"), pairs: [[L("see", "ver"), L("eyes", "ojos")], [L("taste", "saborear"), L("tongue", "lengua")], [L("touch", "tocar"), L("skin", "piel")], [L("hear", "oír"), L("ears", "orejas")]], hook: L("Each sense has its body part.", "Cada sentido tiene su parte del cuerpo.") },
  ], onFinish() { mark("bonus"); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  renderTop(); senseIntro();
  say(L("Hi Explorer! Help the camp: use your 5 senses, test your body and find out what Max needs!", "¡Hola, explorador! Ayuda al campamento: usa tus 5 sentidos, prueba tu cuerpo y descubre qué necesita Max."));
  initScene(view, { reduced, labels: { lab: L("Body Lab", "Laboratorio"), max: L("Talk to Max", "Habla con Max") },
    frozen: () => typing,
    onNear: id => open(id),
    onStar: i => { if (!st.stars.includes(i)) { st.stars.push(i); gain(5, view); say(L(`Star! ${st.stars.length} of 7. Count them all!`, `¡Estrella! ${st.stars.length} de 7. ¡Cuéntalas todas!`), "good"); } },
  }).then(s => {
    scene = s;
    if (!s) { view.classList.add("cs-nogl"); view.insertAdjacentHTML("beforeend", `<div class="cs-nogl-msg">🏕️ ${L("Use the buttons on the right to explore the camp.", "Usa los botones de la derecha para explorar el campamento.")}</div>`); return; }
    s.restoreStars(st.stars);
    Object.keys(CLUES()).forEach(k => st.clues[k] && s.setDone(k)); if (done.body()) s.setDone("lab"); if (done.max()) s.setDone("max");
    window.__cs = { st, scene: s };
  });
}
