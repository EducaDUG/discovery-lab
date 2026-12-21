/* Discovery Lab game kit - door-runner.js  ("Door Runner")
   Mechanic: auto-running endless-runner. The hero runs down a long track on their own; the student
   only STEERS between lanes (A/D or arrows, on-screen buttons, or swipe). Every so often a gate of
   coloured doors appears, one door per answer: run through the door you think is right. Coins sit in
   lanes between gates. S / Down / the Slow button slows the run (pace is the student's, never a
   penalty). Wrong door: soft bonk + right door pulses + memory hook, the run never stops.
   Usage: await mountDoorRunner(hostEl, { lang, questions, onFinish }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=29";

export async function mountDoorRunner(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Finish line!", es: "¡Meta alcanzada!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountDoorRunner(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "night", skyTop: "#0f2a6b", skyMid: "#3b82c9", skyLow: "#9be3ff", fogColor: 0x7fb9e6, fog: [40, 110], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mCoin, mCloud, mFlag, mBrick] = await Promise.all(["character", "coin", "cloud", "flag", "brick"].map((n) => loadModel(MODELS + n + ".glb")));
  const maxLanes = Math.max(...qs.map((q) => q.options.length)), LANE = 4.3, GAP = 62, START = 24;
  const track = new THREE.Mesh(new THREE.BoxGeometry(maxLanes * LANE + 2, 0.6, START + qs.length * GAP + 40), new THREE.MeshStandardMaterial({ color: 0x2c3550, roughness: 0.8 }));
  track.position.set(0, -0.3, -(qs.length * GAP) / 2 - 8); track.receiveShadow = true; scene.add(track);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x335577, roughness: 0.6 });
  for (let l = 0; l <= maxLanes; l++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, START + qs.length * GAP + 38), stripeMat); s.position.set((l - maxLanes / 2) * LANE, 0.02, track.position.z); scene.add(s); }
  st.clouds(mCloud, 30, [70, 16, qs.length * GAP + 40], [0, 6, 10]);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.25); hero.root.rotation.y = Math.PI; scene.add(hero.root); hero.play("walk");
  const gates = [], coins = [];
  qs.forEach((q, i) => {
    const z = -(START + i * GAP), n = q.options.length, offs = (k) => (k - (n - 1) / 2) * LANE;
    const doors = q.options.map((txt, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(LANE - 0.4, 3.4, 0.5), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissiveIntensity: 0.35, roughness: 0.4, transparent: true, opacity: 0.88 }));
      m.position.set(offs(k), 1.7, z); m.castShadow = true; scene.add(m);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [2.95, 1.5]); lab.position.set(offs(k), 4.6, z); scene.add(lab);
      return { m, lab, k, x: offs(k) };
    });
    const arch = new THREE.Mesh(new THREE.BoxGeometry(n * LANE + 0.6, 0.6, 0.7), new THREE.MeshStandardMaterial({ color: 0x1b2540, metalness: 0.5, roughness: 0.4 })); arch.position.set(0, 3.7, z); scene.add(arch);
    gates.push({ z, doors, done: false, i });
    for (let c = 0; c < 8; c++) { const cn = cloneModel(mCoin).root; cn.scale.setScalar(1.1); const lane = (c * 7 + i) % n; cn.position.set(offs(lane), 1.1, z + 10 + c * 4.6); scene.add(cn); coins.push({ o: cn, got: false, lane }); }
  });
  const flag = cloneModel(mFlag).root; flag.scale.setScalar(3); flag.position.set(0, 0, -(START + qs.length * GAP + 14)); scene.add(flag);

  let x = 0, targetLane = Math.floor(maxLanes / 2), z = 6, speed = 6.2, slow = false, alive = true, finished = false, qNext = 0, clock = 0, last = performance.now(), raf = 0, laneKeyCool = 0;
  const laneX = (l) => (l - (maxLanes - 1) / 2) * LANE, keys = {};
  const steer = (d) => { targetLane = Math.max(0, Math.min(maxLanes - 1, targetLane + d)); sfx.play("click"); };
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === "ArrowLeft" || e.code === "KeyA") { if (!keys.l) steer(-1); keys.l = true; e.preventDefault(); } else if (e.code === "ArrowRight" || e.code === "KeyD") { if (!keys.r) steer(1); keys.r = true; e.preventDefault(); } else if (e.code === "ArrowDown" || e.code === "KeyS") { slow = true; e.preventDefault(); } };
  const ku = (e) => { if (e.code === "ArrowLeft" || e.code === "KeyA") keys.l = false; else if (e.code === "ArrowRight" || e.code === "KeyD") keys.r = false; else if (e.code === "ArrowDown" || e.code === "KeyS") slow = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const btn = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-width:64px;min-height:56px;border-radius:14px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 20px system-ui;cursor:pointer;" + css; b.addEventListener("pointerdown", (e) => { e.preventDefault(); fn(true); }); b.addEventListener("pointerup", () => fn(false)); b.addEventListener("pointerleave", () => fn(false)); sh.wrap.appendChild(b); return b; };
  btn("◀", "left:12px;bottom:12px;", (d) => d && steer(-1)); btn("▶", "left:86px;bottom:12px;", (d) => d && steer(1));
  const slowB = btn(L("Slow", "Lento"), "right:12px;bottom:12px;font-size:15px;padding:0 12px;", (d) => { slow = d; });
  let sx = null; sh.wrap.addEventListener("pointerdown", (e) => { sx = e.clientX; }); sh.wrap.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40 && e.target.tagName !== "BUTTON") steer(e.clientX > sx ? 1 : -1); sx = null; });
  const hint = sh.ui("position:absolute;left:50%;bottom:76px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:94%;" + sh.chip, L("Steer with A/D or arrows (or swipe / buttons) · S or Slow = slower pace · run through the door you pick", "Dirige con A/D o flechas (o desliza / botones) · S o Lento = más despacio · atraviesa la puerta que elijas"));
  setTimeout(() => (hint.style.opacity = 0), 9000);
  const setQ = (i) => { sh.qbox.textContent = i < qs.length ? `${i + 1}/${qs.length}  ${qs[i].q}` : L("Run to the flag!", "¡Corre a la bandera!"); };
  setQ(0);

  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    if (!finished) { const sp = slow ? 3 : speed; z -= sp * dt; }
    x += (laneX(targetLane) - x) * Math.min(1, dt * 9);
    hero.root.position.set(x, 0, z); hero.root.rotation.y = Math.PI + (laneX(targetLane) - x) * -0.12;
    camera.position.lerp(new THREE.Vector3(x * 0.6, 4.8, z + 8.5), 1 - Math.pow(0.002, dt)); camera.lookAt(x * 0.5, 1.6, z - 8);
    st.sun.position.set(x + 14, 26, z + 10); st.sun.target.position.set(x, 0, z);
    if (qNext < qs.length && gates[qNext].z + 38 > z) setQ(qNext);
    for (const g of gates) {
      g.doors.forEach((d) => { d.lab.visible = !g.done && Math.abs(g.z - z) < 40; const dc = camera.position.distanceTo(d.lab.position), k = Math.min((LANE * 0.97) / d.lab.userData.base[0], Math.max(1, dc / 14)); d.lab.scale.set(d.lab.userData.base[0] * k, d.lab.userData.base[1] * k, 1); if (d.pulse > 0) { d.pulse -= dt; d.m.material.emissiveIntensity = 0.4 + Math.abs(Math.sin(clock * 8)) * 1.2; } });
      if (!g.done && z < g.z + 0.4) {
        g.done = true; let best = g.doors[0]; g.doors.forEach((d) => { if (Math.abs(d.x - x) < Math.abs(best.x - x)) best = d; });
        const res = sh.grade(g.i, best.k, L("Great door!", "¡Buena puerta!")); qNext = g.i + 1; sfx.play(res.right ? "pickup" : "wrong");
        if (!res.right) { const rd = g.doors.find((d) => d.k === qs[g.i].answer); if (rd) rd.pulse = 3.5; } else st.coinBurst(mCoin, hero.root.position.clone().setY(2));
        best.m.visible = false; setQ(Math.min(qNext, qs.length));
      }
    }
    coins.forEach((c) => { if (!c.got) { c.o.rotation.y += dt * 3; if (Math.abs(c.o.position.z - z) < 0.9 && Math.abs(c.o.position.x - x) < 1.2) { c.got = true; c.o.visible = false; sfx.play("pickup"); sh.stats.score += 10; sh.paintHud(); } } });
    if (!finished && qNext >= qs.length && z < flag.position.z + 3) { finished = true; hero.play("jump"); sfx.play("win"); sh.say(L("Finish line!", "¡Meta!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1600); }
    st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, steer, get z() { return z; }, get x() { return x; }, gates, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountDoorRunner;
