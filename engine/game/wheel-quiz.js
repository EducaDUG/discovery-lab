/* Discovery Lab game kit - wheel-quiz.js  ("Prize Wheel")
   Mechanic: timing-and-brake. A big wheel whose sectors carry the answers turns slowly; press BRAKE
   (Space / Enter / click / tap) and it glides to a stop - the sector under the pointer is your answer.
   The wheel is slow on purpose (Slow toggle makes it slower still) so a student who reads first can
   aim the stop. Wrong: soft bonk + right sector lights + hook. No fail state. Bonus only, no marks.
   Usage: await mountPrizeWheel(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, sfx } from "./common.js?v=24";

export async function mountPrizeWheel(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Lucky spins!", es: "¡Giros afortunados!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountPrizeWheel(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "sunset", skyTop: "#a1203f", skyMid: "#ff7a8a", skyLow: "#ffe3c2", fogColor: 0xffc9c0, fog: [34, 90], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mCoin, mCloud] = await Promise.all(["coin", "cloud"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 14, [60, 10, 30], [0, 6, -14]);
  const wheel = new THREE.Group(); wheel.position.set(0, 7, 0); scene.add(wheel);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 7, 16), new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.7 })); post.position.set(0, 3.5, -0.8); scene.add(post);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.3, 14, 64), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.8, roughness: 0.3 })); wheel.add(rim);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 4), new THREE.MeshStandardMaterial({ color: 0xff3d3d, emissive: 0x661111, emissiveIntensity: 0.6 })); ptr.position.set(0, 12.4, 0.6); ptr.rotation.z = Math.PI; scene.add(ptr);
  let qi = -1, alive = true, state = "spin", w = 0.8, rot = 0, sectors = [], labels = [], slow = false, clock = 0, last = performance.now(), raf = 0, glowK = -1, glowT = 0;
  function build(i) {
    sectors.forEach((s) => wheel.remove(s)); labels.forEach((l) => wheel.remove(l)); sectors = []; labels = []; glowK = -1; state = "spin"; w = 0.8; rot = Math.random() * 6.28;
    const q = qs[i], n = q.options.length, a = (Math.PI * 2) / n;
    q.options.forEach((txt, k) => {
      const geo = new THREE.CircleGeometry(5, 40, k * a, a), mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), roughness: 0.4, side: THREE.DoubleSide });
      const m = new THREE.Mesh(geo, mat); m.position.z = -0.05; wheel.add(m); sectors.push(m);
      const mid = k * a + a / 2, lab = labelSprite(THREE, LETTERS[k], txt, COLORS[k], [3.3, 1.65]); lab.position.set(Math.cos(mid) * 3.0, Math.sin(mid) * 3.0, 0.3); wheel.add(lab); labels.push(lab);
    });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Press BRAKE when the right answer is under the red pointer!", "¡Pulsa FRENO cuando la respuesta correcta esté bajo el puntero rojo!"), "#fff", 3800);
  }
  function brake() { if (state !== "spin" || !alive) return; state = "brake"; sfx.play("whoosh"); }
  function resolve() {
    state = "done"; const q = qs[qi], n = q.options.length, a = (Math.PI * 2) / n;
    let ang = (Math.PI / 2 - rot) % (Math.PI * 2); if (ang < 0) ang += Math.PI * 2; const k = Math.min(n - 1, Math.floor(ang / a));
    sfx.play("thud"); const res = sh.grade(qi, k, L("Winner!", "¡Premio!")); if (res.right) st.coinBurst(mCoin, new THREE.Vector3(0, 8, 2));
    glowK = q.answer; glowT = 3.5; labels.forEach((l) => (l.visible = true));
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Great spinning!", "¡Buenos giros!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); brake(); } };
  addEventListener("keydown", kd); st.renderer.domElement.addEventListener("click", brake);
  const mk = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-height:50px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 17px system-ui;cursor:pointer;padding:0 16px;" + css; b.onclick = fn; sh.wrap.appendChild(b); return b; };
  mk(L("BRAKE (Space)", "FRENO (Espacio)"), "left:50%;transform:translateX(-50%);bottom:12px;background:#ffd23f;color:#3a2a00;", brake);
  const slowB = mk(L("Slow wheel: off", "Rueda lenta: no"), "right:12px;bottom:64px;font-size:12px;", () => { slow = !slow; slowB.textContent = slow ? L("Slow wheel: on", "Rueda lenta: sí") : L("Slow wheel: off", "Rueda lenta: no"); });
  camera.position.set(0, 7.5, 17); camera.lookAt(0, 7, 0);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    if (state === "spin") { w = slow ? 0.45 : 0.8; rot += w * dt; } else if (state === "brake") { w *= Math.exp(-3.2 * dt); rot += w * dt; if (w < 0.015) resolve(); }
    wheel.rotation.z = rot;
    labels.forEach((l) => { const k = 1; l.scale.set(l.userData.base[0] * k, l.userData.base[1] * k, 1); });
    if (glowT > 0) { glowT -= dt; const s = sectors[glowK]; if (s) { s.material.emissive.setHex(0xffffff); s.material.emissiveIntensity = 0.3 + Math.abs(Math.sin(clock * 8)) * 0.6; } }
    st.sun.position.set(8, 22, 16); st.sun.target.position.set(0, 7, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, brake, get state() { return state; }, get rot() { return rot; }, get sectors() { return sectors; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountPrizeWheel;
