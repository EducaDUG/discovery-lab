/* Life Signs: run eight real tests on five specimens, then judge: alive or not? */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, glowSprite, sfx, reduced } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const TESTS = [
  ["M", () => L("Watch it move", "Mira si se mueve"), () => L("Movement", "Movimiento")],
  ["R", () => L("Test the air", "Analiza el aire"), () => L("Respiration", "Respiración")],
  ["S", () => L("Poke it", "Tócalo"), () => L("Sensitivity", "Sensibilidad")],
  ["C", () => L("Turn down the heat", "Baja la temperatura"), () => L("Control", "Control")],
  ["G", () => L("Wait a month", "Espera un mes"), () => L("Growth", "Crecimiento")],
  ["Rp", () => L("Look for young", "Busca crías"), () => L("Reproduction", "Reproducción")],
  ["E", () => L("Check its waste", "Revisa sus desechos"), () => L("Excretion", "Excreción")],
  ["N", () => L("Offer food or water", "Ofrece comida o agua"), () => L("Nutrition", "Nutrición")],
];
/* result: y = real life process, n = no, f = looks like it but is not */
const SPEC = [
  { id: "rabbit", name: () => L("Rabbit", "Conejo"), alive: true, r: {
    M: ["y", () => L("It hops across the bench using muscles.", "Salta por la mesa usando músculos.")],
    R: ["y", () => L("Carbon dioxide rises: its cells release energy from food.", "Sube el dióxido de carbono: sus células liberan energía de los alimentos.")],
    S: ["y", () => L("Its ears flick up and it jumps away from the touch.", "Levanta las orejas y se aparta del toque.")],
    C: ["y", () => L("Its body stays at about 38 °C: it controls conditions inside.", "Su cuerpo sigue a unos 38 °C: controla sus condiciones internas.")],
    G: ["y", () => L("It is bigger: new cells have been made.", "Es más grande: ha fabricado células nuevas.")],
    Rp: ["y", () => L("A baby rabbit appears.", "Aparece una cría de conejo.")],
    E: ["y", () => L("Urine carries urea out: waste made by its own cells.", "La orina saca la urea: un desecho fabricado por sus células.")],
    N: ["y", () => L("It eats leaves to get nutrients.", "Come hojas para obtener nutrientes.")] } },
  { id: "flower", name: () => L("Sunflower", "Girasol"), alive: true, r: {
    M: ["y", () => L("Slowly, the young head turns to follow the light.", "Despacio, la flor joven gira siguiendo la luz.")],
    R: ["y", () => L("In the dark it gives out carbon dioxide: plants respire too.", "En la oscuridad desprende dióxido de carbono: las plantas también respiran.")],
    S: ["y", () => L("It bends towards the lamp: it senses light.", "Se inclina hacia la lámpara: detecta la luz.")],
    C: ["y", () => L("It closes tiny pores to control how much water it loses.", "Cierra poros diminutos para controlar el agua que pierde.")],
    G: ["y", () => L("It is taller, with new leaves.", "Está más alto y tiene hojas nuevas.")],
    Rp: ["y", () => L("Seeds form that can grow into new sunflowers.", "Forma semillas que pueden dar nuevos girasoles.")],
    E: ["y", () => L("Spare oxygen and other wastes leave through its leaves.", "El oxígeno sobrante y otros desechos salen por las hojas.")],
    N: ["y", () => L("It takes in water and minerals and makes food using light.", "Absorbe agua y minerales y fabrica su alimento con luz.")] } },
  { id: "fire", name: () => L("Camp fire", "Fogata"), alive: false, r: {
    M: ["f", () => L("The flames flicker, but hot gas is just rising.", "Las llamas se mueven, pero solo es gas caliente que sube.")],
    R: ["f", () => L("Carbon dioxide rises, but this is burning, not respiration inside cells.", "Sube el dióxido de carbono, pero es combustión, no respiración en células.")],
    S: ["f", () => L("The flame wobbles when pushed. Nothing sensed it.", "La llama se tambalea al empujarla. Nada lo ha detectado.")],
    C: ["n", () => L("It just gets smaller. It cannot control itself.", "Solo se hace más pequeña. No puede controlarse.")],
    G: ["f", () => L("It gets bigger as it reaches more wood, without making any cells.", "Crece al alcanzar más leña, sin fabricar ninguna célula.")],
    Rp: ["f", () => L("A spark starts a second fire. That is spreading, not offspring.", "Una chispa enciende otro fuego. Es propagación, no descendencia.")],
    E: ["f", () => L("Smoke and ash come out, but no cells made them.", "Salen humo y ceniza, pero no los fabrican células.")],
    N: ["f", () => L("It uses up fuel. Burning is not feeding.", "Gasta combustible. Quemar no es alimentarse.")] } },
  { id: "robot", name: () => L("Toy robot", "Robot de juguete"), alive: false, r: {
    M: ["f", () => L("It rolls because a motor and battery drive it.", "Rueda porque lo impulsan un motor y una pila.")],
    R: ["n", () => L("The air does not change.", "El aire no cambia.")],
    S: ["f", () => L("A touch switch makes it beep: a built machine, not a living response.", "Un interruptor hace que pite: es una máquina, no una respuesta viva.")],
    C: ["n", () => L("It simply cools down with the room.", "Simplemente se enfría con la habitación.")],
    G: ["n", () => L("Exactly the same size.", "Exactamente del mismo tamaño.")],
    Rp: ["n", () => L("No young. A factory made it.", "No hay crías. Lo fabricó una fábrica.")],
    E: ["n", () => L("No waste from cells: it has none.", "No hay desechos celulares: no tiene células.")],
    N: ["f", () => L("Charging gives it electricity, not nutrients.", "Cargarlo le da electricidad, no nutrientes.")] } },
  { id: "crystal", name: () => L("Salt crystal", "Cristal de sal"), alive: false, r: {
    M: ["n", () => L("It stays perfectly still.", "Se queda totalmente quieto.")],
    R: ["n", () => L("The air does not change.", "El aire no cambia.")],
    S: ["n", () => L("No response at all.", "No responde en absoluto.")],
    C: ["n", () => L("It just becomes colder.", "Solo se enfría.")],
    G: ["f", () => L("It is bigger, because salt stuck to the outside. No new cells.", "Es más grande porque se pegó sal por fuera. Sin células nuevas.")],
    Rp: ["n", () => L("No offspring.", "No hay descendencia.")],
    E: ["n", () => L("Nothing comes out.", "No sale nada.")],
    N: ["n", () => L("It takes in no food.", "No toma alimento.")] } },
];

function model(id) {
  const g = new T.Group();
  const ball = (r, col, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new T.SphereGeometry(r, 24, 18), std(col, .6), x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const cyl = (a, b, hh, col, x, y, z) => { const m = mesh(new T.CylinderGeometry(a, b, hh, 20), std(col, .6), x, y, z); g.add(m); return m; };
  if (id === "rabbit") {
    ball(.55, 0xd9c6ae, 0, .55, 0, 1, .9, 1.25); ball(.34, 0xe4d3bd, 0, 1.02, .55);
    [-.14, .14].forEach(x => { const e = ball(.09, 0xe4d3bd, x, 1.55, .48, 1, 3.4, .7); e.rotation.z = -x * .8; ball(.05, 0x14100e, x, 1.08, .86); });
    ball(.17, 0xffffff, 0, .55, -.72); [-.3, .3].forEach(x => ball(.16, 0xcdb89c, x, .14, .35, 1, .7, 1.6)); ball(.05, 0xe8897f, 0, .97, .9);
  } else if (id === "flower") {
    cyl(.35, .26, .4, 0x9a5232, 0, .2, 0); cyl(.05, .07, 1.3, 0x3f8f3a, 0, 1.0, 0);
    [-1, 1].forEach(s => { const lf = ball(.22, 0x4fae46, s * .24, .9 + s * .1, 0, 1.4, .18, .8); lf.rotation.z = s * .4; });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const p = ball(.12, 0xffc928, Math.cos(a) * .36, 1.75 + Math.sin(a) * .36, .05, 1, 1, .3); p.scale.set(1.7, .7, .3); p.rotation.z = a; }
    ball(.26, 0x5a3416, 0, 1.75, .08, 1, 1, .45);
  } else if (id === "fire") {
    for (let i = 0; i < 4; i++) { const log = cyl(.09, .09, 1.0, 0x6b4226, 0, .12, 0); log.rotation.z = Math.PI / 2; log.rotation.y = i / 4 * Math.PI; }
    g.userData.flames = [];
    [[0xff5a1f, .42, 1.1], [0xff9d1f, .3, .9], [0xffe25a, .17, .65]].forEach(([c, r, hh]) => { const f = mesh(new T.ConeGeometry(r, hh, 18), new T.MeshBasicMaterial({ color: C(c), transparent: true, opacity: .85 }), 0, .2 + hh / 2, 0, false); g.add(f); g.userData.flames.push(f); });
    const gl = glowSprite(0xff7a2a, 2.4); gl.position.y = .6; g.add(gl);
  } else if (id === "robot") {
    const body = mesh(new T.BoxGeometry(.8, .75, .55), std(0x7fa9d8, .25, .8), 0, .75, 0); g.add(body);
    g.add(mesh(new T.BoxGeometry(.6, .42, .45), std(0xc6d4e6, .2, .9), 0, 1.38, 0));
    [-.14, .14].forEach(x => ball(.07, 0x35d0ff, x, 1.42, .24)); cyl(.02, .02, .25, 0x8899aa, 0, 1.72, 0); ball(.06, 0xff5468, 0, 1.87, 0);
    [-.28, .28].forEach(x => { const w = cyl(.2, .2, .14, 0x222a36, x, .22, 0); w.rotation.z = Math.PI / 2; });
    [-.52, .52].forEach(x => cyl(.06, .06, .55, 0x9fb2cc, x, .8, 0));
  } else {
    const mat = new T.MeshPhysicalMaterial({ color: C(0xdff3ff), roughness: .08, transparent: true, opacity: .82, clearcoat: 1 });
    [[0, .45, 0, .8], [.45, .28, .25, .48], [-.42, .24, -.15, .4]].forEach(([x, y, z, s]) => { const m = mesh(new T.BoxGeometry(s, s, s), mat, x, y, z); m.rotation.y = x + .5; g.add(m); });
  }
  return g;
}

export function simulation(host, api) {
  const st0 = api.state; st0.got = st0.got || {}; st0.verdict = st0.verdict || {};
  let cur = st0.cur || "rabbit", stage = null, obj = null, anim = null;
  const ui = hud(host, {
    store: st0, save: api.save, ranks: [L("Observer", "Observador"), L("Tester", "Analista"), L("Biologist", "Biólogo"), L("Life Expert", "Experto en vida")],
    missions: [["all8", L("Run all 8 tests on one specimen", "Haz las 8 pruebas en un espécimen")], ["trick", L("Catch a trick", "Descubre un engaño")], ["judge", L("Judge all five", "Juzga los cinco")]],
  });
  const chipN = ui.chip(L("Tests here", "Pruebas aquí"));
  const dots = h("p", "lk-note"), tests = TESTS.map(([k, label]) => button(label(), () => run(k)));
  const vA = button(L("It is ALIVE", "Está VIVO"), () => judge(true), "go"), vN = button(L("NOT alive", "NO está vivo"), () => judge(false));
  ui.dock.append(choice(L("1. Choose a specimen", "1. Elige un espécimen"), SPEC.map(s => [s.id, s.name()]), cur, id => { cur = st0.cur = id; api.save(); show(); }),
    row(L("2. Run tests (keys 1 to 8)", "2. Haz pruebas (teclas 1 a 8)"), ...tests), dots, row(L("3. Your verdict", "3. Tu veredicto"), vA, vN));
  ui.root.tabIndex = -1;
  ui.root.addEventListener("keydown", e => { const i = +e.key - 1; if (i >= 0 && i < TESTS.length) run(TESTS[i][0]); });

  const spec = () => SPEC.find(s => s.id === cur);
  function paint() {
    const got = st0.got[cur] || {};
    chipN.set(`${Object.keys(got).length}/8`);
    dots.textContent = TESTS.map(([k, , n]) => `${n()}: ${got[k] === "y" ? L("yes", "sí") : got[k] === "n" ? "no" : got[k] === "f" ? L("only looks like it", "solo lo parece") : "?"}`).join("  ·  ");
    tests.forEach((b, i) => b.setAttribute("aria-pressed", String(!!got[TESTS[i][0]])));
  }
  function show() {
    paint();
    ui.msg(L(`${spec().name()}: which tests will it pass?`, `${spec().name()}: ¿qué pruebas superará?`));
    if (!stage) return;
    if (obj) stage.scene.remove(obj);
    anim = null; obj = model(cur); stage.scene.add(obj);
    obj.scale.setScalar(.01); stage.tween(obj.scale, { x: 1, y: 1, z: 1 }, .5);
  }
  function run(k) {
    const got = st0.got[cur] || (st0.got[cur] = {}), [res, why] = spec().r[k];
    got[k] = res; api.save();
    const name = TESTS.find(t => t[0] === k)[2]();
    ui.msg(`${name}: ${why()}`, res === "n" ? "" : res === "y" ? "good" : "bad");
    if (stage) {
      anim = { k, res, t: 0 };
      stage.burst(new T.Vector3(0, 1.2, 0), res === "y" ? 0x2bf0a0 : res === "f" ? 0xffd54a : 0x8899bb, res === "n" ? 8 : 34);
      if (k === "G" && res !== "n") stage.tween(obj.scale, { x: 1.35, y: 1.35, z: 1.35 }, 1.4);
      if (k === "Rp" && res !== "n") { const kid = model(cur); kid.scale.setScalar(.42); kid.position.set(1.5, 0, .4); obj.add(kid); }
    }
    paint();
    if (Object.keys(got).length === 8) ui.done("all8");
    if (res === "f") ui.done("trick");
  }
  function judge(alive) {
    const n = Object.keys(st0.got[cur] || {}).length;
    if (n < 3) { ui.msg(L("Run at least three tests first. Evidence before verdict!", "Haz al menos tres pruebas primero. ¡Evidencia antes del veredicto!"), "bad"); return; }
    if (alive !== spec().alive) { ui.msg(spec().alive ? L("Look again: living things pass all eight tests for real.", "Mira otra vez: los seres vivos superan de verdad las ocho pruebas.") : L("Look again: something that only LOOKS like a life process does not count.", "Mira otra vez: algo que solo PARECE un proceso vital no cuenta."), "bad"); return; }
    st0.verdict[cur] = true; api.save(); sfx("coin");
    ui.msg(L(`Correct. ${Object.keys(st0.verdict).length}/5 judged.`, `Correcto. ${Object.keys(st0.verdict).length}/5 juzgados.`), "good");
    stage && stage.punch();
    if (Object.keys(st0.verdict).length === 5) ui.done("judge");
  }
  paint();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .35, phi: 1.2, dist: 5.6, target: [0, .9, 0] }, limits: { minDist: 3, maxDist: 10 } });
    if (stage) {
      worldSet(stage, { theme: "meadow", radius: 2.6 });
      const lamp = glowSprite(0xfff1b0, 1.4); lamp.position.set(-2.4, 2.8, -1); stage.scene.add(lamp);
      stage.onFrame.push((dt, t) => {
        if (!obj || reduced()) return;
        obj.userData.flames?.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * (9 + i * 3)) * .12; f.rotation.y = t * (1 + i); });
        if (cur === "rabbit" || cur === "flower") obj.scale.y = obj.scale.x * (1 + Math.sin(t * 2.4) * .015);
        if (!anim) return;
        anim.t += dt; const a = anim.t, w = Math.sin(a * 10) * Math.max(0, 1 - a / 1.6);
        if (anim.k === "M") { if (cur === "rabbit" || cur === "robot") { obj.position.x = Math.sin(a * 3) * .9 * Math.max(0, 1 - a / 2.2); if (cur === "rabbit") obj.position.y = Math.abs(Math.sin(a * 9)) * .4 * Math.max(0, 1 - a / 2); } else if (cur === "flower") obj.rotation.y = Math.min(a * .5, .9); }
        if (anim.k === "S" && anim.res !== "n") obj.rotation.z = w * .18;
        if (anim.k === "C") obj.rotation.y += w * .02;
        if (a > 2.4) { anim = null; obj.position.set(0, 0, 0); obj.rotation.z = 0; }
      });
    }
    show();
  });
}
