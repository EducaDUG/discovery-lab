/* Discovery Lab game kit - order-quiz.js  ("Sort Line")
   A REAL ordering interaction (not pick-one): scrambled labelled blocks sit on a shelf; DRAG each into the numbered slot
   where it belongs (dropping on an occupied slot swaps). Press CHECK (or Enter): every slot lights green/red. You get a
   second try; after that the right order is shown with the memory hook. No timer, no fail state. Bonus only, no marks.
   Keyboard/switch route: Left/Right choose a block, number keys 1-9 drop it into that slot, Enter checks.
   Questions: [{ type:"order", topic?, items:[...in the CORRECT order...], hook }]  (a `q` with {pos} is ignored here).
   Usage: await mountSortLine(hostEl, { lang, questions, onFinish, world, twist }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, MODELS, loadModel, sfx } from "./common.js?v=24";
import { makeBadge } from "./interact.js?v=24";

export async function mountSortLine(host, opts) {
  const all = (opts.questions || []).filter((q) => q.type === "order" && q.items && q.items.length >= 3).slice(0, 4);
  const sh = createShell(host, { ...opts, questions: all }, { doneTitle: { en: "Perfectly in order!", es: "¡Todo en orden!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountSortLine(host, opts)))(); };
  if (!qs.length) return sh.fallbackQuiz();
  const st = await stage3d(sh, { world: opts.world || "snow", dress: { center: [0, 0], inner: 24 }, ...(opts.stage || {}) });
  if (!st) return listFallback();
  const { THREE, scene, camera } = st;
  const [mBrick, mCoin, mCloud] = await Promise.all(["brick", "coin", "cloud"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 10, [60, 8, 20], [0, 12, -16]);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(26, 1, 13), new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 })); bench.position.set(0, -0.5, 0.5); bench.receiveShadow = true; scene.add(bench);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 3.2), new THREE.MeshStandardMaterial({ color: 0x2a3b55, roughness: 0.6 })); rail.position.set(0, 0.05, -2.2); scene.add(rail);
  let qi = -1, slots = [], blocks = [], alive = true, locked = false, attempts = 0, sel = 0, drag = null, clock = 0, last = performance.now(), raf = 0, nodes = [];
  const SLOT_Z = -2.2, HOME_Z = 3.4;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2), raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = st.renderer.domElement; cv.style.touchAction = "none";
  const row = sh.ui("position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:25;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:96%;");
  const checkB = document.createElement("button"); checkB.type = "button"; checkB.textContent = L("CHECK (Enter)", "COMPROBAR (Enter)"); checkB.style.cssText = "min-height:48px;padding:0 20px;border-radius:12px;border:0;background:#ffd23f;color:#3a2a00;font:800 16px system-ui;cursor:pointer;"; row.appendChild(checkB);
  function build(i) {
    nodes.forEach((n) => scene.remove(n)); nodes = []; slots = []; blocks = []; locked = false; attempts = 0; sel = 0;
    const q = qs[i], n = q.items.length, gap = Math.min(4.6, 22 / n), x0 = -((n - 1) * gap) / 2;
    for (let k = 0; k < n; k++) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(gap - 0.5, 0.15, 3.0), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k % 4]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k % 4]).convertSRGBToLinear(), emissiveIntensity: 0.25, roughness: 0.5 })); pad.position.set(x0 + k * gap, 0.12, SLOT_Z); scene.add(pad); nodes.push(pad);
      const num = makeBadge(THREE, String(k + 1), "#ffd23f", 1.3); num.position.set(x0 + k * gap, 0.9, SLOT_Z - 2.1); scene.add(num); nodes.push(num);
      slots.push({ k, x: x0 + k * gap, pad, block: null });
    }
    const order = [...Array(n).keys()].sort(() => Math.random() - 0.5); if (n > 2 && order.every((v, j) => v === j)) order.reverse();
    order.forEach((idx, pos) => {
      const g = fitModel(THREE, mBrick, 2.1, true), hx = x0 + pos * gap; g.position.set(hx, 1.1, HOME_Z); scene.add(g); nodes.push(g);
      const lab = labelSprite(THREE, String(pos + 1), q.items[idx], COLORS[idx % 4], [Math.min(4.8, gap * 1.1), Math.min(4.8, gap * 1.1) / 2]); lab.position.set(hx, 3.6, HOME_Z); scene.add(lab); nodes.push(lab);
      blocks.push({ g, lab, idx, home: new THREE.Vector3(hx, 1.1, HOME_Z), slot: -1, glow: 0 });
    });
    const topic = q.topic ? ": " + q.topic : "";
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${L("Put these in the correct order", "Pon esto en el orden correcto")}${topic}`; sh.say(L("Drag each block into its numbered slot, then press CHECK!", "¡Arrastra cada bloque a su casilla numerada y pulsa COMPROBAR!"), "#fff", 4200);
  }
  const placeAt = (b, k) => { // move block b into slot k; an occupant swaps into b's old slot (or back to the shelf)
    const prev = b.slot, occ = slots[k].block; if (occ === b) return;
    if (prev >= 0) slots[prev].block = null; b.slot = -1;
    if (occ) { occ.slot = -1; if (prev >= 0) { slots[prev].block = occ; occ.slot = prev; } }
    slots[k].block = b; b.slot = k; sfx.play("click");
  };
  const unplace = (b) => { if (b.slot >= 0 && slots[b.slot].block === b) slots[b.slot].block = null; b.slot = -1; };
  function check() {
    if (locked) return; if (blocks.some((b) => b.slot < 0)) { sh.say(L("Fill every slot first!", "¡Llena todas las casillas primero!"), "#fff", 1600); sfx.play("wrong"); return; }
    const q = qs[qi]; let ok = 0; blocks.forEach((b) => { const right = b.idx === b.slot; if (right) ok++; slots[b.slot].pad.material.emissive.setHex(right ? 0x7bd88f : 0xff5a5f); slots[b.slot].pad.material.emissiveIntensity = 0.9; });
    attempts++; const all = ok === blocks.length;
    if (!all && attempts < 2) { sfx.play("wrong"); sh.say(L(`${ok} of ${blocks.length} in the right place - fix the red ones and CHECK again!`, `${ok} de ${blocks.length} en su lugar: ¡corrige las rojas y COMPRUEBA otra vez!`), "#ffd9a8", 3000); setTimeout(() => slots.forEach((s) => { s.pad.material.emissive.setHex(0x222222); s.pad.material.emissiveIntensity = 0.25; }), 1300); return; }
    locked = true; sfx.play("thud");
    const correct = q.items.join("  →  ");
    const res = sh.grade(qi, all ? 0 : -1, L("In order!", "¡En orden!"), { q: q.topic || L("Put in order", "Poner en orden"), options: [correct], answer: 0, hook: q.hook, wrongHtml: `${L("The correct order is", "El orden correcto es")}: <b>${correct}</b>` });
    if (res.right) st.coinBurst(mCoin, new THREE.Vector3(0, 3, SLOT_Z));
    if (!all) { blocks.forEach((b) => { b.g.userData.fix = true; }); blocks.slice().sort((a, b) => a.idx - b.idx).forEach((b, k) => { unplace(b); }); blocks.forEach((b) => placeAt(b, b.idx)); }
    slots.forEach((s) => { s.pad.material.emissive.setHex(0x7bd88f); s.pad.material.emissiveIntensity = 1.1; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("All sorted!", "¡Todo ordenado!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2400 : 5000);
  }
  checkB.onclick = check;
  const ndc = (e) => { const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(mouse, camera); };
  cv.addEventListener("pointerdown", (e) => { if (locked) return; ndc(e); const hit = raycaster.intersectObjects(blocks.map((b) => b.g), true)[0]; if (!hit) return; const b = blocks.find((x) => x.g.getObjectById(hit.object.id)); if (b) { drag = b; unplace(b); cv.setPointerCapture(e.pointerId); sfx.play("click"); } });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; ndc(e); const p = new THREE.Vector3(); if (raycaster.ray.intersectPlane(plane, p)) drag.g.position.set(Math.max(-12, Math.min(12, p.x)), 2.0, Math.max(-5, Math.min(5.5, p.z))); });
  const release = () => { if (!drag) return; const b = drag; drag = null; let best = -1, bd = 2.4; slots.forEach((s) => { const d = Math.hypot(b.g.position.x - s.x, b.g.position.z - SLOT_Z); if (d < bd) { bd = d; best = s.k; } }); if (best >= 0) placeAt(b, best); else sfx.play("whoosh"); };
  cv.addEventListener("pointerup", release); cv.addEventListener("pointercancel", release);
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "ArrowLeft") { sel = (sel + blocks.length - 1) % blocks.length; e.preventDefault(); } else if (e.code === "ArrowRight") { sel = (sel + 1) % blocks.length; e.preventDefault(); } else if (e.code === "Enter") { e.preventDefault(); check(); } else { const n = +e.key; if (n >= 1 && n <= slots.length && blocks[sel] && !locked) { placeAt(blocks[sel], n - 1); e.preventDefault(); } } };
  addEventListener("keydown", kd);
  sh.ui("position:absolute;left:12px;top:92px;z-index:20;font-size:12px;max-width:34%;" + sh.chip, L("Drag blocks into slots · or ←/→ to pick a block and 1-9 to place it · Enter checks", "Arrastra bloques a las casillas · o ←/→ para elegir y 1-9 para colocar · Enter comprueba")).className = "dlgk-hint-hide";
  const fitCam = () => { const k = Math.max(1, 1.4 / (camera.aspect || 1.78)); camera.position.set(0, 12.5 * k, 12 * k); camera.lookAt(0, 0, 0.5); }; fitCam(); addEventListener("resize", fitCam);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs);
    blocks.forEach((b, i) => { if (drag !== b) { const tgt = b.slot >= 0 ? new THREE.Vector3(slots[b.slot].x, 1.1, SLOT_Z) : b.home; b.g.position.lerp(tgt, Math.min(1, dt * 9)); } b.g.rotation.y = i === sel && drag !== b && !locked ? Math.sin(clock * 4) * 0.25 : 0; b.lab.position.set(b.g.position.x, b.g.position.y + 2.5, b.g.position.z); const dc = camera.position.distanceTo(b.lab.position), k = Math.max(0.5, Math.min(1, dc / 15)); b.lab.scale.set(b.lab.userData.base[0] * k, b.lab.userData.base[1] * k, 1); });
    st.sun.position.set(8, 24, 12); st.sun.target.position.set(0, 0, 0); st.tickDecor(dt, clock);
  }
  function frame(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  const api = { tick, stats: sh.stats, st, get blocks() { return blocks; }, get slots() { return slots; }, place: placeAt, check, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;

  function listFallback() { // no WebGL: numbered up/down list
    let i = 0; const box = sh.ui("padding:18px;max-width:640px;margin:0 auto;");
    const next = () => {
      if (i >= qs.length) { box.remove(); return sh.summary(); }
      const q = qs[i], items = q.items.map((t, idx) => ({ t, idx })).sort(() => Math.random() - 0.5); sh.qbox.textContent = `${i + 1}/${qs.length}`;
      const draw = () => { box.innerHTML = `<p style="font-weight:700">${L("Put these in the correct order", "Pon esto en el orden correcto")}${q.topic ? ": " + q.topic : ""}</p>` + items.map((it, k) => `<div style="display:flex;gap:6px;margin:6px 0"><b style="min-width:24px">${k + 1}.</b><span style="flex:1">${it.t}</span><button data-u="${k}" style="min-width:44px;min-height:40px">▲</button><button data-d="${k}" style="min-width:44px;min-height:40px">▼</button></div>`).join("") + `<button id="ok" style="min-height:46px;margin-top:8px;padding:0 18px;font-weight:800">${L("Check", "Comprobar")}</button>`; box.querySelectorAll("[data-u]").forEach((b) => (b.onclick = () => { const k = +b.dataset.u; if (k > 0) { [items[k - 1], items[k]] = [items[k], items[k - 1]]; draw(); } })); box.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { const k = +b.dataset.d; if (k < items.length - 1) { [items[k + 1], items[k]] = [items[k], items[k + 1]]; draw(); } })); box.querySelector("#ok").onclick = () => { const all = items.every((it, k) => it.idx === k), correct = q.items.join(" → "); sh.grade(i, all ? 0 : -1, L("In order!", "¡En orden!"), { q: q.topic || "Order", options: [correct], answer: 0, hook: q.hook, wrongHtml: `${L("The correct order is", "El orden correcto es")}: <b>${correct}</b>` }); i++; setTimeout(next, 1800); }; };
      draw();
    };
    next(); return { stats: sh.stats, destroy() { host.innerHTML = ""; } };
  }
}
export default mountSortLine;
