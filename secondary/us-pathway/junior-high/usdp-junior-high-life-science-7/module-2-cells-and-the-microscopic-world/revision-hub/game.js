/* Leaf Mender: two jobs, one torn leaf. The water keeper opens two of three veins; the cell builder copies DNA, then divides
   a firm cell into a gap beside it. No lives, no timer, nothing to lose. The clock is setInterval; 3D only draws the state. */
import { L, P, el, btn, toast, reduced, popIt, shake } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { stage, bench, C, M, T3, labelSprite } from "../../../../../../engine/hub/stage3d.js?v=2";

const R = 3, VEINS = [["Left vein", "Vena izquierda"], ["Middle vein", "Vena central"], ["Right vein", "Vena derecha"]];
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const TEAR = ["0,-3", "1,-3", "2,-3", "0,-2", "1,-2", "2,-2", "1,-1", "-1,-1", "3,-1", "-2,1", "-3,2", "2,1"];
const pos = c => ({ x: (c.q + c.r / 2) * 0.92, z: c.r * 0.8 });
const veinOf = c => { const x = c.q + c.r / 2; return x < -0.75 ? 0 : x > 0.75 ? 2 : 1; };

function fresh() {
  const cells = [];
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) cells.push({ q, r, id: q + "," + r });
  const by = {}; cells.forEach(c => { by[c.id] = c; c.alive = !TEAR.includes(c.id); c.w = 0.5; c.copy = 0; c.vein = veinOf(c); });
  return { cells, by, open: [true, true, false], salty: -1, t: 0, nextSalt: 22, sel: null, filled: 0, over: false };
}
const gapsBeside = (S, c) => DIRS.map(d => S.by[(c.q + d[0]) + "," + (c.r + d[1])]).filter(n => n && !n.alive);
const builders = S => S.cells.filter(c => c.alive && gapsBeside(S, c).length);

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Leaf Mender: a two-job repair crew", "Reparahojas: un equipo de dos")),
    el("p", "", L("A leaf has been torn. <b>Water keeper:</b> only two of the three veins can be open at once. Sometimes a vein turns salty, and salty water pulls water out of cells. <b>Cell builder:</b> pick a firm cell at the edge of the tear, copy its DNA, then divide it into the gap. Play with a partner, one job each, or do both yourself.", "Se ha roto una hoja. <b>Guardián del agua:</b> solo dos de las tres venas pueden estar abiertas. A veces una vena se vuelve salada, y el agua salada saca agua de las células. <b>Constructor:</b> elige una célula firme al borde de la rotura, copia su ADN y divídela hacia el hueco. Jugad en pareja, un trabajo cada uno, o haz los dos.")),
    el("p", "caption", L("Keys: 1 2 3 open and close veins · ← → choose a cell · C copy DNA · Space divide. Or tap the buttons and the cells.", "Teclas: 1 2 3 abren y cierran venas · ← → eligen célula · C copia el ADN · Espacio divide. O toca los botones y las células.")));
  const area = el("div");
  const start = btn(L("Start mending", "Empezar a reparar"), () => { card.hidden = true; play(); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r0 = el("div", "row"); r0.append(start, muteButton(getLang())); card.append(r0);
  host.append(card, area);
  let timer = 0, key = null;

  function play() {
    clearInterval(timer); if (key) removeEventListener("keydown", key);
    area.innerHTML = "";
    const S = fresh();
    const goal = TEAR.length;
    const hud = el("div", "box"), view = el("div", "stage3d"), gates = el("div", "row"), acts = el("div", "row"), msg = el("div", "box box--key");
    hud.setAttribute("aria-live", "off"); msg.setAttribute("aria-live", "polite");
    view.style.height = "min(62vw, 420px)"; view.setAttribute("aria-label", L("The torn leaf. The panel above gives the same information.", "La hoja rota. El panel de arriba da la misma información."));
    area.append(hud, view, gates, acts, msg);
    const say = t => { msg.innerHTML = t; };
    const gateBtns = VEINS.map((v, i) => { const b = btn("", () => toggle(i), "b--ghost"); gates.append(b); return b; });
    const bPrev = btn("←", () => move(-1), "b--ghost"), bNext = btn("→", () => move(1), "b--ghost");
    bPrev.setAttribute("aria-label", L("Previous cell", "Célula anterior")); bNext.setAttribute("aria-label", L("Next cell", "Célula siguiente"));
    const bCopy = btn(L("Copy DNA", "Copiar ADN"), () => copy()), bDiv = btn(L("Divide", "Dividir"), () => divide(), "b--amber");
    const again = btn(L("Mend another leaf", "Reparar otra hoja"), () => play(), "b--ghost"); again.setAttribute("data-game-play", ""); again.hidden = true;
    acts.append(bPrev, bNext, bCopy, bDiv, again, muteButton(getLang()));
    const draw = view3d(view, S, id => { const c = S.by[id]; if (c && c.alive) { S.sel = id; paint(); } });

    function toggle(i) {
      if (S.over) return;
      if (!S.open[i] && S.open.filter(Boolean).length >= 2) { shake(gates); return say(L("Only two veins can be open at once. Close one first.", "Solo pueden estar abiertas dos venas. Cierra una antes.")); }
      S.open[i] = !S.open[i]; sfx.play("click"); paint();
    }
    function move(d) {
      const list = builders(S); if (!list.length) return;
      const i = list.findIndex(c => c.id === S.sel); S.sel = list[(i + d + list.length) % list.length].id; paint();
    }
    function ready() { const c = S.by[S.sel]; return c && c.alive ? c : null; }
    function copy() {
      const c = ready(); if (!c || S.over) return say(L("Choose a cell at the edge of the tear first.", "Elige antes una célula al borde de la rotura."));
      if (!gapsBeside(S, c).length) return say(L("This cell has no gap beside it.", "Esta célula no tiene ningún hueco al lado."));
      if (c.w < 0.6) { shake(view); sfx.play("wrong"); return say(L("This cell is too soft. Send it fresh water first.", "Esta célula está demasiado blanda. Mándale agua dulce.")); }
      if (!c.copy) { c.copy = 0.001; sfx.play("click"); say(L("Copying the DNA…", "Copiando el ADN…")); }
    }
    function divide() {
      const c = ready(); if (!c || S.over) return;
      if (c.copy < 1) { shake(view); sfx.play("wrong"); return say(L("Not yet: the DNA must be copied first, or a new cell would miss its instructions.", "Todavía no: primero hay que copiar el ADN, o una célula nueva se quedaría sin instrucciones.")); }
      const g = gapsBeside(S, c); if (!g.length) { c.copy = 0; return say(L("That gap has already been filled. Choose another cell.", "Ese hueco ya está lleno. Elige otra célula.")); }
      const n = g[0]; n.alive = true; n.w = 0.3; n.copy = 0; n.born = S.t; c.copy = 0; c.w = Math.max(0.2, c.w - 0.25); S.filled++;
      sfx.play("correct"); popIt(hud);
      say(L("Two daughter cells, each with a copy of the DNA. The new one starts small and needs water.", "Dos células hijas, cada una con una copia del ADN. La nueva empieza pequeña y necesita agua."));
      if (S.filled === goal) finish(); else if (!gapsBeside(S, c).length) move(1);
      paint();
    }
    function finish() {
      S.over = true; clearInterval(timer); again.hidden = false; sfx.play("levelup");
      const secs = Math.round(S.t), best = Math.min(secs, store.get("gameBest", 1e9)); store.set("gameBest", best); onBadge && onBadge();
      say(`<b>${L("Leaf restored!", "¡Hoja restaurada!")}</b> ${L(`${goal} cells replaced in ${secs} seconds. Quickest so far: ${best}. Think: which came first each time, the DNA copy or the division, and why?`, `${goal} células repuestas en ${secs} segundos. Récord: ${best}. Piensa: ¿qué ocurrió siempre antes, la copia del ADN o la división, y por qué?`)}`);
    }
    function tick() {
      if (!view.isConnected) return clearInterval(timer);
      if (document.hidden) return;
      const dt = 0.2; S.t += dt;
      if (S.t >= S.nextSalt) {
        if (S.salty < 0) { S.salty = Math.floor(Math.random() * 3); S.nextSalt += 13; sfx.play("thud"); say(`<b>${P(VEINS[S.salty])} ${L("has turned salty!", "se ha vuelto salada!")}</b> ${L("Water will leave those cells by osmosis while it is open.", "Mientras esté abierta, el agua saldrá de esas células por ósmosis.")}`); }
        else { say(`${P(VEINS[S.salty])}: ${L("fresh water again.", "vuelve el agua dulce.")}`); S.salty = -1; S.nextSalt += 18; }
      }
      S.cells.forEach(c => {
        if (!c.alive) return;
        c.w += dt * (S.open[c.vein] ? (S.salty === c.vein ? -0.09 : 0.14) : -0.022);
        c.w = Math.max(0.08, Math.min(1, c.w));
        if (c.copy > 0 && c.copy < 1) { c.copy = Math.min(1, c.copy + dt / 2.5); if (c.copy === 1) { sfx.play("pickup"); if (c.id === S.sel) say(L("DNA copied. Now divide!", "ADN copiado. ¡Ahora divide!")); } }
      });
      paint();
    }
    function paint() {
      const c = ready();
      gateBtns.forEach((b, i) => { b.innerHTML = `${i + 1} · ${P(VEINS[i])}: ${S.open[i] ? L("open", "abierta") : L("closed", "cerrada")}${S.salty === i ? " · " + L("SALTY", "SALADA") : ""}`; b.setAttribute("aria-pressed", S.open[i]); b.classList.toggle("b--ghost", !S.open[i]); });
      const state = !c ? L("no cell chosen", "ninguna célula elegida") : `${P(VEINS[c.vein])} · ${c.w >= 0.6 ? L("firm", "firme") : c.w >= 0.3 ? L("softening", "ablandándose") : L("limp", "lacia")} (${Math.round(c.w * 100)} %) · ${c.copy >= 1 ? L("DNA copied", "ADN copiado") : c.copy > 0 ? L("copying…", "copiando…") : L("DNA not copied", "ADN sin copiar")}`;
      const text = `<b>${L("Cells replaced", "Células repuestas")}: ${S.filled}/${goal}</b> · ${L("Chosen cell", "Célula elegida")}: ${state}`;
      if (hud.innerHTML !== text) hud.innerHTML = text;
      draw();
    }
    key = e => {
      if (!view.isConnected) return removeEventListener("keydown", key);
      const box = host.getBoundingClientRect(); if (box.bottom < 0 || box.top > innerHeight || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (["1", "2", "3"].includes(e.key)) toggle(+e.key - 1);
      else if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
      else if (e.key.toLowerCase() === "c") copy(); else if (e.key === " " && document.activeElement.tagName !== "BUTTON") { e.preventDefault(); divide(); }
    };
    addEventListener("keydown", key);
    S.sel = builders(S)[0].id;
    say(L("Choose which two veins are open, firm up an edge cell, then copy its DNA.", "Elige las dos venas abiertas, pon firme una célula del borde y copia su ADN."));
    paint(); timer = setInterval(tick, 200);
  }
}

/* draws the state: 3D hex cells, or a flat picture where WebGL is missing */
function view3d(host, S, pick) {
  const meshes = {}, gapRings = {};
  let ring, dna, motes = [], veins = [];
  const stg = stage(host, {
    cam: [0, 6.6, 4.6], target: [0, 0, 0.1], fov: 42, auto: 0, wide: 1.35,
    onPick: rc => { const h = rc.intersectObjects(Object.values(meshes), false)[0]; if (h) pick(h.object.userData.id); }
  }, (s, sc) => {
    bench(sc, "#0f2634", 5.4);
    const shape = new T3.Shape(); shape.moveTo(0, -3.3); shape.bezierCurveTo(3.4, -2.6, 4, 1.4, 0, 3.9); shape.bezierCurveTo(-4, 1.4, -3.4, -2.6, 0, -3.3);
    const leaf = new T3.Mesh(new T3.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), M("#1f5a34", { roughness: 0.7 })); leaf.rotation.x = Math.PI / 2; leaf.position.y = 0.09; leaf.receiveShadow = true; sc.add(leaf);
    [-1.6, 0, 1.6].forEach((x, i) => {
      const curve = new T3.CatmullRomCurve3([new T3.Vector3(0, 0.12, 3.7), new T3.Vector3(x * 0.5, 0.12, 2.2), new T3.Vector3(x, 0.12, 0), new T3.Vector3(x * 0.8, 0.12, -2.3)]);
      const v = new T3.Mesh(new T3.TubeGeometry(curve, 40, 0.09, 8), M("#4fc3ff", { emissive: C("#0a4a70") })); sc.add(v); veins.push(v);
      for (let k = 0; k < 7; k++) { const d = new T3.Mesh(new T3.SphereGeometry(0.09, 10, 8), new T3.MeshBasicMaterial({ color: C("#d8f4ff") })); d.userData = { i, curve, off: k / 7 }; sc.add(d); motes.push(d); }
      const lab = labelSprite(T3, String(i + 1), "#bfe9ff"); lab.position.set(x * 0.9, 0.5, 3); lab.scale.multiplyScalar(0.55); sc.add(lab);
    });
    const hex = new T3.CylinderGeometry(0.5, 0.52, 1, 6);
    S.cells.forEach(c => {
      const p = pos(c);
      const m = new T3.Mesh(hex, M("#4fc463", { roughness: 0.45 })); m.position.set(p.x, 0.3, p.z); m.castShadow = true; m.receiveShadow = true; m.userData.id = c.id; sc.add(m); meshes[c.id] = m;
      const nu = new T3.Mesh(new T3.SphereGeometry(0.13, 14, 10), M("#8d63d9")); nu.position.y = 0.52; m.add(nu); m.userData.nu = nu;
      const n2 = nu.clone(); n2.visible = false; m.add(n2); m.userData.n2 = n2;
      const g = new T3.Mesh(new T3.TorusGeometry(0.34, 0.03, 6, 6), M("#ff8fb3", { emissive: C("#5a1030") })); g.rotation.x = Math.PI / 2; g.position.set(p.x, 0.16, p.z); sc.add(g); gapRings[c.id] = g;
    });
    ring = new T3.Mesh(new T3.TorusGeometry(0.55, 0.06, 8, 6), new T3.MeshBasicMaterial({ color: C("#ffc45c") })); ring.rotation.x = Math.PI / 2; sc.add(ring);
    s.tick = (dt, t) => {
      const still = reduced();
      motes.forEach(d => { d.visible = S.open[d.userData.i]; d.position.copy(d.userData.curve.getPoint(((still ? 0 : t * 0.3) + d.userData.off) % 1)); d.position.y = 0.2; });
      veins.forEach((v, i) => v.material.color.copy(C(S.salty === i ? "#f4f4f4" : S.open[i] ? "#4fc3ff" : "#35566b")));
      S.cells.forEach(c => {
        const m = meshes[c.id]; if (!c.alive) return;
        const h = 0.16 + c.w * 0.42; m.scale.y += (h - m.scale.y) * Math.min(1, dt * 6); m.position.y = 0.1 + m.scale.y / 2;
        m.userData.nu.scale.y = m.userData.n2.scale.y = 1 / Math.max(0.2, m.scale.y);
        const split = c.copy * 0.15; m.userData.nu.position.x = -split; m.userData.n2.position.set(split, 0.52, 0); m.userData.n2.visible = c.copy > 0;
      });
      if (!still) ring.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
    };
  });
  let svg = null;
  if (!stg) {
    host.innerHTML = ""; host.style.height = "auto"; svg = el("div"); host.append(svg);
    svg.addEventListener("click", e => { const id = e.target.getAttribute && e.target.getAttribute("data-id"); if (id) pick(id); });
  }
  return () => {
    if (svg) {
      svg.innerHTML = `<svg viewBox="-3.6 -3.1 7.2 6.2" style="width:100%;max-width:520px">${S.cells.map(c => { const p = pos(c); return `<circle data-id="${c.id}" cx="${p.x}" cy="${p.z}" r="0.42" fill="${!c.alive ? "none" : c.w >= 0.6 ? "#43c463" : c.w >= 0.3 ? "#b9b84a" : "#8a6a3a"}" stroke="${c.id === S.sel ? "#ffc45c" : c.alive ? "#0a111b" : "#ff8fb3"}" stroke-width="${c.id === S.sel ? 0.12 : 0.05}"/>`; }).join("")}</svg>`;
      return;
    }
    S.cells.forEach(c => {
      const m = meshes[c.id]; if (!m) return;
      if (c.alive && !m.visible) m.scale.y = 0.05;
      m.visible = c.alive; gapRings[c.id].visible = !c.alive;
      if (c.alive) m.material.color.copy(C(c.w >= 0.6 ? "#1f8a3c" : c.w >= 0.3 ? "#8f8a1e" : "#6b4a1e"));
    });
    const s = S.by[S.sel]; ring.visible = !!s;
    if (s) { const p = pos(s); ring.position.set(p.x, 0.16 + s.w * 0.42 + 0.14, p.z); }
  };
}
