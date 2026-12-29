/* Mission: a new friend. The Unit 1 full Lab: a whole first conversation. */
import { createLab, getL, say, sayButtons, injectCSS, h } from "../../../../../../engine/spanish/kit.js?v=1";
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=22";

const lang = () => { try { return localStorage.getItem("dl-lang") === "es" ? "es" : "en"; } catch { return "en"; } };
const P = (es, en) => ({ es, en });

export function orient(host) {
  injectCSS();
  const L = getL(lang());
  const WORDS = [["hola", L("hello", "saludo")], ["me llamo…", L("my name is…", "digo mi nombre")], ["¿cómo te llamas?", L("what's your name?", "pregunta el nombre")], ["mucho gusto", L("nice to meet you", "encantado")],
    ["¿qué tal?", L("how's it going?", "¿cómo va?")], ["muy bien, gracias", L("very well, thanks", "respuesta positiva")], ["¿de dónde eres?", L("where are you from?", "pregunta el origen")], ["soy de…", L("I am from…", "digo mi origen")],
    ["¿cómo está usted?", L("how are you? (polite)", "saludo formal")], ["buenos días", L("good morning", "saludo de mañana")], ["por favor", L("please", "cortesía")], ["hasta el sábado", L("see you on Saturday", "despedida")],
    ["hace sol", L("it's sunny", "brilla el sol")], ["está lloviendo", L("it's raining", "cae agua")], ["lunes… domingo", L("Monday… Sunday", "los siete días")]];
  const box = h("div", "sk"); box.style.padding = ".8rem";
  box.append(h("p", "sk-big", L("Mystery meeting: listen first", "Encuentro misterioso: primero escucha")),
    sayButtons("¡Hola! Me llamo Sofía. ¿Cómo te llamas? Mucho gusto.", L));
  box.append(h("p", "sk-mute", L("New here? These are all the words you need. Listen and say them aloud.", "¿Eres nuevo? Estas son todas las palabras. Escucha y repite.")));
  const grid = h("div", "sk-words");
  WORDS.forEach(([es, en]) => { const c = h("div", "sk-word"), t = h("span"); t.append(h("b", null, es), h("small", null, en)); c.append(t, sayButtons(es.replace("…", ""), L)); grid.append(c); });
  box.append(grid); host.append(box);
}

export async function investigate(host, sim) {
  const L = getL(lang());
  sim.state.lab = sim.state.lab || {};
  const st = sim.state.lab;
  const wrap = h("div"), bonus = h("div"); host.textContent = ""; host.append(wrap, bonus);

  function intro(S) {
    const { THREE, mat, box, cyl, noiseTex, building, lantern } = S;
    S.sky.set("#3f7fc8", "#ffd9a8");
    box(36, 0.4, 28, new THREE.MeshStandardMaterial({ map: noiseTex("#c9a982", ["#fff", "#7a5a34", "#5a4128"], 12), roughness: 0.95 }), 0, -0.2, -3);
    for (let x = -12; x <= 12; x += 6) building(x, -10, 5.4, 4.2 + Math.abs(x % 4) / 2, x % 12 ? "#dca65e" : "#cf9150");
    for (let i = -5; i <= 5; i++) { const a = box(0.9, 0.12, 2.2, mat(i % 2 ? "#f4efe2" : "#c0392b"), i * 0.9, 4.3, -7.9); a.rotation.x = 0.35; }
    cyl(1.3, 1.3, 0.12, mat("#f7f3ea"), 0, 1.15, 0); cyl(0.1, 0.1, 1.1, mat("#444b5c", { metalness: 0.7 }), 0, 0.55, 0); cyl(0.6, 0.6, 0.08, mat("#444b5c", { metalness: 0.7 }), 0, 0.04, 0);
    for (const x of [-0.6, 0.55]) { cyl(0.16, 0.12, 0.3, mat("#ffffff"), x, 1.36, 0.2); cyl(0.14, 0.14, 0.02, mat("#5a3420"), x, 1.51, 0.2); }
    lantern(-6, -2); lantern(6, -2);
  }
  const rec = (task, said, r) => { if (!sim.trials.some(t => t.task === task && t.said === said)) sim.recordTrial({ task, said, tries: r.firstTry ? "1" : "2+" }); };
  const begin = async (c, label) => { const b = c.button(label, true); c.task.append(b); await new Promise(res => { b.onclick = res; }); b.remove(); };

  async function turns(c, list, task) {
    for (const t of list) {
      if (t.line) { c.speech(t.who + ": " + t.line); say(t.line); }
      const box = c.el("div"); c.task.append(box);
      const r = await c.ask(Object.assign({ prompt: t.help }, t.item), box);
      rec(task, t.item.es, r);
      await c.next(); box.remove(); c.speech("");
    }
  }

  async function cafe(c) {
    const S = c.stage;
    c.title(c.L("At the café: meet Sofía", "En la cafetería: conoce a Sofía"), c.L("Sofía is your age. The café owner is an adult you do not know.", "Sofía tiene tu edad. El dueño es un adulto que no conoces."));
    await begin(c, c.L("Sit down at the table", "Siéntate a la mesa"));
    let sofia = null, owner = null;
    if (S) {
      sofia = S.person(1.9, -0.4, { tint: "#ffb3cf", scale: 1.45, face: -0.7, parent: c.group });
      S.person(-1.9, -0.4, { tint: "#ffffff", scale: 1.45, face: 0.7, parent: c.group });
      S.sign("Sofía", { x: 1.9, y: 3.2, z: -0.4, w: 1.7, parent: c.group }); S.cam.to([0, 3.4, 7.5], [0, 1.5, -0.8]);
    }
    const name = st.name || "";
    const row = c.el("div", "sk-row"), input = c.el("input", "sk-input"); input.value = name; input.maxLength = 14; input.setAttribute("aria-label", c.L("Your first name", "Tu nombre")); input.placeholder = c.L("Your first name", "Tu nombre");
    const ok = c.button(c.L("That's me", "Soy yo"), true); row.append(input, ok); c.task.append(row);
    await new Promise(res => { ok.onclick = () => { if (input.value.trim().length < 2) return c.pop(c.L("Type your name", "Escribe tu nombre")); st.name = input.value.trim(); c.save(); row.remove(); res(); }; });
    const me = st.name;
    await turns(c, [
      { who: "Sofía", line: "¡Hola!", help: c.L("Greet her.", "Salúdala."), item: { es: "hola", en: "hello", others: [P("adiós", "goodbye"), P("gracias", "thank you"), P("por favor", "please")] } },
      { who: "Sofía", line: "¿Cómo te llamas?", help: c.L("Say your name.", "Di tu nombre."), item: { es: "me llamo " + me, en: "my name is " + me, accept: ["soy " + me], others: [P("soy de " + me, "I am from " + me), P("gracias " + me, "thank you " + me), P("adiós " + me, "goodbye " + me)] } },
      { who: "Sofía", line: "Mucho gusto.", help: c.L("Say you are pleased to meet her too.", "Di que encantado también."), item: { es: "mucho gusto", en: "nice to meet you", others: [P("hasta luego", "see you later"), P("no entiendo", "I don't understand"), P("por favor", "please")] } },
      { who: "Sofía", line: "¿Qué tal?", help: c.L("Say you are very well, and thank her.", "Di que muy bien y dale las gracias."), item: { es: "muy bien, gracias", en: "very well, thanks", others: [P("muy mal, adiós", "very bad, goodbye"), P("soy de bien", "I am from well"), P("buenos días", "good morning")] } },
      { who: "Sofía", line: "¡Me gusta mi país!", help: c.L("You want to hear more about her home. Ask her where she is from.", "Pregúntale de dónde es."), item: { es: "¿de dónde eres?", en: "where are you from?", others: [P("¿cómo te llamas?", "what's your name?"), P("¿qué día es hoy?", "what day is it?"), P("¿qué tiempo hace?", "what's the weather like?")] } }
    ], c.L("Meet", "Saludo"));
    if (S) { owner = S.person(-8, -2.4, { tint: "#8fa8ff", scale: 1.7, parent: c.group }); await owner.walkTo(0, -2.4, 6); S.sign(c.L("café owner", "dueño"), { x: 0, y: 3.9, z: -2.4, w: 2, parent: c.group }); }
    await turns(c, [
      { who: c.L("Owner", "Dueño"), line: "¡Buenos días!", help: c.L("Greet him politely and ask how he is.", "Salúdale con respeto y pregunta cómo está."), item: { es: "buenos días, ¿cómo está usted?", en: "good morning, how are you? (polite)", others: [P("hola, ¿cómo estás tú?", "hi, how are you? (friendly)"), P("buenas noches, ¿qué tal?", "good night, how's it going?"), P("adiós, hasta luego", "goodbye, see you")] } },
      { who: c.L("Owner", "Dueño"), line: "Muy bien. ¿Un zumo?", help: c.L("He offers juice. Say yes, please.", "Te ofrece zumo. Di que sí, por favor."), item: { es: "sí, por favor", en: "yes, please", others: [P("no, gracias", "no, thank you"), P("sí, adiós", "yes, goodbye"), P("no entiendo", "I don't understand")] } }
    ], c.L("Owner", "Dueño"));
    c.recorder("¡Hola! Me llamo " + me + ". ¿De dónde eres?");
    await c.next();
  }

  async function message(c) {
    const S = c.stage;
    c.title(c.L("Sofía's voice message", "El mensaje de voz de Sofía"), c.L("Play it as often as you like. Then answer.", "Escúchalo las veces que quieras y contesta."));
    const MSG = "¡Hola! Soy Sofía. Soy de Colombia. Hoy estoy bien. Hace sol. ¿Quedamos el sábado? ¡Hasta luego!";
    await begin(c, c.L("Open the message", "Abrir el mensaje"));
    const row = c.el("div", "sk-row"); row.append(c.el("span", "sk-big", c.L("Voice message", "Mensaje de voz")), c.sayButtons(MSG)); c.task.append(row); say(MSG);
    const bars = [];
    if (S) {
      S.cam.to([0, 3, 7], [0, 2.4, -1]);
      S.box(2.2, 3.8, 0.18, S.mat("#1d2233", { metalness: 0.6, roughness: 0.3 }), 0, 2.6, -1.4, c.group);
      for (let i = 0; i < 9; i++) bars.push(S.box(0.13, 1, 0.06, new S.THREE.MeshStandardMaterial({ color: S.C("#3fd0b4"), emissive: S.C("#1c7a67") }), (i - 4) * 0.2, 2.6, -1.25, c.group));
      S.onFrame((dt, t) => bars.forEach((b, i) => { b.scale.y = 0.25 + Math.abs(Math.sin(t * 4 + i * 0.9)) * 1.1; }));
    }
    const qs = [
      { help: c.L("Where is Sofía from?", "¿De dónde es Sofía?"), item: { es: "de Colombia", en: "from Colombia", others: [P("de México", "from Mexico"), P("de España", "from Spain"), P("de Cuba", "from Cuba")] } },
      { help: c.L("How is she today?", "¿Cómo está hoy?"), item: { es: "está bien", en: "she is well", others: [P("está mal", "she is not well"), P("está regular", "she is so-so"), P("está lloviendo", "it is raining")] } },
      { help: c.L("What is the weather like?", "¿Qué tiempo hace?"), item: { es: "hace sol", en: "it is sunny", others: [P("hace frío", "it is cold"), P("está lloviendo", "it is raining"), P("hace calor", "it is hot")] } },
      { help: c.L("Which day does she suggest?", "¿Qué día propone?"), item: { es: "el sábado", en: "Saturday", others: [P("el lunes", "Monday"), P("el jueves", "Thursday"), P("el domingo", "Sunday")] } }
    ];
    await turns(c, qs, c.L("Message", "Mensaje"));
    await c.next();
  }

  async function plan(c) {
    const S = c.stage;
    c.title(c.L("Choose the day", "Elige el día"), c.L("Read and listen to the clues, then tap the only day that works.", "Lee y escucha las pistas y toca el único día posible."));
    await begin(c, c.L("See the calendar", "Ver el calendario"));
    const days = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
    const sky = ["lluvia", "frío", "lluvia", "frío", "lluvia", "sol", "frío"];
    const clue = "El lunes y el miércoles está lloviendo. El martes, el jueves y el domingo hace frío. El viernes no puedo. ¡Quiero sol!";
    const r = c.el("div", "sk-row"); r.append(c.el("p", "sk-big", clue), c.sayButtons(clue)); c.task.append(r);
    const cards = [];
    if (S) {
      S.cam.to([0, 3.4, 8], [0, 2.4, -1]);
      days.forEach((d, i) => {
        const x = (i - 3) * 1.4;
        cards.push(S.box(1.25, 1.6, 0.14, S.mat(sky[i] === "sol" ? "#ffd45a" : sky[i] === "lluvia" ? "#7c93b8" : "#cfe4f5"), x, 2.4, -1, c.group));
        S.sign(d, { x, y: 2.85, z: -0.8, w: 1.3, parent: c.group }); S.sign(sky[i], { x, y: 2.05, z: -0.8, w: 1.1, parent: c.group });
        S.pick(cards[i], () => { const b = [...c.task.querySelectorAll("button[data-day]")][i]; b && b.click(); });
      });
    }
    const row = c.el("div", "sk-row"); c.task.append(row);
    let wrong = 0;
    await new Promise(res => days.forEach((d, i) => {
      const b = c.button(d); b.dataset.day = d; b.append(c.el("small", null, sky[i])); row.append(b);
      b.onclick = () => {
        if (b.disabled) return;
        if (d !== "sábado") { wrong++; b.removeAttribute("data-ok"); void b.offsetWidth; b.dataset.ok = "0"; c.pop(c.L("Check the clues", "Mira las pistas")); return; }
        b.dataset.ok = "1"; row.querySelectorAll("button").forEach(x => x.disabled = true); S && S.burst((i - 3) * 1.4, 3, -0.6); rec(c.L("Plan", "Plan"), "el sábado", { firstTry: !wrong }); c.xp(10); res();
      };
    }));
    await turns(c, [
      { help: c.L("Tell Sofía: see you on Saturday.", "Dile: hasta el sábado."), item: { es: "hasta el sábado", en: "see you on Saturday", others: [P("hola el sábado", "hello on Saturday"), P("gracias el sábado", "thanks on Saturday"), P("soy de sábado", "I am from Saturday")] } },
      { help: c.L("Add the weather: it will be sunny.", "Añade el tiempo: hace sol."), item: { es: "hace sol", en: "it is sunny", others: [P("hace frío", "it is cold"), P("está lloviendo", "it is raining"), P("estoy mal", "I am not well")] } }
    ], c.L("Plan", "Plan"));
    if (S) S.burst(0, 3, 0);
    c.recorder("Hasta el sábado, Sofía. ¡Hace sol!");
    await c.next();
  }

  await createLab(wrap, {
    state: st, save: () => sim.saveState(), lang: lang(), intro,
    onDone: () => { if (["cafe", "message", "plan"].every(k => st.done[k]) && !bonus.childElementCount) bonus.append(bonusCard()); },
    stations: [
      { id: "cafe", name: L("Meet at the café", "La cafetería"), run: cafe },
      { id: "message", name: L("Voice message", "Mensaje de voz"), run: message },
      { id: "plan", name: L("Choose the day", "Elige el día"), run: plan }
    ]
  });
  if (["cafe", "message", "plan"].every(k => (st.done || {})[k]) && !bonus.childElementCount) bonus.append(bonusCard());
}

function bonusCard() {
  const L = getL(lang());
  const Q = (q, qes, options, hook, hes) => ({ q: L(q, qes), options, answer: 0, hook: L(hook, hes) });
  return mysteryCard({ unlock: false, lang: lang(), questions: [
    Q("A new classmate says “Mucho gusto”. Reply:", "Un compañero dice «Mucho gusto». Responde:", ["Mucho gusto", "Buenas noches", "No entiendo"], "Say it back.", "Se responde igual."),
    Q("“Soy de Perú” tells you…", "«Soy de Perú» dice…", [L("where someone is from", "de dónde es"), L("their name", "su nombre"), L("today's day", "el día de hoy")], "Soy de = I am from.", "Soy de indica origen."),
    Q("Before Sunday comes…", "Antes del domingo viene…", ["sábado", "lunes", "martes"], "viernes, sábado, domingo", "viernes, sábado, domingo"),
    Q("Ask an adult stranger:", "Pregunta a un adulto desconocido:", ["¿Cómo está usted?", "¿Cómo estás tú?", "¿Qué tal, tío?"], "Usted is polite.", "Usted es formal."),
    Q("You cannot follow. Say:", "No sigues la conversación. Di:", ["No entiendo", "Hasta luego", "Hace calor"], "No entiendo = I don't understand.", "Indica que no comprendes."),
    { type: "match", topic: L("greetings", "saludos"), pairs: [["hola", L("hello", "saludo")], ["adiós", L("goodbye", "despedida")], ["gracias", L("thank you", "agradecer")]], q: L("What goes with {a}?", "¿Qué va con {a}?"), hook: L("Hola, adiós, gracias.", "Hola, adiós, gracias.") }
  ] });
}
