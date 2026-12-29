/* First Day of Class: classroom survival phrases, the week, weather, how you are. */
import { createLab, getL, say } from "../../../../../../engine/spanish/kit.js?v=3";

export async function simulation(host, api) {
  const L = getL(api.lang);
  const st = api.state;
  const explored = k => { st.explored = st.explored || {}; st.explored[k] = true; api.save(); };

  const P = (es, en) => ({ es, en });
  const SOS = [P("no entiendo", L("I don't understand", "no comprendo")), P("repita, por favor", L("please repeat", "pedir repetición")), P("¿puedo ir al baño?", L("may I go to the bathroom?", "pedir permiso")), P("¿cómo se dice pencil?", L("how do you say pencil?", "preguntar una palabra")), P("gracias", L("thank you", "agradecer"))];
  const DAYS = [["lunes", "Monday"], ["martes", "Tuesday"], ["miércoles", "Wednesday"], ["jueves", "Thursday"], ["viernes", "Friday"], ["sábado", "Saturday"], ["domingo", "Sunday"]].map(d => P(d[0], L(d[1], d[0])));
  const WEATHER = [P("hace sol", L("it's sunny", "brilla el sol")), P("hace frío", L("it's cold", "baja temperatura")), P("hace calor", L("it's hot", "alta temperatura")), P("está lloviendo", L("it's raining", "cae agua"))];
  const FEEL = [P("estoy bien", L("I'm well", "me siento bien")), P("estoy regular", L("I'm so-so", "me siento así así")), P("estoy mal", L("I'm not well", "me siento mal"))];
  const WORDS = [...SOS, ...DAYS, ...WEATHER, P("¿cómo estás?", L("how are you?", "pregunta")), ...FEEL];

  let env = null;
  function intro(S) {
    const { THREE, mat, box, cyl, noiseTex, sign } = S;
    box(20, 0.4, 16, new THREE.MeshStandardMaterial({ map: noiseTex("#b07c4a", ["#e3b98a", "#6e4522", "#8a5a30"], 8), roughness: 0.8 }), 0, -0.2, 0);
    const wall = new THREE.MeshStandardMaterial({ map: noiseTex("#e9dfc6", ["#fff", "#bfae8a"], 3), roughness: 0.95 });
    box(20, 8, 0.3, wall, 0, 4, -6); box(0.3, 8, 16, wall, -10, 4, 0); box(0.3, 8, 16, wall, 10, 4, 0);
    box(7.4, 3, 0.15, mat("#1f4d3a"), -2.4, 3.3, -5.75); box(7.7, 0.15, 0.3, mat("#8a5a30"), -2.4, 1.75, -5.7);
    const board = sign("¡Bienvenidos!", { x: -2.4, y: 3.6, z: -5.6, w: 5.6, parent: S.scene, sprite: false, bg: "#1f4d3a", fg: "#f4f1e4" });
    for (const x of [-4.5, 0, 4.5]) for (const z of [-1.5, 1.8]) {
      box(2, 0.14, 1.1, mat("#c9955a"), x, 1, z);
      for (const dx of [-0.85, 0.85]) box(0.1, 1, 0.1, mat("#444b5c", { metalness: 0.6 }), x + dx, 0.5, z);
    }
    /* window with its own little world outside */
    const win = new THREE.Group(); win.position.set(5, 3.4, -5.8); S.scene.add(win);
    const skyM = new THREE.MeshBasicMaterial({ color: 0x8fd0ff });
    S.mesh(new THREE.PlaneGeometry(4, 2.8), skyM, 0, 0, 0.01, win);
    const sunB = S.ball(0.38, new THREE.MeshBasicMaterial({ color: 0xffd84a }), 1.2, 0.7, 0.05, win);
    const clouds = [-0.9, 0.3, 1.1].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 0.75 - i * 0.14, 0.1); win.add(g); const m = mat("#eef2f7"); [-0.25, 0, 0.27].forEach((dx, k) => S.ball(k === 1 ? 0.3 : 0.21, m, dx, 0, 0, g)); return g; });
    const hill = S.ball(1.6, mat("#4f9f55"), -0.9, -1.05, -0.02, win); hill.scale.set(0.65, 0.25, 0.04);
    const drops = [];
    for (let i = 0; i < 90; i++) drops.push(S.mesh(new THREE.BoxGeometry(0.025, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: 0xdff2ff }), Math.random() * 3.8 - 1.9, Math.random() * 2.6 - 1.3, 0.2, win));
    const frame = mat("#f7f3ea"); box(4.3, 0.16, 0.2, frame, 5, 4.85, -5.7); box(4.3, 0.16, 0.2, frame, 5, 1.95, -5.7); for (const x of [2.93, 5, 7.07]) box(0.12, 3, 0.2, frame, x, 3.4, -5.7);
    env = { skyM, sunB, clouds, drops, board, kind: 0 };
    setWeather(S, 0);
    S.sky.set("#10182e", "#2a3550");
    S.cam.to([0, 4, 9.5], [0, 2.2, -2]);
  }
  function setWeather(S, k) {
    if (!S || !env) return; env.kind = k;
    env.skyM.color.set(["#8fd0ff", "#cbd6e6", "#ffb35c", "#6d7b92"][k]).convertSRGBToLinear();
    env.sunB.visible = k === 0 || k === 2; env.sunB.scale.setScalar(k === 2 ? 1.6 : 1);
    env.clouds.forEach(c => { c.visible = k !== 2; });
    env.drops.forEach(d => { d.visible = k === 1 || k === 3; d.scale.set(k === 1 ? 2.2 : 1, k === 1 ? 0.18 : 1, 1); });
    S.sun.intensity = [1.5, 0.9, 2.1, 0.7][k];
    S.sun.color.set(["#fff0d8", "#cfe0ff", "#ffb066", "#aab8d0"][k]);
  }
  const live = c => c.stage && c.stage.onFrame(dt => {
    env.drops.forEach(d => { d.position.y -= dt * (env.kind === 1 ? 0.5 : 3.4); if (d.position.y < -1.35) d.position.y = 1.35; });
    env.clouds.forEach((g, i) => { g.position.x += dt * 0.07 * (i + 1) * 0.6; if (g.position.x > 1.6) g.position.x = -1.6; });
  });
  const boardSay = t => env && env.board.userData.set(t);

  async function sos(c) {
    const S = c.stage; live(c); setWeather(S, 0);
    c.title(c.L("Classroom rescue", "Rescate en clase"), c.L("These phrases let you stay in Spanish even when you are lost. Solve each problem.", "Con estas frases no te sales del español aunque te pierdas. Resuelve cada problema."));
    let t = null;
    if (S) { t = S.person(1.4, -4, { tint: "#ffb3a0", scale: 1.7, parent: c.group }); S.sign(c.L("teacher", "profesora"), { x: 1.4, y: 3.6, z: -4, w: 1.8, parent: c.group }); S.cam.to([0, 3.6, 8], [0, 2.3, -3]); }
    const cases = [
      [c.L("The teacher talks fast. You are completely lost.", "La profesora habla rápido. No entiendes nada."), SOS[0]],
      [c.L("You want to hear the sentence one more time.", "Quieres oír la frase otra vez."), SOS[1]],
      [c.L("You really need the bathroom.", "Necesitas ir al baño."), SOS[2]],
      [c.L("You want the Spanish word for “pencil”.", "Quieres la palabra para «pencil»."), SOS[3]],
      [c.L("The teacher lends you one. Be polite.", "Te presta uno. Sé educado."), SOS[4]]
    ];
    for (const [story, item] of cases) {
      boardSay("¿…?");
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es: item.es, en: item.en, prompt: story, others: SOS.filter(x => x !== item), hook: c.L("Think about what you need: understanding, repeating, permission or a word?", "¿Qué necesitas: entender, repetir, permiso o una palabra?") }, box);
      boardSay(item === SOS[3] ? "el lápiz" : "¡Muy bien!"); S && S.burst(1.4, 3, -3.5);
      await c.next(); box.remove();
    }
    c.recorder("Repita, por favor.");
    c.log([c.L("Classroom rescue", "Rescate"), c.L("Used five survival phrases", "Usó cinco frases")]);
    await c.next();
  }

  async function week(c) {
    const S = c.stage; live(c);
    c.title(c.L("Build the week", "Monta la semana"), c.L("A Spanish calendar starts on Monday, and days take no capital letter. Tap the days in order; listen to each one.", "El calendario empieza en lunes y los días van en minúscula. Tócalos en orden y escúchalos."));
    const blocks = {};
    if (S) S.cam.to([0, 3.4, 8], [0, 2, -2]);
    const row = c.el("div", "sk-row"); const line = c.el("p", "sk-big", "…"); c.task.append(line, row);
    let n = 0, wrong = 0;
    await new Promise(res => {
      c.shuffle(DAYS).forEach((d, i) => {
        const b = c.button(d.es); if (c.st.level <= 2) b.append(c.el("small", null, d.en));
        const place = () => {
          if (b.disabled) return;
          if (d !== DAYS[n]) { wrong++; b.removeAttribute("data-ok"); void b.offsetWidth; b.dataset.ok = "0"; c.pop(c.L("Not yet. Next comes ", "Aún no. Ahora va ") + (wrong > 1 || c.st.level <= 2 ? DAYS[n].es : "…")); return; }
          b.dataset.ok = "1"; b.disabled = true; say(d.es); wrong = 0;
          if (S && blocks[d.es]) { blocks[d.es].target = [(n - 3) * 1.45, 2.4, -2]; S.burst((n - 3) * 1.45, 3, -2); }
          n++; line.textContent = DAYS.slice(0, n).map(x => x.es).join(" · ");
          if (n === 7) res();
        };
        b.onclick = place; row.append(b);
        if (S) {
          const g = new S.THREE.Group(); g.position.set((i - 3) * 1.45, 0.9, 1.2 - (i % 2)); c.group.add(g);
          const cube = S.box(1.25, 0.8, 0.5, S.mat(["#e8604c", "#f29a3f", "#e8c547", "#59b36b", "#3fa7c4", "#5b73d6", "#9a62c9"][i]), 0, 0, 0, g);
          S.sign(d.es, { x: 0, y: 0, z: 0.4, w: 1.35, parent: g }); S.pick(cube, place);
          blocks[d.es] = { g, target: null };
        }
      });
      if (S) S.onFrame(dt => Object.values(blocks).forEach(o => { if (o.target) o.g.position.lerp(new S.THREE.Vector3(...o.target), Math.min(1, dt * 5)); }));
    });
    c.xp(15); row.remove();
    for (const d of c.shuffle(DAYS.slice(0, 6)).slice(0, 3)) {
      const next = DAYS[DAYS.indexOf(d) + 1];
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es: next.es, en: next.en, prompt: c.L("Hoy es " + d.es + " (today). ¿Y mañana (tomorrow)?", "Hoy es " + d.es + ". ¿Y mañana?"), others: DAYS.filter(x => x !== next && x !== d), hook: c.L("Say the week from lunes.", "Recita desde lunes.") }, box);
      await c.next(); box.remove();
    }
    c.log([c.L("The week", "La semana"), c.L("Ordered seven days from Monday", "Ordenó los siete días")]);
  }

  async function weather(c) {
    const S = c.stage; live(c);
    c.title(c.L("Weather window", "La ventana del tiempo"), c.L("Turn the dial, look outside and report: ¿Qué tiempo hace?", "Gira el dial, mira fuera y responde: ¿Qué tiempo hace?"));
    if (S) S.cam.to([4.2, 3.6, 3], [4.6, 3.3, -5.5]);
    const icons = [c.L("Dial 1", "Dial 1"), c.L("Dial 2", "Dial 2"), c.L("Dial 3", "Dial 3"), c.L("Dial 4", "Dial 4")];
    const seen = new Set(); const dial = c.el("div", "sk-row"); c.task.append(dial);
    await new Promise(res => {
      icons.forEach((label, k) => {
        const b = c.button(label); dial.append(b);
        b.onclick = async () => {
          if (b.disabled) return;
          dial.querySelectorAll("button").forEach(x => x.disabled = true);
          setWeather(S, k); boardSay("¿Qué tiempo hace?"); say("¿Qué tiempo hace?");
          const box = c.el("div"); c.task.append(box);
          const pic = [c.L("bright sun", "sol brillante"), c.L("snow falling", "nieva"), c.L("a burning orange sky", "cielo abrasador"), c.L("grey sky and rain", "cielo gris y lluvia")][k];
          await c.ask({ es: WEATHER[k].es, en: WEATHER[k].en, prompt: c.L("Outside: ", "Fuera: ") + pic, others: WEATHER.filter((x, i) => i !== k), hook: c.L("Sol = sun, frío = cold, calor = heat, lloviendo = raining.", "Sol, frío, calor, lluvia.") }, box);
          await c.next(); box.remove(); seen.add(k); b.dataset.ok = "1";
          dial.querySelectorAll("button").forEach((x, i) => x.disabled = seen.has(i));
          if (seen.size === 4) res();
        };
      });
    });
    dial.remove(); setWeather(S, 0);
    boardSay("¿Cómo estás?"); say("¿Cómo estás?");
    c.title(c.L("¿Cómo estás? How are you?", "¿Cómo estás?"), c.L("Choose your real answer, then say it.", "Elige tu respuesta real y dila."));
    const row = c.el("div", "sk-row"); c.task.append(row);
    const mine = await new Promise(res => FEEL.forEach(f => { const b = c.button(f.es); b.append(c.el("small", null, f.en)); b.onclick = () => res(f); row.append(b); }));
    row.remove(); say(mine.es); c.st.feel = mine.es; c.save();
    c.recorder(mine.es.charAt(0).toUpperCase() + mine.es.slice(1) + ", gracias. ¿Y tú?");
    c.log([c.L("Weather and feelings", "Tiempo y estado"), c.L("Reported four kinds of weather; said: ", "Dijo cuatro tiempos; dijo: ") + mine.es]);
    await c.next();
  }

  async function escape(c) {
    const S = c.stage; live(c); setWeather(S, 3);
    c.title(c.L("Escape the classroom (game)", "Escapa del aula (juego)"), c.L("The bell has rung and the door has four locks. Only Spanish opens them. No time limit.", "Ha sonado el timbre y la puerta tiene cuatro cerrojos. Solo el español los abre. Sin límite de tiempo."));
    const start = c.button(c.L("Start the escape", "Empezar la huida"), true); start.setAttribute("data-game-play", ""); c.task.append(start);
    await new Promise(res => { start.onclick = res; }); start.remove();
    const locks = []; let door = null;
    if (S) {
      door = new S.THREE.Group(); door.position.set(-1.6, 0, -3.6); c.group.add(door);
      S.box(3.2, 5.2, 0.22, S.mat("#7a4a2a"), 1.6, 2.6, 0, door);
      for (let i = 0; i < 4; i++) locks.push(S.box(0.75, 0.55, 0.2, new S.THREE.MeshStandardMaterial({ color: S.C("#e8604c"), emissive: S.C("#7a1f14"), metalness: 0.7, roughness: 0.3 }), 0.7 + (i % 2) * 1.8, 3.6 - Math.floor(i / 2) * 1.5, 0.22, door));
      S.cam.to([0, 3.6, 7], [0, 2.6, -3.5]);
    }
    const day = DAYS[Math.floor(Math.random() * 5)], w = Math.floor(Math.random() * 4);
    const next = DAYS[DAYS.indexOf(day) + 1];
    const riddles = [
      { prompt: c.L("Lock 1: the note says “Ask to hear it again”.", "Cerrojo 1: «Pide que lo repitan»."), es: SOS[1].es, en: SOS[1].en, others: SOS },
      { prompt: c.L("Lock 2: today is " + day.es + ". The code is tomorrow.", "Cerrojo 2: hoy es " + day.es + ". La clave es mañana."), es: next.es, en: next.en, others: DAYS },
      { prompt: c.L("Lock 3: look at the window. Report the weather.", "Cerrojo 3: mira la ventana y di el tiempo."), es: WEATHER[w].es, en: WEATHER[w].en, others: WEATHER },
      { prompt: c.L("Lock 4: the door asks “¿Cómo estás?”. You feel great!", "Cerrojo 4: la puerta pregunta «¿Cómo estás?». ¡Genial!"), es: FEEL[0].es, en: FEEL[0].en, others: FEEL }
    ];
    setWeather(S, w);
    for (const [i, r] of riddles.entries()) {
      if (i === 2 && S) S.cam.to([3, 3.6, 5], [3, 3, -5]); else if (S) S.cam.to([0, 3.6, 7], [0, 2.6, -3.5]);
      const box = c.el("div"); c.task.append(box);
      await c.ask({ es: r.es, en: r.en, prompt: r.prompt, others: r.others.filter(x => x.es !== r.es), hook: c.L("Read the note again and listen.", "Lee otra vez y escucha.") }, box);
      if (locks[i]) { locks[i].material.color.copy(S.C("#59d38a")); locks[i].material.emissive.copy(S.C("#14633a")); S.cam.to([0, 3.6, 7], [0, 2.6, -3.5]); S.burst(-1.6 + locks[i].position.x, locks[i].position.y, -3.2); }
      await c.next(i < 3 ? c.L("Next lock", "Siguiente cerrojo") : c.L("Open the door", "Abrir la puerta")); box.remove();
    }
    if (S) { let t = 0; S.onFrame(dt => { if (t < 1) { t += dt * 0.7; door.rotation.y = -Math.min(1, t) * 1.7; } }); S.glow("rgba(255,240,180,.9)", 6, 0, 2.6, -4.6, c.group); S.burst(0, 3, -2); }
    boardSay("¡Adiós! ¡Hasta mañana!"); say("¡Adiós! ¡Hasta mañana!");
    c.log([c.L("Classroom escape", "Huida"), c.L("Opened four locks in Spanish", "Abrió cuatro cerrojos en español")]);
  }

  await createLab(host, {
    state: st, save: api.save, lang: api.lang, explored, setLevel: api.setLevel, intro, words: WORDS,
    log: row => {
      st.labLog = st.labLog || [{ title: L("What I did", "Lo que hice"), cols: [L("Mission", "Misión"), L("Evidence", "Evidencia")], rows: [] }];
      st.labLog[0].rows = st.labLog[0].rows.filter(r => r[0] !== row[0]).concat([row]); api.save();
    },
    stations: [
      { id: "sos", name: L("Classroom rescue", "Rescate"), run: sos },
      { id: "week", name: L("The week", "La semana"), run: week },
      { id: "weather", name: L("Weather", "El tiempo"), run: weather },
      { id: "escape", name: L("Escape game", "Huida"), run: escape }
    ]
  });
}
