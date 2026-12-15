/* Prokaryotes & Eukaryotes Lab - 3D Cell Dive (Station 2).
   Hyper-real orbitable Three.js scene: a bacterium, an animal cell and a plant cell built from physically based
   materials (ACES tone mapping, fog, rim lights, procedural textures, drifting particles, continuous idle motion).
   Game state never depends on this file: it only DISPLAYS and reports picks through onPick(part).
   Picking uses the native "click" event with a cumulative-travel threshold so a tap is never mistaken for an orbit drag. */
const THREE_URL = new URL("../../../../../../../../engine/vendor/three.min.js", import.meta.url).href;
let threePromise = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (threePromise) return threePromise;
  threePromise = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = THREE_URL;
    s.onload = () => window.THREE ? res(window.THREE) : rej(new Error("THREE missing"));
    s.onerror = () => rej(new Error("three.min.js failed to load"));
    document.head.appendChild(s);
  });
  return threePromise;
}
export const webglOK = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; } };
const SHELL = { wall: 1, membrane: 1 };

export async function mountDive(host, { onPick } = {}) {
  const THREE = await loadThree();
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const cv = renderer.domElement; cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab;border-radius:inherit"; cv.setAttribute("role", "img");
  host.append(cv);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050d1c); scene.fog = new THREE.FogExp2(0x050d1c, .045);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 80);
  scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x1b1230, .85));
  const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.PointLight(0x63ebcd, 1.6, 30); rim.position.set(-6, 2, -4); scene.add(rim);
  const rim2 = new THREE.PointLight(0xc9acff, 1.2, 30); rim2.position.set(5, -3, -5); scene.add(rim2);

  /* ---- procedural textures ---- */
  function noiseTex(base, spots, size = 128) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = .12 + Math.random() * .22; g.beginPath(); g.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 5, 0, 6.283); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const TEX = { membrane: noiseTex("#6fb7ff", ["#bfe3ff", "#3d7fd0"]), mito: noiseTex("#ff9a55", ["#ffd1a0", "#c2541f"]), green: noiseTex("#4fbf4a", ["#a7ec78", "#1f7a35"]), nuc: noiseTex("#8d63e6", ["#cdb4ff", "#5b3aa8"]), wall: noiseTex("#7fd46a", ["#d4ffc0", "#3f9a45"]) };
  const col = h => new THREE.Color(h).convertSRGBToLinear();
  const glass = (hex, op, extra = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: col(hex), transparent: true, opacity: op, roughness: .25, metalness: 0, clearcoat: .6, side: THREE.DoubleSide, depthWrite: false }, extra));
  const solid = (hex, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: .45, metalness: .05 }, extra));

  /* ---- drifting ambient particles (cytoplasm dust / plankton) ---- */
  const N = 360, pg = new THREE.BufferGeometry(), pp = new Float32Array(N * 3), pv = [];
  for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - .5) * 26; pp[i * 3 + 1] = (Math.random() - .5) * 16; pp[i * 3 + 2] = (Math.random() - .5) * 26; pv.push((Math.random() - .5) * .004, .002 + Math.random() * .004); }
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8fdcff, size: .06, transparent: true, opacity: .55, depthWrite: false })); scene.add(dust);

  /* ---- geometry helpers ---- */
  function capsuleGeo(r, len, seg = 20) {
    const pts = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r, -len / 2 - Math.cos(a) * r)); }
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, len / 2 + Math.sin(a) * r)); }
    const g = new THREE.LatheGeometry(pts, 40); g.rotateZ(Math.PI / 2); return g;
  }
  function tangle(rx, ry, rz, n, seed, closed = true) {
    let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; pts.push(new THREE.Vector3(Math.cos(a) * rx * (.5 + rnd() * .5), (rnd() - .5) * ry * 2, Math.sin(a * 1.0) * rz * (.5 + rnd() * .5))); }
    return new THREE.CatmullRomCurve3(pts, closed);
  }
  const tube = (curve, r, mat, segs = 120) => new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, 8, curve.closed), mat);
  function tag(obj, part) { obj.traverse(o => { if (o.isMesh) o.userData.part = part; }); return obj; }
  const gold = solid("#ffcf55", { emissive: col("#c98a12"), emissiveIntensity: .7, roughness: .3 });

  let root = null, anim = [], cellId = "pro";
  function clear() { if (root) { scene.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } root = new THREE.Group(); scene.add(root); anim = []; }

  function buildPro() {
    const g = root;
    const wall = new THREE.Mesh(capsuleGeo(1.05, 2.6), glass("#63ebcd", .2, { map: TEX.membrane })); wall.userData.part = "wall"; g.add(wall);
    const mem = new THREE.Mesh(capsuleGeo(.93, 2.58), glass("#9fe8d8", .16)); mem.userData.part = "membrane"; g.add(mem);
    const nuc = tag(tube(tangle(.95, .35, .35, 14, 7), .055, gold, 220), "nucleoid"); nuc.position.set(-.05, 0, 0); g.add(nuc); anim.push(t => { nuc.rotation.x = Math.sin(t * .6) * .25; });
    const nucGlow = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffcf55, transparent: true, opacity: .1, depthWrite: false })); nucGlow.scale.set(1.5, .7, .7); g.add(nucGlow);
    for (let k = 0; k < 3; k++) { const p = tag(new THREE.Mesh(new THREE.TorusGeometry(.17, .04, 10, 24), solid("#ff9a3d", { emissive: col("#b3541a"), emissiveIntensity: .6 })), "plasmid"); p.position.set(-.9 + k * .75, -.45 + (k % 2) * .8, .3 - k * .3); p.rotation.set(k, k * 1.3, 0); g.add(p); anim.push(t => { p.rotation.x += .01; p.position.y += Math.sin(t * 1.3 + k) * .0015; }); }
    const rg = new THREE.SphereGeometry(.055, 8, 6), rm = solid("#5bdfff", { emissive: col("#1a7ea0"), emissiveIntensity: .5 });
    for (let k = 0; k < 46; k++) { const r = tag(new THREE.Mesh(rg, rm), "ribosome"); const a = Math.random() * 6.283, d = .25 + Math.random() * .55; r.position.set((Math.random() - .5) * 3, Math.sin(a) * d, Math.cos(a) * d); g.add(r); }
    const fl = new THREE.Group(); const fm = solid("#93f6d8", { emissive: col("#2b8f7d"), emissiveIntensity: .6 }), segs = []; g.add(fl);
    for (let k = 0; k < 26; k++) { const s = tag(new THREE.Mesh(new THREE.SphereGeometry(.07 - k * .0013, 8, 6), fm), "flagellum"); fl.add(s); segs.push(s); }
    anim.push(t => { segs.forEach((s, k) => { const x = 2.35 + k * .15; s.position.set(x, Math.sin(k * .55 - t * 7) * (.05 + k * .018), Math.cos(k * .55 - t * 7) * (.05 + k * .018)); }); });
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .35, 5), solid("#63ebcd")); p.position.set((Math.random() - .5) * 2.4, Math.cos(a) * 1.12, Math.sin(a) * 1.12); p.lookAt(p.position.clone().multiplyScalar(2)); p.rotateX(Math.PI / 2); g.add(p); }
    g.scale.setScalar(1.25);
  }

  function nucleusGroup(rad, withPores = true) {
    const n = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.SphereGeometry(rad * .92, 32, 24), solid("#8d63e6", { map: TEX.nuc, emissive: col("#3a1f80"), emissiveIntensity: .45, transparent: true, opacity: .88 })); n.add(inner);
    const env = new THREE.Mesh(new THREE.SphereGeometry(rad, 32, 24), glass("#cdb4ff", .22, { clearcoat: 1 })); n.add(env);
    const env2 = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.06, 32, 24), glass("#e9d9ff", .1)); n.add(env2);
    if (withPores) for (let k = 0; k < 26; k++) { const a = Math.acos(1 - 2 * (k + .5) / 26), b = Math.PI * (1 + Math.sqrt(5)) * (k + .5); const p = new THREE.Mesh(new THREE.CircleGeometry(rad * .07, 10), new THREE.MeshBasicMaterial({ color: 0x24143f, side: THREE.DoubleSide })); p.position.set(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)).multiplyScalar(rad * 1.065); p.lookAt(p.position.clone().multiplyScalar(2)); n.add(p); }
    const chrom = tube(tangle(rad * .6, rad * .5, rad * .6, 16, 11), .035, gold, 200); n.add(chrom);
    const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(rad * .22, 16, 12), solid("#ffb5ef", { emissive: col("#8a3c7a"), emissiveIntensity: .4 })); nucleolus.position.set(rad * .18, -rad * .1, rad * .25); n.add(nucleolus);
    return tag(n, "nucleus");
  }
  function mitoMesh() {
    const m = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), solid("#ff9a55", { map: TEX.mito, emissive: col("#7a2f10"), emissiveIntensity: .35, roughness: .35 })); outer.scale.set(1.9, 1, 1); m.add(outer);
    const cr = new THREE.Mesh(new THREE.TorusKnotGeometry(.11, .03, 60, 8, 2, 3), solid("#a63c4e")); cr.scale.set(1.6, 1, 1); cr.rotation.y = 1.57; m.add(cr);
    return tag(m, "mito");
  }
  function scatterRib(g, R, n) { const rg = new THREE.SphereGeometry(.05, 8, 6), rm = solid("#5bdfff", { emissive: col("#1a7ea0"), emissiveIntensity: .5 }); for (let k = 0; k < n; k++) { const r = tag(new THREE.Mesh(rg, rm), "ribosome"); const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(R * (.55 + Math.random() * .4)); r.position.copy(v); g.add(r); } }

  function buildAni() {
    const g = root, R = 2.3;
    const mem = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 36), glass("#5aa0ff", .16, { map: TEX.membrane })); mem.userData.part = "membrane"; g.add(mem);
    const nuc = nucleusGroup(.85); nuc.position.set(-.2, .15, 0); g.add(nuc); anim.push(t => { nuc.rotation.y = t * .15; });
    [[1.2, .9, .8], [-1.1, -1, .9], [.7, -1.2, -.9], [-.9, 1.1, -1], [1.3, -.1, -.5], [-.3, -.5, 1.5]].forEach((p, k) => { const m = mitoMesh(); m.position.set(...p); m.rotation.set(k, k * .8, k * .4); g.add(m); anim.push(t => { m.position.y += Math.sin(t * 1.2 + k) * .0018; m.rotation.z += .004; }); });
    for (let k = 0; k < 3; k++) { const er = tag(tube(tangle(.55 + k * .12, .5, .5, 12, 31 + k), .05, solid("#d98bd6", { emissive: col("#7a2f78"), emissiveIntensity: .3 }), 160), "er"); er.position.set(-.2, .15, 0); er.rotation.set(k * 1.1, k, 0); g.add(er); }
    scatterRib(g, R, 70); g.scale.setScalar(1.0);
    anim.push(t => { const s = 1 + Math.sin(t * .8) * .012; mem.scale.setScalar(s); });
  }

  function buildPla() {
    const g = root;
    const W = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.1, 2.8), glass("#7fd46a", .2, { map: TEX.wall })); W.userData.part = "wall"; g.add(W);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.6, 3.1, 2.8)), new THREE.LineBasicMaterial({ color: 0xbfffa8 })); g.add(edges);
    const M = new THREE.Mesh(new THREE.BoxGeometry(4.35, 2.85, 2.55), glass("#8fe0ff", .13)); M.userData.part = "membrane"; g.add(M);
    const vac = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 26), glass("#8fe3ff", .3, { clearcoat: 1 })); vac.scale.set(1.6, 1.05, .8); vac.position.set(.15, -.05, 0); vac.userData.part = "vacuole"; g.add(vac);
    anim.push(t => { vac.scale.y = 1.05 + Math.sin(t * .9) * .015; });
    const nuc = nucleusGroup(.5); nuc.position.set(-1.65, .85, .45); g.add(nuc);
    for (let k = 0; k < 10; k++) {
      const c = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(.26, 18, 12), solid("#4fbf4a", { map: TEX.green, emissive: col("#175a22"), emissiveIntensity: .4 })); body.scale.set(1.7, .8, 1); c.add(body);
      for (let j = -1; j <= 1; j++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .06, 12), solid("#1d7a35")); st.position.set(j * .22, 0, 0); st.rotation.z = Math.PI / 2; st.scale.set(1, 1, 1.5); c.add(st); }
      tag(c, "chloroplast"); const side = k % 2 ? 1 : -1, tt = (k >> 1) / 4; c.position.set(-1.9 + tt * 3.9, side * 1.2, (k % 3 - 1) * .7); c.rotation.set(.3 * k, k * .7, 0); g.add(c); anim.push(t => { c.rotation.y += .006; c.position.y += Math.sin(t * 1.1 + k) * .0012; });
    }
    [[1.8, -.9, .8], [-1.2, -1.1, -.6], [2.0, .8, -.5]].forEach((p, k) => { const m = mitoMesh(); m.scale.setScalar(.85); m.position.set(...p); m.rotation.set(k, k, k); g.add(m); });
    scatterRib(g, 1.8, 40);
  }

  /* ---- build / swap ---- */
  function setCell(id) { cellId = id; clear(); ({ pro: buildPro, ani: buildAni, pla: buildPla })[id](); target.set(0, 0, 0); camTarget.set(0, 0, 0); dist = distBase = id === "pla" ? 8.4 : id === "pro" ? 7.6 : 7.4; flyDist = null; }

  /* ---- orbit camera (own implementation: drag, wheel, buttons, idle auto-orbit) ---- */
  let yaw = .5, pitch = .22, dist = 7.5, distBase = 7.5, flyDist = null; const target = new THREE.Vector3(), camTarget = new THREE.Vector3();
  let drag = null, travel = 0, userActive = 0, hiPart = null, hiUntil = 0, picking = true;
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; travel = 0; userActive = performance.now(); cv.style.cursor = "grabbing"; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; travel += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; yaw -= dx * .006; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .005)); userActive = performance.now(); });
  const up = () => { drag = null; cv.style.cursor = "grab"; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); dist = Math.max(2.4, Math.min(14, dist * (1 + Math.sign(e.deltaY) * .08))); flyDist = null; userActive = performance.now(); }, { passive: false });
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  cv.addEventListener("click", e => {
    if (travel > 8 || !picking) return;
    const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera); const hits = ray.intersectObjects(root.children, true).filter(h => h.object.userData.part);
    if (!hits.length) { onPick && onPick(null); return; }
    const inner = hits.find(h => !SHELL[h.object.userData.part]); const hit = inner || hits[0];
    onPick && onPick(hit.object.userData.part, hit.object);
  });

  function partCenter(part) { let n = 0; const v = new THREE.Vector3(); root.traverse(o => { if (o.isMesh && o.userData.part === part) { const w = new THREE.Vector3(); o.getWorldPosition(w); v.add(w); n++; } }); return n ? v.multiplyScalar(1 / n) : null; }
  function flash(part, ms = 2200) { hiPart = part; hiUntil = performance.now() + ms; }
  function focus(part) { const c = part && partCenter(part); if (c && !SHELL[part]) { camTarget.copy(c).multiplyScalar(.6); flyDist = Math.max(3.6, distBase * .55); } else { camTarget.set(0, 0, 0); flyDist = distBase; } }
  function zoom(f) { dist = Math.max(2.4, Math.min(14, dist * f)); flyDist = null; }

  function resize() { const w = host.clientWidth || 600, h = host.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .9 ? 56 : 42; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  /* ---- render loop (cosmetic only) ---- */
  let raf = 0, alive = true, t0 = performance.now(), last = t0;
  function frame(now) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000, dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!reduced()) { anim.forEach(f => f(t)); if (!drag && now - userActive > 2500) yaw += dt * .12; const p = pg.attributes.position; for (let i = 0; i < N; i++) { p.array[i * 3] += pv[i * 2]; p.array[i * 3 + 1] += pv[i * 2 + 1]; if (p.array[i * 3 + 1] > 8) p.array[i * 3 + 1] = -8; } p.needsUpdate = true; }
    target.lerp(camTarget, Math.min(1, dt * 3)); if (flyDist != null) dist += (flyDist - dist) * Math.min(1, dt * 3);
    const asp = camera.aspect, d = dist * (asp < .9 ? 1.25 : 1);
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * d, target.y + Math.sin(pitch) * d, target.z + Math.cos(yaw) * Math.cos(pitch) * d); camera.lookAt(target);
    rim.position.set(Math.sin(yaw + 2.4) * 7, 2, Math.cos(yaw + 2.4) * 7);
    const hot = hiPart && now < hiUntil, pulse = .5 + .5 * Math.sin(now / 160);
    root.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.userData.part) { const on = hot && o.userData.part === hiPart; if (o.userData._e == null) { o.userData._e = o.material.emissiveIntensity; o.userData._c = o.material.emissive.getHex(); } if (on && o.userData._c === 0) o.material.emissive.copy(o.material.color); else if (!on) o.material.emissive.setHex(o.userData._c); o.material.emissiveIntensity = on ? 1.1 + pulse * 1.6 : o.userData._e; } });
    renderer.render(scene, camera);
  }
  setCell("pro"); raf = requestAnimationFrame(frame);
  return {
    setCell, focus, flash, zoom, setPicking: v => { picking = v; }, get cell() { return cellId; },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); cv.remove(); },
  };
}
