/* The Portrait Gallery (Unit 2 practice B): subject pronouns, ser, adjective agreement and su. */
import { createLab, getL, say, useVoice } from "../../../../../../engine/spanish/kit.js?v=7";
import { street, walker, hex } from "../../../../../../engine/spanish/mexico.js?v=2";
import { sfx } from "../../../../../../engine/game/audio.js?v=22";

export async function simulation(host, api) {
  useVoice("audio-mx");
  const L = getL(api.lang), st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };
  const P = (es, en) => ({ es, en });
  const WORDS = [P("yo soy", L("I am", "primera persona")), P("tú eres", L("you are (friendly)", "informal")), P("él es", L("he is", "un hombre")), P("ella es", L("she is", "una mujer")), P("usted es", L("you are (polite)", "formal")), P("nosotros somos", L("we are", "yo y más")), P("ellos son", L("they are", "varios")), P("ellas son", L("they are (all women)", "varias mujeres")),
    P("alto / alta", L("tall", "de gran estatura")), P("bajo / baja", L("short", "de poca estatura")), P("simpático / simpática", L("friendly, nice", "agradable")), P("serio / seria", L("serious", "no se ríe")), P("joven", L("young", "de poca edad")), P("mayor", L("old, older", "de más edad")), P("su sombrero", L("his, her or their hat", "de él, ella o ellos"))];

  const intro = S => { street(S); S.cam.to([0, 3.7, 9], [0, 1.7, -4]); };
  const step = c => { const b = c.el("div"); c.task.append(b); return b; };

  /* a person in 3D with visible traits */
  function sitter(c, x, z, { tall = true, tint = "#8fa8ff", hat = null, face = 0 } = {}) {
    const S = c.stage; if (!S) return null;
    const scale = tall ? 1.85 : 1.15, p = S.person(x, z, { tint, scale, face, parent: c.group });
    if (hat) { const y = scale * 0.8; S.cyl(0.36 * scale, 0.36 * scale, 0.04 * scale, S.mat(hex(hat)), x, y, z, c.group); S.cyl(0.17 * scale, 0.21 * scale, 0.22 * scale, S.mat(hex(hat)), x, y + 0.12 * scale, z, c.group); }
    return p;
  }
  function frame(S, c, x, z, col = "#c9a14a") { S.box(2.6, 3.6, 0.12, S.mat(col, { metalness: 0.5, roughness: 0.35 }), x, 1.9, z - 0.7, c.group); S.box(2.2, 3.2, 0.14, S.mat("#24405e"), x, 1.9, z - 0.68, c.group); }

  async function pronouns(c) {
    const S = c.stage;
    c.title(c.L("Who are you talking about?", "¿De quién hablas?"), c.L("Walk up to each frame in the gallery and choose the pronoun. A group with at least one man takes ellos; only women, ellas.", "Acércate a cada marco y elige el pronombre. Con al menos un hombre: ellos; solo mujeres: ellas."));
    const G = [
      { id: "g1", x: -4.6, z: -3, es: "él", line: "Él es Diego.", en: c.L("he", "un hombre"), desc: c.L("one man", "un hombre"), who: [["#7fb2ff", true]] },
      { id: "g2", x: 4.6, z: -6, es: "ella", line: "Ella es Frida.", en: c.L("she", "una mujer"), desc: c.L("one woman", "una mujer"), who: [["#ff9ecb", false]] },
      { id: "g3", x: -4.6, z: -10, es: "ellas", line: "Ellas son amigas.", en: c.L("they (women)", "mujeres"), desc: c.L("two women", "dos mujeres"), who: [["#ff9ecb", true], ["#c9b4ff", false]] },
      { id: "g4", x: 4.6, z: -13, es: "ellos", line: "Ellos son amigos.", en: c.L("they", "grupo mixto"), desc: c.L("a woman and a man", "una mujer y un hombre"), who: [["#ff9ecb", false], ["#7fb2ff", true]] },
      { id: "g5", x: -4.6, z: -17, es: "nosotros", line: "Nosotros somos estudiantes.", en: c.L("we", "yo y otros"), desc: c.L("you and your friend Leo", "tú y tu amigo Leo"), who: [["#ffffff", false], ["#9ee6a8", true]] }
    ];
    G.forEach(g => { g.label = c.L("Frame ", "Marco ") + g.id.slice(1); g.signY = 4.3; });
    if (S) G.forEach(g => { frame(S, c, g.x, g.z - 0.6); g.who.forEach(([tint, tall], i) => sitter(c, g.x + (g.who.length > 1 ? i - 0.5 : 0), g.z - 0.9, { tint, tall })); });
    const w = walker(c, G.map(g => Object.assign(g, { z: g.z + 0.9 })), { start: [0, 3] });
    const fb = c.el("p", "sk-fb"); c.task.append(fb);
    const ALL = [P("él", "he"), P("ella", "she"), P("ellos", "they"), P("ellas", "they (women)"), P("nosotros", "we")];
    let left = G.map(g => g.id);
    while (left.length) {
      const s = await w.at(left);
      const box = step(c);
      await c.ask({ es: s.es, en: s.en, prompt: s.desc + ". " + c.L("Which pronoun?", "¿Qué pronombre?"), others: ALL.filter(x => x.es !== s.es), hook: c.L("Count the people and check if there is a man, a woman, or you.", "Cuenta las personas: ¿hay hombre, mujer o estás tú?") }, box);
      fb.dataset.kind = "ok"; fb.textContent = s.line; say(s.line);
      left = left.filter(x => x !== s.id); w.hide(s.id); S && S.burst(s.x, 3, s.z - 1.5);
      await c.next(); box.remove();
    }
    c.log([c.L("Pronouns", "Pronombres"), c.L("Chose pronouns for five frames", "Eligió cinco pronombres")]);
  }

  async function studio(c) {
    const S = c.stage;
    c.title(c.L("Build the portrait", "Crea el retrato"), c.L("Describe with ser. Adjectives agree: -o for él, -a for ella, add -s for more than one. Each right sentence brings the portrait to life.", "Describe con ser. El adjetivo concuerda: -o para él, -a para ella, -s en plural."));
    if (S) { S.cam.to([0, 3.4, 7], [0, 2, -2]); frame(S, c, 0, -2); }
    const jobs = [
      { es: "él es alto", help: c.L("A tall man.", "Un hombre alto."), o: ["él es alta", "él es bajo", "ella es alto"], look: { tall: true, tint: "#7fb2ff" } },
      { es: "ella es baja", help: c.L("A short woman.", "Una mujer baja."), o: ["ella es bajo", "ella es alta", "él es baja"], look: { tall: false, tint: "#ff9ecb" } },
      { es: "ella es simpática", help: c.L("A friendly woman.", "Una mujer simpática."), o: ["ella es simpático", "ella es seria", "ella son simpática"], look: { tall: true, tint: "#c9b4ff" } },
      { es: "él es serio", help: c.L("A serious man.", "Un hombre serio."), o: ["él es seria", "él es simpático", "él eres serio"], look: { tall: false, tint: "#9aa0ad" } },
      { es: "ellos son altos", help: c.L("Two tall friends.", "Dos amigos altos."), o: ["ellos son alto", "ellos es altos", "ellas son altos"], look: { tall: true, tint: "#ffd27f", two: true } }
    ];
    for (const j of jobs) {
      const box = step(c);
      const grey = [sitter(c, j.look.two ? -0.7 : 0, -2, { tall: j.look.tall, tint: "#55586a" }), j.look.two ? sitter(c, 0.7, -2, { tall: j.look.tall, tint: "#55586a" }) : null];
      await c.ask({ es: j.es, en: j.help, prompt: c.L("Describe: ", "Describe: ") + j.help, others: j.o.map(x => P(x, c.L("not quite", "casi"))), hook: c.L("Check the pronoun, the verb (es or son) and the ending of the adjective.", "Revisa pronombre, verbo (es o son) y terminación.") }, box);
      grey.forEach(p => p && c.group.remove(p.root));
      const made = [sitter(c, j.look.two ? -0.7 : 0, -2, j.look), j.look.two ? sitter(c, 0.7, -2, j.look) : null];
      if (S) S.burst(0, 3.2, -1.5);
      await c.next(); box.remove(); made.forEach(p => p && c.group.remove(p.root));
    }
    const box = step(c);
    box.append(c.el("p", "sk-big", c.L("Now you. ¿Cómo eres? Choose a true sentence and say it.", "Ahora tú. ¿Cómo eres? Elige y dilo.")));
    say("¿Cómo eres?");
    const row = c.el("div", "sk-row"); box.append(row);
    await new Promise(res => ["Soy alto.", "Soy alta.", "Soy bajo.", "Soy baja.", "Soy simpático.", "Soy simpática.", "Soy serio.", "Soy seria.", "Soy joven."].forEach(line => { const b = c.button(line); row.append(b); b.onclick = () => { row.querySelectorAll("button:not(.sk-ico)").forEach(x => { x.disabled = true; }); say(line); st.me = line; c.save(); if (S) { sitter(c, 0, -2, { tall: !/baj/.test(line), tint: "#ffd27f" }); S.burst(0, 3.2, -1.5); } res(); }; }));
    c.recorder(st.me, box);
    c.log([c.L("Portraits", "Retratos"), c.L("Described five portraits; about self: ", "Describió cinco retratos; sobre sí: ") + st.me]);
    await c.next(); box.remove();
  }

  async function guess(c) {
    const S = c.stage;
    c.title(c.L("Guess who (game)", "¿Quién es? (juego)"), c.L("Six people stand in the gallery. Listen to the clue, walk to that person and stand in their circle. Five rounds, no clock.", "Seis personas. Escucha la pista y colócate en su círculo. Cinco rondas, sin reloj."));
    const go = c.button(c.L("Start guessing", "Empezar"), true); go.setAttribute("data-game-play", ""); c.task.append(go);
    await new Promise(res => { go.onclick = res; }); go.remove();
    const PEOPLE = [
      { id: "ana", name: "Ana", sex: "f", tall: true, hat: "rojo" }, { id: "luis", name: "Luis", sex: "m", tall: true, hat: "azul" }, { id: "rosa", name: "Rosa", sex: "f", tall: false, hat: "verde" },
      { id: "pepe", name: "Pepe", sex: "m", tall: false, hat: "rojo" }, { id: "sara", name: "Sara", sex: "f", tall: true, hat: "amarillo" }, { id: "juan", name: "Juan", sex: "m", tall: false, hat: "verde" }
    ];
    const adj = { rojo: "rojo", azul: "azul", verde: "verde", amarillo: "amarillo" };
    const clue = p => (p.sex === "f" ? "Ella es " + (p.tall ? "alta" : "baja") : "Él es " + (p.tall ? "alto" : "bajo")) + ". Su sombrero es " + adj[p.hat] + ".";
    PEOPLE.forEach((p, i) => { p.x = [-4.3, -2.6, -0.9, 0.9, 2.6, 4.3][i]; p.z = i % 2 ? -7 : -5; p.label = p.name; p.signW = 1.3; p.signY = p.tall ? 2.6 : 2; p.r = 0.9; });
    if (S) PEOPLE.forEach(p => sitter(c, p.x, p.z - 1, { tall: p.tall, hat: p.hat, tint: p.sex === "f" ? "#ff9ecb" : "#7fb2ff" }));
    const w = walker(c, PEOPLE, { start: [0, 2] });
    if (!S) c.task.append(c.el("p", "sk-mute", PEOPLE.map(p => p.name + ": " + (p.sex === "f" ? L("woman", "mujer") : L("man", "hombre")) + ", " + (p.tall ? L("tall", "talla grande") : L("short", "talla pequeña")) + ", " + L("hat colour: ", "sombrero: ") + L({ rojo: "red", azul: "blue", verde: "green", amarillo: "yellow" }[p.hat], p.hat)).join("  ·  ")));
    const head = c.el("p", "sk-big"), row = c.el("div", "sk-row"), fb = c.el("p", "sk-fb"); c.task.append(head, row, fb);
    let n = 0, first = 0;
    for (const p of c.shuffle(PEOPLE).slice(0, 5)) {
      const line = clue(p);
      head.textContent = (++n) + " / 5  ·  ¿Quién es?" + (c.st.level <= 2 ? "  " + line : "");
      row.textContent = ""; row.append(c.sayButtons(line)); say(line);
      let open = PEOPLE.map(x => x.id), clean = true;
      for (;;) {
        const s = await w.at(open);
        if (s.id === p.id) break;
        clean = false; open = open.filter(x => x !== s.id); sfx.play && sfx.play("bonk");
        fb.dataset.kind = "no"; fb.textContent = s.name + ": " + clue(s) + "  " + c.L("Listen again.", "Escucha otra vez."); say(clue(s));
      }
      if (clean) first++;
      fb.dataset.kind = "ok"; fb.textContent = "¡Sí! " + p.name + ". " + line; S && S.burst(p.x, 3, p.z - 1);
      await c.next(n < 5 ? c.L("Next clue", "Siguiente pista") : c.L("Finish", "Terminar"));
    }
    head.textContent = c.L("Found all five, first try: ", "Cinco encontrados; a la primera: ") + first;
    c.log([c.L("Guess who", "Quién es"), c.L("Found five people by listening", "Encontró cinco personas de oído")]);
  }

  async function whose(c) {
    const S = c.stage;
    c.title(c.L("Whose is it? Su", "¿De quién es? Su"), c.L("Su means his, her or their. It becomes sus for more than one thing. Add “de él” or “de ella” to make the owner clear.", "Su: de él, de ella o de ellos. Sus en plural."));
    if (S) { S.cam.to([0, 3.6, 7.5], [0, 2, -2]); sitter(c, -2.2, -2, { tint: "#7fb2ff", hat: "azul" }); sitter(c, 2.2, -2, { tint: "#ff9ecb", tall: false, hat: "rojo" }); S.sign("Diego", { x: -2.2, y: 4.3, z: -2, w: 1.5, parent: c.group }); S.sign("Frida", { x: 2.2, y: 3.2, z: -2, w: 1.5, parent: c.group }); }
    const jobs = [
      { es: "su sombrero es azul", help: c.L("Talk about Diego's blue hat.", "El sombrero azul de Diego."), o: ["sus sombrero es azul", "su sombrero eres azul", "tu sombrero es azul"] },
      { es: "su sombrero es rojo", help: c.L("Talk about Frida's red hat.", "El sombrero rojo de Frida."), o: ["su sombrero es roja", "sus sombrero es rojo", "mi sombrero es rojo"] },
      { es: "sus libros son verdes", help: c.L("Frida has green books. Talk about her books.", "Los libros verdes de Frida."), o: ["su libros son verdes", "sus libros es verde", "sus libros son verde"] },
      { es: "su casa es azul", help: c.L("Their house is blue (La Casa Azul).", "La casa de ellos es azul."), o: ["sus casa es azul", "su casa es azules", "su casa son azul"] }
    ];
    for (const j of jobs) {
      const box = step(c);
      await c.ask({ es: j.es, en: j.help, prompt: j.help, others: j.o.map(x => P(x, c.L("not quite", "casi"))), hook: c.L("Su for one thing, sus for several. The owner does not change it.", "Su para una cosa, sus para varias.") }, box);
      S && S.burst(0, 3.4, -1.5);
      await c.next(); box.remove();
    }
    c.log([c.L("Su and sus", "Su y sus"), c.L("Said whose things they are", "Dijo de quién son las cosas")]);
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "pronouns", name: L("Pronouns", "Pronombres"), run: pronouns },
      { id: "studio", name: L("Build portraits", "Retratos"), run: studio },
      { id: "guess", name: L("Guess who", "¿Quién es?"), run: guess },
      { id: "whose", name: L("Su and sus", "Su y sus"), run: whose }
    ]
  });
}
