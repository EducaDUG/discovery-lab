/* Echo Foundry: tune the paper ribs of a harbour roof until it carries its load. Ping it to hear and see how stiff it is.
   Each roof that holds adds an instrument to the harbour concert. No lives, no timer; the 3D scene only draws the state. */
import { L, P, el, btn, popIt, shake, reduced } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { stage, C, M, T3, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";

/* span and load set how hard the roof is to hold; gap is the widest strip allowed between ribs (the roof is 12 wide) */
export const ROOFS = [
  { name: ["Boathouse", "Caseta de barcas"], voice: ["drum", "tambor"], span: 3, load: 10, limit: 6, budget: 8, gap: 12, tip: ["Find out which rib direction stiffens the roof.", "Descubre qué dirección de los nervios endurece el tejado."] },
  { name: ["Fish market", "Lonja"], voice: ["bass", "bajo"], span: 4, load: 10, limit: 6, budget: 12, gap: 12, tip: ["A longer span sags much more. Depth may help.", "Un vano más largo se dobla mucho más. La profundidad puede ayudar."] },
  { name: ["Library", "Biblioteca"], voice: ["marimba", "marimba"], span: 4, load: 10, limit: 6, budget: 12, gap: 2.5, tip: ["New rule: rain pools if ribs are too far apart.", "Regla nueva: el agua se encharca si los nervios quedan muy separados."] },
  { name: ["Bandstand", "Quiosco de música"], voice: ["flute", "flauta"], span: 5, load: 8, limit: 6, budget: 14, gap: 2.5, tip: ["Long and rainy: balance number against depth.", "Largo y lluvioso: equilibra número y profundidad."] },
  { name: ["Lighthouse shop", "Tienda del faro"], voice: ["bells", "campanas"], span: 6, load: 8, limit: 7, budget: 16, gap: 2, tip: ["The widest span of the harbour.", "El vano más largo del puerto."] }
];
export const stiffness = d => 1 + (d.along ? 0.6 * d.n * d.depth * d.depth : 0.03 * d.n * d.depth);
export const judge = (roof, d) => {
  const paper = d.n * d.depth, sag = roof.load * roof.span ** 3 / (10 * stiffness(d)), gap = 12 / (d.n + 1);
  return { paper, sag, gap, over: paper > roof.budget, sags: sag > roof.limit, pools: gap > roof.gap + 0.001 };
};

function concert() {
  let ctx = null, step = 0;
  const tone = (f, dur, type, vol, when = 0) => {
    if (!sfx.isOn() || document.hidden) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = ctx || new AC(); if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25];
  const PARTS = [
    s => s % 4 === 0 && tone(90, 0.16, "sine", 0.1),
    s => s % 4 === 2 && tone([130.8, 130.8, 174.6, 196][Math.floor(s / 4) % 4], 0.4, "triangle", 0.07),
    s => s % 2 === 0 && tone(SCALE[[0, 2, 3, 2, 4, 3, 2, 1][(s / 2) % 8]], 0.22, "triangle", 0.04),
    s => s % 8 === 3 && tone(SCALE[[3, 5][(s >> 3) % 2]] * 2, 0.7, "sine", 0.035),
    s => s % 8 === 6 && tone(1318.5, 0.9, "sine", 0.022)
  ];
  return { ping: k => { const f = 180 * Math.sqrt(k); tone(f, 0.9, "sine", 0.12); tone(f * 2.01, 0.4, "triangle", 0.04); }, beat: n => { step = (step + 1) % 32; for (let i = 0; i < n; i++) PARTS[i](step); } };
}

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Echo Foundry: tune the harbour roofs", "La fragua del eco: afina los tejados del puerto")),
    el("p", "", L("Five harbour roofs are made of thin paper. <b>1.</b> Choose how the folded ribs run, how many and how deep. <b>2.</b> <b>Ping</b> the roof: a stiffer roof rings higher and ripples less. <b>3.</b> <b>Load</b> it. Every roof that holds adds an instrument to the harbour concert.", "Cinco tejados del puerto son de papel fino. <b>1.</b> Elige cómo van los nervios plegados, cuántos y cómo de profundos. <b>2.</b> Haz <b>sonar</b> el tejado: uno más rígido suena más agudo y ondula menos. <b>3.</b> <b>Cárgalo</b>. Cada tejado que aguanta suma un instrumento al concierto.")),
    el("p", "caption", L("Take your time. A sagging roof just goes back on the bench. Numbers are a simplified model, not building rules.", "Sin prisa. Un tejado que se hunde vuelve al banco de trabajo. Los números son un modelo simplificado, no normas de construcción.")));
  const area = el("div");
  const start = btn(L("Open the foundry", "Abrir la fragua"), () => { card.hidden = true; play(); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r0 = el("div", "row"); r0.append(start, muteButton(getLang())); card.append(r0);
  host.append(card, area);
  let timer = 0;

  function play() {
    clearInterval(timer); area.innerHTML = "";
    const S = { i: 0, n: 2, depth: 1, along: false, load: false, ping: 0, done: 0, busy: false, result: null };
    const music = concert(), tried = [];
    const hud = el("div", "box"), view = el("div", "stage3d"), controls = el("div"), msg = el("div", "box box--key"), acts = el("div", "row");
    msg.setAttribute("aria-live", "polite");
    view.style.height = "min(72vw, 440px)"; view.setAttribute("role", "img"); view.setAttribute("aria-label", L("A paper roof on two walls in a harbour at dusk. Its ribs and sag follow your choices; the readings are written below.", "Un tejado de papel sobre dos muros en un puerto al atardecer. Los nervios y la flecha siguen tus elecciones; las lecturas están escritas debajo."));
    area.append(hud, view, controls, msg, acts);
    const S3 = scene(view, S);
    const group = (title, opts, get, set) => {
      const box = el("div"), row = el("div", "chips"); box.append(el("p", "", `<b>${title}</b>`), row);
      const bs = opts.map(([t, v]) => { const b = el("button", "", t); b.type = "button"; b.addEventListener("click", () => { if (S.busy) return; set(v); S.load = false; S.result = null; sfx.play("click"); paint(); }); row.append(b); return [b, v]; });
      controls.append(box); return () => bs.forEach(([b, v]) => b.setAttribute("aria-pressed", get() === v));
    };
    const paints = [
      group(L("Rib direction", "Dirección de los nervios"), [[L("Wall to wall (along the span)", "De muro a muro (a lo largo del vano)"), true], [L("Front to back (across the span)", "De delante a atrás (atravesados)"), false]], () => S.along, v => (S.along = v)),
      group(L("Number of ribs", "Número de nervios"), [1, 2, 3, 4, 5, 6, 7, 8].map(v => [String(v), v]), () => S.n, v => (S.n = v)),
      group(L("Fold depth", "Profundidad del pliegue"), [[L("Shallow", "Poco"), 1], [L("Medium", "Medio"), 2], [L("Deep", "Mucho"), 3]], () => S.depth, v => (S.depth = v))
    ];
    const pingB = btn(L("Ping the roof", "Hacer sonar el tejado"), () => {
      const k = stiffness(S); S.ping = 1; music.ping(k);
      msg.innerHTML = `${L("Ping!", "¡Tin!")} ${L("Note", "Nota")}: <b>${Math.round(180 * Math.sqrt(k))} Hz</b> · ${L("ripple size", "tamaño de la onda")}: <b>${(10 / Math.sqrt(k)).toFixed(1)}</b>. ${L("Higher note and smaller ripple mean a stiffer roof.", "Nota más aguda y onda más pequeña indican un tejado más rígido.")}`;
    });
    const loadB = btn(L("Load the roof", "Cargar el tejado"), () => test(), "b--amber");
    const nextB = btn(L("Next roof", "Siguiente tejado"), () => { S.i++; S.load = false; S.result = null; tried.length = 0; msg.innerHTML = P(ROOFS[S.i].tip); paint(); }, "b--amber");
    const again = btn(L("Play again", "Jugar otra vez"), () => play(), "b--ghost"); again.setAttribute("data-game-play", "");
    acts.append(pingB, loadB, nextB, again, muteButton(getLang()));
    function test() {
      if (S.busy) return;
      const roof = ROOFS[S.i], r = judge(roof, S);
      if (r.over) { shake(controls); sfx.play("wrong"); msg.innerHTML = L(`That needs ${r.paper} paper units and you have ${roof.budget}. Use fewer or shallower ribs.`, `Eso gasta ${r.paper} unidades de papel y tienes ${roof.budget}. Usa menos nervios o menos profundos.`); return; }
      const twin = tried.find(t => [t.n !== S.n, t.depth !== S.depth, t.along !== S.along].filter(Boolean).length === 1);
      tried.push({ n: S.n, depth: S.depth, along: S.along, sag: r.sag });
      const fair = twin ? `<br><span class="caption">${L(`Fair comparison: you changed one thing and the sag went from ${twin.sag.toFixed(1)} to ${r.sag.toFixed(1)}.`, `Comparación justa: cambiaste una cosa y la flecha pasó de ${twin.sag.toFixed(1)} a ${r.sag.toFixed(1)}.`)}</span>` : "";
      S.load = true; S.result = r; S.busy = true; paint();
      setTimeout(() => {
        S.busy = false; if (!view.isConnected) return;
        if (r.sags || r.pools) {
          shake(view); sfx.play("wrong");
          msg.innerHTML = (r.sags ? L(`Sag ${r.sag.toFixed(1)}, limit ${roof.limit}. ${S.along ? "More depth puts paper further from the middle." : "Which way do the ribs need to run to hold up the middle?"}`, `Flecha ${r.sag.toFixed(1)}, límite ${roof.limit}. ${S.along ? "Más profundidad aleja el papel del centro." : "¿Hacia dónde deben ir los nervios para sostener el centro?"}`) : L(`It holds the weight, but the strips between ribs are ${r.gap.toFixed(1)} wide (limit ${roof.gap}). Rain pools there.`, `Aguanta el peso, pero las franjas entre nervios miden ${r.gap.toFixed(1)} (límite ${roof.gap}). El agua se encharca.`)) + fair;
        } else {
          S.done = Math.max(S.done, S.i + 1); sfx.play("levelup");
          msg.innerHTML = `<b>✓ ${P(roof.name)}!</b> ${L(`Sag ${r.sag.toFixed(1)} with ${r.paper} paper units. The ${P(roof.voice)} joins the concert.`, `Flecha ${r.sag.toFixed(1)} con ${r.paper} unidades de papel. Se une al concierto: ${P(roof.voice)}.`)}${fair}`;
          if (S.done === ROOFS.length) { store.set("concert", true); onBadge && onBadge(); msg.insertAdjacentHTML("beforeend", `<p><b>${L("The whole harbour is playing!", "¡Suena todo el puerto!")}</b> ${L("Think: what did the ribs do, and what can a paper model NOT tell you about a real roof?", "Piensa: ¿qué hicieron los nervios y qué NO puede decirte un modelo de papel sobre un tejado real?")}</p>`); }
        }
        popIt(hud); paint();
      }, reduced() ? 60 : 900);
    }
    function paint() {
      const roof = ROOFS[S.i], r = judge(roof, S), won = S.done > S.i;
      hud.innerHTML = `<b>${L("Roof", "Tejado")} ${S.i + 1}/${ROOFS.length}: ${P(roof.name)}</b> · ${L("span", "vano")} ${roof.span} · ${L("load", "carga")} ${roof.load}<br>${L("Paper", "Papel")}: <b class="${r.over ? "warn" : ""}">${r.paper}/${roof.budget}</b> · ${L("Sag limit", "Flecha máxima")}: <b>${roof.limit}</b> · ${L("Strip between ribs", "Franja entre nervios")}: <b>${r.gap.toFixed(1)}</b>${roof.gap < 12 ? ` (${L("limit", "límite")} ${roof.gap})` : ""}${S.result ? ` · ${L("Measured sag", "Flecha medida")}: <b>${S.result.sag.toFixed(1)}</b>` : ""}<br>${L("Concert", "Concierto")}: ${ROOFS.map((x, i) => `<span style="opacity:${i < S.done ? 1 : 0.35}">${i < S.done ? "♪" : "·"} ${P(x.voice)}</span>`).join(" ")}`;
      paints.forEach(f => f());
      nextB.hidden = !(won && S.i < ROOFS.length - 1); loadB.hidden = won; again.hidden = S.done < ROOFS.length;
      S3 && S3();
    }
    msg.innerHTML = P(ROOFS[0].tip);
    paint();
    timer = setInterval(() => {
      if (!view.isConnected) return clearInterval(timer);
      const r = view.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      music.beat(S.done);
    }, 160);
  }
}

/* the harbour and the test roof; returns a rebuild function, or null without WebGL (the buttons still play the game) */
function scene(host, S) {
  let rig = null, sheet = null, ribs = [], crates = null, homes = [];
  const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m);
  const st = stage(host, { cam: [0, 4.6, 8.4], target: [0, 1.4, -0.8], fov: 42, auto: 0, wide: 1.5, bg: "#1b1f45" }, (s, sc) => {
    const sea = box(40, 0.2, 30, M("#08233f", { roughness: 0.25, metalness: 0.5 })); sea.position.y = -0.5; sea.receiveShadow = true; sc.add(sea);
    for (let i = 0; i < 22; i++) { const plank = box(0.48, 0.4, 5, M(["#5b3c28", "#6a4730", "#503423"][i % 3], { roughness: 0.9 })); plank.position.set(-5.25 + i * 0.5, -0.2, 0); plank.receiveShadow = true; sc.add(plank); }
    const back = box(15, 0.9, 1.8, M("#3a3f55", { roughness: 1 })); back.position.set(0, -0.15, -4.6); sc.add(back);
    const glow = (rgb, k) => { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, rgb), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); sp.scale.set(k, k, 1); sc.add(sp); return sp; };
    for (const x of [-5.5, 5.5]) { const pole = new T3.Mesh(new T3.CylinderGeometry(0.06, 0.08, 2.4, 10), M("#20242f")); pole.position.set(x, 1.2, 1.4); sc.add(pole); glow("255,200,110", 1.4).position.set(x, 2.5, 1.4); }
    for (let i = 0; i < 70; i++) glow("220,235,255", 0.07 + (i % 5) * 0.025).position.set(((i * 7.3) % 24) - 12, 3.4 + ((i * 1.9) % 4.5), -9);
    for (let i = 0; i < 22; i++) { const ripple = box(0.9 + (i % 3) * 0.5, 0.01, 0.05, new T3.MeshBasicMaterial({ color: C(i % 4 ? "#2f6c9a" : "#d89a5c"), transparent: true, opacity: 0.6 })); ripple.position.set(((i * 5.7) % 16) - 8, -0.38, ((i * 2.3) % 9) - 3); sc.add(ripple); }
    const sun = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,170,110"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); sun.position.set(7, 1.4, -11); sun.scale.set(6, 6, 1); sc.add(sun);
    const cols = ["#c65f48", "#3f8f9c", "#d6a24a", "#8a6bb0", "#e4e0d4"];
    ROOFS.forEach((r, i) => {
      const g = new T3.Group(), body = box(1.2, 0.9 + (i === 4 ? 1 : 0), 0.9, M(cols[i])); body.position.y = body.geometry.parameters.height / 2; g.add(body);
      const roof = new T3.Mesh(new T3.ConeGeometry(0.95, 0.55, 4), M("#31364f")); roof.rotation.y = Math.PI / 4; roof.position.y = body.geometry.parameters.height + 0.27; g.add(roof);
      const win = box(0.5, 0.3, 0.02, new T3.MeshBasicMaterial({ color: C("#222a44") })); win.position.set(0, 0.5, 0.47); g.add(win);
      const note = labelSprite(T3, "♪", "#ffd48a"); note.visible = false; note.position.y = 2.2; note.scale.multiplyScalar(1.5); g.add(note);
      g.position.set(-5.4 + i * 2.7, 0.3, -4.5); g.scale.setScalar(1.35); sc.add(g); homes.push({ g, win, note });
    });
    for (let i = 0; i < 14; i++) { const post = new T3.Mesh(new T3.CylinderGeometry(0.07, 0.07, 0.7, 10), M("#5a4030")); post.position.set(-5.3 + i * 0.82, 0.1, 2.5); sc.add(post); }
    rig = new T3.Group(); sc.add(rig);
    for (const x of [-2.6, 2.6]) { const wall = box(0.3, 1.5, 3.1, M("#b9b2a4", { roughness: 0.9 })); wall.position.set(x, 0.75, 0); wall.castShadow = true; rig.add(wall); }
    const g = new T3.PlaneGeometry(5.3, 3, 40, 24); g.rotateX(-Math.PI / 2);
    sheet = new T3.Mesh(g, M("#f4efe0", { side: T3.DoubleSide, roughness: 0.85 })); sheet.position.y = 1.52; sheet.castShadow = true; sheet.receiveShadow = true; rig.add(sheet);
    crates = new T3.Group(); const wood = M("#9a6a3a");
    [[-0.55, 0], [0.55, 0], [0, 0.62]].forEach(([x, y]) => { const c = box(0.9, 0.55, 0.9, wood); c.position.set(x, y, 0); c.castShadow = true; crates.add(c); }); rig.add(crates);
    let shown = 0;
    s.tick = (dt, t) => {
      const want = S.load && S.result ? Math.min(1.15, S.result.sag * 0.06) : 0.012 * (ROOFS[S.i].span ** 3) / stiffness(S);
      shown += (want - shown) * Math.min(1, dt * 5);
      if (S.ping > 0) S.ping = Math.max(0, S.ping - dt * 0.7);
      const amp = reduced() ? S.ping * 0.05 : S.ping * 0.32 / Math.sqrt(stiffness(S));
      const y = (x, z) => -shown * Math.max(0, 1 - (x / 2.6) ** 2) + amp * Math.sin(Math.hypot(x, z) * 7 - t * (reduced() ? 0 : 14)) * Math.max(0, 1 - (x / 2.6) ** 2);
      const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i), p.getZ(i))); p.needsUpdate = true; sheet.geometry.computeVertexNormals();
      ribs.forEach(m => {
        const q = m.geometry.attributes.position, base = m.userData.base;
        for (let i = 0; i < q.count; i++) q.setY(i, base[i * 3 + 1] + y(base[i * 3] + m.position.x, base[i * 3 + 2] + m.position.z));
        q.needsUpdate = true;
      });
      crates.position.y = 1.52 + (S.load ? 0.3 - shown : 2.4); crates.visible = S.load;
      homes.forEach((h, i) => { const on = i < S.done; h.win.material.color.copy(C(on ? "#ffd48a" : "#222a44")); h.note.visible = on; h.note.position.y = 2.2 + (reduced() ? 0 : Math.sin(t * 3 + i) * 0.15); h.g.position.y = 0.3 + (i === S.i ? 0.25 : 0); });
    };
  });
  if (!st) { host.style.height = "auto"; return null; }
  const mat = M("#ffb35c", { roughness: 0.6 });
  let key = "";
  return () => {
    const k = `${S.n}${S.depth}${S.along}`; if (k === key) return; key = k;
    ribs.forEach(m => { rig.remove(m); m.geometry.dispose(); }); ribs = [];
    const h = 0.09 * S.depth;
    for (let i = 0; i < S.n; i++) {
      const at = (i + 1) / (S.n + 1) - 0.5;
      const m = S.along ? box(5.3, h, 0.09, mat) : box(0.09, h, 3, mat);
      if (S.along) { const g = new T3.BoxGeometry(5.3, h, 0.09, 40, 1, 1); m.geometry.dispose(); m.geometry = g; m.position.set(0, 1.52, at * 3); }
      else { const g = new T3.BoxGeometry(0.09, h, 3, 1, 1, 24); m.geometry.dispose(); m.geometry = g; m.position.set(at * 5.2, 1.52, 0); }
      for (let v = 0, p = m.geometry.attributes.position; v < p.count; v++) p.setY(v, p.getY(v) + h / 2);
      m.userData.base = Float32Array.from(m.geometry.attributes.position.array); m.castShadow = true; rig.add(m); ribs.push(m);
    }
  };
}
