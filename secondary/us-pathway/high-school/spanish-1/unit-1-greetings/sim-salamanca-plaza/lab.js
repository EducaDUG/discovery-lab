/* The Plaza: greetings by time of day, tú/usted, asking and saying where you are from. */
import { createLab, getL, say } from "../../../../../../engine/spanish/kit.js?v=4";

export async function simulation(host, api) {
  const L = getL(api.lang);
  const st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };

  const P = (es, en) => ({ es, en });
  const GREET = [P("buenos días", L("good morning", "saludo de la mañana")), P("buenas tardes", L("good afternoon", "saludo de la tarde")), P("buenas noches", L("good evening / night", "saludo de la noche")), P("hasta luego", L("see you later", "despedida"))];
  const WORDS = [P("hola", L("hello", "saludo")), ...GREET, P("¿qué tal?", L("how's it going?", "¿cómo va?")), P("mucho gusto", L("nice to meet you", "encantado")), P("tú", L("you (friendly)", "trato informal")), P("usted", L("you (polite)", "trato formal")), P("¿de dónde eres?", L("where are you from?", "pregunta de origen")), P("soy de…", L("I am from…", "digo mi origen"))];
  const FLAGS = [
    ["España", "Spain", ["#aa151b", "#f1bf00", "#aa151b"], "h", "Madrid"], ["México", "Mexico", ["#006847", "#ffffff", "#ce1126"], "v"],
    ["Colombia", "Colombia", ["#fcd116", "#fcd116", "#003893", "#ce1126"], "h"], ["Perú", "Peru", ["#d91023", "#ffffff", "#d91023"], "v"],
    ["Argentina", "Argentina", ["#74acdf", "#ffffff", "#74acdf"], "h"], ["Chile", "Chile", ["#ffffff", "#d52b1e"], "h"],
    ["Cuba", "Cuba", ["#002a8f", "#ffffff", "#002a8f", "#ffffff", "#002a8f"], "h"], ["Guatemala", "Guatemala", ["#4997d0", "#ffffff", "#4997d0"], "v"],
    ["Estados Unidos", "United States", ["#b22234", "#ffffff", "#b22234", "#ffffff", "#b22234"], "h"], ["Reino Unido", "United Kingdom", ["#012169", "#ffffff", "#c8102e", "#ffffff", "#012169"], "h"]
  ];
  const OWN = ["Estados Unidos", "Reino Unido", "España", "México", "Alemania", "Arabia Saudí", "Argentina", "Australia", "Bangladés", "Brasil", "Canadá", "Chile", "China", "Colombia", "Corea del Sur", "Cuba", "Ecuador", "Egipto", "Filipinas", "Francia", "Grecia", "Guatemala", "Hong Kong", "India", "Indonesia", "Irlanda", "Italia", "Japón", "Kenia", "Malasia", "Marruecos", "Nigeria", "Nueva Zelanda", "Pakistán", "Perú", "Polonia", "Portugal", "Puerto Rico", "República Dominicana", "Rumanía", "Rusia", "Singapur", "Sudáfrica", "Tailandia", "Turquía", "Ucrania", "Venezuela", "Vietnam"];

  let env = null;
  function intro(S) {
    const { THREE, mat, box, cyl, lantern, noiseTex, building, mesh } = S;
    box(44, 0.4, 34, new THREE.MeshStandardMaterial({ map: noiseTex("#c9a982", ["#fff", "#7a5a34", "#5a4128"], 14), roughness: 0.95 }), 0, -0.2, -4);
    for (let x = -14; x <= 14; x += 5.6) building(x, -13, 5.2, 4 + Math.abs(x % 2), x % 11.2 ? "#dca65e" : "#cf9150");
    building(-13, -5, 8, 3.8, "#d9a45c", S.scene, Math.PI / 2); building(13, -5, 8, 3.8, "#d9a45c", S.scene, -Math.PI / 2);
    const stone = mat("#b9a58a");
    cyl(2.1, 2.3, 0.55, stone, 0, 0.27, -5.5); cyl(1.85, 1.85, 0.1, mat("#3f9fc4", { roughness: 0.1, metalness: 0.4 }), 0, 0.57, -5.5);
    cyl(0.3, 0.4, 1.7, stone, 0, 1.2, -5.5); cyl(0.9, 0.5, 0.25, stone, 0, 2.1, -5.5);
    const drops = [];
    for (let i = 0; i < 70; i++) drops.push(mesh(new THREE.SphereGeometry(0.045, 6, 6), mat("#aee4ff", { emissive: S.C("#2a7fa8") }), 0, 2.3, -5.5));
    const lamps = [-7, 7].map(x => lantern(x, -3));
    for (const x of [-9, 9]) { cyl(0.18, 0.25, 1.6, mat("#6b4a2b"), x, 0.8, 0); S.ball(1.1, mat("#3f8f4a"), x, 2.2, 0); S.ball(0.8, mat("#4fa65a"), x + 0.5, 2.8, 0.2); }
    const orb = S.ball(0.9, new THREE.MeshBasicMaterial({ color: 0xffdd66 }), 0, 8, -16), halo = S.glow("rgba(255,215,120,.8)", 6, 0, 8, -16);
    env = { orb, halo, lamps, hour: 9, drops };
    S.cam.to([0, 4.6, 10], [0, 1.5, -3]);
    setHour(S, 9);
  }
  function setHour(S, h) {
    if (!S || !env) return; env.hour = h;
    const night = h >= 20 || h < 6, late = h >= 12 && h < 20;
    S.sky.set(night ? "#04081c" : late ? (h >= 18 ? "#38468c" : "#3f83c9") : "#4f9fdc", night ? "#1d2a55" : h >= 18 ? "#ef8a52" : late ? "#cfe4ee" : "#ffe2b0");
    S.sun.intensity = night ? 0.25 : h >= 18 ? 0.9 : 1.6; S.hemi.intensity = night ? 0.3 : 0.75;
    S.sun.color.set(night ? "#8fa8ff" : h >= 18 ? "#ffb066" : "#fff0d8");
    const a = ((h - 6) / 14) * Math.PI, x = -Math.cos(a) * 15, y = night ? 11 : 2 + Math.sin(a) * 9;
    env.orb.position.set(night ? 8 : x, y, -16); env.halo.position.copy(env.orb.position);
    env.orb.material.color.set(night ? "#dfe8ff" : "#ffdd66"); env.halo.visible = !night;
    env.lamps.forEach(l => l.set(night || h >= 19));
  }
  const water = c => c.stage && c.stage.onFrame((dt, t) => env.drops.forEach((d, i) => { const k = (t * 0.7 + i / 70) % 1, a = i * 2.4; d.position.set(Math.cos(a) * k * 1.5, 2.25 + k * 1.2 - k * k * 2.9, -5.5 + Math.sin(a) * k * 1.5); }));

  async function sun(c) {
    const S = c.stage; water(c);
    c.title(c.L("Move the sun, then greet", "Mueve el sol y saluda"), c.L("Spanish greetings change with the time of day. Drag the slider to the time asked for, then greet the baker.", "Los saludos cambian con la hora. Mueve el control hasta la hora pedida y saluda al panadero."));
    let baker = null;
    if (S) { baker = S.person(2.2, 0.5, { tint: "#ffd27f", scale: 1.6, face: -0.3, parent: c.group }); S.sign(c.L("baker", "panadero"), { x: 2.2, y: 3, z: 0.5, w: 1.6, parent: c.group }); S.cam.to([0, 3.6, 9], [0, 1.8, -2]); }
    const goals = [
      { name: c.L("morning", "por la mañana"), ok: h => h >= 6 && h < 12, g: GREET[0], hook: c.L("Morning: buenos días.", "Mañana: buenos días.") },
      { name: c.L("afternoon", "por la tarde"), ok: h => h >= 13 && h < 20, g: GREET[1], hook: c.L("Afternoon: buenas tardes.", "Tarde: buenas tardes.") },
      { name: c.L("night", "por la noche"), ok: h => h >= 20, g: GREET[2], hook: c.L("Night: buenas noches.", "Noche: buenas noches.") },
      { name: c.L("morning again, but now you are leaving", "por la mañana, pero ahora te vas"), ok: h => h >= 6 && h < 12, g: GREET[3], hook: c.L("Leaving: hasta luego.", "Al irte: hasta luego.") }
    ];
    for (const goal of goals) {
      const box = c.el("div", "sk-row"); c.task.append(box);
      const p = c.el("p", "sk-big", c.L("Set the time to: ", "Pon la hora: ") + goal.name); p.style.flexBasis = "100%";
      const r = c.el("input", "sk-input"); r.type = "range"; r.min = 6; r.max = 23; r.value = env ? env.hour : 9; r.setAttribute("aria-label", c.L("Time of day", "Hora del día"));
      const t = c.el("span", "sk-chip", r.value + ":00");
      box.append(p, r, t);
      await new Promise(res => {
        const go = c.button(c.L("Greet at this time", "Saludar a esta hora"), true); box.append(go);
        r.oninput = () => { t.textContent = r.value + ":00"; setHour(S, +r.value); };
        go.onclick = () => { setHour(S, +r.value); if (goal.ok(+r.value)) { go.remove(); r.disabled = true; res(); } else c.pop(c.L("Not that time yet", "Todavía no es esa hora")); };
      });
      const q = c.el("div"); c.task.append(q);
      await c.ask({ es: goal.g.es, en: goal.g.en, prompt: c.L("What do you say?", "¿Qué dices?"), others: GREET.filter(x => x !== goal.g), hook: goal.hook }, q);
      c.speech("¡" + goal.g.es.charAt(0).toUpperCase() + goal.g.es.slice(1) + "!");
      baker && S.burst(2.2, 2.5, 0.5);
      await c.next(c.L("Next time of day", "Siguiente")); box.remove(); q.remove(); c.speech("");
    }
    c.log([c.L("Sun and greetings", "Sol y saludos"), c.L("Greeted at morning, afternoon and night", "Saludó mañana, tarde y noche")]);
  }

  async function who(c) {
    const S = c.stage; water(c); setHour(S, 11);
    c.title(c.L("Tú or usted?", "¿Tú o usted?"), c.L("Spanish has two words for “you”. Tú: friends, family, children. Usted: adults you don't know, and anyone you want to show respect.", "Tú: amigos, familia, niños. Usted: adultos desconocidos y personas a las que muestras respeto."));
    c.task.append(c.sayButtons("tú. usted."));
    if (S) S.cam.to([0, 3, 8.5], [0, 1.6, 0]);
    const folk = [
      ["Lucía", c.L("a classmate your age", "una compañera de tu edad"), "tú", "#ff9ecb", 1.35],
      [c.L("Señora Ruiz", "Señora Ruiz"), c.L("an elderly woman you don't know", "una señora mayor desconocida"), "usted", "#c9b4ff", 1.55],
      ["Pablo", c.L("your little cousin", "tu primo pequeño"), "tú", "#9ee6a8", 1.05],
      [c.L("Officer Gil", "Agente Gil"), c.L("a police officer", "un policía"), "usted", "#7fb2ff", 1.7],
      [c.L("Abuela Rosa", "Abuela Rosa"), c.L("your grandmother", "tu abuela"), "tú", "#ffd27f", 1.45],
      [c.L("Señor Vega", "Señor Vega"), c.L("your new head teacher", "tu nuevo director"), "usted", "#d9d9d9", 1.7]
    ];
    for (const [name, desc, form, tint, size] of folk) {
      let man = null;
      if (S) { man = S.person(-8, 0.8, { tint, scale: size, face: 0, parent: c.group }); man.walkTo(0, 0.8, 6); S.sign(name, { x: 0, y: 3.6, z: 0.8, w: 2.4, parent: c.group }); }
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es: form, en: form === "tú" ? c.L("friendly you", "informal") : c.L("polite you", "formal"), prompt: name + ": " + desc + ". " + c.L("Which “you”?", "¿Tú o usted?"), others: [form === "tú" ? P("usted", c.L("polite you", "formal")) : P("tú", c.L("friendly you", "informal"))], hook: c.L("Think: do you know them well? Are they an adult stranger?", "¿Le conoces bien? ¿Es un adulto desconocido?") }, box);
      const greet = form === "tú" ? "¡Hola! ¿Qué tal?" : "Buenos días. ¿Cómo está usted?";
      c.speech(greet); say(greet);
      await c.next(c.L("Next person", "Siguiente persona"));
      box.remove(); c.speech("");
      if (man) { man.walkTo(9, 0.8, 7).then(() => c.group.remove(man.root)); c.group.children.filter(o => o.isSprite).forEach(o => c.group.remove(o)); }
    }
    c.log([c.L("Tú or usted", "Tú o usted"), c.L("Chose the right “you” for six people", "Eligió para seis personas")]);
  }

  function flagMesh(S, f, x, y, parent) {
    const cv = document.createElement("canvas"); cv.width = 120; cv.height = 80; const g = cv.getContext("2d");
    f[2].forEach((col, i) => { g.fillStyle = col; const n = f[2].length; if (f[3] === "v") g.fillRect(i * 120 / n, 0, 120 / n + 1, 80); else g.fillRect(0, i * 80 / n, 120, 80 / n + 1); });
    const t = new S.THREE.CanvasTexture(cv); t.encoding = S.THREE.sRGBEncoding;
    const m = S.mesh(new S.THREE.BoxGeometry(1.25, 0.82, 0.08), new S.THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), x, y, -0.5, parent);
    S.sign(f[0], { x, y: y - 0.65, z: -0.4, w: 1.45, parent });
    return m;
  }

  async function where(c) {
    const S = c.stage; water(c); setHour(S, 17);
    c.title(c.L("Where are they from?", "¿De dónde son?"), c.L("Ask “¿De dónde eres?” and the answer starts “Soy de…”. Listen to each new friend and pin their flag.", "Se pregunta «¿De dónde eres?» y se responde «Soy de…». Escucha y señala su bandera."));
    const flags = {};
    if (S) {
      FLAGS.forEach((f, i) => {
        const x = (i % 5 - 2) * 1.75, y = i < 5 ? 3.9 : 2.3; flags[f[0]] = flagMesh(S, f, x, y, c.group);
        S.pick(flags[f[0]], () => { const b = [...c.task.querySelectorAll(".sk-opt .sk-btn")].find(n => n.firstChild.textContent === f[0]); b && !b.disabled && b.click(); });
      });
      S.cam.to([0, 3.3, 8.5], [0, 2.8, -0.5]);
    }
    const names = c.shuffle(["Diego", "Ana", "Sofía", "Mateo", "Camila", "Hugo"]);
    for (const [i, f] of c.shuffle(FLAGS).slice(0, 5).entries()) {
      const box = c.el("div"); c.task.append(box);
      const line = "Soy de " + f[0] + ".";
      const row = c.el("div", "sk-row"); row.append(c.el("span", "sk-big", names[i] + ": ¿?"), c.sayButtons(line)); box.append(row); say(line);
      await c.ask({ es: f[0], en: f[1], prompt: c.L("Which country did you hear?", "¿Qué país oíste?"), showEs: true, others: FLAGS.filter(x => x !== f).map(x => P(x[0], x[1])), hook: c.L("Play it again slowly.", "Escúchalo despacio.") }, box);
      row.firstChild.textContent = names[i] + ": " + line;
      if (S && flags[f[0]]) { S.burst(flags[f[0]].position.x, flags[f[0]].position.y, 0); flags[f[0]].position.z = 0; }
      await c.next(); box.remove();
    }
    c.clear();
    c.title(c.L("Your turn: ¿De dónde eres?", "Te toca: ¿De dónde eres?"), c.L("Choose your country (or type it), then say it aloud.", "Elige tu país (o escríbelo) y dilo en voz alta."));
    say("¿De dónde eres?");
    const row = c.el("div", "sk-row"); const sel = c.el("select", "sk-input"); sel.setAttribute("aria-label", c.L("Your country", "Tu país"));
    [c.L("Choose a country…", "Elige un país…"), ...OWN, c.L("Other (type it)", "Otro (escríbelo)")].forEach((n, i) => { const o = c.el("option", null, n); o.value = i ? n : ""; sel.append(o); });
    const other = c.el("input", "sk-input"); other.hidden = true; other.setAttribute("aria-label", c.L("Type your country", "Escribe tu país"));
    const go = c.button(c.L("Say it", "Decirlo"), true); row.append(sel, other, go); c.task.append(row);
    sel.onchange = () => { other.hidden = sel.selectedIndex !== sel.options.length - 1; };
    await new Promise(res => { go.onclick = () => { const v = (other.hidden ? sel.value : other.value).trim(); if (!v) return c.pop(c.L("Choose first", "Elige primero")); st.country = v; c.save(); row.remove(); res(); }; });
    c.recorder("Soy de " + st.country + ".");
    c.log([c.L("Where from", "De dónde"), c.L("Heard five countries; said own: ", "Oyó cinco países; el suyo: ") + st.country]);
    await c.next();
  }

  async function messages(c) {
    const S = c.stage; water(c);
    c.title(c.L("Plaza messenger (game)", "Mensajero de la plaza (juego)"), c.L("Carry messages across the square. Pick the right person, then greet them correctly. Take your time.", "Lleva mensajes por la plaza. Elige a la persona y salúdala bien. Sin prisa."));
    const start = c.button(c.L("Start delivering", "Empezar a repartir"), true); start.setAttribute("data-game-play", ""); c.task.append(start);
    await new Promise(res => { start.onclick = res; }); start.remove();
    const people = [
      { key: "lucia", es: "Lucía", desc: c.L("your classmate", "tu compañera"), tint: "#ff9ecb", x: -6, z: 0, size: 1.3 },
      { key: "ruiz", es: "Señora Ruiz", desc: c.L("the elderly florist", "la florista mayor"), tint: "#c9b4ff", x: -2.8, z: -2, size: 1.5 },
      { key: "pablo", es: "Pablo", desc: c.L("a small boy", "un niño pequeño"), tint: "#9ee6a8", x: 2.8, z: -2, size: 1.05 },
      { key: "vega", es: "Señor Vega", desc: c.L("the head teacher", "el director"), tint: "#7fb2ff", x: 6, z: 0, size: 1.65 }
    ];
    let me = null;
    if (S) {
      people.forEach(p => { const m = S.person(p.x, p.z, { tint: p.tint, scale: p.size, parent: c.group }); S.sign(p.es, { x: p.x, y: p.size * 1.9 + 0.4, z: p.z, w: 2, parent: c.group }); S.pick(m.root, () => { const b = [...c.task.querySelectorAll("button[data-who]")].find(n => n.dataset.who === p.key); b && b.click(); }); });
      me = S.person(0, 3, { tint: "#ffffff", scale: 1.25, face: Math.PI, parent: c.group });
      S.cam.to([0, 5.6, 11], [0, 1.2, -0.5]);
    }
    const jobs = [
      ["ruiz", 9, "Buenos días. ¿Cómo está usted?", L("Good morning. How are you? (polite)", "Saludo formal de mañana")], ["lucia", 16, "¡Hola! ¿Qué tal?", L("Hi! How's it going?", "Saludo informal")], ["vega", 21, "Buenas noches, señor Vega.", L("Good evening, Mr Vega.", "Saludo de noche al director")],
      ["pablo", 18, "Hola, Pablo. ¿Cómo estás?", L("Hi, Pablo. How are you?", "Saludo informal a Pablo")], ["ruiz", 17, "Buenas tardes, señora Ruiz.", L("Good afternoon, Mrs Ruiz.", "Saludo de tarde a la florista")], ["lucia", 21, "Hasta luego, Lucía.", L("See you later, Lucía.", "Despedida a Lucía")]
    ];
    const all = jobs.map(j => P(j[2], j[3]));
    let n = 0;
    for (const [key, hour, line, meaning] of c.shuffle(jobs)) {
      const p = people.find(x => x.key === key); setHour(S, hour);
      const box = c.el("div", "sk-task"); box.style.padding = "0"; c.task.append(box);
      box.append(c.el("p", "sk-big", c.L("Message ", "Mensaje ") + (++n) + "/" + jobs.length + c.L(": for ", ": para ") + p.desc + " · " + hour + ":00"));
      const row = c.el("div", "sk-row"); box.append(row);
      await new Promise(res => people.forEach(q => {
        const b = c.button(q.es); b.dataset.who = q.key; row.append(b);
        b.onclick = () => { if (q !== p) { b.dataset.ok = "0"; c.pop(c.L("That is ", "Es ") + q.desc); return; } b.dataset.ok = "1"; row.querySelectorAll("button").forEach(x => x.disabled = true); res(); };
      }));
      if (me) await me.walkTo(p.x, p.z + 1.4, 8);
      await c.ask({ es: line, en: meaning, prompt: c.L("Deliver it: greet them.", "Entrégalo: salúdale."), others: c.shuffle(all.filter(a => a.es !== line)), hook: c.L("Check the time and whether it is tú or usted.", "Mira la hora y si es tú o usted.") }, box);
      c.speech(line); S && S.burst(p.x, 2.6, p.z);
      await c.next(n < jobs.length ? c.L("Next message", "Siguiente mensaje") : c.L("Finish the round", "Terminar")); box.remove(); c.speech("");
    }
    setHour(S, 19);
    c.log([c.L("Plaza messenger", "Mensajero"), c.L("Delivered six messages", "Entregó seis mensajes")]);
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "sun", name: L("Sun and greetings", "Sol y saludos"), run: sun },
      { id: "who", name: L("Tú or usted", "Tú o usted"), run: who },
      { id: "where", name: L("Where from?", "¿De dónde?"), run: where },
      { id: "messages", name: L("Messenger game", "Mensajero"), run: messages }
    ]
  });
}
