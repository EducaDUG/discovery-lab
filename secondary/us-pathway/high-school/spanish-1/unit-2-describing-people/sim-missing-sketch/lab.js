/* Mission: Who took the sketch? The Unit 2 full Lab: read, question witnesses, describe the suspect. */
import { createLab, getL, say, sayButtons, injectCSS, h, useVoice } from "../../../../../../engine/spanish/kit.js?v=7";
import { street, walker, hex } from "../../../../../../engine/spanish/mexico.js?v=2";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=22";

useVoice("audio-mx");
const lang = () => { try { return localStorage.getItem("dl-lang") === "es" ? "es" : "en"; } catch { return "en"; } };
const P = (es, en) => ({ es, en });
const CLUE = "Ella es alta. Su sombrero es verde.";

export function orient(host) {
  injectCSS();
  const L = getL(lang());
  const WORDS = [["¿cómo es?", L("what is he or she like?", "pide una descripción")], ["¿quién es?", L("who is it?", "pide un nombre")], ["él es / ella es", L("he is / she is", "describe a alguien")], ["alto / alta", L("tall", "de gran estatura")], ["bajo / baja", L("short", "de poca estatura")],
    ["joven", L("young", "de poca edad")], ["mayor", L("older", "de más edad")], ["simpático / simpática", L("friendly", "agradable")], ["su sombrero", L("his or her hat", "de él o de ella")], ["su mochila", L("his or her backpack", "se lleva en la espalda")],
    ["rojo, azul, verde", L("red, blue, green", "colores")], ["el cuadro", L("the painting", "en la pared")], ["el dibujo", L("the drawing, sketch", "hecho con lápiz")], ["la pintora", L("the painter (woman)", "mujer que pinta")], ["el lunes", L("on Monday", "primer día")], ["hace sol", L("it is sunny", "brilla el sol")]];
  const box = h("div", "sk"); box.style.padding = ".8rem";
  box.append(h("p", "sk-big", L("A clue arrives. Listen first.", "Llega una pista. Primero escucha.")), sayButtons(CLUE, L));
  box.append(h("p", "sk-mute", L("New here? These are all the words you need. Listen and say them aloud.", "¿Eres nuevo? Estas son todas las palabras. Escucha y repite.")));
  const grid = h("div", "sk-words");
  WORDS.forEach(([es, en]) => { const c = h("div", "sk-word"), t = h("span"); t.append(h("b", null, es), h("small", null, en)); c.append(t, sayButtons(es, L)); grid.append(c); });
  box.append(grid); host.append(box);
}

export async function investigate(host, sim) {
  const L = getL(lang());
  sim.state.lab = sim.state.lab || {};
  const st = sim.state.lab;
  const wrap = h("div"), bonus = h("div"); host.textContent = ""; host.append(wrap, bonus);
  const intro = S => { street(S, { blueHouse: true }); S.cam.to([0, 3.7, 9], [0, 1.7, -4]); };
  const rec = (task, said, r) => { if (!sim.trials.some(t => t.task === task && t.said === said)) sim.recordTrial({ task, said, tries: r.firstTry ? "1" : "2+" }); };
  const step = c => { const b = c.el("div"); c.task.append(b); return b; };

  async function museum(c) {
    const S = c.stage;
    c.title(c.L("Read before you search", "Lee antes de buscar"), c.L("A school exhibition in a blue house in Coyoacán, Mexico City, honours the painter Frida Kahlo. One pupil's sketch is missing. Walk to each panel and read it.", "Una exposición escolar en una casa azul de Coyoacán homenajea a Frida Kahlo. Falta un dibujo. Lee cada panel."));
    const P3 = [
      { id: "r1", x: -4.5, z: -4, text: "Frida Kahlo es una pintora mexicana muy famosa. Pinta muchos autorretratos.", q: c.L("What did she often paint?", "¿Qué pintaba mucho?"), es: "autorretratos", en: c.L("self-portraits", "retratos de sí misma"), o: [P("montañas", "mountains"), P("animales", "animals"), P("ciudades", "cities")] },
      { id: "r2", x: 4.5, z: -9, text: "La casa azul es su casa en Coyoacán. Hoy es un museo.", q: c.L("What is the blue house today?", "¿Qué es hoy la casa azul?"), es: "un museo", en: c.L("a museum", "se visita"), o: [P("un café", "a café"), P("una escuela", "a school"), P("una tienda", "a shop")] },
      { id: "r3", x: -4.5, z: -14, text: "Cuba, Puerto Rico y la República Dominicana son el Caribe Hispano. La música es muy importante.", q: c.L("Which of these is part of the Hispanic Caribbean?", "¿Cuál es del Caribe Hispano?"), es: "Puerto Rico", en: "Puerto Rico", o: [P("España", "Spain"), P("Argentina", "Argentina"), P("Guatemala", "Guatemala")] }
    ];
    P3.forEach((p, i) => { p.label = "Panel " + (i + 1); });
    if (S) P3.forEach(p => { S.box(2, 1.4, 0.15, S.mat("#f4ead6"), p.x, 1.6, p.z - 1.3, c.group); S.box(0.15, 1, 0.15, S.mat("#6b4a2b"), p.x, 0.5, p.z - 1.3, c.group); });
    const w = walker(c, P3, { start: [0, 2] });
    let left = P3.map(p => p.id);
    while (left.length) {
      const p = await w.at(left); const box = step(c);
      const row = c.el("div", "sk-row"); row.append(c.el("span", "sk-big", p.text), c.sayButtons(p.text)); box.append(row); say(p.text);
      const r = await c.ask({ es: p.es, en: p.en, prompt: p.q, others: p.o, hook: c.L("Read the panel again and listen.", "Vuelve a leer y escucha.") }, box);
      rec(c.L("Reading", "Lectura"), p.es, r);
      left = left.filter(x => x !== p.id); w.hide(p.id); S && S.burst(p.x, 2.8, p.z - 1);
      await c.next(); box.remove();
    }
  }

  async function witnesses(c) {
    const S = c.stage;
    c.title(c.L("Question the witnesses", "Pregunta a los testigos"), c.L("Three people saw someone carry the sketch. Walk to each one, ask your question, then note what you hear.", "Tres personas vieron a alguien con el dibujo. Pregunta a cada una y apunta lo que oigas."));
    const W = [
      { id: "w1", x: -4.8, z: -5, name: "Señor Ruiz", ask: "¿Quién es?", askEn: c.L("Ask who it is.", "Pregunta quién es."), line: "Soy de Cuba. No sé su nombre. Es una mujer. Ella es alta.", es: "ella es alta", en: c.L("she is tall", "una mujer de gran estatura"), o: ["ella es baja", "él es alto", "ella es mayor"], tint: "#d9d9d9" },
      { id: "w2", x: 4.8, z: -9, name: "Camila", ask: "¿Cómo es?", askEn: c.L("Ask what she is like.", "Pregunta cómo es."), line: "Soy de Puerto Rico. Su sombrero es verde.", es: "su sombrero es verde", en: c.L("her hat is green", "color de una hoja"), o: ["su sombrero es rojo", "su mochila es verde", "su sombrero es azul"], tint: "#ff9ecb" },
      { id: "w3", x: -4.8, z: -14, name: "Profesora Díaz", ask: "¿Cómo está usted?", askEn: c.L("She is your teacher. Greet her politely first.", "Es tu profesora: saluda con respeto."), line: "Bien, gracias. El lunes hace sol. Ella es joven y su mochila es roja.", es: "su mochila es roja", en: c.L("her backpack is red", "color del tomate"), o: ["su mochila es rojo", "su mochila es azul", "su sombrero es roja"], tint: "#c9b4ff" }
    ];
    W.forEach(x => { x.label = x.name; x.signY = 3.4; });
    if (S) W.forEach(x => S.person(x.x, x.z - 1.2, { tint: x.tint, scale: 1.55, face: 0, parent: c.group }));
    const w = walker(c, W, { start: [0, 2] });
    let left = W.map(x => x.id);
    while (left.length) {
      const x = await w.at(left); let box = step(c);
      const others = ["¿Quién es?", "¿Cómo es?", "¿Cómo está usted?", "¿De dónde eres?"].filter(q => q !== x.ask);
      let r = await c.ask({ es: x.ask, en: x.askEn, prompt: x.name + ": " + x.askEn, others: others.map(q => P(q, "")), hook: c.L("Quién asks who; cómo asks what someone is like.", "Quién: persona. Cómo: descripción.") }, box);
      rec(x.name, x.ask, r); box.remove();
      box = step(c);
      const row = c.el("div", "sk-row"); row.append(c.el("span", "sk-big", x.name + c.L(" answers", " responde")), c.sayButtons(x.line)); box.append(row); c.speech(x.name + " …"); say(x.line);
      r = await c.ask({ es: x.es, en: x.en, showEs: true, prompt: c.L("What did you hear about the person with the sketch?", "¿Qué oíste sobre la persona del dibujo?"), others: x.o.map(o => P(o, c.L("not what was said", "no se dijo"))), hook: c.L("Play it slowly and listen again.", "Escúchalo despacio.") }, box);
      rec(x.name, x.es, r); box.prepend(c.el("p", "sk-fb", x.line)); c.speech(x.es);
      left = left.filter(y => y !== x.id); w.hide(x.id);
      await c.next(); box.remove(); c.speech("");
    }
  }

  async function lineup(c) {
    const S = c.stage;
    c.title(c.L("Find the person", "Encuentra a la persona"), c.L("Clues: a woman, tall, green hat, red backpack. Walk to the person who matches every clue.", "Pistas: mujer, alta, sombrero verde, mochila roja. Ve a quien cumpla todo."));
    const G = [
      { name: "Lola", f: true, tall: true, hat: "verde", bag: "azul" }, { name: "Marta", f: true, tall: false, hat: "verde", bag: "rojo" }, { name: "Hugo", f: false, tall: true, hat: "verde", bag: "rojo" },
      { name: "Elena", f: true, tall: true, hat: "verde", bag: "rojo" }, { name: "Nora", f: true, tall: true, hat: "rojo", bag: "verde" }, { name: "Iván", f: false, tall: false, hat: "azul", bag: "rojo" }
    ];
    const col = { rojo: L("red", "rojo"), verde: L("green", "verde"), azul: L("blue", "azul") };
    G.forEach((g, i) => { g.id = g.name; g.label = g.name; g.x = -4.25 + i * 1.7; g.z = i % 2 ? -8 : -6; g.r = 0.9; g.signW = 1.3; g.signY = g.tall ? 2.6 : 2;
      g.text = L(g.f ? "woman" : "man", g.f ? "mujer" : "hombre") + ", " + L(g.tall ? "tall" : "short", g.tall ? "talla grande" : "talla pequeña") + ", " + L("hat ", "sombrero ") + col[g.hat] + ", " + L("backpack ", "mochila ") + col[g.bag]; });
    if (S) G.forEach(g => { const s = g.tall ? 1.85 : 1.15, z = g.z - 1; S.person(g.x, z, { tint: g.f ? "#ff9ecb" : "#7fb2ff", scale: s, parent: c.group });
      S.cyl(0.36 * s, 0.36 * s, 0.04 * s, S.mat(hex(g.hat)), g.x, s * 0.8, z, c.group); S.cyl(0.17 * s, 0.21 * s, 0.22 * s, S.mat(hex(g.hat)), g.x, s * 0.92, z, c.group);
      S.box(0.24 * s, 0.3 * s, 0.18 * s, S.mat(hex(g.bag)), g.x + 0.36 * s, s * 0.34, z + 0.05, c.group); });
    const w = walker(c, G, { start: [0, 2] });
    c.task.append(c.el("p", "sk-mute", G.map(g => g.name + ": " + g.text).join("  ·  ")));
    const fb = c.el("p", "sk-fb"); c.task.append(fb);
    let open = G.map(g => g.id);
    for (;;) {
      const g = await w.at(open);
      if (g.name === "Elena") break;
      open = open.filter(x => x !== g.id);
      fb.dataset.kind = "no";
      fb.textContent = g.name + ": " + (!g.f ? "Él es hombre." : !g.tall ? "Ella no es alta." : g.hat !== "verde" ? "Su sombrero no es verde." : "Su mochila no es roja.");
    }
    S && S.burst(G[3].x, 3.4, G[3].z - 1);
    c.speech("¡Elena!"); fb.dataset.kind = "ok"; fb.textContent = "¡Es Elena!";
    for (const [es, en, others] of [
      ["ella es alta y joven", c.L("she is tall and young", "describe a Elena"), ["ella es alto y joven", "él es alta y joven", "ella son alta y joven"]],
      ["su sombrero es verde y su mochila es roja", c.L("her hat is green and her backpack is red", "sus cosas y sus colores"), ["su sombrero es roja y su mochila es verde", "sus sombrero es verde y sus mochila es roja", "mi sombrero es verde y mi mochila es roja"]]
    ]) {
      const box = step(c);
      const r = await c.ask({ es, en, prompt: c.L("Report her to the guide.", "Descríbela al guía."), others: others.map(o => P(o, c.L("not quite", "casi"))), hook: c.L("Feminine nouns and people take -a.", "Lo femenino lleva -a.") }, box);
      rec(c.L("Report", "Informe"), es, r); await c.next(); box.remove();
    }
    const box = step(c);
    const end = "¡No pasa nada! Elena tiene el dibujo para ponerlo en un marco.";
    box.append(c.el("p", "sk-big", end), c.el("p", "sk-mute", c.L("Elena: it's all right, she borrowed it to frame it as a surprise.", "No era un robo: lo quería enmarcar como sorpresa.")), c.sayButtons(end)); say(end);
    if (S) for (const x of [-4, 0, 4]) S.burst(x, 4, -5);
    c.recorder("¡Es Elena! Ella es alta y simpática.", box);
    await c.next(); box.remove();
  }

  const done = () => ["museum", "witnesses", "lineup"].every(k => (st.done || {})[k]);
  await createLab(wrap, {
    state: st, save: () => sim.saveState(), lang: lang(), intro,
    onDone: () => { if (done() && !bonus.childElementCount) bonus.append(bonusCard()); },
    stations: [
      { id: "museum", name: L("Read the panels", "Leer"), run: museum },
      { id: "witnesses", name: L("Witnesses", "Testigos"), run: witnesses },
      { id: "lineup", name: L("Find the person", "Encontrar"), run: lineup }
    ]
  });
  if (done() && !bonus.childElementCount) bonus.append(bonusCard());
}

function bonusCard() {
  const L = getL(lang());
  const Q = (q, qes, options, hook, hes) => ({ q: L(q, qes), options, answer: 0, hook: L(hook, hes) });
  return mysteryCard({ unlock: false, lang: lang(), questions: [
    Q("Choose “the table”.", "Elige «the table».", ["la mesa", "el mesa", "los mesa"], "Mesa ends in -a.", "Mesa acaba en -a."),
    Q("More than one book:", "Más de un libro:", ["los libros", "el libros", "las libros"], "El becomes los.", "El pasa a los."),
    Q("Ask what someone is like:", "Pide una descripción:", ["¿Cómo es?", "¿Quién es?", "¿Qué día es?"], "Cómo = what like.", "Cómo: descripción."),
    Q("Green in Spanish is…", "«Green» en español es…", ["verde", "rojo", "azul"], "Verde, like leaves.", "Verde como las hojas."),
    Q("A woman who is tall:", "Una mujer alta:", ["Ella es alta", "Ella es alto", "Él es alta"], "Ella takes -a.", "Ella lleva -a."),
    { type: "match", topic: L("colours", "colores"), pairs: [["rojo", L("red", "tomate")], ["azul", L("blue", "cielo")], ["negro", L("black", "noche")]], q: L("What goes with {a}?", "¿Qué va con {a}?"), hook: L("Listen and repeat.", "Escucha y repite.") }
  ] });
}
