/* Discovery Lab game kit - push-quiz.js  ("Crate Push")
   Mechanic: sokoban-style pushing with real rigid-body physics (cannon-es) + the third-person controller.
   Labelled answer crates sit on the island. Walk into a crate to shove it; push the one you choose into
   the glowing goal ring and let it settle there. Crates that fall off the edge simply respawn. A wrong
   crate shows the right answer + memory hook. No timer, no fail state. Bonus only, no marks.
   Usage: await mountCratePush(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";
import { createController } from "./controller.js?v=24";
import { createPhysics } from "./physics.js?v=24";

export async function mountCratePush(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "All crates delivered!", es: "¡Todas las cajas entregadas!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountCratePush(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "autumn", dress: { center: [0, -4] }, skyTop: "#7a4bd8", skyMid: "#c8a6ff", skyLow: "#ffe0f0", fogColor: 0xdcc8f5, fog: [34, 96], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mBrick, mCoin, mCloud, mIsland, mFlag] = await Promise.all(["character", "brick", "coin", "cloud", "platform-grass-large-round", "flag"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 34); isl.position.set(0, 0, -4); scene.add(isl); st.clouds(mCloud, 18, [90, 14, 50], [0, 3, -8]);
  const phys = await createPhysics({ gravity: -14 }), CANNON = phys.CANNON; phys.floor(0);
  const wall = (x, z, w, d) => { const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(w / 2, 2, d / 2)) }); b.position.set(x, 1, z); phys.world.addBody(b); };
  wall(0, -18.5, 32, 5); wall(0, 11.5, 32, 5); wall(-16.5, -4, 5, 32); wall(16.5, -4, 5, 32);
  const GOAL = new THREE.Vector3(0, 0, -12);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.14, 10, 48), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.set(GOAL.x, 0.1, GOAL.z); scene.add(ring);
  const flag = cloneModel(mFlag).root; flag.scale.setScalar(2.2); flag.position.set(0, 0, -14.5); scene.add(flag);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.2); scene.add(hero.root); hero.play("idle");
  const ground = { cx: 0, cz: -4, hw: 12.5, hd: 12.5, top: 0 };
  const ctl = createController({ THREE, camera, canvas: st.renderer.domElement, host: sh.wrap, character: hero, colliders: [ground], opts: { killY: -10, camDist: 10, camHeight: 8, lookHeight: 1.5, speed: 5.2 } });
  ctl.respawn(0, 0.01, 6); ctl.snapCamera();
  const pusher = new CANNON.Body({ type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.75) }); phys.world.addBody(pusher);
  let crates = [], qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, settleT = 0;
  function build(i) {
    crates.forEach((c) => { phys.remove(c.body); scene.remove(c.g); scene.remove(c.lab); }); crates = []; locked = false; settleT = 0;
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const x = (k - (n - 1) / 2) * 4.6, z = -2 - (k % 2) * 1.2;
      const g = fitModel(THREE, mBrick, 2.0, true); g.position.set(x, 1.0, z); scene.add(g);
      const body = phys.box(g, { size: [2, 2, 2], mass: 3, position: g.position }); body.linearDamping = 0.8; body.angularDamping = 0.99; body.fixedRotation = true; body.updateMassProperties(); body.position.y = 1.0; body.userData = { k, sx: x, sz: z };
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.6, 1.8]); lab.position.set(x, 3.8, z); scene.add(lab);
      crates.push({ g, body, lab, k, glow: 0, in: 0 });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Push the crate with the right answer into the golden ring!", "¡Empuja la caja con la respuesta correcta hasta el anillo dorado!"), "#fff", 4000);
  }
  function deliver(c) {
    if (locked) return; locked = true; sfx.play("thud");
    const res = sh.grade(qi, c.k, L("Delivered!", "¡Entregada!")); if (res.right) st.coinBurst(mCoin, c.g.position.clone().setY(2));
    crates.forEach((o) => { if (o.k === qs[qi].answer) { o.glow = 3.5; o.good = true; } o.lab.visible = true; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("All delivered!", "¡Todo entregado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const poll = setInterval(() => { // wall-clock decision, not rAF
    if (locked) return;
    crates.forEach((c) => { const b = c.body; if (b.position.y < -2 || Math.abs(b.position.x) > 15.5 || b.position.z < -16.5 || b.position.z > 9.5) { b.position.set(b.userData.sx, 1, b.userData.sz); b.velocity.set(0, 0, 0); }
      const d = Math.hypot(b.position.x - GOAL.x, b.position.z - GOAL.z); if (d < 1.7 && b.velocity.length() < 1.0) { c.in += 0.1; if (c.in > 0.6) deliver(c); } else c.in = 0; });
  }, 100);
  ctl.on.fall = () => { ctl.respawn(0, 0.01, 6); sfx.play("whoosh"); }; ctl.on.jump = () => sfx.play("click");
  const hint = sh.ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:94%;" + sh.chip, L("Walk into a crate to push it · WASD/arrows, Space jumps, Q/E or drag turns the camera", "Camina contra una caja para empujarla · WASD/flechas, Espacio salta, Q/E o arrastra gira la cámara")); setTimeout(() => (hint.style.opacity = 0), 10000);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); ctl.update(dt);
    pusher.position.set(ctl.pos.x, ctl.pos.y + 0.8, ctl.pos.z); pusher.velocity.set(ctl.vel.x, 0, ctl.vel.z);
    crates.forEach((c) => { const v = c.body.velocity, m = Math.hypot(v.x, v.z); if (m > 4.5) { v.x *= 4.5 / m; v.z *= 4.5 / m; } c.body.position.y = Math.max(c.body.position.y, 1.0); });
    phys.step(dt); ring.material.emissiveIntensity = 0.7 + Math.abs(Math.sin(clock * 3)) * 0.6;
    crates.forEach((c) => { c.lab.position.set(c.g.position.x, c.g.position.y + 2.7, c.g.position.z); c.lab.visible = Math.hypot(ctl.pos.x - c.g.position.x, ctl.pos.z - c.g.position.z) < 16 || locked; const dc = camera.position.distanceTo(c.lab.position), k = Math.max(0.45, Math.min(1, dc / 12)); c.lab.scale.set(c.lab.userData.base[0] * k, c.lab.userData.base[1] * k, 1); if (c.glow > 0) { c.glow -= dt; c.g.children[0].scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (c.good ? 0.12 : 0.03)); } });
    st.sun.position.set(ctl.pos.x + 12, 26, ctl.pos.z + 10); st.sun.target.position.copy(ctl.pos); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, ctl, GOAL, get crates() { return crates; }, deliver, destroy() { alive = false; clearInterval(poll); cancelAnimationFrame(raf); ctl.dispose(); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountCratePush;
