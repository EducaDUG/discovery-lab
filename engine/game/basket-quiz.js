/* Discovery Lab game kit - basket-quiz.js  ("Basket Catch")
   Mechanic: catch. Labelled crates drift slowly down from the sky in a loop (a crate that reaches the
   ground just floats back up to fall again, so nothing is ever "lost"). Slide the basket left/right with
   the mouse / finger / arrow keys / A-D and catch the one you pick. "Gentle fall" toggle slows them more.
   Wrong: soft bonk + right crate pulses + hook. No fail state. Bonus only, no marks.
   Usage: await mountBasketCatch(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountBasketCatch(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Great catching!", es: "¡Buenas atrapadas!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountBasketCatch(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "ocean", dress: { center: [0, 0] }, skyTop: "#0e9f9a", skyMid: "#86e3d6", skyLow: "#f6ffd9", fogColor: 0xc0f0e0, fog: [34, 90], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud, mIsland, mChar] = await Promise.all(["brick", "coin", "cloud", "platform-grass-large-round", "character"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 40); isl.position.set(0, 0, 0); scene.add(isl); st.clouds(mCloud, 16, [80, 10, 30], [0, 16, -8]);
  const basket = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xb07a3c, roughness: 0.8 });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.4, 1.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xb07a3c, roughness: 0.8, side: THREE.DoubleSide })); bowl.position.y = 0.75; bowl.castShadow = true; basket.add(bowl);
  const rimB = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 8, 32), wood); rimB.rotation.x = Math.PI / 2; rimB.position.y = 1.5; basket.add(rimB);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), wood); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.05; basket.add(bot); scene.add(basket);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.2); hero.root.position.set(-9, 0, 2); hero.root.rotation.y = Math.PI * 0.8; scene.add(hero.root); hero.play("idle");
  const W = 11; let bx = 0, tx = 0;
  let items = [], qi = -1, alive = true, locked = false, gentle = false, clock = 0, last = performance.now(), raf = 0, keys = {};
  const TOP = 15;
  function build(i) {
    items.forEach((o) => { scene.remove(o.g); scene.remove(o.lab); }); items = []; locked = false;
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const g = fitModel(THREE, mBrick, 1.7, true), lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.4, 1.7]); const x = (k - (n - 1) / 2) * (2 * W / Math.max(n, 2)) * 0.8;
      g.position.set(x, TOP - k * 4.2, 0); lab.position.copy(g.position); scene.add(g, lab);
      items.push({ g, lab, k, x, y: TOP - k * 4.2, sp: 1.9 + Math.random() * 0.5, glow: 0, caught: false });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Slide the basket under the crate with the right answer!", "¡Desliza la cesta bajo la caja con la respuesta correcta!"), "#fff", 3800);
  }
  function catchIt(o) {
    if (locked) return; locked = true; o.caught = true; sfx.play("thud");
    const res = sh.grade(qi, o.k, L("Caught!", "¡Atrapada!")); if (res.right) st.coinBurst(mCoin, basket.position.clone().setY(2));
    items.forEach((x) => { x.glow = 3.5; x.good = x.k === qs[qi].answer; x.lab.visible = true; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("All caught!", "¡Todo atrapado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const cv = st.renderer.domElement; cv.style.touchAction = "none"; const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ptr = (e) => { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); const p = new THREE.Vector3(); if (raycaster.ray.intersectPlane(plane, p)) tx = Math.max(-W, Math.min(W, p.x)); };
  cv.addEventListener("pointermove", ptr); cv.addEventListener("pointerdown", ptr);
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "ArrowLeft" || e.code === "KeyA") { keys.l = 1; e.preventDefault(); } else if (e.code === "ArrowRight" || e.code === "KeyD") { keys.r = 1; e.preventDefault(); } };
  const ku = (e) => { if (e.code === "ArrowLeft" || e.code === "KeyA") keys.l = 0; else if (e.code === "ArrowRight" || e.code === "KeyD") keys.r = 0; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const mk = (txt, css, down, up) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-width:62px;min-height:52px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;touch-action:none;" + css; b.addEventListener("pointerdown", (e) => { e.preventDefault(); down(); }); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); sh.wrap.appendChild(b); return b; };
  mk("◀", "left:12px;bottom:12px;", () => (keys.l = 1), () => (keys.l = 0)); mk("▶", "left:82px;bottom:12px;", () => (keys.r = 1), () => (keys.r = 0));
  const gb = document.createElement("button"); gb.type = "button"; gb.style.cssText = "position:absolute;z-index:25;right:12px;bottom:12px;min-height:46px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 13px system-ui;cursor:pointer;padding:0 12px;"; const pg = () => (gb.textContent = gentle ? L("Gentle fall: on", "Caída suave: sí") : L("Gentle fall: off", "Caída suave: no")); pg(); gb.onclick = () => { gentle = !gentle; pg(); }; sh.wrap.appendChild(gb);
  camera.position.set(0, 7, 20); camera.lookAt(0, 7, 0);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    if (keys.l) tx = Math.max(-W, tx - 13 * dt); if (keys.r) tx = Math.min(W, tx + 13 * dt);
    bx += (tx - bx) * Math.min(1, dt * 12); basket.position.set(bx, 0, 0);
    items.forEach((o) => {
      if (!o.caught && !locked) { o.y -= o.sp * (gentle ? 0.5 : 1) * dt * 1.6; if (o.y < -2) o.y = TOP; if (Math.abs(o.x - bx) < 1.6 && o.y < 2.4 && o.y > 0.4) catchIt(o); }
      if (o.caught) { o.x += (bx - o.x) * Math.min(1, dt * 10); o.y = Math.max(o.y, 1.3); } else if (locked) { o.y = Math.max(o.y, 1.0); }
      o.g.position.set(o.x, o.y, 0); o.g.rotation.y += dt * 0.6; o.lab.position.set(o.x, o.y + 2.2, 0); o.lab.visible = o.y < TOP - 0.2 || true;
      if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.25 : 0.05)); }
    });
    st.sun.position.set(8, 24, 16); st.sun.target.position.set(0, 4, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, get items() { return items; }, get bx() { return bx; }, setTarget(x) { tx = x; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountBasketCatch;
