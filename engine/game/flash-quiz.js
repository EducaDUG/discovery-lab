/* Discovery Lab game kit - flash-quiz.js  ("Flashlight Night")
   Mechanic: search in the dark. The island is pitch dark except for your torch beam. Move the beam with
   the mouse / finger / arrow keys; answer coins are hidden among scenery and only show their label while
   inside the beam. Click/tap a lit coin (or press Enter / Space while one is in the beam) to choose it;
   N jumps the beam to the next coin (keyboard route). Wrong: soft bonk + right coin lights up + hook.
   No timer, no fail state. Bonus only, no marks.
   Usage: await mountFlashlightNight(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, sfx } from "./common.js?v=24";

export async function mountFlashlightNight(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Night search complete!", es: "¡Búsqueda nocturna completa!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountFlashlightNight(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "night", dress: { center: [0, 0] }, skyTop: "#050914", skyMid: "#0b1230", skyLow: "#18214a", fogColor: 0x0a1030, fog: [18, 46], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  scene.traverse((o) => { if (o.isHemisphereLight) o.intensity = 0.12; }); st.sun.intensity = 0.12;
  const names = ["coin", "brick", "grass", "grass-small", "flag", "platform-medium", "block-coin", "cloud", "platform-grass-large-round"]; const M = {};
  (await Promise.all(names.map((n) => loadModel(MODELS + n + ".glb")))).forEach((m, i) => (M[names[i]] = m));
  const isl = fitModel(THREE, M["platform-grass-large-round"], 44); isl.position.set(0, 0, 0); scene.add(isl);
  const spot = new THREE.SpotLight(0xfff2c8, 6, 40, 0.34, 0.5, 1.2); spot.position.set(0, 14, 8); spot.castShadow = true; scene.add(spot, spot.target);
  const aim = new THREE.Vector3(0, 0, 0); let target = aim.clone();
  const R = 3.4;
  let items = [], decoys = [], qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, cyc = 0, down = null;
  const rnd = (a, b) => a + Math.random() * (b - a), placed = [];
  const spot2 = () => { for (let t = 0; t < 60; t++) { const a = rnd(0, 6.28), r = rnd(2, 14), p = [Math.cos(a) * r, Math.sin(a) * r]; if (placed.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.4)) { placed.push(p); return p; } } return [rnd(-12, 12), rnd(-12, 12)]; };
  function build(i) {
    [...items, ...decoys].forEach((o) => { scene.remove(o.g); o.lab && scene.remove(o.lab); }); items = []; decoys = []; placed.length = 0; locked = false;
    const q = qs[i], kinds = ["brick", "grass", "grass-small", "flag", "platform-medium", "block-coin", "brick", "grass"];
    for (let d = 0; d < 18; d++) { const k = kinds[d % kinds.length], g = fitModel(THREE, M[k], k.startsWith("grass") ? 2.2 : 2.6), [x, z] = spot2(), hh = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y; g.position.set(x, hh, z); g.rotation.y = rnd(0, 6.28); scene.add(g); decoys.push({ g }); }
    q.options.forEach((txt, k) => { const g = fitModel(THREE, M.coin, 1.5, true), [x, z] = spot2(); g.position.set(x, 1.1, z); scene.add(g); const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.6, 1.8]); lab.position.set(x, 3.3, z); lab.visible = false; scene.add(lab); items.push({ g, lab, k, x, z, glow: 0 }); });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Sweep your torch around - find the coin with the right answer!", "Mueve tu linterna: ¡encuentra la moneda con la respuesta correcta!"), "#fff", 3600);
  }
  const lit = (o) => Math.hypot(o.x - aim.x, o.z - aim.z) < R;
  function choose(o) {
    if (locked || !o) return; locked = true; sfx.play("thud");
    const res = sh.grade(qi, o.k, L("Found it!", "¡Lo encontraste!")); if (res.right) st.coinBurst(M.coin, o.g.position.clone());
    items.forEach((x) => { x.glow = 3.5; x.good = x.k === qs[qi].answer; x.lab.visible = true; }); spot.intensity = 9;
    setTimeout(() => { if (!alive) return; spot.intensity = 6; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("All found!", "¡Todo encontrado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = st.renderer.domElement, plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ptr = (e) => { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); const p = new THREE.Vector3(); if (raycaster.ray.intersectPlane(plane, p)) { target.set(Math.max(-15, Math.min(15, p.x)), 0, Math.max(-15, Math.min(15, p.z))); } };
  cv.addEventListener("pointermove", ptr); cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; ptr(e); });
  cv.addEventListener("click", (e) => { if (locked) return; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return; ptr(e); aim.copy(target); const o = items.find((x) => lit(x)); if (o) { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); const hit = raycaster.intersectObjects(items.filter(lit).map((x) => x.g), true)[0]; if (hit) choose(items.find((x) => x.g.getObjectById(hit.object.id))); } });
  const kd = (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; const s = 0.9;
    if (e.code === "ArrowLeft") { target.x = Math.max(-15, target.x - s); e.preventDefault(); } else if (e.code === "ArrowRight") { target.x = Math.min(15, target.x + s); e.preventDefault(); }
    else if (e.code === "ArrowUp") { target.z = Math.max(-15, target.z - s); e.preventDefault(); } else if (e.code === "ArrowDown") { target.z = Math.min(15, target.z + s); e.preventDefault(); }
    else if (e.code === "KeyN") { const o = items[cyc++ % items.length]; if (o) target.set(o.x, 0, o.z); e.preventDefault(); }
    else if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); const o = items.filter(lit).sort((a, b) => Math.hypot(a.x - aim.x, a.z - aim.z) - Math.hypot(b.x - aim.x, b.z - aim.z))[0]; choose(o); }
  };
  addEventListener("keydown", kd);
  const mk = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-height:46px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 14px system-ui;cursor:pointer;padding:0 12px;" + css; b.onclick = fn; sh.wrap.appendChild(b); };
  mk(L("Next coin (N)", "Siguiente moneda (N)"), "right:12px;bottom:12px;", () => kd({ code: "KeyN", preventDefault() {}, target: document.body }));
  mk(L("Choose lit coin (Enter)", "Elegir moneda (Enter)"), "right:12px;bottom:66px;background:#ffd23f;color:#3a2a00;", () => kd({ code: "Enter", preventDefault() {}, target: document.body }));
  sh.ui("position:absolute;left:12px;bottom:12px;z-index:20;font-size:12px;" + sh.chip, L("Move the torch: mouse / finger / arrows · click or Enter to pick a lit coin", "Mueve la linterna: ratón / dedo / flechas · clic o Enter para elegir una moneda iluminada")).className = "dlgk-hint-l";
  camera.position.set(0, 17, 13); camera.lookAt(0, 0, 0);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); aim.lerp(target, Math.min(1, dt * 8));
    spot.position.set(aim.x * 0.6, 14, aim.z * 0.6 + 8); spot.target.position.copy(aim);
    items.forEach((o) => { o.g.rotation.y += dt * 1.2; o.g.position.y = 1.1 + Math.sin(clock * 2 + o.k) * 0.15; o.lab.visible = locked || lit(o); if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.5 : 0.1)); } const dc = camera.position.distanceTo(o.lab.position), k = Math.max(0.5, Math.min(1, dc / 20)); o.lab.scale.set(o.lab.userData.base[0] * k, o.lab.userData.base[1] * k, 1); });
    st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, aim, target, get items() { return items; }, choose, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountFlashlightNight;
