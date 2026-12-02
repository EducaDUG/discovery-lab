/* Discovery Lab game kit - claw-quiz.js  ("Claw Machine")
   Mechanic: one-button timing/precision. A metal claw sweeps left-right above the answer prizes;
   press Space / Enter / the DROP button / tap the stage at the right moment and it descends and grabs
   the prize beneath it. Sweep speed is generous (Slow toggle for a calmer pace). If the claw closes
   on nothing it is simply "missed - try again" (unlimited, no penalty). Bonus only, no marks.
   Usage: await mountClawQuiz(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountClawQuiz(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Prizes won!", es: "¡Premios ganados!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountClawQuiz(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "candy", dress: { center: [0, -4] }, skyTop: "#ff5fa2", skyMid: "#ffb3d1", skyLow: "#fff0c9", fogColor: 0xffd0e3, fog: [30, 90], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mBrick, mPed, mCoin, mCloud, mIsland] = await Promise.all(["brick", "platform-medium", "coin", "cloud", "platform-grass-large-round"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 40); isl.position.set(0, 0, -4); scene.add(isl); st.clouds(mCloud, 16, [80, 10, 40], [0, 9, -6]);
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9d2e0, metalness: 0.9, roughness: 0.25 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x38425c, metalness: 0.6, roughness: 0.4 })); rail.position.set(0, 11, -6); scene.add(rail);
  [-11, 11].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11, 0.6), rail.material); p.position.set(x, 5.5, -6); scene.add(p); });
  const claw = new THREE.Group(), cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 8), metal); claw.add(cable);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.7, 16), metal); claw.add(head);
  const prongs = [0, 1, 2].map((i) => { const pg = new THREE.Group(), pr = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), metal); pr.position.y = -0.7; pg.add(pr); pg.rotation.y = (i / 3) * Math.PI * 2; pg.userData.arm = pr; head.add(pg); pg.position.y = -0.3; return pg; });
  claw.position.set(0, 9, -6); scene.add(claw);
  let prizes = [], qi = -1, alive = true, state = "sweep", t = 0, dropY = 0, grabbed = null, slow = false, clock = 0, last = performance.now(), raf = 0, tt = 0;
  const AMP = 7, RESTY = 9, FLOORY = 3.0;
  const setCable = (y) => { const len = 11 - y; cable.scale.y = len; cable.position.y = len / 2 - 0.0; };
  function build(i) {
    prizes.forEach((p) => { scene.remove(p.g); scene.remove(p.lab); scene.remove(p.ped); }); prizes = [];
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const x = (k - (n - 1) / 2) * 5.2;
      const ped = fitModel(THREE, mPed, 3.2); ped.position.set(x, 1.0, -6); scene.add(ped);
      const g = fitModel(THREE, mBrick, 2.2, true); g.position.set(x, 2.2, -6); scene.add(g);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [4.8, 2.4]); lab.position.set(x, 5.4, -6); scene.add(lab);
      prizes.push({ g, lab, ped, k, x, glow: 0, got: false });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; state = "sweep"; t = 0; grabbed = null; setCable(RESTY);
  }
  function drop() { if (state !== "sweep" || !alive) return; state = "down"; dropY = RESTY; sfx.play("whoosh"); }
  function resolve() {
    let best = null; prizes.forEach((p) => { const d = Math.abs(p.x - claw.position.x); if (d < 1.7 && (!best || d < Math.abs(best.x - claw.position.x))) best = p; });
    if (!best) { state = "up"; sfx.play("wrong"); sh.say(L("Missed - wait for the claw and try again!", "¡Fallaste! Espera a la garra e inténtalo otra vez."), "#fff", 1800); grabbed = null; return; }
    grabbed = best; state = "up"; sfx.play("pickup"); sh.juice.shake(0.1, 140);
    const res = sh.grade(qi, best.k, L("Got it!", "¡Lo tienes!")); grabbed.res = res.right;
    prizes.forEach((p) => { if (p.k === qs[qi].answer) { p.glow = 3.5; p.good = true; } p.lab.visible = true; });
    if (res.right) st.coinBurst(mCoin, best.g.position.clone());
    state = "hold"; setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Machine cleared!", "¡Máquina vaciada!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); state = "done"; } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); drop(); } };
  addEventListener("keydown", kd);
  st.renderer.domElement.addEventListener("click", drop);
  const mk = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-height:50px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 17px system-ui;cursor:pointer;padding:0 16px;" + css; b.onclick = fn; sh.wrap.appendChild(b); return b; };
  mk(L("DROP (Space)", "SOLTAR (Espacio)"), "left:50%;transform:translateX(-50%);bottom:12px;background:#ffd23f;color:#3a2a00;", drop);
  const slowB = mk(L("Slow claw: off", "Garra lenta: no"), "right:12px;bottom:64px;font-size:12px;", () => { slow = !slow; slowB.textContent = slow ? L("Slow claw: on", "Garra lenta: sí") : L("Slow claw: off", "Garra lenta: no"); });
  camera.position.set(0, 6.5, 12.5); camera.lookAt(0, 5.6, -6);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    if (state === "sweep") { t += dt * (slow ? 0.55 : 1.0); claw.position.x = Math.sin(t * 0.95) * AMP; claw.position.y = RESTY; setCable(RESTY); }
    else if (state === "down") { dropY -= dt * 9; claw.position.y = dropY; setCable(dropY); if (dropY <= FLOORY) { prongs.forEach((p) => (p.rotation.z = 0)); resolve(); } }
    else if (state === "up" || state === "hold") { claw.position.y = Math.min(RESTY, claw.position.y + dt * 8); setCable(claw.position.y); if (state === "up" && claw.position.y >= RESTY) { state = "sweep"; } }
    prongs.forEach((p, i) => { p.children[0] && null; p.rotation.x = 0; const close = (state === "up" || state === "hold") && grabbed ? 0.5 : 0.0; p.userData.arm.rotation.z = 0; p.rotation.z = close; });
    if (grabbed && (state === "hold" || state === "up")) { grabbed.g.position.set(claw.position.x, claw.position.y - 1.8, claw.position.z); }
    prizes.forEach((p) => { if (p.glow > 0) { p.glow -= dt; p.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * (p.good ? 0.35 : 0.1)); } const dc = camera.position.distanceTo(p.lab.position), k = Math.max(0.5, Math.min(1, dc / 18)); p.lab.scale.set(p.lab.userData.base[0] * k, p.lab.userData.base[1] * k, 1); });
    st.sun.position.set(10, 26, 12); st.sun.target.position.set(0, 2, -6); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  sh.say(L("Press DROP (or Space) when the claw is over the right prize!", "¡Pulsa SOLTAR (o Espacio) cuando la garra esté sobre el premio correcto!"), "#fff", 4500);
  const api = { tick, stats: sh.stats, st, claw, get prizes() { return prizes; }, drop, get state() { return state; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountClawQuiz;
