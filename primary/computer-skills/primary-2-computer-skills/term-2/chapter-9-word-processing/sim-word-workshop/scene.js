/* 3D desk: monitor with the live document, typewriter, clipboard, cabinet, cloud, people.
   Reads data only; the lab works without it. */
export function createScene(view, { lang }) {
  const L = (en, es) => lang === "es" ? es : en;
  const noop = { station() {}, update() {}, key() {}, clip() {}, paste() {}, fly() {}, person() {}, shake() {}, celebrate() {} };
  const T = window.THREE;
  let renderer;
  try { if (!T) throw 0; renderer = new T.WebGLRenderer({ antialias: true }); }
  catch (e) { const n = document.createElement("div"); n.className = "ww-nogl"; n.textContent = L("3D view unavailable on this device. All the tasks still work.", "La vista 3D no está disponible. Todas las tareas funcionan."); view.append(n); return noop; }
  const still = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputEncoding = T.sRGBEncoding;
  view.prepend(renderer.domElement);
  renderer.domElement.setAttribute("aria-label", L("3D writing desk. Drag to look around; arrow keys also turn the view.", "Escritorio 3D. Arrastra para mirar; las flechas también giran la vista."));
  renderer.domElement.tabIndex = 0;

  const scene = new T.Scene();
  scene.background = new T.Color(0x0b1226).convertSRGBToLinear();
  scene.fog = new T.Fog(scene.background, 20, 46);
  const cam = new T.PerspectiveCamera(42, 1.6, .1, 100);
  const col = hex => new T.Color(hex).convertSRGBToLinear();
  const mat = (hex, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: .55, metalness: .05 }, o));
  scene.add(new T.HemisphereLight(0xbfd4ff, 0x2a1d12, .75));
  const sun = new T.DirectionalLight(0xfff0d8, 1.1); sun.position.set(5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); sun.shadow.bias = -.0004; scene.add(sun);
  const lampL = new T.PointLight(0x5fd8ff, .7, 14); lampL.position.set(-6, 3.5, 2); scene.add(lampL);
  const lampR = new T.PointLight(0xff8ad0, .6, 14); lampR.position.set(6, 3.5, 1); scene.add(lampR);

  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { x, w, h }; return t; };
  const wood = tex(512, 512, (x, w, h) => { x.fillStyle = "#8a5a34"; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? "50,28,12" : "190,135,80"},${.08 + Math.random() * .2})`; x.lineWidth = 1 + Math.random() * 3; const y = Math.random() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + Math.random() * 14 - 7, w * .6, y + Math.random() * 14 - 7, w, y); x.stroke(); } });

  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (p, w, h, d, m, x, y, z) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z);
  const grp = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); scene.add(g); return g; };

  box(scene, 18, .5, 8, new T.MeshStandardMaterial({ map: wood, roughness: .45 }), 0, -.25, 0);
  const floor = add(scene, new T.PlaneGeometry(80, 80), mat(0x111a30, { roughness: .9 }), 0, -4, 0); floor.rotation.x = -Math.PI / 2;

  /* monitor */
  const mon = grp(0, 0, -1.4);
  box(mon, 2, .12, 1.1, mat(0x20242e, { metalness: .7, roughness: .3 }), 0, .06, 0);
  box(mon, .25, 1.1, .18, mat(0x20242e, { metalness: .7 }), 0, .6, -.15);
  box(mon, 4.6, 2.9, .16, mat(0x14161d, { metalness: .6, roughness: .35 }), 0, 2.45, -.1);
  const scrT = tex(1024, 640, () => {});
  add(mon, new T.PlaneGeometry(4.4, 2.72), new T.MeshBasicMaterial({ map: scrT, toneMapped: false }), 0, 2.45, -.01).castShadow = false;
  /* keyboard + mouse */
  const kb = grp(0, .05, .9);
  box(kb, 3, .12, 1, mat(0x2b303c), 0, .03, 0);
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) keys.push(box(kb, .19, .09, .17, mat(0xe8ecf5), -1.29 + c * .234, .12, -.31 + r * .21));
  add(grp(2.1, .12, 1), new T.SphereGeometry(.22, 24, 16), mat(0x2b303c, { roughness: .25 })).scale.set(1, .55, 1.4);

  /* typewriter */
  const tw = grp(-6, 0, .2);
  box(tw, 2.2, .55, 1.5, mat(0x9c2f2a, { roughness: .25, metalness: .4 }), 0, .3, 0);
  box(tw, 2.4, .22, .3, mat(0x22242c, { metalness: .8, roughness: .25 }), 0, .72, -.45);
  const paperT = tex(512, 640, () => {});
  const paper = add(tw, new T.PlaneGeometry(1.5, 1.9), new T.MeshStandardMaterial({ map: paperT, side: T.DoubleSide, roughness: .9 }), 0, 1.7, -.5); paper.rotation.x = -.14;
  const twKeys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) twKeys.push(add(tw, new T.CylinderGeometry(.085, .085, .07, 18), mat(0xf1ead8), -.8 + c * .2 + r * .03, .62 - r * .06, .22 + r * .2));

  /* clipboard */
  const cb = grp(3.7, 0, .2); cb.rotation.y = -.35;
  box(cb, 1.7, 2.2, .1, mat(0x6b4a2b), 0, 1.15, 0);
  box(cb, .7, .2, .18, mat(0xc7ccd6, { metalness: .9, roughness: .2 }), 0, 2.27, .02);
  const clipT = tex(384, 512, () => {});
  add(cb, new T.PlaneGeometry(1.5, 1.95), new T.MeshStandardMaterial({ map: clipT, roughness: .9 }), 0, 1.1, .062);

  /* cabinet + cloud */
  const cab = grp(5.9, 0, -.6);
  box(cab, 1.6, 2.4, 1.3, mat(0x2f6f62, { metalness: .5, roughness: .35 }), 0, 1.2, 0);
  const drawers = [0, 1, 2].map(i => { const g = box(cab, 1.4, .68, .08, mat(0x3f8d7d, { metalness: .5 }), 0, .45 + i * .74, .68); box(g, .5, .09, .09, mat(0xe8ecf5, { metalness: .9, roughness: .2 }), 0, 0, .08); return g; });
  const cloud = grp(5.4, 4.3, -1);
  const cm = mat(0xeaf4ff, { roughness: .95, emissive: col(0x27466b) });
  [[0, 0, .75], [-.7, -.15, .5], [.72, -.1, .55], [.25, .35, .5], [-.3, .28, .45]].forEach(([x, y, r]) => add(cloud, new T.SphereGeometry(r, 24, 18), cm, x, y, 0));

  /* people for sharing */
  const names = { teacher: L("Teacher", "Profesora"), partner: "Sam", family: L("Grandparent", "Abuelo"), stranger: L("Stranger", "Desconocido") };
  const lvl = { view: L("Viewer", "Lector"), edit: L("Editor", "Editor"), none: L("No access", "Sin acceso") };
  const people = {};
  Object.keys(names).forEach((k, i) => {
    const g = grp(-3.6 + i * 2.4, 0, 2.6);
    const body = mat([0x8b6cff, 0x2fb7a0, 0xe79a3c, 0x6b7280][i]);
    add(g, new T.CylinderGeometry(.28, .42, .9, 24), body, 0, .45, 0);
    add(g, new T.SphereGeometry(.3, 24, 18), mat(0xf0c29a), 0, 1.2, 0);
    const ring = add(g, new T.TorusGeometry(.55, .05, 10, 40), mat(0x55607a, { emissive: col(0x000000) }), 0, .05, 0); ring.rotation.x = Math.PI / 2;
    const t = tex(384, 160, () => {}); const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true })); sp.scale.set(1.7, .7, 1); sp.position.y = 2; g.add(sp);
    people[k] = { g, ring, t, hop: 0 }; g.visible = false;
  });

  /* dust */
  const N = 260, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 22 - 11; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = Math.random() * 12 - 7; }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ color: 0x8fc4ff, size: .045, transparent: true, opacity: .6, depthWrite: false })); scene.add(dust);

  const bits = [], fliers = [];
  function burst(at, hex, n = 34) {
    for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.PlaneGeometry(.11, .11), new T.MeshBasicMaterial({ color: col(hex || [0xffd166, 0x35d0ff, 0x2bf0a0, 0xff7ab6][i % 4]), side: T.DoubleSide, transparent: true })); m.position.copy(at); m.userData = { v: new T.Vector3(Math.random() * 3 - 1.5, Math.random() * 3 + 1, Math.random() * 3 - 1.5), t: 1.4 }; scene.add(m); bits.push(m); }
  }
  function fly(from, to, hex) {
    const m = add(scene, new T.BoxGeometry(.45, .6, .04), mat(hex || 0xffffff, { emissive: col(0x222a44) }), from.x, from.y, from.z);
    fliers.push({ m, from: from.clone(), to: to.clone(), t: 0 });
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);

  function wrap(x, text, left, top, width, lh, max) {
    let y = top;
    for (const line of String(text).split("\n")) {
      let cur = "";
      for (const w of line.split(" ")) { const t = cur ? cur + " " + w : w; if (cur && x.measureText(t).width > width) { x.fillText(cur, left, y, width); y += lh; cur = w; } else cur = t; }
      x.fillText(cur, left, y, width); y += lh; if (y > max) break;
    }
  }
  let data = {};
  function drawScreen() {
    const { x, w, h } = scrT.userData;
    x.fillStyle = "#dfe5f0"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#2457c5"; x.fillRect(0, 0, w, 56); x.fillStyle = "#fff"; x.font = "bold 28px system-ui"; x.textBaseline = "middle";
    x.fillText((data.saves?.name || L("Untitled document", "Documento sin título")) + (data.saves?.type ? "." + data.saves.type : ""), 22, 29, 700);
    x.fillStyle = "#c3cde0"; for (let i = 0; i < 12; i++) x.fillRect(22 + i * 56, 68, 42, 30);
    x.fillStyle = "#fff"; x.fillRect(150, 112, 724, h - 112);
    x.textBaseline = "alphabetic"; x.fillStyle = "#1d2333";
    const [title, ...rest] = String(data.doc || "").split("\n");
    x.font = "bold 46px Georgia"; x.fillText(title || "", 190, 180, 640);
    x.font = "31px Georgia"; wrap(x, rest.join("\n"), 190, 240, 640, 46, h - 20);
    scrT.needsUpdate = true;
  }
  function drawPaper(text) {
    const { x, w, h } = paperT.userData; x.fillStyle = "#f6efdc"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#2b2420"; x.font = "bold 42px Courier New"; wrap(x, text || "", 40, 100, w - 80, 56, h); paperT.needsUpdate = true;
  }
  function drawClip(text) {
    const { x, w, h } = clipT.userData; x.fillStyle = "#fbfaf4"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#8a6d3b"; x.font = "bold 34px system-ui"; x.fillText(L("CLIPBOARD", "PORTAPAPELES"), 26, 56, w - 52);
    x.fillStyle = "#1d2333"; x.font = "32px Georgia"; wrap(x, text || L("(empty)", "(vacío)"), 26, 120, w - 52, 44, h - 20); clipT.needsUpdate = true;
  }
  function drawPeople(share = {}) {
    for (const [k, o] of Object.entries(people)) {
      const { x, w, h } = o.t.userData; x.clearRect(0, 0, w, h); x.fillStyle = "rgba(10,18,38,.9)"; x.fillRect(0, 0, w, h);
      x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "bold 52px system-ui"; x.fillText(names[k], w / 2, 66, w - 16);
      x.fillStyle = "#9fd8ff"; x.font = "44px system-ui"; x.fillText(share[k] ? lvl[share[k]] : "?", w / 2, 130, w - 16); o.t.needsUpdate = true;
      o.ring.material.emissive.copy(col(share[k] === "edit" ? 0x2bf0a0 : share[k] === "view" ? 0x35d0ff : share[k] === "none" ? 0xff5468 : 0x000000));
    }
  }

  const SHOTS = { machine: [-5.9, 1.3, 0, 8], edit: [1, 1.7, -.4, 9.2], save: [4.3, 2.3, -.6, 9.6], share: [0, 1.2, 1.6, 10.4], access: [0, 2.2, -1.2, 7.2] };
  let goal = SHOTS.edit, cur = goal.slice(), yaw = 0, pitch = .3, shakeT = 0, drag = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e => { if (!drag) return; yaw = Math.max(-1, Math.min(1, yaw - (e.clientX - drag[0]) * .006)); pitch = Math.max(.08, Math.min(1, pitch + (e.clientY - drag[1]) * .004)); drag = [e.clientX, e.clientY]; });
  el.addEventListener("pointerup", () => drag = null); el.addEventListener("pointercancel", () => drag = null);
  el.addEventListener("keydown", e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { e.preventDefault(); yaw += k[0]; pitch = Math.max(.08, Math.min(1, pitch + k[1])); } });

  let w = 0, hh = 0, last = performance.now(), T0 = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; T0 += dt;
    if (view.clientWidth !== w || view.clientHeight !== hh) { w = view.clientWidth; hh = view.clientHeight; renderer.setSize(w, hh); cam.aspect = w / Math.max(1, hh); cam.updateProjectionMatrix(); }
    const k = still() ? 1 : 1 - Math.pow(.02, dt);
    cur = cur.map((v, i) => v + (goal[i] - v) * k);
    const dist = cur[3] * (cam.aspect < 1.3 ? 1.3 / cam.aspect : 1), a = yaw + (still() || drag ? 0 : Math.sin(T0 * .25) * .07);
    cam.position.set(cur[0] + Math.sin(a) * Math.cos(pitch) * dist, cur[1] + Math.sin(pitch) * dist, cur[2] + Math.cos(a) * Math.cos(pitch) * dist);
    if (shakeT > 0) { shakeT -= dt; if (!still()) cam.position.x += Math.sin(shakeT * 70) * shakeT * .25; }
    cam.lookAt(cur[0], cur[1], cur[2]);
    if (!still()) {
      dust.rotation.y += dt * .02; cloud.position.y = 4.3 + Math.sin(T0 * 1.1) * .15;
      Object.values(people).forEach((o, i) => { o.hop = Math.max(0, o.hop - dt); o.g.position.y = Math.sin(T0 * 2 + i) * .03 + Math.abs(Math.sin(o.hop * 9)) * o.hop * .6; });
    }
    [...keys, ...twKeys].forEach(m => { if (m.userData.down) { m.userData.down -= dt; m.position.y = m.userData.y - (m.userData.down > 0 ? .05 : 0); if (m.userData.down <= 0) m.userData.down = 0; } });
    drawers.forEach(d => { d.userData.open = Math.max(0, (d.userData.open || 0) - dt); d.position.z = .68 + Math.min(.5, d.userData.open * .8); });
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.userData.t -= dt; b.userData.v.y -= 4 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += dt * 6; b.material.opacity = Math.min(1, b.userData.t); if (b.userData.t <= 0) { scene.remove(b); b.geometry.dispose(); b.material.dispose(); bits.splice(i, 1); } }
    for (let i = fliers.length - 1; i >= 0; i--) { const f = fliers[i]; f.t += dt / 1.1; const t = Math.min(1, f.t); f.m.position.lerpVectors(f.from, f.to, t); f.m.position.y += Math.sin(t * Math.PI) * 1.6; f.m.rotation.y += dt * 7; if (t >= 1) { burst(f.to, 0x2bf0a0, 18); scene.remove(f.m); fliers.splice(i, 1); } }
    renderer.render(scene, cam);
  }
  const press = list => { const m = list[Math.floor(Math.random() * list.length)]; if (!m.userData.down) m.userData.y = m.position.y; m.userData.down = .12; };
  requestAnimationFrame(frame);
  drawPaper(""); drawClip(""); drawPeople();

  return {
    station(k) { goal = SHOTS[k] || SHOTS.edit; yaw = 0; pitch = k === "share" ? .42 : .26; Object.values(people).forEach(o => o.g.visible = k === "share"); },
    update(d) { data = d; drawScreen(); drawClip(d.clip); drawPeople(d.share); },
    key(text) { if (goal === SHOTS.machine) { drawPaper(text); press(twKeys); } else press(keys); },
    clip(t) { drawClip(t); fly(V(0, 2.4, -1.2), V(3.7, 1.4, .5), 0xffe29a); },
    paste() { fly(V(3.7, 1.4, .5), V(0, 2.4, -1.2), 0xffe29a); },
    fly(where) { fly(V(0, 2.4, -1.2), where === "cloud" ? V(5.4, 4.2, -.8) : V(5.9, 1.2, .4)); if (where !== "cloud") drawers[1].userData.open = 1.8; },
    person(k) { if (people[k]) people[k].hop = .9; },
    shake() { shakeT = .45; },
    celebrate() { burst(V(cur[0], cur[1] + 1.4, cur[2] + .6)); },
  };
}
