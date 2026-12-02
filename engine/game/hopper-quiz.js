/* Discovery Lab game kit - hopper-quiz.js  ("Hopper Drop")
   Mechanic: direct-manipulation drag and drop in 3D. Labelled crates sit on a workbench; DRAG one across
   the table and drop it into the glowing hopper (a funnel into the answer machine). Released anywhere else
   it slides back, free and unlimited. Keyboard / switch route: Left/Right highlights a crate, Enter drops
   it into the hopper; every crate also has a "Drop A/B/C" button. Wrong: soft bonk + right crate pulses +
   hook. No timer, no fail state. Bonus only, no marks.
   Usage: await mountHopperDrop(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, sfx } from "./common.js?v=24";

export async function mountHopperDrop(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Machine fed!", es: "¡Máquina alimentada!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountHopperDrop(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "snow", skyTop: "#334155", skyMid: "#64748b", skyLow: "#cbd5e1", fogColor: 0x94a3b8, fog: [26, 70], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud, mPlat] = await Promise.all(["brick", "coin", "cloud", "platform-large"].map((n) => loadModel(MODELS + n + ".glb")));
  const bench = new THREE.Mesh(new THREE.BoxGeometry(22, 1, 12), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 })); bench.position.set(0, -0.5, 0); bench.receiveShadow = true; scene.add(bench);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -4; scene.add(floor);
  st.clouds(mCloud, 8, [50, 6, 20], [0, 10, -20]);
  const HOP = new THREE.Vector3(0, 0, -3.2);
  const hopper = new THREE.Group(); const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.0, 2.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x3ea6ff, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide })); funnel.position.y = 1.1; hopper.add(funnel);
  const hring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.15, 10, 48), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.9 })); hring.rotation.x = Math.PI / 2; hring.position.y = 2.2; hopper.add(hring);
  hopper.position.copy(HOP); scene.add(hopper);
  let crates = [], qi = -1, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, drag = null, sel = 0, over = false;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2), raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = st.renderer.domElement;
  camera.position.set(0, 11, 10); camera.lookAt(0, 0, -1);
  const btnRow = sh.ui("position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:25;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:96%;");
  function build(i) {
    crates.forEach((c) => { scene.remove(c.g); scene.remove(c.lab); }); crates = []; locked = false; sel = 0; btnRow.innerHTML = "";
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const x = (k - (n - 1) / 2) * 4.6, g = fitModel(THREE, mBrick, 2.2, true); g.position.set(x, 1.1, 4); scene.add(g);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.8, 1.9]); lab.position.set(x, 3.6, 4); scene.add(lab);
      crates.push({ g, lab, k, home: new THREE.Vector3(x, 1.1, 4), glow: 0, ret: false });
      const b = document.createElement("button"); b.type = "button"; b.textContent = L(`Drop ${LETTERS[k]}`, `Soltar ${LETTERS[k]}`); b.style.cssText = `min-height:44px;padding:0 14px;border-radius:12px;border:2px solid ${COLORS[k]};background:rgba(10,20,40,.78);color:#fff;font:800 14px system-ui;cursor:pointer;`; b.onclick = () => dropIn(crates[k]); btnRow.appendChild(b);
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Drag the crate with the right answer into the hopper!", "¡Arrastra la caja con la respuesta correcta a la tolva!"), "#fff", 3800);
  }
  function dropIn(c) {
    if (locked || !c) return; locked = true; drag = null; sfx.play("thud"); c.fall = { t: 0 };
    const res = sh.grade(qi, c.k, L("In it goes!", "¡Adentro!")); if (res.right) st.coinBurst(mCoin, HOP.clone().setY(3));
    crates.forEach((o) => { if (o.k === qs[qi].answer) { o.glow = 3.5; o.good = true; } o.lab.visible = true; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Machine fed!", "¡Máquina alimentada!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const ndc = (e) => { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); };
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", (e) => { if (locked) return; ndc(e); const hit = raycaster.intersectObjects(crates.map((c) => c.g), true)[0]; if (!hit) return; const c = crates.find((o) => o.g.getObjectById(hit.object.id)); if (c) { drag = c; c.ret = false; cv.setPointerCapture(e.pointerId); sfx.play("click"); } });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; ndc(e); const p = new THREE.Vector3(); if (raycaster.ray.intersectPlane(plane, p)) { drag.g.position.set(Math.max(-10, Math.min(10, p.x)), 1.2 + 0.6, Math.max(-5, Math.min(5.5, p.z))); over = Math.hypot(drag.g.position.x - HOP.x, drag.g.position.z - HOP.z) < 2.4; } });
  const release = () => { if (!drag) return; const c = drag; drag = null; if (Math.hypot(c.g.position.x - HOP.x, c.g.position.z - HOP.z) < 2.6) dropIn(c); else { c.ret = true; sfx.play("whoosh"); } over = false; };
  cv.addEventListener("pointerup", release); cv.addEventListener("pointercancel", release);
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "ArrowLeft") { sel = (sel + crates.length - 1) % crates.length; e.preventDefault(); } else if (e.code === "ArrowRight") { sel = (sel + 1) % crates.length; e.preventDefault(); } else if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); dropIn(crates[sel]); } };
  addEventListener("keydown", kd);
  sh.ui("position:absolute;left:12px;top:60px;z-index:20;font-size:12px;" + sh.chip, L("Drag a crate into the hopper · or ←/→ then Enter · or use the Drop buttons", "Arrastra una caja a la tolva · o ←/→ y Enter · o usa los botones Soltar")).className = "dlgk-hint-top";
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hring.material.emissiveIntensity = (over ? 1.8 : 0.7) + Math.abs(Math.sin(clock * 3)) * 0.4;
    crates.forEach((c, i) => {
      if (c.fall) { c.fall.t += dt; c.g.position.x += (HOP.x - c.g.position.x) * Math.min(1, dt * 8); c.g.position.z += (HOP.z - c.g.position.z) * Math.min(1, dt * 8); c.g.position.y = Math.max(-1.5, 2.6 - c.fall.t * c.fall.t * 18); c.g.scale.setScalar(Math.max(0.2, 1 - c.fall.t * 0.5)); }
      else if (c.ret || (!drag || drag !== c)) { if (drag !== c) { c.g.position.lerp(c.home, Math.min(1, dt * 7)); if (c.g.position.distanceTo(c.home) < 0.05) c.ret = false; } }
      if (!c.fall) { if (c.glow > 0) { c.glow -= dt; c.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (c.good ? 0.2 : 0.05)); } else if (i === sel && drag !== c) c.g.rotation.y = Math.sin(clock * 4) * 0.2; }
      c.lab.position.set(c.g.position.x, c.g.position.y + 2.5, c.g.position.z); const dc = camera.position.distanceTo(c.lab.position), k = Math.max(0.5, Math.min(1, dc / 13)); c.lab.scale.set(c.lab.userData.base[0] * k, c.lab.userData.base[1] * k, 1);
    });
    st.sun.position.set(8, 24, 12); st.sun.target.position.set(0, 0, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, HOP, get crates() { return crates; }, dropIn, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountHopperDrop;
