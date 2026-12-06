/* Body Detectives - the Nature-Friendly Farm (a stage inside the anatomy-scene world).
   A meat farm in the countryside that shares its land with wildlife: a river with fish and a rowing boat,
   a frog pond, a hedgerow wildlife corridor joining the wood to the river, a wildflower strip with bees,
   sunny rocks with lizards, birds overhead, cows and sheep in the paddock, a barn, the farmer and the vet.
   Display only: all game logic lives in anatomy-ui.js. */
export const FARM_POS = { x: -58, z: 4 };
export function buildFarm(k) {
  const { THREE, scene, M, mesh, noiseTex, tex, sprite, emojiTex, glowTex, rnd, C } = k;
  const g = new THREE.Group(); g.position.set(FARM_POS.x, 0, FARM_POS.z); scene.add(g);
  const anim = [];
  /* fields: two tones of pasture */
  const field = mesh(new THREE.PlaneGeometry(52, 44), M(0x5c9c3c, { map: noiseTex("#5c9c3c", ["#4b8a30", "#75b24f", "#8fc45e"], 8, 3800) }), 0, .03, 0, false); field.rotation.x = -Math.PI / 2; g.add(field);
  /* river: a wavy ribbon */
  const riverZ = x => 9 + Math.sin(x * .14) * 3.2;
  const RW = 4.6, seg = 80, rg = new THREE.PlaneGeometry(56, RW, seg, 1); rg.rotateX(-Math.PI / 2);
  const rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); rp.setZ(i, rp.getZ(i) + riverZ(x)); rp.setY(i, .09); }
  rg.computeVertexNormals();
  const waterTex = noiseTex("#2f8fc4", ["#62c2ea", "#1f6d9e", "#ffffff"], 6);
  const river = new THREE.Mesh(rg, M(0x2f8fc4, { map: waterTex, roughness: .12, metalness: .25 })); river.receiveShadow = true; g.add(river);
  const bankMat = M(0x8a7a5a, { map: noiseTex("#8a7a5a", ["#6f6046", "#a8966c"], 3) });
  for (let x = -27; x <= 27; x += 1.6) [-1, 1].forEach(s => { const b = mesh(new THREE.SphereGeometry(rnd(.35, .6), 7, 5), bankMat, x + rnd(-.4, .4), .1, riverZ(x) + s * (RW / 2 + .2)); b.scale.y = .45; g.add(b); });
  const stoneMat = M(0x9c958a, { map: noiseTex("#9c958a", ["#7d776d", "#bab3a6"], 2), roughness: .95 });
  /* reeds */
  const reedMat = M(0x5a8a2e);
  for (let i = 0; i < 60; i++) { const x = rnd(-26, 26), s = Math.random() < .5 ? -1 : 1; const r = mesh(new THREE.CylinderGeometry(.03, .05, rnd(.8, 1.6), 4), reedMat, x, .6, riverZ(x) + s * (RW / 2 + rnd(.3, 1))); r.rotation.z = rnd(-.15, .15); g.add(r); }
  /* bridge */
  const bridge = new THREE.Group(); bridge.position.set(-4, 0, riverZ(-4)); g.add(bridge);
  const woodMat = M(0x8a5a32, { map: noiseTex("#8a5a32", ["#6b4325", "#a87244"], 2) });
  for (let i = -4; i <= 4; i++) bridge.add(mesh(new THREE.BoxGeometry(1.8, .15, .5), woodMat, 0, .55 + Math.cos(i / 4 * 1.2) * .3, i * .55));
  /* pond with lily pads + frogs */
  const POND = { x: -15, z: -9 };
  const pond = mesh(new THREE.CircleGeometry(3.4, 32), M(0x2c7fa8, { map: noiseTex("#2c7fa8", ["#5ab8dc", "#1a5c80"], 2), roughness: .1, metalness: .25 }), POND.x, .07, POND.z, false); pond.rotation.x = -Math.PI / 2; g.add(pond);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; g.add(mesh(new THREE.DodecahedronGeometry(rnd(.3, .5), 0), stoneMat, POND.x + Math.cos(a) * 3.6, .15, POND.z + Math.sin(a) * 3.6)); }
  const padMat = M(0x3f9a3a, { roughness: .6 });
  const frogs = [];
  for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28), r = rnd(.6, 2.4); const p = mesh(new THREE.CircleGeometry(.55, 16), padMat, POND.x + Math.cos(a) * r, .1, POND.z + Math.sin(a) * r, false); p.rotation.x = -Math.PI / 2; g.add(p);
    if (i < 3) { const f = sprite(emojiTex("🐸"), 1.5); f.position.set(p.position.x, .6, p.position.z); g.add(f); frogs.push({ s: f, x: p.position.x, z: p.position.z, t: rnd(0, 6) }); } }
  /* woodland (wild home) in the corner */
  const trunkMat = M(0x5e4128), crownMats = [M(0x2c6e2c, { roughness: .75 }), M(0x3d8a35, { roughness: .75 }), M(0x245a24, { roughness: .75 })];
  const tree = (x, z, s = 1) => { g.add(mesh(new THREE.CylinderGeometry(.25 * s, .4 * s, 2.6 * s, 7), trunkMat, x, 1.3 * s, z)); const c = mesh(new THREE.IcosahedronGeometry(1.8 * s, 1), crownMats[(Math.random() * 3) | 0], x, 3.4 * s, z); g.add(c); };
  for (let i = 0; i < 12; i++) tree(rnd(-25, -14), rnd(-21, -15), rnd(.8, 1.3));
  /* hedgerow = wildlife corridor, from the wood down to the river */
  const hedgeMat = M(0x2f7a2c, { map: noiseTex("#2f7a2c", ["#235f22", "#4a9a3e", "#d8e86a"], 2), roughness: .8 });
  for (let z = -15; z <= 4.5; z += 1.1) { const h = mesh(new THREE.SphereGeometry(rnd(.8, 1.1), 10, 8), hedgeMat, -6 + rnd(-.3, .3), .8, z); h.scale.y = 1.1; g.add(h); }
  for (let i = 0; i < 4; i++) tree(-6, -13 + i * 5.5, .7);
  const hedgehog = sprite(emojiTex("🦔"), 1.4); hedgehog.position.set(-4.6, .45, -4); g.add(hedgehog);
  /* paddock with fence, cows and sheep */
  const PAD = { x0: 1, x1: 19, z0: -19, z1: -4 };
  const postMat = M(0xd8c7a6);
  for (let x = PAD.x0; x <= PAD.x1; x += 2) [PAD.z0, PAD.z1].forEach(z => g.add(mesh(new THREE.CylinderGeometry(.08, .1, 1.2, 6), postMat, x, .6, z)));
  for (let z = PAD.z0; z <= PAD.z1; z += 2) [PAD.x0, PAD.x1].forEach(x => g.add(mesh(new THREE.CylinderGeometry(.08, .1, 1.2, 6), postMat, x, .6, z)));
  [[.9, PAD.z0], [.5, PAD.z0], [.9, PAD.z1], [.5, PAD.z1]].forEach(([y, z]) => g.add(mesh(new THREE.BoxGeometry(PAD.x1 - PAD.x0, .07, .07), postMat, (PAD.x0 + PAD.x1) / 2, y, z)));
  [[.9, PAD.x0], [.5, PAD.x0], [.9, PAD.x1], [.5, PAD.x1]].forEach(([y, x]) => g.add(mesh(new THREE.BoxGeometry(.07, .07, PAD.z1 - PAD.z0), postMat, x, y, (PAD.z0 + PAD.z1) / 2)));
  const cowTex = tex(128, 64, (c, w, h) => { c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d1b18"; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(rnd(0, w), rnd(0, h), rnd(8, 20), rnd(6, 14), rnd(0, 3), 0, 7); c.fill(); } });
  const cowMat = M(0xffffff, { map: cowTex, roughness: .8 }), darkMat = M(0x2a2622), pinkMat = M(0xe8a8a0), woolMat = M(0xf2eee4, { roughness: 1 }), hornMat = M(0xe8dcc0);
  const legGeo = new THREE.CylinderGeometry(.09, .08, .8, 6);
  function makeCow() { const a = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(1, 16, 12), cowMat, 0, 1.15, 0); b.scale.set(1.25, .62, .6); a.add(b);
    const hd = mesh(new THREE.BoxGeometry(.5, .5, .45), cowMat, 1.35, 1.4, 0); a.add(hd); a.add(mesh(new THREE.BoxGeometry(.25, .3, .4), pinkMat, 1.65, 1.3, 0));
    [-.18, .18].forEach(z => a.add(mesh(new THREE.ConeGeometry(.05, .25, 5), hornMat, 1.35, 1.75, z)));
    [[.75, .3], [.75, -.3], [-.75, .3], [-.75, -.3]].forEach(([x, z]) => a.add(mesh(legGeo, darkMat, x, .4, z))); return a; }
  function makeSheep() { const a = new THREE.Group();
    for (let i = 0; i < 7; i++) a.add(mesh(new THREE.SphereGeometry(.42, 10, 8), woolMat, rnd(-.45, .45), .95 + rnd(-.12, .15), rnd(-.25, .25)));
    a.add(mesh(new THREE.SphereGeometry(.26, 10, 8), darkMat, .72, 1.1, 0));
    [[.35, .2], [.35, -.2], [-.35, .2], [-.35, -.2]].forEach(([x, z]) => a.add(mesh(new THREE.CylinderGeometry(.06, .05, .6, 5), darkMat, x, .3, z))); return a; }
  const herd = [];
  for (let i = 0; i < 7; i++) { const a = i < 3 ? makeCow() : makeSheep(); a.position.set(rnd(PAD.x0 + 2, PAD.x1 - 2), 0, rnd(PAD.z0 + 2, PAD.z1 - 2)); a.rotation.y = rnd(0, 6); g.add(a);
    herd.push({ a, tx: a.position.x, tz: a.position.z, wait: rnd(0, 4), sp: i < 3 ? .5 : .7 }); }
  /* barn + trough */
  const barn = new THREE.Group(); barn.position.set(22, 0, -12); g.add(barn);
  barn.add(mesh(new THREE.BoxGeometry(5, 3.4, 6), M(0xa8322a, { map: noiseTex("#a8322a", ["#8a2620", "#c04a3a"], 2) }), 0, 1.7, 0));
  const roof = mesh(new THREE.CylinderGeometry(3.3, 3.3, 6.2, 3, 1), M(0x4a3a30), 0, 3.9, 0); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.scale.set(.85, 1, .55); barn.add(roof);
  barn.add(mesh(new THREE.BoxGeometry(.1, 2, 1.8), M(0xf4ead6), -2.52, 1, 0));
  /* wildflower strip along the fence, with bees and butterflies */
  const cols = [0xffffff, 0xffd84a, 0xff6f9f, 0xb58cff, 0xff8a3a];
  for (let i = 0; i < 140; i++) { const f = mesh(new THREE.SphereGeometry(.12, 6, 4), M(cols[i % 5], { roughness: .5 }), rnd(PAD.x0, PAD.x1), .25, PAD.z1 + rnd(.6, 2.6), false); g.add(f); }
  const bugs = []; ["🐝", "🐝", "🐝", "🦋", "🦋"].forEach((e, i) => { const s = sprite(emojiTex(e), 1); g.add(s); bugs.push({ s, a: rnd(0, 6), cx: rnd(4, 16), sp: rnd(.8, 1.5) }); });
  /* sunny rocks with lizards on the far bank */
  const ROCKS = { x: 13, z: 16 };
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.DodecahedronGeometry(rnd(.7, 1.3), 0), stoneMat, ROCKS.x + rnd(-2.5, 2.5), .4, ROCKS.z + rnd(-1.2, 1.2)); r.scale.y = .6; g.add(r); }
  const liz = sprite(emojiTex("🦎"), 1.7); liz.position.set(ROCKS.x, 1.3, ROCKS.z); g.add(liz);
  const tort = sprite(emojiTex("🐢"), 1.4); tort.position.set(ROCKS.x + 2, 1, ROCKS.z + .5); g.add(tort);
  /* far bank meadow trees */
  for (let i = 0; i < 6; i++) tree(rnd(-24, 4), rnd(15, 20), rnd(.8, 1.2));
  /* birds */
  const birds = []; ["🐦", "🐦", "🐦", "🦅", "🦆"].forEach((e, i) => { const s = sprite(emojiTex(e), i === 3 ? 2 : 1.5); g.add(s); birds.push({ s, a: rnd(0, 6), r: rnd(8, 18), y: e === "🦆" ? .5 : rnd(7, 12), sp: rnd(.2, .45), duck: e === "🦆" }); });
  /* jumping fish */
  const jumper = sprite(emojiTex("🐟"), 1.5); jumper.visible = false; g.add(jumper); let jt = -1, jx = 0;
  /* the farmer and the vet */
  const farmer = sprite(emojiTex("🤠"), 2.6); farmer.position.set(-1, 1.2, -1.5); g.add(farmer);
  const bang = sprite(emojiTex("❗", "#ffd23f"), .9); bang.position.set(-1, 2.8, -1.5); g.add(bang);
  const vet = sprite(emojiTex("💉", "#ffffff"), 1.4); vet.position.set(-3.2, 1.1, -7); vet.visible = false; g.add(vet);
  /* "sick" sheep scene (lying down, germs around it) - only shown during the Safe Meat case */
  const sickG = new THREE.Group(); sickG.position.set(-1, 0, -7.5); sickG.visible = false; g.add(sickG);
  const sick = makeSheep(); sick.rotation.z = Math.PI / 2; sick.position.y = .35; sickG.add(sick);
  const germs = []; for (let i = 0; i < 6; i++) { const s = sprite(emojiTex("🦠"), 1.1); sickG.add(s); germs.push({ s, a: i / 6 * 6.28 }); }
  const scope = sprite(emojiTex("🔬", "#ffffff"), 1.2); scope.position.set(1.6, 1.5, 0); sickG.add(scope);
  /* rowing boat + fishing spots (ripple rings) */
  const boat = new THREE.Group(); g.add(boat);
  const hull = mesh(new THREE.BoxGeometry(2.4, .5, 1.1), M(0x9a5a2a, { map: noiseTex("#9a5a2a", ["#7a4320", "#b8743a"], 2) }), 0, .3, 0); boat.add(hull);
  const bow = mesh(new THREE.ConeGeometry(.56, .9, 4), hull.material, 1.6, .3, 0); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; boat.add(bow);
  const kid = sprite(emojiTex("🧒"), 1.6); kid.position.set(-.3, 1.1, 0); boat.add(kid);
  const rod = mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 4), M(0x333333), .5, 1.4, .3); rod.rotation.z = -.8; boat.add(rod);
  const SPOTS = [.18, .5, .82];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 });
  const rings = SPOTS.map(u => { const x = -22 + 44 * u; const r = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 28), ringMat.clone()); r.rotation.x = -Math.PI / 2; r.position.set(x, .14, riverZ(x)); g.add(r); return r; });
  let boatU = 0, boatU0 = 0;
  const setBoat = u => { boatU0 = Math.max(0, Math.min(1, u)); };
  /* clickable hotspots */
  const hot = {};
  const addHot = (name, x, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, 1, z); m.userData.name = name; g.add(m); hot[name] = m; };
  addHot("pond", POND.x, POND.z, 3.6); addHot("hedge", -6, -6, 3); addHot("flowers", 10, -2.4, 3); addHot("rocks", ROCKS.x, ROCKS.z, 3); addHot("river", -18, riverZ(-18), 3); addHot("woods", -20, -18, 4); addHot("farmer", -1, -1.5, 1.6); addHot("herd", 10, -11, 5);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff27a, transparent: true, depthWrite: false, opacity: 0 })); halo.scale.set(9, 9, 1); g.add(halo); let haloT = 0;

  return {
    group: g,
    pick(ray) { const hits = ray.intersectObjects(Object.values(hot), false); return hits.length ? hits[0].object.userData.name : null; },
    centre(name) { const v = new THREE.Vector3(); (name && hot[name] ? hot[name] : g).getWorldPosition(v); return v; },
    update(dt, tm, rd) {
      if (!rd) {
        waterTex.offset.x -= dt * .05;
        frogs.forEach(f => { const h = Math.max(0, Math.sin(tm * 1.6 + f.t)); f.s.position.y = .6 + (h > .96 ? (h - .96) * 25 : 0); });
        herd.forEach(h => { h.wait -= dt; if (h.wait > 0) return; const dx = h.tx - h.a.position.x, dz = h.tz - h.a.position.z, d = Math.hypot(dx, dz);
          if (d < .2) { h.tx = rnd(PAD.x0 + 2, PAD.x1 - 2); h.tz = rnd(PAD.z0 + 2, PAD.z1 - 2); h.wait = rnd(2, 6); return; }
          h.a.position.x += dx / d * h.sp * dt; h.a.position.z += dz / d * h.sp * dt; h.a.rotation.y = Math.atan2(-dz, dx); });
        bugs.forEach(b => { b.a += dt * b.sp; b.s.position.set(b.cx + Math.cos(b.a) * 2.5, .9 + Math.sin(tm * 4 + b.a) * .3, PAD.z1 + 1.6 + Math.sin(b.a * 1.3) * 1.2); });
        birds.forEach(b => { b.a += dt * b.sp; if (b.duck) { const x = -20 + ((b.a * 3) % 40); b.s.position.set(x, .5, riverZ(x) + .8); } else b.s.position.set(Math.cos(b.a) * b.r, b.y + Math.sin(tm + b.a) * .6, Math.sin(b.a) * b.r * .7); });
        hedgehog.position.z = -4 + Math.sin(tm * .25) * 6; liz.position.y = 1.3 + Math.abs(Math.sin(tm * .8)) * .08;
        bang.position.y = 2.8 + Math.sin(tm * 3) * .15;
        germs.forEach(gm => { gm.a += dt; gm.s.position.set(Math.cos(gm.a) * 1.4, .9 + Math.sin(gm.a * 2) * .3, Math.sin(gm.a) * 1.4); });
        rings.forEach((r, i) => { if (!r.visible) return; const s = 1 + ((tm * .8 + i * .3) % 1) * 1.6; r.scale.set(s, s, 1); r.material.opacity = .8 * (1 - (s - 1) / 1.6); });
        if (jt < 0 && Math.random() < dt * .35) { jt = 0; jx = rnd(-22, 22); }
      }
      if (jt >= 0) { jt += dt; const u = jt / 1.1; jumper.visible = true; jumper.position.set(jx + u * 1.5, .3 + Math.sin(u * Math.PI) * 2.2, riverZ(jx)); jumper.material.rotation = -u * 2 + 1; if (u >= 1) { jt = -1; jumper.visible = false; } }
      boatU += (boatU0 - boatU) * Math.min(1, dt * 3); const bx = -22 + 44 * boatU; boat.position.set(bx, .1 + (rd ? 0 : Math.sin(tm * 2) * .05), riverZ(bx));
      const ahead = riverZ(bx + .5) - riverZ(bx); boat.rotation.y = -Math.atan2(ahead, .5); boat.rotation.z = rd ? 0 : Math.sin(tm * 1.7) * .03;
      haloT = Math.max(0, haloT - dt); halo.material.opacity = Math.min(.8, haloT);
    },
    api: {
      setBoat, get boatU() { return boatU0; }, SPOTS,
      spotOn(i, on) { rings[i].visible = on; },
      catchFish(i) { jt = 0; jx = -22 + 44 * SPOTS[i] - .8; },
      sick(on) { sickG.visible = on; vet.visible = on; },
      highlight(name) { if (!hot[name]) return; halo.position.copy(hot[name].position); halo.position.y = 2; haloT = 2; },
    },
  };
}
