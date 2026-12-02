/* Discovery Lab game kit - maze-quiz.js  ("Maze Walk")
   Mechanic: grid maze exploration. A NEW random hedge maze every question (recursive backtracker plus a few
   loops); the answer coins (with big labels) sit in different, spread-out spots each time. Step tile by tile
   with arrows / WASD / the on-screen pad (hold to repeat), moves are relative to the view. Walking onto an
   answer coin chooses it; you can always walk back and take another route first. Wrong: soft bonk + right
   coin lights + hook. View: wheel/pinch/+/- zoom, drag or Q/E turn, R/F tilt. No timer, no fail state.
   Bonus only, no marks.
   Usage: await mountMazeWalk(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountMazeWalk(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Maze solved!", es: "¡Laberinto resuelto!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountMazeWalk(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "forest", dress: { center: [0, -14] }, skyTop: "#2d7a3a", skyMid: "#a8e08a", skyLow: "#fff7c9", fogColor: 0xcfeebb, fog: [34, 100], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mCoin, mGrass, mCloud] = await Promise.all(["character", "coin", "grass", "cloud"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 12, [70, 8, 30], [0, 14, -10]);
  const CS = 3.2, hedge = new THREE.MeshStandardMaterial({ color: 0x2f8f3e, roughness: 0.95 }), floorM = new THREE.MeshStandardMaterial({ color: 0xd8c9a0, roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x4faa55, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.15); scene.add(hero.root); hero.play("idle");
  const camT = { yaw: 0, pitch: 0.95, dist: 16 }, cam = { yaw: 0, pitch: 0.95, dist: 16 };
  let world = new THREE.Group(), items = [], open = new Set(), pos = [0, 0], tgt = null, qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, keys = {}, rep = 0;
  scene.add(world);
  const key = (x, z) => x + "," + z, isOpen = (x, z) => open.has(key(x, z));
  function build(i) {
    scene.remove(world); world = new THREE.Group(); scene.add(world); items = []; open = new Set(); locked = false;
    const q = qs[i], n = q.options.length, H = 5, seen = new Set(["0,0"]), stack = [[0, 0]], dist = { "0,0": 0 }, order = [[0, 0]];
    // random perfect maze: cells at even coords, passages at odd coords, then punch a few extra openings (loops)
    const cx = (a) => a * 2, cz = (b) => -b * 2; open.add(key(0, 0));
    const nbrs = (a, b) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([da, db]) => [a + da, b + db, da, db]).filter(([x, y]) => x >= -2 && x <= 2 && y >= 0 && y < H);
    while (stack.length) {
      const [a, b] = stack[stack.length - 1], opts2 = nbrs(a, b).filter(([x, y]) => !seen.has(x + "," + y));
      if (!opts2.length) { stack.pop(); continue; }
      const [x, y, da, db] = opts2[Math.floor(Math.random() * opts2.length)];
      seen.add(x + "," + y); open.add(key(cx(a) + da, cz(b) + db)); open.add(key(cx(x), cz(y))); dist[x + "," + y] = dist[a + "," + b] + 1; order.push([x, y]); stack.push([x, y]);
    }
    for (let t = 0; t < 7; t++) { const a = Math.floor(Math.random() * 5) - 2, b = Math.floor(Math.random() * H), o = nbrs(a, b), c = o[Math.floor(Math.random() * o.length)]; open.add(key(cx(a) + c[2], cz(b) + c[3])); }
    // answers go to distinct, well-spread cells away from the start (different branches and depths each time)
    const far = order.filter(([a, b]) => dist[a + "," + b] >= 4).sort(() => Math.random() - 0.5), picks = [];
    far.forEach((c) => { if (picks.length < n && picks.every((p) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) >= 3)) picks.push(c); });
    far.forEach((c) => { if (picks.length < n && !picks.includes(c)) picks.push(c); });
    order.forEach((c) => { if (picks.length < n && !picks.includes(c) && (c[0] || c[1])) picks.push(c); });
    const ends = picks.map(([a, b]) => [cx(a), cz(b)]);
    open.forEach((c) => { const [x, z] = c.split(",").map(Number), t = new THREE.Mesh(new THREE.BoxGeometry(CS, 0.1, CS), floorM); t.position.set(x * CS, 0.03, z * CS); t.receiveShadow = true; world.add(t);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { if (!isOpen(x + dx, z + dz)) { const w = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.7 : CS + 0.7, 2.4, dz ? 0.7 : CS + 0.7), hedge); w.position.set(x * CS + dx * CS / 2, 1.2, z * CS + dz * CS / 2); w.castShadow = true; w.receiveShadow = true; world.add(w); } }); });
    q.options.forEach((txt, k) => { const [ex, ez] = ends[k], g = fitModel(THREE, mCoin, 1.5, true); g.position.set(ex * CS, 1.2, ez * CS); world.add(g); const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [5.6, 2.8]); lab.position.set(ex * CS, 4.2, ez * CS); world.add(lab); items.push({ g, lab, k, cx: ex, cz: ez, glow: 0 }); });
    pos = [0, 0]; tgt = null; hero.root.position.set(0, 0, 0);
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Explore the maze to find the coin with the right answer!", "¡Explora el laberinto y encuentra la moneda con la respuesta correcta!"), "#fff", 3600);
  }
  function choose(it) {
    if (locked) return; locked = true; sfx.play("thud"); const res = sh.grade(qi, it.k, L("Found it!", "¡Lo encontraste!")); if (res.right) st.coinBurst(mCoin, it.g.position.clone().add(world.position));
    items.forEach((x) => { x.glow = 3.5; x.good = x.k === qs[qi].answer; x.lab.visible = true; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Maze solved!", "¡Laberinto resuelto!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  // screen-relative step: the view turns in 90-degree snaps, so up/left/right/down always match what you see
  function step(sx, sz) {
    if (locked || tgt) return;
    const yw = Math.round(camT.yaw / (Math.PI / 2)) * Math.PI / 2, sn = Math.round(Math.sin(yw)), cs = Math.round(Math.cos(yw)), dx = sx * cs + sz * sn, dz = -sx * sn + sz * cs, nx = pos[0] + dx, nz = pos[1] + dz;
    if (!isOpen(nx, nz)) { sfx.play("click"); return; } tgt = [nx, nz]; hero.root.rotation.y = Math.atan2(dx, dz);
  }
  const dirOf = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const d = dirOf[e.code]; if (d) { keys.d = d; keys.c = e.code; e.preventDefault(); step(d[0], d[1]); } };
  const ku = (e) => { if (keys.c === e.code) keys.d = null; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const pad = (txt, css, d) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;width:56px;height:50px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;touch-action:none;" + css; b.addEventListener("pointerdown", (e) => { e.preventDefault(); keys.d = d; step(d[0], d[1]); }); b.addEventListener("pointerup", () => (keys.d = null)); b.addEventListener("pointerleave", () => (keys.d = null)); sh.wrap.appendChild(b); };
  pad("▲", "left:70px;bottom:68px;", [0, -1]); pad("◀", "left:12px;bottom:12px;", [-1, 0]); pad("▼", "left:70px;bottom:12px;", [0, 1]); pad("▶", "left:128px;bottom:12px;", [1, 0]);
  // view controls: zoom, turn (90-degree snaps), tilt
  const clampC = () => { camT.dist = Math.max(7, Math.min(34, camT.dist)); camT.pitch = Math.max(0.45, Math.min(1.35, camT.pitch)); };
  const zoom = (f) => { camT.dist *= f; clampC(); }, rot = (d) => { camT.yaw = Math.round(camT.yaw / (Math.PI / 2)) * Math.PI / 2 + d * Math.PI / 2; }, tilt = (d) => { camT.pitch += d; clampC(); };
  const camBtn = (txt, css, fn, title) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.title = title; b.setAttribute("aria-label", title); b.style.cssText = "position:absolute;z-index:25;width:44px;height:40px;border-radius:10px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 18px system-ui;cursor:pointer;" + css; b.addEventListener("click", fn); sh.wrap.appendChild(b); };
  camBtn("+", "right:12px;top:64px;", () => zoom(0.8), L("Zoom in", "Acercar")); camBtn("−", "right:12px;top:108px;", () => zoom(1.25), L("Zoom out", "Alejar"));
  camBtn("↻", "right:12px;top:152px;", () => rot(-1), L("Turn view right (E)", "Girar vista a la derecha (E)")); camBtn("↺", "right:12px;top:196px;", () => rot(1), L("Turn view left (Q)", "Girar vista a la izquierda (Q)"));
  camBtn("⇕", "right:12px;top:240px;", () => { camT.pitch = camT.pitch > 1.1 ? 0.6 : camT.pitch + 0.3; clampC(); }, L("Change angle (R)", "Cambiar ángulo (R)"));
  const camKeys = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === "Equal" || e.code === "NumpadAdd" || e.key === "+") zoom(0.8); else if (e.code === "Minus" || e.code === "NumpadSubtract") zoom(1.25); else if (e.code === "KeyQ") rot(1); else if (e.code === "KeyE") rot(-1); else if (e.code === "KeyR") tilt(0.25); else if (e.code === "KeyF") tilt(-0.25); };
  addEventListener("keydown", camKeys);
  const cv = st.renderer && st.renderer.domElement;
  if (cv) {
    cv.style.touchAction = "none"; cv.addEventListener("wheel", (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
    const ptrs = new Map(); let pd = 0;
    cv.addEventListener("pointerdown", (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [p, q2] = [...ptrs.values()]; pd = Math.hypot(p[0] - q2[0], p[1] - q2[1]); } });
    cv.addEventListener("pointermove", (e) => { if (!ptrs.has(e.pointerId)) return; const o = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [p, q2] = [...ptrs.values()], d = Math.hypot(p[0] - q2[0], p[1] - q2[1]); if (pd && d) { camT.dist *= pd / d; clampC(); } pd = d; }
      else { camT.pitch += (e.clientY - o[1]) * 0.006; camT.yaw -= (e.clientX - o[0]) * 0.006; clampC(); } });
    const up = (e) => { ptrs.delete(e.pointerId); pd = 0; if (!ptrs.size) camT.yaw = Math.round(camT.yaw / (Math.PI / 2)) * Math.PI / 2; };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  }
  const hint = sh.ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:40%;" + sh.chip, L("Walk: arrows/WASD or pad. View: wheel/pinch to zoom, drag or Q/E/R to turn", "Camina: flechas/WASD o botones. Vista: rueda/pellizco para zoom, arrastra o Q/E/R para girar")); setTimeout(() => (hint.style.opacity = 0), 12000);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    if (tgt) { const wx = tgt[0] * CS, wz = tgt[1] * CS, p = hero.root.position, dx = wx - p.x, dz = wz - p.z, d = Math.hypot(dx, dz), sp = 9 * dt; hero.play("walk"); if (d <= sp) { p.x = wx; p.z = wz; pos = tgt; tgt = null; const it = items.find((x) => x.cx === pos[0] && x.cz === pos[1]); if (it) choose(it); } else { p.x += (dx / d) * sp; p.z += (dz / d) * sp; } }
    else { hero.play("idle"); if (keys.d) { rep += dt; if (rep > 0.12) { rep = 0; step(keys.d[0], keys.d[1]); } } else rep = 0; }
    items.forEach((o) => { o.g.rotation.y += dt * 1.4; if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.5 : 0.1)); } o.lab.visible = locked || Math.hypot(hero.root.position.x - o.g.position.x, hero.root.position.z - o.g.position.z) < 24; const dc = camera.position.distanceTo(o.lab.getWorldPosition(new THREE.Vector3())), k = Math.max(1, Math.min(1.9, dc / 13)); o.lab.scale.set(o.lab.userData.base[0] * k, o.lab.userData.base[1] * k, 1); });
    const hp = hero.root.position, ks = 1 - Math.pow(0.003, dt); cam.yaw += (camT.yaw - cam.yaw) * ks; cam.pitch += (camT.pitch - cam.pitch) * ks; cam.dist += (camT.dist - cam.dist) * ks;
    const cp = Math.cos(cam.pitch); camera.position.lerp(new THREE.Vector3(hp.x + Math.sin(cam.yaw) * cp * cam.dist, hp.y + Math.sin(cam.pitch) * cam.dist, hp.z + Math.cos(cam.yaw) * cp * cam.dist), ks); camera.lookAt(hp.x - Math.sin(cam.yaw) * 3, 0, hp.z - Math.cos(cam.yaw) * 3);
    st.sun.position.set(hp.x + 12, 26, hp.z + 10); st.sun.target.position.copy(hp); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, step, zoom, rot, tilt, get items() { return items; }, get pos() { return pos; }, get busy() { return !!tgt; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("keydown", camKeys); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountMazeWalk;
