/* Orchard Orchestra: route matter (solid lines) and energy (dashed lines) between living instruments in a 3D orchard.
   Every right route joins the music; a wrong one leaves the phrase ready to try again. No lives, no timer.
   The beat is a setInterval clock; 3D only draws the state. */
import { L, P, el, btn, popIt, shake, reduced, shuffle } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { stage, bench, C, M, T3, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { leaf, leafGeo, leafTex, plantlet } from "./labs3d.js?v=1";

const NODES = {
  sun: { name: ["Sun", "Sol"], at: [-3.7, 3.4, -1.4], note: 0 },
  air: { name: ["Air", "Aire"], at: [-0.2, 3.7, -2.2], note: 523.25 },
  leaf: { name: ["Leaf", "Hoja"], at: [-1.9, 1.9, 0], note: 659.25 },
  fruit: { name: ["Fruit", "Fruto"], at: [1.5, 2, 0.2], note: 783.99 },
  trunk: { name: ["Trunk wall", "Pared del tronco"], at: [-0.1, 1, -0.9], note: 196 },
  root: { name: ["Root", "Raíz"], at: [-2.7, 0.35, 1.6], note: 261.63 },
  mito: { name: ["Mitochondrion", "Mitocondria"], at: [-0.3, 0.45, 2.3], note: 392 },
  rider: { name: ["Cyclist", "Ciclista"], at: [2.5, 0.8, 1.7], note: 880 },
  around: { name: ["Surroundings", "Entorno"], at: [3.7, 2.9, -1], note: 1046.5 }
};
/* [what travels, from, to, "m" matter or "e" energy, what it means] */
const c = (en, es, from, to, kind, wEn, wEs) => ({ t: [en, es], from, to, kind, why: [wEn, wEs] });
const PHRASES = [
  { name: ["Sunrise in the leaf", "Amanecer en la hoja"], cargo: [
    c("Light", "Luz", "sun", "leaf", "e", "Light brings energy to the leaf. It carries no atoms.", "La luz trae energía a la hoja. No lleva átomos."),
    c("Carbon dioxide", "Dióxido de carbono", "air", "leaf", "m", "A material, entering through stomata.", "Un material que entra por los estomas."),
    c("Water", "Agua", "root", "leaf", "m", "A material, carried up by xylem.", "Un material que sube por el xilema."),
    c("Oxygen", "Oxígeno", "leaf", "air", "m", "A product that leaves the leaf.", "Un producto que sale de la hoja.")] },
  { name: ["The delivery run", "El reparto"], cargo: [
    c("Sucrose for a swelling apple", "Sacarosa para una manzana que engorda", "leaf", "fruit", "m", "Phloem takes sugar from source to sink.", "El floema lleva azúcar de la fuente al sumidero."),
    c("Sucrose for a growing root", "Sacarosa para una raíz que crece", "leaf", "root", "m", "The root is a sink too.", "La raíz también es un sumidero."),
    c("Sugar to build cellulose in new wood", "Azúcar para hacer celulosa en madera nueva", "leaf", "trunk", "m", "Its carbon atoms become part of the wall.", "Sus átomos de carbono pasan a la pared."),
    c("Water vapour", "Vapor de agua", "leaf", "air", "m", "Transpiration: out through stomata.", "Transpiración: sale por los estomas.")] },
  { name: ["Night shift in the root", "Turno de noche en la raíz"], cargo: [
    c("Stored sugar", "Azúcar de reserva", "root", "mito", "m", "The fuel for respiration.", "El combustible de la respiración."),
    c("Oxygen from the air in the soil", "Oxígeno del aire del suelo", "air", "mito", "m", "Aerobic respiration uses oxygen.", "La respiración aerobia usa oxígeno."),
    c("Carbon dioxide", "Dióxido de carbono", "mito", "air", "m", "A product of respiration.", "Un producto de la respiración."),
    c("Usable energy for taking up minerals", "Energía útil para absorber minerales", "mito", "root", "e", "Energy, ready for the root's work.", "Energía lista para el trabajo de la raíz.")] },
  { name: ["The long ride", "La gran pedalada"], cargo: [
    c("Apple sugar", "Azúcar de la manzana", "fruit", "rider", "m", "Atoms the cyclist eats.", "Átomos que come la ciclista."),
    c("Chemical energy in that sugar", "Energía química de ese azúcar", "fruit", "rider", "e", "The same snack, seen as a store of energy.", "La misma merienda vista como reserva de energía."),
    c("Carbon breathed out", "Carbono exhalado", "rider", "air", "m", "Matter goes back to the air and can be used again.", "La materia vuelve al aire y puede reutilizarse."),
    c("Warmth", "Calor", "rider", "around", "e", "Heat spreads out. There is no route back to the Sun.", "El calor se dispersa. No hay ruta de vuelta al Sol."),
    c("Fresh light for tomorrow", "Luz nueva para mañana", "sun", "leaf", "e", "The orchard needs a new supply of energy every day.", "El huerto necesita energía nueva cada día.")] }
];
const KIND = { m: ["Solid line: matter", "Línea continua: materia"], e: ["Dashed line: energy", "Línea discontinua: energía"] };

/* the music: each connected instrument plays on its own step of a gentle 16-step bar */
function band() {
  let ctx = null, step = 0;
  const tone = (f, dur, type, vol) => {
    if (!sfx.isOn() || document.hidden) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = ctx || new AC(); if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  return layers => {
    step = (step + 1) % 16;
    layers.forEach((n, i) => {
      if (n === "sun") return;
      if ((step + i * 3) % (i % 2 ? 8 : 4) === 0) tone(NODES[n].note * (step % 8 > 3 && i % 3 === 0 ? 1.122 : 1), 0.3, i % 3 === 2 ? "sine" : "triangle", 0.045);
    });
    if (layers.length && step % 4 === 0) tone(98, 0.16, "sine", 0.09);
    return step;
  };
}

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Orchard Orchestra: conduct the living instruments", "La orquesta del huerto: dirige los instrumentos vivos")),
    el("p", "", L("Each cargo card says what travels and where it starts. <b>1.</b> Pick a card. <b>2.</b> Choose its line: solid for <b>matter</b>, dashed for <b>energy</b>. <b>3.</b> Tap the instrument where it goes. Every right route joins the music.", "Cada tarjeta dice qué viaja y de dónde sale. <b>1.</b> Elige una tarjeta. <b>2.</b> Elige su línea: continua para <b>materia</b>, discontinua para <b>energía</b>. <b>3.</b> Toca el instrumento al que llega. Cada ruta correcta se suma a la música.")),
    el("p", "caption", L("Four movements. Take your time: a wrong route changes nothing, so try again.", "Cuatro movimientos. Sin prisa: una ruta equivocada no cambia nada, vuelve a probar.")));
  const area = el("div");
  const start = btn(L("Start the concert", "Empezar el concierto"), () => { card.hidden = true; play(); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r0 = el("div", "row"); r0.append(start, muteButton(getLang())); card.append(r0);
  host.append(card, area);
  let timer = 0;

  function play() {
    clearInterval(timer); area.innerHTML = "";
    const S = { phrase: 0, wires: [], done: new Set(), pick: null, kind: null, beat: 0, over: false };
    const music = band();
    const hud = el("div", "box"), view = el("div", "stage3d"), cards = el("div", "chips"), kinds = el("div", "chips"), dests = el("div", "chips"), msg = el("div", "box box--key"), acts = el("div", "row");
    msg.setAttribute("aria-live", "polite");
    view.style.height = "min(70vw, 450px)"; view.setAttribute("aria-label", L("The orchard with its instruments and the routes made so far. The buttons below do the same as tapping.", "El huerto con sus instrumentos y las rutas hechas. Los botones de abajo hacen lo mismo que tocar."));
    const step = t => el("p", "", `<b>${t}</b>`);
    area.append(hud, view, step(L("1. Cargo card", "1. Tarjeta de carga")), cards, step(L("2. Line", "2. Línea")), kinds, step(L("3. Where it goes", "3. Adónde llega")), dests, msg, acts);
    const draw = view3d(view, S, to => route(to));
    const say = t => (msg.innerHTML = t);
    const mk = (host, text, on) => { const b = el("button", "", text); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.addEventListener("click", on); host.append(b); return b; };
    const kindBtns = ["m", "e"].map(k => mk(kinds, P(KIND[k]), () => { S.kind = k; sfx.play("click"); paint(); }));
    const destBtns = Object.keys(NODES).map(n => [n, mk(dests, P(NODES[n].name), () => route(n))]);
    const again = btn(L("Play the concert again", "Tocar el concierto otra vez"), () => play(), "b--ghost"); again.setAttribute("data-game-play", ""); again.hidden = true;
    acts.append(again, muteButton(getLang()));
    let cardBtns = [];
    function loadPhrase() {
      S.done = new Set(); S.pick = null; S.kind = null; cards.innerHTML = "";
      const list = PHRASES[S.phrase].cargo;
      cardBtns = [];
      shuffle(list.map((_, i) => i), 7 + S.phrase).forEach(i => { cardBtns[i] = mk(cards, `${P(list[i].t)} · ${L("from", "desde")} ${P(NODES[list[i].from].name)}`, () => { S.pick = i; S.kind = null; sfx.play("click"); paint(); }); });
      paint();
    }
    function route(to) {
      if (S.over) return;
      const list = PHRASES[S.phrase].cargo;
      if (S.pick === null) { shake(cards); return say(L("Pick a cargo card first.", "Elige antes una tarjeta de carga.")); }
      if (!S.kind) { shake(kinds); return say(L("Choose the line: is this matter or energy?", "Elige la línea: ¿es materia o energía?")); }
      const k = list[S.pick];
      if (S.kind !== k.kind) { shake(kinds); sfx.play("wrong"); return say(k.kind === "e" ? L("Check the line. This cargo is energy being transferred, not a substance made of atoms.", "Revisa la línea. Esta carga es energía que se transfiere, no una sustancia hecha de átomos.") : L("Check the line. This cargo is a substance made of atoms: matter.", "Revisa la línea. Esta carga es una sustancia hecha de átomos: materia.")); }
      if (to !== k.to) { shake(dests); sfx.play("wrong"); return say(`${L("That instrument is not waiting for", "Ese instrumento no espera")} «${P(k.t)}». ${L("Where is it used or where does it end up? The phrase is ready when you are.", "¿Dónde se usa o dónde acaba? La frase sigue esperando.")}`); }
      S.done.add(S.pick); S.wires.push(k); cardBtns[S.pick].disabled = true; S.pick = null; S.kind = null;
      sfx.play("correct"); popIt(hud);
      say(`<b>✓</b> ${P(k.why)}`);
      if (S.done.size === list.length) {
        const why = P(k.why);
        if (S.phrase === PHRASES.length - 1) return finish(why);
        sfx.play("levelup");
        const next = btn(L("Next movement", "Siguiente movimiento"), () => { next.remove(); S.phrase++; S.wires = []; say(""); loadPhrase(); }, "b--amber");
        say(`<b>✓</b> ${why} <b>${L("Movement complete!", "¡Movimiento completo!")}</b>`); msg.append(el("br"), next);
      }
      paint();
    }
    function finish(why) {
      S.over = true; again.hidden = false; sfx.play("levelup"); store.set("orchestra", true); onBadge && onBadge();
      say(`<b>✓</b> ${why}<br><b>${L("The whole orchard is playing!", "¡Suena todo el huerto!")}</b> ${L("Think: which lines formed a loop that could be used again, and which arrived once and then spread away?", "Piensa: ¿qué líneas forman un ciclo que se puede reutilizar y cuáles llegaron una vez y se dispersaron?")}`);
      paint();
    }
    function paint() {
      const list = PHRASES[S.phrase].cargo;
      hud.innerHTML = `<b>${L("Movement", "Movimiento")} ${S.phrase + 1}/${PHRASES.length}: ${P(PHRASES[S.phrase].name)}</b> · ${L("Routes", "Rutas")} ${S.done.size}/${list.length}`;
      cardBtns.forEach((b, i) => b && b.setAttribute("aria-pressed", i === S.pick));
      kindBtns.forEach((b, i) => b.setAttribute("aria-pressed", S.kind === "me"[i]));
      destBtns.forEach(([n, b]) => b.setAttribute("aria-pressed", "false"));
      draw();
    }
    say(L("Pick a cargo card to begin.", "Elige una tarjeta de carga para empezar."));
    loadPhrase();
    timer = setInterval(() => {
      if (!view.isConnected) return clearInterval(timer);
      const r = view.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const layers = [...new Set(S.wires.flatMap(w => [w.from, w.to]))];
      const s = music(layers); if (s % 4 === 0) S.beat++;
    }, 150);
  }
}

/* the orchard and its routes; returns a redraw function. Without WebGL the buttons alone play the game. */
function view3d(host, S, pick) {
  const inst = {}, wireGroup = new T3.Group();
  let drawn = 0, shownPhrase = 0, dots = [];
  const stg = stage(host, {
    cam: [0, 4.6, 9.4], target: [0, 1.6, 0], fov: 42, auto: 0, wide: 1.6,
    onPick: rc => { const h = rc.intersectObjects(Object.values(inst), true)[0]; if (!h) return; let o = h.object; while (o && !o.userData.node) o = o.parent; if (o) pick(o.userData.node); }
  }, (s, sc) => {
    bench(sc, "#14332a", 6.5); sc.add(wireGroup);
    const ball = (r, m) => new T3.Mesh(new T3.SphereGeometry(r, 24, 18), m), cyl = (a, b, h, m) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, 24), m);
    const make = key => {
      const g = new T3.Group(); g.userData.node = key; const n = NODES[key]; g.position.set(...n.at);
      if (key === "sun") { g.add(ball(0.45, M("#ffd166", { emissive: C("#ffae00") }))); const h = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,200,90"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); h.scale.set(2.6, 2.6, 1); g.add(h); }
      else if (key === "air") { [[0, 0, 0.42], [0.42, -0.08, 0.3], [-0.42, -0.08, 0.3], [0.15, 0.18, 0.3]].forEach(([x, y, r]) => { const m = ball(r, M("#dff3ff", { transparent: true, opacity: 0.8 })); m.position.set(x, y, 0); g.add(m); }); }
      else if (key === "leaf") { const l = leaf(M("#ffffff", { map: leafTex(), side: T3.DoubleSide }), 1.5, 0.65); l.position.x = -0.75; l.rotation.x = 0.7; g.add(l); }
      else if (key === "fruit") { const a = ball(0.42, M("#ff5a4f", { roughness: 0.25 })); a.scale.y = 0.92; g.add(a); const st = cyl(0.03, 0.03, 0.3, M("#6b4a1e")); st.position.y = 0.45; g.add(st); }
      else if (key === "trunk") { const t = cyl(0.34, 0.45, 1.9, M("#8a4a28", { roughness: 0.95 })); g.add(t); for (let i = 0; i < 5; i++) { const f = ball(0.45, M("#2f8f5b", { flatShading: true })); f.position.set(Math.cos(i * 1.3) * 0.5, 1.15 + (i % 2) * 0.25, Math.sin(i * 1.3) * 0.4); g.add(f); } }
      else if (key === "root") { const rm = M("#f1e2c6"); for (let i = 0; i < 6; i++) { const r = cyl(0.015, 0.07, 0.8, rm); r.position.set(Math.cos(i) * 0.25, -0.05, Math.sin(i) * 0.25); r.rotation.set(Math.sin(i) * 0.9, 0, -Math.cos(i) * 0.9); g.add(r); } const p = plantlet(4, 0.5); p.scale.setScalar(0.6); p.position.y = 0.2; g.add(p); }
      else if (key === "mito") { const b = ball(0.34, M("#ff9d4d", { transparent: true, opacity: 0.45, depthWrite: false })); b.scale.set(1.8, 1, 1); g.add(b); for (let i = -2; i <= 2; i++) { const t = new T3.Mesh(new T3.TorusGeometry(0.28, 0.035, 8, 20), M("#c2601a")); t.position.x = i * 0.2; t.rotation.y = Math.PI / 2; t.scale.setScalar(1 - Math.abs(i) * 0.14); g.add(t); } }
      else if (key === "rider") { const wm = M("#20262e"), skin = M("#d9a07a"), shirt = M("#22b8a0"); [-0.45, 0.45].forEach(x => { const w = new T3.Mesh(new T3.TorusGeometry(0.3, 0.045, 10, 32), wm); w.position.set(x, -0.35, 0); g.add(w); }); const bar = cyl(0.03, 0.03, 0.95, M("#ffc45c")); bar.rotation.z = Math.PI / 2; bar.position.y = -0.22; g.add(bar); const body = cyl(0.12, 0.16, 0.55, shirt); body.position.set(0, 0.18, 0); body.rotation.z = -0.45; g.add(body); const head = ball(0.17, skin); head.position.set(0.22, 0.6, 0); g.add(head); }
      else { for (let i = 0; i < 4; i++) { const t = new T3.Mesh(new T3.TorusGeometry(0.2 + i * 0.15, 0.025, 8, 32), M("#ff9d7a", { transparent: true, opacity: 0.75 - i * 0.15 })); g.add(t); } }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
      const hit = ball(0.7, new T3.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); g.add(hit);
      const lab = labelSprite(T3, P(n.name), "#eafff4"); lab.position.y = key === "trunk" ? -0.55 : 0.85; lab.scale.multiplyScalar(0.62); lab.material.depthTest = false; lab.renderOrder = 9; g.add(lab);
      sc.add(g); inst[key] = g;
    };
    Object.keys(NODES).forEach(make);
    s.tick = (dt, t) => {
      const still = reduced(), live = new Set(S.wires.flatMap(w => [w.from, w.to]));
      Object.entries(inst).forEach(([k, g]) => { const on = live.has(k), pulse = on && !still ? 1 + 0.1 * Math.max(0, Math.sin(t * Math.PI / 0.6 + NODES[k].note)) : 1; g.scale.setScalar(g.scale.x + (pulse - g.scale.x) * Math.min(1, dt * 10)); });
      dots.forEach(d => d.position.copy(d.userData.curve.getPoint(((still ? 0 : t * 0.35) + d.userData.o) % 1)));
    };
  });
  return () => {
    if (!stg) { host.style.height = "auto"; return; }
    if (shownPhrase !== S.phrase || S.wires.length < drawn) { wireGroup.clear(); dots = []; drawn = 0; shownPhrase = S.phrase; }
    for (; drawn < S.wires.length; drawn++) {
      const w = S.wires[drawn], a = new T3.Vector3(...NODES[w.from].at), b = new T3.Vector3(...NODES[w.to].at);
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 0.7 + drawn * 0.12; mid.z += 0.4;
      const curve = new T3.QuadraticBezierCurve3(a, mid, b), col = w.kind === "e" ? "#ffd166" : "#5fe3a1";
      if (w.kind === "m") wireGroup.add(new T3.Mesh(new T3.TubeGeometry(curve, 40, 0.035, 8), M(col, { emissive: C("#0f5a3a") })));
      else for (let i = 0; i < 18; i++) { const seg = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3([curve.getPoint(i / 18), curve.getPoint((i + 0.5) / 18)]), 3, 0.04, 6), M(col, { emissive: C("#7a5200") })); wireGroup.add(seg); }
      for (let i = 0; i < 3; i++) { const d = new T3.Mesh(new T3.SphereGeometry(0.09, 12, 10), new T3.MeshBasicMaterial({ color: C(w.kind === "e" ? "#fff2c4" : "#d8ffee") })); d.userData = { curve, o: i / 3 }; wireGroup.add(d); dots.push(d); }
    }
  };
}
