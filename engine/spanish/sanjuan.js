/* Old San Juan harbour market: sea, pastel houses, the fort, palms, fruit stalls and the fruit ferry.
   Used by the Unit 3 Spanish Labs. Fruit are real 3D objects, so a learner can count them at a glance. */
const still = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function harbour(S) {
  const { THREE, scene, mat, box, cyl, ball, mesh, noiseTex, building } = S;
  S.sky.set("#3d9be0", "#ffe2bd");
  scene.fog = new THREE.Fog(S.C("#ffd9b8"), 45, 120);
  const ground = (map, w, d, x, y, z) => { const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }), x, y, z, scene); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
  /* blue cobblestones of the old town, and the quay */
  ground(noiseTex("#6d7f95", ["#9fb2c8", "#4c5c73", "#c7d3e0"], 14, 256, 3600), 16, 70, 0, 0, -22);
  ground(noiseTex("#c9b48e", ["#e6d6b4", "#8d7650"], 8), 14, 70, -15, -0.01, -22);
  /* sea on the right, with slow swell */
  const sea = new THREE.MeshStandardMaterial({ map: noiseTex("#1789a8", ["#4fd0d8", "#0d5f80", "#d8fbff"], 12, 256, 1800), roughness: 0.18, metalness: 0.35 });
  const water = mesh(new THREE.PlaneGeometry(110, 160, 40, 60), sea, 63, -0.35, -30, scene); water.rotation.x = -Math.PI / 2; water.castShadow = false;
  box(0.5, 0.7, 70, mat("#b59f7a"), 8.2, 0, -22);
  for (let i = 0; i < 12; i++) cyl(0.16, 0.2, 0.9, mat("#3b2f25"), 8.2, 0.75, 6 - i * 5.4);
  /* pastel houses with balconies */
  const colours = ["#f4a6a0", "#8fd3c8", "#ffd27a", "#a9b8f0", "#f7b27a", "#b9e08f", "#f2a7d0"];
  for (let i = 0; i < 9; i++) {
    const z = 4 - i * 6.2, high = 4 + (i % 3) * 0.9;
    const g = building(-11.5, z, 5.6, high, colours[i % colours.length], scene, Math.PI / 2);
    box(4.2, 0.12, 0.7, mat("#fdf6ea"), 0, 2.55, 1.35, g);
    for (let j = 0; j < 9; j++) box(0.06, 0.55, 0.06, mat("#2b3a55", { metalness: 0.6 }), -2 + j * 0.5, 2.9, 1.65, g);
    box(4.2, 0.07, 0.07, mat("#2b3a55", { metalness: 0.6 }), 0, 3.18, 1.65, g);
  }
  /* El Morro style fort at the far end, with sentry boxes and a flag */
  const stone = new THREE.MeshStandardMaterial({ map: noiseTex("#b8a47e", ["#8a7654", "#d8c8a4", "#6d5b3f"], 5), roughness: 0.95 });
  box(34, 6, 5, stone, 0, 3, -62); box(20, 4, 5, stone, -4, 8, -64);
  for (let i = -16; i <= 16; i += 2.6) box(1.3, 0.9, 5.2, stone, i, 6.4, -62);
  for (const x of [-16, 16]) { cyl(1, 1, 2.6, stone, x, 7.2, -59.6); ball(1.05, stone, x, 8.5, -59.6); }
  cyl(0.08, 0.08, 5, mat("#e8e2d4"), 3, 12.4, -64);
  const flag = box(2.4, 1.4, 0.05, mat("#d7263d"), 4.2, 14.1, -64);
  /* arrow slits and a gate in the fort wall */
  for (let i = -14; i <= 14; i += 4) box(0.35, 1.3, 0.1, mat("#4a3b28"), i, 3.6, -59.45);
  box(3.2, 3.4, 0.1, mat("#3b2c1c"), 0, 1.7, -59.45);
  /* barrels and fruit boxes by the house doors, moored rowing boats */
  const wood = mat("#9a6a38"), hoop = mat("#3a3f4c", { metalness: 0.6 });
  for (let i = 0; i < 8; i++) {
    const z = 1 - i * 6.4;
    cyl(0.4, 0.34, 0.9, wood, -8.6, 0.45, z, scene); cyl(0.42, 0.42, 0.07, hoop, -8.6, 0.68, z, scene);
    box(1, 0.55, 1, wood, -8.7, 0.28, z - 1.3);
    for (let j = 0; j < 4; j++) fruit(S, ["mango", "naranja", "coco", "manzana verde"][i % 4], scene, -8.95 + (j % 2) * 0.5, 0.52, z - 1.55 + Math.floor(j / 2) * 0.5);
  }
  for (const [x, z, c] of [[10.5, -14, "#d7263d"], [11.2, -27, "#2a9d4b"], [10.4, -40, "#ffb000"]]) { const b = ball(1, mat(c), x, -0.2, z, scene); b.scale.set(0.8, 0.45, 1.9); const inside = ball(1, mat("#5a3b20"), x, -0.02, z, scene); inside.scale.set(0.62, 0.28, 1.6); }
  /* palms */
  const palms = [];
  for (const [x, z] of [[-7.4, 6], [-7.4, -9], [7, -17], [-7.4, -28], [7, -36], [-7.4, -46]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (let i = 0; i < 6; i++) cyl(0.17 - i * 0.012, 0.2 - i * 0.012, 0.75, mat(i % 2 ? "#8b6a45" : "#7a5b39"), i * i * 0.012, 0.37 + i * 0.72, 0, g);
    const top = new THREE.Group(); top.position.set(0.36, 4.5, 0); g.add(top);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, leaf = new THREE.Group(); leaf.rotation.y = a; top.add(leaf);
      const blade = ball(1, mat(i % 2 ? "#2f9e52" : "#3cb563"), 1.15, -0.18, 0, leaf); blade.scale.set(1.25, 0.06, 0.3); blade.rotation.z = -0.3; }
    for (let i = 0; i < 3; i++) ball(0.2, mat("#7b4f2c"), Math.cos(i * 2.1) * 0.24, -0.2, Math.sin(i * 2.1) * 0.24, top);
    palms.push(top);
  }
  /* bunting, gulls, clouds, a sailing boat far out */
  const bunting = [];
  for (let z = -6; z > -50; z -= 9) for (let i = 0; i < 15; i++) {
    const f = mesh(new THREE.ConeGeometry(0.2, 0.42, 3), mat(colours[(i + Math.abs(z)) % colours.length]), -7 + i, 5.3 - Math.sin(i / 14 * Math.PI) * 0.7, z, scene);
    f.rotation.x = Math.PI; f.castShadow = false; bunting.push(f);
  }
  const gulls = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); scene.add(g);
    const body = ball(0.17, mat("#ffffff"), 0, 0, 0, g); body.scale.set(1.6, 0.8, 0.8);
    const wings = [-1, 1].map(s => { const w = box(0.3, 0.03, 0.75, mat("#eef2f6"), 0, 0.05, s * 0.45, g); return w; });
    gulls.push({ g, wings, i }); }
  const sail = new THREE.Group(); scene.add(sail);
  box(3, 0.7, 1.2, mat("#7a4a2a"), 0, 0, 0, sail); cyl(0.07, 0.07, 3.6, mat("#e8e2d4"), 0, 2, 0, sail);
  const cloth = mesh(new THREE.ConeGeometry(1.5, 3, 3), mat("#fff7ea"), 0.35, 2.3, 0, sail); cloth.scale.z = 0.12;
  const clouds = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-50 + i * 13, 19 + (i % 3) * 3, -72 - (i % 4) * 8); scene.add(g);
    for (let j = 0; j < 4; j++) { const b = mesh(new THREE.SphereGeometry(1.7 - j * 0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), j * 1.7 - 2, (j % 2) * 0.6, 0, g); b.castShadow = false; } clouds.push(g); }
  const pos = water.geometry.attributes.position;
  S.always((dt, t) => {
    const clock = still() ? 0 : t;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(clock * 1.2 + pos.getX(i) * 0.5 + pos.getY(i) * 0.35) * 0.09);
    pos.needsUpdate = true;
    sail.position.set(24, 0.1 + Math.sin(clock) * 0.08, -20 + Math.sin(clock * 0.08) * 18);
    gulls.forEach(({ g, wings, i }) => { const a = clock * 0.25 + i; g.position.set(10 + Math.cos(a) * (5 + i), 7 + i * 0.5 + Math.sin(a * 2) * 0.4, -20 + Math.sin(a) * (7 + i)); g.rotation.y = -a; wings.forEach((w, k) => { w.rotation.x = Math.sin(clock * 7 + i) * 0.5 * (k ? -1 : 1); }); });
    /* a palm close to the camera would hide the stall, so it steps out of the way */
    palms.forEach(p => { const g = p.parent, c = S.camera.position; g.visible = Math.hypot(c.x - g.position.x, c.z - g.position.z) > 7; });
    if (still()) return;
    palms.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.1 + i) * 0.07; });
    bunting.forEach((f, i) => { f.rotation.z = Math.sin(t * 3 + i) * 0.22; });
    flag.rotation.y = Math.sin(t * 2.5) * 0.25;
    clouds.forEach(g => { g.position.x += dt * 0.45; if (g.position.x > 70) g.position.x = -70; });
  });
}

/* ---------- fruit ---------- */
const skins = new Map();
function skin(S, key, base, speck) {
  if (!skins.has(key)) skins.set(key, new S.THREE.MeshStandardMaterial({ map: S.noiseTex(base, speck, 1, 128, 700), roughness: key === "coco" ? 0.95 : 0.38, metalness: 0.02 }));
  return skins.get(key);
}
export function fruit(S, kind, parent, x = 0, y = 0, z = 0) {
  const { THREE, mat, ball, cyl, mesh } = S;
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const stem = (h) => cyl(0.025, 0.035, 0.14, mat("#5d3f21"), 0, h, 0, g);
  const leaf = (h) => { const l = ball(0.12, mat("#3c9a46"), 0.11, h, 0, g); l.scale.set(1.1, 0.2, 0.6); l.rotation.z = 0.4; };
  if (kind === "mango") { const b = ball(0.27, skin(S, "mango", "#f7a823", ["#e2492f", "#ffd54a", "#8fae2b"]), 0, 0.28, 0, g); b.scale.set(0.92, 1.18, 0.85); b.rotation.z = 0.25; stem(0.62); leaf(0.62); }
  else if (kind === "naranja") { ball(0.27, skin(S, "naranja", "#f77f00", ["#ffa436", "#c95f00"]), 0, 0.27, 0, g); stem(0.55); leaf(0.56); }
  else if (kind === "manzana roja" || kind === "manzana verde") {
    const m = kind === "manzana roja" ? skin(S, "roja", "#c81d25", ["#ff6b6b", "#7d0a10", "#f6c453"]) : skin(S, "verde", "#6cbf2c", ["#b9ef6a", "#3f7d14", "#f4f59a"]);
    for (const dx of [-0.07, 0.07]) { const b = ball(0.23, m, dx, 0.26, 0, g); b.scale.set(0.95, 1.05, 1.05); } stem(0.54); leaf(0.55);
  } else if (kind === "coco") {
    ball(0.3, skin(S, "coco", "#6b4423", ["#a3764a", "#3a2312", "#c9a071"]), 0, 0.3, 0, g);
    for (const [a, b] of [[-0.08, 0.4], [0.08, 0.4], [0, 0.28]]) ball(0.035, mat("#1f1209"), a, b, 0.28, g);
  } else if (kind === "piña") {
    const body = ball(0.25, skin(S, "piña", "#d99a1c", ["#7a5210", "#ffd45c", "#7a5210"]), 0, 0.36, 0, g); body.scale.set(1, 1.42, 1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + i * 0.4, yy = 0.18 + i * 0.13, rr = 0.245 - Math.abs(i - 1.5) * 0.025;
      const k = mesh(new THREE.ConeGeometry(0.035, 0.06, 4), mat("#8a6012"), Math.cos(a) * rr, yy, Math.sin(a) * rr, g); k.lookAt(g.position.x, g.position.y + yy, g.position.z); k.rotateX(-Math.PI / 2); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = mesh(new THREE.ConeGeometry(0.055, 0.36 + (i % 3) * 0.06, 4), mat(i % 2 ? "#2f8f3e" : "#45a84f"), Math.cos(a) * 0.07, 0.84, Math.sin(a) * 0.07, g); l.rotation.z = -Math.cos(a) * 0.45; l.rotation.x = Math.sin(a) * 0.45; }
  }
  return g;
}

/* rows of up to ten, five across, so the number is easy to count */
export const spot = (i, gap = 0.62) => [((i % 5) - 2) * gap, Math.floor(i / 5) * gap];
export function crate(S, parent, x, z, wide = 3.5, deep = 1.6) {
  const g = new S.THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const wood = new S.THREE.MeshStandardMaterial({ map: S.noiseTex("#a8733f", ["#d7a56a", "#6b4423"], 2), roughness: 0.85 });
  S.box(wide, 0.12, deep, wood, 0, 0.78, 0, g);
  for (const dz of [-deep / 2, deep / 2]) S.box(wide, 0.2, 0.08, wood, 0, 0.92, dz, g);
  for (const dx of [-wide / 2, wide / 2]) { S.box(0.08, 0.2, deep, wood, dx, 0.92, 0, g); for (const dz of [-deep / 2, deep / 2]) S.box(0.14, 0.8, 0.14, wood, dx, 0.4, dz, g); }
  g.userData.top = 0.84;
  return g;
}
export function awning(S, parent, x, z, a = "#d7263d", b = "#fff4e0", wide = 3.8) {
  const g = new S.THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  for (const dx of [-wide / 2, wide / 2]) S.cyl(0.06, 0.06, 2.7, S.mat("#5d3f21"), dx, 1.35, -0.9, g);
  for (let i = 0; i < 8; i++) { const s = S.box(wide / 8, 0.07, 1.5, S.mat(i % 2 ? a : b), -wide / 2 + wide / 16 + i * wide / 8, 2.75, -0.5, g); s.rotation.x = 0.28; }
  return g;
}

/* the ferry: sits lower with every fruit on board, sails off when the order is right */
export function ferry(S, parent, x, z) {
  const g = new S.THREE.Group(); g.position.set(x, 0.1, z); parent.add(g);
  const hull = S.mat("#1746b8", { roughness: 0.35, metalness: 0.3 }), trim = S.mat("#ffd23f");
  S.box(3.8, 0.55, 2.3, hull, 0, 0.1, 0, g);
  const bow = S.mesh(new S.THREE.ConeGeometry(1.15, 1.3, 4), hull, 0, 0.1, -1.75, g); bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1.65, 1, 0.34);
  S.box(3.9, 0.1, 2.4, trim, 0, 0.42, 0, g);
  const deck = new S.THREE.Group(); deck.position.y = 0.48; g.add(deck);
  S.cyl(0.06, 0.06, 2.2, S.mat("#e8e2d4"), -1.6, 1.5, 0.8, g);
  const pennant = S.box(0.9, 0.5, 0.04, S.mat("#d7263d"), -1.15, 2.35, 0.8, g);
  let load = 0, leaving = 0, done = null;
  S.onFrame((dt, t) => {
    pennant.rotation.y = still() ? 0 : Math.sin(t * 4) * 0.3;
    if (leaving) { leaving += dt; g.position.z -= dt * (2 + leaving * 5); if (leaving > (still() ? 0.1 : 1.8)) { leaving = 0; const d = done; done = null; d && d(); } }
    g.position.y += ((0.1 - load * 0.025) + (still() ? 0 : Math.sin(t * 1.8) * 0.04) - g.position.y) * Math.min(1, dt * 5);
    g.rotation.z = still() ? 0 : Math.sin(t * 1.3) * 0.025;
  });
  return {
    group: g,
    set(items) {
      while (deck.children.length) deck.remove(deck.children[0]);
      load = items.length;
      items.forEach((kind, i) => { const [dx, dz] = spot(i, 0.66); fruit(S, kind, deck, dx, 0, dz - 0.35); });
    },
    sail() { return new Promise(res => { leaving = 0.001; done = res; }); },
    back() { g.position.set(x, 0.1, z); this.set([]); }
  };
}
