/* Valley Rain - a height-map valley: water really runs downhill, so the watershed is computed, not drawn. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export const N = 21;
const LAKE = 18;
/* ridge: 7..13 moves the mountain between the two valleys (x=4 and x=16) */
export function height(x, z, ridge = 10) {
  const side = Math.min(Math.abs(x - 4) * .5 + Math.max(0, 10 - ridge), Math.abs(x - 16) * .5 + Math.max(0, ridge - 10));
  return side + .25 * (LAKE - Math.min(z, LAKE)) + Math.max(0, z - LAKE) * .12;
}
export function path(x, z, ridge = 10) {
  const p = [[x, z]];
  for (let i = 0; i < 80; i++) {
    let best = height(x, z, ridge), nx = x, nz = z;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const h = height(a, b, ridge) + (dx && dz ? .02 : 0); if (h < best - 1e-6) { best = h; nx = a; nz = b; }
    }
    if (nx === x && nz === z) break; x = nx; z = nz; p.push([x, z]);
  }
  return p;
}
export const lakeOf = (x, z, ridge) => path(x, z, ridge).at(-1)[0] < ridge ? 0 : 1;

export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(); scene.background = C("#9fd6f5");
  const camera = new THREE.PerspectiveCamera(40, 1.4, .1, 200);
  const hemi = new THREE.HemisphereLight(C("#ffffff"), C("#5a5030"), .65); scene.add(hemi);
  const sl = new THREE.DirectionalLight(C("#fff0cc"), 1.15); sl.position.set(8, 16, 8); sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); Object.assign(sl.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 }); sl.shadow.bias = -.001; scene.add(sl);
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .8, ...o });
  const mesh = (g, m, x, y, z, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, p);
  const cyl = (a, b, h, m, x, y, z, p, n = 24) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const W3 = (x, z, ridge, up = 0) => new THREE.Vector3(x - 10, height(x, z, ridge) * .9 + up, z - 10);
  const water = M("#1f86d8", { transparent: true, opacity: .85, roughness: .12 }), mud = M("#8a5a2a", { transparent: true, opacity: .9, roughness: .3 });
  /* valley */
  const land = new THREE.Group(); scene.add(land);
  const geo = new THREE.PlaneGeometry(20, 20, 40, 40); geo.rotateX(-Math.PI / 2); geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
  const terr = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), 0, 0, 0, land);
  box(20.2, 1.6, 20.2, M("#7a5434"), 0, -.85, 0, land);
  const lakes = [4, 16].map(x => cyl(2.3, 2.3, .16, water.clone(), x - 10, .12, 8.4, land, 40));
  const tree = (x, z, p, ridge) => { const g = new THREE.Group(); g.position.copy(W3(x, z, ridge)); p.add(g); cyl(.08, .12, .5, M("#6d4a2c"), 0, .25, 0, g); mesh(new THREE.ConeGeometry(.45, 1, 10), M("#2f7d3a"), 0, .95, 0, g); return g; };
  const trees = [[1, 4], [2, 8], [7, 12], [13, 5], [19, 3], [18, 11], [11, 14], [1, 14], [14, 15], [6, 2]].map(([x, z]) => ({ x, z, g: tree(x, z, land, 10) }));
  const house = (p, col) => { const g = new THREE.Group(); p.add(g); box(.9, .7, .8, M("#f4d3a8"), 0, .35, 0, g); const r = mesh(new THREE.ConeGeometry(.75, .55, 4), M(col), 0, .97, 0, g); r.rotation.y = .785; return g; };
  const farm = house(land, "#c0392b");
  const marks = new THREE.Group(); land.add(marks);
  const drops = []; const dg = new THREE.SphereGeometry(.22, 14, 10);
  const sun = ball(1.1, new THREE.MeshBasicMaterial({ color: C("#ffd23f") }), -9, 11, -8); sun.castShadow = false;
  const cloud = new THREE.Group(); scene.add(cloud); const cm = M("#ffffff", { roughness: 1 }); [[0, 0, 0, 1.3], [1.2, -.1, .2, .9], [-1.2, -.15, 0, .95], [.3, .5, 0, .9]].forEach(([x, y, z, r]) => ball(r, cm, x, y, z, cloud).castShadow = false);
  const vap = []; const vm = new THREE.MeshBasicMaterial({ color: C("#ffffff"), transparent: true, opacity: .75 }); for (let i = 0; i < 36; i++) { const s = ball(.16, vm, 0, 0, 0); s.castShadow = false; vap.push(s); }
  const rain = []; for (let i = 0; i < 90; i++) { const r = mesh(new THREE.CylinderGeometry(.04, .04, .45, 5), water, Math.random() * 6 - 3, Math.random(), Math.random() * 4 - 2); r.castShadow = false; rain.push(r); }
  /* my-water models */
  const home = new THREE.Group(); scene.add(home);
  const sand = M("#e3c583"), grassH = M("#63a83f");
  const bodies = {};
  const slab = (g, m, w, d, y = 0) => box(w, .5, d, m, 0, y - .25, 0, g);
  for (const k of ["pond", "lake", "river", "ocean"]) { const g = new THREE.Group(); home.add(g); bodies[k] = g; slab(g, grassH, 18, 14); }
  const flat = (g, r, sx, sz, x = 0, z = 0) => { const rim = cyl(r + .5, r + .5, .12, sand, x, .05, z, g, 48); rim.scale.set(sx, 1, sz); const w = cyl(r, r, .14, water, x, .1, z, g, 48); w.scale.set(sx, 1, sz); };
  flat(bodies.pond, 2.2, 1.2, 1); flat(bodies.lake, 4.8, 1.35, 1);
  for (let i = -9; i < 9; i++) { const x = i + .5, z = Math.sin(i * .45) * 2; box(1.15, .12, 3.2, sand, x, .05, z, bodies.river); box(1.15, .16, 2.2, water, x, .08, z, bodies.river); }
  box(18, .14, 8, water, 0, .09, -3, bodies.ocean); box(18, .12, 2.4, sand, 0, .05, 2.1, bodies.ocean);
  const things = new THREE.Group(); home.add(things);
  const SPOTS = [[-6, 4.6], [6, 4.8], [0, 5.6], [-3, 4.2], [3, 4.4], [-7.5, 2.5]];
  const thing = (k, i) => { const g = new THREE.Group(); things.add(g); const [x, z] = SPOTS[i % 6]; g.position.set(x, 0, z);
    if (k === "house") house(g, "#c0392b"); else if (k === "tree") { cyl(.12, .16, .8, M("#6d4a2c"), 0, .4, 0, g); ball(.7, M("#3f9a3a"), 0, 1.3, 0, g); }
    else if (k === "duck") { ball(.35, M("#ffd23f"), 0, .35, 0, g).scale.set(1.3, .9, 1); ball(.22, M("#ffd23f"), .35, .72, 0, g); box(.2, .08, .14, M("#e8711a"), .6, .7, 0, g); g.userData.wet = true; }
    else { box(1.3, .35, .6, M("#a0522d"), 0, .25, 0, g); cyl(.04, .04, 1.1, M("#5a3a20"), 0, .9, 0, g); box(.6, .6, .05, M("#ffffff"), .33, 1.1, 0, g); g.userData.wet = true; }
    return g; };
  let st = { view: "land", ridge: 10, colour: false, spots: [], stage: 0, body: "pond", things: [] }, shown = -1, W = 0, H = 0, dead = false, last = performance.now(), cam = null, onTap = null, made = "";
  const green = C("#62a63e"), rock = C("#a8906a"), blueT = C("#4f9ee0"), pinkT = C("#e8a13a");
  function shape(r) {
    const p = geo.attributes.position, c = geo.attributes.color;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 10, z = p.getZ(i) + 10, h = height(x, z, r); const lx = Math.hypot(x - 4, z - LAKE) < 2.4 ? 4 : Math.hypot(x - 16, z - LAKE) < 2.4 ? 16 : null; p.setY(i, (lx == null ? h : Math.min(h, height(lx, LAKE, r)) - .2) * .9);
      let col = st.colour && z < LAKE ? (lakeOf(Math.round(x), Math.round(z), r) ? pinkT : blueT) : null;
      const k = Math.min(1, h / 6); const base = green.clone().lerp(rock, k); if (col) base.lerp(col, .65); c.setXYZ(i, base.r, base.g, base.b); }
    p.needsUpdate = c.needsUpdate = true; geo.computeVertexNormals();
    trees.forEach(t => t.g.position.copy(W3(t.x, t.z, r))); farm.position.copy(W3(9, 7, r));
    lakes.forEach((l, i) => l.position.y = height(i ? 16 : 4, LAKE, r) * .9 + .1);
  }
  function drop(x, z, muddy) {
    const pts = path(x, z, st.ridge).map(([a, b]) => W3(a, b, st.ridge, .3)); const m = mesh(dg, muddy ? mud : water, 0, 0, 0, land); m.position.copy(pts[0]); m.position.y += 3;
    drops.push({ m, pts, t: -.5, muddy, lake: lakeOf(x, z, st.ridge) });
    while (drops.length > 24) land.remove(drops.shift().m);
  }
  const ray = new THREE.Raycaster(); let down = null;
  view.addEventListener("pointerdown", e => down = [e.clientX, e.clientY]);
  view.addEventListener("pointerup", e => { if (!down || e.target.tagName !== "CANVAS" || st.view !== "land" || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return; const b = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: -(e.clientY - b.top) / b.height * 2 + 1 }, camera); const h = ray.intersectObject(terr)[0]; if (h && onTap) onTap(Math.max(0, Math.min(20, Math.round(h.point.x + 10))), Math.max(0, Math.min(16, Math.round(h.point.z + 10)))); });
  let dirty = true;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 4);
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    const landish = st.view !== "home"; land.visible = landish; home.visible = !landish;
    if (dirty || Math.abs(shown - st.ridge) > .02) { shown = dirty || calm ? st.ridge : shown + (st.ridge - shown) * k; if (Math.abs(shown - st.ridge) <= .02) shown = st.ridge; shape(shown); dirty = false; }
    drops.forEach(d => { d.t += dt * (calm ? 30 : 9); const i = Math.max(0, Math.min(d.pts.length - 1, Math.floor(d.t))), j = Math.min(d.pts.length - 1, i + 1), f = Math.max(0, d.t - i);
      if (d.t < 0) d.m.position.y = d.pts[0].y - d.t * 6; else d.m.position.lerpVectors(d.pts[i], d.pts[j], Math.min(1, f));
      if (d.t > d.pts.length) { d.m.visible = false; if (d.muddy) lakes[d.lake].material.color.lerp(C("#8a5a2a"), k); } });
    marks.children.forEach((m, i) => m.position.y = m.userData.y + (calm ? 0 : Math.sin(t * 3 + i) * .15));
    const cyc = st.view === "cycle"; const s = cyc ? st.stage : 0;
    vap.forEach((v, i) => { v.visible = cyc && s === 1; if (!v.visible) return; const p = ((i / 36) + (calm ? .3 : t * .18)) % 1; v.position.set(6 + Math.sin(i * 7) * 1.8 * (1 - p * .5), height(16, LAKE, st.ridge) + p * 7.5, 8.4 + Math.cos(i * 5) * 1.6 - p * 6); });
    const cx = s >= 3 ? -5 : s === 2 ? 5 : 6, cz = s >= 3 ? -5 : 1; cloud.visible = cyc && s >= 2; cloud.position.x += (cx - cloud.position.x) * k * .5; cloud.position.y = 9; cloud.position.z += (cz - cloud.position.z) * k * .5;
    rain.forEach((r, i) => { r.visible = cyc && s === 3; if (!r.visible) return; const p = (i / 90 + (calm ? 0 : t * .9)) % 1; r.position.set(cloud.position.x + Math.sin(i * 13) * 1.8, 8.4 - p * 6, cloud.position.z + Math.cos(i * 7) * 1.2); });
    sun.visible = landish; sun.scale.setScalar(cyc && s === 1 && !calm ? 1.25 + Math.sin(t * 3) * .08 : 1);
    Object.entries(bodies).forEach(([n, g]) => g.visible = n === st.body);
    things.children.forEach(g => { const wet = g.userData.wet; g.position.y = wet && !calm ? .15 + Math.sin(t * 2 + g.position.x) * .06 : wet ? .15 : 0; if (wet) g.position.z = st.body === "ocean" ? -1.5 : st.body === "river" ? Math.sin(g.position.x * .45) * 2 : .3; });
    const fit = Math.max(1, 1.3 / camera.aspect);
    const c = cam || (landish ? [calm ? 0 : Math.sin(t * .15) * 2.5, 19 * fit, 27 * fit] : [0, 13 * fit, 17 * fit]);
    camera.position.set(c[0], c[1], c[2]); camera.lookAt(0, landish ? (cyc ? 3 : 0) : 0, landish ? 1.6 : 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return {
    set(n) { const c = st.colour; Object.assign(st, n); if (c !== st.colour) dirty = true;
      const key = st.things.join(); if (key !== made) { made = key; things.clear(); st.things.forEach(thing); }
      const sk = JSON.stringify([st.spots, st.ridge, st.view]); if (sk !== this.sk) { this.sk = sk; marks.clear(); if (st.view === "land") st.spots.forEach(([x, z, col]) => { const g = new THREE.Group(); marks.add(g); g.position.copy(W3(x, z, st.ridge)); g.userData.y = g.position.y; ball(.35, M(col, { emissive: C(col).multiplyScalar(.25) }), 0, 1.5, 0, g); cyl(.05, .05, 1.3, M("#ffffff"), 0, .65, 0, g); }); } },
    rain: drop, clear() { drops.splice(0).forEach(d => land.remove(d.m)); lakes.forEach(l => l.material.color.copy(water.color)); },
    onTap(f) { onTap = f; }, camera(x, y, z) { cam = x == null ? null : [x, y, z]; }, dispose() { dead = true; renderer.dispose(); }
  };
}
