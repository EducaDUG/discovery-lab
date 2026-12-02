/* Discovery Lab game kit - match-quiz.js  ("Match Board")
   A REAL matching interaction (not pick-one): two shelves of labelled crates. Tap a crate on the left, then the crate it
   goes with on the right: a glowing rope links a correct pair; a wrong link just bonks and unlinks (free, unlimited).
   When every pair is linked the board is graded (a clean board earns the combo; mistakes are listed with the answers).
   Keyboard route: press the left crate's letter (A-E) then the right crate's number (1-5).
   Questions: [{ type:"match", topic?, pairs:[[a,b],...], hook }]  (the {a} prompt is ignored here).
   Usage: await mountMatchBoard(hostEl, { lang, questions, onFinish, world, twist }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, MODELS, loadModel, sfx } from "./common.js?v=24";
import { makeBadge } from "./interact.js?v=24";

export async function mountMatchBoard(host, opts) {
  const all = (opts.questions || []).filter((q) => q.type === "match" && q.pairs && q.pairs.length >= 3).slice(0, 4);
  const sh = createShell(host, { ...opts, questions: all }, { doneTitle: { en: "Everything matched!", es: "¡Todo emparejado!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountMatchBoard(host, opts)))(); };
  if (!qs.length) return sh.fallbackQuiz();
  const st = await stage3d(sh, { world: opts.world || "sunset", dress: { center: [0, 0], inner: 26 }, ...(opts.stage || {}) });
  if (!st) return listFallback();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud] = await Promise.all(["brick", "coin", "cloud"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 10, [60, 8, 20], [0, 12, -16]);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 12), new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.9 })); floor.position.set(0, -0.5, 0); floor.receiveShadow = true; scene.add(floor);
  let qi = -1, L_ = [], R_ = [], links = [], cur = null, mistakes = 0, alive = true, locked = false, clock = 0, last = performance.now(), raf = 0, nodes = [];
  const LX = -6.5, RX = 6.5, LET = "ABCDE";
  const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = st.renderer.domElement; let down = null;
  function build(i) {
    nodes.forEach((n) => scene.remove(n)); nodes = []; L_ = []; R_ = []; links = []; cur = null; mistakes = 0; locked = false;
    const q = qs[i], pairs = q.pairs.slice(0, 5), n = pairs.length, gap = Math.min(3.2, 11 / n), z0 = ((n - 1) * gap) / 2;
    const rorder = [...Array(n).keys()].sort(() => Math.random() - 0.5);
    pairs.forEach((p, k) => {
      const mk = (side, text, idx, key) => { const x = side < 0 ? LX : RX, z = z0 - key * gap, g = fitModel(THREE, mBrick, 2.0, true); g.position.set(x, 1.0, z); scene.add(g); nodes.push(g);
        const lab = labelSprite(THREE, side < 0 ? LET[key] : String(key + 1), text, COLORS[idx % 4], [4.6, 2.3]); lab.position.set(x + (side < 0 ? -0.2 : 0.2), 2.9, z + 0.4); scene.add(lab); nodes.push(lab);
        return { g, lab, idx, side, x, z, done: false, glow: 0 }; };
      L_.push(mk(-1, p[0], k, k));
    });
    rorder.forEach((idx, key) => { R_.push((() => { const x = RX, z = z0 - key * gap, g = fitModel(THREE, mBrick, 2.0, true); g.position.set(x, 1.0, z); scene.add(g); nodes.push(g); const lab = labelSprite(THREE, String(key + 1), pairs[idx][1], COLORS[idx % 4], [4.6, 2.3]); lab.position.set(x + 0.2, 2.9, z + 0.4); scene.add(lab); nodes.push(lab); return { g, lab, idx, side: 1, x, z, done: false, glow: 0 }; })()); });
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${L("Match each pair", "Empareja cada par")}${q.topic ? ": " + q.topic : ""}`; sh.say(L("Tap a left crate, then the right crate it goes with!", "¡Toca una caja de la izquierda y luego la de la derecha que le corresponde!"), "#fff", 4200);
  }
  const rope = (a, b, color) => { const pa = new THREE.Vector3(a.x, 1.6, a.z), pb = new THREE.Vector3(b.x, 1.6, b.z), mid = pa.clone().lerp(pb, 0.5).setY(2.6); const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb); const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 8, false), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 })); scene.add(m); nodes.push(m); return m; };
  function choose(card) {
    if (locked || card.done) return; sfx.play("click");
    if (card.side < 0) { cur = card; card.glow = 99; L_.forEach((c) => { if (c !== card) c.glow = 0; }); return; }
    if (!cur) { sh.say(L("Pick a crate on the left first.", "Elige primero una caja de la izquierda."), "#fff", 1400); return; }
    if (cur.idx === card.idx) { cur.done = card.done = true; cur.glow = card.glow = 1.2; links.push(rope(cur, card, 0x7bd88f)); sfx.play("pickup"); st.coinBurst(mCoin, new THREE.Vector3(0, 3, (cur.z + card.z) / 2), 3); cur = null; if (L_.every((c) => c.done)) finish(); }
    else { mistakes++; sfx.play("wrong"); sh.juice.shake(0.1, 160); card.glow = 0.6; cur.glow = 0; cur = null; sh.say(L("Not a pair - try another!", "No son pareja: ¡prueba otra!"), "#ffd9a8", 1400); }
  }
  function finish() {
    locked = true; const q = qs[qi], pairs = q.pairs.slice(0, 5), right = mistakes === 0;
    const text = pairs.map((p) => `${p[0]} = ${p[1]}`).join("; ");
    const res = sh.grade(qi, right ? 0 : -1, L("All matched!", "¡Todo emparejado!"), { q: q.topic || L("Match the pairs", "Empareja los pares"), options: [text], answer: 0, hook: q.hook, wrongHtml: `${L(`${mistakes} slip${mistakes > 1 ? "s" : ""}. The pairs are`, `${mistakes} error${mistakes > 1 ? "es" : ""}. Los pares son`)}: <b>${text}</b>` });
    if (res.right) st.coinBurst(mCoin, new THREE.Vector3(0, 3, 0), 8);
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Board cleared!", "¡Tablero completo!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2400 : 4800);
  }
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener("click", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return; const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); const all2 = [...L_, ...R_]; const hit = raycaster.intersectObjects(all2.map((c) => c.g), true)[0]; if (hit) { const c = all2.find((x) => x.g.getObjectById(hit.object.id)); if (c) choose(c); } });
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; const k = e.key.toUpperCase(); const li = LET.indexOf(k); if (li >= 0 && L_[li]) { choose(L_[li]); e.preventDefault(); return; } const n = +e.key; if (n >= 1 && R_[n - 1]) { choose(R_[n - 1]); e.preventDefault(); } };
  addEventListener("keydown", kd);
  sh.ui("position:absolute;left:12px;top:92px;z-index:20;font-size:12px;max-width:34%;" + sh.chip, L("Tap a left crate then its partner on the right · or press its letter then its number", "Toca una caja izquierda y su pareja a la derecha · o pulsa su letra y su número")).className = "dlgk-hint-hide";
  const fitCam = () => { const k = Math.max(1, 1.4 / (camera.aspect || 1.78)); camera.position.set(0, 11 * k, 13 * k); camera.lookAt(0, 1, 0); }; fitCam(); addEventListener("resize", fitCam);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    [...L_, ...R_].forEach((c) => { c.g.scale.setScalar(c.glow > 0 ? 1 + Math.abs(Math.sin(clock * 6)) * 0.15 : 1); if (c.glow > 0 && c.glow < 90) c.glow -= dt; c.g.position.y = 1.0 + (c.done ? 0.25 : 0); const dc = camera.position.distanceTo(c.lab.position), k = Math.max(0.5, Math.min(1, dc / 16)); c.lab.scale.set(c.lab.userData.base[0] * k, c.lab.userData.base[1] * k, 1); });
    st.sun.position.set(8, 24, 12); st.sun.target.position.set(0, 0, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, choose, get left() { return L_; }, get right() { return R_; }, get mistakes() { return mistakes; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("resize", fitCam); st.dispose(); host.innerHTML = ""; } };
  return api;

  function listFallback() { // no WebGL: pair every left item with a dropdown
    let i = 0; const box = sh.ui("padding:18px;max-width:640px;margin:0 auto;");
    const next = () => {
      if (i >= qs.length) { box.remove(); return sh.summary(); }
      const q = qs[i], pairs = q.pairs.slice(0, 5), rights = pairs.map((p, k) => ({ t: p[1], k })).sort(() => Math.random() - 0.5); sh.qbox.textContent = `${i + 1}/${qs.length}`;
      box.innerHTML = `<p style="font-weight:700">${L("Match each pair", "Empareja cada par")}${q.topic ? ": " + q.topic : ""}</p>` + pairs.map((p, k) => `<label style="display:flex;gap:8px;margin:8px 0;align-items:center"><span style="min-width:40%">${p[0]}</span><select data-k="${k}" style="flex:1;min-height:40px"><option value="">—</option>${rights.map((r) => `<option value="${r.k}">${r.t}</option>`).join("")}</select></label>`).join("") + `<button id="ok" style="min-height:46px;padding:0 18px;font-weight:800">${L("Check", "Comprobar")}</button>`;
      box.querySelector("#ok").onclick = () => { const sel = [...box.querySelectorAll("select")], good = sel.every((s, k) => s.value !== "" && +s.value === k), text = pairs.map((p) => `${p[0]} = ${p[1]}`).join("; "); sh.grade(i, good ? 0 : -1, L("All matched!", "¡Todo emparejado!"), { q: q.topic || "Match", options: [text], answer: 0, hook: q.hook, wrongHtml: `${L("The pairs are", "Los pares son")}: <b>${text}</b>` }); i++; setTimeout(next, 1800); };
    };
    next(); return { stats: sh.stats, destroy() { host.innerHTML = ""; } };
  }
}
export default mountMatchBoard;
