/* The Paint Studio (Unit 2 practice A): el/la, plurals, un/una, necesito and quiero, then paint a mural. */
import { createLab, getL, say, useVoice } from "../../../../../../engine/spanish/kit.js?v=4";
import { street, walker, hex } from "../../../../../../engine/spanish/mexico.js?v=1";
import { sfx } from "../../../../../../engine/game/audio.js?v=22";

export async function simulation(host, api) {
  useVoice("audio-mx");
  const L = getL(api.lang), st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };
  const P = (es, en) => ({ es, en });
  /* noun, article, meaning, plural */
  const N = [
    ["libro", "el", L("book", "para leer"), "libros"], ["mesa", "la", L("table", "para apoyar cosas"), "mesas"], ["pincel", "el", L("paintbrush", "para pintar"), "pinceles"],
    ["silla", "la", L("chair", "para sentarse"), "sillas"], ["cuadro", "el", L("painting, picture", "en la pared"), "cuadros"], ["pintura", "la", L("paint", "lo que se pone en el pincel"), "pinturas"],
    ["cuaderno", "el", L("notebook", "para escribir"), "cuadernos"], ["ventana", "la", L("window", "para mirar fuera"), "ventanas"], ["papel", "el", L("paper", "hojas"), "papeles"], ["flor", "la", L("flower", "crece en una maceta"), "flores"]
  ];
  const noun = n => N.find(x => x[0] === n);
  const WORDS = [...N.map(n => P(n[1] + " " + n[0], n[2])), P("un", L("a, one (masculine)", "masculino")), P("una", L("a, one (feminine)", "femenino")), P("los", L("the (plural, masculine)", "plural masculino")), P("las", L("the (plural, feminine)", "plural femenino")), P("necesito", L("I need", "me hace falta")), P("quiero", L("I want", "deseo"))];

  const intro = S => { street(S); S.cam.to([0, 3.7, 9], [0, 1.7, -4]); };
  const step = c => { const b = c.el("div"); c.task.append(b); return b; };

  /* a small 3D prop for each noun */
  function prop(S, name, parent, x = 0, y = 0, z = 0, colour) {
    const g = new S.THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const wood = S.mat("#9c6a3c"), m = h => S.mat(colour || h);
    if (name === "libro" || name === "cuaderno") { S.box(0.75, 0.18, 0.95, m(name === "libro" ? "#c0392b" : "#1f5fd1"), 0, 0.12, 0, g); S.box(0.68, 0.12, 0.9, S.mat("#f8f4e8"), 0.05, 0.12, 0, g); if (name === "cuaderno") for (let i = -3; i <= 3; i++) S.cyl(0.04, 0.04, 0.3, S.mat("#888888", { metalness: 0.8 }), -0.36, 0.14, i * 0.12, g); }
    else if (name === "mesa") { S.box(1.5, 0.12, 0.9, wood, 0, 0.85, 0, g); for (const a of [-0.62, 0.62]) for (const b of [-0.34, 0.34]) S.box(0.1, 0.82, 0.1, wood, a, 0.42, b, g); }
    else if (name === "silla") { S.box(0.7, 0.1, 0.7, wood, 0, 0.6, 0, g); S.box(0.7, 0.8, 0.1, wood, 0, 1.03, -0.3, g); for (const a of [-0.28, 0.28]) for (const b of [-0.28, 0.28]) S.box(0.09, 0.56, 0.09, wood, a, 0.29, b, g); }
    else if (name === "pincel") { const h = S.cyl(0.06, 0.08, 1.3, wood, 0, 0.75, 0, g); h.rotation.z = 0.5; S.cyl(0.11, 0.08, 0.22, S.mat("#c9ccd4", { metalness: 0.9, roughness: 0.2 }), -0.36, 1.4, 0, g).rotation.z = 0.5; S.cyl(0.02, 0.13, 0.32, m("#d7263d"), -0.49, 1.63, 0, g).rotation.z = 0.5; }
    else if (name === "cuadro") { S.box(1.2, 0.95, 0.08, S.mat("#c9a14a", { metalness: 0.5 }), 0, 0.9, 0, g); S.box(1, 0.76, 0.1, m("#4ea8de"), 0, 0.9, 0.01, g); S.ball(0.16, S.mat("#ffd23f"), 0.2, 1.02, 0.08, g); S.box(0.9, 0.2, 0.02, S.mat("#2a9d4b"), 0, 0.62, 0.07, g); }
    else if (name === "pintura") { S.cyl(0.36, 0.3, 0.6, S.mat("#d9d4c7", { metalness: 0.6, roughness: 0.3 }), 0, 0.32, 0, g); S.cyl(0.33, 0.33, 0.06, m("#d7263d"), 0, 0.63, 0, g); }
    else if (name === "ventana") { S.box(1, 1.1, 0.1, S.mat("#f4ead6"), 0, 0.85, 0, g); S.box(0.82, 0.92, 0.12, S.mat("#8fd0ff", { roughness: 0.1, metalness: 0.4 }), 0, 0.85, 0, g); S.box(0.06, 0.95, 0.14, S.mat("#f4ead6"), 0, 0.85, 0, g); S.box(0.85, 0.06, 0.14, S.mat("#f4ead6"), 0, 0.85, 0, g); }
    else if (name === "papel") for (let i = 0; i < 5; i++) S.box(0.7, 0.025, 0.95, S.mat("#fdfbf4"), i * 0.015, 0.05 + i * 0.03, -i * 0.015, g).rotation.y = i * 0.07;
    else { S.cyl(0.24, 0.17, 0.34, S.mat("#c1643b"), 0, 0.18, 0, g); S.cyl(0.03, 0.03, 0.7, S.mat("#3f8f4a"), 0, 0.68, 0, g); for (let i = 0; i < 6; i++) S.ball(0.14, m("#d7263d"), Math.cos(i) * 0.17, 1.05 + Math.sin(i) * 0.17, 0, g); S.ball(0.11, S.mat("#ffd23f"), 0, 1.05, 0.08, g); }
    return g;
  }

  async function workshops(c) {
    const S = c.stage;
    c.title(c.L("Two workshops: el and la", "Dos talleres: el y la"), c.L("In Spanish every noun is masculine (el) or feminine (la). Most words ending in -o are el, most ending in -a are la. Walk to an object to pick it up, then carry it to its workshop.", "Todo sustantivo es masculino (el) o femenino (la). Casi todos los que acaban en -o son el y en -a son la. Recoge cada objeto y llévalo a su taller."));
    const doors = [{ id: "el", x: -5, z: -6, label: "EL", colour: "#4ea8de" }, { id: "la", x: 5, z: -6, label: "LA", colour: "#ff6fae" }];
    const things = c.shuffle(["libro", "mesa", "silla", "cuadro", "cuaderno", "ventana"]);
    const w = walker(c, doors, { start: [0, 3] });
    if (S) doors.forEach(d => { S.box(3, 0.9, 1.2, S.mat("#9c6a3c"), d.x, 0.45, d.z - 1.6, c.group); S.box(3.4, 0.2, 1.6, S.mat(d.colour), d.x, 2.6, d.z - 1.8, c.group); });
    const info = c.el("p", "sk-big"), fb = c.el("p", "sk-fb"); c.task.append(info, fb);
    const placed = { el: 0, la: 0 };
    for (const name of things) {
      const [, art, meaning] = noun(name);
      const spot = { id: "obj-" + name, x: 0, z: -1.5, label: name, signY: 2.4 }; w.add(spot);
      const g = S && prop(S, name, c.group, 0, 0.05, -1.5);
      info.textContent = c.L("Pick up: ", "Recoge: ") + name + " (" + meaning + ")";
      await w.at([spot.id]); w.hide(spot.id); say(name);
      info.textContent = name + c.L(": which workshop?", ": ¿qué taller?");
      if (g) { const me = w.pos(); g.userData.follow = true; S.onFrame(() => { if (g.userData.follow) g.position.set(me.x + 0.9, 0.9, me.z - 0.3); }); }
      let open = ["el", "la"];
      for (;;) {
        const d = await w.at(open);
        if (d.id === art) break;
        sfx.play && sfx.play("bonk"); fb.dataset.kind = "no"; open = [art];
        fb.textContent = name + c.L(" ends in ", " acaba en ") + "-" + name.slice(-1) + c.L(". Take it to the other workshop.", ". Llévalo al otro taller.");
      }
      fb.dataset.kind = "ok"; fb.textContent = art + " " + name + " = " + meaning; say(art + " " + name);
      if (g) { g.userData.follow = false; const i = placed[art]++; g.position.set(noun(name)[1] === "el" ? -6 + i : 4 + i, 0.95, -7.6); g.scale.setScalar(0.75); S.burst(g.position.x, 2, -7.6); }
    }
    info.textContent = c.L("All sorted!", "¡Todo en su sitio!");
    c.log([c.L("El and la", "El y la"), c.L("Sorted six objects by gender", "Clasificó seis objetos")]);
    await c.next();
  }

  async function copier(c) {
    const S = c.stage;
    c.title(c.L("The copy machine: plurals", "La copiadora: plurales"), c.L("Pull the lever and one becomes many. Add -s after a vowel, -es after a consonant. El becomes los, la becomes las.", "Tira de la palanca. Añade -s tras vocal y -es tras consonante. El pasa a los y la a las."));
    if (S) { S.cam.to([0, 3.6, 7.5], [0, 1.4, -1]); S.box(1.6, 2.2, 1.4, S.mat("#7b3fb3", { metalness: 0.4, roughness: 0.3 }), -4, 1.1, -1.5, c.group); S.ball(0.3, S.mat("#ffd23f", { emissive: S.C("#a67a00") }), -4, 2.5, -1.5, c.group); }
    for (const name of ["libro", "pincel", "mesa", "flor", "silla"]) {
      const [, art, meaning, plural] = noun(name), box = step(c), pl = (art === "el" ? "los " : "las ") + plural;
      const made = [S && prop(S, name, c.group, -1.6, 0.05, -1)];
      box.append(c.el("p", "sk-big", art + " " + name + " (" + meaning + ")"));
      const lever = c.button(c.L("Pull the lever", "Tirar de la palanca"), true); box.append(lever); say(art + " " + name);
      await new Promise(res => { lever.onclick = res; }); lever.remove(); sfx.play && sfx.play("win");
      if (S) for (let i = 1; i < 4; i++) { made.push(prop(S, name, c.group, -1.6 + i * 1.5, 0.05, -1)); S.burst(-1.6 + i * 1.5, 1.6, -1, ["#7b3fb3", "#ffd23f"]); }
      const others = [(art === "el" ? "las " : "los ") + plural, art + " " + plural, (art === "el" ? "los " : "las ") + name + (/[aeiou]$/.test(name) ? "es" : "s")];
      await c.ask({ es: pl, en: c.L("the ", "en plural: ") + meaning + c.L(" (many)", ""), prompt: c.L("Now there are many. What do you say?", "Ahora hay muchos. ¿Qué dices?"), others: others.map(o => P(o, c.L("not quite", "casi"))), hook: c.L("Change both the article and the noun.", "Cambian el artículo y el nombre.") }, box);
      await c.next(); box.remove(); made.forEach(m => m && c.group.remove(m));
    }
    c.log([c.L("Plurals", "Plurales"), c.L("Made five plurals", "Hizo cinco plurales")]);
  }

  async function shop(c) {
    const S = c.stage;
    c.title(c.L("The art shop", "La tienda de arte"), c.L("Ask with necesito (I need) or quiero (I want). Un and una mean “a”. Walk to the shopkeeper first.", "Pide con necesito o quiero. Un y una. Primero acércate al tendero."));
    const w = walker(c, [{ id: "shop", x: 4, z: -7, label: c.L("Shopkeeper", "Tendero"), colour: "#2a9d4b" }], { start: [0, 2] });
    if (S) { S.box(3.6, 1, 1, S.mat("#9c6a3c"), 4, 0.5, -9, c.group); S.person(4, -9.9, { tint: "#ffd27f", scale: 1.5, face: 0, parent: c.group }); for (let i = 0; i < 6; i++) S.box(0.5, 0.08, 1.5, S.mat(i % 2 ? "#d7263d" : "#ffffff"), 2.7 + i * 0.52, 3.3, -9.2, c.group); }
    await w.at(["shop"]);
    const orders = [
      ["pincel", c.L("You NEED a paintbrush, any one.", "Necesitas un pincel, cualquiera. ¡Pídelo!"), "necesito un pincel", ["necesito una pincel", "quiero el pincel", "necesitas un pincel"]],
      ["pintura", c.L("You WANT the red paint, that exact one.", "Quieres la pintura roja, exactamente esa. ¡Pídela!"), "quiero la pintura roja", ["quiero una pintura rojo", "necesito el pintura roja", "quieres la pintura roja"]],
      ["cuaderno", c.L("You WANT a notebook, any one.", "Quieres un cuaderno, cualquiera. ¡Pídelo!"), "quiero un cuaderno", ["quiero una cuaderno", "necesito el cuaderno", "quieres un cuaderno"]],
      ["silla", c.L("You NEED some chairs.", "Necesitas unas sillas. ¡Pídelas!"), "necesito unas sillas", ["necesito unos sillas", "quiero las silla", "necesitas una sillas"]]
    ];
    let i = 0;
    for (const [thing, help, es, others] of orders) {
      const q = i % 2 ? "¿Qué quieres?" : "¿Qué necesitas?"; c.speech(q); say(q);
      const box = step(c);
      await c.ask({ es, en: help, prompt: help, accept: [es.replace(/^(quiero|necesito) /, "yo $1 ")], others: others.map(o => P(o, c.L("not quite", "casi"))), hook: c.L("Necesito = I need, quiero = I want. Match un or una to the noun.", "Necesito o quiero. Un o una según el nombre.") }, box);
      if (S) { const g = prop(S, thing, c.group, 4, 1.05, -8.6, thing === "pintura" ? "#d7263d" : null); const to = i++; let t = 0; S.onFrame(dt => { if (t < 1) { t = Math.min(1, t + dt); g.position.set(4 + (-2.5 + to * 0.9 - 4) * t, 1.05 + Math.sin(t * 3.14) * 2 - t, -8.6 + 3 * t); } }); S.burst(4, 2.2, -8.6); } else i++;
      await c.next(); box.remove(); c.speech("");
    }
    c.log([c.L("Art shop", "Tienda"), c.L("Asked with necesito and quiero", "Pidió con necesito y quiero")]);
    c.recorder("Necesito un pincel, por favor.");
    await c.next();
  }

  async function mural(c) {
    const S = c.stage;
    c.title(c.L("Paint the mural (game)", "Pinta el mural (juego)"), c.L("The wall is grey. Each order you understand paints a piece of it. Finish all six to wake the street.", "El muro está gris. Cada pedido pinta una parte. Completa los seis."));
    const go = c.button(c.L("Start painting", "Empezar a pintar"), true); go.setAttribute("data-game-play", ""); c.task.append(go);
    await new Promise(res => { go.onclick = res; }); go.remove();
    const grey = () => S.mat("#8d8a92");
    const pieces = [];
    if (S) {
      S.cam.to([0, 3.6, 7], [0, 3, -6]);
      S.box(11, 5.6, 0.4, S.mat("#d9d6de"), 0, 2.8, -6.4, c.group);
      const add = (geo, x, y, z) => S.mesh(geo, grey(), x, y, z, c.group), T = S.THREE;
      const set = f => { const list = f(); pieces.push(list); };
      set(() => [add(new T.BoxGeometry(11, 2, 0.06), 0, 4.55, -6.15)]);
      set(() => [add(new T.SphereGeometry(0.75, 24, 18), 3.6, 4.6, -6.05), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const r = add(new T.BoxGeometry(0.12, 0.6, 0.08), 3.6 + Math.sin(i * 0.785) * 1.15, 4.6 + Math.cos(i * 0.785) * 1.15, -6.08); r.rotation.z = -i * 0.785; return r; })]);
      set(() => [add(new T.ConeGeometry(2.6, 3, 4), -2.6, 2.3, -6.25), add(new T.ConeGeometry(2, 2.3, 4), 0.2, 1.95, -6.2)]);
      set(() => [add(new T.BoxGeometry(11, 0.9, 0.1), 0, 0.45, -6.12)]);
      set(() => [-4.4, -3.3, -2.2, 2.2, 3.3, 4.4].map(x => add(new T.SphereGeometry(0.33, 16, 12), x, 1.25, -5.95)));
      set(() => [add(new T.BoxGeometry(1.5, 1.3, 0.1), 2.6, 1.55, -6.05), add(new T.ConeGeometry(1.2, 0.8, 4), 2.6, 2.6, -6.05)]);
    }
    const orders = [
      ["El cielo es azul.", "azul", c.L("the sky", "el cielo")], ["El sol es amarillo.", "amarillo", c.L("the sun", "el sol")], ["Las montañas son moradas.", "morado", c.L("the mountains", "las montañas")],
      ["El campo es verde.", "verde", c.L("the field", "el campo")], ["Las flores son rojas.", "rojo", c.L("the flowers", "las flores")], ["La casa es naranja.", "naranja", c.L("the house", "la casa")]
    ];
    const names = ["azul", "amarillo", "morado", "verde", "rojo", "naranja", "rosa", "negro"];
    const EN = { azul: L("blue", "color del cielo"), amarillo: L("yellow", "color del sol"), morado: L("purple", "color de la uva"), verde: L("green", "color de la hoja"), rojo: L("red", "color del tomate"), naranja: L("orange", "color de la zanahoria"), rosa: L("pink", "color del flamenco"), negro: L("black", "color de la noche") };
    let n = 0;
    for (const [line, col, what] of orders) {
      const box = step(c);
      box.append(c.el("p", "sk-big", (n + 1) + " / 6  ·  " + c.L("Listen, then paint ", "Escucha y pinta ") + what));
      const row = c.el("div", "sk-row"); row.append(c.sayButtons(line)); box.append(row); say(line);
      await c.ask({ es: col, en: EN[col], showEs: true, prompt: c.L("Which paint?", "¿Qué pintura?"), others: names.filter(x => x !== col).map(x => P(x, EN[x])), hook: c.L("Listen to the last word. Its ending may change: roja, rojas.", "Escucha la última palabra; la terminación cambia: roja, rojas.") }, box);
      if (S) { pieces[n].forEach(m => m.material.color.copy(S.C(hex(col)))); S.burst(pieces[n][0].position.x, pieces[n][0].position.y, -5, [hex(col), "#ffffff"]); }
      box.prepend(c.el("p", "sk-fb", line)); n++;
      await c.next(n < 6 ? c.L("Next order", "Siguiente") : c.L("Unveil the mural", "Descubrir el mural")); box.remove();
    }
    c.speech("¡Qué bonito!"); say("¡Qué bonito!");
    if (S) for (const x of [-4, 0, 4]) S.burst(x, 4, -4);
    c.log([c.L("Mural", "Mural"), c.L("Painted six parts from spoken orders", "Pintó seis partes de oído")]);
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "workshops", name: L("El or la", "El o la"), run: workshops },
      { id: "copier", name: L("Plurals", "Plurales"), run: copier },
      { id: "shop", name: L("Art shop", "Tienda"), run: shop },
      { id: "mural", name: L("Mural game", "Mural"), run: mural }
    ]
  });
}
