/* 3D print studio: a big live page on an easel, a printing press, letter blocks, lamp. Draws only. */
export function createScene(view, { lang }) {
  const L = (en, es) => lang === "es" ? es : en;
  const noop = { station() {}, page() {}, stamp() {}, print() {}, shake() {}, celebrate() {} };
  const T = window.THREE;
  let renderer;
  try { if (!T) throw 0; renderer = new T.WebGLRenderer({ antialias: true }); }
  catch (e) { const n = document.createElement("div"); n.className = "ww-nogl"; n.textContent = L("3D view unavailable on this device. All the tasks still work.", "La vista 3D no está disponible. Todas las tareas funcionan."); view.append(n); return noop; }
  const still = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputEncoding = T.sRGBEncoding;
  view.prepend(renderer.domElement);
  const el = renderer.domElement; el.tabIndex = 0;
  el.setAttribute("aria-label", L("3D print studio. Drag to look around; arrow keys also turn the view.", "Estudio de imprenta 3D. Arrastra para mirar; las flechas también giran."));

  const col = hex => new T.Color(hex).convertSRGBToLinear();
  const mat = (hex, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: .55, metalness: .05 }, o));
  const scene = new T.Scene(); scene.background = col(0x2a1c33); scene.fog = new T.Fog(scene.background, 18, 42);
  const cam = new T.PerspectiveCamera(42, 1.6, .1, 100);
  scene.add(new T.HemisphereLight(0xffe9d6, 0x241833, .8));
  const sun = new T.DirectionalLight(0xfff2dc, 1.05); sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); sun.shadow.bias = -.0004; scene.add(sun);
  const glow = new T.PointLight(0xffc46b, .9, 14); glow.position.set(4.4, 4.2, .8); scene.add(glow);
  const cool = new T.PointLight(0x6bd6ff, .5, 14); cool.position.set(-6, 3, 2); scene.add(cool);
  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { x, c }; return t; };
  const wood = tex(512, 512, (x, w, h) => { x.fillStyle = "#c9a47a"; x.fillRect(0, 0, w, h); for (let i = 0; i < 380; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? "110,72,40" : "240,215,175"},${.1 + Math.random() * .2})`; x.lineWidth = 1 + Math.random() * 2; const y = Math.random() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + 6, w * .6, y - 6, w, y); x.stroke(); } });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (p, w, h, d, m, x, y, z) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z);
  const grp = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); scene.add(g); return g; };

  box(scene, 17, .5, 8, new T.MeshStandardMaterial({ map: wood, roughness: .5 }), 0, -.25, 0);
  const floor = add(scene, new T.PlaneGeometry(80, 80), mat(0x1d1426, { roughness: .9 }), 0, -4, 0); floor.rotation.x = -Math.PI / 2;

  /* easel + live page */
  const easel = grp(0, 0, -1.2);
  [-1.6, 1.6].forEach(x => { box(easel, .14, 4.6, .14, mat(0x6b4a2b), x, 2.2, -.45).rotation.z = x > 0 ? .08 : -.08; });
  box(easel, 4.6, .16, .5, mat(0x6b4a2b), 0, .5, 0);
  const sheet = new T.Group(); sheet.position.set(0, 2.55, 0); easel.add(sheet);
  const pageT = tex(768, 1024, () => {});
  const backing = box(sheet, 3.06, 4.06, .06, mat(0xf6f2ea), 0, 0, -.05);
  const face = add(sheet, new T.PlaneGeometry(3, 4), new T.MeshBasicMaterial({ map: pageT, toneMapped: false })); face.castShadow = false;

  /* printing press */
  const press = grp(-5.2, 0, .1);
  box(press, 2.6, .8, 2, mat(0x2f3a55, { metalness: .5, roughness: .35 }), 0, .4, 0);
  const rollers = [[-.55, 0x35d0ff], [.55, 0xff7ab6]].map(([x, c]) => { const r = add(press, new T.CylinderGeometry(.34, .34, 2.2, 28), mat(c, { roughness: .25, metalness: .3 }), x, 1.15, 0); r.rotation.x = Math.PI / 2; const band = add(r, new T.BoxGeometry(.08, 2.22, .08), mat(0xffffff), .33, 0, 0); band.castShadow = false; return r; });

  /* letter blocks */
  const letter = ch => tex(128, 128, x => { x.fillStyle = "#e8d2a6"; x.fillRect(0, 0, 128, 128); x.strokeStyle = "#8a5a34"; x.lineWidth = 8; x.strokeRect(8, 8, 112, 112); x.fillStyle = "#3b2415"; x.font = "bold 84px Georgia"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 64, 70); });
  const blocks = ["A", "a", "B", "¶", "?"].map((ch, i) => { const b = box(scene, .62, .62, .62, new T.MeshStandardMaterial({ map: letter(ch), roughness: .6 }), 3.2 + (i % 3) * .75, .31 + (i > 2 ? .62 : 0), 1.2 - (i > 2 ? .1 : 0)); b.rotation.y = -.3 + i * .17; return b; });

  /* lamp + magnifier */
  const lamp = grp(5.6, 0, -.8);
  add(lamp, new T.CylinderGeometry(.5, .6, .18, 24), mat(0x222632, { metalness: .7 }), 0, .09, 0);
  box(lamp, .12, 3.4, .12, mat(0x222632, { metalness: .7 }), 0, 1.8, 0).rotation.z = .2;
  add(lamp, new T.ConeGeometry(.75, .8, 28, 1, true), mat(0xe2554b, { side: T.DoubleSide, roughness: .3 }), -.75, 3.5, .1).rotation.z = -.5;
  add(lamp, new T.SphereGeometry(.22, 18, 14), new T.MeshBasicMaterial({ color: 0xfff1c0 }), -.85, 3.22, .1);
  const mag = grp(2.4, 2.2, .7);
  add(mag, new T.TorusGeometry(.55, .08, 14, 44), mat(0xc9ced8, { metalness: .9, roughness: .2 }));
  add(mag, new T.CircleGeometry(.52, 36), new T.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: .22, roughness: .05, side: T.DoubleSide }));
  box(mag, .13, .8, .1, mat(0x6b4a2b), .55, -.75, 0).rotation.z = .65;

  const N = 240, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 20 - 10; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = Math.random() * 11 - 6; }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ color: 0xffd9a0, size: .045, transparent: true, opacity: .55, depthWrite: false })); scene.add(dust);

  function wrap(x, text, left, top, width, lh, o = {}) {
    let y = top; const words = String(text).split(" "); const lines = []; let cur = [];
    words.forEach(w => { const t = [...cur, w].join(" "); if (cur.length && x.measureText(t).width > width - (lines.length ? 0 : o.indent || 0)) { lines.push(cur); cur = [w]; } else cur.push(w); });
    lines.push(cur);
    lines.forEach((ws, i) => {
      const ind = i ? 0 : o.indent || 0, s = ws.join(" "), w = x.measureText(s).width;
      if (o.align === "justify" && i < lines.length - 1 && ws.length > 1) { const gap = (width - ind - ws.reduce((a, b) => a + x.measureText(b).width, 0)) / (ws.length - 1); let px = left + ind; ws.forEach(v => { x.fillText(v, px, y); px += x.measureText(v).width + gap; }); }
      else x.fillText(s, o.align === "center" ? left + (width - w) / 2 : o.align === "right" ? left + width - w : left + ind, y);
      y += lh;
    });
    return y;
  }
  let model = {};
  function draw() {
    const Y = model.layout, land = Y && Y.orient === "landscape";
    const W = land ? 1024 : 768, H = land ? 768 : 1024, c = pageT.userData.c, x = pageT.userData.x;
    if (c.width !== W) { c.width = W; c.height = H; pageT.dispose(); }
    face.scale.set(land ? 4 / 3 : 1, land ? .75 : 1, 1); backing.scale.copy(face.scale);
    x.fillStyle = "#fffdf8"; x.fillRect(0, 0, W, H); x.fillStyle = "#1d2333"; x.textBaseline = "alphabetic";
    const serif = "Georgia, 'Times New Roman', serif";
    if (model.blocks) {
      let y = 120;
      model.blocks.forEach((b, i) => {
        const px = Math.round(b.size * 2.6); x.font = `${b.i ? "italic " : ""}${b.b ? "bold " : ""}${px}px ${b.font === "serif" ? serif : "Arial, sans-serif"}`;
        x.fillStyle = b.style === "h1" ? "#1d4ed8" : b.style === "h2" ? "#0e7490" : "#1d2333";
        const from = y - px; y = wrap(x, b.t, 70, y, W - 140, px * 1.25);
        if (b.u) x.fillRect(70, y - px * 1.25 + 8, Math.min(W - 140, x.measureText(b.t).width), 3);
        if (i === model.sel) { x.strokeStyle = "#ffb347"; x.lineWidth = 5; x.strokeRect(50, from - 8, W - 100, y - from - px * .25 + 8); }
        y += 30;
      });
    } else if (Y) {
      const m = { narrow: 40, normal: 90, wide: 160 }[Y.margin];
      x.strokeStyle = "#9bc7ff"; x.setLineDash([10, 10]); x.lineWidth = 3; x.strokeRect(m, m, W - 2 * m, H - 2 * m); x.setLineDash([]);
      x.font = `bold 52px ${serif}`; wrap(x, L("My Mini Guide", "Mi miniguía"), m, m + 60, W - 2 * m, 60, { align: Y.align });
      x.font = `28px ${serif}`; const t = L("Kiwis are unusual birds that cannot fly. They search for food at night using their long beaks and a very good sense of smell.", "Los kiwis son aves peculiares que no vuelan. Buscan comida de noche con su pico largo y un olfato muy fino.");
      let y = m + 140; for (let k = 0; k < 2; k++) y = wrap(x, t, m, y, W - 2 * m, 32 * Y.spacing, { align: Y.align, indent: Y.indent ? 70 : 0 }) + 22;
    } else if (model.proof) {
      x.font = `54px ${serif}`; let px = 70, y = 140;
      model.proof.forEach(w => {
        const s = w.t, wd = x.measureText(s).width; if (s === ".") px -= 12;
        if (px + wd > W - 70) { px = 70; y += 96; }
        x.fillStyle = "#1d2333"; x.fillText(s, px, y);
        if (w.mark) { x.strokeStyle = w.mark === "red" ? "#e5484d" : "#2563eb"; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= wd; i += 6) x.lineTo(px + i, y + 10 + ((i / 6) % 2 ? 6 : 0)); x.stroke(); }
        px += wd + 12;
      });
    } else if (model.find) {
      const { text, q } = model.find; x.font = `54px ${serif}`; let px = 70, y = 140;
      text.split(" ").forEach(w => {
        const wd = x.measureText(w).width; if (px + wd > W - 70) { px = 70; y += 96; }
        if (q && w.toLowerCase().includes(q.toLowerCase())) { x.fillStyle = "#ffe27a"; x.fillRect(px - 4, y - 50, wd + 8, 66); }
        x.fillStyle = "#1d2333"; x.fillText(w, px, y); px += wd + 14;
      });
    } else if (model.compare) {
      x.font = "bold 34px system-ui"; x.fillStyle = "#64748b"; x.fillText(L("YOURS", "TUYA"), 70, 110); x.fillText(L("SUGGESTED", "SUGERIDA"), 70, 500);
      x.fillStyle = "#1d2333"; x.font = `44px ${serif}`; wrap(x, model.compare[0], 70, 180, W - 140, 58); x.fillStyle = "#6d28d9"; wrap(x, model.compare[1], 70, 570, W - 140, 58);
    }
    pageT.needsUpdate = true;
  }

  const bits = [], flyers = [];
  function burst(at, n = 36) { for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.PlaneGeometry(.12, .12), new T.MeshBasicMaterial({ color: col([0xffb347, 0x35d0ff, 0x2bf0a0, 0xff7ab6][i % 4]), side: T.DoubleSide, transparent: true })); m.position.copy(at); m.userData = { v: new T.Vector3(Math.random() * 3 - 1.5, Math.random() * 3 + 1, Math.random() * 3 - 1.2), t: 1.4 }; scene.add(m); bits.push(m); } }

  const SHOTS = { type: [0, 2.3, -.6, 8.2, -.28], layout: [-1.6, 2, -.4, 10.6, .22], proof: [.7, 2.4, -.6, 7.4, .3], find: [.3, 2.5, -.6, 7.8, -.12], ai: [0, 2.3, -.6, 9.4, -.42] };
  let goal = SHOTS.type, cur = goal.slice(), yaw = 0, pitch = .2, drag = null, shakeT = 0, stampT = 0, spin = 0, T0 = 0, last = performance.now(), w = 0, hh = 0;
  el.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e => { if (!drag) return; yaw = Math.max(-1, Math.min(1, yaw - (e.clientX - drag[0]) * .006)); pitch = Math.max(0, Math.min(1, pitch + (e.clientY - drag[1]) * .004)); drag = [e.clientX, e.clientY]; });
  el.addEventListener("pointerup", () => drag = null); el.addEventListener("pointercancel", () => drag = null);
  el.addEventListener("keydown", e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { e.preventDefault(); yaw += k[0]; pitch = Math.max(0, Math.min(1, pitch + k[1])); } });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; T0 += dt;
    if (view.clientWidth !== w || view.clientHeight !== hh) { w = view.clientWidth; hh = view.clientHeight; renderer.setSize(w, hh); cam.aspect = w / Math.max(1, hh); cam.updateProjectionMatrix(); }
    const k = still() ? 1 : 1 - Math.pow(.02, dt); cur = cur.map((v, i) => v + (goal[i] - v) * k);
    const dist = cur[3] * (cam.aspect < 1.2 ? 1.2 / cam.aspect : 1), a = cur[4] + yaw + (still() || drag ? 0 : Math.sin(T0 * .25) * .07);
    cam.position.set(cur[0] + Math.sin(a) * Math.cos(pitch) * dist, cur[1] + Math.sin(pitch) * dist, cur[2] + Math.cos(a) * Math.cos(pitch) * dist);
    if (shakeT > 0) { shakeT -= dt; if (!still()) cam.position.x += Math.sin(shakeT * 70) * shakeT * .25; }
    cam.lookAt(cur[0], cur[1], cur[2]);
    stampT = Math.max(0, stampT - dt); sheet.scale.setScalar(1 + (still() ? 0 : Math.sin(stampT * 12) * stampT * .12));
    if (!still()) { dust.rotation.y -= dt * .02; spin = Math.max(.25, spin - dt * 3); rollers.forEach((r, i) => r.rotation.y += dt * spin * (i ? -1 : 1) * 2); mag.position.set(2.4 + Math.sin(T0 * .7) * .5, 2.2 + Math.sin(T0 * 1.3) * .4, .7); blocks[4].position.y = .93 + Math.abs(Math.sin(T0 * 2)) * .18; }
    for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt / 1.3; const t = Math.min(1, f.t); f.m.position.set(-5.2 + t * 3.2, 1.6 + Math.sin(t * Math.PI) * 2, .1 + t); f.m.rotation.set(-Math.PI / 2 + t * 1.4, 0, t * 3); if (t >= 1) { burst(f.m.position, 16); scene.remove(f.m); flyers.splice(i, 1); } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.userData.t -= dt; b.userData.v.y -= 4 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += dt * 6; b.material.opacity = Math.min(1, b.userData.t); if (b.userData.t <= 0) { scene.remove(b); b.geometry.dispose(); b.material.dispose(); bits.splice(i, 1); } }
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame); draw();
  return {
    station(k) { goal = SHOTS[k] || SHOTS.type; yaw = 0; pitch = .2; mag.visible = k === "proof" || k === "find"; },
    page(m) { model = m; draw(); },
    stamp() { stampT = .5; },
    print() { spin = 6; flyers.push({ t: 0, m: add(scene, new T.BoxGeometry(1, 1.3, .02), mat(0xfffdf8), -5.2, 1.6, .1) }); },
    shake() { shakeT = .45; },
    celebrate() { burst(new T.Vector3(cur[0], cur[1] + 1.2, cur[2] + 1)); },
  };
}
