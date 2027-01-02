/* Signal Quartet: an outdoor concert that only plays in time when the body's routes are connected.
   Each of four players has a route to build, stop by stop (nerve in, nerve out, blood, cooling). No lives, no timer. */
import { L, P, el, btn, popIt, shake, reduced, shuffle } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { stage, C, M, T3, speckle, glowTexture, labelSprite } from "../../../../../../engine/hub/stage3d.js?v=2";

export const PLAYERS = [
  { key: "notes", name: ["Notes", "Notas"], job: ["incoming signal", "señal de entrada"], color: "#ffd45c", beat: 1.0 },
  { key: "drums", name: ["Drums", "Batería"], job: ["command to muscle", "orden al músculo"], color: "#ff8a94", beat: 2.0 },
  { key: "bass", name: ["Bass", "Bajo"], job: ["delivery by blood", "reparto por la sangre"], color: "#7fe9ff", beat: 0.5 },
  { key: "shaker", name: ["Shaker", "Maraca"], job: ["keeping steady", "mantener el equilibrio"], color: "#8dffa8", beat: 4.0 }
];
/* each route: [task, right stops in order, two stops that do not belong] */
export const CONCERTS = [
  { name: ["Sound check", "Prueba de sonido"], routes: [
    [["The drummer sees the cue light. Send the news in.", "El batería ve la luz de aviso. Lleva la noticia hacia dentro."], [["Retina", "Retina"], ["Sensory neurone", "Neurona sensitiva"], ["Brain", "Encéfalo"]], [["Motor neurone", "Neurona motora"], ["Capillary", "Capilar"]]],
    [["Now start the beat with the arm.", "Ahora marca el ritmo con el brazo."], [["Brain", "Encéfalo"], ["Spinal cord", "Médula espinal"], ["Motor neurone", "Neurona motora"], ["Biceps", "Bíceps"]], [["Retina", "Retina"], ["Plasma", "Plasma"]]],
    [["Deliver oxygen from the air to the playing arm.", "Lleva oxígeno del aire al brazo que toca."], [["Alveolus", "Alvéolo"], ["Lung capillary", "Capilar del pulmón"], ["Left heart", "Corazón izquierdo"], ["Arm capillary", "Capilar del brazo"]], [["Right heart", "Corazón derecho"], ["Ureter", "Uréter"]]],
    [["The lights are hot. Cool the drummer.", "Los focos calientan. Refresca al batería."], [["Warming detected", "Se detecta calor"], ["Hypothalamus", "Hipotálamo"], ["Sweat glands", "Glándulas sudoríparas"], ["Sweat evaporates", "El sudor se evapora"]], [["Shivering", "Tiritona"], ["Bladder", "Vejiga"]]]
  ] },
  { name: ["Main set", "Concierto principal"], routes: [
    [["A guitarist's finger meets a sharp string end.", "El dedo de la guitarrista toca una punta afilada."], [["Skin receptor", "Receptor de la piel"], ["Sensory neurone", "Neurona sensitiva"], ["Relay neurone", "Neurona de relevo"]], [["Adrenal gland", "Glándula suprarrenal"], ["Retina", "Retina"]]],
    [["Pull the hand back.", "Retira la mano."], [["Relay neurone", "Neurona de relevo"], ["Motor neurone", "Neurona motora"], ["Arm muscle contracts", "El músculo del brazo se contrae"]], [["Sensory neurone", "Neurona sensitiva"], ["Tendon decides", "El tendón decide"]]],
    [["Bring the carbon dioxide from the arm back out.", "Saca del brazo el dióxido de carbono."], [["Arm capillary", "Capilar del brazo"], ["Vein", "Vena"], ["Right heart", "Corazón derecho"], ["Lung capillary", "Capilar del pulmón"], ["Alveolus", "Alvéolo"]], [["Left heart", "Corazón izquierdo"], ["Kidney", "Riñón"]]],
    [["Stage nerves: get the whole body ready.", "Nervios de escenario: prepara todo el cuerpo."], [["Adrenal glands", "Glándulas suprarrenales"], ["Adrenaline in blood", "Adrenalina en la sangre"], ["Heart receptors", "Receptores del corazón"], ["Heart rate rises", "Sube el ritmo cardiaco"]], [["Motor neurone", "Neurona motora"], ["Urethra", "Uretra"]]]
  ] },
  { name: ["Encore", "Bis"], routes: [
    [["A cold wind arrives. Tell the control centre.", "Llega un viento frío. Avisa al centro de control."], [["Cooling detected", "Se detecta frío"], ["Hypothalamus", "Hipotálamo"], ["Arterioles narrow", "Las arteriolas se estrechan"]], [["Sweat glands pour", "Las glándulas sudan"], ["Bladder", "Vejiga"]]],
    [["The singer has sweated a lot. Save water.", "La cantante ha sudado mucho. Ahorra agua."], [["More ADH in blood", "Más ADH en la sangre"], ["Kidney tubules", "Túbulos del riñón"], ["More water returns", "Vuelve más agua"], ["Less urine", "Menos orina"]], [["More urine", "Más orina"], ["Sweat glands", "Glándulas sudoríparas"]]],
    [["Send the urea out of the body.", "Saca la urea del cuerpo."], [["Liver", "Hígado"], ["Blood", "Sangre"], ["Kidney", "Riñón"], ["Ureter", "Uréter"], ["Bladder", "Vejiga"], ["Urethra", "Uretra"]], [["Large intestine", "Intestino grueso"], ["Alveolus", "Alvéolo"]]],
    [["Last song over. Guide the recovery.", "Terminó la última canción. Dirige la recuperación."], [["Activity stops", "Para la actividad"], ["Muscle demand falls", "Baja la demanda del músculo"], ["Heart and breathing slow gradually", "Corazón y respiración bajan poco a poco"], ["Rates near baseline", "Cerca del valor inicial"]], [["All respiration stops", "Se para toda la respiración"], ["Rates drop to zero", "Las frecuencias bajan a cero"]]]
  ] }
];
export const TEMPOS = [132, 114, 96, 84, 72];

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Signal Quartet: connect the band", "Cuarteto de señales: conecta la banda")),
    el("p", "", L("The concert's tempo is racing. Four players are silent because their body routes are broken. <b>1.</b> Pick a player. <b>2.</b> Tap the stops in the order the message or substance travels. Two stops do not belong. <b>3.</b> Each repaired route brings that player in and settles the tempo.", "El concierto va a un ritmo disparado. Cuatro músicos callan porque sus rutas del cuerpo están rotas. <b>1.</b> Elige un músico. <b>2.</b> Toca las paradas en el orden en que viaja el mensaje o la sustancia. Dos no pertenecen. <b>3.</b> Cada ruta reparada hace entrar a ese músico y calma el ritmo.")),
    el("p", "caption", L("No lives and no timer: a wrong stop just sounds flat. The music is also shown as lights and moving players.", "Sin vidas ni reloj: una parada equivocada solo suena apagada. La música también se ve en las luces y en los músicos.")));
  const area = el("div");
  const start = btn(L("Walk on stage", "Subir al escenario"), () => { card.hidden = true; play(0); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r0 = el("div", "row"); r0.append(start, muteButton(getLang())); card.append(r0);
  host.append(card, area);

  function play(first) {
    area.innerHTML = "";
    const S = { i: first, on: [false, false, false, false], sel: -1, step: 0 };
    const hud = el("div", "box"), view = el("div", "stage3d"), controls = el("div"), msg = el("div", "box box--key"), acts = el("div", "row");
    msg.setAttribute("aria-live", "polite"); hud.setAttribute("aria-live", "polite");
    view.style.height = "min(70vw, 420px)"; view.setAttribute("role", "img"); view.setAttribute("aria-label", L("An outdoor stage at dusk with four players. A player moves and lights up once their route is connected. The tempo is written above.", "Un escenario al aire libre al atardecer con cuatro músicos. Cada uno se mueve y se ilumina cuando su ruta está conectada. El ritmo está escrito arriba."));
    area.append(hud, view, controls, msg, acts);
    scene(view, S, choose);
    const players = el("div", "chips"), taskBox = el("div"), path = el("ol", "work"), stops = el("div", "chips");
    controls.append(players, taskBox, path, stops);
    const pb = PLAYERS.map((p, k) => { const b = el("button", "", ""); b.type = "button"; b.addEventListener("click", () => choose(k)); players.append(b); return b; });
    const nextB = btn(L("Next song", "Siguiente canción"), () => { S.i++; S.on = [false, false, false, false]; S.sel = -1; round(); }, "b--amber");
    const again = btn(L("Play the concert again", "Repetir el concierto"), () => play(0), "b--ghost"); again.setAttribute("data-game-play", "");
    acts.append(nextB, again, muteButton(getLang()));
    const routes = () => CONCERTS[S.i].routes;
    const tempo = () => TEMPOS[S.on.filter(Boolean).length];
    function paint() {
      const n = S.on.filter(Boolean).length;
      hud.innerHTML = `<b>${L("Song", "Canción")} ${S.i + 1}/${CONCERTS.length}: ${P(CONCERTS[S.i].name)}</b> · ${L("Players in", "Músicos dentro")} <b>${n}/4</b> · ${L("Tempo", "Ritmo")} <b>${tempo()}</b> ${L("beats per minute", "pulsaciones por minuto")} (${L("steady is", "estable es")} 72)`;
      pb.forEach((b, k) => { const p = PLAYERS[k]; b.textContent = `${S.on[k] ? "♪ " : ""}${P(p.name)} · ${P(p.job)}`; b.setAttribute("aria-pressed", S.sel === k); });
      nextB.hidden = !(n === 4 && S.i < CONCERTS.length - 1); again.hidden = !(n === 4 && S.i === CONCERTS.length - 1);
    }
    function choose(k) {
      S.sel = k; S.step = 0; path.innerHTML = ""; stops.innerHTML = ""; sfx.play("click");
      const [task, right, wrong] = routes()[k];
      taskBox.innerHTML = `<p><b>${P(PLAYERS[k].name)}:</b> ${P(task)}</p>`;
      if (S.on[k]) { right.forEach(s => path.append(el("li", "", P(s)))); msg.innerHTML = L("Already playing. Pick another player.", "Ya está tocando. Elige otro músico."); return paint(); }
      msg.innerHTML = L("Which stop comes first?", "¿Qué parada va primero?");
      shuffle(right.concat(wrong).map((_, i) => i), 31 + S.i * 7 + k).forEach(i => {
        const s = right.concat(wrong)[i], b = el("button", "", P(s)); b.type = "button";
        b.addEventListener("click", () => {
          if (i === S.step) {
            b.disabled = true; path.append(el("li", "", P(s))); S.step++; sfx.streak(S.step);
            msg.innerHTML = L("Connected. What comes next?", "Conectado. ¿Qué sigue?");
            if (S.step === right.length) finish(k);
          } else { sfx.play("wrong"); shake(b); msg.innerHTML = i >= right.length ? L("That stop is not part of this route.", "Esa parada no forma parte de esta ruta.") : L("That comes later. Something has to happen first.", "Eso va después. Antes tiene que pasar otra cosa."); }
        });
        stops.append(b);
      });
      paint();
    }
    function finish(k) {
      S.on[k] = true; stops.innerHTML = ""; sfx.play("levelup");
      const n = S.on.filter(Boolean).length;
      msg.innerHTML = n < 4 ? L(`${P(PLAYERS[k].name)} is in. The tempo settles to ${tempo()}.`, `Entra ${P(PLAYERS[k].name)}. El ritmo baja a ${tempo()}.`)
        : S.i < CONCERTS.length - 1 ? L("<b>All four in time.</b> Nerves, blood and cooling each did their own job.", "<b>Los cuatro a tiempo.</b> Nervios, sangre y refrigeración hicieron cada uno su parte.")
          : L("<b>Concert complete!</b> Think: which routes used a nerve, and which used the blood?", "<b>¡Concierto completo!</b> Piensa: ¿qué rutas usaron un nervio y cuáles la sangre?");
      if (n === 4 && S.i === CONCERTS.length - 1) { store.set("quartet", true); onBadge && onBadge(); }
      popIt(hud); paint();
    }
    function round() { taskBox.innerHTML = ""; path.innerHTML = ""; stops.innerHTML = ""; msg.innerHTML = L("Pick a silent player to repair their route.", "Elige un músico callado para reparar su ruta."); paint(); }
    round();
  }
}

/* the stage; without WebGL the buttons still play the whole game */
function scene(host, S, choose) {
  let figs = [], api = null;
  const ok = stage(host, { cam: [0, 4.6, 10.5], target: [0, 1.5, 0], fov: 40, auto: 0, wide: 1.6, bg: "#131a38" }, (st, sc) => {
    api = st;
    const ground = new T3.Mesh(new T3.CylinderGeometry(14, 14, 0.4, 64), M("#ffffff", { map: speckle("#1f4a3a", "#2c6a4e", "#123126", 6), roughness: 0.95 })); ground.position.y = -0.65; ground.receiveShadow = true; sc.add(ground);
    const deck = new T3.Mesh(new T3.CylinderGeometry(5.2, 5.4, 0.45, 48), M("#7a4d2b", { roughness: 0.7 })); deck.position.y = -0.22; deck.receiveShadow = true; sc.add(deck);
    const arch = new T3.Mesh(new T3.TorusGeometry(5, 0.16, 12, 80, Math.PI), M("#c9d6e2")); arch.position.set(0, 0, -2); sc.add(arch);
    const bulbs = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, b = new T3.Mesh(new T3.SphereGeometry(0.13, 12, 10), M("#ffe9a8", { emissive: C("#7a5a10") })); b.position.set(Math.cos(a) * 5, Math.sin(a) * 5, -2); sc.add(b); bulbs.push(b); }
    const heads = []; for (let i = 0; i < 70; i++) { const h = new T3.Mesh(new T3.SphereGeometry(0.22, 10, 8), M(["#3b4a7a", "#5a3f6e", "#2f5c66"][i % 3])); const a = Math.random() * Math.PI - Math.PI / 2, r = 6.2 + Math.random() * 3; h.position.set(Math.sin(a) * r * 1.2, -0.1, Math.cos(a) * r * 0.55 + 1.5); sc.add(h); heads.push(h); }
    figs = PLAYERS.map((p, k) => {
      const g = new T3.Group(); g.position.set(-3.3 + k * 2.2, 0, k === 0 || k === 3 ? 0.5 : -0.5); sc.add(g);
      const skin = M("#f0c09a"), cloth = M(p.color, { roughness: 0.55 });
      const body = new T3.Mesh(new T3.CylinderGeometry(0.32, 0.45, 1.2, 20), cloth); body.position.y = 0.85; body.castShadow = true; g.add(body);
      const head = new T3.Mesh(new T3.SphereGeometry(0.34, 20, 16), skin); head.position.y = 1.8; head.castShadow = true; g.add(head);
      const arms = [-1, 1].map(s => { const a = new T3.Group(); a.position.set(s * 0.38, 1.3, 0); const m = new T3.Mesh(new T3.CylinderGeometry(0.09, 0.09, 0.7, 10), skin); m.position.y = -0.3; a.add(m); a.rotation.z = s * 0.5; g.add(a); return a; });
      let tool;
      if (k === 0) { tool = new T3.Mesh(new T3.BoxGeometry(1.15, 0.18, 0.4), M("#eafcff")); tool.position.set(0, 0.95, 0.55); }
      else if (k === 1) { tool = new T3.Mesh(new T3.CylinderGeometry(0.5, 0.5, 0.45, 24), M("#d8485a")); tool.position.set(0, 0.45, 0.65); }
      else if (k === 2) { tool = new T3.Mesh(new T3.SphereGeometry(0.42, 20, 16), M("#8a5a2b")); tool.scale.set(0.8, 1.25, 0.35); tool.position.set(0.1, 0.9, 0.5); const neck = new T3.Mesh(new T3.BoxGeometry(0.1, 1.2, 0.08), M("#3a2410")); neck.position.set(0.1, 1.65, 0.5); g.add(neck); }
      else { tool = new T3.Mesh(new T3.SphereGeometry(0.24, 16, 12), M("#3fbf7a")); tool.position.set(0.62, 1.25, 0.35); }
      g.add(tool);
      const pad = new T3.Mesh(new T3.TorusGeometry(0.75, 0.06, 10, 40), M("#556070", { emissive: C("#000000") })); pad.rotation.x = Math.PI / 2; pad.position.y = 0.05; g.add(pad);
      const halo = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,240,190"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0 })); halo.scale.set(3, 3, 1); halo.position.y = 1.2; g.add(halo);
      const name = labelSprite(T3, L(...p.name), p.color); name.position.set(0, 2.65, 0); name.scale.multiplyScalar(1.15); g.add(name);
      g.traverse(o => (o.userData.k = k));
      return { g, arms, tool, pad, halo, head };
    });
    let time = 0;
    st.tick = dt => {
      dt = Math.max(0, dt); time += dt;
      const n = S.on.filter(Boolean).length, tempo = TEMPOS[n] / 60, slow = reduced() ? 0 : 1;
      figs.forEach((f, k) => {
        const on = S.on[k], beat = Math.abs(Math.sin(time * Math.PI * tempo * PLAYERS[k].beat)) * slow;
        f.g.position.y = on ? beat * 0.14 : 0;
        f.arms.forEach((a, j) => { a.rotation.z = (j ? 1 : -1) * (0.5 + (on ? beat * 0.9 : 0)); });
        f.tool.rotation.z = on ? Math.sin(time * 6 * tempo) * 0.12 * slow : 0;
        f.pad.material.emissive.set(on ? PLAYERS[k].color : S.sel === k ? "#666666" : "#000000").convertSRGBToLinear();
        f.halo.material.opacity = on ? 0.18 + beat * 0.22 : 0;
        f.head.rotation.z = on ? Math.sin(time * Math.PI * tempo) * 0.14 * slow : 0;
      });
      bulbs.forEach((b, i) => b.scale.setScalar(n > i % 4 ? 1.25 : 0.8));
      heads.forEach((h, i) => (h.position.y = -0.1 + (n ? Math.abs(Math.sin(time * Math.PI * tempo + i)) * 0.08 * n * slow : 0)));
    };
  });
  if (!ok) { host.style.height = "auto"; return; }
  let down = null;
  host.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  host.addEventListener("click", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || !api.camera) return;
    const r = host.querySelector("canvas").getBoundingClientRect(), ray = new T3.Raycaster();
    ray.setFromCamera(new T3.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), api.camera);
    const hit = ray.intersectObjects(figs.map(f => f.g), true).find(h => h.object.userData.k !== undefined && h.object.type === "Mesh");
    if (hit) choose(hit.object.userData.k);
  });
}
