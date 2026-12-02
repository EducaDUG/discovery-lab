/* Discovery Lab game kit - lift-quiz.js  ("Elevator Express")
   Mechanic: vertical selection. A glass lift in a cut-away tower carries the hero between floors; each
   floor is one answer (letter + label on the door). Move the lift with Up/Down (arrows/W/S, the pad, or
   the floor buttons); it eases to the nearest floor. Press Enter / Space / "Open doors" to step out on
   the current floor - that is your answer. Wrong: soft bonk + right floor lights + hook. No timer, no
   fail state. Bonus only, no marks.
   Usage: await mountElevatorExpress(hostEl, { lang, questions, onFinish, stage }) */
import { createShell, stage3d, fitModel, labelSprite, COLORS, LETTERS, MODELS, loadModel, cloneModel, sfx } from "./common.js?v=24";

export async function mountElevatorExpress(host, opts) {
  const sh = createShell(host, opts, { doneTitle: { en: "Top floor reached!", es: "¡Piso más alto alcanzado!" } });
  const { L, qs } = sh; sh.onReplay = () => { api.destroy(); (opts.replay || (() => mountElevatorExpress(host, opts)))(); };
  const st = await stage3d(sh, { world: opts.world || "snow", skyTop: "#243b6b", skyMid: "#6f8fd0", skyLow: "#f3d9c2", fogColor: 0xa9b8dd, fog: [36, 100], ...(opts.stage || {}) });
  if (!st) return sh.fallbackQuiz();
  const { THREE, scene, camera } = st;
  const [mChar, mCoin, mCloud, mPlat] = await Promise.all(["character", "coin", "cloud", "platform-large"].map((n) => loadModel(MODELS + n + ".glb"))); st.clouds(mCloud, 16, [80, 22, 30], [0, 0, -14]);
  const FH = 5.2, wall = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.8 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.0 });
  const hub = new THREE.Group(); scene.add(hub);
  const car = new THREE.Group(); scene.add(car); const cbox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 4.2), glass); cbox.position.y = 2.1; car.add(cbox);
  const frame3 = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.2, 4.3), new THREE.MeshStandardMaterial({ color: 0x38425c, metalness: 0.6, roughness: 0.4 })); car.add(frame3);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.15); hero.root.position.set(0, 0.1, 0); car.add(hero.root); hero.play("idle");
  let floors = [], qi = -1, alive = true, locked = false, y = 0, ty = 0, cur = 0, clock = 0, last = performance.now(), raf = 0, n = 3;
  function build(i) {
    hub.children.slice().forEach((c) => hub.remove(c)); floors = []; locked = false; cur = 0; y = ty = 0; hero.play("idle");
    const q = qs[i]; n = q.options.length;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.2, FH * n + 1, 0.4), wall); shaft.position.set(0, (FH * n) / 2 - 0.5, -2.8); hub.add(shaft);
    for (let k = 0; k < n; k++) {
      const fy = k * FH, slab = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 6), wall); slab.position.set(2.6, fy - 0.25, 0); slab.receiveShadow = true; hub.add(slab);
      const room = new THREE.Mesh(new THREE.BoxGeometry(0.4, FH - 0.6, 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), roughness: 0.6 })); room.position.set(9.5, fy + (FH - 0.6) / 2, 0); hub.add(room);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 2.4), new THREE.MeshStandardMaterial({ color: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissive: new THREE.Color(COLORS[k]).convertSRGBToLinear(), emissiveIntensity: 0.4 })); door.position.set(3.2, fy + 1.7, -1.6); hub.add(door);
      const lab = labelSprite(THREE, LETTERS[k], q.options[k], COLORS[k], [7.2, 3.6]); lab.position.set(5.6, fy + 2.5, 0.5); hub.add(lab);
      floors.push({ k, y: fy, door, lab, glow: 0 });
    }
    camera.position.set(4, (FH * n) / 2 + 2, 20 + n * 2.2); camera.lookAt(4, (FH * n) / 2 - 0.5, 0);
    sh.qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; sh.say(L("Ride the lift to the floor with the right answer, then open the doors!", "¡Sube el ascensor al piso con la respuesta correcta y abre las puertas!"), "#fff", 4000);
  }
  function open() {
    if (locked) return; const f = floors[cur]; locked = true; sfx.play("thud"); hero.play("walk"); f.out = 0;
    const res = sh.grade(qi, f.k, L("Doors open!", "¡Puertas abiertas!")); if (res.right) st.coinBurst(mCoin, new THREE.Vector3(6, f.y + 2, 0));
    floors.forEach((x) => { x.glow = 3.5; x.good = x.k === qs[qi].answer; });
    setTimeout(() => { if (!alive) return; if (qi + 1 >= qs.length) { sfx.play("win"); sh.say(L("Top floor reached!", "¡Piso más alto!"), "#ffd23f", 1500); setTimeout(() => alive && sh.summary(), 1500); } else { qi++; build(qi); } }, res.right ? 2300 : 4300);
  }
  const go = (d) => { if (locked) return; cur = Math.max(0, Math.min(n - 1, cur + d)); ty = cur * FH; sfx.play("click"); };
  const kd = (e) => { if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.code === "ArrowUp" || e.code === "KeyW") { go(1); e.preventDefault(); } else if (e.code === "ArrowDown" || e.code === "KeyS") { go(-1); e.preventDefault(); } else if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); open(); } };
  addEventListener("keydown", kd);
  const mk = (txt, css, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.style.cssText = "position:absolute;z-index:25;min-height:48px;min-width:56px;border-radius:12px;border:2px solid #fff;background:rgba(10,20,40,.7);color:#fff;font:800 16px system-ui;cursor:pointer;padding:0 12px;" + css; b.onclick = fn; sh.wrap.appendChild(b); };
  mk("▲ " + L("Up", "Subir"), "left:12px;bottom:68px;", () => go(1)); mk("▼ " + L("Down", "Bajar"), "left:12px;bottom:12px;", () => go(-1));
  mk(L("Open doors (Enter)", "Abrir puertas (Enter)"), "right:12px;bottom:12px;background:#ffd23f;color:#3a2a00;", open);
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; st.quality.frame(dtMs); hero.update(dt);
    y += (ty - y) * Math.min(1, dt * 4); car.position.set(0, y, 0);
    floors.forEach((f) => { const dc = camera.position.distanceTo(f.lab.position), k = Math.max(0.5, Math.min(1, dc / 24)); f.lab.scale.set(f.lab.userData.base[0] * k, f.lab.userData.base[1] * k, 1); if (f.glow > 0) { f.glow -= dt; f.door.material.emissiveIntensity = 0.4 + Math.abs(Math.sin(clock * 8)) * (f.good ? 1.6 : 0.2); } if (f.out !== undefined) { f.out += dt; hero.root.position.x = Math.min(6.2, f.out * 3); } });
    if (!locked) hero.root.position.x = 0;
    floors.forEach((f) => { if (f === floors[cur]) f.door.position.z = -1.6 + Math.sin(clock * 3) * 0.05; });
    st.sun.position.set(10, 28 + n * 4, 16); st.sun.target.position.set(0, n * 2.5, 0); st.tickDecor(dt, clock);
  }
  function frameL(now) { if (!alive) return; const d = now - last; last = now; tick(d * sh.pace()); st.render(d); raf = requestAnimationFrame(frameL); }
  qi = 0; build(0); raf = requestAnimationFrame(frameL);
  const api = { tick, stats: sh.stats, st, go, open, get floors() { return floors; }, get cur() { return cur; }, destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); st.dispose(); host.innerHTML = ""; } };
  return api;
}
export default mountElevatorExpress;
