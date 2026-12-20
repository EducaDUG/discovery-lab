/* Critter Crane - a sunny river yard. The child drives a crane: left/right swing, up/down reach, Space grab or drop.
   Sites: bridge and raft in the river (z -3..3), tower on the near bank. */
import { makeAnimal } from "../../module-3-how-animals-act/sim-night-tracker/night-animals.js?v=1";
import { makeCritter } from "./critters.js?v=1";

const load = src => new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const CRANE = { x: 0, z: 10 }, PILE = { x: -7, z: 7.5 };
export const MAT = { straw: 0xe8c95a, planks: 0xc98a4b, logs: 0x8a5a34, stones: 0x9aa3ad, barrels: 0x3b82c4, blocks: 0xf2783d };

export async function initScene(view, { reduced, onPlace, onGrab, onMiss }) {
  let THREE, renderer;
  try { await load(new URL("../../../../engine/vendor/three.min.js", import.meta.url).href); THREE = window.THREE; renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { return null; }
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  view.append(renderer.domElement);
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute("aria-label", "3D building yard. Arrow keys move the crane, Space grabs and drops."); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  const scene = new THREE.Scene(); scene.background = C(0x9fd8f5); scene.fog = new THREE.Fog(C(0xbfe6f7), 45, 95);
  const cam = new THREE.PerspectiveCamera(48, 1, .1, 250);
  scene.add(new THREE.HemisphereLight(C(0xdff2ff), C(0x6c9a48), .75));
  const sun = new THREE.DirectionalLight(C(0xfff1cf), 1.15); sun.position.set(12, 22, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 }); scene.add(sun);
  const mats = {}; const M = (h, r = .8) => mats[h + "_" + r] || (mats[h + "_" + r] = new THREE.MeshStandardMaterial({ color: C(h), roughness: r }));
  const add = (geo, h, x, y, z, p = scene, shadow = true) => { const m = new THREE.Mesh(geo, typeof h === "number" ? M(h) : h); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m); return m; };
  const box = (h, x, y, z, w, ht, d, p) => add(new THREE.BoxGeometry(w, ht, d), h, x, y, z, p);
  const cyl = (h, x, y, z, r, len, p, seg = 16) => add(new THREE.CylinderGeometry(r, r, len, seg), h, x, y, z, p);
  const noise = (base, dots) => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 5); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; };
  const grass = noise("#6fb544", ["#7ec44f", "#5fa238", "#8fd05c"]); grass.repeat.set(14, 6);
  const gm = new THREE.MeshStandardMaterial({ map: grass, roughness: 1 });
  [18.5, -18.5].forEach(z => { add(new THREE.BoxGeometry(90, 3, 31), gm, 0, -1.5, z, scene, false); box(0x9c7245, 0, -1.2, z > 0 ? 3.05 : -3.05, 90, 2.2, .2); });
  box(0x2f6f8f, 0, -3, 0, 90, 1, 6.2);
  const water = add(new THREE.PlaneGeometry(90, 6.2, 90, 8), new THREE.MeshStandardMaterial({ color: C(0x3fb4e0), roughness: .18, metalness: .25, transparent: true, opacity: .82 }), 0, -.55, 0, scene, false); water.rotation.x = -Math.PI / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const trees = [];
  for (let i = 0; i < 46; i++) { const far = i < 30, x = far ? rnd(-34, 34) : (i % 2 ? 1 : -1) * rnd(13, 30), z = far ? rnd(-24, -8) : rnd(5, 24);
    const t = new THREE.Group(); t.position.set(x, 0, z); scene.add(t); cyl(0x8a5a34, 0, .8, 0, .25, 1.6, t); [0, 1, 2].forEach(k => add(new THREE.SphereGeometry(1.25 - k * .3, 14, 10), [0x3f9a3c, 0x55b34a, 0x71c95a][k], rnd(-.2, .2), 2 + k * .75, rnd(-.2, .2), t)); trees.push(t); }
  for (let i = 0; i < 160; i++) { const s = Math.random() < .5 ? 1 : -1; add(new THREE.SphereGeometry(.09, 6, 5), [0xffd23f, 0xff7f9c, 0xffffff, 0xb08cff][i % 4], rnd(-22, 22), .08, s * rnd(3.6, 20), scene, false); }
  [[-26, -38, 14], [4, -46, 20], [32, -40, 15]].forEach(([x, z, r]) => add(new THREE.SphereGeometry(r, 24, 16), 0x7fbd5c, x, -r * .55, z, scene, false));
  const clouds = [0, 1, 2, 3].map(i => { const g = new THREE.Group(); [[0, 0, 1.5], [1.4, -.2, 1.1], [-1.4, -.3, 1]].forEach(([x, y, r]) => add(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), x, y, 0, g, false)); g.position.set(-30 + i * 18, 12 + (i % 2) * 2, -30); scene.add(g); return g; });
  const hut = new THREE.Group(); hut.position.set(11, 0, 8); hut.rotation.y = -.6; scene.add(hut); box(0xf6dcb8, 0, 1.3, 0, 3.6, 2.6, 3, hut); add(new THREE.ConeGeometry(3, 1.7, 4), 0xd9503f, 0, 3.45, 0, hut).rotation.y = Math.PI / 4; box(0x6b4a2e, -.4, .8, 1.52, 1, 1.6, .08, hut);
  /* crane */
  const crane = new THREE.Group(); crane.position.set(CRANE.x, 0, CRANE.z); scene.add(crane);
  [-1.2, 1.2].forEach(x => { box(0x33384a, x, .35, 0, .7, .7, 3, crane); for (let k = -1; k <= 1; k++) cyl(0x1f2330, x, .35, k, .36, .75, crane).rotation.z = Math.PI / 2; });
  const turret = new THREE.Group(); turret.position.y = .9; crane.add(turret);
  box(0xffc533, 0, .5, .3, 2, 1, 2.2, turret); box(0xffc533, .55, 1.35, .1, .85, .9, 1, turret); box(0x8fd4ff, .55, 1.45, -.42, .7, .55, .06, turret); box(0x4a4f63, 0, .5, 1.6, 1.8, .7, .6, turret);
  cyl(0xffc533, -.4, 3.2, 0, .22, 4.6, turret);
  const jib = new THREE.Group(); jib.position.set(-.4, 5.4, 0); turret.add(jib);
  const arm = box(0xffb31f, 0, 0, -.5, .35, .4, 1, jib), trolley = box(0xd9503f, 0, -.3, -1, .6, .3, .6, jib);
  const rope = cyl(0x2b2b33, 0, 0, 0, .045, 1, scene); const hook = add(new THREE.TorusGeometry(.32, .09, 8, 20, Math.PI * 1.6), 0x4a4f63, 0, 3, 0);
  const shadowRing = add(new THREE.RingGeometry(.5, .72, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, side: THREE.DoubleSide }), 0, .05, 0, scene, false); shadowRing.rotation.x = -Math.PI / 2;
  const target = new THREE.Group(); scene.add(target); add(new THREE.RingGeometry(.75, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xffe14a, side: THREE.DoubleSide }), 0, 0, 0, target, false).rotation.x = -Math.PI / 2; const arrow = add(new THREE.ConeGeometry(.4, .9, 4), 0xffd23f, 0, 2.2, 0, target, false); arrow.rotation.x = Math.PI;
  /* pieces */
  const piece = mat => { const g = new THREE.Group(), h = MAT[mat];
    if (mat === "straw") for (let i = 0; i < 9; i++) cyl(h, -.8 + i * .2, .08, rnd(-.05, .05), .08, 1.95, g, 6).rotation.x = Math.PI / 2;
    else if (mat === "planks") for (let i = 0; i < 3; i++) box(h, -.62 + i * .62, .12, 0, .58, .22, 1.98, g);
    else if (mat === "logs") for (let i = 0; i < 4; i++) { const l = cyl(h, -.72 + i * .48, .24, 0, .24, 1.98, g); l.rotation.x = Math.PI / 2; }
    else if (mat === "stones") { const s = add(new THREE.DodecahedronGeometry(.75), h, 0, .45, 0, g); s.scale.set(1.1, .7, 1); }
    else if (mat === "barrels") { const b = cyl(h, 0, .5, 0, .55, 1.5, g); b.rotation.x = Math.PI / 2; [-.45, .45].forEach(z => add(new THREE.TorusGeometry(.56, .05, 8, 24), 0x33384a, 0, .5, z, g)); }
    else { box(h, 0, .42, 0, .84, .84, .84, g); box(0xffd9a8, 0, .86, 0, .5, .05, .5, g); }
    return g; };
  const site = new THREE.Group(); scene.add(site);
  const pile = new THREE.Group(); pile.position.set(PILE.x, 0, PILE.z); scene.add(pile);
  const beaver = makeCritter(THREE, "beaver"); beaver.position.set(-3.8, 0, 8.6); beaver.rotation.y = .5; scene.add(beaver);
  let pal = null, props = [], placed = [], slots = [], mat = "planks", challenge = "bridge", carrying = null, ang = 0, reach = 9, hookY = 3.6, anim = [], shake = 0, windOn = false, camOver = null, busy = false;
  const critter = k => ["bear", "rabbit", "duck", "owl"].includes(k) ? makeAnimal(THREE, k) : makeCritter(THREE, k);
  const wind = new THREE.Group(); scene.add(wind); for (let i = 0; i < 28; i++) add(new THREE.BoxGeometry(2, .04, .04), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 }), rnd(-15, 15), rnd(1, 7), rnd(2, 8), wind, false); wind.visible = false;
  const splashes = [];
  const splash = (x, z, color = 0xdff6ff) => { for (let i = 0; i < 40; i++) { const m = add(new THREE.SphereGeometry(rnd(.06, .16), 6, 5), color, x, -.3, z, scene, false); splashes.push({ m, vx: rnd(-3, 3), vy: rnd(2, 7), vz: rnd(-3, 3), t: 0 }); } };
  const pals = { bridge: ["bear", 0, 4.4], raft: ["hedgehog", -2.8, 4.2], tower: ["squirrel", 8.6, 5.6] };
  const tween = (ms, f) => anim.push({ t0: performance.now(), ms, f });
  function setChallenge(id) {
    challenge = id; busy = false; windOn = wind.visible = false;
    [...site.children].forEach(c => site.remove(c)); placed = []; slots = []; props = []; carrying && scene.remove(carrying); carrying = null; anim = [];
    pal && scene.remove(pal); const [k, x, z] = pals[id]; pal = critter(k); pal.position.set(x, 0, z); pal.rotation.y = k === "squirrel" ? -.6 : Math.PI + .35; if (k === "bear") pal.scale.setScalar(.8); scene.add(pal);
    if (id === "bridge") { box(0xc7b199, 0, -.05, 3.3, 2.6, .12, .7, site); box(0xc7b199, 0, -.05, -3.3, 2.6, .12, .7, site); }
  }
  const pileRefill = () => { [...pile.children].forEach(c => pile.remove(c)); [[-1.2, 0, 0], [1.2, 0, 0], [0, .5, -.3]].forEach(([x, y, z]) => { const p = piece(mat); p.position.set(x, y, z); pile.add(p); }); };
  function plan(m, opt = {}) {
    setChallenge(challenge); mat = m; pileRefill();
    if (challenge === "bridge") { slots = [2, 0, -2].map(z => ({ x: 0, y: 0, z })); const posts = opt.posts || 0; (posts === 1 ? [0] : posts === 2 ? [1, -1] : []).forEach(z => [-.8, .8].forEach(x => props.push(cyl(0x6b4a2e, x, -1.4, z, .18, 2.8, site)))); }
    if (challenge === "raft") slots = Array.from({ length: opt.count }, (_, i) => ({ x: (i - (opt.count - 1) / 2) * 1.95, y: -.66, z: 1.2 }));
    if (challenge === "tower") { slots = []; opt.layers.forEach((n, row) => { for (let i = 0; i < n; i++) slots.push({ x: 6 + (i - (n - 1) / 2) * .9, y: row * .86, z: 5.6 }); }); }
    return slots.length;
  }
  const hookXZ = () => ({ x: CRANE.x - .4 * Math.cos(ang) - Math.sin(ang) * reach, z: CRANE.z + .4 * Math.sin(ang) - Math.cos(ang) * reach });
  const aim = (x, z) => { const dx = x - CRANE.x, dz = z - CRANE.z; ang = Math.atan2(-dx, -dz); reach = Math.hypot(dx, dz); };
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
  function grabDrop() {
    if (busy || placed.length >= slots.length) return false;
    const h = hookXZ();
    if (!carrying) { if (!near(h, PILE, 2.6)) { onMiss && onMiss("pile"); return false; } carrying = piece(mat); scene.add(carrying); onGrab && onGrab(); return true; }
    const s = slots[placed.length]; if (!near(h, s, 1.7)) { onMiss && onMiss("slot"); return false; }
    const p = carrying; carrying = null; scene.remove(p); site.add(p); const from = { x: h.x, y: hookY - 1.1, z: h.z }; p.position.set(from.x, from.y, from.z); placed.push(p);
    tween(450, k => p.position.set(from.x + (s.x - from.x) * k, from.y + (s.y - from.y) * k * k, from.z + (s.z - from.z) * k));
    shake = .18; if (challenge !== "tower") splash(s.x, s.z); onPlace && onPlace(placed.length, slots.length); return true;
  }
  /* no-keyboard route: the crane drives itself to the next step */
  function auto() { if (busy || placed.length >= slots.length) return; const to = carrying ? slots[placed.length] : PILE, a0 = ang, r0 = reach; aim(to.x, to.z); const a1 = ang, r1 = reach; ang = a0; reach = r0;
    busy = true; tween(600, k => { ang = a0 + (a1 - a0) * k; reach = r0 + (r1 - r0) * k; }); setTimeout(() => { ang = a1; reach = r1; busy = false; grabDrop(); }, 660); }
  function test(pass) {
    busy = true; const c = challenge;
    if (c === "bridge") {
      const sag = pass ? .12 : 1; const walk = k => { const z = 4.4 - k * (pass ? 8.8 : 4.4); pal.position.z = z; const d = Math.max(0, 1 - Math.abs(z) / 3); pal.position.y = (Math.abs(z) < 3 ? .1 : 0) - d * sag * .8 + Math.abs(Math.sin(k * 30)) * .15; placed.forEach(p => p.position.y = -Math.max(0, 1 - Math.abs(p.position.z - z) / 3) * sag * .8); };
      tween(pass ? 3600 : 1900, walk);
      if (!pass) setTimeout(() => { if (challenge !== c) return; shake = .5; splash(0, 0); placed.forEach((p, i) => tween(900, k => { p.position.y = -.8 - k * 1.2; p.rotation.z = (i - 1) * k * .7; })); tween(900, k => pal.position.y = -.8 * k - .3); }, 1900);
    } else if (c === "raft") {
      const cargo = [-.9, 0, .9].map(x => { const b = new THREE.Group(); box(0xb8792f, 0, .3, 0, .7, .6, .7, b); [0xd9503f, 0xffd23f, 0x55b34a].forEach((h, i) => add(new THREE.SphereGeometry(.17, 10, 8), h, -.2 + i * .2, .68, 0, b)); site.add(b); b.position.set(x * (slots.length > 1 ? 1.3 : .6), 4, 1.2); return b; });
      const top = mat === "barrels" ? 1 : .5, y0 = slots[0] ? slots[0].y : -.66;
      cargo.forEach((b, i) => setTimeout(() => tween(500, k => b.position.y = 4 - (4 - (y0 + top)) * k * k), i * 500));
      setTimeout(() => { if (challenge !== c) return; const drop = pass ? .12 : 2; tween(1800, k => { [...placed, ...cargo].forEach(o => { if (o.userData.y == null) o.userData.y = o.position.y; o.position.y = o.userData.y - drop * k; }); pal.position.set(-2.8 + (pass ? 2.8 * k : 0), pass ? (y0 + top) * k : 0, 4.2 - (pass ? 2.2 * k : 0)); }); if (!pass) { splash(0, 1.2); shake = .4; } }, 1700);
    } else {
      wind.visible = windOn = true; const g = new THREE.Group(); g.position.set(5.5, 0, 5.6); site.add(g); setTimeout(() => placed.forEach(p => g.attach(p)), 100);
      const top = (placed.length ? placed[placed.length - 1].position.y : 0) + .9;
      tween(900, k => { pal.position.set(8.6 - 2.6 * k, top * k + Math.sin(k * Math.PI) * 1.2, 5.6); });
      setTimeout(() => { if (challenge !== c) return; if (pass) tween(2200, k => g.rotation.z = Math.sin(k * Math.PI * 5) * .025 * (1 - k));
        else { tween(1300, k => g.rotation.z = k * k * 1.45); tween(900, k => pal.position.set(6 + 2.4 * k, top * (1 - k) + Math.sin(k * Math.PI) * 2, 5.6 + k)); setTimeout(() => { shake = .5; splash(2, 5.6, 0xc7a87a); }, 1200); } }, 1200);
    }
    const ms = c === "bridge" ? (pass ? 3900 : 3200) : c === "raft" ? 3800 : 3600;
    return new Promise(ok => setTimeout(() => { busy = false; wind.visible = windOn = false; ok(); }, ms));
  }
  const held = new Set();
  const K = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" };
  cv.addEventListener("keydown", e => { if (K[e.key]) { held.add(K[e.key]); e.preventDefault(); } else if (e.code === "Space") { e.preventDefault(); if (!e.repeat) grabDrop(); } });
  cv.addEventListener("keyup", e => K[e.key] && held.delete(K[e.key])); cv.addEventListener("blur", () => held.clear()); cv.addEventListener("pointerdown", () => cv.focus({ preventScroll: true }));
  const pad = document.createElement("div"); pad.className = "cc-pad"; view.append(pad);
  [["l", "⬅️", "Swing left"], ["u", "⬆️", "Reach out"], ["d", "⬇️", "Pull in"], ["r", "➡️", "Swing right"], ["g", "🧲", "Grab or drop"]].forEach(([k, t, n]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-label", n); pad.append(b);
    if (k === "g") b.onclick = () => grabDrop(); else { b.onpointerdown = e => { e.preventDefault(); held.add(k); }; ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => held.delete(k))); b.onkeydown = e => { if (e.key === "Enter") { held.add(k); setTimeout(() => held.delete(k), 250); } }; } });
  const size = () => { const w = view.clientWidth || 600, h = view.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(view); size();
  let last = performance.now(); const look = new THREE.Vector3(0, 0, 2), goal = new THREE.Vector3(), first = { v: true };
  setChallenge("bridge"); pileRefill();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced();
    if (!busy) { if (held.has("l")) ang = Math.min(1.5, ang + dt * .9); if (held.has("r")) ang = Math.max(-1.5, ang - dt * .9); if (held.has("u")) reach = Math.min(14, reach + dt * 5); if (held.has("d")) reach = Math.max(2.5, reach - dt * 5); }
    anim = anim.filter(a => { const k = Math.min(1, (now - a.t0) / a.ms); a.f(k); return k < 1; });
    turret.rotation.y = ang; arm.scale.z = reach + 1; arm.position.z = -(reach + 1) / 2 + .6; trolley.position.z = -reach;
    const h = hookXZ(); hookY = 3.6 + (calm ? 0 : Math.sin(t * 1.6) * .08);
    hook.position.set(h.x, hookY, h.z); rope.position.set(h.x, (6.0 + hookY) / 2, h.z); rope.scale.y = 6.0 - hookY;
    if (carrying) { carrying.position.set(h.x, hookY - 1.15, h.z); carrying.rotation.y = calm ? 0 : Math.sin(t * 2) * .12; }
    shadowRing.position.set(h.x, Math.abs(h.z) < 3 ? -.45 : .06, h.z);
    const next = !busy && placed.length < slots.length ? (carrying ? slots[placed.length] : PILE) : null; target.visible = !!next;
    if (next) { target.position.set(next.x, carrying ? (challenge === "tower" ? next.y + .05 : challenge === "bridge" ? .1 : -.4) : .08, next.z); arrow.position.y = 2.4 + (calm ? 0 : Math.sin(t * 5) * .3); arrow.rotation.y = t * 2; }
    if (!calm) { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .9 + t * 2.2) * .07 + Math.sin(p.getY(i) * 2 + t * 1.6) * .05); p.needsUpdate = true;
      clouds.forEach((c, i) => c.position.x = ((t * .5 + i * 18 + 30) % 72) - 36); trees.forEach((tr, i) => tr.rotation.z = Math.sin(t * (windOn ? 7 : 1.2) + i) * (windOn ? .09 : .015)); }
    if (windOn) wind.children.forEach((w, i) => { w.position.x += dt * (14 + i % 5 * 3); if (w.position.x > 16) w.position.x = -16; });
    for (let i = splashes.length - 1; i >= 0; i--) { const s = splashes[i]; s.t += dt; s.vy -= 14 * dt; s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt; if (s.t > 1) { scene.remove(s.m); s.m.geometry.dispose(); splashes.splice(i, 1); } }
    beaver.userData.tick(t); pal && pal.userData.tick && pal.userData.tick(t);
    const fit = Math.max(1, 1.25 / cam.aspect);
    if (camOver) { cam.position.set(...camOver.pos); look.set(...camOver.look); }
    else { const c = challenge === "tower" ? { p: [8.5, 9, 18], l: [3, 1.6, 4] } : { p: [9.5, 11, 17.5], l: [-1, 0, 2.5] };
      goal.set(c.l[0] + (c.p[0] - c.l[0]) * fit, c.p[1] * fit, c.l[2] + (c.p[2] - c.l[2]) * fit); if (first.v || calm) { cam.position.copy(goal); first.v = false; } else cam.position.lerp(goal, .04); look.lerp(new THREE.Vector3(...c.l), .08); }
    if (shake > 0) { shake = Math.max(0, shake - dt); if (!calm && !camOver) cam.position.y += Math.sin(t * 60) * shake * .5; }
    cam.lookAt(look); renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return { setChallenge, plan, test, auto, grabDrop, focus: () => cv.focus({ preventScroll: true }), setCam: o => camOver = o, aim, pile: PILE, slots: () => slots, count: () => placed.length, carrying: () => !!carrying, hold: (k, on) => on ? held.add(k) : held.delete(k) };
}
