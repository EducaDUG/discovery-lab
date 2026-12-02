/* Discovery Lab game kit - popup-quiz.js  ("Pop-Up Garden")
   Mechanic: reaction/whack. Answer crates pop up out of holes in a garden one after another, each
   staying up for a few seconds with its label visible; tap/click a crate (or press its number key
   1-4 while it is up) to pick it. Windows are generous and the cycle repeats until you choose. The
   "Hold them up" toggle keeps every crate raised for students who prefer no timing at all.
   Wrong: soft bonk + hook, right crate pulses. No fail state. Bonus only, no marks.
   Usage: await mountPopUpGarden(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, sfx } from "./common.js?v=24";

export async function mountPopUpGarden(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Garden cleared!", es: "¡Jardín despejado!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountPopUpGarden(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "forest", dress: { center: [0, 0] }, skyTop: "#3fae5a", skyMid: "#b6f0a0", skyLow: "#fffbd0", fogColor: 0xd8f5c4, fog: [28, 80], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud, mIsland, mGrass, mPad] = await Promise.all(["brick", "coin", "cloud", "platform-grass-large-round", "grass", "platform"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 36); isl.position.set(0, 0, 0); scene.add(isl); st.clouds(mCloud, 14, [70, 10, 40], [0, 7, -8]);
  for (let i = 0; i < 30; i++) { const g = fitModel(THREE, mGrass, 1.6); const a = Math.random() * 6.28, r = 7 + Math.random() * 9; g.position.set(Math.cos(a) * r, 1.0, Math.sin(a) * r - 2); scene.add(g); }
  const HOLES = [[-6, -2], [0, -4], [6, -2], [-3, 3], [3, 3]];
  const holes = HOLES.map(([x, z]) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 })); d.position.set(x, 0.07, z); d.receiveShadow = true; scene.add(d); return { x, z }; });
  let items = [], qi = -1, alive = true, hold = false, locked = false, clock = 0, last = performance.now(), raf = 0, cycle = 0, lastPop = 0, down = null;
  const UP_MS = 3400, STEP_MS = 1500;
  function build(i) {
    items.forEach((o) => { scene.remove(o.g); scene.remove(o.lab); }); items = []; locked = false; cycle = 0; lastPop = 0;
    const q = qs[i], n = q.options.length, order = [...Array(HOLES.length).keys()].sort(() => Math.random() - 0.5).slice(0, n);
    q.options.forEach((txt, k) => {
      const h = holes[order[k]], g = fitModel(THREE, mBrick, 2.4, true); g.position.set(h.x, -2.4, h.z); scene.add(g);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [4.0, 2.0]); lab.position.set(h.x, 3.6, h.z); lab.visible = false; scene.add(lab);
      items.push({ g, lab, k, h, up: 0, upUntil: 0, glow: 0, y: -2.4 });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Crates pop up - tap the one with the right answer!", "Salen cajas: ¡toca la que tenga la respuesta correcta!"), "#fff", 3500);
  }
  function choose(it) {
    if (locked || it.y < -0.4) return; locked = true; sfx.play("thud"); it.squash = 0.4;
    const res = sh.grade(qi, it.k, L("Whack!", "¡Toc!")); items.forEach((o) => { o.upUntil = Infinity; o.lab.visible = true; o.glow = 3.5; o.good = o.k === qs[qi].answer; });
    if (res.right) st.coinBurst(mCoin, it.g.position.clone().setY(2));
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("All cleared!", "¡Todo despejado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = st.renderer.domElement;
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener("click", (e) => {
    if (locked) return; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return;
    const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(items.map((o) => o.g), true)[0]; if (!hit) return;
    const it = items.find((o) => o.g.getObjectById(hit.object.id)); if (it) choose(it);
  });
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; const n = +e.key; if (n >= 1 && n <= items.length) { choose(items[n - 1]); e.preventDefault(); } };
  addEventListener("keydown", kd);
  const holdB = document.createElement("button"); holdB.type = "button"; holdB.style.cssText = "position:absolute;z-index:25;right:12px;bottom:12px;min-height:46px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 14px system-ui;cursor:pointer;padding:0 14px;";
  const paintHold = () => (holdB.textContent = hold ? L("Hold them up: on", "Mantenerlas arriba: sí") : L("Hold them up: off", "Mantenerlas arriba: no"));
  paintHold(); holdB.onclick = () => { hold = !hold; paintHold(); }; sh.wrap.appendChild(holdB);
  sh.ui("position:absolute;left:12px;bottom:12px;z-index:20;font-size:12px;" + sh.chip, L("Tap a crate, or press 1-4", "Toca una caja, o pulsa 1-4"));
  camera.position.set(0, 12, 15); camera.lookAt(0, 0.8, -1);
  const wall = () => performance.now();
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); const now = wall();
    if (!locked && items.length && now - lastPop > STEP_MS) { lastPop = now; const it = items[cycle++ % items.length]; it.upUntil = now + UP_MS; sfx.play("click"); }
    items.forEach((o) => {
      const want = locked ? 0.9 : (hold || now < o.upUntil) ? 0.9 : -2.4; o.y += (want - o.y) * Math.min(1, dt * 10); o.g.position.y = o.y;
      o.lab.visible = o.y > -0.5; o.lab.position.set(o.h.x, o.y + 3.3, o.h.z);
      if (o.squash > 0) { o.squash -= dt; o.g.scale.set(1 + o.squash, 1 - o.squash, 1 + o.squash); } else if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.3 : 0.08)); } else o.g.scale.setScalar(1);
      const dc = camera.position.distanceTo(o.lab.position), k = Math.max(0.5, Math.min(1, dc / 16)); o.lab.scale.set(o.lab.userData.base[0] * k, o.lab.userData.base[1] * k, 1);
    });
    st.sun.position.set(12, 26, 10); st.sun.target.position.set(0, 0, 0); st.tickDecor(dt, clock);
  }
  function frame(nowT) { if (!alive) return; const d = nowT - last; last = nowT; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, get items() { return items; }, choose, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountPopUpGarden;
