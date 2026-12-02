/* Discovery Lab game kit - glider-quiz.js  ("Sky Glider")
   Mechanic: auto-flying flight course. The hero glides forward on their own; the student steers up/
   down/left/right (arrows or WASD, the on-screen pad, or by moving the pointer) to fly through the
   labelled ring they choose. Slow button / S eases the pace (pace is the student's, never a penalty).
   Wrong ring: soft bonk + right ring pulses + hook; the flight never stops. Bonus only, no marks.
   Usage: await mountSkyGlider(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountSkyGlider(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Smooth landing!", es: "¡Aterrizaje perfecto!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountSkyGlider(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "sunset", skyTop: "#1b6ee0", skyMid: "#7fc2ff", skyLow: "#ffeccb", fogColor: 0xb5dcff, fog: [40, 130], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mCoin, mCloud, mIsland, mFlag] = await Promise.all(["character", "coin", "cloud", "platform-grass-large-round", "flag"].map((n) => loadModel(MODELS + n + ".glb")));
  const GAP = 90, START = 40, N = qs.length;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 900), new THREE.MeshStandardMaterial({ color: new THREE.Color("#2b8fd6").convertSRGBToLinear(), roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -14, -(START + N * GAP) / 2); scene.add(sea);
  for (let i = 0; i < 10; i++) { const isl = fitModel(THREE, mIsland, 14 + Math.random() * 10); isl.position.set((Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 30), -13.5, -Math.random() * (START + N * GAP)); scene.add(isl); }
  st.clouds(mCloud, 40, [90, 20, N * GAP + 60], [0, -2, 20]);
  const glider = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.4 });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 1.4), mat); wing.castShadow = true; glider.add(wing);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.6, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); body.rotation.x = -Math.PI / 2; body.position.z = -0.4; glider.add(body);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.8), mat); tail.position.set(0, 0.45, 1.1); glider.add(tail);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(0.9); hero.root.position.set(0, 0.1, 0.1); hero.root.rotation.y = Math.PI; glider.add(hero.root); hero.play("jump");
  glider.position.set(0, 0, 0); scene.add(glider);
  const LAY = { 2: [[-4, 0], [4, 0]], 3: [[-5, -1], [0, 2.4], [5, -1]], 4: [[-5, 2], [5, 2], [-5, -2.4], [5, -2.4]] };
  const gates = [];
  qs.forEach((q, i) => {
    const z = -(START + i * GAP), n = q.options.length, lay = LAY[n] || LAY[3];
    const rings = q.options.map((txt, k) => { const [rx, ry] = lay[k]; const m = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 12, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissiveIntensity: 0.6, roughness: 0.3 })); m.position.set(rx, ry, z); scene.add(m); const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [4.0, 2.0]); lab.position.set(rx, ry + 3.5, z); scene.add(lab); return { m, lab, k, x: rx, y: ry, pulse: 0 }; });
    gates.push({ z, rings, done: false, i });
  });
  const flag = cloneModel(mFlag).root; flag.scale.setScalar(4); flag.position.set(0, -13, -(START + N * GAP + 40)); scene.add(flag);
  let gx = 0, gy = 0, tx = 0, ty = 0, z = 8, slow = false, qNext = 0, alive = true, finished = false, clock = 0, last = performance.now(), raf = 0, keys = {};
  const setQ = (i) => (sh.qbox.textContent = i < N ? `${i + 1}/${N}  ${qs[i].q}` : L("Land at the flag!", "¡Aterriza en la bandera!")); setQ(0);
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; const m = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" }[e.code]; if (m) { keys[m] = 1; e.preventDefault(); } if (e.code === "Space") { slow = true; e.preventDefault(); } };
  const ku = (e) => { const m = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" }[e.code]; if (m) keys[m] = 0; if (e.code === "Space") slow = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const cv = st.renderer.domElement; cv.style.touchAction = "none";
  cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 16; ty = -((e.clientY - r.top) / r.height - 0.5) * 9; });
  const pad = (txt, css, key) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;width:56px;height:50px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;touch-action:none;" + css; const on = (v) => (e) => { e.preventDefault(); keys[key] = v; }; b.addEventListener("pointerdown", on(1)); b.addEventListener("pointerup", on(0)); b.addEventListener("pointerleave", on(0)); sh.wrap.appendChild(b); };
  pad("▲", "left:70px;bottom:68px;", "u"); pad("◀", "left:12px;bottom:12px;", "l"); pad("▼", "left:70px;bottom:12px;", "d"); pad("▶", "left:128px;bottom:12px;", "r");
  const sb = document.createElement("button"); sb.type = "button"; sb.textContent = L("Slow (Space)", "Lento (Espacio)"); sb.style.cssText = "position:absolute;z-index:25;right:12px;bottom:12px;min-height:46px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 14px system-ui;cursor:pointer;padding:0 14px;touch-action:none;"; sb.addEventListener("pointerdown", (e) => { e.preventDefault(); slow = true; }); sb.addEventListener("pointerup", () => (slow = false)); sb.addEventListener("pointerleave", () => (slow = false)); sh.wrap.appendChild(sb);
  const hint = sh.ui("position:absolute;left:50%;bottom:76px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:94%;" + sh.chip, L("Steer: arrows/WASD, the pad or move the pointer · Space/Slow = slower · fly through the ring you pick", "Dirige: flechas/WASD, los botones o mueve el puntero · Espacio/Lento = más despacio · atraviesa el aro que elijas")); setTimeout(() => (hint.style.opacity = 0), 9000);
  camera.position.set(0, 3, 14);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    tx += ((keys.r || 0) - (keys.l || 0)) * 10 * dt; ty += ((keys.u || 0) - (keys.d || 0)) * 7 * dt; tx = Math.max(-8, Math.min(8, tx)); ty = Math.max(-4.5, Math.min(4.5, ty));
    gx += (tx - gx) * Math.min(1, dt * 5); gy += (ty - gy) * Math.min(1, dt * 5);
    if (!finished) z -= (slow ? 5 : 10) * dt;
    glider.position.set(gx, gy, z); glider.rotation.z = (tx - gx) * -0.12; glider.rotation.x = (ty - gy) * 0.08;
    camera.position.lerp(new THREE.Vector3(gx * 0.6, gy * 0.6 + 3.2, z + 11), 1 - Math.pow(0.004, dt)); camera.lookAt(gx * 0.5, gy * 0.5 + 0.5, z - 14);
    if (qNext < N && gates[qNext].z + 55 > z) setQ(qNext);
    for (const g of gates) {
      g.rings.forEach((r) => { r.m.rotation.z += dt * 0.6; r.lab.visible = !g.done && Math.abs(g.z - z) < 60; const dc = camera.position.distanceTo(r.lab.position), k = Math.max(0.45, Math.min(1, dc / 16)); r.lab.scale.set(r.lab.userData.base[0] * k, r.lab.userData.base[1] * k, 1); if (r.pulse > 0) { r.pulse -= dt; r.m.material.emissiveIntensity = 0.5 + Math.abs(Math.sin(clock * 8)) * 1.3; } });
      if (!g.done && z < g.z + 0.3) {
        g.done = true; let best = g.rings[0], bd = 1e9; g.rings.forEach((r) => { const d = Math.hypot(r.x - gx, r.y - gy); if (d < bd) { bd = d; best = r; } });
        const res = sh.grade(g.i, best.k, L("Through the ring!", "¡Por el aro!")); qNext = g.i + 1; sfx.play(res.right ? "pickup" : "wrong");
        if (res.right) st.coinBurst(mCoin, glider.position.clone()); else { const rr = g.rings.find((r) => r.k === qs[g.i].answer); if (rr) rr.pulse = 3.5; }
        setQ(Math.min(qNext, N));
      }
    }
    if (!finished && qNext >= N && z < flag.position.z + 12) { finished = true; sfx.play("win"); sh.say(L("Smooth landing!", "¡Aterrizaje perfecto!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1600); }
    st.sun.position.set(gx + 14, gy + 26, z + 10); st.sun.target.position.set(gx, gy, z); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, gates, setTarget(x, y) { tx = x; ty = y; }, get z() { return z; }, get x() { return gx; }, get y() { return gy; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountSkyGlider;
