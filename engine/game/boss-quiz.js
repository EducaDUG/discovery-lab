/* Discovery Lab game kit - boss-quiz.js  ("Boss Quiz")
   Mechanic: arena boss fight. A giant tinted villager boss asks a question; answer pads ring the
   arena. Run onto the pad you think is right and stand there (2.5 s locks it in, or wait for the
   generous countdown). The boss then SLAMS: wrong pads flash red and shove you back, the right pad
   is safe and the boss loses a chunk of its bar. Cost time, never health: no lives, no fail state.
   Unanswered = counted as missed with the answer shown. Bonus only, no marks.
   Usage: await mountBossQuiz(hostEl, { lang, questions, theme, onFinish }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";
import { createController } from "./controller.js?v=24";
import { tint } from "./interact.js?v=24";

export async function mountBossQuiz(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Boss defeated!", es: "¡Jefe derrotado!" } });
  const { L, qs, stats } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountBossQuiz(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "volcano", dress: { center: [0, -3] }, skyTop: "#5b2d8a", skyMid: "#c77dca", skyLow: "#ffc08a", fogColor: 0xd9a6c8, fog: [30, 90], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mIsland, mPad, mCoin, mCloud] = await Promise.all(["character", "platform-grass-large-round", "platform", "coin", "cloud"].map((n) => loadModel(MODELS + n + ".glb")));
  const isl = fitModel(THREE, mIsland, 34); isl.position.set(0, 0, -3); scene.add(isl); st.clouds(mCloud, 20, [90, 14, 50], [0, 4, -10]);
  const ground = { cx: 0, cz: -3, hw: 13, hd: 13, top: 0 };
  const boss = cloneModel(mChar); tint(boss.root, 0xff6a5a); boss.root.scale.setScalar(3.4); boss.root.position.set(0, 0, -10); scene.add(boss.root); boss.play("idle");
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.2); scene.add(hero.root); hero.play("idle");
  const ctl = createController({ THREE, camera, canvas: st.renderer.domElement, host: sh.wrap, character: hero, colliders: [ground], opts: { killY: -12, camDist: 10, camHeight: 6.5, lookHeight: 3.6 } });
  ctl.respawn(0, 0.01, 6); ctl.snapCamera();
  const bar = sh.ui("position:absolute;left:50%;top:84px;transform:translateX(-50%);width:min(60%,420px);height:14px;border-radius:8px;background:rgba(0,0,0,.5);overflow:hidden;z-index:20;");
  const fill = sh.ui("height:100%;width:100%;background:linear-gradient(90deg,#ff5a5f,#ffb84a);transition:width .5s;", "", bar);
  const timerEl = sh.ui("position:absolute;left:50%;top:104px;transform:translateX(-50%);z-index:20;font-weight:800;font-size:14px;" + sh.chip);
  const hint = sh.ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;text-align:center;max-width:94%;" + sh.chip, L("Run onto the pad you think is right and stay there · WASD/arrows, Space jumps, Q/E or drag turns the camera", "Corre a la plataforma que creas correcta y quédate · WASD/flechas, Espacio salta, Q/E o arrastra gira la cámara"));
  setTimeout(() => (hint.style.opacity = 0), 10000);

  let pads = [], qi = -1, phase = "idle", t0 = 0, standing = -1, standT = 0, alive = true, bossHp = 100, slam = null;
  const LIMIT = 16000, LOCK = 2500;
  function build(i) {
    pads.forEach((p) => { scene.remove(p.g); scene.remove(p.lab); }); pads = [];
    const q = qs[i], n = q.options.length;
    q.options.forEach((txt, k) => {
      const a = Math.PI * (0.18 + 0.64 * (n === 1 ? 0.5 : k / (n - 1))), x = Math.cos(a + Math.PI * 0) * 0, ang = a;
      const px = (k - (n - 1) / 2) * 5.2, pz = 1.5 - Math.abs(k - (n - 1) / 2) * 0.9;
      const g = fitModel(THREE, mPad, 3.4); g.position.set(px, 0.02, pz); scene.add(g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 8, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissiveIntensity: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; g.add(ring);
      const lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.6, 1.8]); lab.position.set(px, 2.8, pz); scene.add(lab);
      pads.push({ g, ring, lab, k, x: px, z: pz, r: 1.7, flash: 0, good: false });
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; phase = "ask"; t0 = Date.now(); standing = -1; standT = 0;
  }
  function resolve(pick) {
    if (phase !== "ask") return; phase = "slam"; slam = { t: 0 };
    const q = qs[qi], res = sh.grade(qi, pick, L("Direct hit!", "¡Impacto directo!"));
    boss.play("jump"); sfx.play("thud");
    pads.forEach((p) => { p.flash = 2.2; p.good = p.k === q.answer; });
    if (!res.right) { const onWrong = pick >= 0; if (onWrong) { ctl.vel.set(0, 6, 7); } }
    if (res.right) { bossHp = Math.max(0, bossHp - 100 / qs.length); fill.style.width = bossHp + "%"; st.coinBurst(mCoin, boss.root.position.clone().setY(3)); }
    setTimeout(() => { if (!alive) return; boss.play("idle"); if (qi + 1 >= qs.length) { bossHp = 0; fill.style.width = "0%"; sfx.play("win"); sh.say(L("The boss is beaten!", "¡Jefe derrotado!"), "#ffd23f", 1600); setTimeout(() => alive && sh.summary(), 1700); phase = "done"; } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const poll = setInterval(() => { // wall-clock game state, never rAF
    if (phase !== "ask") { timerEl.textContent = ""; return; }
    const el = Date.now() - t0, left = Math.max(0, Math.ceil((LIMIT - el) / 1000));
    let cur = -1; pads.forEach((p) => { if (Math.hypot(ctl.pos.x - p.x, ctl.pos.z - p.z) < p.r && ctl.pos.y < 0.6) cur = p.k; });
    if (cur !== standing) { standing = cur; standT = Date.now(); }
    const held = standing >= 0 ? Date.now() - standT : 0;
    timerEl.textContent = standing >= 0 ? L(`Locking in ${LETTERS[standing]}…`, `Fijando ${LETTERS[standing]}…`) + ` ${Math.max(0, ((LOCK - held) / 1000)).toFixed(1)}s` : `${left}s`;
    if (standing >= 0 && held >= LOCK) resolve(standing); else if (el >= LIMIT) resolve(standing);
  }, 100);
  ctl.on.fall = () => { ctl.respawn(0, 0.01, 6); sfx.play("whoosh"); };
  ctl.on.jump = () => sfx.play("click");
  let last = performance.now(), clock = 0, raf = 0;
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); ctl.update(dt); boss.update(dt);
    boss.root.rotation.y += (Math.atan2(ctl.pos.x, ctl.pos.z + 10) - boss.root.rotation.y) * Math.min(1, dt * 3);
    if (phase === "ask") boss.root.position.y = Math.abs(Math.sin(clock * 2)) * 0.25; else boss.root.position.y = 0;
    pads.forEach((p) => { if (p.flash > 0) { p.flash -= dt; const c = p.good ? 0x7bd88f : 0xff5a5f; p.ring.material.color.setHex(c); p.ring.material.emissive.setHex(c); p.ring.material.emissiveIntensity = 0.5 + Math.abs(Math.sin(clock * 9)) * 1.4; p.lab.visible = true; } });
    pads.forEach((p) => { p.lab.visible = Math.hypot(ctl.pos.x - p.x, ctl.pos.z - p.z) < 14; const dc = camera.position.distanceTo(p.lab.position), k = Math.max(0.4, Math.min(1, dc / 10)); p.lab.scale.set(p.lab.userData.base[0] * k, p.lab.userData.base[1] * k, 1); });
    st.sun.position.set(ctl.pos.x + 14, 26, ctl.pos.z + 10); st.sun.target.position.copy(ctl.pos); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  sh.say(L("A boss blocks the way! Answer by standing on the right pad.", "¡Un jefe bloquea el camino! Responde parándote en la plataforma correcta."), "#fff", 4500);
  const api = { tick, stats, ctl, scene, st, get pads() { return pads; }, resolve, destroy() { alive = false; clearInterval(poll); cancelAnimationFrame(raf); ctl.dispose(); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountBossQuiz;
