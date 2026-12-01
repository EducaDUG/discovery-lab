/* Discovery Lab game kit - maze-quiz.js  ("Maze Walk")
   Mechanic: grid maze exploration. A hedge maze with one long trunk, a junction and a corridor per answer;
   the answer coin (with its label) waits at the end of each corridor, plus a few dead-end stubs to
   explore. Step tile by tile with arrows / WASD / the on-screen pad (hold to repeat). Walking onto an
   answer coin chooses it; you can always walk back and take another corridor before that. Wrong: soft
   bonk + right coin lights + hook. No timer, no fail state. Bonus only, no marks.
   Usage: await mountMazeWalk(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=22";

export async function mountMazeWalk(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Maze solved!", es: "¡Laberinto resuelto!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountMazeWalk(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "forest", dress: { center: [0, -14] }, skyTop: "#2d7a3a", skyMid: "#a8e08a", skyLow: "#fff7c9", fogColor: 0xcfeebb, fog: [28, 80], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mCoin, mGrass, mCloud] = await Promise.all(["character", "coin", "grass", "cloud"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 12, [70, 8, 30], [0, 14, -10]);
  const CS = 3.2, hedge = new THREE.MeshStandardMaterial({ color: 0x2f8f3e, roughness: 0.95 }), floorM = new THREE.MeshStandardMaterial({ color: 0xd8c9a0, roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x4faa55, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.15); scene.add(hero.root); hero.play("idle");
  let world = new THREE.Group(), items = [], open = new Set(), pos = [0, 0], tgt = null, qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, keys = {}, rep = 0;
  scene.add(world);
  const key = (x, z) => x + "," + z, isOpen = (x, z) => open.has(key(x, z));
  function build(i) {
    scene.remove(world); world = new THREE.Group(); scene.add(world); items = []; open = new Set(); locked = false;
    const q = qs[i], n = q.options.length, TR = 4, BR = 4, xs = q.options.map((_, k) => (k - (n - 1) / 2) * 2);
    for (let z = 0; z >= -TR; z--) open.add(key(0, z));
    const jz = -TR; xs.forEach((x) => { const lo = Math.min(0, x), hi = Math.max(0, x); for (let a = lo; a <= hi; a++) open.add(key(a, jz)); });
    const ends = xs.map((x) => { for (let z = jz - 1; z >= jz - BR; z--) open.add(key(x, z)); return [x, jz - BR]; });
    [[0, -2, 1, 2], [0, -1, -1, 2]].forEach(([x0, z0, dir, len]) => { for (let a = 1; a <= len; a++) open.add(key(x0 + dir * a, z0)); });
    open.forEach((c) => { const [x, z] = c.split(",").map(Number), t = new THREE.Mesh(new THREE.BoxGeometry(CS, 0.1, CS), floorM); t.position.set(x * CS, 0.03, z * CS); t.receiveShadow = true; world.add(t);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { if (!isOpen(x + dx, z + dz)) { const w = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.7 : CS + 0.7, 2.4, dz ? 0.7 : CS + 0.7), hedge); w.position.set(x * CS + dx * CS / 2, 1.2, z * CS + dz * CS / 2); w.castShadow = true; w.receiveShadow = true; world.add(w); } }); });
    q.options.forEach((txt, k) => { const [ex, ez] = ends[k], g = fitModel(THREE, mCoin, 1.5, true); g.position.set(ex * CS, 1.2, ez * CS); world.add(g); const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.6, 1.8]); lab.position.set(ex * CS, 3.6, ez * CS); world.add(lab); items.push({ g, lab, k, cx: ex, cz: ez, glow: 0 }); });
    pos = [0, 0]; tgt = null; hero.root.position.set(0, 0, 0);
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Walk the maze to the coin with the right answer!", "¡Recorre el laberinto hasta la moneda con la respuesta correcta!"), "#fff", 3600);
  }
  function choose(it) {
    if (locked) return; locked = true; sfx.play("thud"); const res = sh.grade(qi, it.k, L("Found it!", "¡Lo encontraste!")); if (res.right) st.coinBurst(mCoin, it.g.position.clone().add(world.position));
    items.forEach((x) => { x.glow = 3.5; x.good = x.k === qs[qi].answer; x.lab.visible = true; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Maze solved!", "¡Laberinto resuelto!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  function step(dx, dz) { if (locked || tgt) return; const nx = pos[0] + dx, nz = pos[1] + dz; if (!isOpen(nx, nz)) { sfx.play("click"); return; } tgt = [nx, nz]; hero.root.rotation.y = Math.atan2(dx, dz); }
  const dirOf = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const d = dirOf[e.code]; if (d) { keys.d = d; keys.c = e.code; e.preventDefault(); step(d[0], d[1]); } };
  const ku = (e) => { if (keys.c === e.code) keys.d = null; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const pad = (txt, css, d) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;width:56px;height:50px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;touch-action:none;" + css; b.addEventListener("pointerdown", (e) => { e.preventDefault(); keys.d = d; step(d[0], d[1]); }); b.addEventListener("pointerup", () => (keys.d = null)); b.addEventListener("pointerleave", () => (keys.d = null)); sh.wrap.appendChild(b); };
  pad("▲", "left:70px;bottom:68px;", [0, -1]); pad("◀", "left:12px;bottom:12px;", [-1, 0]); pad("▼", "left:70px;bottom:12px;", [0, 1]); pad("▶", "left:128px;bottom:12px;", [1, 0]);
  const hint = sh.ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:46%;" + sh.chip, L("Step with arrows/WASD or the pad (hold to keep walking)", "Avanza con flechas/WASD o los botones (mantén para seguir)")); setTimeout(() => (hint.style.opacity = 0), 9000);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    if (tgt) { const wx = tgt[0] * CS, wz = tgt[1] * CS, p = hero.root.position, dx = wx - p.x, dz = wz - p.z, d = Math.hypot(dx, dz), sp = 9 * dt; hero.play("walk"); if (d <= sp) { p.x = wx; p.z = wz; pos = tgt; tgt = null; const it = items.find((x) => x.cx === pos[0] && x.cz === pos[1]); if (it) choose(it); } else { p.x += (dx / d) * sp; p.z += (dz / d) * sp; } }
    else { hero.play("idle"); if (keys.d) { rep += dt; if (rep > 0.12) { rep = 0; step(keys.d[0], keys.d[1]); } } else rep = 0; }
    items.forEach((o) => { o.g.rotation.y += dt * 1.4; if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.5 : 0.1)); } o.lab.visible = locked || Math.hypot(hero.root.position.x - o.g.position.x, hero.root.position.z - o.g.position.z) < 14; const dc = camera.position.distanceTo(o.lab.getWorldPosition(new THREE.Vector3())), k = Math.max(0.45, Math.min(1, dc / 14)); o.lab.scale.set(o.lab.userData.base[0] * k, o.lab.userData.base[1] * k, 1); });
    const hp = hero.root.position; camera.position.lerp(new THREE.Vector3(hp.x, hp.y + 13, hp.z + 9.5), 1 - Math.pow(0.003, dt)); camera.lookAt(hp.x, 0, hp.z - 4);
    st.sun.position.set(hp.x + 12, 26, hp.z + 10); st.sun.target.position.copy(hp); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, step, get items() { return items; }, get pos() { return pos; }, get busy() { return !!tgt; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountMazeWalk;
