/* A living town-park route for the Energy and You labs: the player is behind a jointed athlete,
   moving forward, with scenery filled to the horizon on both sides. Scenery stays fixed in the
   world; the hero moves, and the route repeats every PERIOD metres. */
import { T, C, canvasTex, rng, std, mesh, noiseTex, grassTex, glowSprite, glowTex, reduced, makeStage, h } from "../../../../../../../engine/lab-kit.js?v=1";

export const PERIOD = 120;
const up = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* ------------------------------------------------------------------ athlete */
export function makeAthlete(kitColor = 0xff7a3d) {
  const g = new T.Group(), skin = std(0xc98b62, .62), kit = std(kitColor, .45), shorts = std(0x1d2b52, .7), shoe = std(0xf4f6fa, .35), sole = std(0x2bf0a0, .5), hair = std(0x2b1a10, .9);
  const limb = (parent, y, len, r0, r1, mat, x = 0) => {
    const j = new T.Group(); j.position.set(x, y, 0); parent.add(j);
    j.add(mesh(new T.CylinderGeometry(r0, r1, len, 16), mat, 0, -len / 2, 0), mesh(new T.SphereGeometry(r0, 16, 12), mat, 0, 0, 0), mesh(new T.SphereGeometry(r1, 14, 10), mat, 0, -len, 0));
    return j;
  };
  const hips = new T.Group(); hips.position.y = 1.02; g.add(hips);
  hips.add(mesh(new T.SphereGeometry(.2, 24, 16), shorts, 0, .02, 0));
  const spine = new T.Group(); hips.add(spine);
  const profile = [[.001, 0], [.17, .02], [.165, .2], [.23, .44], [.25, .58], [.16, .68], [.07, .72], [.001, .72]].map(p => new T.Vector2(p[0], p[1]));
  const torso = mesh(new T.LatheGeometry(profile, 28), kit, 0, 0, 0); torso.scale.z = .68; spine.add(torso);
  const num = new T.Mesh(new T.PlaneGeometry(.22, .2), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 112, c => { c.fillStyle = "#fff"; c.fillRect(4, 4, 120, 104); c.fillStyle = "#10182c"; c.font = "900 76px system-ui"; c.textAlign = "center"; c.fillText("7", 64, 84); }) })); num.position.set(0, .42, .175); spine.add(num);
  const neck = mesh(new T.CylinderGeometry(.065, .075, .14, 14), skin, 0, .77, 0), head = new T.Group(); head.position.y = .97; spine.add(neck, head);
  const skull = mesh(new T.SphereGeometry(.17, 32, 24), skin.clone(), 0, 0, 0); skull.scale.set(.95, 1.08, 1); head.add(skull);
  const cap = mesh(new T.SphereGeometry(.182, 32, 16, 0, 6.283, 0, 1.65), hair, 0, .012, .012); cap.rotation.x = .45; head.add(cap);
  head.add(mesh(new T.SphereGeometry(.07, 16, 12), hair, 0, .07, .17));
  [-1, 1].forEach(s => { head.add(mesh(new T.SphereGeometry(.035, 10, 8), skin, s * .165, -.01, 0)); head.add(mesh(new T.SphereGeometry(.022, 10, 8), std(0x14161c, .3), s * .06, .02, -.158)); });
  const arms = [-1, 1].map(s => { const u = limb(spine, .56, .33, .075, .055, skin, s * .28); u.add(mesh(new T.CylinderGeometry(.085, .075, .14, 16), kit, 0, -.06, 0)); const f = limb(u, -.33, .3, .055, .04, skin); f.add(mesh(new T.SphereGeometry(.055, 14, 10), skin, 0, -.34, 0)); u.rotation.z = s * .12; return { u, f }; });
  const legs = [-1, 1].map(s => {
    const th = limb(hips, 0, .48, .11, .075, skin, s * .12); th.add(mesh(new T.CylinderGeometry(.125, .105, .24, 18), shorts, 0, -.1, 0));
    const sh = limb(th, -.48, .46, .072, .05, skin), ft = new T.Group(); ft.position.y = -.48; sh.add(ft);
    const top = mesh(new T.SphereGeometry(.09, 20, 14), shoe, 0, 0, -.05); top.scale.set(.95, .75, 1.75); const s2 = mesh(new T.BoxGeometry(.17, .045, .31), sole, 0, -.065, -.05); ft.add(top, s2);
    return { th, sh, ft };
  });
  let phase = 0;
  g.userData = {
    skull, spine, hips,
    /* mode: idle | run | walk | climb | sit | ride */
    pose(mode, speed, dt, t) {
      phase += dt * (mode === "ride" ? speed * 1.1 : mode === "walk" ? 6.5 : mode === "climb" ? 8 : 5 + speed * 1.1);
      const A = mode === "run" ? .95 : mode === "walk" ? .5 : mode === "climb" ? .75 : 0;
      let lean = mode === "run" ? -.2 : mode === "climb" ? -.25 : -.02, hy = 1.02, bob = 0;
      legs.forEach((l, i) => {
        const p = phase + i * Math.PI;
        if (mode === "sit") { l.th.rotation.x = 1.5; l.sh.rotation.x = -1.5; }
        else if (mode === "ride") { l.th.rotation.x = 1.05 + .42 * Math.sin(p); l.sh.rotation.x = -1.3 - .45 * Math.cos(p); }
        else if (mode === "idle") { l.th.rotation.x = 0; l.sh.rotation.x = -.03; }
        else { l.th.rotation.x = A * Math.sin(p) + (mode === "climb" ? .35 : 0); l.sh.rotation.x = -.12 - Math.max(0, Math.cos(p)) * A * 1.7; }
        l.ft.rotation.x = -l.th.rotation.x * .25;
      });
      arms.forEach((a, i) => {
        const p = phase + (1 - i) * Math.PI;
        if (mode === "ride") { a.u.rotation.x = 1.25; a.f.rotation.x = .25; }
        else if (mode === "sit") { a.u.rotation.x = .35; a.f.rotation.x = .9; }
        else if (mode === "idle") { a.u.rotation.x = Math.sin(t * 1.6) * .04; a.f.rotation.x = .18; }
        else { a.u.rotation.x = A * .9 * Math.sin(p); a.f.rotation.x = mode === "walk" ? .35 : 1.35; }
      });
      if (mode === "run") bob = Math.abs(Math.sin(phase)) * .09;
      if (mode === "walk" || mode === "climb") bob = Math.abs(Math.sin(phase)) * .04;
      if (mode === "idle") bob = Math.sin(t * 2) * .008;
      if (mode === "sit") hy = .62;
      if (mode === "ride") { lean = -.62; hy = 1.04; }
      hips.position.y = hy + bob; spine.rotation.x = lean; head.rotation.x = -lean * .7;
    },
  };
  return g;
}

/* ------------------------------------------------------------------ bicycle */
export function makeBike() {
  const g = new T.Group(), frame = std(0x35d0ff, .25, .6), tyre = std(0x14161c, .8), chrome = std(0xdde4ee, .15, .9);
  const tube = (a, b, r, m) => { const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), c = mesh(new T.CylinderGeometry(r, r, d.length(), 10), m); c.position.copy(va).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(c); return c; };
  const wheels = [.68, -.68].map(z => { const w = new T.Group(); w.position.set(0, .42, z); const t1 = mesh(new T.TorusGeometry(.38, .05, 12, 40), tyre); t1.rotation.y = Math.PI / 2; w.add(t1); for (let i = 0; i < 8; i++) { const s = mesh(new T.CylinderGeometry(.006, .006, .74, 6), chrome, 0, 0, 0, false); s.rotation.x = i * Math.PI / 8; w.add(s); } g.add(w); return w; });
  tube([0, .42, .68], [0, .95, .22], .03, frame); tube([0, .95, .22], [0, .42, 0], .03, frame); tube([0, .42, 0], [0, .42, .68], .025, frame);
  tube([0, .42, 0], [0, 1.02, -.5], .032, frame); tube([0, .95, .22], [0, 1.02, -.5], .032, frame); tube([0, .42, -.68], [0, 1.18, -.48], .03, chrome);
  tube([-.3, 1.2, -.48], [.3, 1.2, -.48], .022, tyre);
  g.add(mesh(new T.BoxGeometry(.16, .07, .32), tyre, 0, 1.0, .26));
  const disc = mesh(new T.TorusGeometry(.14, .025, 8, 30), std(0x8a93a3, .3, .8, { emissive: C(0xff3b12), emissiveIntensity: 0 }), .07, .42, .68); disc.rotation.y = Math.PI / 2; g.add(disc);
  g.userData = { wheels, disc, spin(d) { wheels.forEach(w => { w.rotation.x -= d / .42; }); } };
  return g;
}

/* ------------------------------------------------------------------- scenery */
function facadeTex(wall, seed, night) {
  const r = rng(seed);
  return canvasTex(256, 512, (g, w, hh) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, hh);
    for (let y = 26; y < hh - 70; y += 62) for (let x = 20; x < w - 30; x += 58) {
      g.fillStyle = "#f4efe4"; g.fillRect(x - 4, y - 4, 40, 46);
      const gr = g.createLinearGradient(x, y, x + 32, y + 38); const lit = night && r() > .4; gr.addColorStop(0, lit ? "#ffe9a0" : "#9fd2ff"); gr.addColorStop(1, lit ? "#ffb02e" : "#2a4d7c"); g.fillStyle = gr; g.fillRect(x, y, 32, 38);
      g.fillStyle = "#f4efe4"; g.fillRect(x + 15, y, 2, 38); if (r() > .6) { g.fillStyle = ["#e5483b", "#2f9e57", "#ffb02e"][Math.floor(r() * 3)]; g.fillRect(x - 6, y + 40, 44, 7); }
    }
    g.fillStyle = ["#e5483b", "#1f7ae0", "#2f9e57", "#8b4fd0"][Math.floor(r() * 4)]; for (let x = 0; x < w; x += 32) { g.fillRect(x, hh - 70, 16, 16); } g.fillStyle = "#23344f"; g.fillRect(24, hh - 52, w - 48, 52);
  });
}
/* Collect transforms, then draw each kind once with instancing. */
function batcher(scene) {
  const kinds = new Map(), dummy = new T.Object3D();
  return {
    add(key, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, color, shadow = true) {
      let k = kinds.get(key); if (!k) kinds.set(key, k = { geo, mat, list: [], shadow });
      k.list.push([x, y, z, sx, sy, sz, ry, color]);
    },
    build() {
      const chunks = [PERIOD, 0, -PERIOD, -PERIOD * 2].map(off => { const g = new T.Group(); g.userData.off = off; scene.add(g); return g; });
      kinds.forEach((k, key) => {
        const first = new T.InstancedMesh(k.geo, k.mat, k.list.length);
        k.list.forEach((it, i) => { const [x, y, z, sx, sy, sz, ry, color] = it; dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); first.setMatrixAt(i, dummy.matrix); if (color != null) first.setColorAt(i, C(color)); });
        first.castShadow = /^(trunk|leaf|pine|post|archpost)$/.test(key); first.receiveShadow = false; first.frustumCulled = false;
        chunks.forEach((g, n) => { const m = n ? first.clone() : first; if (n) { m.instanceMatrix = first.instanceMatrix; m.instanceColor = first.instanceColor; m.count = first.count; } m.position.z = g.userData.off; m.frustumCulled = false; g.add(m); });
      });
      return chunks;
    },
  };
}
function buildScenery(scene, night) {
  const r = rng(42), B = batcher(scene), pick = a => a[Math.floor(r() * a.length)];
  const long = PERIOD * 4, mid = -PERIOD / 2;
  const ground = mesh(new T.PlaneGeometry(400, long), std(night ? 0x3b5a3a : 0xffffff, .95, 0, { map: grassTex([90, 110]) }), 0, -.02, mid, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const road = mesh(new T.PlaneGeometry(8, long), std(0x555c6b, .85, 0, { map: noiseTex("#9aa0ac", .35, 2400, [2, 120]) }), 0, 0, mid, false); road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  scene.add(ground, road);
  [-1, 1].forEach(s => { const p = mesh(new T.PlaneGeometry(2.4, long), std(0xd9c7a8, .9, 0, { map: noiseTex("#e6d8bd", .25, 1600, [1, 160]) }), s * 5.2, .01, mid, false); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; scene.add(p); });
  const white = std(0xf4f6fa, .7), kerbA = std(0xffffff, .6), box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 10), ball = new T.IcosahedronGeometry(1, 1), cone = new T.ConeGeometry(1, 1, 12);
  for (let z = 0; z > -PERIOD; z -= 4) { B.add("dash", box, white, 0, .015, z, .16, .02, 1.8, 0, null, false); }
  for (let z = 0; z > -PERIOD; z -= 1.5) for (const s of [-1, 1]) B.add("kerb", box, kerbA, s * 4.1, .08, z, .26, .16, 1.45, 0, (Math.round(-z / 1.5) % 2) ? 0xe5483b : 0xf4f6fa);
  /* trees, bushes, flowers */
  const leaf = std(0xffffff, .85), trunk = std(0x7a5236, .9);
  const greens = [0x3f8f3a, 0x55a63f, 0x2f7a46, 0x7bb342, 0xd9822b, 0xe06a8a];
  for (let z = -2; z > -PERIOD; z -= 4.4) for (const s of [-1, 1]) {
    const x = s * (7.4 + r() * 3.2), zz = z + r() * 2, kind = r();
    if (kind < .55) { const h0 = 1.6 + r(), col = pick(greens); B.add("trunk", cyl, trunk, x, h0 / 2, zz, .16, h0, .16); [[0, 0, 0, 1], [.6, -.3, .2, .7], [-.55, -.25, -.2, .75], [.1, .65, 0, .7]].forEach(([a, b, c, k]) => B.add("leaf", ball, leaf, x + a, h0 + .6 + b, zz + c, k, k * .92, k, r() * 6, col)); }
    else if (kind < .8) { const col = pick([0x1f6b3f, 0x2b7d4a, 0x356b2e]); B.add("trunk", cyl, trunk, x, .5, zz, .18, 1, .18); for (let i = 0; i < 4; i++) B.add("pine", cone, leaf, x, 1.3 + i * .65, zz, 1.25 - i * .24, 1.1, 1.25 - i * .24, 0, col); }
    else { for (let i = 0; i < 4; i++) B.add("leaf", ball, leaf, x + (r() - .5) * 1.6, .35, zz + (r() - .5) * 1.6, .55, .45, .55, 0, pick(greens)); }
    for (let i = 0; i < 7; i++) { const fx = s * (6.6 + r() * 1.6), fz = z + r() * 4; B.add("stem", cyl, trunk, fx, .14, fz, .015, .28, .015, 0, null, false); B.add("bloom", ball, leaf, fx, .31, fz, .09, .08, .09, 0, pick([0xff5468, 0xffd54a, 0xffffff, 0xb48bff, 0xff9ac1]), false); }
  }
  /* houses and towers in two rows each side */
  const walls = ["#e8b48a", "#c9d8ea", "#f1d98c", "#d98c7a", "#a8d3b3", "#cbb6e2", "#f4efe4"];
  const faces = walls.map((w, i) => std(0xffffff, .8, 0, Object.assign({ map: facadeTex(w, i + 3, night) }, night ? { emissive: C(0xffffff), emissiveMap: facadeTex(w, i + 3, night), emissiveIntensity: .35 } : {})));
  const roof = std(0xffffff, .7), roofGeo = new T.ConeGeometry(.74, 1, 4);
  for (let z = -4; z > -PERIOD; z -= 8.5) for (const s of [-1, 1]) {
    for (const [dist, tall] of [[15, 1], [25, 2.1]]) {
      const i = Math.floor(r() * faces.length), w = 4 + r() * 2.5, hh = (4 + r() * 4) * tall, x = s * (dist + r() * 3), zz = z + r() * 2.5 - (tall > 1 ? 4 : 0);
      B.add("house" + i, box, faces[i], x, hh / 2, zz, w, hh, 5);
      B.add("roof", roofGeo, roof, x, hh + 1, zz, w, 2 + r(), 5, Math.PI / 4, pick([0xb8442f, 0x8a3b2c, 0x3b5a7a, 0x2f7a63, 0x6d4c8a]));
    }
  }
  /* street furniture: lamps, flags, benches */
  const post = std(0x2b3550, .4, .7), glass = std(0xfff3c4, .2, 0, { emissive: C(0xffd870), emissiveIntensity: night ? 1.6 : .2 });
  for (let z = -5; z > -PERIOD; z -= 12) for (const s of [-1, 1]) {
    B.add("post", cyl, post, s * 6.3, 2, z, .08, 4, .08); B.add("arm", box, post, s * 5.8, 3.95, z, 1.1, .08, .08); B.add("lamp", ball, glass, s * 5.3, 3.78, z, .22, .26, .22, 0, null, false);
    B.add("flag", box, roof, s * 6.3 - s * .4, 3.1, z + .1, .62, .9, .04, 0, pick([0xff5468, 0x35d0ff, 0xffd54a, 0x2bf0a0]));
    B.add("seat", box, trunk, s * 5.9, .5, z - 6, .6, .08, 1.8); B.add("seat", box, trunk, s * 6.2, .85, z - 6, .08, .5, 1.8); [-.7, .7].forEach(d => B.add("bleg", box, post, s * 5.9, .25, z - 6 + d, .5, .5, .08));
  }
  /* arches with bunting that the player runs under */
  for (let z = -20; z > -PERIOD; z -= 40) {
    for (const s of [-1, 1]) B.add("archpost", cyl, post, s * 4.6, 2.6, z, .14, 5.2, .14);
    for (let i = 0; i <= 18; i++) { const x = -4.6 + i * .511, sag = Math.sin(i / 18 * Math.PI) * .45; B.add("bunt", new T.ConeGeometry(.2, .42, 3), roof, x, 5.05 - sag - .22, z, 1, -1, .25, 0, [0xff5468, 0xffd54a, 0x2bf0a0, 0x35d0ff, 0xb48bff][i % 5], false); }
    B.add("banner", box, roof, 0, 5.3, z, 9.4, .34, .1, 0, 0xff7a3d);
  }
  /* cheering crowd */
  const cloth = std(0xffffff, .8), skin = std(0xc98b62, .7);
  for (let z = -18; z > -PERIOD; z -= 40) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = s * (6.5 + (i % 3) * .55), zz = z - i * .5 + r(); B.add("body", new T.CylinderGeometry(.18, .24, .8, 10), cloth, x, .5, zz, 1, 1, 1, 0, pick([0xff5468, 0x35d0ff, 0xffd54a, 0x2bf0a0, 0xb48bff, 0xff9a3d])); B.add("head", ball, skin, x, 1.1, zz, .17, .18, .17); }
  const chunks = B.build();
  /* far hills, mountains, clouds, balloons */
  const far = new T.Group();
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, m = mesh(new T.ConeGeometry(14 + r() * 16, 14 + r() * 22, 7), std(pick([0x5c7fa8, 0x6f93b8, 0x4f7a8c]), 1, 0, { flatShading: true }), s * (48 + r() * 60), 0, 20 - i * 11, false); m.position.y = m.geometry.parameters.height / 2 - 2; far.add(m); const snow = mesh(new T.ConeGeometry(m.geometry.parameters.radius * .32, m.geometry.parameters.height * .32, 7), std(0xf4f8ff, .9), m.position.x, m.position.y + m.geometry.parameters.height * .34 + .1, m.position.z, false); far.add(snow); }
  const cloudM = std(0xffffff, 1, 0, { transparent: true, opacity: night ? .25 : .93, emissive: C(0x6f8fb8), emissiveIntensity: .35 });
  const clouds = [...Array(14)].map(() => { const c = new T.Group(); for (let i = 0; i < 5; i++) c.add(mesh(new T.SphereGeometry(2 + r() * 2, 12, 10), cloudM, i * 2.6 - 5, r(), r() * 2, false)); c.position.set((r() - .5) * 140, 26 + r() * 14, -r() * 200); c.scale.y = .55; far.add(c); return c; });
  const balloons = [0xff5468, 0xffd54a, 0x2bf0a0].map((col, i) => { const b = new T.Group(); const e = mesh(new T.SphereGeometry(2.4, 24, 18), std(col, .5), 0, 0, 0, false); e.scale.y = 1.2; b.add(e, mesh(new T.BoxGeometry(.8, .6, .8), std(0x7a5236, .9), 0, -3.8, 0, false)); b.position.set([-18, 22, -30][i], 16 + i * 4, -60 - i * 35); far.add(b); return b; });
  scene.add(far);
  return { far, clouds, balloons, chunks };
}

/* A world attached to a .lk-view element. o.night for the pedal game. */
export function makeWorld(host, o = {}) {
  const night = !!o.night;
  const st = makeStage(host, { orbit: false, sway: false, shadowRange: 16, fov: 55, hemi: night ? .5 : .95, sun: night ? .7 : 2.1, sunColor: night ? 0x9db8ff : 0xfff0d0, skyLight: night ? 0x50679a : 0xcfe8ff, groundLight: 0x5c6b3c, exposure: night ? 1.1 : .95 });
  if (!st) return null;
  st.scene.background = canvasTex(8, 512, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); const c = night ? ["#030716", "#16254d", "#41508a"] : ["#1e6fd9", "#79c3ff", "#e8f6ff"]; gr.addColorStop(0, c[0]); gr.addColorStop(.35, c[1]); gr.addColorStop(.56, c[2]); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
  st.scene.fog = new T.Fog(C(night ? 0x17244a : 0xcfe9ff), 45, 190);
  const sc = buildScenery(st.scene, night);
  if (night) { const n = 500, p = new Float32Array(n * 3), r = rng(9); for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * 300; p[i * 3 + 1] = 20 + r() * 90; p[i * 3 + 2] = -r() * 300; } const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(p, 3)); const stars = new T.Points(geo, new T.PointsMaterial({ size: .8, map: glowTex(), transparent: true, depthWrite: false, fog: false })); sc.far.add(stars); }
  /* camera: behind the hero by default; drag to look round; the view stays where it is left */
  let slow = 0, tier = 0;
  st.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25)); st.sun.shadow.mapSize.set(1024, 1024);
  const view = { yaw: 0, mode: 0, look: new T.Vector3(0, 1.3, -4), pos: new T.Vector3(0, 3, 6) };
  let down = false, lx = 0;
  st.canvas.addEventListener("pointerdown", e => { down = true; lx = e.clientX; });
  addEventListener("pointerup", () => { down = false; });
  st.canvas.addEventListener("pointermove", e => { if (down) { view.yaw = Math.max(-2.6, Math.min(2.6, view.yaw - (e.clientX - lx) * .008)); lx = e.clientX; } });
  const SEATS = [[4.6, 2.5], [8, 5.5], [3.2, 1.7]];
  st.follow = (hero, dt, extra = 0) => {
    const [d, hh] = SEATS[view.mode], a = view.yaw, fit = Math.max(1, 1.2 / st.camera.aspect);
    const want = new T.Vector3(hero.x + Math.sin(a) * d * fit, hero.y + hh * fit, hero.z + Math.cos(a) * d * fit);
    const k = reduced() ? 1 : 1 - Math.exp(-dt * 8);
    view.pos.lerp(want, k); view.look.lerp(new T.Vector3(hero.x * .6, hero.y + .55, hero.z - 3 - extra), k);
    st.camera.position.copy(view.pos); st.camera.lookAt(view.look);
    st.sun.position.set(hero.x + 7, hero.y + 14, hero.z + 6); st.sun.target.position.set(hero.x, hero.y, hero.z - 3);
    sc.far.position.z = Math.round((hero.z + 90) / 1) - 90;
    sc.chunks.forEach(g => { g.visible = g.userData.off - PERIOD < hero.z + 25 && g.userData.off > hero.z - 190; });
    /* drop sharpness, then shadows, on a slow computer */
    slow = dt > .045 ? slow + dt : Math.max(0, slow - dt * .5);
    if (slow > 1.5 && tier < 2) { tier++; slow = 0; if (tier === 1) st.renderer.setPixelRatio(.75); else st.sun.castShadow = false; }
    if (!reduced()) { sc.clouds.forEach((c, i) => { c.position.x += dt * (.4 + i % 3 * .2); if (c.position.x > 80) c.position.x = -80; }); sc.balloons.forEach((b, i) => { b.position.y += Math.sin(st.t * .7 + i * 2) * dt * .4; }); }
  };
  /* move the whole view back by one period without any visible jump */
  st.wrap = hero => { if (hero.position.z < -PERIOD) { hero.position.z += PERIOD; view.pos.z += PERIOD; view.look.z += PERIOD; return PERIOD; } return 0; };
  st.view = view;
  st.seatButton = (label) => { const b = h("button", "en-seat", label); b.type = "button"; b.addEventListener("click", () => { view.mode = (view.mode + 1) % SEATS.length; view.yaw = 0; }); return b; };
  return st;
}

/* ----------------------------------------------------------- shared overlay */
let cssDone = false;
export function energyCSS() {
  if (cssDone) return; cssDone = true;
  const s = document.createElement("style");
  s.textContent = `.en-view{height:clamp(420px,74vh,680px)!important}
.en-bars{position:absolute;right:10px;top:54px;display:flex;gap:8px;padding:10px;border-radius:16px;background:rgba(8,12,24,.72);backdrop-filter:blur(6px);z-index:2;pointer-events:none}
.en-bar{display:grid;justify-items:center;gap:4px;font:800 .66rem system-ui;color:#dfeaff;width:58px;text-align:center}
.en-tube{width:26px;height:120px;border-radius:14px;background:rgba(255,255,255,.12);overflow:hidden;display:flex;align-items:flex-end;box-shadow:inset 0 0 0 2px rgba(255,255,255,.22)}
.en-tube i{display:block;width:100%;height:0;box-shadow:0 0 14px currentColor;background:currentColor}
.en-bar b{font-size:.82rem;color:#fff}
.en-hold{position:absolute;right:12px;bottom:60px;z-index:4;min-width:190px;min-height:70px;border-radius:999px;border:4px solid #fff;background:linear-gradient(135deg,#ffc840,#ff5d2e);color:#1a0d00;font:900 1.15rem system-ui;cursor:pointer;touch-action:none;user-select:none;box-shadow:0 8px 0 #8a3410,0 0 30px rgba(255,150,60,.6)}
.en-hold.on{transform:translateY(5px);box-shadow:0 3px 0 #8a3410,0 0 46px rgba(255,200,80,.95)}
.en-seat{position:absolute;left:10px;bottom:58px;z-index:4;min-height:44px;padding:0 1em;border-radius:999px;border:2px solid #fff;background:rgba(8,12,24,.75);color:#fff;font:800 .85rem system-ui;cursor:pointer}
@media(max-width:560px){.en-bars{left:8px;right:8px;justify-content:space-around;top:46px;padding:6px}.en-tube{height:58px}.en-hold{min-width:150px;bottom:92px}.en-seat{bottom:172px}}`;
  document.head.append(s);
}
export function energyBars(view, items) {
  const box = h("div", "en-bars"), out = {};
  items.forEach(([id, label, color]) => { const w = h("div", "en-bar"), tube = h("div", "en-tube"), fill = h("i"), val = h("b"); fill.style.color = color; tube.append(fill); w.append(val, tube, h("span", null, label)); box.append(w); out[id] = (value, max, text) => { fill.style.height = Math.max(0, Math.min(100, value / max * 100)) + "%"; if (val.textContent !== text) val.textContent = text; }; });
  view.append(box); return out;
}
/* A big press-and-hold button: pointer, Space, Enter or Up arrow. */
export function holdButton(view, label) {
  const b = h("button", "en-hold", label); b.type = "button"; let held = false;
  const set = v => { held = v; b.classList.toggle("on", v); };
  b.addEventListener("pointerdown", e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} set(true); });
  ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(n => b.addEventListener(n, () => set(false)));
  b.addEventListener("keydown", e => { if ([" ", "Enter", "ArrowUp"].includes(e.key)) { e.preventDefault(); set(true); } });
  b.addEventListener("keyup", () => set(false));
  view.append(b);
  return { el: b, get held() { return held; }, label(t) { if (b.textContent !== t) b.textContent = t; }, release() { set(false); } };
}
export { up, glowSprite };
