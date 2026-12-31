/* The Night Train: first Spanish sounds, spelling your name, first words. */
import { createLab, getL, say } from "../../../../../../engine/spanish/kit.js?v=6";

export async function simulation(host, api) {
  const L = getL(api.lang);
  const st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };

  const VOWELS = [["a", "a, as in father", "a como en casa"], ["e", "like e in bet", "como en mesa"], ["i", "like ee in see", "como en sí"], ["o", "like o in more", "como en no"], ["u", "like oo in food", "como en uno"]];
  const WORDS = [
    { es: "hola", en: L("hello", "hello (saludo)") }, { es: "adiós", en: L("goodbye", "goodbye (despedida)") },
    { es: "sí", en: L("yes", "yes (afirmar)") }, { es: "no", en: L("no", "no (negar)") },
    { es: "por favor", en: L("please", "please (pedir)") }, { es: "gracias", en: L("thank you", "thank you (agradecer)") },
    { es: "me llamo", en: L("my name is", "my name is (presentarse)") }, { es: "¿cómo te llamas?", en: L("what's your name?", "what's your name?") }
  ];
  const NAMES = { a: "a", b: "be", c: "ce", d: "de", e: "e", f: "efe", g: "ge", h: "hache", i: "i", j: "jota", k: "ka", l: "ele", m: "eme", n: "ene", "ñ": "eñe", o: "o", p: "pe", q: "cu", r: "erre", s: "ese", t: "te", u: "u", v: "uve", w: "uve doble", x: "equis", y: "ye", z: "zeta" };

  let world = null; /* station scenery, built once */
  function intro(S) {
    const { THREE, mat, box, cyl, lantern, sign, noiseTex, building } = S;
    S.sky.set("#071238", "#e0805a");
    box(90, 0.2, 70, mat("#232a3f"), 0, -0.75, -8);
    box(40, 0.4, 7, new THREE.MeshStandardMaterial({ map: noiseTex("#8d8f9c", ["#ffffff", "#333", "#666"], 8), roughness: 0.9 }), 0, -0.2, 0);
    box(40, 0.1, 0.25, mat("#ffcf4a"), 0, 0.02, -3.3);
    box(40, 0.3, 6, mat("#2a2320"), 0, -0.55, -6.4);
    for (const z of [-5.4, -7]) box(40, 0.12, 0.16, mat("#9aa1ad", { metalness: 0.8, roughness: 0.35 }), 0, -0.32, z);
    for (let x = -18; x < 19; x += 1.1) box(0.35, 0.1, 2.4, mat("#4a3425"), x, -0.4, -6.2);
    [-11, -6, 6, 11].forEach(x => lantern(x, 2));
    for (let x = -16; x <= 16; x += 6.4) building(x, -12, 4.6 + (x % 2), 3.5 + Math.abs(x % 3), "#d9a45c");
    for (let i = 0; i < 90; i++) S.glow("rgba(255,255,255,.9)", 0.18, (Math.random() - 0.5) * 60, 6 + Math.random() * 14, -30);
    sign("SALAMANCA", { x: -6, y: 4.9, z: -2.6, w: 3.4, sprite: false });
    /* the train */
    const train = new THREE.Group(); S.scene.add(train); train.position.set(26, 0, -6.2);
    const paint = mat("#b8323a", { roughness: 0.35, metalness: 0.3 });
    const doors = [];
    for (let c = 0; c < 3; c++) {
      const x = c * 6.2 - 6.2;
      box(5.8, 2.3, 2.2, paint, x, 1.25, 0, train); box(5.9, 0.25, 2.3, mat("#f2e8d0"), x, 2.5, 0, train);
      for (let w = -2; w <= 2; w += 1.3) if (Math.abs(w) > 0.2) box(0.9, 0.75, 0.06, new THREE.MeshStandardMaterial({ color: S.C("#ffe2a0"), emissive: S.C("#ffcc66"), emissiveIntensity: 0.9 }), x + w, 1.6, 1.12, train);
      doors.push(box(0.7, 1.7, 0.08, mat("#f2e8d0"), x, 0.95, 1.14, train));
      for (const wx of [-2, 2]) cyl(0.34, 0.34, 2.3, mat("#22242c", { metalness: 0.7 }), x + wx, 0.05, 0, train).rotation.x = Math.PI / 2;
    }
    S.cam.to([1, 3.4, 10.5], [0, 2, -2]);
    let t = 0;
    S.scene.userData.tick = dt => { t += dt; train.position.x += (1.5 - train.position.x) * Math.min(1, dt * 0.9); };
    world = { train, doors };
  }
  const tickTrain = c => c.stage && c.stage.onFrame(dt => c.stage.scene.userData.tick && c.stage.scene.userData.tick(dt));

  async function lamps(c) {
    const S = c.stage; tickTrain(c);
    c.title(c.L("Light the five vowel lamps", "Enciende las cinco lámparas de vocales"), c.L("Spanish has just five vowel sounds, and each one never changes. Listen, then choose the letter (or tap its lamp).", "El español tiene solo cinco sonidos vocálicos y nunca cambian. Escucha y elige la letra (o toca su lámpara)."));
    const lamp = {};
    if (S) {
      VOWELS.forEach(([v], i) => {
        const x = (i - 2) * 1.8;
        const l = S.lantern(x, 0.6, c.group); l.set(false);
        S.sign(v.toUpperCase(), { x, y: 3.35, z: 0.6, w: 1, cw: 170, parent: c.group });
        const tap = () => { const b = [...c.task.querySelectorAll(".sk-opt .sk-btn")].find(n => n.textContent === v); b && !b.disabled && b.click(); };
        S.pick(l.bulb, tap); S.pick(l.halo, tap); lamp[v] = l;
      });
      S.cam.to([0, 3.4, 8.5], [0, 1.8, 0]);
    }
    for (const [v, en, es] of c.shuffle(VOWELS)) {
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es: v, en: c.L(en, es), listen: true, others: VOWELS.filter(x => x[0] !== v).map(x => ({ es: x[0], en: c.L(x[1], x[2]) })), hook: c.L("Listen again: each vowel is short and clean.", "Escucha otra vez: cada vocal es corta y clara.") }, box);
      if (lamp[v]) { lamp[v].set(true); S.burst((VOWELS.findIndex(x => x[0] === v) - 2) * 1.8, 2.6, 0.6); }
      box.remove();
    }
    c.task.append(c.el("p", "sk-big", "a · e · i · o · u"));
    c.log(["Vowel lamps", "All five vowels matched by ear"]);
  }

  async function board(c) {
    const S = c.stage; tickTrain(c);
    c.title(c.L("Put your name on the departure board", "Pon tu nombre en el panel de salidas"), c.L("Type your first name. The station announcer spells it with the Spanish letter names.", "Escribe tu nombre. La megafonía lo deletrea con los nombres de las letras en español."));
    let tiles = [];
    if (S) { S.box(9.4, 2.2, 0.2, S.mat("#12182b"), 0, 2.6, -1.2, c.group); S.sign("SALIDAS · DEPARTURES", { x: 0, y: 4.1, z: -1.2, w: 4.4, parent: c.group }); S.cam.to([0, 3.2, 8], [0, 2.6, -1]); }
    const show = letters => {
      if (!S) return;
      tiles.forEach(t => c.group.remove(t)); tiles = [];
      const n = letters.length, w = Math.min(0.9, 8.8 / n);
      letters.forEach((l, i) => tiles.push(S.sign(l.toUpperCase(), { x: (i - (n - 1) / 2) * w, y: 2.6, z: -0.9, w: w * 0.92, cw: 150, parent: c.group, bg: "#222b45", fg: "#ffcf4a" })));
    };
    const row = c.el("div", "sk-row"); const input = c.el("input", "sk-input"); input.maxLength = 12; input.value = st.name || ""; input.setAttribute("aria-label", c.L("Your first name", "Tu nombre"));
    const go = c.button(c.L("Spell it", "Deletréalo"), true); row.append(input, go); c.task.append(row);
    const spelled = c.el("p", "sk-big", ""); c.task.append(spelled);
    await new Promise(res => {
      const run = () => {
        const letters = [...input.value.trim().toLowerCase().normalize("NFC")].map(x => NAMES[x] ? x : x.normalize("NFD")[0]).filter(x => NAMES[x]);
        if (letters.length < 2) { spelled.textContent = c.L("Type at least two letters.", "Escribe al menos dos letras."); return; }
        st.name = input.value.trim(); c.save(); show(letters);
        spelled.textContent = letters.map(x => NAMES[x]).join(" · ");
        say("Se escribe: " + letters.map(x => NAMES[x]).join(", ") + "."); res();
      };
      go.onclick = run; input.addEventListener("keydown", e => e.key === "Enter" && run());
    });
    await c.next(c.L("Now the tricky letters", "Ahora las letras difíciles"));
    c.clear();
    c.title(c.L("Five letters that surprise English speakers", "Cinco letras que sorprenden"), "");
    const tricky = [
      ["hola", c.L("The h is silent. What did you hear?", "La h es muda. ¿Qué oíste?"), "ola → hola", ["bola", "sola"]],
      ["jamón", c.L("The j sounds like a strong h.", "La j suena fuerte."), "j", ["llamón", "yamón"]],
      ["me llamo", c.L("Double l sounds like y.", "La ll suena como y."), "ll", ["me lamo", "me amo"]],
      ["España", c.L("The ñ sounds like ny in canyon.", "La ñ suena como ny."), "ñ", ["Espana", "Espalla"]],
      ["perro", c.L("A double r rolls.", "La rr vibra."), "rr", ["pero", "pelo"]]
    ];
    for (const [es, hook, mark, wrong] of tricky) {
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es, en: mark, listen: true, others: wrong.map(w => ({ es: w, en: "" })), hook }, box);
      box.querySelector(".sk-fb").textContent = es + ": " + hook;
      show([...es.replace(/ /g, "")]);
      await c.next(c.L("Next letter", "Siguiente letra")); box.remove();
    }
    c.log(["Departure board", "Spelled own name; heard h, j, ll, ñ, rr"]);
  }

  async function inspector(c) {
    const S = c.stage; tickTrain(c);
    c.title(c.L("The ticket inspector", "El revisor"), c.L("Answer him in Spanish and the train doors open.", "Respóndele en español y se abren las puertas."));
    const name = st.name || "Alex";
    let man = null;
    if (S) { S.cam.to([0.5, 2.6, 6.5], [0, 1.4, -1]); man = S.person(-6, -0.6, { tint: "#8fa8ff", scale: 1.6, parent: c.group }); man.walkTo(-1.2, -0.6).then(() => { man.root.rotation.y = 0.3; }); }
    const turns = [
      ["¡Hola!", c.L("He greets you. Greet him back.", "Te saluda. Salúdale."), { es: "hola", en: "hello", others: [{ es: "adiós", en: "goodbye" }, { es: "no", en: "no" }, { es: "gracias", en: "thank you" }] }],
      ["¿Cómo te llamas?", c.L("He asks your name.", "Te pregunta tu nombre."), { es: "me llamo " + name, en: "my name is " + name, accept: [name], others: [{ es: "adiós " + name, en: "goodbye " + name }, { es: "gracias " + name, en: "thank you " + name }, { es: "por favor", en: "please" }] }],
      [c.L("Ask him to let you in politely.", "Pide pasar con educación."), c.L("Say please.", "Di por favor."), { es: "por favor", en: "please", others: [{ es: "adiós", en: "goodbye" }, { es: "no", en: "no" }, { es: "hola", en: "hello" }] }],
      ["¿Es tu maleta?", c.L("Is this your suitcase? It is. Say yes.", "¿Es tuya la maleta? Sí."), { es: "sí", en: "yes", others: [{ es: "no", en: "no" }, { es: "hola", en: "hello" }, { es: "adiós", en: "goodbye" }] }],
      ["Aquí tienes tu billete.", c.L("He gives you your ticket. Thank him.", "Te da el billete. Dale las gracias."), { es: "gracias", en: "thank you", others: [{ es: "por favor", en: "please" }, { es: "no", en: "no" }, { es: "hola", en: "hello" }] }],
      ["¡Buen viaje!", c.L("Have a good trip! Say goodbye.", "¡Buen viaje! Despídete."), { es: "adiós", en: "goodbye", others: [{ es: "hola", en: "hello" }, { es: "sí", en: "yes" }, { es: "por favor", en: "please" }] }]
    ];
    for (const [line, help, item] of turns) {
      c.speech(line); say(line.startsWith("¿") || line.startsWith("¡") || line.startsWith("Aquí") ? line : "");
      const box = c.el("div"); c.task.append(box);
      await c.ask(Object.assign({ prompt: help }, item), box); box.remove();
    }
    c.speech("");
    if (S && world) { const d = world.doors[1]; let t = 0; S.onFrame(dt => { if (t < 1) { t += dt; d.position.x += dt * 0.8; } }); man && man.walkTo(-3.5, -0.6); S.burst(0, 2, -3); }
    c.task.append(c.el("p", "sk-big", c.L("The doors are open! Now say it yourself:", "¡Puertas abiertas! Ahora dilo tú:")));
    c.recorder("¡Hola! Me llamo " + name + ".");
    c.log(["Ticket inspector", "Held a six-turn first meeting"]);
    await c.next();
  }

  async function tunnel(c) {
    const S = c.stage;
    c.title(c.L("Echo tunnel (game)", "Túnel del eco (juego)"), c.L("A word echoes down the tunnel. Catch the sign that says it. Lamps light as you go; no lives to lose.", "Una palabra resuena en el túnel. Atrapa el cartel correcto. No hay vidas que perder."));
    const start = c.button(c.L("Enter the tunnel", "Entrar en el túnel"), true); start.setAttribute("data-game-play", ""); c.task.append(start);
    await new Promise(res => { start.onclick = res; });
    start.remove();
    const rings = []; let tube = null;
    if (S) {
      S.sky.set("#05060f", "#1a1030");
      for (let i = 0; i < 14; i++) {
        const ring = S.mesh(new S.THREE.TorusGeometry(4, 0.16, 8, 40), new S.THREE.MeshStandardMaterial({ color: S.C("#3b2f55"), emissive: S.C(i % 3 ? "#402a70" : "#ffb03a"), emissiveIntensity: 0.9 }), 0, 2, 7 - i * 2.4, c.group);
        rings.push(ring);
      }
      S.cam.to([0, 2.4, 8], [0, 2, -6]);
      tube = S.mesh(new S.THREE.CylinderGeometry(4.3, 4.3, 46, 32, 1, true), new S.THREE.MeshStandardMaterial({ map: S.noiseTex("#1b1430", ["#5b3fa0", "#000", "#c98b2e"], 6), side: S.THREE.BackSide, roughness: 1 }), 0, 2, -8, c.group);
      tube.rotation.x = Math.PI / 2; tube.castShadow = false;
      S.onFrame(dt => rings.forEach(r => { r.position.z += dt * 3; if (r.position.z > 8) r.position.z -= 14 * 2.4; }));
    }
    const rounds = c.shuffle(WORDS).slice(0, 8);
    let n = 0;
    for (const w of rounds) {
      const box = c.el("div"); c.task.append(box);
      box.append(c.el("p", "sk-mute", c.L("Echo ", "Eco ") + (++n) + " / " + rounds.length));
      const signs = [];
      const others = WORDS.filter(x => x !== w);
      if (S) signs.push(S.sign("¿…?", { x: 0, y: 2, z: 0, w: 4, parent: c.group }));
      await c.ask({ es: w.es, en: w.en, listen: true, others }, box);
      if (S) { signs[0].userData.set(w.es); S.burst(0, 2, 1); }
      await new Promise(r => setTimeout(r, 500));
      signs.forEach(s => c.group.remove(s)); box.remove();
    }
    if (S) { S.sky.set("#071238", "#e0805a"); c.group.remove(tube); rings.forEach(r => c.group.remove(r)); S.cam.to([1, 3.4, 10.5], [0, 2, -2]); }
    c.log(["Echo tunnel", "Caught " + rounds.length + " words by ear"]);
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro,
    words: WORDS.concat([{ es: "a, e, i, o, u", en: L("the five vowels", "the five vowels") }]),
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "vowels", name: L("Vowel lamps", "Lámparas"), run: lamps },
      { id: "board", name: L("Departure board", "Panel de salidas"), run: board },
      { id: "inspector", name: L("Ticket inspector", "El revisor"), run: inspector },
      { id: "tunnel", name: L("Echo tunnel", "Túnel del eco"), run: tunnel }
    ]
  });
}
