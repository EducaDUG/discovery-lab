/* Market Stalls (Unit 3 bridge): the numbers 0 to 10 and "hay", counting fruit in Old San Juan.
   Brings back colours and plurals from Unit 2. */
import { createLab, getL, say, useVoice } from "../../../../../../engine/spanish/kit.js?v=8";
import { walker } from "../../../../../../engine/spanish/mexico.js?v=2";
import { harbour, fruit, crate, awning, ferry, spot } from "../../../../../../engine/spanish/sanjuan.js?v=1";
import { sfx } from "../../../../../../engine/game/audio.js?v=22";

const NUM = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
const KINDS = {
  "mango": { one: "mango", many: "mangos", g: "m", en: ["mango", "fruta dulce"], col: "#f7a823" },
  "naranja": { one: "naranja", many: "naranjas", g: "f", en: ["orange", "cítrico"], col: "#f77f00" },
  "manzana roja": { one: "manzana roja", many: "manzanas rojas", g: "f", en: ["red apple", "fruta roja"], col: "#c81d25" },
  "manzana verde": { one: "manzana verde", many: "manzanas verdes", g: "f", en: ["green apple", "fruta verde"], col: "#6cbf2c" },
  "coco": { one: "coco", many: "cocos", g: "m", en: ["coconut", "fruta de palmera"], col: "#8b5a2b" },
  "piña": { one: "piña", many: "piñas", g: "f", en: ["pineapple", "fruta con corona"], col: "#d99a1c" }
};
const howMany = k => (KINDS[k].g === "f" ? "¿Cuántas " : "¿Cuántos ") + KINDS[k].many + " hay?";
const phrase = (n, k) => (n === 1 ? (KINDS[k].g === "f" ? "una " : "un ") + KINDS[k].one : NUM[n] + " " + KINDS[k].many);
const order = ([n, k]) => "Quiero " + phrase(n, k) + ".";

/* the ferry's orders (every line here is a recorded clip) */
const ORDERS = [
  [[3, "mango"]], [[5, "naranja"]], [[4, "manzana roja"]], [[2, "coco"]],
  [[6, "manzana verde"]], [[1, "piña"]], [[7, "mango"]], [[8, "naranja"]],
  [[9, "manzana roja"]], [[10, "coco"]], [[4, "piña"]], [[6, "mango"]]
];

export async function simulation(host, api) {
  useVoice("audio-mx");
  const L = getL(api.lang), st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };
  const EN_NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const DIG = n => L(EN_NUM[n], "el número " + n);
  const P = n => ({ es: NUM[n], en: DIG(n) });
  const HAY = n => ({ es: "hay " + NUM[n], en: L("there " + (n === 1 ? "is " : "are ") + EN_NUM[n], "respuesta: " + n) });
  const EN = k => L(KINDS[k].en[0], KINDS[k].en[1]);
  const WORDS = [...NUM.map((w, i) => ({ es: w, en: DIG(i) })), { es: "hay", en: L("there is, there are", "existe") },
    { es: "¿Cuántos hay?", en: L("how many are there?", "pregunta la cantidad") }, { es: "quiero", en: L("I want", "para pedir") }];

  const intro = S => { harbour(S); S.cam.to([1, 4.4, 10], [0, 1.6, -6]); };
  const step = c => { const b = c.el("div"); c.task.append(b); return b; };
  const others = (n, make) => { const set = new Set(); [n + 1, n - 1, n + 2, n - 2, n + 3, 10 - n].forEach(m => { if (m >= 0 && m <= 10 && m !== n) set.add(m); }); return [...set].slice(0, 3).map(make); };
  const fill = (S, g, kind, n, y = 0.84) => { if (!S) return []; return Array.from({ length: n }, (_, i) => { const [dx, dz] = spot(i); return fruit(S, kind, g, dx, y, dz - 0.3); }); };
  const pic = (c, kind, n) => { /* the same count in words for screen readers and no-3D devices */
    const p = c.el("p", "sk-mute"); p.textContent = c.stage ? "" : Array(n).fill("●").join(" ") + "  (" + EN(kind) + ")"; return p; };

  async function counting(c) {
    const S = c.stage;
    c.title(c.L("Fill the first crate", "Llena la primera caja"), c.L("Old San Juan, early morning. The crate is empty: cero. Drop mangoes in one at a time and say each number with the voice.", "Viejo San Juan, por la mañana. La caja está vacía: cero. Mete mangos de uno en uno y di cada número."));
    let g = null, sign = null;
    if (S) { g = crate(S, c.group, 0, -4); awning(S, c.group, 0, -4); sign = S.sign("0 · cero", { x: 0, y: 3.5, z: -4, w: 2.6, parent: c.group }); S.cam.to([0, 4.4, 4.2], [0, 1.9, -4]); }
    const big = c.el("p", "sk-big", "0 · cero"); big.setAttribute("aria-live", "polite"); c.task.append(big); say("cero");
    const add = c.button(c.L("Add one mango", "Añade un mango"), true); add.type = "button"; c.task.append(add);
    const made = [];
    let n = 0;
    const show = () => { big.textContent = n + " · " + NUM[n]; if (sign) sign.userData.set(n + " · " + NUM[n]); say(NUM[n]); };
    await new Promise(res => { add.onclick = () => {
      if (n >= 10) return; n++;
      if (S) { const [dx, dz] = spot(n - 1), m = fruit(S, "mango", g, dx, 2.4, dz - 0.3); made.push(m); let v = 0; S.onFrame(dt => { if (m.position.y > 0.84) { v += 14 * dt; m.position.y = Math.max(0.84, m.position.y - v * dt); } }); S.burst(dx, 1.4, -4 + dz - 0.3, ["#f7a823", "#ffffff"]); }
      sfx.play && sfx.play("pickup"); show(); if (n === 10) res();
    }; });
    add.remove(); c.pop("¡Diez!");
    await c.next(c.L("Now by ear", "Ahora de oído"));
    c.clear();
    c.title(c.L("Pack by ear", "Empaqueta de oído"), c.L("A voice says a number. Put exactly that many in the crate, then check.", "Una voz dice un número. Pon justo esa cantidad y comprueba."));
    if (S) { made.forEach(m => g.remove(m)); made.length = 0; }
    for (const target of c.shuffle([3, 0, 7, 5, 9]).slice(0, 4)) {
      const box = step(c), row = c.el("div", "sk-row"); box.append(c.el("p", "sk-big", c.L("Listen.", "Escucha.")), row);
      row.append(c.sayButtons(NUM[target])); say(NUM[target]);
      n = 0;
      const ctr = c.el("div", "sk-row"), less = c.button("−"), out = c.el("span", "sk-big", "0"), more = c.button("+"), check = c.button(c.L("Check", "Comprobar"), true);
      less.setAttribute("aria-label", c.L("Take one out", "Quitar uno")); more.setAttribute("aria-label", c.L("Put one in", "Poner uno"));
      const fb = c.el("p", "sk-fb"); ctr.append(less, out, more, check); box.append(ctr, fb);
      let items = [], misses = 0;
      const draw = () => { out.textContent = n; if (S) { items.forEach(m => g.remove(m)); items = fill(S, g, "mango", n); sign.userData.set(String(n)); } };
      less.onclick = () => { if (n > 0) { n--; draw(); sfx.play && sfx.play("pickup"); } };
      more.onclick = () => { if (n < 10) { n++; draw(); sfx.play && sfx.play("pickup"); } };
      draw();
      await new Promise(res => { check.onclick = () => {
        if (n === target) { fb.dataset.kind = "ok"; fb.textContent = NUM[target] + " = " + target; say(NUM[target]); sfx.play && sfx.play("win"); c.xp(misses ? 5 : 10); if (S) S.burst(0, 2, -4); return res(); }
        misses++; fb.dataset.kind = "no"; sfx.play && sfx.play("wrong");
        fb.textContent = c.L("You packed " + NUM[n] + " (" + n + "). Listen again.", "Has puesto " + NUM[n] + " (" + n + "). Escucha otra vez.") + (misses >= 2 ? c.L(" It was " + target + ".", " Era " + target + ".") : "");
      }; });
      less.disabled = more.disabled = check.disabled = true;
      await c.next(); box.remove(); items.forEach(m => g.remove(m));
    }
    c.log([c.L("Counting", "Contar"), c.L("Counted to ten and packed four orders by ear", "Contó hasta diez y preparó cuatro pedidos de oído")]);
  }

  async function howmany(c) {
    const S = c.stage;
    c.title(c.L("How many are there?", "¿Cuántos hay?"), c.L("Walk to each stall. The seller asks how many there are. Answer with hay and the number. Notice: cuántos for el words, cuántas for la words.", "Ve a cada puesto. El vendedor pregunta cuántos hay. Contesta con hay y el número. Fíjate: cuántos con el, cuántas con la."));
    const plan = [["piña", 2], ["coco", 0], ["naranja", 6], ["manzana verde", 8], ["mango", 4]];
    const spots = plan.map(([k], i) => ({ id: k, x: i % 2 ? 4.4 : -4.4, z: -3 - i * 6, label: KINDS[k].many, colour: KINDS[k].col, signW: 2.6, signY: 3.6, r: 2.4, marks: [] }));
    if (S) plan.forEach(([k, n], i) => {
      const s = spots[i], g = crate(S, c.group, s.x, s.z - 1.2, 3.4, 1.5); awning(S, c.group, s.x, s.z - 1.2, KINDS[k].col, "#fff4e0", 3.6);
      fill(S, g, k, n); S.person(s.x, s.z - 2.6, { tint: ["#ffd9b0", "#c9e4ff", "#e4c9ff", "#c9ffd9", "#ffc9d6"][i], scale: 1.3, parent: c.group });
    });
    const w = walker(c, spots, { start: [0, 3] });
    const left = new Set(plan.map(p => p[0]));
    while (left.size) {
      const s = await w.at([...left]); left.delete(s.id);
      const [k, n] = plan.find(p => p[0] === s.id);
      if (S) { S.cam.pos.set(s.x * 0.45, 3.9, s.z + 4.4); S.cam.look.set(s.x * 0.85, 1.1, s.z - 1.4); }
      const q = howMany(k); c.speech(q);
      const box = step(c);
      box.append(c.el("p", "sk-big", q), c.sayButtons(q), pic(c, k, n)); say(q);
      await c.ask({ es: "hay " + NUM[n], accept: ["hay " + n], en: HAY(n).en, prompt: n === 0 ? c.L("Look carefully: the crate is empty.", "Mira bien: la caja está vacía.") : c.L("Count the fruit, then answer.", "Cuenta la fruta y contesta."), others: others(n, HAY), hook: c.L("Point at each one and count aloud from uno.", "Señala cada una y cuenta desde uno.") }, box);
      S && S.burst(s.x, 2.2, s.z - 1.2, [KINDS[k].col, "#ffffff"]);
      await c.next(); box.remove(); c.speech(""); w.hide(s.id);
    }
    c.log([c.L("Stalls", "Puestos"), c.L("Answered five ¿cuántos hay? questions with hay", "Contestó cinco veces ¿cuántos hay? con hay")]);
  }

  async function boat(c) {
    const S = c.stage;
    c.title(c.L("Fruit ferry (game)", "El ferry de fruta (juego)"), c.L("Each boat wants something. Listen to the order, load exactly that fruit and cast off. Every piece makes the boat sit lower. No clock: take your time.", "Cada barco quiere algo. Escucha el pedido, carga justo eso y zarpa. Cada fruta hunde un poco el barco. Sin reloj."));
    const go = c.button(c.L("Start loading", "Empezar a cargar"), true); go.setAttribute("data-game-play", ""); c.task.append(go);
    await new Promise(res => { go.onclick = res; }); go.remove();
    let boatObj = null;
    if (S) {
      boatObj = ferry(S, c.group, 10.4, -4);
      const pier = S.box(3.2, 0.25, 5, S.mat("#8d6a45"), 7.6, 0.18, -4, c.group); pier.castShadow = false;
      S.person(6.9, -5.6, { tint: "#ffd9b0", scale: 1.3, face: Math.PI / 2, parent: c.group });
      S.cam.to([4.6, 4.8, 1.8], [9.6, 0.7, -4.4]);
    }
    const head = c.el("p", "sk-big"), row = c.el("div", "sk-row"), shelf = c.el("div", "sk-row"), hold = c.el("p", "sk-fb"), act = c.el("div", "sk-row"), fb = c.el("p", "sk-fb");
    c.task.append(head, row, shelf, hold, act, fb);
    const orders = c.shuffle(ORDERS).slice(0, 8);
    let streak = 0, best = 0;
    for (let i = 0; i < orders.length; i++) {
      const [want] = orders[i], line = order(want), [n, kind] = want;
      let cargo = [], misses = 0;
      head.textContent = (i + 1) + " / " + orders.length + "  ·  " + c.L("Listen to the order!", "¡Escucha el pedido!");
      row.textContent = ""; row.append(c.sayButtons(line)); fb.textContent = ""; say(line);
      if (c.st.level <= 1) row.append(c.el("span", "sk-mute", c.L(EN_NUM[n] + " × " + EN(kind), n + " × " + EN(kind))));
      else if (c.st.level === 2) row.append(c.el("span", "sk-big", line));
      const draw = () => {
        const counts = {}; cargo.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
        hold.textContent = cargo.length ? c.L("On board: ", "A bordo: ") + Object.entries(counts).map(([k, m]) => m + " " + (m === 1 ? KINDS[k].one : KINDS[k].many)).join(", ") : c.L("The boat is empty.", "El barco está vacío.");
        boatObj && boatObj.set(cargo);
      };
      shelf.textContent = "";
      Object.keys(KINDS).forEach(k => {
        const b = c.button(c.st.level <= 2 ? KINDS[k].one + " (" + EN(k) + ")" : KINDS[k].one); b.style.borderColor = KINDS[k].col;
        b.onclick = () => { if (cargo.length >= 10) return c.pop(c.L("The boat is full: ten!", "¡Barco lleno: diez!")); cargo.push(k); sfx.play && sfx.play("pickup"); draw(); };
        shelf.append(b);
      });
      act.textContent = "";
      const undo = c.button(c.L("Take one off", "Quita uno")), cast = c.button(c.L("Cast off!", "¡Zarpar!"), true);
      undo.onclick = () => { if (cargo.pop()) { sfx.play && sfx.play("pickup"); draw(); } };
      act.append(undo, cast); draw();
      await new Promise(res => { cast.onclick = async () => {
        if (cargo.length === n && cargo.every(k => k === kind)) {
          cast.disabled = undo.disabled = true; shelf.querySelectorAll("button").forEach(b => { b.disabled = true; });
          streak = misses ? 0 : streak + 1; best = Math.max(best, streak);
          fb.dataset.kind = "ok"; fb.textContent = line + "  ✓" + (streak > 2 ? "  · " + streak + c.L(" in a row", " seguidos") : "");
          say(line); sfx.play && sfx.play("win"); c.xp(misses ? 5 : 10);
          if (boatObj) { S.burst(10.4, 2.4, -4, [KINDS[kind].col, "#ffffff"]); await boatObj.sail(); boatObj.back(); }
          else await new Promise(r => setTimeout(r, 900));
          return res();
        }
        misses++; fb.dataset.kind = "no"; sfx.play && sfx.play("wrong"); say(line);
        const wrongFruit = cargo.some(k => k !== kind);
        fb.textContent = (wrongFruit ? c.L("Wrong fruit on board. ", "Hay fruta equivocada. ") : c.L("Count again: you loaded " + cargo.length + ". ", "Cuenta otra vez: has cargado " + cargo.length + ". "))
          + (misses >= 2 ? c.L("The order is " + n + " × " + EN(kind) + ".", "El pedido es " + n + " × " + EN(kind) + ".") : c.L("Listen to the order again.", "Escucha el pedido otra vez."));
      }; });
    }
    head.textContent = c.L("Eight boats sent! Best streak: ", "¡Ocho barcos! Mejor racha: ") + best;
    row.textContent = ""; shelf.textContent = ""; act.textContent = ""; hold.textContent = "";
    c.log([c.L("Fruit ferry", "Ferry"), c.L("Loaded eight orders by ear; best streak ", "Cargó ocho pedidos de oído; racha ") + best]);
  }

  async function mine(c) {
    const S = c.stage;
    c.title(c.L("Your own stall", "Tu propio puesto"), c.L("The stall is yours. Choose a fruit and how many to put out, then tell your first customer.", "El puesto es tuyo. Elige una fruta y cuántas pones, y díselo a tu primer cliente."));
    let g = null;
    if (S) { g = crate(S, c.group, 0, -4); awning(S, c.group, 0, -4, "#1746b8"); S.cam.to([0, 4.4, 4.2], [0, 1.9, -4]); }
    const box = step(c), pick = c.el("div", "sk-row"), ctr = c.el("div", "sk-row");
    box.append(pick, ctr);
    let kind = "piña", n = 1, items = [];
    const out = c.el("span", "sk-big"), less = c.button("−"), more = c.button("+"), open = c.button(c.L("Open the stall", "Abrir el puesto"), true);
    less.setAttribute("aria-label", c.L("One fewer", "Uno menos")); more.setAttribute("aria-label", c.L("One more", "Uno más"));
    const draw = () => { out.textContent = n + " × " + KINDS[kind].one + " (" + EN(kind) + ")"; if (S) { items.forEach(m => g.remove(m)); items = fill(S, g, kind, n); } };
    ["piña", "mango", "coco"].forEach(k => { const b = c.button(KINDS[k].one); b.style.borderColor = KINDS[k].col; b.onclick = () => { kind = k; draw(); say(k); }; pick.append(b); });
    less.onclick = () => { if (n > 1) { n--; draw(); } }; more.onclick = () => { if (n < 10) { n++; draw(); } };
    ctr.append(less, out, more, open); draw();
    await new Promise(res => { open.onclick = res; });
    pick.remove(); ctr.remove();
    st.stall = [n, kind]; c.save();
    if (S) { const who = S.person(6, -1.6, { tint: "#ffc9d6", scale: 1.35, face: -0.9, parent: c.group }); who.walkTo(2.6, -2.2); S.burst(0, 3.2, -4); }
    const q = howMany(kind); c.speech(q); say(q);
    box.append(c.el("p", "sk-big", q), c.sayButtons(q));
    await c.ask({ es: "hay " + NUM[n], accept: ["hay " + n], en: HAY(n).en, prompt: c.L("Your customer asks. Answer about your stall.", "Pregunta tu cliente. Contesta sobre tu puesto."), others: others(n, HAY), hook: c.L("Count what you put out.", "Cuenta lo que has puesto.") }, box);
    c.speech("");
    c.log([c.L("My stall", "Mi puesto"), c.L("Set out ", "Puso ") + phrase(n, kind) + c.L(" and answered a customer", " y contestó a un cliente")]);
    c.recorder("Hay " + phrase(n, kind) + ".", box);
    await c.next(c.L("Finish", "Terminar")); box.remove();
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "counting", name: L("Count", "Contar"), run: counting },
      { id: "howmany", name: L("How many?", "¿Cuántos?"), run: howmany },
      { id: "ferry", name: L("Fruit ferry", "Ferry"), run: boat },
      { id: "stall", name: L("Your stall", "Tu puesto"), run: mine }
    ]
  });
}

