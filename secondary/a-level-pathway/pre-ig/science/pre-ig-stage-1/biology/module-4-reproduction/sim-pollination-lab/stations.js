import { L, burstAt, shake, ticker } from "./kit.js?v=1";
import { makeArt } from "./kitart.js?v=1";

const GOLD = "#ffce6b", MINT = "#63ebcd", BLUE = "#5bdfff", PINK = "#ff8fb1";
const chips = items => items.map(([id, label]) => `<button type="button" class="df-chip" data-id="${id}">${label}</button>`).join("");
const credit = (who, lic, url) => `${L("Photo", "Foto")}: ${who}, <a href="${url}" target="_blank" rel="noopener">${lic}</a>, Wikimedia Commons`;
const SA = v => ["CC BY-SA " + v, "https://creativecommons.org/licenses/by-sa/" + v];
const CR = {
  bee: credit("R.Zante", ...SA("4.0")), grass: credit("T.Voekler", ...SA("3.0")), lily: credit("JJ Harrison", ...SA("3.0")),
  catkins: credit("Christine Matthews", ...SA("2.0")), clock: credit("Trish Steel", ...SA("2.0")),
};
const photo = (n, alt, w = 520) => `<figure class="sc-photo" style="max-width:${w}px"><img src="./photos/${n}.jpg" alt="${alt}"><figcaption class="sc-credit" style="padding:2px 8px;color:#ddd">${CR[n]}</figcaption></figure>`;

export function orient(host) {
  const K = [
    [GOLD, L("Pollination", "Polinización"), L("The transfer of pollen from the anther to the stigma.", "El paso del polen de la antera al estigma.")],
    [PINK, L("Self-pollination", "Autopolinización"), L("Pollen stays on the same plant: the same flower, or another flower on that plant.", "El polen se queda en la misma planta: la misma flor u otra flor de esa planta.")],
    [MINT, L("Cross-pollination", "Polinización cruzada"), L("Pollen reaches a different plant of the same species.", "El polen llega a otra planta de la misma especie.")],
    [BLUE, L("Carriers", "Transportadores"), L("Insects, wind or water can move the pollen.", "Los insectos, el viento o el agua pueden mover el polen.")],
  ];
  host.innerHTML = `<p class="q__hint">${L("Tap each card to open it.", "Toca cada tarjeta para abrirla.")}</p><div class="df-keys">${K.map(k => `<button type="button" class="df-key" style="--c:${k[0]};min-height:100px" aria-expanded="false"><b>${k[1]}</b><span>${k[2]}</span></button>`).join("")}</div>`;
  host.querySelectorAll(".df-key").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, b.style.getPropertyValue("--c"), 8); }));
}

export function observation(host, sim) {
  sim.state.obs = sim.state.obs || {}; const seen = sim.state.obs;
  const N = [
    [L("Body of the bee", "Cuerpo de la abeja"), L("The bee is dusted all over with tiny pale grains: pollen.", "La abeja está cubierta de granos claros diminutos: polen.")],
    [L("The petals", "Los pétalos"), L("The petals are large and brightly coloured, easy for a visitor to find.", "Los pétalos son grandes y de colores vivos, fáciles de encontrar.")],
    [L("The centre of the flower", "El centro de la flor"), L("Parts of the flower stick out where a visitor will brush against them.", "Partes de la flor sobresalen donde un visitante las rozará.")],
  ];
  host.innerHTML = `<p class="q__hint">${L("Look carefully at this real photo. Tap each notice once you can see it.", "Mira con atención esta foto real. Toca cada observación cuando la veas.")}</p>${photo("bee", L("A bumblebee covered in pollen on a red flower", "Un abejorro cubierto de polen en una flor roja"), 640)}
    <div class="df-chips">${N.map((n, i) => `<button type="button" class="df-chip ${seen[i] ? "on" : ""}" data-i="${i}">${n[0]}</button>`).join("")}</div><div class="sc-note" role="status" aria-live="polite">${L("Tap a notice.", "Toca una observación.")}</div>`;
  host.querySelectorAll(".df-chip").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.i; host.querySelector(".sc-note").textContent = N[i][1]; b.classList.add("on"); burstAt(b, BLUE, 10);
    if (!seen[i]) { seen[i] = 1; sim.saveState(); sim.recordTrial({ station: L("Observation", "Observación"), setting: N[i][0], value: "", result: N[i][1] }); }
  }));
}

/* Animation theatre: the kit's eight scenes */
const loop = (cv, fn) => { let last = performance.now(), on = true; const f = now => { if (!on) return; if (cv.isConnected) fn(Math.min(100, now - last) / 1000); last = now; requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; }; };
const calm = () => document.documentElement.dataset.reducedMotion === "on";
export function theatre(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s0 = lab.s0 || { seen: {}, i: 0 };
  let i = S.i || 0, t = 0, playing = !calm(), hide = false;
  box.innerHTML = `<p class="sc-lede">${L("Eight animated scenes. Watch each one to the end. Use <b>Predict</b> to hide the labels and answer first.", "Ocho escenas animadas. Mira cada una hasta el final. Usa <b>Predecir</b> para ocultar las etiquetas y contestar primero.")}</p>
    <canvas class="df-cv" width="1536" height="864" role="img"></canvas>
    <p class="sc-card df-cap" aria-live="polite"></p>
    <input type="range" min="0" max="1000" value="0" style="width:100%" aria-label="${L("Scene progress", "Avance de la escena")}">
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-a="prev">◀</button><button type="button" class="sc-btn" data-a="play"></button><button type="button" class="sc-btn sc-btn--ghost" data-a="next">▶</button><button type="button" class="sc-btn sc-btn--ghost" data-a="predict"></button></div>
    <div class="sc-pills"></div>`;
  const cv = box.querySelector("canvas"), art = makeArt(cv), range = box.querySelector("input"), q = s => box.querySelector(`[data-a="${s}"]`);
  function labels() { q("play").textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); q("predict").textContent = hide ? L("Reveal answer", "Ver respuesta") : L("Predict", "Predecir");
    box.querySelector(".sc-pills").innerHTML = art.scenes.map((x, k) => `<button type="button" class="sc-pill ${k === i ? "is-on" : ""} ${S.seen[k] ? "done" : ""}" data-k="${k}" aria-label="${art.tl(x[0])}">${k + 1}</button>`).join("");
    box.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => go(+b.dataset.k)));
    box.querySelector(".df-cap").textContent = art.tl(art.scenes[i][0]) + ": " + art.tl(art.scenes[i][hide ? 4 : 1]) + (hide ? "" : " " + art.tl(art.scenes[i][2]));
    cv.setAttribute("aria-label", art.tl(art.scenes[i][0]) + ". " + art.tl(art.scenes[i][hide ? 4 : 1])); }
  function paint() { art.setHidden(hide); art.render(i, t); range.value = t * 1000; }
  function seen() { if (S.seen[i]) return; S.seen[i] = 1; sim.saveState(); addXp(5, q("play")); sim.recordTrial({ station: L("Animation Theatre", "Teatro animado"), setting: art.tl(art.scenes[i][0]), value: (i + 1) + " / 8", result: art.tl(art.scenes[i][1]) }); labels(); if (Object.keys(S.seen).length === 8) done("s0"); }
  function go(k) { i = (k + 8) % 8; S.i = i; sim.saveState(); t = calm() ? .7 : 0; labels(); paint(); }
  q("prev").onclick = () => go(i - 1); q("next").onclick = () => go(i + 1);
  q("play").onclick = () => { playing = !playing; if (playing && t >= 1) t = 0; labels(); };
  q("predict").onclick = () => { hide = !hide; playing = !hide && !calm(); if (hide) t = 0; labels(); paint(); };
  range.oninput = () => { t = range.value / 1000; playing = false; labels(); paint(); if (t > .9 && !hide) seen(); };
  labels(); paint();
  return loop(cv, dt => { if (playing) { t += dt / 8; if (t >= 1) { t = 1; playing = false; labels(); } if (t > .9 && !hide) seen(); } paint(); });
}

/* Station 1: fly the bee between the kit's flowers, then name the journey */
export function station1(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s1 = lab.s1 || { got: {} };
  const NAME = { A1: L("Plant A, flower 1", "Planta A, flor 1"), A2: L("Plant A, flower 2", "Planta A, flor 2"), B1: L("Plant B, flower", "Planta B, flor") };
  const KINDS = { within: L("Within one flower", "Dentro de una flor"), same: L("Two flowers, one plant", "Dos flores, una planta"), cross: L("Two different plants", "Dos plantas distintas") };
  const POS = { A1: 170, A2: 465, B1: 850 }, FY = 385, Z = .5, ANTHER = id => [POS[id] - 45, FY - 236 * Z], STIGMA = id => [POS[id], FY - 275 * Z];
  let from = null, trip = null, t = 0, mark = null, fly = null, at = [640, 120], load = false;
  box.innerHTML = `<p class="sc-lede">${L("You are the bee. Tap the <b>anthers</b> of a flower to load pollen, then tap a <b>stigma</b> to deliver it. Then decide: self or cross? Make all three kinds of journey.", "Eres la abeja. Toca las <b>anteras</b> de una flor para cargar polen y luego un <b>estigma</b> para entregarlo. Después decide: ¿autopolinización o cruzada? Haz los tres tipos de viaje.")}</p>
    <canvas class="df-cv" width="1536" height="780" style="cursor:pointer" role="img" aria-label="${L("Plant A with two flowers and Plant B with one flower", "Planta A con dos flores y planta B con una flor")}"></canvas>
    <p class="df-h">${L("Buttons (or tap the flowers)", "Botones (o toca las flores)")}</p>
    <div class="df-chips" id="p-a">${chips(Object.entries(NAME).map(([k, v]) => [k, L("Collect: ", "Recoger: ") + v]))}</div>
    <div class="df-chips" id="p-s">${chips(Object.entries(NAME).map(([k, v]) => [k, L("Deliver: ", "Entregar: ") + v]))}</div>
    <div class="df-pred" id="p-q" hidden><p>${L("What kind of pollination was that journey?", "¿Qué tipo de polinización fue ese viaje?")}</p><div class="df-chips">${chips([["self", L("Self-pollination", "Autopolinización")], ["cross", L("Cross-pollination", "Polinización cruzada")]])}</div></div>
    <div class="df-checks" id="p-c"></div><div class="sc-card" id="p-m" role="status" aria-live="polite">${L("Start by collecting pollen from any flower.", "Empieza recogiendo polen de cualquier flor.")}</div>`;
  const $ = s => box.querySelector(s), msg = x => { $("#p-m").textContent = x; }, cv = $("canvas"), art = makeArt(cv);
  const ticks = () => { $("#p-c").innerHTML = Object.entries(KINDS).map(([k, v]) => `<span class="df-tick ${S.got[k] ? "ok" : ""}">${S.got[k] ? "✓ " : ""}${v}</span>`).join(""); };
  const flyTo = p => { fly = { a: at.slice(), b: [p[0], p[1] - 22], k: calm() ? 1 : 0 }; };
  function draw(dt) {
    if (!calm()) t = (t + dt / 8) % 1;
    art.begin(1024, 520); const c = art.c; c.fillStyle = "#061124"; c.fillRect(0, 0, 1024, 520); art.glow(512, 260, 430, "#2b6272", .25);
    art.outline("M170 330 C170 440 318 370 318 455", "#80bd5e", 13); art.outline("M465 330 C465 440 318 370 318 455", "#80bd5e", 13); art.leaf(316, 445, 1, t, .7); art.leaf(320, 445, -1, t, .7); art.root(318, 462);
    art.outline("M850 330V462", "#81bb58", 13); art.leaf(850, 440, -1, t, .7); art.root(850, 462);
    if (mark) art.shine(POS[mark], FY - 140, t * 4, 90, "#ffce6b");
    for (const id of ["A1", "A2", "B1"]) art.full(t, POS[id], FY, Z);
    art.txt("Plant A", 318, 130, 26, "#b3ec84", 700, "center"); art.txt("Plant B", 850, 130, 26, "#b3ec84", 700, "center");
    if (fly) { fly.k = Math.min(1, fly.k + dt / 1.1); const e = fly.k * fly.k * (3 - 2 * fly.k); at = [fly.a[0] + (fly.b[0] - fly.a[0]) * e, fly.a[1] + (fly.b[1] - fly.a[1]) * e - Math.sin(Math.PI * e) * 60]; if (fly.k >= 1) fly = null; }
    c.save(); c.translate(at[0], at[1] + (calm() ? 0 : Math.sin(t * 40) * 3)); c.scale(1.25, 1.25); art.bee(0, 0, t); if (load) for (let j = 0; j < 6; j++) art.grain(-19 + 7 * j, 22 + 3 * Math.cos(2 * j), 4.4, t * 5); c.restore();
  }
  function pick(id, part) {
    if (trip) { shake($("#p-q")); msg(L("First decide what kind of journey you just made.", "Primero decide qué tipo de viaje acabas de hacer.")); return; }
    if (part === "anther") { from = id; mark = id; load = true; flyTo(ANTHER(id)); msg(L("Pollen loaded from ", "Polen cargado de ") + NAME[id] + L(". Now choose a stigma.", ". Ahora elige un estigma.")); return; }
    if (!from) { shake($("#p-a")); msg(L("The bee has no pollen yet. Collect from an anther first.", "La abeja aún no tiene polen. Recoge primero de una antera.")); return; }
    trip = { from, to: id }; mark = id; load = false; flyTo(STIGMA(id)); $("#p-q").hidden = false; msg(L("Delivered: ", "Entregado: ") + NAME[from] + " → " + NAME[id]);
  }
  cv.addEventListener("click", e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1024, y = (e.clientY - r.top) / r.height * 520; const id = Object.keys(POS).find(k => Math.abs(x - POS[k]) < 100 && y > 210 && y < 420); if (!id) return; pick(id, Math.abs(x - POS[id]) < 24 && y < 275 ? "stigma" : "anther"); });
  box.querySelectorAll("#p-a .df-chip").forEach(b => b.addEventListener("click", () => pick(b.dataset.id, "anther")));
  box.querySelectorAll("#p-s .df-chip").forEach(b => b.addEventListener("click", () => pick(b.dataset.id, "stigma")));
  box.querySelectorAll("#p-q .df-chip").forEach(b => b.addEventListener("click", () => {
    if (!trip) return;
    const samePlant = trip.from[0] === trip.to[0], right = (b.dataset.id === "self") === samePlant;
    if (!right) { shake(b); msg(samePlant ? L("Look at the stems: both ends are on the same plant. Try again.", "Mira los tallos: ambos extremos están en la misma planta. Prueba otra vez.") : L("Look at the stems: the pollen reached a different plant. Try again.", "Mira los tallos: el polen llegó a otra planta. Prueba otra vez.")); return; }
    const kind = trip.from === trip.to ? "within" : samePlant ? "same" : "cross";
    sim.recordTrial({ station: L("Bee Flight", "Vuelo de la abeja"), setting: `${NAME[trip.from]} → ${NAME[trip.to]}`, value: KINDS[kind], result: samePlant ? L("Self-pollination", "Autopolinización") : L("Cross-pollination", "Polinización cruzada") });
    msg((samePlant ? L("Correct: self-pollination, one plant. ", "Correcto: autopolinización, una sola planta. ") : L("Correct: cross-pollination, two plants of the same species. ", "Correcto: polinización cruzada, dos plantas de la misma especie. ")) + L("It was also insect pollination, because a bee carried it.", "También fue polinización por insectos, porque la llevó una abeja."));
    addXp(S.got[kind] ? 3 : 20, b); S.got[kind] = 1; burstAt(b, MINT, 14); trip = null; from = null; $("#p-q").hidden = true; sim.saveState(); ticks(); if (Object.keys(S.got).length === 3) done("s1");
  }));
  ticks(); draw(0); return loop(cv, draw);
}

/* Station 2: which carrier gets pollen to a stigma? */
export function station2(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s2 = lab.s2 || { ran: {} };
  const CAR = { insect: L("Insect", "Insecto"), wind: L("Wind", "Viento"), water: L("Water current", "Corriente de agua") };
  const STIG = { small: L("Small stigma inside the flower", "Estigma pequeño dentro de la flor"), feather: L("Large feathery stigma", "Estigma grande y plumoso") };
  let car = "insect", stig = "small", n = 100, parts = [], t = 0, running = false;
  box.innerHTML = `<p class="sc-lede">${L("How many pollen grains actually reach a stigma? Choose a carrier, how much pollen is released and the stigma, then release. Test at least insect and wind. Water is how eelgrass, a flowering sea grass, is pollinated. This is a model, so its numbers are for comparing, not real measurements.", "¿Cuántos granos de polen llegan de verdad a un estigma? Elige transportador, cantidad de polen y estigma, y suelta. Prueba al menos insecto y viento. Con agua se poliniza la zostera, una planta marina con flores. Es un modelo: sus números sirven para comparar, no son medidas reales.")}</p>
    <div class="sc-pills" id="c-car">${Object.entries(CAR).map(([k, v]) => `<button type="button" class="sc-pill" data-k="${k}">${v}</button>`).join("")}</div>
    <div class="sc-pills" id="c-st">${Object.entries(STIG).map(([k, v]) => `<button type="button" class="sc-pill" data-k="${k}">${v}</button>`).join("")}</div>
    <div class="sc-pills" id="c-n">${[100, 500, 2000].map(v => `<button type="button" class="sc-pill" data-k="${v}">${v} ${L("grains", "granos")}</button>`).join("")}</div>
    <canvas class="df-cv" width="1000" height="400" aria-label="${L("Pollen travelling to a stigma", "Polen viajando hacia un estigma")}"></canvas>
    <div class="df-stats"><span>${L("RELEASED", "SOLTADOS")}<b id="c-r">0</b></span><span>${L("ON THE STIGMA", "EN EL ESTIGMA")}<b id="c-h">0</b></span><span>${L("PER 100", "DE CADA 100")}<b id="c-p">0</b></span></div>
    <button type="button" class="sc-btn sc-btn--big" id="c-go">${L("Release the pollen", "Soltar el polen")}</button>
    <div class="df-checks" id="c-c"></div><div class="sc-card" id="c-m" role="status" aria-live="polite">${L("Which carrier do you predict will waste the most pollen?", "¿Qué transportador crees que desperdiciará más polen?")}</div>`;
  const $ = s => box.querySelector(s), cv = $("canvas"), g = cv.getContext("2d");
  const ticks = () => { $("#c-c").innerHTML = ["insect", "wind", "water"].map(k => `<span class="df-tick ${S.ran[k] ? "ok" : ""}">${S.ran[k] ? "✓ " : ""}${CAR[k]}</span>`).join(""); };
  const sel = () => [["#c-car", car], ["#c-st", stig], ["#c-n", n]].forEach(([s, v]) => box.querySelectorAll(s + " .sc-pill").forEach(b => { b.classList.toggle("is-on", b.dataset.k == v); b.setAttribute("aria-pressed", String(b.dataset.k == v)); }));
  let hitTotal = 0;
  const landed = () => parts.length ? Math.round(parts.filter(p => p.hit && p.stuck).length * n / parts.length) : 0;
  function stats() { const shown = parts.length ? n : 0, h = running || !parts.length ? landed() : hitTotal; $("#c-r").textContent = shown; $("#c-h").textContent = h; $("#c-p").textContent = shown ? (h / n * 100).toFixed(1) : "0"; }
  const art = makeArt(cv); let clock = 0;
  function draw() {
    if (!calm()) clock = (clock + .004) % 1;
    const water = car === "water"; art.begin(1000, 400); art.reset(211);
    g.fillStyle = water ? "#0b4760" : "#061124"; g.fillRect(0, 0, 1000, 400); art.glow(500, 200, 420, water ? "#9df8ff" : "#2b6272", water ? .14 : .25);
    if (water) {
      for (let i = 0; i < 24; i++) art.ribbon(i * 44 + 10, 420, 70 + (i * 53) % 150, 8, 34, clock * 3 + i * .17, i % 3 ? "#13615a88" : "#18938666");
      for (const x of [90, 860]) { art.ribbon(x - 30, 400, 150, 13, 40, clock * 3, "#37a873"); art.box(x - 14, 185, 30, 215, 14, "#59ab5c", "#b7f98a", 1.7); }
    } else if (car === "wind") {
      for (let i = 0; i < 18; i++) { const x = ((i * .618 + clock * 3) % 1) * 1150 - 100, y = 90 + (i * 47) % 230; art.line(x, y, x + 90, y - 4, "#9edcef40", 1.6); }
      art.grassFlower(105, 245, clock, .9);
    } else art.full(clock, 105, 346, .55);
    if (stig === "feather") art.feather(860, 255, clock, .85);
    else art.full(clock, 860, 346, .55);
    if (water) for (const x of [90]) for (let i = 0; i < 4; i++) art.ellipse(x, 195 + i * 22, 9, 7, "#ffd9a0", "#c36819", 1);
    const k = Math.min(1, t / 150), bx = 90 + 770 * k, by = 170 - Math.sin(k * Math.PI) * 90;
    if (car === "insect") { g.save(); g.translate(parts.length ? bx : 130, parts.length ? by : 150); g.scale(1.3, 1.3); art.bee(0, 0, clock * 6); g.restore(); }
    parts.forEach((p, i) => {
      let x = p.x, y = p.y;
      if (car === "insect") { if (k < 1) { x = bx + p.dx; y = by + 24 + p.dy; } else { x = p.hit ? 860 + p.dx * .5 : 860 + p.dx * 4; y = p.hit ? 200 + p.dy * .5 : Math.min(372, 200 + (t - 150) * p.v * 3); } }
      if (water) { g.save(); g.translate(x, y); g.rotate(.3 * Math.sin(i + t / 20)); g.strokeStyle = "#ffdc62"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(-5, -5, 0, 0); g.quadraticCurveTo(5, 5, 11, 0); g.stroke(); g.restore(); }
      else if (i % 2 === 0 || p.hit) art.grain(x, y, 5, i);
      else art.ellipse(x, y, 3, 3, "#ffce6b");
    });
  }
  function release(e) {
    if (running) return; running = true; t = 0; hitTotal = 0;
    const count = Math.min(n, 400), big = stig === "feather";
    /* model chances, chosen to show the pattern; not measured values */
    const chance = car === "insect" ? (big ? .3 : .35) : car === "wind" ? (big ? .03 : .006) : (big ? .04 : .008);
    const target = Math.round(count * chance * (.8 + Math.random() * .4));
    parts = Array.from({ length: count }, (_, i) => ({ x: 90, y: 190, vx: 4 + Math.random() * 6, vy: (Math.random() - .55) * 3.2, v: 1 + Math.random() * 2, dx: (Math.random() - .5) * 46, dy: (Math.random() - .5) * 14, hit: i < target, stuck: false, delay: Math.random() * 60 }));
    burstAt(e.currentTarget, GOLD, 14); $("#c-m").textContent = L("Watch where the grains go.", "Mira adónde van los granos.");
  }
  function step() {
    if (!running) return; t += 1;
    if (car !== "insect") parts.forEach((p, i) => {
      if (p.stuck || t < p.delay) return; const age = t - p.delay;
      if (p.hit) { const k = Math.min(1, age / 90); p.x = 90 + 770 * k + p.dx * (.1 + .4 * (1 - k)); p.y = 190 + 10 * k + p.dy + Math.sin(k * 5 + i) * 30 * (1 - k); if (k >= 1) p.stuck = true; }
      else { p.x += p.vx * 1.4; p.y = Math.min(358, p.y + p.vy + (car === "water" ? Math.sin((age + i) / 8) * 1.6 : .7)); if (p.x > 790 && p.x < 930 && p.y > 130 && p.y < 230) p.y += 90; if (p.y >= 358) p.stuck = true; }
    });
    else if (t === 150) parts.forEach(p => { p.stuck = true; });
    if (t >= 200) {
      running = false; hitTotal = Math.round(parts.filter(p => p.hit).length * n / parts.length); const h = hitTotal;
      sim.recordTrial({ station: L("Carrier Lab", "Laboratorio de transporte"), setting: `${CAR[car]}, ${n} ${L("grains", "granos")}, ${STIG[stig]}`, value: h, result: `${(h / n * 100).toFixed(1)} ${L("in every 100 reached a stigma", "de cada 100 llegaron a un estigma")}` });
      const first = !S.ran[car]; S.ran[car] = 1; sim.saveState(); ticks(); addXp(first ? 20 : 3, $("#c-go"));
      $("#c-m").textContent = h + L(" of ", " de ") + n + L(" grains reached the stigma. The rest were wasted. Change one thing and compare.", " granos llegaron al estigma. El resto se desperdició. Cambia una cosa y compara.");
      if (S.ran.insect && S.ran.wind) done("s2");
    }
  }
  [["#c-car", v => { car = v; }], ["#c-st", v => { stig = v; }], ["#c-n", v => { n = +v; }]].forEach(([s, set]) => box.querySelectorAll(s + " .sc-pill").forEach(b => b.addEventListener("click", () => { if (running) return shake(b); set(b.dataset.k); parts = []; t = 0; sel(); })));
  $("#c-go").addEventListener("click", release);
  sel(); ticks(); return ticker(() => { if (!cv.isConnected) return; step(); draw(); stats(); });
}

/* Station 3: the slide's sorting task */
export function station3(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s3 = lab.s3 || { placed: {}, miss: {} };
  const T = [
    [L("Large quantities of pollen produced", "Se produce mucho polen"), 0, L("Many grains miss a stigma when the wind carries them.", "Muchos granos no llegan a un estigma cuando los lleva el viento.")],
    [L("Often contains nectar", "A menudo tiene néctar"), 1, L("Nectar rewards insects for visiting the flower.", "El néctar recompensa a los insectos por visitar la flor.")],
    [L("Sticky pollen to stick to the legs of insects", "Polen pegajoso que se adhiere a las patas de los insectos"), 1, L("The pollen clings to an insect's body.", "El polen se pega al cuerpo del insecto.")],
    [L("Anthers and stigma dangle out of the flower", "Anteras y estigma cuelgan fuera de la flor"), 0, L("Moving air shakes pollen free, and the stigma can catch it.", "El aire sacude el polen y el estigma puede atraparlo.")],
    [L("Small, dull flowers", "Flores pequeñas y apagadas"), 0, L("The plant relies on air movement, not visitors.", "La planta depende del aire, no de visitantes.")],
    [L("Brightly coloured flowers to attract insects", "Flores de colores vivos para atraer insectos"), 1, L("Colour helps insects find the flower.", "El color ayuda a los insectos a encontrar la flor.")],
    [L("Pollen has a low mass to be blown by the wind", "El polen pesa poco para que lo lleve el viento"), 0, L("Air currents carry light grains easily.", "Las corrientes de aire llevan fácilmente granos ligeros.")],
    [L("Smaller quantities of pollen produced", "Se produce menos polen"), 1, L("Insects carry pollen directly between flowers.", "Los insectos llevan el polen directamente entre flores.")],
  ];
  const COL = [L("Wind pollinated", "Polinizada por el viento"), L("Insect pollinated", "Polinizada por insectos")];
  let cur = null;
  box.innerHTML = `<p class="sc-lede">${L("Tap a phrase, then tap the column it belongs in.", "Toca una frase y luego la columna que le corresponde.")}</p><div class="df-chips" id="t-c"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${COL.map((c, i) => `<div class="df-panel"><button type="button" class="sc-btn" data-col="${i}">${c}</button><div id="t-l${i}" class="df-chips" style="flex-direction:column"></div></div>`).join("")}</div>
    <div class="sc-card" id="t-m" role="status" aria-live="polite">${L("Choose a phrase.", "Elige una frase.")}</div>`;
  const $ = s => box.querySelector(s);
  function paint() {
    $("#t-c").innerHTML = T.map((x, i) => S.placed[i] ? "" : `<button type="button" class="df-chip ${cur === i ? "on" : ""}" aria-pressed="${cur === i}" data-i="${i}">${x[0]}</button>`).join("");
    [0, 1].forEach(c => { $("#t-l" + c).innerHTML = T.map((x, i) => S.placed[i] && x[1] === c ? `<span class="df-tick ok">✓ ${x[0]}</span>` : "").join(""); });
    $("#t-c").querySelectorAll(".df-chip").forEach(b => b.addEventListener("click", () => { cur = +b.dataset.i; paint(); $("#t-m").textContent = L("Now tap a column.", "Ahora toca una columna."); }));
  }
  box.querySelectorAll("[data-col]").forEach(b => b.addEventListener("click", () => {
    if (cur === null) { shake($("#t-c")); $("#t-m").textContent = L("Choose a phrase first.", "Primero elige una frase."); return; }
    const x = T[cur], c = +b.dataset.col;
    if (x[1] !== c) { S.miss[cur] = 1; sim.saveState(); shake(b); $("#t-m").textContent = L("Try the other column. ", "Prueba la otra columna. ") + x[2]; return; }
    S.placed[cur] = 1; $("#t-m").textContent = L("Correct. ", "Correcto. ") + x[2]; addXp(S.miss[cur] ? 4 : 8, b); burstAt(b, MINT, 12);
    sim.recordTrial({ station: L("Trait Sorter", "Clasificador"), setting: x[0], value: COL[c], result: S.miss[cur] ? L("Correct after a retry", "Correcto tras reintentar") : L("Correct first time", "Correcto a la primera") });
    cur = null; sim.saveState(); paint(); if (Object.keys(S.placed).length === T.length) done("s3");
  }));
  paint();
}

/* Station 4: real photos */
export function station4(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s4 = lab.s4 || { pins: {}, q: {} };
  const PINS = [[20, 8.7, L("Stigma", "Estigma"), L("receives the pollen", "recibe el polen")], [26.5, 23.7, L("Style", "Estilo"), L("holds up the stigma", "sostiene el estigma")], [63, 44.7, L("Anther", "Antera"), L("makes the pollen", "produce el polen")], [44, 63.7, L("Filament", "Filamento"), L("holds up the anther", "sostiene la antera")], [56.5, 90, L("Petal", "Pétalo"), L("can attract visitors", "puede atraer visitantes")]];
  const Q = [
    ["grass", L("A flowering grass", "Una gramínea en flor"), L("How is this grass most likely pollinated?", "¿Cómo se poliniza probablemente esta gramínea?"), [L("By insects", "Por insectos"), L("By wind", "Por el viento")], 1, L("Small, dull flowers on thin stalks, out in the moving air.", "Flores pequeñas y apagadas en tallos finos, expuestas al aire.")],
    ["catkins", L("Hazel catkins hanging from a branch", "Amentos de avellano colgando de una rama"), L("How are these dangling hazel catkins pollinated?", "¿Cómo se polinizan estos amentos colgantes de avellano?"), [L("By wind", "Por el viento"), L("By insects", "Por insectos")], 0, L("They hang free and shake clouds of light pollen into the air.", "Cuelgan libres y sueltan nubes de polen ligero al aire.")],
    ["clock", L("A fluffy seed head", "Una cabeza de semillas plumosas"), L("Careful. When these blow away, what is happening?", "Atención. Cuando salen volando, ¿qué ocurre?"), [L("Wind pollination", "Polinización por viento"), L("Seed dispersal", "Dispersión de semillas")], 1, L("These are fruits carrying seeds, made after pollination and fertilisation. No pollen is being moved.", "Son frutos con semillas, formados después de la polinización y la fecundación. No se está moviendo polen.")],
  ];
  let want = null;
  box.innerHTML = `<p class="sc-lede">${L("Part 1: label a real lily. Choose a name, then tap its number on the photo. Part 2: decide what three real photos show.", "Parte 1: etiqueta un lirio real. Elige un nombre y toca su número en la foto. Parte 2: decide qué muestran tres fotos reales.")}</p>
    <div class="df-chips" id="l-n"></div><div class="sc-photo" style="max-width:340px"><img src="./photos/lily.jpg" alt="${L("Lily flower with five numbered parts", "Flor de lirio con cinco partes numeradas")}">${PINS.map((p, i) => `<button type="button" class="sc-pin" style="left:${p[0]}%;top:${p[1]}%" data-i="${i}" aria-label="${L("Part", "Parte")} ${i + 1}">${i + 1}</button>`).join("")}</div><p class="sc-credit">${CR.lily}</p>
    <div class="sc-note" id="l-m" role="status" aria-live="polite">${L("Choose a name.", "Elige un nombre.")}</div>
    ${Q.map((q, i) => `<div class="df-panel" style="margin-top:12px">${photo(q[0], q[1], 420)}<p class="sc-lbl">${q[2]}</p><div class="df-chips" data-q="${i}">${q[3].map((o, j) => `<button type="button" class="df-chip" data-j="${j}">${o}</button>`).join("")}</div><p class="df-small" id="q-${i}" role="status">${S.q[i] ? q[5] : ""}</p></div>`).join("")}`;
  const $ = s => box.querySelector(s), check = () => { if (Object.keys(S.pins).length === 5 && Object.keys(S.q).length === 3) done("s4"); };
  function names() {
    $("#l-n").innerHTML = [2, 0, 4, 1, 3].filter(i => !S.pins[i]).map(i => `<button type="button" class="df-chip ${want === i ? "on" : ""}" data-i="${i}">${PINS[i][2]}</button>`).join("");
    $("#l-n").querySelectorAll(".df-chip").forEach(b => b.addEventListener("click", () => { want = +b.dataset.i; names(); $("#l-m").textContent = L("Tap the number on: ", "Toca el número de: ") + PINS[want][2]; }));
    box.querySelectorAll(".sc-pin").forEach(b => b.classList.toggle("seen", !!S.pins[b.dataset.i]));
  }
  box.querySelectorAll(".sc-pin").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.i;
    if (S.pins[i]) { $("#l-m").textContent = `${PINS[i][2]}: ${PINS[i][3]}.`; return; }
    if (want !== i) { shake(b); $("#l-m").textContent = want === null ? L("Choose a name first.", "Primero elige un nombre.") : L("Not that one. Look again.", "Ese no. Mira otra vez."); return; }
    S.pins[i] = 1; want = null; sim.saveState(); burstAt(b, MINT, 14); addXp(8, b); $("#l-m").textContent = `${PINS[i][2]}: ${PINS[i][3]}.`; sim.recordTrial({ station: L("Photo Lab", "Laboratorio de fotos"), setting: L("Lily label", "Etiqueta del lirio"), value: PINS[i][2], result: PINS[i][3] }); names(); check();
  }));
  box.querySelectorAll("[data-q] .df-chip").forEach(b => b.addEventListener("click", () => {
    const i = +b.parentElement.dataset.q, q = Q[i];
    if (+b.dataset.j !== q[4]) { shake(b); b.classList.add("bad"); $("#q-" + i).textContent = L("Not quite. Look at the structure again.", "No exactamente. Mira otra vez la estructura."); return; }
    b.classList.add("on"); $("#q-" + i).textContent = q[5]; burstAt(b, MINT, 12);
    if (!S.q[i]) { S.q[i] = 1; sim.saveState(); addXp(12, b); sim.recordTrial({ station: L("Photo Lab", "Laboratorio de fotos"), setting: q[1], value: q[3][q[4]], result: q[5] }); check(); }
  }));
  names();
}
