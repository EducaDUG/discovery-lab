/* Discovery Lab game kit - tilt-quiz.js  ("Marble Tilt")
   Mechanic: labyrinth-style tilt board with REAL physics (vendored cannon-es). Tilt the board with
   the arrow keys / WASD / on-screen pad (or the two sliders) and the marble rolls (the world gravity
   vector is tilted, the board mesh leans to match). Roll it past the posts into the answer pocket you
   choose; the marble settling in a pocket is your answer. "Reset marble" is free and unlimited, no
   timer, no fail state. Bonus only, no marks.
   Usage: await mountTiltMarble(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, sfx } from "./common.js?v=29";
import { createPhysics } from "./physics.js?v=29";

export async function mountTiltMarble(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Marble master!", es: "¡Maestro de la canica!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountTiltMarble(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "space", skyTop: "#27408b", skyMid: "#6d8be0", skyLow: "#cfe0ff", fogColor: 0x9fb4ea, fog: [30, 80], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud] = await Promise.all(["brick", "coin", "cloud"].map((n) => loadModel(MODELS + n + ".glb")));
  st.clouds(mCloud, 14, [70, 10, 40], [0, -2, -8]);
  const G = 12, phys = await createPhysics({ gravity: -G }), CANNON = phys.CANNON, W = 15, D = 19, PZ = -6.5;
  const boardG = new THREE.Group(); scene.add(boardG);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.75 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.6, D), floorMat); floor.position.y = -0.3; floor.receiveShadow = true; boardG.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 });
  const addWall = (x, z, w, d, h = 1.4, vis = true) => { if (vis) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat); m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; boardG.add(m); } const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2 + 0.6, d / 2)) }); b.position.set(x, h / 2 - 0.1, z); phys.world.addBody(b); return b; };
  const bodies = [];
  bodies.push(addWall(-W / 2 - 0.3, 0, 0.6, D), addWall(W / 2 + 0.3, 0, 0.6, D), addWall(0, D / 2 + 0.3, W + 1.2, 0.6), addWall(0, -D / 2 - 0.3, W + 1.2, 0.6));
  const fb = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(W, 0.3, D)) }); fb.position.set(0, -0.3, 0); phys.world.addBody(fb);
  for (const [x, z] of [[-3, 2.5], [3.5, 0.5], [-1, -1.2], [5, 4.5], [-5, -0.5]]) { const g = fitModel(THREE, mBrick, 1.6, true); g.position.set(x, 0.8, z); boardG.add(g); const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Cylinder(0.8, 0.8, 1.6, 12) }); b.position.set(x, 0.8, z); b.quaternion.setFromEuler(0, 0, 0); phys.world.addBody(b); bodies.push(b); }
  let labels = [], pockets = [], dividers = [];
  const legend = sh.ui("position:absolute;left:50%;top:78px;transform:translateX(-50%);z-index:21;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:min(94%,760px);pointer-events:none;");
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xf5f7ff, metalness: 0.95, roughness: 0.15 });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), ballMat); ballMesh.castShadow = true; boardG.add(ballMesh);
  const ball = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.55), linearDamping: 0.35, angularDamping: 0.3, allowSleep: false }); phys.world.addBody(ball); // a sleeping marble ignores the tilt
  let qi = -1, alive = true, tx = 0, tz = 0, ky = { u: 0, d: 0, l: 0, r: 0 }, locked = false, inPocket = 0, clock = 0, last = performance.now(), raf = 0;
  const MAXT = 0.42, resetBall = () => { ball.position.set(0, 0.7, 6.2); ball.velocity.set(0, 0, 0); ball.angularVelocity.set(0, 0, 0); inPocket = 0; };
  function build(i) {
    labels.forEach((l) => boardG.remove(l)); dividers.forEach((d) => { phys.world.removeBody(d.b); boardG.remove(d.m); }); labels = []; dividers = []; pockets = []; locked = false;
    const q = qs[i], n = q.options.length, pw = W / n;
    for (let k = 1; k < n; k++) { const x = -W / 2 + k * pw, m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 4.6), wallMat); m.position.set(x, 0.7, PZ - 0.2 - 0.0); m.castShadow = true; boardG.add(m); const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(0.2, 1.4, 2.3)) }); b.position.set(x, 0.6, PZ - 0.2); phys.world.addBody(b); dividers.push({ m, b }); }
    q.options.forEach((txt, k) => { const x = -W / 2 + (k + 0.5) * pw; const tint = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.5, 0.05, 4.4), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissiveIntensity: 0.35 })); tint.position.set(x, 0.03, PZ - 0.2); boardG.add(tint); dividers.push({ m: tint, b: new CANNON.Body() }); const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [pw * 0.97, pw * 0.485]); lab.position.set(x, 2.6, PZ - 1); boardG.add(lab); labels.push(lab); pockets.push({ x0: x - pw / 2, x1: x + pw / 2, k, tint }); });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; legend.innerHTML = ""; q.options.forEach((t, k) => { const c = document.createElement("span"); c.style.cssText = "background:rgba(10,20,40,.85);color:#fff;border:2px solid " + COLORS[k] + ";border-radius:10px;padding:4px 10px;font:700 14px system-ui;max-width:48%;"; c.textContent = LETTERS[k] + "  " + t; legend.appendChild(c); }); resetBall();
  }
  function settle(p) {
    if (locked) return; locked = true; sfx.play("thud");
    const res = sh.grade(qi, p.k, L("In the pocket!", "¡En el hueco!"));
    pockets.forEach((o) => { if (o.k === qs[qi].answer) { o.tint.material.emissiveIntensity = 1.4; } });
    if (res.right) st.coinBurst(mCoin, new THREE.Vector3(ball.position.x, 2, ball.position.z));
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Board cleared!", "¡Tablero completado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const m = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[e.code]; if (m) { ky[m] = 1; e.preventDefault(); } if (e.code === "KeyR") resetBall(); };
  const ku = (e) => { const m = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[e.code]; if (m) ky[m] = 0; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  // on-screen pad (touch + mouse) and a reset button
  const pad = (txt, css, key) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;width:56px;height:52px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;touch-action:none;" + css; let t0 = 0, rel = 0; const on = (v) => (e) => { e.preventDefault(); if (v) { t0 = performance.now(); clearTimeout(rel); ky[key] = 1; } else { clearTimeout(rel); rel = setTimeout(() => { ky[key] = 0; }, Math.max(0, 900 - (performance.now() - t0))); } }; b.addEventListener("pointerdown", on(1)); b.addEventListener("pointerup", on(0)); b.addEventListener("pointerleave", on(0)); b.addEventListener("pointercancel", on(0)); sh.wrap.appendChild(b); };
  pad("▲", "left:70px;bottom:70px;", "u"); pad("◀", "left:12px;bottom:12px;", "l"); pad("▼", "left:70px;bottom:12px;", "d"); pad("▶", "left:128px;bottom:12px;", "r");
  const rs = document.createElement("button"); rs.type = "button"; rs.textContent = L("Reset marble (R)", "Reiniciar canica (R)"); rs.style.cssText = "position:absolute;z-index:25;right:12px;bottom:12px;min-height:46px;border-radius:12px;border:2px solid #fff;background:#ffd23f;color:#3a2a00;font:800 14px system-ui;cursor:pointer;padding:0 14px;"; rs.onclick = resetBall; sh.wrap.appendChild(rs);
  sh.ui("position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:46%;" + sh.chip, L("Tilt with arrows/WASD or the pad - roll the marble into your answer pocket", "Inclina con flechas/WASD o los botones: lleva la canica al hueco de tu respuesta"));
  camera.position.set(0, 19, 15); camera.lookAt(0, 0, -1);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    const ax = (ky.r - ky.l), az = (ky.d - ky.u);
    tx += (ax * MAXT - tx) * Math.min(1, dt * 6); tz += (az * MAXT - tz) * Math.min(1, dt * 6);
    phys.world.gravity.set(Math.sin(tx) * G * 1.4, -G, Math.sin(tz) * G * 1.4);
    boardG.rotation.z = -tx * 0.5; boardG.rotation.x = tz * 0.5;
    phys.step(dt); ballMesh.position.copy(ball.position); ballMesh.quaternion.copy(ball.quaternion);
    if (ball.position.y < -3 || Math.abs(ball.position.x) > W) resetBall();
    if (!locked) { const p = pockets.find((o) => ball.position.x > o.x0 && ball.position.x < o.x1); if (p && ball.position.z < PZ + 1.2 && ball.velocity.length() < 2.2) { inPocket += dt; if (inPocket > 0.7) settle(p); } else inPocket = 0; }
    labels.forEach((l) => { const dc = camera.position.distanceTo(l.getWorldPosition(new THREE.Vector3())), k = Math.max(1, Math.min(1.6, dc / 22)); l.scale.set(l.userData.base[0] * k, l.userData.base[1] * k, 1); });
    st.sun.position.set(10, 28, 12); st.sun.target.position.set(0, 0, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  sh.say(L("Tilt the board to roll the marble into the right pocket!", "¡Inclina el tablero para llevar la canica al hueco correcto!"), "#fff", 4500);
  const api = { tick, stats: sh.stats, st, ball, ky, get pockets() { return pockets; }, resetBall, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountTiltMarble;
