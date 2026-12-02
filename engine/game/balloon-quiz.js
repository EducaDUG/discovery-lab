/* Discovery Lab game kit - balloon-quiz.js  ("Balloon Shoot")
   Mechanic: first-person aim-and-shoot gallery. Glossy balloons carrying the answer labels drift up and
   sway across a sunny sky (they loop forever, so there is no time pressure). Aim the crosshair with the
   mouse / finger, or arrow keys, and fire with click / tap / Space; number keys 1-4 pop that balloon
   directly. Wrong: soft bonk + right balloon pulses + hook. No fail state. Bonus only, no marks.
   Usage: await mountBalloonShoot(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountBalloonShoot(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Sharp shooter!", es: "¡Tirador certero!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountBalloonShoot(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "meadow", skyTop: "#2f7bff", skyMid: "#8fd0ff", skyLow: "#e8f7ff", fogColor: 0xcfeaff, fog: [40, 120], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mCoin, mCloud, mChar, mIsland] = await Promise.all(["coin", "cloud", "character", "platform-grass-large-round"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 30); isl.position.set(0, -9, -4); scene.add(isl); st.clouds(mCloud, 26, [90, 18, 40], [0, 2, -6]);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.3); hero.root.position.set(0, -9, 3); hero.root.rotation.y = Math.PI; scene.add(hero.root); hero.play("idle");
  camera.position.set(0, 1.6, 7); camera.lookAt(0, 4, -8);
  let balloons = [], qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, cross = { x: 0, y: 0 }, down = null;
  const cross$ = sh.ui("position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border:3px solid #fff;border-radius:50%;z-index:24;pointer-events:none;box-shadow:0 0 0 2px #0006;");
  sh.ui("position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#fff;border-radius:50%;", "", cross$);
  const BAL = new THREE.SphereGeometry(1.1, 28, 20);
  function build(i) {
    balloons.forEach((b) => { scene.remove(b.g); }); balloons = []; locked = false;
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const g = new THREE.Group(), col = new THREE.Color(COLORS[k]).convertSRGBToLinear();
      const body = new THREE.Mesh(BAL, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1 })); body.scale.y = 1.2; body.castShadow = true; g.add(body);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 10), body.material); knot.position.y = -1.4; knot.rotation.x = Math.PI; g.add(knot);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); str.position.y = -2.6; g.add(str);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.4, 1.7]); lab.position.set(0, 2.6, 0); g.add(lab);
      const bx = (k - (n - 1) / 2) * 5.6; g.position.set(bx, 2 + Math.random() * 3, -12 - Math.random() * 3); scene.add(g);
      balloons.push({ g, body, lab, k, bx, ph: Math.random() * 6.28, sp: 0.55 + Math.random() * 0.25, glow: 0, popped: false, y0: g.position.y });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Aim and shoot the balloon with the right answer!", "¡Apunta y dispara al globo con la respuesta correcta!"), "#fff", 3500);
  }
  function pop(b) {
    if (locked || b.popped) return; locked = true; b.popped = true; sfx.play("thud"); b.g.visible = false;
    const res = sh.grade(qi, b.k, L("Pop!", "¡Pum!")); st.coinBurst(mCoin, b.g.position.clone(), res.right ? 8 : 3);
    balloons.forEach((o) => { if (o.k === qs[qi].answer && !o.popped) { o.glow = 3.5; o.lab.visible = true; } });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Sky cleared!", "¡Cielo despejado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const raycaster = new THREE.Raycaster(), cv = st.renderer.domElement;
  function fire() {
    if (locked) return; const r = cv.getBoundingClientRect(); const ndc = new THREE.Vector2(((cross.x - r.left) / r.width) * 2 - 1, -((cross.y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera); const hit = raycaster.intersectObjects(balloons.map((b) => b.body), false)[0];
    sfx.play("click"); if (hit) { const b = balloons.find((o) => o.body === hit.object); if (b) pop(b); } else sh.juice.pop(L("Miss - aim again", "Fallaste: apunta otra vez"), cross.x - r.left, cross.y - r.top - 20, "#fff");
  }
  const place = (x, y) => { cross.x = x; cross.y = y; const r = sh.wrap.getBoundingClientRect(); cross$.style.left = x - r.left + "px"; cross$.style.top = y - r.top + "px"; };
  { const r0 = sh.wrap.getBoundingClientRect(); place(r0.left + r0.width / 2, r0.top + r0.height * 0.45); }
  cv.addEventListener("pointermove", (e) => place(e.clientX, e.clientY));
  cv.addEventListener("pointerdown", (e) => { place(e.clientX, e.clientY); down = [e.clientX, e.clientY]; });
  cv.addEventListener("click", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return; place(e.clientX, e.clientY); fire(); });
  const kd = (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; const r = sh.wrap.getBoundingClientRect(), s = 22;
    if (e.code === "ArrowLeft") { place(Math.max(r.left, cross.x - s), cross.y); e.preventDefault(); } else if (e.code === "ArrowRight") { place(Math.min(r.right, cross.x + s), cross.y); e.preventDefault(); }
    else if (e.code === "ArrowUp") { place(cross.x, Math.max(r.top, cross.y - s)); e.preventDefault(); } else if (e.code === "ArrowDown") { place(cross.x, Math.min(r.bottom, cross.y + s)); e.preventDefault(); }
    else if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); fire(); }
    else { const n = +e.key; if (n >= 1 && n <= balloons.length) pop(balloons[n - 1]); }
  };
  addEventListener("keydown", kd);
  sh.ui("position:absolute;left:12px;bottom:12px;z-index:20;font-size:12px;" + sh.chip, L("Aim: mouse / finger / arrows · Fire: click, Space · or press 1-4", "Apunta: ratón / dedo / flechas · Dispara: clic, Espacio · o pulsa 1-4"));
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    balloons.forEach((b) => { if (b.popped) return; b.g.position.x = b.bx + Math.sin(clock * b.sp + b.ph) * 1.3; b.g.position.y = b.y0 + Math.sin(clock * b.sp * 0.8 + b.ph) * 1.1; b.g.rotation.z = Math.sin(clock * b.sp + b.ph) * 0.12; if (b.glow > 0) { b.glow -= dt; b.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * 0.25); } const dc = camera.position.distanceTo(b.g.position), k = Math.max(0.5, Math.min(1.1, dc / 16)); b.lab.scale.set(b.lab.userData.base[0] * k, b.lab.userData.base[1] * k, 1); });
    st.sun.position.set(12, 26, 10); st.sun.target.position.set(0, 0, -6); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, get balloons() { return balloons; }, pop, fire, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountBalloonShoot;
