/* Mexico City for Spanish 1, Unit 2: a living street to the horizon and a character the student walks.
   The camera stays behind the character. Arrows / WASD, on-screen pad, or "Walk to" buttons. */
import { h } from "./kit.js?v=6";
import { sfx } from "../game/audio.js?v=22";

export const COLOURS = [
  ["rojo", "#d7263d", "red"], ["azul", "#1f5fd1", "blue"], ["amarillo", "#ffd23f", "yellow"], ["verde", "#2a9d4b", "green"],
  ["naranja", "#f77f00", "orange"], ["morado", "#7b3fb3", "purple"], ["rosa", "#ff6fae", "pink"], ["blanco", "#f8f7f2", "white"],
  ["negro", "#1b1b22", "black"], ["café", "#7a4a24", "brown"]
];
export const hex = name => (COLOURS.find(c => c[0] === name) || COLOURS[0])[1];

const still = () => document.documentElement.getAttribute("data-reduced-motion") === "on" || matchMedia("(prefers-reduced-motion: reduce)").matches;

export function street(S, { blueHouse = false } = {}) {
  const { THREE, mat, box, cyl, ball, mesh, noiseTex, scene, C } = S;
  S.sky.set("#2f7fd6", "#ffd9b0");
  scene.fog = new THREE.Fog(C("#f2d3c0"), 40, 130);
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.92 }, o));
  box(60, 0.4, 150, std({ map: noiseTex("#b9916c", ["#ffffff", "#7a5a34", "#4d3820"], 30) }), 0, -0.22, -60);
  box(9, 0.06, 150, std({ map: noiseTex("#6d6a72", ["#ffffff", "#333", "#999"], 24) }), 0, 0.0, -60);
  for (let z = 10; z > -110; z -= 5) box(0.22, 0.02, 2, mat("#ffe9a3"), 0, 0.045, z);
  const walls = ["#e76f51", "#f4a261", "#e9c46a", "#2a9d8f", "#d1495b", "#8e7dbe", "#4ea8de", "#ee6c9c", "#90be6d"];
  const glass = std({ color: C("#24405e"), emissive: C("#ffc766"), emissiveIntensity: 0.3, roughness: 0.25 });
  let k = 0;
  for (const side of [-1, 1]) for (let z = 8; z > -100; z -= 5.2) {
    if (blueHouse && side === -1 && z < -12 && z > -28) continue;
    const ht = 3 + ((k * 7) % 4) * 0.6, col = walls[(k++ * 4) % walls.length], x = side * 10;
    box(3, ht, 5, std({ map: noiseTex(col, ["#ffffff", "#6b4a2b"], 2, 128, 700) }), x, ht / 2, z);
    box(3.3, 0.22, 5.1, mat("#f4ead6"), x, ht + 0.1, z);
    const face = x - side * 1.53;
    box(0.08, 1.9, 1, mat(walls[(k * 2) % walls.length]), face, 0.95, z + 1.5);
    for (const [dy, dz] of [[1.4, -1.2], [1.4, 0.1], [2.9, -1.2], [2.9, 0.9]]) if (dy < ht - 0.4) {
      box(0.06, 0.9, 0.75, glass, face, dy, z + dz); box(0.14, 0.1, 0.95, mat("#f4ead6"), face, dy - 0.52, z + dz);
    }
  }
  /* jacaranda trees, pots, lamps */
  for (let z = 4; z > -90; z -= 10.4) for (const x of [-7.4, 7.4]) {
    if (blueHouse && x < 0 && z < -10 && z > -30) continue;
    cyl(0.14, 0.24, 2.2, mat("#6b4a2b"), x, 1.1, z);
    for (const [dx, dy, dz, r] of [[0, 2.7, 0, 0.95], [0.6, 2.4, 0.3, 0.6], [-0.5, 2.5, -0.4, 0.7], [0.1, 3.4, 0.1, 0.6]]) ball(r, mat(dy > 3 ? "#a77bd6" : "#8d5fc4"), x + dx, dy, z + dz);
    cyl(0.32, 0.22, 0.45, mat("#c1643b"), x * 0.82, 0.22, z + 3); ball(0.34, mat("#3f8f4a"), x * 0.82, 0.62, z + 3);
  }
  /* papel picado */
  const flags = [], tones = ["#ff4d6d", "#ffd23f", "#4cc9f0", "#80ed99", "#b5179e", "#ff9f1c"];
  for (let z = 1; z > -80; z -= 8.5) {
    box(17, 0.025, 0.025, mat("#4a3b2a"), 0, 4.95, z);
    for (let i = -10; i <= 10; i++) flags.push(mesh(new THREE.PlaneGeometry(0.62, 0.55), new THREE.MeshStandardMaterial({ color: C(tones[(i + 60) % tones.length]), side: THREE.DoubleSide, roughness: 0.8 }), i * 0.78, 4.66, z));
  }
  /* cathedral towers and the snowy volcano on the horizon */
  const far = (geo, col, x, y, z) => mesh(geo, new THREE.MeshBasicMaterial({ color: C(col), fog: false }), x, y, z);
  far(new THREE.ConeGeometry(48, 26, 40), "#6f7fb5", -30, 11, -135); far(new THREE.ConeGeometry(14, 7.7, 40), "#f6f7ff", -30, 20.3, -134.5);
  for (const x of [-5, 5]) { box(3, 11, 3, mat("#d9b98c"), x, 5.5, -104); cyl(1, 1.4, 2.4, mat("#b98f62"), x, 12, -104); ball(1, mat("#c9664a"), x, 13.6, -104); }
  box(8, 7, 2, mat("#e3c79c"), 0, 3.5, -105);
  /* parked and passing little cars */
  function car(col, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const paint = mat(col, { roughness: 0.25, metalness: 0.45 });
    box(1.3, 0.55, 2.4, paint, 0, 0.62, 0, g); const top = ball(0.72, paint, 0, 0.88, -0.1, g); top.scale.set(0.9, 0.82, 1.25);
    box(1.15, 0.34, 0.9, mat("#bfe6ff", { roughness: 0.1, metalness: 0.5 }), 0, 1.12, -0.1, g);
    for (const wx of [-0.66, 0.66]) for (const wz of [-0.8, 0.8]) { const w = cyl(0.3, 0.3, 0.2, mat("#181820"), wx, 0.3, wz, g); w.rotation.z = Math.PI / 2; }
    return g;
  }
  car("#2a9d4b", 5.3, -9); car("#f77f00", -5.3, -44); car("#d7263d", 5.3, -58);
  const moving = car("#ffd23f", -3, -90);
  const clouds = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-50 + i * 13, 16 + (i % 3) * 3, -70 - (i % 4) * 9); scene.add(g);
    for (let j = 0; j < 4; j++) { const b = mesh(new THREE.SphereGeometry(1.6 - j * 0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), j * 1.6 - 2, (j % 2) * 0.6, 0, g); b.castShadow = false; } clouds.push(g); }
  S.always((dt, t) => {
    if (still()) return;
    flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i * 0.7) * 0.28; });
    moving.position.z += dt * 7; if (moving.position.z > 14) moving.position.z = -100;
    clouds.forEach(g => { g.position.x += dt * 0.5; if (g.position.x > 70) g.position.x = -70; });
  });
  if (blueHouse) casaAzul(S);
}

/* a deep blue courtyard house with a door that can swing open and parts that can be repainted */
export function casaAzul(S) {
  const { THREE, mat, box, cyl, ball, scene } = S;
  const g = new THREE.Group(); g.position.set(-10, 0, -20); scene.add(g);
  const wall = mat("#1746b8"), trim = mat("#d7263d"), door = mat("#2a9d4b"), frame = mat("#2a9d4b");
  box(3, 4.6, 15, wall, 0, 2.3, 0, g); box(3.3, 0.3, 15.3, trim, 0, 4.7, 0, g); box(3.1, 0.7, 15.1, trim, 0, 0.35, 0, g);
  for (const z of [-5.2, -2.8, 2.8, 5.2]) { box(0.12, 1.7, 1.3, frame, 1.52, 2.5, z, g); box(0.14, 1.4, 1, mat("#ffe7a8", { emissive: S.C("#b07a20") }), 1.54, 2.5, z, g); }
  const hinge = new THREE.Group(); hinge.position.set(1.56, 0, -0.9); g.add(hinge);
  box(0.14, 3, 1.8, door, 0, 1.5, 0.9, hinge); ball(0.09, mat("#ffd23f", { metalness: 0.8, roughness: 0.2 }), 0.14, 1.5, 1.45, hinge);
  for (const z of [-1.3, 1.3]) { cyl(0.34, 0.24, 0.5, mat("#c1643b"), 2.2, 0.25, z, g); ball(0.4, mat("#3f8f4a"), 2.2, 0.75, z, g); ball(0.14, mat("#ff6fae"), 2.3, 1.1, z, g); }
  const sign = S.sign("La casa azul", { x: 1.9, y: 4.0, z: 0, w: 3, parent: g });
  S.blueHouse = { group: g, parts: { wall, trim, door, frame }, sign, open(yes) { hinge.rotation.y = yes ? -1.7 : 0; },
    paint(part, colour) { this.parts[part].color.copy(S.C(hex(colour))); } };
}

/* walk the student's character; returns { at(ids) -> spot reached, hide(id), pos, teleport } */
export function walker(c, spots, { start = [0, 4], tint = "#ffffff", bounds = [-6.6, 6.6, -40, 8] } = {}) {
  const S = c.stage, L = c.L;
  const list = h("div", "sk-row"); c.task.append(list);
  let waiting = null;
  const reach = s => { if (waiting && waiting.ids.includes(s.id) && !s.gone) { const w = waiting; waiting = null; s.armed = false; sfx.play && sfx.play("win"); w.res(s); } };
  const btns = new Map();
  let target = null, goal = null, me = null;
  function addButton(s) {
    const b = h("button", "sk-btn", L("Walk to: ", "Ir a: ") + s.label); b.type = "button"; b.hidden = true; list.append(b); btns.set(s.id, b);
    b.onclick = () => { if (!me) return reach(s); s.armed = true; goal = s.id; target = [s.x, s.z + Math.min(0.6, (s.r || 1.25) * 0.5)]; };
  }
  spots.forEach(addButton);
  const api = {
    at(ids) {
      ids = ids || spots.filter(s => !s.gone).map(s => s.id);
      btns.forEach((b, id) => { b.hidden = !ids.includes(id); });
      return new Promise(res => { waiting = { ids, res: s => { btns.forEach(b => { b.hidden = true; }); target = null; res(s); } }; });
    },
    hide(id) { const s = spots.find(x => x.id === id); if (s) { s.gone = true; s.marks && s.marks.forEach(m => { m.visible = false; }); } },
    add(s) { spots.push(s); addButton(s); mark(s); },
    pos: () => (me ? me.root.position : null),
    teleport(x, z) { if (me) me.root.position.set(x, 0, z); }
  };
  if (!S) return api;
  function mark(s) {
    const ring = S.mesh(new S.THREE.TorusGeometry(0.75, 0.09, 10, 36), new S.THREE.MeshBasicMaterial({ color: S.C(s.colour || "#ffcf4a") }), s.x, 0.12, s.z, c.group);
    ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    const sign = S.sign(s.label, { x: s.x, y: s.signY || 2.9, z: s.z, w: s.signW || 2.1, parent: c.group });
    s.marks = [ring, sign]; s.ring = ring;
  }
  spots.forEach(mark);
  me = S.person(start[0], start[1], { tint, scale: 1.3, face: Math.PI, parent: c.group });
  const keys = new Set();
  const map = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
  const typing = e => /^(input|select|textarea)$/i.test(e.target.tagName) && e.target.type !== "range";
  const down = e => { if (!c.alive()) { removeEventListener("keydown", down); removeEventListener("keyup", up); return; } const k = map[e.key.toLowerCase()]; if (!k || typing(e)) return; const r = S.renderer.domElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; e.preventDefault(); keys.add(k); target = null; };
  const up = e => keys.delete(map[e.key.toLowerCase()]);
  addEventListener("keydown", down); addEventListener("keyup", up);
  const view = S.renderer.domElement.parentElement;
  view.querySelectorAll(".sk-pad").forEach(n => n.remove());
  const pad = h("div", "sk-pad"); view.append(pad);
  [["up", "▲", L("Walk forward", "Avanzar")], ["left", "◀", L("Walk left", "Izquierda")], ["down", "▼", L("Walk back", "Retroceder")], ["right", "▶", L("Walk right", "Derecha")]].forEach(([k, icon, name]) => {
    const b = h("button", "sk-pad__" + k, icon); b.type = "button"; b.setAttribute("aria-label", name); pad.append(b);
    b.onpointerdown = e => { e.preventDefault(); keys.add(k); target = null; };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.delete(k);
  });
  if (!document.getElementById("sk-pad-css")) {
    const st = h("style"); st.id = "sk-pad-css";
    st.textContent = ".sk-pad{position:absolute;right:8px;bottom:8px;display:grid;grid-template:repeat(2,44px)/repeat(3,44px);gap:4px;z-index:4;touch-action:none}.sk-pad button{border:1px solid #ffffff88;border-radius:12px;background:#0b1327aa;color:#fff;font-size:1rem;cursor:pointer;user-select:none;touch-action:none}.sk-pad__up{grid-area:1/2}.sk-pad__left{grid-area:2/1}.sk-pad__down{grid-area:2/2}.sk-pad__right{grid-area:2/3}@media (max-width:620px){.sk-pad{left:50%;right:auto;transform:translateX(-50%);grid-template:44px/repeat(4,44px)}.sk-pad__left{grid-area:1/1}.sk-pad__up{grid-area:1/2}.sk-pad__down{grid-area:1/3}.sk-pad__right{grid-area:1/4}.sk-view .sk-bubble{bottom:60px}}";
    document.head.append(st);
  }
  let moving = false;
  S.onFrame((dt, t) => {
    if (!c.alive()) return;
    const p = me.root.position;
    let dx = (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0), dz = (keys.has("down") ? 1 : 0) - (keys.has("up") ? 1 : 0);
    if (target && !dx && !dz) { dx = target[0] - p.x; dz = target[1] - p.z; if (Math.hypot(dx, dz) < 0.25) { dx = dz = 0; target = null; } }
    const len = Math.hypot(dx, dz);
    if (len) {
      p.x = Math.max(bounds[0], Math.min(bounds[1], p.x + dx / len * 6.5 * dt));
      p.z = Math.max(bounds[2], Math.min(bounds[3], p.z + dz / len * 6.5 * dt));
      me.root.rotation.y = Math.atan2(dx, dz);
    }
    if (!!len !== moving) { moving = !!len; me.play(moving ? "walk" : "idle"); }
    S.cam.pos.set(p.x * 0.75, 3.7, p.z + 7); S.cam.look.set(p.x * 0.9, 1.7, p.z - 3);
    for (const s of spots) {
      if (s.gone || (target && s.id !== goal)) continue;  // walking by button: only the chosen spot counts
      if (s.ring && !still()) s.ring.scale.setScalar(1 + Math.sin(t * 3 + s.x) * 0.08);
      const near = Math.hypot(p.x - s.x, p.z - s.z) < (s.r || 1.25);
      if (!near) s.armed = true; else if (s.armed !== false) reach(s);
    }
  });
  c.task.append(h("p", "sk-mute", L("Walk with the arrow keys or WASD, the pad on the picture, or the buttons.", "Camina con las flechas o WASD, el mando de la imagen o los botones.")));
  return api;
}
