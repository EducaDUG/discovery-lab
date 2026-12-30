/* Wildlife Garden Photojournalist: walk a first-person garden, photograph the counterexample to an over-strong headline, then repair the headline.
   No lives, no time limit. Game state never depends on the 3D layer: without WebGL the same five assignments play as a text version. */
import { L, P, el, btn, toast, reduced, shuffle, shake, popIt } from "../../../../../../engine/hub/hub.js?v=4";
import { sfx, muteButton } from "../../../../../../engine/game/audio.js?v=22";
import { getLang } from "../../../../../../engine/i18n.js?v=10";

const MISSIONS = [
  { key: "sunflower", area: ["the sunny bed", "el parterre soleado"], at: [-9, -8], head: ["“Every sunflower in the sunny bed is tall!”", "«¡Todos los girasoles del parterre soleado son altos!»"], clue: ["Look along the sunny bed for one that does not fit.", "Busca en el parterre soleado uno que no encaje."], found: ["A short sunflower: one is enough to break “every”.", "Un girasol bajo: basta uno para romper el «todos»."],
    fix: ["Most sunflowers in this bed are tall, but at least one is short.", "La mayoría de girasoles de este parterre son altos, pero al menos uno es bajo."], wrong: [["Sunflowers in sunny beds are always short.", "Los girasoles de parterres soleados siempre son bajos."], ["Sunlight makes every sunflower grow tall.", "La luz del sol hace crecer alto a todo girasol."]] },
  { key: "snail", area: ["the stone path", "el camino de piedras"], at: [8, -7], head: ["“Snails always hide under leaves in the daytime!”", "«¡Los caracoles siempre se esconden bajo las hojas de día!»"], clue: ["Some snails are under leaves. Find one that is not.", "Algunos caracoles están bajo hojas. Encuentra uno que no."], found: ["A snail out on a bare stone in daylight.", "Un caracol sobre una piedra desnuda, a plena luz."],
    fix: ["Snails we saw often sheltered under leaves, but one was out on a stone in daylight.", "Los caracoles que vimos solían refugiarse bajo hojas, pero uno estaba sobre una piedra de día."], wrong: [["Snails never use leaves for shelter.", "Los caracoles nunca usan las hojas como refugio."], ["All snails prefer stones to leaves.", "Todos los caracoles prefieren las piedras a las hojas."]] },
  { key: "flower", area: ["the shady corner", "el rincón sombrío"], at: [-10, 7], head: ["“Plants growing in shade never make flowers!”", "«¡Las plantas que crecen a la sombra nunca dan flor!»"], clue: ["Under the big tree, look carefully among the green plants.", "Bajo el árbol grande, mira bien entre las plantas verdes."], found: ["A flower blooming in the shade.", "Una flor abierta a la sombra."],
    fix: ["Many shaded plants here had no flowers, but at least one did.", "Muchas plantas a la sombra no tenían flor, pero al menos una sí."], wrong: [["Shade plants always flower more than sunny ones.", "Las plantas de sombra florecen más que las de sol."], ["No plant can live in shade.", "Ninguna planta puede vivir a la sombra."]] },
  { key: "ladybird", area: ["the rose bush", "el rosal"], at: [9, 7], head: ["“Every ladybird on the roses is red!”", "«¡Todas las mariquitas del rosal son rojas!»"], clue: ["Walk close and check each small beetle on the bush.", "Acércate y revisa cada escarabajo del rosal."], found: ["A yellow ladybird among the red ones.", "Una mariquita amarilla entre las rojas."],
    fix: ["Most ladybirds on these roses were red, but one was yellow.", "La mayoría de mariquitas del rosal eran rojas, pero una era amarilla."], wrong: [["Ladybirds on roses are usually yellow.", "Las mariquitas de las rosas suelen ser amarillas."], ["Red ladybirds only live on roses.", "Las mariquitas rojas solo viven en rosales."]] },
  { key: "bird", area: ["the bird feeder", "el comedero"], at: [0, -12], head: ["“Birds only visit this feeder in pairs!”", "«¡Los pájaros solo visitan este comedero en parejas!»"], clue: ["Look at the feeder and around it. Count who is alone.", "Mira el comedero y alrededor. Cuenta quién está solo."], found: ["One bird, on its own, feeding.", "Un pájaro comiendo completamente solo."],
    fix: ["Birds often came in pairs, but one visited the feeder alone.", "Los pájaros solían venir en parejas, pero uno visitó solo el comedero."], wrong: [["Birds never come to feeders in pairs.", "Los pájaros nunca van en parejas."], ["The feeder causes birds to form pairs.", "El comedero hace que los pájaros formen parejas."]] }
];

export function mountGame(host, store, onBadge) {
  host.innerHTML = "";
  const card = el("div", "box box--key");
  card.append(el("h3", "", L("Your assignment", "Tu encargo")), el("p", "", L("Five headlines claim “every”, “always”, “never” or “only”. Walk the garden, photograph one thing that breaks each claim, then rewrite the headline honestly.", "Cinco titulares dicen «todos», «siempre», «nunca» o «solo». Recorre el jardín, fotografía algo que rompa cada uno y reescribe el titular con honradez.")),
    el("p", "caption", L("Move: W A S D or arrow keys, or the on-screen buttons. Look: drag, or Q and E. Photo: space bar or the Take photo button. No lives, no timer.", "Muévete: W A S D o flechas, o los botones. Mira: arrastra, o Q y E. Foto: barra espaciadora o el botón Hacer foto. Sin vidas ni reloj.")));
  const start = btn(L("Start the assignment", "Empezar el reportaje"), () => { card.hidden = true; play(); }, "b--amber");
  start.setAttribute("data-game-play", "");
  const r = el("div", "row"); r.append(start, muteButton(getLang())); card.append(r);
  const area = el("div"); host.append(card, area);

  function play() {
    area.innerHTML = "";
    const THREE = window.THREE;
    let gl = false; try { const c = document.createElement("canvas"); gl = !!THREE && !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { gl = false; }
    let mi = 0; const shots = [];
    const hud = el("div", "box"), stageWrap = el("div"), fb = el("div"), notebook = el("div");
    fb.setAttribute("aria-live", "polite");
    area.append(hud, stageWrap, fb, notebook);
    let world = null;
    if (gl) world = buildWorld(THREE, stageWrap, key => take(key)); else textMode(stageWrap, key => take(key));
    paintHud();

    function paintHud() {
      if (mi >= MISSIONS.length) return;
      const m = MISSIONS[mi];
      hud.innerHTML = `<p class="caption">${L("Headline", "Titular")} ${mi + 1} / ${MISSIONS.length}</p><h3>${P(m.head)}</h3><p>${L("Go to", "Ve a")} <b>${P(m.area)}</b>. ${P(m.clue)}</p><p class="caption" data-dir></p>`;
      if (world) world.target(m.at, hud.querySelector("[data-dir]"));
    }
    function take(res) {
      if (mi >= MISSIONS.length) return;
      const m = MISSIONS[mi];
      sfx.play("click");
      if (!res.key) { say("no", L("Nothing clear in the middle of the frame. Get closer and point the camera square at your subject.", "No hay nada claro en el centro. Acércate y apunta justo al objetivo.")); sfx.play("wrong"); return; }
      if (res.key !== m.key) { say("no", res.fits ? L("That one agrees with the headline. You need something that breaks it.", "Ese coincide con el titular. Necesitas algo que lo rompa.") : L("A nice picture, but it does not test this headline.", "Bonita foto, pero no pone a prueba este titular.")); sfx.play("wrong"); return; }
      sfx.play("correct"); shots[mi] = res.img || null;
      fb.innerHTML = "";
      const box = el("div", "box box--key"); fb.append(box);
      box.append(el("p", "", `<b>${P(m.found)}</b>`));
      if (res.img) box.append(el("img", "", "")), Object.assign(box.lastChild, { src: res.img, alt: P(m.found) }), box.lastChild.style.cssText = "max-width:min(360px,100%);border-radius:12px;border:6px solid #fff";
      box.append(el("p", "", L("Now repair the headline:", "Ahora corrige el titular:")));
      const opts = el("div", "q__opts");
      shuffle([[m.fix, true], [m.wrong[0], false], [m.wrong[1], false]], mi + 5).forEach(([t, ok]) => {
        const b = el("button", "", P(t)); b.type = "button";
        b.addEventListener("click", () => {
          if (ok) { sfx.play("levelup"); popIt(box); mi++; opts.querySelectorAll("button").forEach(x => (x.disabled = true)); b.classList.add("ok"); addNote(m, shots[mi - 1]); if (mi < MISSIONS.length) { const n = el("div", "row"); n.append(btn(L("Next headline", "Siguiente titular"), () => { fb.innerHTML = ""; paintHud(); world && world.focus(); })); box.append(n); } else finish(); }
          else { b.classList.add("no"); b.disabled = true; shake(box); sfx.play("wrong"); toast(L("One picture cannot prove that. Say only what it shows.", "Una foto no puede demostrar eso. Di solo lo que muestra.")); }
        });
        opts.append(b);
      });
      box.append(opts);
      box.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" });
    }
    function say(cls, text) { fb.innerHTML = `<div class="fb ${cls}">${text}</div>`; }
    function addNote(m, img) {
      if (!notebook.firstChild) notebook.append(el("h3", "", L("Your notebook", "Tu cuaderno")), el("div", "grid2"));
      const c = el("figure", "box", `${img ? `<img src="${img}" alt="">` : ""}<figcaption>${P(m.fix)}</figcaption>`); notebook.lastChild.append(c);
    }
    function finish() {
      sfx.play("win"); store.set("gameBadge", true); onBadge && onBadge();
      hud.innerHTML = `<h3>${L("Five headlines repaired", "Cinco titulares corregidos")}</h3><p>${L("One counterexample is enough to break “every”, “always”, “never” or “only”. It does not tell you how often the exception happens: for that you would count many.", "Un solo contraejemplo basta para romper «todos», «siempre», «nunca» o «solo». No dice con qué frecuencia ocurre: para eso habría que contar muchos.")}</p>`;
      const again = btn(L("Play again", "Jugar otra vez"), () => play(), "b--amber"); again.setAttribute("data-game-play", ""); const row = el("div", "row"); row.append(again); hud.append(row);
    }
  }

  function textMode(wrap, take) {
    wrap.append(el("p", "box", L("The 3D garden cannot run on this device. Choose what you would photograph.", "El jardín 3D no funciona en este dispositivo. Elige qué fotografiarías.")));
    const list = [["sunflower", "A short sunflower in the sunny bed", "Un girasol bajo en el parterre soleado"], ["snail", "A snail on a bare stone", "Un caracol sobre una piedra"], ["flower", "A flower in the shade", "Una flor a la sombra"], ["ladybird", "A yellow ladybird on the roses", "Una mariquita amarilla en las rosas"], ["bird", "A single bird at the feeder", "Un pájaro solo en el comedero"], ["", "A tall sunflower", "Un girasol alto"]];
    const c = el("div", "chips"); list.forEach(([k, a, b]) => { const x = el("button", "", L(a, b)); x.type = "button"; x.addEventListener("click", () => take({ key: k, fits: !k })); c.append(x); }); wrap.append(c);
  }
}

/* ================================================================ the garden */
function buildWorld(THREE, wrap, onShot) {
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const mat = (h, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(h), roughness: 0.8 }, o));
  const canvasTex = (draw, size = 256, rep = 1) => { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep > 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const speckle = (base, a, b, n = 3000, rep = 1) => canvasTex((x, s) => { x.fillStyle = base; x.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(Math.random() * s, Math.random() * s, 2, 4); } }, 256, rep);

  const view = el("div", "stage3d"); view.style.height = "min(70vh, 520px)"; view.tabIndex = 0;
  view.setAttribute("role", "application"); view.setAttribute("aria-label", L("First-person garden. Use arrow keys to walk, space to take a photo.", "Jardín en primera persona. Flechas para caminar, espacio para fotografiar."));
  const reticle = el("div"); reticle.style.cssText = "position:absolute;left:50%;top:50%;width:90px;height:66px;margin:-33px 0 0 -45px;border:2px solid #fff;border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.5);pointer-events:none";
  const flash = el("div"); flash.style.cssText = "position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s";
  wrap.append(view);
  const pad = el("div", "row"); pad.style.justifyContent = "center";
  const held = {};
  [["l", "↺", L("Turn left", "Girar a la izquierda")], ["f", "▲", L("Walk forward", "Avanzar")], ["b", "▼", L("Walk back", "Retroceder")], ["r", "↻", L("Turn right", "Girar a la derecha")]].forEach(([k, sym, lab]) => {
    const b = el("button", "b b--ghost", sym); b.type = "button"; b.setAttribute("aria-label", lab); b.style.touchAction = "none";
    const on = e => { e.preventDefault(); held[k] = true; }, off = () => { held[k] = false; };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); held[k] = true; } }); b.addEventListener("keyup", off); b.addEventListener("blur", off);
    pad.append(b);
  });
  const shoot = btn(L("Take photo", "Hacer foto"), () => snap(), "b--amber"); pad.append(shoot, muteButton(getLang()));
  wrap.append(pad);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.append(renderer.domElement, reticle, flash);
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y";
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(lin("#bfe0ef"), 26, 70);
  const camera = new THREE.PerspectiveCamera(62, 1.6, 0.1, 160); camera.rotation.order = "YXZ";
  /* sky dome, sun, clouds, hills */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex((x, s) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, "#3f86d6"); g.addColorStop(0.45, "#bfe0ef"); g.addColorStop(1, "#d8efe0"); x.fillStyle = g; x.fillRect(0, 0, s, s); }) })));
  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x3f5a2a, 0.75));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.25); sun.position.set(12, 20, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); scene.add(sun);
  const add = (geo, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const ground = add(new THREE.CircleGeometry(90, 64), mat("#ffffff", { map: speckle("#5c9a3e", "#4b8432", "#78b650", 6000, 30) }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, h = add(new THREE.SphereGeometry(9 + (i % 4) * 2, 20, 12), mat(i % 2 ? "#4f8f52" : "#6aa760"), Math.cos(a) * 58, -4, Math.sin(a) * 58); h.scale.y = 0.55; h.castShadow = false; }
  const clouds = []; const puff = mat("#ffffff", { emissive: lin("#8899aa"), fog: false });
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const s = add(new THREE.SphereGeometry(1.6 - Math.abs(k - 2) * 0.3, 14, 10), puff, (k - 2) * 1.7, (k % 2) * 0.5, 0, g); s.castShadow = s.receiveShadow = false; } g.position.set(Math.cos(i * 0.7) * 40, 18 + (i % 3) * 3, Math.sin(i * 0.7) * 40); g.lookAt(0, g.position.y, 0); scene.add(g); clouds.push(g); }
  /* paths, fence, trees */
  const stoneM = mat("#c9bfa8", { map: speckle("#c9bfa8", "#a89c82", "#e0d8c4", 2500) });
  MISSIONS.forEach(m => { for (let t = 0.2; t < 0.9; t += 0.09) { const s = add(new THREE.CylinderGeometry(0.45 + (t * 13 % 1) * 0.15, 0.5, 0.06, 9), stoneM, m.at[0] * t, 0.02, m.at[1] * t); s.rotation.y = t * 17; } });
  const wood = mat("#9a6a42", { map: speckle("#9a6a42", "#7d5331", "#b98a5c", 1500) });
  for (let i = 0; i < 76; i++) { const a = i / 76 * Math.PI * 2, x = Math.cos(a) * 17, z = Math.sin(a) * 17; add(new THREE.BoxGeometry(0.16, 1.1, 0.16), wood, x, 0.55, z); const rail = add(new THREE.BoxGeometry(1.45, 0.1, 0.06), wood, Math.cos(a + 0.041) * 17, 0.8, Math.sin(a + 0.041) * 17); rail.rotation.y = -(a + 0.041) + Math.PI / 2; }
  const leafM = [mat("#2f7d3a"), mat("#3f9444"), mat("#57a84e")];
  const tree = (x, z, s = 1) => { add(new THREE.CylinderGeometry(0.25 * s, 0.42 * s, 2.6 * s, 10), wood, x, 1.3 * s, z); for (let i = 0; i < 6; i++) add(new THREE.IcosahedronGeometry((1 + (i % 3) * 0.25) * s, 1), leafM[i % 3], x + Math.cos(i * 1.9) * 0.9 * s, (3 + (i % 3) * 0.55) * s, z + Math.sin(i * 1.9) * 0.9 * s); };
  tree(-12.5, 9, 1.4); tree(-13, -2, 1); tree(13, -2, 1.1); tree(4, 14, 1); tree(-3, 15, 0.8);
  for (let i = 0; i < 34; i++) { const a = i * 0.9, r = 21 + (i % 5) * 3; tree(Math.cos(a) * r, Math.sin(a) * r, 0.9 + (i % 4) * 0.15); }
  /* grass tufts and daisies everywhere */
  const tuftG = new THREE.ConeGeometry(0.05, 0.3, 4), tufts = new THREE.InstancedMesh(tuftG, mat("#6cae45"), 900), d = new THREE.Object3D();
  for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 14; d.position.set(Math.cos(a) * r, 0.14, Math.sin(a) * r); d.rotation.set(Math.random() * 0.3, Math.random() * 3, Math.random() * 0.3); d.updateMatrix(); tufts.setMatrixAt(i, d.matrix); } scene.add(tufts);
  const daisy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), mat("#fff7d6"), 140); for (let i = 0; i < 140; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 13; d.position.set(Math.cos(a) * r, 0.14, Math.sin(a) * r); d.rotation.set(0, 0, 0); d.updateMatrix(); daisy.setMatrixAt(i, d.matrix); } scene.add(daisy);

  const targets = []; /* {obj, key, fits (agrees with headline), h: aim height} */
  const tag = (obj, key, fits, h) => targets.push({ obj, key, fits, h });
  const swayers = [];
  const leafShape = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.45, 0.25, 0, 1); s.quadraticCurveTo(-0.45, 0.25, 0, 0); return new THREE.ShapeGeometry(s, 10); };
  const leaf = (parent, x, y, z, ry, s, m) => { const o = add(leafShape(), m, x, y, z, parent); o.scale.setScalar(s); o.rotation.set(-1, ry, 0, "YXZ"); return o; };
  const green = mat("#3d9a45", { side: THREE.DoubleSide }), dark = mat("#22693a", { side: THREE.DoubleSide });

  /* sunny bed: sunflowers */
  const petal = mat("#ffcb1f", { side: THREE.DoubleSide }), seedM = mat("#4a2c14", { map: speckle("#4a2c14", "#2a1608", "#7a5024", 2000) });
  const soil = mat("#5a3b24", { map: speckle("#5a3b24", "#3c2614", "#7a5638") });
  const bed = (x, z, w, dp) => { add(new THREE.BoxGeometry(w, 0.18, dp), soil, x, 0.09, z); add(new THREE.BoxGeometry(w + 0.2, 0.22, 0.14), wood, x, 0.11, z + dp / 2); add(new THREE.BoxGeometry(w + 0.2, 0.22, 0.14), wood, x, 0.11, z - dp / 2); };
  bed(-9, -8.5, 6.4, 3);
  const sunflower = (x, z, h, short) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(new THREE.CylinderGeometry(0.05, 0.07, h, 8), green, 0, h / 2, 0, g);
    leaf(g, 0, h * 0.35, 0, 1.2, 0.45, green); leaf(g, 0, h * 0.55, 0, -1.6, 0.4, green);
    const head = new THREE.Group(); head.position.set(0, h, 0.06); head.lookAt(9, h, 8); head.rotation.set(0, 0.75, 0); g.add(head);
    for (let i = 0; i < 18; i++) { const p = new THREE.Group(); p.rotation.z = i / 18 * 6.283; head.add(p); const o = add(leafShape(), petal, 0, 0.16, 0, p); o.scale.set(0.24, 0.34, 1); }
    const c = add(new THREE.SphereGeometry(0.2, 18, 12), seedM, 0, 0, 0.02, head); c.scale.z = 0.45;
    tag(g, short ? "sunflower" : "tall", !short, h); swayers.push(g);
  };
  [[-11.6, -8, 2.3], [-10.4, -9.2, 2.5], [-9.3, -7.8, 2.1], [-8, -9.3, 2.4], [-6.6, -8.1, 2.2], [-11, -9.6, 2.0]].forEach(([x, z, h]) => sunflower(x, z, h));
  sunflower(-7.4, -7.7, 0.85, true);

  /* stone path: snails */
  const rock = (x, z, s) => { const o = add(new THREE.DodecahedronGeometry(s, 0), stoneM, x, s * 0.4, z); o.scale.y = 0.6; o.rotation.y = x; return o; };
  const snail = (x, y, z, key, fits) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const body = mat("#c7a878"), shell = mat("#9c5a2c", { map: speckle("#9c5a2c", "#6e3a18", "#d09a58", 900), roughness: 0.45 });
    const b = add(new THREE.SphereGeometry(0.14, 14, 10), body, 0.05, 0.08, 0, g); b.scale.set(2.2, 0.55, 0.8);
    add(new THREE.SphereGeometry(0.21, 20, 14), shell, -0.08, 0.27, 0, g).scale.z = 0.7;
    for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.17 - i * 0.055, 0.018, 6, 20), body, -0.08, 0.27, 0.15, g);
    [-0.06, 0.06].forEach(s => { add(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 5), body, 0.33, 0.2, s, g).rotation.z = -0.5; add(new THREE.SphereGeometry(0.03, 8, 6), mat("#2a1a0c"), 0.375, 0.28, s, g); });
    tag(g, key, fits, 0.2);
  };
  [[6.6, -6.2, 0.6], [9.6, -6.6, 0.8], [10.2, -8.6, 0.55], [7, -8.8, 0.7], [8.2, -5, 0.4]].forEach(([x, z, s]) => rock(x, z, s));
  snail(9.6, 0.76, -6.6, "snail", false);
  [[6, -9], [10.8, -7.4], [7.8, -9.6]].forEach(([x, z]) => { snail(x, 0, z, "hidden", true); for (let i = 0; i < 5; i++) leaf(scene, x + Math.cos(i * 1.3) * 0.45, 0.55, z + Math.sin(i * 1.3) * 0.45, Math.atan2(-Math.cos(i * 1.3), -Math.sin(i * 1.3)), 0.6, green); });

  /* shady corner */
  const plantClump = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); for (let i = 0; i < 9; i++) leaf(g, 0, 0.1 + (i % 3) * 0.12, 0, i * 0.75, 0.55 + (i % 3) * 0.1, dark); swayers.push(g); return g; };
  [[-11.5, 6], [-9.4, 8.6], [-8.4, 6.2], [-11, 8.4], [-9.8, 5]].forEach(([x, z]) => tag(plantClump(x, z), "leafonly", true, 0.3));
  const fl = plantClump(-10.1, 7.1);
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), green, 0, 0.35, 0, fl);
  for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.11, 12, 8), mat("#e86bd0", { emissive: lin("#3a0f33") }), Math.cos(i) * 0.14, 0.75, Math.sin(i) * 0.14, fl).scale.y = 0.5;
  add(new THREE.SphereGeometry(0.08, 10, 8), mat("#ffd84a"), 0, 0.78, 0, fl);
  tag(fl, "flower", false, 0.72);

  /* rose bush with ladybirds */
  const bush = new THREE.Group(); bush.position.set(9, 0, 8); scene.add(bush);
  for (let i = 0; i < 14; i++) add(new THREE.IcosahedronGeometry(0.55, 1), leafM[i % 3], Math.cos(i * 2.1) * 0.8 * (i % 3 ? 1 : 0.4), 0.5 + (i % 4) * 0.25, Math.sin(i * 2.1) * 0.8 * (i % 3 ? 1 : 0.4), bush);
  for (let i = 0; i < 260; i++) { const a = i * 2.399, k = 1 - 2 * (i + 0.5) / 260, r = Math.sqrt(1 - k * k); leaf(bush, Math.cos(a) * r * 1.35, 0.8 + k * 0.75, Math.sin(a) * r * 1.35, -a, 0.26, i % 2 ? green : dark); }
  for (let i = 0; i < 16; i++) { const a = i * 0.9; const y = 0.6 + (i % 4) * 0.28; const rose = new THREE.Group(); rose.position.set(Math.cos(a) * 1.3, y, Math.sin(a) * 1.3); bush.add(rose); for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.1 - k * 0.028, 0.035, 8, 14), mat(k % 2 ? "#e0325a" : "#f2587a"), 0, 0, 0, rose).rotation.x = Math.PI / 2 - k * 0.2; }
  const ladybird = (ang, y, yellow) => {
    const g = new THREE.Group(); g.position.set(9 + Math.cos(ang) * 1.6, y, 8 + Math.sin(ang) * 1.6); g.rotation.y = -ang + Math.PI / 2; scene.add(g);
    add(new THREE.CircleGeometry(0.28, 16), green, 0, -0.09, 0, g).rotation.x = -Math.PI / 2;
    const b = add(new THREE.SphereGeometry(0.15, 20, 14, 0, 6.283, 0, Math.PI / 2), mat(yellow ? "#ffd21f" : "#d4161b", { roughness: 0.25 }), 0, -0.06, 0, g);
    b.scale.z = 1.2; add(new THREE.SphereGeometry(0.075, 12, 10), mat("#111111"), 0, -0.02, 0.18, g);
    [[0.07, 0.07, 0.05], [-0.07, 0.07, 0.05], [0.08, 0.05, -0.08], [-0.08, 0.05, -0.08], [0, 0.095, -0.02]].forEach(p => add(new THREE.SphereGeometry(0.028, 8, 6), mat("#111111"), p[0], p[1], p[2], g));
    tag(g, yellow ? "ladybird" : "red", !yellow, 0);
  };
  ladybird(3.3, 1.05); ladybird(4.4, 1.35); ladybird(2.5, 0.8); ladybird(5.4, 1.0); ladybird(3.9, 0.75, true);

  /* feeder and birds */
  add(new THREE.CylinderGeometry(0.08, 0.1, 1.5, 8), wood, 0, 0.75, -12); add(new THREE.BoxGeometry(1.5, 0.1, 1), wood, 0, 1.52, -12);
  const roof = add(new THREE.ConeGeometry(1.05, 0.55, 4), mat("#b4523a"), 0, 2.75, -12); roof.rotation.y = Math.PI / 4;
  [-0.65, 0.65].forEach(x => add(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), wood, x, 2.02, -12));
  for (let i = 0; i < 60; i++) add(new THREE.SphereGeometry(0.025, 6, 4), mat("#e3b34d"), (Math.random() - 0.5) * 1.2, 1.6, -12 + (Math.random() - 0.5) * 0.7);
  const birds = [];
  const bird = (x, y, z, face, colour, key, fits) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = face; scene.add(g);
    const m = mat(colour); add(new THREE.SphereGeometry(0.18, 18, 14), m, 0, 0.18, 0, g).scale.set(0.9, 0.9, 1.25);
    add(new THREE.SphereGeometry(0.12, 16, 12), m, 0, 0.38, 0.17, g); add(new THREE.ConeGeometry(0.04, 0.12, 8), mat("#e99a1c"), 0, 0.37, 0.32, g).rotation.x = Math.PI / 2;
    [-0.07, 0.07].forEach(s => add(new THREE.SphereGeometry(0.022, 8, 6), mat("#0b0b0b"), s, 0.42, 0.25, g));
    add(new THREE.BoxGeometry(0.14, 0.03, 0.26), m, 0, 0.22, -0.3, g).rotation.x = -0.4;
    g.userData.y = y; birds.push(g); tag(g, key, fits, 0.25);
  };
  bird(0.1, 1.6, -11.7, 0.1, "#3f7fd0", "bird", false);
  [[-3, -11], [3.2, -10.6]].forEach(([x, z]) => { bird(x - 0.3, 0, z, 0.8, "#8a5a3a", "pair", true); bird(x + 0.3, 0, z, -0.8, "#c2703c", "pair", true); });

  /* butterflies */
  const flies = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(), m = mat(["#ff9d2e", "#f6f6ff", "#7ad3ff"][i % 3], { side: THREE.DoubleSide }); const wings = [-1, 1].map(s => { const w = new THREE.Group(); g.add(w); const o = add(new THREE.CircleGeometry(0.12, 10), m, s * 0.11, 0, 0, w); o.rotation.x = -Math.PI / 2; return w; }); scene.add(g); flies.push({ g, wings, a: i * 0.8, r: 4 + (i % 5) * 2.2, y: 1 + (i % 4) * 0.45 }); }
  /* signs */
  MISSIONS.forEach(m => { const t = canvasTex((x, s) => { x.fillStyle = "#f4ecd8"; x.fillRect(0, 0, s, s); x.fillStyle = "#2b2014"; x.textAlign = "center"; x.textBaseline = "middle"; const words = P(m.area).replace(/^(the|el|la) /, "").toUpperCase().split(" "); words.forEach((w, i) => { let f = 56; do { x.font = `bold ${f}px Georgia`; f -= 2; } while (x.measureText(w).width > s - 20); x.fillText(w, s / 2, s / 2 + (i - (words.length - 1) / 2) * 62); }); });
    const px = m.at[0] * 0.72 + (m.at[0] === 0 ? 1.7 : 0), pz = m.at[1] * 0.72; add(new THREE.BoxGeometry(0.1, 0.9, 0.1), wood, px, 0.45, pz); const b = add(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), px, 1.25, pz); b.lookAt(0, 1.25, 0); });

  /* camera and controls */
  let x = 0, z = 1.5, yaw = 0, pitch = -0.04, goal = null, dirEl = null, bob = 0, running = true, last = performance.now();
  const keys = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", q: "l", Q: "l", ArrowRight: "r", e: "r", E: "r", a: "sl", A: "sl", d: "sr", D: "sr" };
  view.addEventListener("keydown", ev => { if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); snap(); return; } const k = keys[ev.key]; if (k) { ev.preventDefault(); held[k] = true; } });
  view.addEventListener("keyup", ev => { const k = keys[ev.key]; if (k) held[k] = false; });
  view.addEventListener("blur", () => Object.keys(held).forEach(k => (held[k] = false)));
  let drag = null;
  renderer.domElement.addEventListener("pointerdown", ev => { drag = [ev.clientX, ev.clientY]; view.focus({ preventScroll: true }); });
  addEventListener("pointerup", () => (drag = null));
  addEventListener("pointermove", ev => { if (!drag) return; yaw += (ev.clientX - drag[0]) * 0.005; if (ev.pointerType === "mouse") pitch = Math.max(-0.7, Math.min(0.5, pitch + (ev.clientY - drag[1]) * 0.004)); else pitch = Math.max(-0.7, Math.min(0.5, pitch + (ev.clientY - drag[1]) * 0.004)); drag = [ev.clientX, ev.clientY]; });
  const size = () => { const w = view.clientWidth || 320, h = view.clientHeight || 360; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(view); size();
  new IntersectionObserver(es => { running = es[0].isIntersecting; last = performance.now(); }).observe(view);

  const V = new THREE.Vector3(), P3 = new THREE.Vector3(), F = new THREE.Vector3();
  function place() { camera.position.set(x, 1.45 + (reduced() ? 0 : Math.sin(bob) * 0.035), z); camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(); }
  function aim() {
    place(); camera.getWorldDirection(F); scene.updateMatrixWorld();
    let best = null, bestScore = 1e9;
    targets.forEach(t => {
      t.obj.getWorldPosition(P3);
      /* aim anywhere along a tall thing, not only its top */
      const top = t.h, pts = [1, 0.75, 0.5].map(f => top * f);
      for (const h of pts) {
        V.set(P3.x, P3.y + h, P3.z).sub(camera.position); const dist = V.length(), ang = V.normalize().angleTo(F);
        if (dist > 7.5) continue;
        const limit = Math.max(0.09, Math.atan(0.45 / dist));
        if (ang < limit && ang / limit + dist * 0.03 < bestScore) { bestScore = ang / limit + dist * 0.03; best = t; }
        if (top < 1.5) break;
      }
    });
    return best;
  }
  function snap() {
    const t = aim(); renderer.render(scene, camera);
    let img = null; try { const c = document.createElement("canvas"); c.width = 480; c.height = 300; const g = c.getContext("2d"), s = renderer.domElement, cw = s.width * 0.55, ch = cw * 0.625; g.drawImage(s, (s.width - cw) / 2, (s.height - Math.min(ch, s.height)) / 2, cw, Math.min(ch, s.height), 0, 0, 480, 300); img = c.toDataURL("image/jpeg", 0.8); } catch (e) { img = null; }
    if (!reduced()) { flash.style.opacity = ".8"; setTimeout(() => (flash.style.opacity = "0"), 90); }
    onShot({ key: t ? t.key : "", fits: t ? t.fits : false, img });
  }
  const api = {
    target(at, node) { goal = at; dirEl = node; },
    focus() { view.focus({ preventScroll: true }); view.scrollIntoView({ block: "nearest" }); },
    /* used by automated browser checks */
    debug: { go(px, pz, lookX, lookY, lookZ) { x = px; z = pz; yaw = Math.atan2(-(lookX - px), -(lookZ - pz)); pitch = Math.atan2(lookY - 1.45, Math.hypot(lookX - px, lookZ - pz)); place(); }, aim: () => { const t = aim(); return t && t.key; }, targets: () => targets.map(t => { t.obj.getWorldPosition(P3); return [t.key, +P3.x.toFixed(2), +(P3.y + t.h).toFixed(2), +P3.z.toFixed(2)]; }), snap, frame: () => { place(); renderer.render(scene, camera); } }
  };
  view._dl = api.debug;
  let dirText = "";
  function loop(now) {
    if (!view.isConnected) { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); return; }
    requestAnimationFrame(loop); if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    if (held.l) yaw += 1.9 * dt; if (held.r) yaw -= 1.9 * dt;
    const fwd = (held.f ? 1 : 0) - (held.b ? 1 : 0), side = (held.sr ? 1 : 0) - (held.sl ? 1 : 0);
    if (fwd || side) {
      const sp = 4.2 * dt; x += (-Math.sin(yaw) * fwd + Math.cos(yaw) * side) * sp; z += (-Math.cos(yaw) * fwd - Math.sin(yaw) * side) * sp; bob += dt * 10;
      const r = Math.hypot(x, z); if (r > 16) { x *= 16 / r; z *= 16 / r; }
    }
    if (!reduced()) {
      swayers.forEach((s, i) => (s.rotation.z = Math.sin(t * 0.8 + i) * 0.02));
      clouds.forEach(c => (c.position.x += dt * 0.25, c.position.x > 55 && (c.position.x = -55)));
      birds.forEach((b, i) => (b.position.y = b.userData.y + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.05));
      flies.forEach(f => { f.a += dt * 0.35; f.g.position.set(Math.cos(f.a) * f.r, f.y + Math.sin(t * 2 + f.a * 3) * 0.3, Math.sin(f.a) * f.r); f.g.rotation.y = -f.a; const w = Math.sin(t * 14 + f.a * 9) * 0.9; f.wings[0].rotation.z = w; f.wings[1].rotation.z = -w; });
    }
    if (goal && dirEl) {
      const dx = goal[0] - x, dz = goal[1] - z, d = Math.hypot(dx, dz), rel = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw));
      const text = d < 4.5 ? L("You are there. Frame your subject in the white box.", "Ya has llegado. Encuadra el objetivo en el recuadro blanco.") : (Math.abs(rel) < 0.5 ? L("▲ Ahead", "▲ Delante") : Math.abs(rel) > 2.4 ? L("▼ Behind you", "▼ Detrás de ti") : rel > 0 ? L("◀ Turn left", "◀ Gira a la izquierda") : L("Turn right ▶", "Gira a la derecha ▶")) + ` · ${Math.round(d)} m`;
      if (text !== dirText || !dirEl.textContent) { dirText = text; dirEl.textContent = text; }
    }
    place(); renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
  setTimeout(() => view.focus({ preventScroll: true }), 50);
  return api;
}
