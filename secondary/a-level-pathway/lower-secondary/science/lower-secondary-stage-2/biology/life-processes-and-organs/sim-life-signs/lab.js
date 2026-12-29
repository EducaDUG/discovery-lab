/* Life Signs: walk the field station, run eight real tests on five specimens, then judge: alive or not? */
import { L, T, loadThree, hud, h, button, row, sfx } from "../../../../../../../../engine/lab-kit.js?v=1";
import { makeField, PLACES, HIDES, START } from "./field.js?v=4";

/* id, icon, what you do, life process, hold-button text, seconds */
const TESTS = [
  ["M", "👀", () => L("Watch it move", "Mira si se mueve"), () => L("Movement", "Movimiento"), () => L("HOLD to watch", "MANTÉN para observar"), 3],
  ["R", "🧪", () => L("Test the air", "Analiza el aire"), () => L("Respiration", "Respiración"), () => L("HOLD to sample air", "MANTÉN para tomar aire"), 3],
  ["S", "👉", () => L("Poke or shine", "Toca o alumbra"), () => L("Sensitivity", "Sensibilidad"), () => L("HOLD to poke", "MANTÉN para tocar"), 2.4],
  ["C", "❄️", () => L("Change the weather", "Cambia el tiempo"), () => L("Control", "Control"), () => L("HOLD to change weather", "MANTÉN para cambiar el tiempo"), 3.4],
  ["G", "📅", () => L("Wait a month", "Espera un mes"), () => L("Growth", "Crecimiento"), () => L("HOLD to speed up time", "MANTÉN para acelerar el tiempo"), 3.6],
  ["Rp", "🔎", () => L("Search for young", "Busca crías"), () => L("Reproduction", "Reproducción"), () => L("HOLD to search", "MANTÉN para buscar"), 4],
  ["E", "💧", () => L("Check its waste", "Revisa sus desechos"), () => L("Excretion", "Excreción"), () => L("HOLD to collect waste", "MANTÉN para recoger desechos"), 3],
  ["N", "🥕", () => L("Feed it", "Dale de comer"), () => L("Nutrition", "Nutrición"), () => L("HOLD to offer it", "MANTÉN para ofrecerlo"), 3.2],
];
/* result: y = real life process, n = no, f = looks like it but is not */
const SPEC = [
  { id: "rabbit", name: () => L("Rabbit", "Conejo"), alive: true, r: {
    M: ["y", () => L("It hops around using its own muscles.", "Va saltando con sus propios músculos.")],
    R: ["y", () => L("Carbon dioxide rises: its cells release energy from food.", "Sube el dióxido de carbono: sus células liberan energía de los alimentos.")],
    S: ["y", () => L("Its ears flick up and it leaps away from the touch.", "Levanta las orejas y se aparta del toque.")],
    C: ["y", () => L("Its body stays at about 38 °C: it controls conditions inside.", "Su cuerpo sigue a unos 38 °C: controla sus condiciones internas.")],
    G: ["y", () => L("It is bigger: new cells have been made.", "Es más grande: ha fabricado células nuevas.")],
    Rp: ["y", () => L("A baby rabbit appears.", "Aparece una cría de conejo.")],
    E: ["y", () => L("Urine carries urea out: waste made by its own cells.", "La orina saca la urea: un desecho fabricado por sus células.")],
    N: ["y", () => L("It eats leaves to get nutrients.", "Come hojas para obtener nutrientes.")] } },
  { id: "flower", name: () => L("Sunflower", "Girasol"), alive: true, r: {
    M: ["y", () => L("Slowly, the young head turns to follow the light.", "Despacio, la flor joven gira siguiendo la luz.")],
    R: ["y", () => L("In the dark it gives out carbon dioxide: plants respire too.", "En la oscuridad desprende dióxido de carbono: las plantas también respiran.")],
    S: ["y", () => L("It turns towards your light: it senses it.", "Gira hacia tu luz: la detecta.")],
    C: ["y", () => L("In the hot wind it closes tiny pores to control how much water it loses.", "Con el viento cálido cierra poros diminutos para controlar el agua que pierde.")],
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

/* what the instrument reads while a test runs: [label, value, 0..1 bar] */
function readings(id, test, k, found) {
  const n = { rabbit: 0, flower: 1, fire: 2, robot: 3, crystal: 4 }[id], r = (a, b) => a + (b - a) * k;
  const yes = L("yes", "sí"), none = L("none", "nada");
  if (test === "M") return [[L("Moved by itself", "Se movió solo"), [`${r(0, 6).toFixed(1)} m`, `${Math.round(r(0, 40))}°`, L("flickers", "parpadea"), L("motor on", "motor encendido"), "0 cm"][n], [1, .4, .7, .8, 0][n] * k]];
  if (test === "R") { const v = [4, .5, 9, .04, .04][n]; return [["CO₂", `${r(.04, v).toFixed(2)} %`, r(.04, v) / 9]]; }
  if (test === "S") return [[L("Reaction", "Reacción"), k < .15 ? "..." : [L("leaps away", "se aparta"), L("turns", "gira"), L("wobbles", "se tambalea"), L("BEEP!", "¡PIP!"), none][n], k < .15 ? 0 : [1, .8, .4, .7, 0][n]]];
  if (test === "C") {
    if (n === 1) return [[L("Air", "Aire"), `${Math.round(r(20, 34))} °C`, r(.55, .95)], [L("Pores open", "Poros abiertos"), `${Math.round(r(100, 30))} %`, r(1, .3)]];
    const t = [38, 0, Math.round(r(600, 250)), Math.round(r(20, 4)), Math.round(r(20, 4))][n];
    return [[L("Air", "Aire"), `${Math.round(r(20, 2))} °C`, r(.55, .06)], [n === 2 ? L("Flame", "Llama") : L("Its temperature", "Su temperatura"), `${t} °C`, n === 0 ? .95 : n === 2 ? r(1, .4) : r(.55, .1)]];
  }
  if (test === "G") { const [a, b] = [[30, 36], [80, 130], [40, 90], [25, 25], [3, 4]][n]; return [[L("Day", "Día"), `${Math.round(r(0, 30))}`, k], [L("Height", "Altura"), `${Math.round(r(a, b))} cm`, r(a, b) / 140]]; }
  if (test === "Rp") { const c = found.filter(Boolean).length; return [[n < 2 ? L("Young found", "Crías halladas") : n === 2 ? L("New fires found", "Fuegos nuevos") : L("Young found", "Crías halladas"), n > 2 ? "0" : `${c} / 2`, n > 2 ? 0 : c / 2]]; }
  if (test === "E") return [[L("Waste collected", "Desechos"), [L("urine", "orina"), L("oxygen", "oxígeno"), L("smoke, ash", "humo, ceniza"), none, none][n], [1, .8, 1, 0, 0][n] * k]];
  return [[L("Taken in", "Absorbido"), k < .5 ? "..." : [L("carrot eaten", "zanahoria comida"), L("water soaked up", "agua absorbida"), L("log burnt", "leño quemado"), L("charge only", "solo carga"), none][n], k < .5 ? 0 : [1, 1, .9, .3, 0][n]]];
}

const CSS = `
.ls-view{height:clamp(440px,70vh,660px)!important;user-select:none;-webkit-user-select:none}
.ls-view .lk-msg{bottom:auto;top:48px;left:10px;right:auto;max-width:42%}
.ls-book{position:absolute;right:10px;top:48px;z-index:3;display:grid;gap:4px;padding:8px;border-radius:14px;background:rgba(8,12,24,.78);backdrop-filter:blur(6px);pointer-events:none}
.ls-book span{display:flex;gap:6px;align-items:center;font:800 .72rem system-ui;color:#9fb1d6;padding:3px 8px;border-radius:9px;border:2px solid transparent}
.ls-book span.y{background:#10683f;color:#fff}.ls-book span.f{background:#8a6100;color:#fff}.ls-book span.n{background:#4a5266;color:#fff}
.ls-book span.cur{border-color:#ffd54a;color:#fff}
.ls-gauge{position:absolute;left:10px;bottom:12px;z-index:3;min-width:220px;padding:10px 12px;border-radius:14px;background:rgba(8,12,24,.82);border:1px solid #2b3b60;display:grid;gap:8px}
.ls-gauge div{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:2px 14px;font:800 .78rem system-ui;color:#a9c4ff}
.ls-gauge b{color:#fff;font-size:1rem;white-space:nowrap}.ls-gauge i{grid-column:1/-1;height:9px;border-radius:9px;background:rgba(255,255,255,.14);overflow:hidden}
.ls-gauge i u{display:block;height:100%;background:linear-gradient(90deg,#2bf0a0,#ffd54a)}
.ls-hold{position:absolute;right:12px;bottom:14px;z-index:4;min-width:210px;max-width:60%;min-height:72px;padding:0 1em;border-radius:999px;border:4px solid #fff;background:linear-gradient(135deg,#ffc840,#ff5d2e);color:#1a0d00;font:900 1.05rem system-ui;cursor:pointer;touch-action:none;box-shadow:0 7px 0 #8a3410,0 0 28px rgba(255,150,60,.6)}
.ls-hold.on{transform:translateY(5px);box-shadow:0 2px 0 #8a3410,0 0 44px rgba(255,200,80,.95)}
.ls-verdict{position:absolute;left:50%;transform:translateX(-50%);bottom:98px;z-index:4;display:flex;gap:10px;white-space:nowrap}
.ls-verdict .lk-btn{border:3px solid #fff;font-size:1rem}
.ls-verdict .yes{background:#10814c}.ls-verdict .no{background:#a32b45}
.ls-tools{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
.ls-tools .lk-btn{display:grid;gap:2px;justify-items:center;align-content:center;min-height:66px;padding:.3em;font-size:.72rem;line-height:1.15}
.ls-tools .lk-btn span:first-child{font-size:1.45rem}
.ls-tools .lk-btn.did{border-color:#2bf0a0}
@media(max-width:900px){.ls-tools{grid-template-columns:repeat(4,1fr)}}
@media(max-width:640px){.ls-view{height:clamp(430px,68vh,560px)!important}
.ls-book{left:8px;right:8px;top:auto;bottom:8px;grid-template-columns:repeat(8,1fr);padding:4px;gap:2px}.ls-book span{justify-content:center;padding:2px 0}.ls-book em{display:none}
.ls-gauge{bottom:50px;min-width:0;width:46%;padding:7px}.ls-hold{bottom:54px;min-width:0;width:47%;font-size:.9rem}
.ls-verdict{bottom:150px}.ls-view .lk-msg{font-size:.8rem;max-width:calc(100% - 20px)}}
[data-reduced-motion=on] .ls-hold.on{transform:none}`;

export function simulation(host, api) {
  if (!document.getElementById("ls-css")) { const c = document.createElement("style"); c.id = "ls-css"; c.textContent = CSS; document.head.append(c); }
  const st0 = api.state; st0.got = st0.got || {}; st0.verdict = st0.verdict || {}; st0.found = st0.found || {};
  const S = { pos: { x: START.x, z: START.z }, face: Math.PI, moving: false, near: null, target: null, act: null, k: 0, got: st0.got, found: st0.found };
  let test = "M", field = null, held = false, goal = null, running = false;
  const ui = hud(host, {
    store: st0, save: api.save, ranks: [L("Observer", "Observador"), L("Tester", "Analista"), L("Biologist", "Biólogo"), L("Life Expert", "Experto en vida")],
    missions: [["all8", L("Run all 8 tests on one specimen", "Haz las 8 pruebas en un espécimen")], ["trick", L("Catch a trick", "Descubre un engaño")], ["judge", L("Judge all five", "Juzga los cinco")]],
  });
  ui.view.classList.add("ls-view"); ui.root.tabIndex = 0;
  const spec = id => SPEC.find(s => s.id === id), T_ = k => TESTS.find(t => t[0] === k);
  const judged = ui.chip(L("Judged", "Juzgados")), chipN = ui.chip(L("Tests here", "Pruebas aquí"));
  const book = h("div", "ls-book"), lamps = TESTS.map(([k, icon, , proc]) => { const s = h("span"); s.append(h("b", null, icon), h("em", null, proc())); s.lamp = k; book.append(s); return s; });
  const gauge = h("div", "ls-gauge"), verdict = h("div", "ls-verdict"), hold = h("button", "ls-hold"); hold.type = "button";
  const vA = button("✅ " + L("ALIVE", "VIVO"), () => judge(true), "yes"), vN = button("❌ " + L("NOT alive", "NO vivo"), () => judge(false), "no"); verdict.append(vA, vN);
  ui.view.append(book, gauge, verdict, hold);

  const tools = h("div", "ls-tools"), toolB = TESTS.map(([k, icon, name], i) => { const b = button("", () => pick(k)); b.append(h("span", null, icon), h("span", null, `${i + 1}. ${name()}`)); tools.append(b); return b; });
  const goB = SPEC.map(s => button(s.name(), () => go(s.id)));
  ui.dock.append(row(L("Walk to a specimen (or use arrow keys / WASD, or tap the ground)", "Camina hasta un espécimen (o usa las flechas / WASD, o toca el suelo)"), ...goB),
    row(L("Pick a test, then HOLD the big button (or hold the space bar)", "Elige una prueba y MANTÉN el botón grande (o la barra espaciadora)")), tools,
    h("p", "lk-note", L("Alive means the organism really carries out all eight processes with its own cells.", "Estar vivo significa realizar de verdad los ocho procesos con sus propias células.")));

  function pick(k) {
    test = k; S.k = 0; S.act = null; running = false; setHeld(false);
    ui.msg(S.near ? `${T_(k)[2]()}: ${T_(k)[4]()}.` : L("Now walk up to a specimen.", "Ahora acércate a un espécimen."));
    if (S.near) hold.focus({ preventScroll: true });
    paint();
  }
  function go(id) {
    S.target = id; const p = PLACES[id], vx = START.x - p.x, vz = START.z - p.z, n = Math.hypot(vx, vz), side = .72;
    goal = { x: p.x + (vx / n * Math.cos(side) - vz / n * Math.sin(side)) * 2.3, z: p.z + (vx / n * Math.sin(side) + vz / n * Math.cos(side)) * 2.3 };
    if (!field) { S.pos.x = goal.x; S.pos.z = goal.z; goal = null; }
    else if (S.near !== id) ui.msg(L(`Off to the ${spec(id).name().toLowerCase()}...`, `Vamos: ${spec(id).name().toLowerCase()}...`));
    ui.view.scrollIntoView({ block: "nearest" }); ui.root.focus({ preventScroll: true });
  }
  function arrive(id) {
    S.near = id; S.k = 0; S.act = null; running = false;
    if (!id) { ui.msg(L("Pick another specimen to investigate.", "Elige otro espécimen para investigar.")); return paint(); }
    sfx("pop");
    ui.msg(L(`${spec(id).name()}. Choose a test below, then HOLD the big button.`, `${spec(id).name()}. Elige una prueba abajo y MANTÉN el botón grande.`));
    paint();
  }
  function paint() {
    const id = S.near, got = (id && st0.got[id]) || {}, n = Object.keys(got).length;
    lamps.forEach(s => { s.className = (got[s.lamp] || "") + (s.lamp === test ? " cur" : ""); });
    toolB.forEach((b, i) => { b.setAttribute("aria-pressed", String(TESTS[i][0] === test)); b.classList.toggle("did", !!got[TESTS[i][0]]); });
    chipN.set(id ? `${n}/8` : "–"); judged.set(`${Object.keys(st0.verdict).length}/5`);
    book.hidden = hold.hidden = !id;
    verdict.hidden = !id || n < 3 || !!st0.verdict[id] || held;
    if (!S.act) gauge.hidden = true;
    const label = running ? (S.k >= 1 ? L("Done! Pick the next test", "¡Hecho! Elige otra prueba") : T_(test)[4]()) : T_(test)[4]();
    if (hold.textContent !== label) hold.textContent = label;
  }
  function setHeld(v) {
    if (v && !S.near) return;
    if (v && S.k >= 1) { S.k = 0; running = false; if (test === "Rp") st0.found[S.near] = []; }
    held = v; hold.classList.toggle("on", v); if (v) { S.act = test; running = true; sfx("tick"); } paint();
  }
  function finish() {
    const id = S.near, got = st0.got[id] || (st0.got[id] = {}), [res, why] = spec(id).r[test];
    got[test] = res; api.save(); setHeld(false);
    ui.msg(`${T_(test)[3]()}: ${why()}`, res === "n" ? "" : res === "y" ? "good" : "bad");
    if (res === "n") sfx("pop");
    if (field) field.st.burst({ x: PLACES[id].x, y: 2.1, z: PLACES[id].z }, res === "y" ? 0x2bf0a0 : res === "f" ? 0xffd54a : 0x8899bb, res === "n" ? 10 : 40, 2.6, .16);
    if (Object.keys(got).length === 8) ui.done("all8");
    if (res === "f") ui.done("trick");
    paint();
  }
  function judge(alive) {
    const id = S.near; if (!id) return;
    if (alive !== spec(id).alive) { ui.msg(spec(id).alive ? L("Look again: living things pass all eight tests for real.", "Mira otra vez: los seres vivos superan de verdad las ocho pruebas.") : L("Look again: something that only LOOKS like a life process does not count.", "Mira otra vez: algo que solo PARECE un proceso vital no cuenta."), "bad"); return; }
    st0.verdict[id] = true; api.save(); sfx("coin"); stamp(id);
    ui.msg(L(`Correct. ${Object.keys(st0.verdict).length}/5 judged. Walk to the next one.`, `Correcto. ${Object.keys(st0.verdict).length}/5 juzgados. Ve al siguiente.`), "good");
    if (field) { field.celebrate(id); field.st.camera && field.st.punch(); }
    if (Object.keys(st0.verdict).length === 5) ui.done("judge");
    const next = SPEC.find(s => !st0.verdict[s.id]); S.target = next ? next.id : null; paint();
  }
  const stamp = id => field && field.stamp(id, spec(id).alive ? "✅ " + L("ALIVE", "VIVO") : "❌ " + L("NOT alive", "NO vivo"), spec(id).alive ? "#2bf0a0" : "#ff5468");

  /* input */
  hold.addEventListener("pointerdown", e => { e.preventDefault(); try { hold.setPointerCapture(e.pointerId); } catch (x) {} setHeld(true); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => hold.addEventListener(n, () => held && setHeld(false)));
  const keys = {}, MOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  ui.root.addEventListener("keydown", e => {
    const d = e.key >= "1" && e.key <= "8" ? +e.key - 1 : -1;
    if (d >= 0) return pick(TESTS[d][0]);
    if (MOVE[e.code]) { keys[e.code] = true; e.preventDefault(); }
    if (e.code === "Space" && (e.target === ui.root || e.target === hold)) { e.preventDefault(); if (!held && !e.repeat) setHeld(true); }
  });
  ui.root.addEventListener("keyup", e => { delete keys[e.code]; if (e.code === "Space" && held) { e.preventDefault(); setHeld(false); } });
  ui.root.addEventListener("focusout", e => { if (!ui.root.contains(e.relatedTarget)) { for (const k in keys) delete keys[k]; } });

  /* game clock: state never depends on the 3D renderer */
  let last = performance.now(), basis = null;
  const clock = setInterval(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!ui.root.isConnected) { clearInterval(clock); return; }
    let ix = 0, iy = 0; for (const k in keys) { ix += MOVE[k][0]; iy += MOVE[k][1]; }
    let vx = 0, vz = 0;
    if (Math.hypot(ix, iy) > .15) {
      goal = null;
      if (!basis) { let a = 0; if (field) { const d = field.st.camera.getWorldDirection(new T.Vector3()); a = Math.atan2(-d.x, -d.z); } basis = a; }
      const c = Math.cos(basis), s = Math.sin(basis), m = Math.max(1, Math.hypot(ix, iy)); vx = (ix * c + iy * s) / m; vz = (-ix * s + iy * c) / m;
    } else {
      basis = null;
      if (goal) { const dx = goal.x - S.pos.x, dz = goal.z - S.pos.z, d = Math.hypot(dx, dz); if (d < .15) goal = null; else { vx = dx / d; vz = dz / d; } }
    }
    S.moving = !!(vx || vz) && !held;
    if (S.moving) {
      const speed = goal ? Math.max(4.4, Math.hypot(goal.x - S.pos.x, goal.z - S.pos.z) * .8) : 4.4;
      let x = Math.max(-13, Math.min(13, S.pos.x + vx * speed * dt)), z = Math.max(-10.5, Math.min(7, S.pos.z + vz * speed * dt));
      if (!goal) Object.values(PLACES).forEach(p => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 1.9 && d > .01) { x = p.x + dx / d * 1.9; z = p.z + dz / d * 1.9; } });
      S.pos.x = x; S.pos.z = z; S.face = Math.atan2(-vx, -vz);
    } else if (S.near) S.face = Math.atan2(S.pos.x - PLACES[S.near].x, S.pos.z - PLACES[S.near].z);
    /* which station are we at? (stay attached while searching its hiding places) */
    const near = Object.keys(PLACES).find(id => Math.hypot(S.pos.x - PLACES[id].x, S.pos.z - PLACES[id].z) < (S.near === id ? (test === "Rp" ? 4.2 : 3.2) : 2.6)) || null;
    if (near !== S.near && (!goal || near === S.target || near === null)) { setHeld(false); arrive(near); }
    /* run the test */
    if (S.near && running && S.k < 1) {
      const t = T_(test);
      if (held) S.k = Math.min(1, S.k + dt / t[5]);
      if (test === "Rp" && spec(S.near).r.Rp[0] !== "n") {
        const f = st0.found[S.near] || (st0.found[S.near] = []);
        HIDES[S.near].forEach((p, i) => { if (!f[i] && (S.k > (i + 1) * .38 || Math.hypot(S.pos.x - p.x, S.pos.z - p.z) < 1.3)) { f[i] = true; sfx("coin"); api.save(); S.k = Math.max(S.k, f.filter(Boolean).length * .4); } });
        if (f[0] && f[1]) S.k = 1;
      }
      if (S.k >= 1) finish();
    }
    if (S.act && S.near) {
      const rows = readings(S.near, S.act, S.k, st0.found[S.near] || []); gauge.hidden = false;
      while (gauge.children.length > rows.length) gauge.lastChild.remove();
      rows.forEach(([label, value, bar], i) => {
        let d = gauge.children[i]; if (!d) { d = h("div"); const bi = h("i"); bi.append(h("u")); d.append(h("span"), h("b"), bi); gauge.append(d); }
        const [a, b, c] = d.children; if (a.textContent !== label) a.textContent = label; if (b.textContent !== value) b.textContent = value; c.firstChild.style.width = Math.max(0, Math.min(100, bar * 100)) + "%";
      });
    }
    if (held) verdict.hidden = true;
  }, 40);

  S.target = (SPEC.find(s => !st0.verdict[s.id]) || {}).id || null;
  paint();
  ui.msg(L("You are the field biologist. Walk to the rabbit under the yellow arrow.", "Eres biólogo de campo. Camina hasta el conejo bajo la flecha amarilla."));
  if (S.target && S.target !== "rabbit") ui.msg(L("Welcome back. Walk to the specimen under the yellow arrow.", "Bienvenido otra vez. Camina hasta el espécimen bajo la flecha amarilla."));
  loadThree().then(() => {
    field = makeField(ui.view); if (!field) return;
    SPEC.forEach(s => { field.name(s.id, s.name()); if (st0.verdict[s.id]) stamp(s.id); });
    field.st.onSpecimen = go;
    field.st.onGround = p => { goal = { x: Math.max(-13, Math.min(13, p.x)), z: Math.max(-10.5, Math.min(7, p.z)) }; };
    field.st.onFrame.push((dt, t) => field.frame(S, dt, t));
  });
}
