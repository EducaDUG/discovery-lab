/* Safe Mover - three muscle types, bone and cartilage, warm-up, protective gear and listening to the body. */
import { T, C, L, mesh, std, glowSprite, sfx, reduced, shake } from "../../../lab-kit/kit.js?v=1";
import { mountLab, el, btn, meter, sorter, quizQueue, loadCredits, shuffle } from "../../../lab-kit/shell.js?v=1";

const V = (x, y, z) => new T.Vector3(x, y, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new T.SphereGeometry(r, 26, 18), mat, x, y, z);
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0) => mesh(new T.CylinderGeometry(a, b, h, 18), mat, x, y, z);
const stageBg = (st, col, floor) => { st.scene.background = new T.Color(C(col)); st.scene.add(cyl(5.5, 5.7, .3, std(floor, .9), 0, -1.85, 0)); };

/* a jointed athlete used by the warm-up and gear missions */
function athlete(st) {
  const skin = std(0xc98e66, .7), top = std(0xe2574c, .6), short = std(0x2d3e57, .7);
  const g = new T.Group(); g.position.y = -1.7; st.scene.add(g);
  const limb = (x, y, len, r, mat, parent) => { const p = new T.Group(); p.position.set(x, y, 0); p.add(cyl(r, r * .85, len, mat, 0, -len / 2, 0), ball(r * .9, mat, 0, -len, 0)); parent.add(p); return p; };
  const legs = [-.22, .22].map(x => { const hip = limb(x, 1.45, .7, .16, short, g); const knee = limb(0, -.7, .7, .12, skin, hip); const foot = ball(.15, std(0xffffff, .5), 0, -.73, .1); foot.scale.set(1, .6, 1.6); knee.add(foot); return { hip, knee, foot }; });
  g.add(cyl(.34, .28, .95, top, 0, 1.92, 0));
  const arms = [-.46, .46].map(x => { const sh = limb(x, 2.3, .55, .11, top, g); const el2 = limb(0, -.55, .5, .09, skin, sh); return { sh, el: el2 }; });
  const head = ball(.32, skin, 0, 2.75, 0); g.add(head, ball(.04, std(0x111111, .3), -.1, 2.79, .3), ball(.04, std(0x111111, .3), .1, 2.79, .3));
  return { g, legs, arms, head };
}

/* ------------------------------------------------------ 1. muscle types */
function muscles(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.4, dist: 8.5, target: [0, 0, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.seen = s.seen || [];
  let heart, gut, arm, fore, bicep, flex = 0;
  if (st) {
    stageBg(st, 0x231522, 0x3a2436);
    heart = new T.Group(); heart.position.x = -2.4; const hm = std(0xc7363f, .4);
    const hs = new T.Shape(); hs.moveTo(0, -.7); hs.bezierCurveTo(-.25, -.45, -.8, -.1, -.8, .3); hs.bezierCurveTo(-.8, .8, -.15, .85, 0, .42); hs.bezierCurveTo(.15, .85, .8, .8, .8, .3); hs.bezierCurveTo(.8, -.1, .25, -.45, 0, -.7);
    const hg = new T.ExtrudeGeometry(hs, { depth: .2, bevelEnabled: true, bevelThickness: .26, bevelSize: .14, bevelSegments: 10, curveSegments: 28 }); hg.center();
    heart.add(mesh(hg, hm, 0, 0, 0), cyl(.14, .16, .5, std(0xa82a32, .5), .08, .82, 0), cyl(.09, .11, .4, std(0x3f6fb5, .5), -.34, .8, 0)); st.scene.add(heart);
    gut = new T.Group(); const pts = [V(-.1, 1.1, 0), V(.1, .7, 0), V(.55, .35, 0), V(.55, -.3, 0), V(-.2, -.6, 0), V(-.6, -.35, 0)];
    const sg = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .34, 16, false), std(0xe79a86, .45)); gut.add(sg); st.scene.add(gut);
    arm = new T.Group(); arm.position.set(2.1, .5, 0); const skin = std(0xc98e66, .65);
    const upper = cyl(.22, .19, 1.3, skin, 0, -.55, 0); bicep = ball(.3, std(0xd1545c, .4), .08, -.55, .08); bicep.scale.set(.75, 1.4, .75);
    fore = new T.Group(); fore.position.y = -1.2; fore.add(cyl(.17, .13, 1.2, skin, 0, -.6, 0), ball(.2, skin, 0, -1.25, 0)); arm.add(upper, bicep, fore); st.scene.add(arm);
    ctx.label(heart, L("Heart", "Corazón"), 1.55); ctx.label(gut, L("Stomach", "Estómago"), 1.55); ctx.label(arm, L("Upper arm", "Brazo"), 1.05);
    st.onFrame.push((dt, t) => {
      if (reduced()) return;
      const beat = Math.max(0, Math.sin(t * 7.3)) ** 6; heart.scale.setScalar(1 + beat * .13);
      gut.scale.set(1 + Math.sin(t * 1.6) * .05, 1 - Math.sin(t * 1.6) * .05, 1);
      flex = Math.max(0, flex - dt * .7); const k = Math.sin(Math.min(1, flex) * Math.PI);
      fore.rotation.z = k * 2.1; bicep.scale.set(.75 + k * .45, 1.4 - k * .4, .75 + k * .45);
    });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-row"), after = el("div"); ctx.panel.append(card, row);
  card.innerHTML = `<b>${L("Can you control it?", "¿Puedes controlarlo?")}</b><span>${L("Give each one the order “move now” and see.", "Da a cada uno la orden «muévete ya» y observa.")}</span>`;
  const T3 = {
    heart: [L("Order the heart to stop", "Ordena parar al corazón"), L("It keeps beating: cardiac muscle is involuntary and found only in the heart.", "Sigue latiendo: el músculo cardíaco es involuntario y solo está en el corazón.")],
    gut: [L("Order the stomach to squeeze", "Ordena apretar al estómago"), L("No effect: smooth muscle works on its own inside organs.", "No pasa nada: el músculo liso trabaja solo dentro de los órganos.")],
    arm: [L("Order the arm to bend", "Ordena doblar el brazo"), L("It bends when you choose: skeletal muscle is voluntary. One muscle pulls while its partner relaxes.", "Se dobla cuando quieres: el músculo esquelético es voluntario. Uno tira mientras su pareja se relaja.")]
  };
  let asked = false;
  const ask = () => {
    if (asked) return; asked = true; ctx.panel.append(after);
    sorter({ ...ctx, panel: after }, { key: "types", bins: [["ske", L("Skeletal", "Esquelético")], ["smo", L("Smooth", "Liso")], ["car", L("Cardiac", "Cardíaco")]], items: [
      { id: "a", bin: "ske", name: L("Kicking a ball", "Dar una patada a un balón"), why: L("You choose it: skeletal.", "Lo decides tú: esquelético.") },
      { id: "b", bin: "smo", name: L("Pushing food along your intestine", "Empujar comida por el intestino"), why: L("Automatic, in an organ: smooth.", "Automático, en un órgano: liso.") },
      { id: "c", bin: "car", name: L("Pumping blood while you sleep", "Bombear sangre mientras duermes"), why: L("The heart: cardiac.", "El corazón: cardíaco.") },
      { id: "d", bin: "ske", name: L("Turning a page", "Pasar una página"), why: L("Voluntary and attached to bones.", "Voluntario y unido a los huesos.") },
      { id: "e", bin: "smo", name: L("Narrowing a blood vessel", "Estrechar un vaso sanguíneo"), why: L("Smooth muscle in the vessel wall.", "Músculo liso en la pared del vaso.") }
    ], onDone: () => ctx.done(L("Skeletal muscle is voluntary. Smooth and cardiac muscle work by themselves.", "El músculo esquelético es voluntario. El liso y el cardíaco trabajan solos.")) });
  };
  Object.entries(T3).forEach(([k, [label, why]]) => row.append(btn(label, b => {
    sfx("pop"); if (k === "arm") flex = 1; else if (st) st.burst(V(k === "heart" ? -2.4 : 0, .2, .8), 0xff9a9a, 16);
    ctx.say(why, true); if (!s.seen.includes(k)) { s.seen.push(k); ctx.save(); ctx.xp(6, b); }
    if (s.seen.length === 3) ask();
  }, "ls-btn")));
  if (s.seen.length === 3) ask();
}

/* ------------------------------------------------- 2. bone or cartilage */
function tissue(ctx) {
  const st = ctx.stage3d({ cam: { theta: 0, phi: 1.3, dist: 8, target: [0, -.2, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.pressed = s.pressed || [];
  let bone, cart, press = [0, 0];
  if (st) {
    stageBg(st, 0x102330, 0x24404f);
    bone = new T.Group(); bone.position.x = -1.5; const bm = std(0xeee3c8, .55);
    bone.add(cyl(.24, .24, 1.7, bm, 0, 0, 0)); [[-.22, .95], [.22, .95], [-.22, -.95], [.22, -.95]].forEach(([x, y]) => bone.add(ball(.3, bm, x, y, 0))); st.scene.add(bone);
    cart = new T.Group(); cart.position.x = 1.5; const cm = new T.MeshPhysicalMaterial({ color: C(0x9fd8e8), roughness: .2, clearcoat: 1, transparent: true, opacity: .85 });
    const blob = mesh(new T.TorusGeometry(.72, .3, 18, 40, 4.6), cm); blob.rotation.z = 2.4; cart.add(blob, ball(.3, cm, 0, -.75, 0)); st.scene.add(cart);
    ctx.label(bone, L("Bone", "Hueso"), 1.55); ctx.label(cart, L("Cartilage (ear shape)", "Cartílago (forma de oreja)"), 1.55);
    st.onFrame.push((dt, t) => { if (!reduced()) { bone.rotation.y = Math.sin(t * .6) * .4; cart.rotation.y = Math.sin(t * .6 + 1) * .4; } press.forEach((p, i) => press[i] = Math.max(0, p - dt)); const k = Math.sin(press[1] / .9 * Math.PI) || 0; cart.scale.set(1 + k * .25, 1 - k * .4, 1); const q = press[0] > 0 ? Math.sin(t * 50) * .02 : 0; bone.position.x = -1.5 + q; });
  }
  const card = el("div", "ls-card"), row = el("div", "ls-row"), after = el("div"); ctx.panel.append(card, row);
  card.innerHTML = `<b>${L("Press test", "Prueba de presión")}</b><span>${L("Push on each and compare what happens.", "Aprieta cada uno y compara qué pasa.")}</span>`;
  let asked = false;
  const ask = () => {
    if (asked) return; asked = true; ctx.panel.append(after);
    sorter({ ...ctx, panel: after }, { key: "bc", bins: [["b", L("Mainly bone", "Sobre todo hueso")], ["c", L("Mainly cartilage", "Sobre todo cartílago")]], items: [
      ["skull", "b", L("Skull", "Cráneo"), L("Hard bone protects the brain.", "El hueso duro protege el cerebro.")],
      ["femur", "b", L("Thigh bone (femur)", "Fémur"), L("It supports your weight.", "Sostiene tu peso.")],
      ["ribs", "b", L("Ribs", "Costillas"), L("Bone guarding the heart and lungs.", "Hueso que protege corazón y pulmones.")],
      ["ear", "c", L("Outer ear", "Oreja"), L("Flexible cartilage: it springs back.", "Cartílago flexible: recupera su forma.")]
    ].map(([id, bin, name, why]) => ({ id, bin, name, why, img: `photos/${id}.jpg` })), onDone: () => ctx.done(L("Bone supports and protects; cartilage bends and cushions.", "El hueso sostiene y protege; el cartílago se dobla y amortigua.")) });
    loadCredits(ctx.panel, ["skull", "femur", "ribs", "ear"]);
  };
  [["bone", 0, L("Press the bone", "Apretar el hueso"), L("It does not give: bone is hard and rigid, with a rich blood supply.", "No cede: el hueso es duro y rígido, con mucho riego sanguíneo.")], ["cart", 1, L("Press the cartilage", "Apretar el cartílago"), L("It bends and springs back: cartilage is flexible and has no direct blood vessels.", "Se dobla y vuelve: el cartílago es flexible y no tiene vasos directos.")]].forEach(([k, i, label, why]) => row.append(btn(label, b => {
    press[i] = .9; sfx("pop"); ctx.say(why, true); if (!s.pressed.includes(k)) { s.pressed.push(k); ctx.save(); ctx.xp(6, b); } if (s.pressed.length === 2) ask();
  }, "ls-btn")));
  if (s.pressed.length === 2) ask();
}

/* ------------------------------------------------------------ 3. warm-up */
function warmup(ctx) {
  const st = ctx.stage3d({ cam: { theta: .5, phi: 1.35, dist: 8, target: [0, -.2, 0] }, limits: { minDist: 6, maxDist: 14 } });
  const s = ctx.store; s.n = s.n || 0; s.cold = s.cold || false;
  let a, mode = "rest", until = 0;
  if (st) {
    stageBg(st, 0x9fd3ee, 0xc2603f); a = athlete(st);
    st.onFrame.push((dt, t) => {
      if (until > 0) { until -= dt; if (until <= 0) mode = "rest"; }
      if (reduced()) return;
      const sp = mode === "sprint" ? 11 : mode === "jog" ? 6 : mode === "rest" ? 0 : 3;
      a.legs.forEach((l, i) => { const w = Math.sin(t * sp + i * Math.PI); l.hip.rotation.x = mode === "swing" ? (i ? w * .9 : 0) : mode === "rest" || mode === "arms" ? 0 : w * .7; l.knee.rotation.x = mode === "jog" || mode === "sprint" ? Math.max(0, -w) * 1.2 : 0; });
      a.arms.forEach((m, i) => { m.sh.rotation.x = mode === "jog" || mode === "sprint" ? Math.sin(t * sp + i * Math.PI + Math.PI) * .7 : mode === "arms" ? t * 4 : 0; });
      a.g.position.y = -1.7 + (mode === "jog" || mode === "sprint" ? Math.abs(Math.sin(t * sp)) * .12 : 0);
    });
  }
  const STEPS = [
    ["jog", ["Gentle jog", "Trote suave"], ["First raise your heart rate and warm the muscles.", "Primero sube el pulso y calienta los músculos."]],
    ["swing", ["Moving stretches: leg swings", "Estiramientos en movimiento: balanceo de piernas"], ["Then move the joints through their range.", "Después mueve las articulaciones en todo su recorrido."]],
    ["arms", ["Sport moves at half speed", "Gestos del deporte a media velocidad"], ["Finish by rehearsing the movements gently.", "Termina ensayando los movimientos con suavidad."]]
  ];
  const card = el("div", "ls-card"), row = el("div", "ls-col"); ctx.panel.append(card, row);
  const temp = meter(ctx.panel, L("Muscle readiness", "Músculos preparados"));
  const sprintRow = el("div", "ls-row"); ctx.panel.append(sprintRow);
  const finish = () => ctx.done(L("Warming up gets muscles and joints ready and lowers the risk of injury.", "Calentar prepara músculos y articulaciones y reduce el riesgo de lesión."));
  const paint = () => {
    temp.set(10 + s.n * 30, null, s.n === 0 ? "bad" : "");
    card.innerHTML = !s.cold ? `<b>${L("Test a cold sprint first", "Prueba primero un esprint en frío")}</b><span>${L("See what a sprint feels like with no warm-up.", "Mira qué pasa al esprintar sin calentar.")}</span>` : s.n < 3 ? `<b>${L("Build the warm-up in order", "Monta el calentamiento en orden")}</b><small>${s.n + 1} / 3</small>` : `<b>${L("Ready to race!", "¡Listo para competir!")}</b>`;
    row.hidden = !s.cold || s.n >= 3;
    [...row.children].forEach(b => b.disabled = STEPS.findIndex(x => x[0] === b.dataset.s) < s.n);
  };
  const sprint = btn(L("Sprint!", "¡Esprint!"), () => {
    mode = "sprint"; until = 2.2; sfx("pop");
    if (s.n === 0) { if (!s.cold) { s.cold = true; ctx.save(); } ctx.later(1400, () => { mode = "rest"; until = 0; if (st) st.burst(V(0, -.6, .6), 0xff5a5a, 26); ctx.say(L("Ouch: a tight, cold muscle pulls. Stop, rest, and warm up next time.", "¡Ay! Un músculo frío y rígido se resiente. Para, descansa y calienta la próxima vez."), false); paint(); }); }
    else if (s.n === 3) { ctx.later(1800, () => { ctx.good(L("A smooth, strong sprint.", "Un esprint fluido y fuerte."), 14, sprint); finish(); }); }
    else ctx.say(L("Not fully ready yet. Finish the warm-up.", "Aún no está listo. Termina el calentamiento."));
  }, "ls-go");
  sprintRow.append(sprint);
  shuffle(STEPS).forEach(([k, name, why]) => { const b = btn(L(...name), () => {
    if (STEPS[s.n][0] !== k) { shake(b); ctx.say(L("Start gently and build up. What comes before that?", "Empieza suave y ve subiendo. ¿Qué va antes?"), false); return; }
    s.n++; ctx.save(); mode = k; until = 2.5; sfx("pop"); ctx.good(L(...why), 8, b); paint();
  }, "ls-opt"); b.dataset.s = k; row.append(b); });
  paint();
}

/* ------------------------------------------------- 4. gear and listening */
function gear(ctx) {
  const st = ctx.stage3d({ cam: { theta: .5, phi: 1.35, dist: 7.5, target: [0, -.1, 0] }, limits: { minDist: 5, maxDist: 13 } });
  const s = ctx.store; s.on = s.on || [];
  let a;
  if (st) { stageBg(st, 0xbfe0f2, 0x8d939b); a = athlete(st); st.onFrame.push((dt, t) => { if (!reduced()) a.g.rotation.y = Math.sin(t * .7) * .5; }); }
  const PUT = {
    helmet: () => { const h = mesh(new T.SphereGeometry(.38, 26, 14, 0, 6.283, 0, 1.6), std(0x1f8a70, .35), 0, 2.82, 0); a.head.parent.add(h); },
    knee: () => a.legs.forEach(l => { const p = ball(.16, std(0x1c1c1c, .5), 0, -.68, .08); l.hip.add(p); }),
    elbow: () => a.arms.forEach(m => m.sh.add(ball(.13, std(0x1c1c1c, .5), 0, -.55, -.06))),
    wrist: () => a.arms.forEach(m => m.el.add(cyl(.115, .11, .18, std(0x3457d5, .5), 0, -.42, 0)))
  };
  const ITEMS = [
    ["helmet", ["Helmet", "Casco"], true, ["Protects the skull and brain in a fall.", "Protege el cráneo y el cerebro en una caída."]],
    ["knee", ["Knee pads", "Rodilleras"], true, ["Cushion a hinge joint that often hits the ground.", "Amortiguan una articulación en bisagra que golpea el suelo."]],
    ["elbow", ["Elbow pads", "Coderas"], true, ["Protect the elbow joint.", "Protegen el codo."]],
    ["wrist", ["Wrist guards", "Muñequeras"], true, ["Hands go out in a fall, so wrists need support.", "Al caer se ponen las manos: las muñecas necesitan apoyo."]],
    ["flip", ["Flip-flops", "Chanclas"], false, ["They slip off and give no support.", "Se salen y no dan apoyo."]],
    ["scarf", ["A long loose scarf", "Una bufanda larga y suelta"], false, ["It can catch in the wheels.", "Puede engancharse en las ruedas."]]
  ];
  const card = el("div", "ls-card"), row = el("div", "ls-row ls-bins"), ph = el("div", "ls-photos"), after = el("div"); ctx.panel.append(card, row, ph, after);
  let asked = false;
  const ask = () => {
    if (asked) return; asked = true; row.hidden = true;
    ph.innerHTML = `<img src="photos/skater.jpg" alt="${L("A protective helmet", "Un casco protector")}">`; loadCredits(after, ["skater"]);
    quizQueue({ ...ctx, panel: after }, { key: "listen", steps: [
      { q: L("Halfway through, your knee hurts sharply. What do you do?", "A mitad, te duele la rodilla de golpe. ¿Qué haces?"), options: [[L("Stop and tell an adult or coach", "Parar y avisar a un adulto o entrenador"), true, L("Listen to your body: sharp pain is a warning.", "Escucha a tu cuerpo: un dolor agudo es un aviso.")], [L("Skate faster to warm it away", "Patinar más rápido para que se pase"), false, L("That can make an injury worse.", "Puede empeorar la lesión.")], [L("Ignore it until you get home", "Ignorarlo hasta llegar a casa"), false, L("Pain is information. What should you do with it?", "El dolor es información. ¿Qué haces con ella?")]] },
      { q: L("The next day your thighs are mildly sore. What is sensible?", "Al día siguiente te duelen un poco los muslos. ¿Qué conviene?"), options: [[L("Gentle movement, water, food and rest", "Moverse suave, beber, comer y descansar"), true, L("Mild soreness usually passes while muscles recover and adapt.", "Las agujetas suaves suelen pasar mientras el músculo se recupera.")], [L("Never exercise again", "No volver a hacer ejercicio"), false, L("Staying active keeps heart and joints healthy.", "Mantenerse activo cuida corazón y articulaciones.")], [L("Train twice as hard at once", "Entrenar el doble enseguida"), false, L("Muscles need time to recover.", "El músculo necesita recuperarse.")]] }
    ], onDone: finish });
    if (ctx.store.listen >= 2) finish();
  };
  const finish = () => ctx.done(L("Right gear, warm muscles and listening to your body prevent injuries.", "El equipo adecuado, músculos calientes y escuchar al cuerpo evitan lesiones."));
  const paint = () => { card.innerHTML = s.on.length < 4 ? `<b>${L("Dress the skater", "Equipa a la patinadora")}</b><small>${s.on.length} / 4</small><span>${L("Choose only what protects.", "Elige solo lo que protege.")}</span>` : `<b>${L("Fully protected!", "¡Protección completa!")}</b>`; if (s.on.length === 4) ask(); };
  shuffle(ITEMS).forEach(([k, name, ok, why]) => { const b = btn(L(...name), () => {
    if (!ok) { shake(b); b.disabled = true; ctx.say(L(...why), false); return; }
    s.on.push(k); ctx.save(); b.disabled = true; if (st) { PUT[k](); st.burst(V(0, .2, .8), 0x9dff9d, 16); } ctx.good(L(...why), 8, b); paint();
  }, "ls-bin"); b.disabled = s.on.includes(k); b.dataset.g = ok ? "1" : "0"; row.append(b); });
  if (st) s.on.forEach(k => PUT[k]());
  paint();
}

export function simulation(host, api) {
  mountLab(host, api, { missions: [
    { id: "muscles", tab: ["Who is in charge?", "¿Quién manda?"], brief: ["Three muscles, three orders. Which ones obey you?", "Tres músculos, tres órdenes. ¿Cuáles te obedecen?"], build: muscles },
    { id: "tissue", tab: ["Hard or bendy", "Duro o flexible"], brief: ["Press bone and cartilage, then sort body parts.", "Aprieta hueso y cartílago y clasifica partes del cuerpo."], build: tissue },
    { id: "warm", tab: ["Warm up", "Calentamiento"], brief: ["Try a cold sprint, then build a proper warm-up.", "Prueba un esprint en frío y monta un buen calentamiento."], build: warmup },
    { id: "gear", tab: ["Gear up", "Equípate"], brief: ["Protect a skater, then listen to the body.", "Protege a una patinadora y escucha al cuerpo."], build: gear }
  ] });
}
