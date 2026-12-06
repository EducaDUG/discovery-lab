/* Cold-Blooded Rangers - "Hunt" mission: drive a young reptile through land and water, chase its real food,
   avoid food it does not eat, and HIDE when a predator comes. Quiz-in-the-action, no health bar, no fail state.
   Game state runs on a setInterval (wall-clock); requestAnimationFrame only draws. Silent (no sound), so no mute needed. */

export const DIET = {
  croc: { sp: 3.6, wt: 7.2, food: [["🐟", "fish", "pez", "w"], ["🐸", "frog", "rana", "l"], ["🦆", "duck", "pato", "l"]], wrong: [["🌿", "plants", "plantas", "l"], ["🐛", "caterpillar", "oruga", "l"]],
    pred: { e: "🦅", en: "big bird", es: "ave grande", kind: "air" }, young: "A baby crocodile is food for big birds." },
  turtle: { sp: 2.2, wt: 6.6, food: [["🌿", "seagrass", "pasto marino", "w"], ["🦀", "crab", "cangrejo", "w"], ["🪸", "coral snack", "coral", "w"]], wrong: [["🐭", "mouse", "ratón", "l"], ["🐜", "ant", "hormiga", "l"]],
    pred: { e: "🦈", en: "shark", es: "tiburón", kind: "water" }, young: "Sharks hunt in the water. A turtle is safe on the beach!" },
  tuatara: { sp: 3.4, wt: 2.6, food: [["🪲", "beetle", "escarabajo", "l"], ["🐌", "snail", "caracol", "l"], ["🐛", "caterpillar", "oruga", "l"]], wrong: [["🐟", "fish", "pez", "l"], ["🐭", "mouse", "ratón", "l"]],
    pred: { e: "🐀", en: "rat", es: "rata", kind: "ground" }, young: "Rats came to New Zealand on ships. Tuataras hide in burrows!" },
  lizard: { sp: 4.4, wt: 2.4, food: [["🐜", "ant", "hormiga", "l"], ["🪲", "beetle", "escarabajo", "l"], ["🦗", "cricket", "grillo", "l"]], wrong: [["🐟", "fish", "pez", "l"], ["🍎", "apple", "manzana", "l"]],
    pred: { e: "🐈", en: "cat", es: "gato", kind: "ground" }, young: "Cats and birds hunt lizards. Lizards hide under rocks!" },
  snake: { sp: 3.8, wt: 3.2, food: [["🐭", "mouse", "ratón", "l"], ["🐸", "frog", "rana", "l"], ["🥚", "egg", "huevo", "l"]], wrong: [["🌿", "plants", "plantas", "l"], ["🪲", "beetle", "escarabajo", "l"]],
    pred: { e: "🦅", en: "eagle", es: "águila", kind: "air" }, young: "Eagles swoop on snakes. Snakes hide in bushes!" },
};
const SKIN = { croc: 0x4f7a3a, turtle: 0x6b8e3a, tuatara: 0x7b8a4a, lizard: 0xc98a3a, snake: 0x6a9a3a };
const DURATION = 100000, R = 24, POND = { x: -8, z: 2, r: 8.5 };

export async function mountHunt(host, { id, L, onEnd, onClose, name }) {
  const D = DIET[id], T = window.THREE;
  const wrap = document.createElement("div"); wrap.className = "rg-hunt";
  wrap.innerHTML = `<canvas></canvas><div class="rg-hud"><b id="h-t">100</b><span id="h-s">0</span><span id="h-c"></span></div>
    <div class="rg-menu"><div class="rg-ban" id="h-b"></div><div class="rg-vig" id="h-v"></div><div class="rg-joy" id="h-j"><i></i></div>
    <button type="button" class="rg-x" id="h-x" aria-label="${L("Close", "Cerrar")}">✕</button><div class="rg-end" id="h-e"></div></div>`;
  host.append(wrap);
  const $ = s => wrap.querySelector(s), canvas = $("canvas");
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) {
    $("#h-e").innerHTML = `<div><h3>${L("This needs 3D", "Esto necesita 3D")}</h3><p>${L("The Hunt game cannot show on this device. Try another mission!", "El juego de Caza no se ve en este dispositivo. ¡Prueba otra misión!")}</p><button type="button" class="rg-go" id="h-cl">OK</button></div>`;
    $("#h-e").classList.add("on"); $("#h-cl").onclick = () => { wrap.remove(); onClose && onClose(); }; return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(); scene.background = new T.Color(0x9fd4f0); scene.fog = new T.Fog(0x9fd4f0, 30, 70);
  const cam = new T.PerspectiveCamera(48, 1, .1, 120);
  scene.add(new T.HemisphereLight(0xffffff, 0x6a8a4a, .9)); const sun = new T.DirectionalLight(0xfff2d0, 1.1); sun.position.set(10, 20, 8); scene.add(sun);
  const C = h => new T.Color(h).convertSRGBToLinear();
  const M = (h, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: C(h), roughness: .8 }, o));
  const canvasTex = (w, f) => { const c = document.createElement("canvas"); c.width = c.height = w; f(c.getContext("2d"), w); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  /* ground + pond */
  const gtex = canvasTex(256, (g, w) => { g.fillStyle = "#6fae46"; g.fillRect(0, 0, w, w); for (let i = 0; i < 1800; i++) { g.fillStyle = `hsl(${85 + Math.random() * 30},45%,${34 + Math.random() * 22}%)`; g.fillRect(Math.random() * w, Math.random() * w, 2, 3); } }); gtex.repeat.set(10, 10);
  const ground = new T.Mesh(new T.CircleGeometry(R + 6, 48), new T.MeshStandardMaterial({ map: gtex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const sandR = new T.Mesh(new T.RingGeometry(POND.r - .2, POND.r + 1.6, 48), M(0xd9c28a)); sandR.rotation.x = -Math.PI / 2; sandR.position.set(POND.x, .02, POND.z); scene.add(sandR);
  const wtex = canvasTex(128, (g, w) => { g.fillStyle = "#2b8fc4"; g.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; g.beginPath(); const x = Math.random() * w, y = Math.random() * w; g.arc(x, y, 6 + Math.random() * 12, 0, 3); g.stroke(); } }); wtex.repeat.set(4, 4);
  const water = new T.Mesh(new T.CircleGeometry(POND.r, 40), new T.MeshStandardMaterial({ map: wtex, roughness: .15, metalness: .1, transparent: true, opacity: .92 })); water.rotation.x = -Math.PI / 2; water.position.set(POND.x, .05, POND.z); scene.add(water);
  const rim = new T.Mesh(new T.RingGeometry(R, R + 6, 48), new T.MeshBasicMaterial({ color: 0x2c5a2a })); rim.rotation.x = -Math.PI / 2; rim.position.y = .01; scene.add(rim);
  /* bushes = hiding places */
  const bushes = [];
  [[8, -9], [14, 6], [4, 12], [-4, -14], [16, -4], [-18, -10], [-2, 16]].forEach(([x, z]) => { const b = new T.Group(); b.position.set(x, 0, z);
    for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.SphereGeometry(1, 12, 10), M([0x2f7a34, 0x3c8f3a, 0x287030][i % 3])); s.scale.set(1.5, 1.1, 1.5); s.position.set((Math.random() - .5) * 2.2, 1 + Math.random() * .5, (Math.random() - .5) * 2.2); b.add(s); }
    scene.add(b); bushes.push({ x, z, g: b }); });
  [[-20, 14], [20, 12], [-14, 18], [12, -18], [-22, -2]].forEach(([x, z]) => { const t = new T.Group(); const tr = new T.Mesh(new T.CylinderGeometry(.35, .5, 3, 8), M(0x6b4a2a)); tr.position.y = 1.5; const cr = new T.Mesh(new T.SphereGeometry(2, 12, 10), M(0x2a8a3a)); cr.position.y = 4; t.add(tr, cr); t.position.set(x, 0, z); scene.add(t); });
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, d = 6 + Math.random() * 16; const rk = new T.Mesh(new T.DodecahedronGeometry(.6 + Math.random() * .5, 0), M(0x8a8a86)); rk.position.set(Math.cos(a) * d, .3, Math.sin(a) * d); if (Math.hypot(rk.position.x - POND.x, rk.position.z - POND.z) > POND.r + 1) scene.add(rk); }
  /* emoji billboards */
  const texCache = {};
  const emojiSprite = (e, size = 2.4) => { const tx = texCache[e] ||= canvasTex(128, (g, w) => { g.font = "92px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, w / 2, w / 2 + 6); });
    tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, fog: false })); s.scale.set(size, size, 1); return s; };
  const disc = (r, col, op) => { const m = new T.Mesh(new T.CircleGeometry(r, 20), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .08; return m; };
  /* the player reptile (stylised, low-poly) */
  const hero = new T.Group(), body = new T.Group(); hero.add(body); scene.add(hero);
  const sk = M(SKIN[id], { roughness: .55 }); const ball = (x, y, z, sx, sy, sz, m = sk) => { const s = new T.Mesh(new T.SphereGeometry(1, 14, 10), m); s.position.set(x, y, z); s.scale.set(sx, sy, sz); body.add(s); return s; };
  const segs = [];
  if (id === "snake") { for (let i = 0; i < 12; i++) { const s = ball(0, .45, -i * .5, .45 - i * .018, .4 - i * .015, .45 - i * .018, M(i % 2 ? 0x4f8a2a : 0x7ab33a)); s.userData.i = i; segs.push(s); } ball(0, .5, .35, .5, .38, .6); ball(-.2, .75, .5, .1, .1, .1, M(0xffe030)); ball(.2, .75, .5, .1, .1, .1, M(0xffe030)); }
  else if (id === "turtle") { ball(0, .7, 0, 1.3, .8, 1.6, M(0x4a6a28)); ball(0, .45, 0, 1.2, .35, 1.5, M(0xe0cd8a)); ball(0, .55, 1.9, .5, .45, .6); ball(1.2, .3, .9, .6, .18, .35); ball(-1.2, .3, .9, .6, .18, .35); ball(1.0, .3, -1, .5, .16, .3); ball(-1.0, .3, -1, .5, .16, .3); }
  else { const L1 = id === "croc" ? 2.6 : id === "tuatara" ? 1.5 : 1.2, W = id === "croc" ? .75 : .55; ball(0, .6, 0, W, .5, L1); ball(0, .62, L1 + .5, W * .7, .4, .9); ball(-.25, .95, L1 + .55, .1, .1, .1, M(0xffd030)); ball(.25, .95, L1 + .55, .1, .1, .1, M(0xffd030));
    for (let i = 0; i < 5; i++) ball(0, .55 - i * .06, -L1 - i * .45, W * (.8 - i * .13), .4 - i * .05, .6);
    [[1, .7], [-1, .7], [1, -.8], [-1, -.8]].forEach(([sx, z]) => ball(sx * (W + .2), .25, z * L1 * .6, .3, .2, .4));
    if (id === "tuatara") for (let i = 0; i < 8; i++) { const c = new T.Mesh(new T.ConeGeometry(.12, .3, 5), M(0xc8d07a)); c.position.set(0, 1.1, L1 - i * .45 + .4); body.add(c); }
    if (id === "croc") for (let i = 0; i < 6; i++) { const c = new T.Mesh(new T.ConeGeometry(.12, .28, 5), M(0x3a5a2a)); c.position.set(0, 1.0, L1 - i * .55); body.add(c); } }
  const shadow = disc(1.4, 0x000000, .25); scene.add(shadow);
  const hide = emojiSprite("🌿", 2); hide.visible = false; scene.add(hide);
  /* entities */
  const inPond = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r - .4;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const place = z => { for (let k = 0; k < 60; k++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * (R - 2); const x = Math.cos(a) * d, zz = Math.sin(a) * d; if (z === "w" ? inPond(x, zz) : (!inPond(x, zz) && Math.hypot(x - POND.x, zz - POND.z) > POND.r + 1 && !bushes.some(b => Math.hypot(b.x - x, b.z - zz) < 2.4))) return [x, zz]; } return [0, 0]; };
  const items = [];
  const spawn = (def, good) => { const [x, z] = place(def[3]); const sp = emojiSprite(def[0], 2.1); sp.position.set(x, 1.1, z); const rg = disc(.9, 0xffffff, .35); rg.position.set(x, .09, z); scene.add(sp, rg);
    const it = { def, good, x, z, sp, rg, vx: 0, vz: 0, t: 0, zone: def[3] }; items.push(it); return it; };
  D.food.forEach(f => { spawn(f, true); spawn(f, true); }); D.wrong.forEach(f => spawn(f, false));
  const rm = it => { scene.remove(it.sp, it.rg); items.splice(items.indexOf(it), 1); };
  const pred = { sp: emojiSprite(D.pred.e, 3.4), sh: disc(1.6, 0x000000, .35), on: false, x: 0, z: 0, until: 0, warn: 0, hid: false, caughtThisRound: false };
  pred.sp.visible = pred.sh.visible = false; scene.add(pred.sp, pred.sh);
  /* state */
  const S = { x: 0, z: -2, hx: 0, hz: 1, score: 0, eaten: 0, hides: 0, caught: 0, combo: 0, stun: 0, left: DURATION, running: false, hidden: false, nextPred: 12000, over: false };
  const keys = {}; let joy = null;
  const kd = e => { const k = e.key; if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight| |w|a|s|d|W|A|S|D)$/.test(k) && S.running) { keys[k.toLowerCase()] = true; e.preventDefault(); } }, ku = e => { delete keys[e.key.toLowerCase()]; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const joyEl = $("#h-j"); const jp = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { if (!S.running) return; canvas.setPointerCapture(e.pointerId); const p = jp(e); joy = { ox: p.x, oy: p.y, dx: 0, dz: 0 }; joyEl.style.cssText = `left:${p.x - 40}px;top:${p.y - 40}px;display:block`; });
  canvas.addEventListener("pointermove", e => { if (!joy) return; const p = jp(e); let dx = p.x - joy.ox, dy = p.y - joy.oy; const l = Math.hypot(dx, dy), m = 40; if (l > m) { dx = dx / l * m; dy = dy / l * m; } joy.dx = dx / m; joy.dz = dy / m; joyEl.firstChild.style.transform = `translate(${dx}px,${dy}px)`; });
  const jend = () => { joy = null; joyEl.style.display = "none"; joyEl.firstChild.style.transform = ""; };
  canvas.addEventListener("pointerup", jend); canvas.addEventListener("pointercancel", jend);
  /* feedback */
  const say = (t, cls = "") => { const b = $("#h-b"); b.textContent = t; b.className = "rg-ban on " + cls; clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove("on"), 2600); };
  const popAt = (txt, x, z) => { const v = new T.Vector3(x, 2, z).project(cam), r = canvas.getBoundingClientRect(); const p = document.createElement("div"); p.className = "rg-pop"; p.textContent = txt; p.style.left = r.left + (v.x * .5 + .5) * r.width + "px"; p.style.top = r.top + (-v.y * .5 + .5) * r.height + "px"; document.body.append(p); setTimeout(() => p.remove(), 1200); };
  const hud = () => { $("#h-t").textContent = Math.max(0, Math.ceil(S.left / 1000)); $("#h-s").textContent = "⭐ " + S.score; $("#h-c").textContent = S.combo > 1 ? "🔥 x" + S.combo : ""; };
  const nm = d => L(d[1], d[2]);
  /* game step (setInterval, wall-clock) */
  let last = performance.now(), tick = 0;
  const step = () => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (!S.running) return;
    S.left -= dt * 1000; if (S.left <= 0) return finish();
    S.stun = Math.max(0, S.stun - dt);
    let ix = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0), iz = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    if (joy) { ix += joy.dx; iz += joy.dz; }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const wet = inPond(S.x, S.z), spd = (wet ? D.wt : D.sp) * (S.stun > 0 ? 0 : 1);
    if (il > .05) { S.hx = ix / Math.max(il, 1e-3); S.hz = iz / Math.max(il, 1e-3); }
    S.x += ix * spd * dt; S.z += iz * spd * dt; const rr = Math.hypot(S.x, S.z); if (rr > R - 1) { S.x *= (R - 1) / rr; S.z *= (R - 1) / rr; }
    S.moving = il * (S.stun > 0 ? 0 : 1);
    /* hiding */
    const inBush = bushes.some(b => Math.hypot(b.x - S.x, b.z - S.z) < 2.2);
    S.hidden = pred.on && (D.pred.kind === "water" ? !wet : inBush) || (!pred.on && false); S.inBush = inBush;
    /* items */
    items.forEach(it => { it.t -= dt; if (it.t <= 0) { const a = rnd(0, 6.28); it.vx = Math.cos(a) * 1.3; it.vz = Math.sin(a) * 1.3; it.t = rnd(1, 2.5); }
      const dx = it.x - S.x, dz = it.z - S.z, d = Math.hypot(dx, dz); let sx = it.vx, sz = it.vz; if (d < 4.5 && d > .01) { sx += dx / d * 2.4; sz += dz / d * 2.4; }
      const nx = it.x + sx * dt, nz = it.z + sz * dt; if (it.zone === "w" ? inPond(nx, nz) : (!inPond(nx, nz) && Math.hypot(nx, nz) < R - 1)) { it.x = nx; it.z = nz; } else { it.vx *= -1; it.vz *= -1; }
      it.sp.position.set(it.x, 1.1 + Math.sin(now / 300 + it.x) * .12, it.z); it.rg.position.set(it.x, .09, it.z);
      if (S.stun <= 0 && d < 1.5) eat(it); });
    /* predator */
    if (!pred.on && S.left < DURATION - S.nextPred && S.left > 9000) startPred(now);
    if (pred.on) {
      const sp = D.pred.kind === "air" ? 4.4 : D.pred.kind === "water" ? 4.6 : 4.2, tx = S.x, tz = S.z, dx = tx - pred.x, dz = tz - pred.z, d = Math.hypot(dx, dz);
      if (pred.warn > 0) { pred.warn -= dt; }
      else if (S.hidden) { if (d > 3.2) { pred.x += dx / d * sp * dt; pred.z += dz / d * sp * dt; } else { pred.x += Math.cos(now / 500) * dt * 1.6; pred.z += Math.sin(now / 600) * dt * 1.6; } if (d < 7 && !pred.hid) { pred.hid = true; S.hides++; S.score += 20; S.combo = 0; popAt("+20", S.x, S.z); say(L("Phew! Hidden! The " + D.pred.en + " cannot find you.", "¡Uf! ¡Escondido! El " + D.pred.es + " no te encuentra."), "good"); } }
      else if (d > .01) { let nx = pred.x + dx / d * sp * dt, nz = pred.z + dz / d * sp * dt; if (D.pred.kind === "water" && !inPond(nx, nz)) { nx = pred.x; nz = pred.z; } pred.x = nx; pred.z = nz;
        if (d < 1.3 && S.stun <= 0 && !pred.over) caught(); }
      pred.sp.position.set(pred.x, D.pred.kind === "air" ? 3.4 + Math.sin(now / 250) * .3 : 1.4, pred.z); pred.sh.position.set(pred.x, .1, pred.z);
      if (now > pred.until) endPred();
    }
    hud();
  };
  const eat = it => {
    if (it.good) { S.combo++; const pts = 10 + Math.min(10, S.combo * 2); S.score += pts; S.eaten++; popAt("+" + pts, it.x, it.z); say(L("Yum! " + cap(nm(it.def)) + " is food for a " + name + "!", "¡Ñam! ¡" + cap(nm(it.def)) + " es comida para: " + name + "!"), "good"); hero.userData.punch = 1; }
    else { S.combo = 0; S.score = Math.max(0, S.score - 5); S.stun = 1.2; popAt("-5", it.x, it.z); say(L("Yuck! A " + name + " does not eat " + it.def[1] + ".", "¡Puaj! " + cap(name) + " no come " + it.def[2] + "."), "bad"); }
    const def = it.def, good = it.good; rm(it); setTimeout(() => S.running && spawn(def, good), 900);
  };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const startPred = now => { pred.on = true; pred.hid = false; pred.over = false; const a = rnd(0, 6.28); const kind = D.pred.kind;
    if (kind === "water") { pred.x = POND.x + Math.cos(a) * 3; pred.z = POND.z + Math.sin(a) * 3; } else { pred.x = Math.cos(a) * (R - 2); pred.z = Math.sin(a) * (R - 2); }
    pred.warn = 2.4; pred.until = now + 11000; pred.sp.visible = pred.sh.visible = true;
    $("#h-v").classList.add("on"); say(kind === "water" ? L("⚠️ Danger! The " + D.pred.en + " is in the water! Get out!", "⚠️ ¡Un " + D.pred.es + " en el agua! ¡Sal del agua!") : L("⚠️ Danger! The " + D.pred.en + " is coming! Hide in a bush!", "⚠️ ¡Viene un " + D.pred.es + "! ¡Escóndete en un arbusto!"), "warn"); };
  const endPred = () => { pred.on = false; pred.sp.visible = pred.sh.visible = false; $("#h-v").classList.remove("on"); S.nextPred = DURATION - S.left + rnd(13000, 17000);
    if (!pred.caughtThisRound && !pred.hid) { S.score += 10; say(L("The " + D.pred.en + " flew off. Good moves!", "El " + D.pred.es + " se fue. ¡Bien hecho!"), "good"); } pred.caughtThisRound = false; };
  const caught = () => { pred.over = true; pred.caughtThisRound = true; S.caught++; S.combo = 0; S.score = Math.max(0, S.score - 10); S.stun = 1.8; popAt("-10", S.x, S.z); S.x = 0; S.z = -2; pred.sp.visible = pred.sh.visible = false; pred.on = false; $("#h-v").classList.remove("on"); S.nextPred = DURATION - S.left + rnd(12000, 16000);
    say(L("Caught! " + D.young, "¡Te atraparon! Corre a un arbusto para esconderte."), "bad"); };
  const finish = () => { if (S.over) return; S.over = true; S.running = false; clearInterval(iv); const e = $("#h-e");
    e.innerHTML = `<div><h3>🏁 ${L("Round over!", "¡Fin de la ronda!")}</h3><p class="b">⭐ ${S.score}</p><p>${L("Food eaten", "Comidas")}: ${S.eaten} · ${L("Hid from the " + D.pred.en, "Veces escondido")}: ${S.hides} · ${L("Caught", "Atrapado")}: ${S.caught}</p>
      <p>${L("A " + name + " eats", "Come")}: ${D.food.map(f => f[0] + " " + nm(f)).join(", ")}.</p><p>${L("Danger", "Peligro")}: ${D.pred.e} ${L(D.pred.en, D.pred.es)}. ${L(D.young, "Escóndete a tiempo para ponerte a salvo.")}</p>
      <button type="button" class="rg-go" id="h-ag">${L("Pick another reptile", "Elegir otro reptil")}</button> <button type="button" class="rg-go alt" id="h-cl">${L("Close", "Cerrar")}</button></div>`;
    e.classList.add("on"); onEnd && onEnd({ score: S.score, eaten: S.eaten, hides: S.hides, caught: S.caught });
    $("#h-ag").onclick = () => close(); $("#h-cl").onclick = () => close(); };
  /* render loop (cosmetic only) */
  let raf = 0; const resize = () => { const w = wrap.clientWidth || 600, h = wrap.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; resize();
  const ro = new ResizeObserver(resize); ro.observe(wrap);
  const draw = t => { raf = requestAnimationFrame(draw);
    const asp = cam.aspect, k = asp < 1 ? 1.5 : 1; cam.position.x += (S.x - cam.position.x + 0) * .12; cam.position.y = 15 * k; cam.position.z += (S.z + 13 * k - cam.position.z) * .12; cam.lookAt(S.x, 0, S.z - 1);
    hero.position.set(S.x, inPond(S.x, S.z) ? -.15 : 0, S.z); const ang = Math.atan2(S.hx, S.hz); let da = ang - hero.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); hero.rotation.y += da * .25;
    const wob = Math.sin(t / 90) * (S.moving || 0) * .1; body.rotation.z = wob; hero.userData.punch = Math.max(0, (hero.userData.punch || 0) - .06); hero.scale.setScalar(1 + hero.userData.punch * .25);
    if (id === "snake") segs.forEach(s => { s.position.x = Math.sin(t / 160 - s.userData.i * .7) * .35 * (S.moving || .25); });
    shadow.position.set(S.x, .1, S.z); hide.visible = S.hidden; hide.position.set(S.x, 2.6, S.z); body.visible = !S.hidden || Math.sin(t / 200) > -2; hero.traverse(o => { if (o.material && o.isMesh) { o.material.transparent = true; o.material.opacity = S.hidden ? .35 : 1; } });
    water.material.map.offset.x = t / 9000; renderer.render(scene, cam); };
  /* start screen */
  const e0 = $("#h-e"); e0.innerHTML = `<div><h3>${L("Hunt!", "¡A cazar!")}</h3><p>${L("You are a baby " + name + ". Drive it with the arrow keys, WASD or by dragging.", "Eres un bebé de " + name + ". Muévelo con las flechas, WASD o arrastrando.")}</p>
    <p>${L("Eat", "Come")}: ${D.food.map(f => f[0]).join(" ")} &nbsp; ${L("Run from", "Huye de")}: ${D.pred.e}</p><p>${L("Bushes 🌿 hide you.", "Los arbustos 🌿 te esconden.")}</p><button type="button" class="rg-go" id="h-go">${L("Go!", "¡Vamos!")}</button></div>`; e0.classList.add("on");
  let iv = 0; const close = () => { clearInterval(iv); cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); ro.disconnect(); renderer.dispose(); wrap.remove(); onClose && onClose(); };
  $("#h-x").onclick = close;
  $("#h-go").onclick = () => { e0.classList.remove("on"); S.running = true; last = performance.now(); iv = setInterval(step, 33); say(L("Chase the food! Run away from danger!", "¡Persigue la comida! ¡Huye del peligro!")); };
  raf = requestAnimationFrame(draw);
  window.__hunt = { S, pred, items, D, step };
  return { close };
}
