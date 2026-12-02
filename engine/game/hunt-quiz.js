/* Discovery Lab game kit - hunt-quiz.js  ("Treasure Hunt")
   Mechanic: first-person-style hidden-object hunt (no avatar). A cluttered island is full of scenery;
   the answer choices are small golden coins hidden among it. Orbit the camera (drag, or arrow keys /
   buttons), TAP an object to inspect it: scenery just wobbles, an answer coin reveals its label. Tap the
   revealed coin again (or press Enter) to choose it. Keyboard route: N cycles through the answer coins,
   Enter chooses. Picking uses the native click event with a travel threshold (CLAUDE.md 4).
   No timer, no fail state. Bonus only, no marks.
   Usage: await mountTreasureHunt(hostEl, { lang, questions, onFinish }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountTreasureHunt(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Treasure found!", es: "¡Tesoro encontrado!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountTreasureHunt(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "desert", dress: { center: [0, 0] }, skyTop: "#ff8a5b", skyMid: "#ffc78a", skyLow: "#fff1c9", fogColor: 0xffd9ae, fog: [26, 80], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const names = ["coin", "brick", "grass", "grass-small", "cloud", "flag", "platform", "platform-medium", "block-coin", "platform-grass-large-round"];
  const M = {}; (await Promise.all(names.map((n) => loadModel(MODELS + n + ".glb")))).forEach((m, i) => (M[names[i]] = m));
  const isl = fitModel(THREE, M["platform-grass-large-round"], 44); isl.position.set(0, 0, 0); scene.add(isl); st.clouds(M.cloud, 16, [80, 12, 70], [0, 6, 0]);
  let items = [], decoys = [], qi = -1, alive = true, inspected = null, cycle = 0, camA = 0.6, camR = 16, camH = 12, shownLabel = null, locked = false;
  const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const rnd = (a, b) => a + Math.random() * (b - a);
  function clearScene() { [...items, ...decoys].forEach((o) => { scene.remove(o.g); o.lab && scene.remove(o.lab); }); items = []; decoys = []; inspected = null; if (shownLabel) { shownLabel.visible = false; } }
  const placed = [];
  function spot() { for (let t = 0; t < 60; t++) { const a = rnd(0, 6.28), r = rnd(3, 15), p = [Math.cos(a) * r, Math.sin(a) * r]; if (placed.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.2)) { placed.push(p); return p; } } const a = rnd(0, 6.28); return [Math.cos(a) * 16, Math.sin(a) * 16]; }
  function build(i) {
    clearScene(); placed.length = 0; locked = false; const q = qs[i];
    const kinds = ["brick", "grass", "grass-small", "flag", "platform-medium", "block-coin", "brick", "grass", "brick"];
    for (let d = 0; d < 20; d++) { const k = kinds[d % kinds.length], g = fitModel(THREE, M[k], k.startsWith("grass") ? 2.2 : k === "flag" ? 2.4 : 2.8); const [x, z] = spot(); const hh = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y; g.position.set(x, hh, z); g.rotation.y = rnd(0, 6.28); scene.add(g); decoys.push({ g, wob: 0 }); }
    q.options.forEach((txt, k) => {
      const g = fitModel(THREE, M.coin, 1.5, true); const [x, z] = spot(); g.position.set(x, 1.1, z); scene.add(g);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.6, 1.8]); lab.position.set(x, 3.3, z); lab.visible = false; scene.add(lab);
      items.push({ g, lab, k, x, z, glow: 0, shown: false });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Find the coin with the right answer - tap things to inspect them!", "Encuentra la moneda con la respuesta correcta: ¡toca los objetos para inspeccionarlos!"), "#fff", 3500);
  }
  function choose(it) {
    if (locked) return; locked = true; sfx.play("thud");
    const res = sh.grade(qi, it.k, L("Treasure!", "¡Tesoro!"));
    items.forEach((o) => { o.lab.visible = true; o.glow = 3.5; o.good = o.k === qs[qi].answer; });
    if (res.right) st.coinBurst(M.coin, it.g.position.clone());
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Hunt complete!", "¡Búsqueda completa!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  function inspect(it) {
    items.forEach((o) => { if (o !== it && !locked) o.lab.visible = false; }); it.lab.visible = true; sfx.play("pickup"); inspected = it; it.pop = 0.5;
    sh.juice.pop(L("Tap again to choose", "Toca otra vez para elegir"), sh.wrap.clientWidth / 2, sh.wrap.clientHeight * 0.62, "#ffd23f");
  }
  // pointer: orbit by dragging; a click only counts as a pick when total travel is small
  const cv = st.renderer.domElement; cv.style.touchAction = "none"; let down = null, travel = 0, lx = 0, orbiting = false;
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; lx = e.clientX; travel = 0; orbiting = true; });
  addEventListener("pointermove", (e) => { if (orbiting) { travel += Math.abs(e.clientX - lx); camA -= (e.clientX - lx) * 0.006; lx = e.clientX; } });
  addEventListener("pointerup", () => { orbiting = false; });
  cv.addEventListener("click", (e) => {
    if (locked || travel > 8) return; const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera);
    const hit = (objs) => raycaster.intersectObjects(objs.map((o) => o.g), true)[0];
    const hi = hit(items); const hd = hit(decoys);
    if (hi && (!hd || hi.distance <= hd.distance + 0.5)) { const it = items.find((o) => o.g === hi.object || o.g.getObjectById(hi.object.id)); if (it) return inspected === it ? choose(it) : inspect(it); }
    if (hd) { const d = decoys.find((o) => o.g.getObjectById(hd.object.id)); if (d) { d.wob = 0.6; sfx.play("click"); } }
  });
  const kd = (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.code === "ArrowLeft") { camA += 0.08; e.preventDefault(); } else if (e.code === "ArrowRight") { camA -= 0.08; e.preventDefault(); }
    else if (e.code === "ArrowUp") { camH = Math.min(16, camH + 0.5); e.preventDefault(); } else if (e.code === "ArrowDown") { camH = Math.max(4, camH - 0.5); e.preventDefault(); }
    else if (e.code === "KeyN") { if (locked) return; const it = items[cycle++ % items.length]; camA = Math.atan2(it.x, it.z) + 0.0; inspect(it); e.preventDefault(); }
    else if (e.code === "Enter" && inspected && !locked) { choose(inspected); e.preventDefault(); }
  };
  addEventListener("keydown", kd);
  const mk = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-width:56px;min-height:48px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 18px system-ui;cursor:pointer;" + css; b.onclick = fn; sh.wrap.appendChild(b); return b; };
  mk("◀", "left:12px;bottom:12px;", () => (camA += 0.35)); mk("▶", "left:76px;bottom:12px;", () => (camA -= 0.35));
  mk(L("Next coin (N)", "Siguiente moneda (N)"), "right:12px;bottom:12px;font-size:14px;padding:0 12px;", () => kd({ code: "KeyN", preventDefault() {}, target: document.body }));
  mk(L("Choose (Enter)", "Elegir (Enter)"), "right:12px;bottom:68px;font-size:14px;padding:0 12px;background:#ffd23f;color:#3a2a00;", () => inspected && !locked && choose(inspected));

  let last = performance.now(), clock = 0, raf = 0;
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    camera.position.set(Math.sin(camA) * camR, camH, Math.cos(camA) * camR); camera.lookAt(0, 1.2, 0);
    st.sun.position.set(14, 26, 10); st.sun.target.position.set(0, 0, 0);
    items.forEach((o) => { o.g.rotation.y += dt * 1.2; o.g.position.y = 1.1 + Math.sin(clock * 2 + o.k) * 0.15; if (o.pop > 0) { o.pop -= dt; o.g.scale.setScalar(1 + o.pop * 0.8); } else o.g.scale.setScalar(1); if (o.glow > 0) { o.glow -= dt; o.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (o.good ? 0.5 : 0.1)); } const dc = camera.position.distanceTo(o.lab.position), k = Math.max(0.5, Math.min(1, dc / 16)); o.lab.scale.set(o.lab.userData.base[0] * k, o.lab.userData.base[1] * k, 1); });
    decoys.forEach((d) => { if (d.wob > 0) { d.wob -= dt; d.g.rotation.z = Math.sin(clock * 30) * d.wob * 0.3; } else d.g.rotation.z = 0; });
    st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, get items() { return items; }, inspect, choose, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountTreasureHunt;
