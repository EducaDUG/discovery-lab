/* The Blue House Gate (Unit 2 bridge): revisit greetings and introductions, then meet the colours in Mexico City. */
import { createLab, getL, say, useVoice } from "../../../../../../engine/spanish/kit.js?v=6";
import { street, walker, COLOURS, hex } from "../../../../../../engine/spanish/mexico.js?v=2";
import { sfx } from "../../../../../../engine/game/audio.js?v=22";

export async function simulation(host, api) {
  useVoice("audio-mx");
  const L = getL(api.lang), st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };
  const P = (es, en) => ({ es, en });
  const EN = { rojo: L("red", "color de un tomate"), azul: L("blue", "color del cielo"), amarillo: L("yellow", "color de un plátano"), verde: L("green", "color de una hoja"), naranja: L("orange", "color de una zanahoria"), morado: L("purple", "color de una uva"), rosa: L("pink", "color de un flamenco"), blanco: L("white", "color de la leche"), negro: L("black", "color de la noche"), "café": L("brown", "color del chocolate") };
  const C = COLOURS.map(c => P(c[0], EN[c[0]]));
  const WORDS = [P("hola", L("hello", "saludo")), P("buenas tardes", L("good afternoon", "saludo de la tarde")), P("me llamo…", L("my name is…", "digo mi nombre")), P("soy de…", L("I am from…", "digo mi origen")), P("gracias", L("thank you", "agradecer")), ...C];

  const intro = S => { street(S, { blueHouse: true }); S.cam.to([0, 3.7, 9], [0, 1.7, -4]); };
  const step = async c => { const b = c.el("div"); c.task.append(b); return b; };

  async function gate(c) {
    const S = c.stage;
    c.title(c.L("Get past the gate", "Pasa la puerta"), c.L("You are in Mexico City, outside the blue house. Walk to the intercom and use the Spanish you know from Unit 1. New here? Every answer has audio.", "Estás en Ciudad de México, ante la casa azul. Ve al interfono y usa tu español de la unidad 1."));
    const w = walker(c, [{ id: "bell", x: -6, z: -20, label: c.L("Intercom", "Interfono"), colour: "#ffd23f" }], { start: [0, 2] });
    await w.at(["bell"]);
    if (S) { S.blueHouse.open(false); S.person(-7.6, -18.3, { tint: "#ffcf9e", scale: 1.45, face: 1.2, parent: c.group }); }
    const turns = [
      ["¡Buenas tardes!", c.L("The guide greets you. It is afternoon. Greet back.", "La guía saluda. Es por la tarde. Contesta."), { es: "buenas tardes", en: c.L("good afternoon", "saludo de la tarde"), others: [P("buenas noches", "good night"), P("adiós", "goodbye"), P("gracias", "thank you")] }],
      ["¿Cómo te llamas?", c.L("Say your name.", "Di tu nombre."), "name"],
      ["¿De dónde eres?", c.L("You are visiting from the United States. Answer.", "Visitas desde Estados Unidos. Contesta."), { es: "soy de Estados Unidos", en: c.L("I am from the United States", "digo mi origen"), others: [P("me llamo Estados Unidos", "my name is United States"), P("hola de Estados Unidos", "hello from the US"), P("adiós Estados Unidos", "goodbye US")] }],
      ["¡Pásale! Bienvenidos a la casa azul.", c.L("She lets you in. Thank her.", "Te deja pasar. Dale las gracias."), { es: "gracias", en: c.L("thank you", "agradecer"), others: [P("adiós", "goodbye"), P("no", "no"), P("hola", "hello")] }]
    ];
    for (const [line, help, item] of turns) {
      c.speech(line); say(line);
      const box = await step(c);
      if (item === "name") {
        box.append(c.el("p", "sk-big", help));
        const row = c.el("div", "sk-row"), inp = c.el("input", "sk-input"), ok = c.button(c.L("That's me", "Soy yo"), true);
        inp.maxLength = 14; inp.value = st.name || ""; inp.placeholder = c.L("Your first name", "Tu nombre"); inp.setAttribute("aria-label", inp.placeholder);
        row.append(inp, ok); box.append(row);
        await new Promise(res => { ok.onclick = () => { if (inp.value.trim().length < 2) return c.pop(c.L("Type your name", "Escribe tu nombre")); st.name = inp.value.trim(); c.save(); row.remove(); res(); }; });
        c.recorder("Me llamo " + st.name + ".", box);
      } else await c.ask(Object.assign({ prompt: help }, item), box);
      await c.next(); box.remove(); c.speech("");
    }
    if (S) { S.blueHouse.open(true); S.burst(-7, 2.5, -20); }
    c.log([c.L("Gate", "Puerta"), c.L("Introduced themself in Spanish", "Se presentó en español")]);
  }

  async function pots(c) {
    const S = c.stage;
    c.title(c.L("The paint market", "El mercado de pinturas"), c.L("Walk to a paint pot to hear its colour. Visit at least six, then help the painter.", "Camina hasta un bote para oír su color. Visita al menos seis y ayuda al pintor."));
    const spots = COLOURS.map(([name, col], i) => ({ id: name, x: i % 2 ? 4.2 : -4.2, z: -1 - Math.floor(i / 2) * 5, label: name, colour: col, signW: 1.8, signY: 2.2 }));
    if (S) spots.forEach(s => { S.cyl(0.55, 0.45, 0.9, S.mat("#d9d4c7", { metalness: 0.6, roughness: 0.3 }), s.x, 0.45, s.z, c.group); S.cyl(0.5, 0.5, 0.08, S.mat(s.colour, { roughness: 0.15 }), s.x, 0.92, s.z, c.group); });
    const w = walker(c, spots, { start: [0, 3] });
    const seen = new Set(), count = c.el("p", "sk-fb", "0 / 6"); c.task.append(count);
    while (seen.size < 6) {
      const s = await w.at(spots.filter(x => !seen.has(x.id)).map(x => x.id));
      seen.add(s.id); say(s.id); c.speech(s.id + " = " + EN[s.id]); count.textContent = seen.size + " / 6  ·  " + [...seen].join(", ");
      S && S.burst(s.x, 1.6, s.z, [s.colour]);
    }
    await c.next(c.L("Help the painter", "Ayuda al pintor"));
    c.clear(); c.speech("");
    const things = [["el cielo", c.L("the sky", "arriba, de día"), "azul"], ["la hoja", c.L("the leaf", "en un árbol"), "verde"], ["la leche", c.L("milk", "en un vaso"), "blanco"], ["el chocolate", c.L("chocolate", "dulce"), "café"], ["la zanahoria", c.L("the carrot", "de un huerto"), "naranja"]];
    for (const [thing, meaning, col] of things) {
      const box = await step(c);
      const blob = S && S.ball(0.9, S.mat("#bdbdbd"), 0, 2.2, (w.pos() ? w.pos().z : 0) - 3.5, c.group);
      await c.ask({ es: col, en: EN[col], prompt: "¿De qué color es " + thing + "? (" + meaning + ")", others: C.filter(x => x.es !== col), hook: c.L("Picture it. Then listen to each colour.", "Imagínalo y escucha cada color.") }, box);
      if (blob) { blob.material.color.copy(S.C(hex(col))); S.burst(blob.position.x, 2.2, blob.position.z, [hex(col)]); }
      await c.next(); box.remove(); if (blob) c.group.remove(blob);
    }
    c.log([c.L("Paint market", "Mercado"), c.L("Heard ", "Oyó ") + seen.size + c.L(" colours and named five", " colores y dijo cinco")]);
  }

  async function balloons(c) {
    const S = c.stage;
    c.title(c.L("Balloon chase (game)", "Caza de globos (juego)"), c.L("A voice calls a colour. Run through the street and catch that balloon. Ten catches. No clock: take your time.", "Una voz dice un color. Corre por la calle y atrapa ese globo. Diez. Sin reloj."));
    const go = c.button(c.L("Start the chase", "Empezar"), true); go.setAttribute("data-game-play", ""); c.task.append(go);
    await new Promise(res => { go.onclick = res; }); go.remove();
    const head = c.el("p", "sk-big"), again = c.el("div", "sk-row"); c.task.append(head, again);
    const spots = [], w = walker(c, spots, { start: [0, 3] });
    let order = c.shuffle(COLOURS.map(x => x[0])), streak = 0, best = 0;
    for (let n = 0; n < 10; n++) {
      const target = order[n % order.length];
      const set = c.shuffle([target, ...c.shuffle(COLOURS.map(x => x[0]).filter(x => x !== target)).slice(0, 3)]);
      const base = (w.pos() && w.pos().z > -24) ? w.pos().z - 9 : -2;
      const made = set.map((name, i) => {
        const x = [-4.8, -1.6, 1.6, 4.8][i], z = base - (i % 2) * 2;
        const s = { id: "b" + n + name, name, x, z, label: !S || c.st.level <= 2 ? EN[name] : c.L("balloon ", "globo ") + (i + 1), colour: hex(name), signW: 1.4, signY: 3.6, r: 1.1 };
        w.add(s);
        if (S) {
          const g = new S.THREE.Group(); g.position.set(x, 0, z); c.group.add(g);
          const b = S.ball(0.72, S.mat(hex(name), { roughness: 0.18, metalness: 0.15 }), 0, 2.2, 0, g); b.scale.y = 1.2;
          S.box(0.02, 1.4, 0.02, S.mat("#444444"), 0, 0.8, 0, g);
          s.marks.push(g); s.marks[1].visible = false; c.stage.onFrame((dt, t) => { g.position.y = Math.sin(t * 2 + i) * 0.18; });
        }
        return s;
      });
      head.textContent = (n + 1) + " / 10  ·  " + c.L("Listen and catch!", "¡Escucha y atrapa!"); again.textContent = ""; again.append(c.sayButtons(target)); say(target);
      let open = made.map(m => m.id), clean = true;
      for (;;) {
        const s = await w.at(open);
        if (s.name === target) break;
        clean = false; open = open.filter(id => id !== s.id); w.hide(s.id); sfx.play && sfx.play("bonk");
        c.speech(c.L("That was ", "Eso era ") + s.name + " (" + EN[s.name] + "). " + c.L("Find ", "Busca ") + target + "."); say(s.name);
      }
      streak = clean ? streak + 1 : 0; best = Math.max(best, streak);
      c.speech("¡" + target + "! = " + EN[target] + (streak > 2 ? "  · " + streak + c.L(" in a row", " seguidos") : ""));
      S && S.burst(made.find(m => m.name === target).x, 2.4, made.find(m => m.name === target).z, [hex(target), "#ffffff"]);
      made.forEach(m => w.hide(m.id));
    }
    head.textContent = c.L("Caught ten! Best streak: ", "¡Diez atrapados! Mejor racha: ") + best;
    c.log([c.L("Balloon chase", "Globos"), c.L("Caught ten colours by ear; best streak ", "Atrapó diez colores; racha ") + best]);
  }

  async function paint(c) {
    const S = c.stage;
    c.title(c.L("Repaint the blue house", "Pinta la casa azul"), c.L("The family left voice notes. Listen, choose the colour they ask for, and watch the house change.", "La familia dejó mensajes. Escucha, elige el color y mira la casa."));
    if (S) { S.blueHouse.open(false); S.cam.to([1, 4.4, -8], [-10, 2.2, -20]); }
    const jobs = [["door", "La puerta es amarilla.", "amarillo", c.L("the door", "la puerta")], ["trim", "El techo es blanco.", "blanco", c.L("the roof edge", "el borde del techo")], ["frame", "Las ventanas son rojas.", "rojo", c.L("the window frames", "las ventanas")], ["wall", "La casa es azul.", "azul", c.L("the walls", "las paredes")]];
    if (S) { S.blueHouse.paint("wall", "blanco"); S.blueHouse.paint("door", "café"); }
    for (const [part, line, col, what] of jobs) {
      const box = await step(c);
      box.append(c.el("p", "sk-big", c.L("Voice note about ", "Mensaje sobre ") + what));
      const row = c.el("div", "sk-row"); row.append(c.sayButtons(line)); box.append(row); say(line);
      await c.ask({ es: col, en: EN[col], prompt: c.L("Which colour did they say?", "¿Qué color dijeron?"), showEs: true, others: C.filter(x => x.es !== col), hook: c.L("Play it slowly and listen for the last word.", "Escúchalo despacio: la última palabra.") }, box);
      box.prepend(c.el("p", "sk-fb", line));
      if (S) { S.blueHouse.paint(part, col); S.burst(-8, 3, -20, [hex(col), "#ffffff"]); }
      await c.next(); box.remove();
    }
    if (S) S.blueHouse.open(true);
    c.log([c.L("Repaint", "Pintar"), c.L("Followed four colour messages", "Siguió cuatro mensajes")]);
    c.recorder("La casa azul es muy bonita.");
    await c.next(c.L("Finish", "Terminar"));
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "gate", name: L("The gate", "La puerta"), run: gate },
      { id: "pots", name: L("Paint market", "Mercado"), run: pots },
      { id: "balloons", name: L("Balloon chase", "Globos"), run: balloons },
      { id: "paint", name: L("Repaint", "Pintar"), run: paint }
    ]
  });
}
