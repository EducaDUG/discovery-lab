/* Discovery Lab game kit - quest-hub.js  ("Village Quests")
   Format: open hub world with NPC quests (CLAUDE.md 23 menu), built on controller.js + interact.js.
   Villagers (tinted copies of the Kenney character) each ask questions in a speech bubble. The
   answer choices are glowing labelled blocks lying around the island: walk into one to pick it up,
   carry it to the villager who asked (it is delivered automatically when you arrive).
   Right: coin burst, rising chime, combo, villager cheers. Wrong: soft bonk, the right block pulses,
   a one-line memory hook - the quest still completes (no fail state; falling returns you to the start).
   When every quest is done a beacon rises and a recap shows. Bonus only, no marks.
   Usage: const g = await mountVillageQuest(hostEl, { lang, questions:[{q,options,answer,hook}], onFinish });
   Falls back to a calm button quiz without WebGL. */
import { loadThree, loadModel, cloneModel, disposeTree } from "./assets.js?v=24";
import { sfx, muteButton } from "./audio.js?v=24";
import { createJuice } from "./juice.js?v=24";
import { createQuality } from "./quality.js?v=24";
import { createController } from "./controller.js?v=24";
import { createTriggers, createDialogue, makeBadge, tint } from "./interact.js?v=24";

const M = new URL("./models/kenney-platformer/", import.meta.url).href;
const COLORS = ["#ff5a5f", "#3ea6ff", "#ffd23f", "#7bd88f"];
const LETTERS = ["A", "B", "C", "D"];
const NPCS = [
  { name: "Mira", tint: 0xff9db5, pos: [-8, -6] },
  { name: "Tomás", tint: 0x9fd1ff, pos: [8, -6] },
  { name: "Lila", tint: 0xb6f0a0, pos: [0, -12.5] },
];

export async function mountVillageQuest(host, opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const qs = opts.questions;
  host.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:100%;aspect-ratio:16/9;min-height:340px;max-height:78vh;overflow:hidden;border-radius:16px;background:#7ec8ff;font-family:system-ui,sans-serif;color:#fff;";
  host.appendChild(wrap);
  const stats = { score: 0, correct: 0, answered: 0, missed: [], t0: Date.now() };
  const ui = (css, html = "") => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html; wrap.appendChild(d); return d; };
  const chip = "background:rgba(10,20,40,.72);border-radius:12px;padding:8px 12px;text-shadow:0 1px 3px #000;";
  const juice = createJuice({ host: wrap });
  const hud = ui("position:absolute;left:10px;top:10px;z-index:20;" + chip + "font-weight:800;font-size:15px;");
  const qbox = ui("position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:20;text-align:center;" + chip + "font-weight:700;font-size:15px;max-width:52%;");
  const toast = ui("position:absolute;left:50%;top:19%;transform:translate(-50%,0);max-width:80%;text-align:center;z-index:30;font-weight:800;font-size:19px;pointer-events:none;opacity:0;transition:opacity .25s;" + chip);
  const tools = ui("position:absolute;right:10px;top:10px;z-index:25;display:flex;gap:8px;align-items:center;");
  tools.appendChild(muteButton(es ? "es" : "en"));
  const hint = ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;" + chip + "text-align:center;max-width:94%;", L("Walk to a villager with a ! to hear the quest · walk into a block to pick it up · carry it to the villager · WASD/arrows, Space jumps, Q/E or drag turns the camera", "Camina hasta un aldeano con ! para oír la misión · camina hacia un bloque para recogerlo · llévaselo al aldeano · WASD/flechas, Espacio salta, Q/E o arrastra gira la cámara"));
  setTimeout(() => { hint.style.opacity = 0; hint.style.transition = "opacity 1s"; }, 12000);
  const dlg = createDialogue(wrap);
  let toastT = 0;
  const say = (html, color = "#fff", ms = 2600) => { toast.innerHTML = html; toast.style.color = color; toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (toast.style.opacity = 0), ms); };
  const doneCount = () => stats.answered;
  const paintHud = () => { hud.textContent = `${L("Score", "Puntos")} ${stats.score}   ×${juice.combo.multiplier}   ${L("Streak", "Racha")} ${juice.combo.streak}`; qbox.textContent = `${L("Quests", "Misiones")} ${doneCount()}/${qs.length}`; };
  paintHud();

  function summary() {
    const secs = Math.round((Date.now() - stats.t0) / 1000), acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
    const miss = stats.missed.map((m) => `<li><b>${m.q}</b><br><span style="opacity:.85">${m.hook || m.right}</span></li>`).join("");
    const card = ui("position:absolute;inset:0;background:rgba(8,16,36,.88);display:flex;align-items:center;justify-content:center;z-index:50;overflow:auto;padding:14px;",
      `<div style="max-width:560px;width:100%;text-align:center"><h2 style="margin:0 0 6px;font-size:28px">${L("The village is saved!", "¡El pueblo está salvado!")}</h2>
      <p style="margin:0 0 12px;opacity:.9">${L("Score", "Puntos")} <b>${stats.score}</b> · ${L("Accuracy", "Precisión")} <b>${acc}%</b> · ${L("Best streak", "Mejor racha")} <b>${juice.combo.best}</b> · ${secs}s</p>
      ${miss ? `<p style="margin:0 0 4px;font-weight:700">${L("Worth another look:", "Vale la pena repasar:")}</p><ul style="text-align:left;margin:0 0 12px;padding-left:20px;font-size:14px">${miss}</ul>` : `<p>${L("Perfect - every villager happy!", "¡Perfecto: todos los aldeanos felices!")}</p>`}
      <p style="font-size:12px;opacity:.7;margin:0 0 10px">${L("Bonus round - it adds no marks.", "Ronda extra: no suma notas.")}</p>
      <button id="gk-replay" style="min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#ffd23f;color:#3a2a00;font-weight:800;cursor:pointer">${L("Play again", "Jugar otra vez")}</button></div>`);
    card.querySelector("#gk-replay").onclick = () => { api.destroy(); (opts.replay || (() => mountVillageQuest(host, opts)))(); };
    opts.onFinish && opts.onFinish({ score: stats.score, correct: stats.correct, answered: stats.answered, accuracy: acc, bestStreak: juice.combo.best, seconds: secs });
  }

  let THREE;
  try { THREE = await loadThree(); const t = document.createElement("canvas"); if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw 0; } catch { return fallbackQuiz(); }
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return fallbackQuiz(); }
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const scene = new THREE.Scene();
  const sky = (() => { const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#4a90ff"); gr.addColorStop(0.6, "#a9dcff"); gr.addColorStop(1, "#ffe9b8"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; return tx; })();
  scene.background = sky; scene.fog = new THREE.Fog(0xc4e6ff, 34, 100);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b8a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(14, 26, 10); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 }); sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  const quality = createQuality(); quality.apply(renderer, { lights: [sun] });

  const [mChar, mIsland, mBrick, mCoin, mFlag, mCloud, mGrass] = await Promise.all(
    ["character", "platform-grass-large-round", "brick", "coin", "flag", "cloud", "grass"].map((n) => loadModel(M + n + ".glb")));
  function fit(model, width) {
    const src = cloneModel(model).root, box = new THREE.Box3().setFromObject(src), size = box.getSize(new THREE.Vector3());
    const k = width / Math.max(size.x, size.z), g = new THREE.Group(); src.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(src); src.position.set(-(b2.min.x + b2.max.x) / 2, -b2.max.y, -(b2.min.z + b2.max.z) / 2); g.add(src); return g;
  }
  function label(letter, text, color) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "rgba(10,20,40,.85)"; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 240, 28) : g.rect(8, 8, 496, 240); g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(64, 128, 42, 0, 7); g.fill(); g.fillStyle = "#10203a"; g.font = "800 56px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 64, 132);
    g.fillStyle = "#fff"; g.font = "700 34px system-ui"; g.textAlign = "left";
    const words = text.split(" "), lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > 380 && cur) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur);
    const ls = lines.slice(0, 3), y0 = 128 - (ls.length - 1) * 21; ls.forEach((ln, i) => g.fillText(ln, 122, y0 + i * 42));
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(2.8, 1.4, 1); sp.userData.base = [2.8, 1.4]; sp.renderOrder = 10; return sp;
  }

  const island = fit(mIsland, 30); scene.add(island);
  const ground = { cx: 0, cz: -4, hw: 11.5, hd: 14, top: 0, kind: "ground" };
  island.position.set(0, 0, -4);
  for (let i = 0; i < 40; i++) { const gr = cloneModel(mGrass).root; gr.scale.setScalar(1.3 + Math.random()); const a = Math.random() * 6.28, r = 3 + Math.random() * 9; gr.position.set(Math.cos(a) * r, 0, -4 + Math.sin(a) * r * 1.1); scene.add(gr); }
  const decor = [];
  for (let i = 0; i < 24; i++) { const c = cloneModel(mCloud).root; c.scale.setScalar(2 + Math.random() * 3); c.position.set((Math.random() - 0.5) * 80, -6 + Math.random() * 14, -Math.random() * 60 + 10); scene.add(c); decor.push({ o: c, drift: 0.12 + Math.random() * 0.3, x0: c.position.x }); }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: new THREE.Color("#2b8fd6").convertSRGBToLinear(), roughness: 0.3 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -14; scene.add(sea);
  const beacon = cloneModel(mFlag).root; beacon.scale.setScalar(0.01); beacon.position.set(0, 0, -4); scene.add(beacon);

  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.15); scene.add(hero.root); hero.play("idle");
  const ctl = createController({ THREE, camera, canvas: renderer.domElement, host: wrap, character: hero, colliders: [ground], opts: { killY: -12, camDist: 8.5, camHeight: 5 } });
  ctl.respawn(0, 0.01, 4); ctl.snapCamera();
  const triggers = createTriggers();

  // villagers
  const npcs = NPCS.map((def, i) => {
    const ch = cloneModel(mChar); tint(ch.root, def.tint); ch.root.scale.setScalar(1.25); ch.root.position.set(def.pos[0], 0, def.pos[1]); scene.add(ch.root); ch.play("idle");
    const badge = makeBadge(THREE, "!"); badge.position.set(def.pos[0], 3.3, def.pos[1]); scene.add(badge);
    return { ...def, i, ch, badge, qIdx: qs.map((_, k) => k).filter((k) => k % NPCS.length === i), step: 0, items: [], cheer: 0 };
  }).filter((n) => n.qIdx.length);
  const active = (n) => n.step < n.qIdx.length;

  function spawnItems(n) {
    n.items.forEach((it) => { scene.remove(it.o); scene.remove(it.lab); }); n.items = [];
    if (!active(n)) return;
    const qi = n.qIdx[n.step], q = qs[qi], cnt = q.options.length;
    const dir = new THREE.Vector2(0 - n.pos[0], 2 - n.pos[1]).normalize(), perp = new THREE.Vector2(-dir.y, dir.x);
    const cx = n.pos[0] + dir.x * 5.6, cz = n.pos[1] + dir.y * 5.6;
    q.options.forEach((txt, k) => {
      const off = (k - (cnt - 1) / 2) * 3.4, x = cx + perp.x * off, z = cz + perp.y * off;
      const g = fit(mBrick, 1.5); g.position.set(x, 0.75, z); scene.add(g);
      const lab = label(LETTERS[k], txt, COLORS[k]); lab.position.set(x, 2.5, z); scene.add(lab);
      n.items.push({ o: g, lab, k, qi, hx: x, hz: z, taken: false, glow: 0 });
    });
  }
  npcs.forEach((n) => { const z = triggers.add({ x: n.pos[0], z: n.pos[1], r: 7.5, npc: n, onEnter: () => showQuest(n), onExit: () => { if (near === n) { near = null; dlg.hide(); } } }); n.zone = z; spawnItems(n); });

  let near = null, carry = null, cool = 0, pickCool = 0, finished = false;
  function showQuest(n) { if (!active(n)) return; near = n; hint.style.opacity = 0; const q = qs[n.qIdx[n.step]]; dlg.show({ name: n.name, color: "#" + n.tint.toString(16).padStart(6, "0"), text: q.q, hint: carry ? L("Bring me the block you are carrying!", "¡Tráeme el bloque que llevas!") : L("Find the right block and bring it to me.", "Busca el bloque correcto y tráemelo.") }); }

  function deliver(n) {
    const it = carry; carry = null; cool = 1.2;
    const qi = n.qIdx[n.step], q = qs[qi];
    if (it.qi !== qi) { sfx.play("wrong"); say(L(`That block is for another villager, ${n.name} asked something else.`, `Ese bloque es para otro aldeano, ${n.name} preguntó otra cosa.`), "#ffd9a8", 2200); it.taken = false; it.o.position.set(it.hx, 0.75, it.hz); it.o.visible = true; return; }
    stats.answered++; const right = it.k === q.answer;
    if (right) {
      const c = juice.combo.hit(); stats.correct++; stats.score += 100 * c.multiplier;
      juice.burst(wrap.clientWidth / 2, wrap.clientHeight * 0.55, "#7bd88f", 16, quality.settings.particles); juice.fovPunch(5); juice.pop("+" + 100 * c.multiplier, wrap.clientWidth / 2, wrap.clientHeight * 0.5, "#7CFC9A");
      say(L("Thank you!", "¡Gracias!") + (q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : ""), "#9dffb0");
      for (let i = 0; i < 6; i++) { const cn = cloneModel(mCoin).root; cn.scale.setScalar(0.7); cn.position.set(n.pos[0], 2, n.pos[1]); scene.add(cn); decor.push({ o: cn, fly: { vx: (Math.random() - .5) * 6, vy: 6 + Math.random() * 4, vz: (Math.random() - .5) * 6, life: 1.1 } }); }
      n.cheer = 1.2; n.ch.play("jump");
    } else {
      juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); juice.shake(0.14, 220);
      const rk = n.items.find((x) => x.k === q.answer); if (rk) rk.glow = 3;
      say(`${L("Not quite - the answer is", "Casi - la respuesta es")} <b>${LETTERS[q.answer]}: ${q.options[q.answer]}</b>` + (q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : ""), "#ffd9a8", 4200);
    }
    scene.remove(it.o); scene.remove(it.lab); dlg.hide(); near = null; paintHud();
    n.step++; n.badge.visible = active(n);
    setTimeout(() => { if (!alive) return; spawnItems(n); if (active(n) && n.zone.inside) showQuest(n); checkFinish(); }, right ? 900 : 2600);
    n.items.forEach((x) => { if (x !== it) { scene.remove(x.o); scene.remove(x.lab); } });
    if (!npcs.some(active)) checkFinish(true);
  }
  function checkFinish(now) {
    if (finished || npcs.some(active)) return;
    finished = true; sfx.play("win"); juice.fovPunch(8, 600); say(L("Every quest done - the beacon rises!", "¡Todas las misiones hechas: sube la baliza!"), "#ffd23f", 2400);
    beacon.userData.rise = 0; setTimeout(() => alive && summary(), 2600);
  }

  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 72 : 58; camera.updateProjectionMatrix(); }
  size(); const ro = new ResizeObserver(size); ro.observe(wrap);
  ctl.on.fall = () => { sfx.play("whoosh"); ctl.respawn(0, 0.01, 4); say(L("Back to the village square!", "¡De vuelta a la plaza!"), "#fff", 1400); };
  ctl.on.jump = () => sfx.play("click");

  let last = performance.now(), raf = 0, alive = true, clock = 0;
  function tick(dtMs) {
    const dt = dtMs / 1000; clock += dt; cool = Math.max(0, cool - dt); pickCool = Math.max(0, pickCool - dt);
    quality.frame(dtMs); ctl.update(dt); triggers.update(ctl.pos);
    sun.position.set(ctl.pos.x + 14, 26, ctl.pos.z + 10); sun.target.position.copy(ctl.pos);
    for (const n of npcs) {
      const dx = ctl.pos.x - n.pos[0], dz = ctl.pos.z - n.pos[1];
      if (Math.hypot(dx, dz) < 9) n.ch.root.rotation.y += (Math.atan2(dx, dz) - n.ch.root.rotation.y) * Math.min(1, dt * 6);
      n.ch.update(dt); if (n.cheer > 0) { n.cheer -= dt; if (n.cheer <= 0) n.ch.play("idle"); }
      n.badge.position.y = 3.3 + Math.sin(clock * 3 + n.i) * 0.15;
      for (const it of n.items) {
        if (!it.taken) {
          it.lab.visible = Math.hypot(ctl.pos.x - it.hx, ctl.pos.z - it.hz) < 9; { const dc = camera.position.distanceTo(it.lab.position), k = Math.max(0.35, Math.min(1, dc / 9)); it.lab.scale.set(it.lab.userData.base[0] * k, it.lab.userData.base[1] * k, 1); }
          it.o.position.y = 0.75 + Math.sin(clock * 2 + it.k) * 0.12; it.o.rotation.y += dt * 0.8; it.lab.position.y = 2.5 + Math.sin(clock * 2 + it.k) * 0.12;
          if (it.glow > 0) { it.glow -= dt; it.o.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * 0.25); } else it.o.scale.setScalar(1);
          if (cool <= 0 && pickCool <= 0 && carry !== it && Math.hypot(ctl.pos.x - it.hx, ctl.pos.z - it.hz) < 1.2) { if (carry) { carry.taken = false; carry.o.position.set(carry.hx, 0.75, carry.hz); carry.lab.visible = true; } carry = it; pickCool = 0.8; it.taken = true; sfx.play("pickup"); juice.pop(L("Picked up! (touch another block to swap)", "¡Recogido! (toca otro bloque para cambiar)"), wrap.clientWidth / 2, wrap.clientHeight * 0.45, "#ffd23f"); if (near) showQuest(near); }
        }
      }
    }
    if (carry) {
      carry.o.position.set(ctl.pos.x, ctl.pos.y + 2.2 + Math.sin(clock * 5) * 0.08, ctl.pos.z); carry.o.rotation.y += dt * 2; carry.lab.position.set(ctl.pos.x, ctl.pos.y + 3.6, ctl.pos.z);
      for (const n of npcs) if (active(n) && cool <= 0 && Math.hypot(ctl.pos.x - n.pos[0], ctl.pos.z - n.pos[1]) < 2.6) { deliver(n); break; }
    }
    for (let i = decor.length - 1; i >= 0; i--) { const d = decor[i]; if (d.drift) d.o.position.x = d.x0 + Math.sin(clock * d.drift) * 4; if (d.fly) { d.fly.life -= dt; d.fly.vy -= 18 * dt; d.o.position.x += d.fly.vx * dt; d.o.position.y += d.fly.vy * dt; d.o.position.z += d.fly.vz * dt; d.o.rotation.y += dt * 8; if (d.fly.life <= 0) { scene.remove(d.o); decor.splice(i, 1); } } }
    if (beacon.userData.rise !== undefined) { beacon.userData.rise = Math.min(1, beacon.userData.rise + dt * 0.8); beacon.scale.setScalar(0.01 + beacon.userData.rise * 3.2); beacon.rotation.y += dt; }
  }
  function frame(now) {
    if (!alive) return;
    const dtMs = now - last; last = now; tick(dtMs);
    juice.beforeRender(dtMs); renderer.render(scene, camera); juice.afterRender();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const api = { tick, stats, ctl, scene, camera, quality, npcs, destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); disposeTree(scene); renderer.dispose(); host.innerHTML = ""; } };
  return api;

  function fallbackQuiz() {
    wrap.style.aspectRatio = "auto"; wrap.style.background = "#14223f"; let i = 0;
    const box = ui("padding:18px;max-width:640px;margin:0 auto;");
    const next = () => {
      if (i >= qs.length) { box.remove(); return summary(); }
      const q = qs[i];
      box.innerHTML = `<p style="font-size:18px;font-weight:700">${q.q}</p>` + q.options.map((o, k) => `<button data-k="${k}" style="display:block;width:100%;min-height:48px;margin:8px 0;border-radius:10px;border:2px solid ${COLORS[k]};background:#0b1530;color:#fff;font-weight:700;text-align:left;padding:0 12px;cursor:pointer">${LETTERS[k]}. ${o}</button>`).join("");
      box.querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const right = +b.dataset.k === q.answer; stats.answered++;
        if (right) { stats.correct++; stats.score += 100 * juice.combo.hit().multiplier; } else { juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); }
        paintHud(); say(right ? L("Thank you!", "¡Gracias!") : `${L("The answer is", "La respuesta es")} ${LETTERS[q.answer]}${q.hook ? " - " + q.hook : ""}`, right ? "#9dffb0" : "#ffd9a8", 2200); i++; setTimeout(next, 1500);
      }));
    };
    next(); return { stats, destroy() { host.innerHTML = ""; } };
  }
}
export default mountVillageQuest;
