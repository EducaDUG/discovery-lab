/* Themed places for Labs: ground to the horizon, scenery all round, moving life and a character
   who walks up to the apparatus. Use worldSet(stage, { theme, radius }) instead of labSet. */
import { T, C, canvasTex, rng, std, mesh, noiseTex, glowSprite, reduced } from "./lab-kit.js?v=1";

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


const THEMES = {
  meadow: { sky: ["#3f8fe0", "#9fd0f5", "#e8f6ff"], ground: "#6fbf4f", pad: 0xc9a66b, props: "trees", motes: 0xfff4a8, hills: 0x5aa84a },
  island: { sky: ["#2f86d6", "#8fd3f4", "#fff0d0"], ground: "#e8cf8e", pad: 0xa97c4f, props: "palms", motes: 0xffffff, hills: 0x3f9b6a, sea: true },
  swamp: { sky: ["#3c6b63", "#8fb89a", "#e6e7b8"], ground: "#4d6b35", pad: 0x6b5636, props: "ferns", motes: 0xd8ff7a, hills: 0x3d5c3a },
  campsite: { sky: ["#1b2a5e", "#6b5ca8", "#ffb27a"], ground: "#5f8a45", pad: 0x8a6a48, props: "pines", motes: 0xffc46b, hills: 0x34406a },
  hall: { sky: ["#cfe3f5", "#e8f1fa", "#ffffff"], ground: "#c9d3df", pad: 0x7b5b3f, props: "hall", motes: 0x9fe8ff },
};

export function worldSet(st, o = {}) {
  const name = THEMES[o.theme] ? o.theme : "hall", th = THEMES[name], R = o.radius || 2.8, rand = rng(o.seed || 11), scene = st.scene;
  scene.background = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); th.sky.forEach((c, i) => gr.addColorStop(i * .3, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new T.Fog(C(th.sky[2]), 24, 85);
  st.hemi.intensity = .42; st.sun.intensity = 1.35; st.renderer.toneMappingExposure = .82; scene.environment = null;
  const Y = -.32;                      /* ground level: the apparatus stands on a low platform */
  const put = (geo, col, x, y, z, rough = .75, shadow = false) => { const m = mesh(geo, std(col, rough), x, y, z, shadow); scene.add(m); return m; };
  const floorTex = name === "hall"
    ? canvasTex(256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#d7dfe9" : "#b9c6d6"; g.fillRect(i * 64, j * 64, 64, 64); } }, [30, 30])
    : noiseTex(th.ground, .22, 3200, [28, 28]);
  const ground = mesh(new T.CircleGeometry(90, 64), new T.MeshStandardMaterial({ map: floorTex, roughness: .95 }), 0, Y, 0, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  put(new T.CylinderGeometry(R, R + .12, .32, 48), th.pad, 0, -.16, 0, .6, true);
  const rim = new T.Mesh(new T.TorusGeometry(R - .06, .03, 8, 80), new T.MeshBasicMaterial({ color: C(0xffd54a) })); rim.rotation.x = Math.PI / 2; rim.position.y = .012; scene.add(rim);

  /* a ring position outside the camera's orbit */
  const at = (min, max) => { const a = rand() * 6.283, d = min + rand() * (max - min); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const ball = new T.IcosahedronGeometry(1, 1), cone = new T.ConeGeometry(1, 1, 9), trunk = new T.CylinderGeometry(.14, .22, 1, 8);
  const sway = [];
  if (name === "hall") {
    for (let i = 0; i < 28; i++) {                     /* walls, windows, shelves of bottles */
      const a = i / 28 * 6.283, x = Math.cos(a) * 14, z = Math.sin(a) * 14, bay = new T.Group(); bay.position.set(x, Y, z); bay.lookAt(0, Y, 0); scene.add(bay);
      bay.add(mesh(new T.BoxGeometry(3.2, 6, .2), std(i % 2 ? 0x2f7f8f : 0xeef3f8, .8), 0, 3, -.1, false));
      if (i % 2) {
        [1.5, 2.6, 3.7].forEach(y => {
          bay.add(mesh(new T.BoxGeometry(2.7, .08, .45), std(0xa9764a, .6), 0, y, .15, false));
          for (let k = 0; k < 6; k++) { const col = [0x35d0ff, 0xff7a3d, 0x2bf0a0, 0xffd54a, 0xc77dff, 0xff5468][(k + i) % 6]; const b = mesh(new T.CylinderGeometry(.12, .14, .34 + rand() * .2, 12), std(col, .15), -1.1 + k * .44, y + .25, .15, false); bay.add(b, mesh(new T.CylinderGeometry(.05, .05, .1, 8), std(0x2b3040, .5), b.position.x, b.position.y + b.geometry.parameters.height / 2 + .05, .15, false)); }
        });
      } else {
        bay.add(mesh(new T.PlaneGeometry(2.4, 2.8), new T.MeshBasicMaterial({ map: canvasTex(128, 160, g => { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#4aa3ef"); gr.addColorStop(1, "#d9f1ff"); g.fillStyle = gr; g.fillRect(0, 0, 128, 160); g.fillStyle = "#4f9d55"; g.beginPath(); g.arc(30, 168, 48, 0, 7); g.arc(100, 175, 56, 0, 7); g.fill(); g.strokeStyle = "#f4f7fb"; g.lineWidth = 7; g.strokeRect(0, 0, 128, 160); g.strokeRect(62, 0, 2, 160); }) }), 0, 3, .02, false));
      }
    }
    for (let i = 0; i < 8; i++) {                      /* side benches with glassware */
      const a = (i + .5) / 8 * 6.283, x = Math.cos(a) * 10.5, z = Math.sin(a) * 10.5;
      put(new T.BoxGeometry(2.2, .12, 1), 0x2b3a57, x, .62, z, .4).lookAt(0, .62, 0);
      put(new T.BoxGeometry(1.9, .9, .7), 0xdfe6ee, x, .13, z).lookAt(0, .13, 0);
      for (let k = 0; k < 3; k++) { const f = put(new T.ConeGeometry(.17, .4, 16), [0x6fe3ff, 0xff9ac2, 0xa6f27a][k], x + (k - 1) * .42 * Math.sin(a), .9, z - (k - 1) * .42 * Math.cos(a), .1); put(new T.CylinderGeometry(.05, .05, .18, 10), 0xe8f4ff, f.position.x, 1.15, f.position.z, .1); }
    }
  } else {
    for (let i = 0; i < 90; i++) {                     /* trees, palms or ferns */
      const [x, z] = at(11, 38), s = .8 + rand() * 1.1, g = new T.Group(); g.position.set(x, Y, z); g.scale.setScalar(s); scene.add(g);
      const green = [0x3f9d45, 0x55b84a, 0x2f8a52, 0x79c144][i % 4];
      if (th.props === "pines") { g.add(mesh(trunk, std(0x6b4a2f, .9), 0, .5, 0, false)); [0, 1, 2].forEach(k => { const c = mesh(cone, std(0x2f6e4a, .9), 0, 1.2 + k * .55, 0, false); c.scale.set(1 - k * .24, 1, 1 - k * .24); g.add(c); }); }
      else if (th.props === "trees") { g.add(mesh(trunk, std(0x7a5434, .9), 0, .5, 0, false)); [[0, 1.45, 0, .75], [.45, 1.15, .1, .5], [-.4, 1.2, -.15, .52]].forEach(([a, b, c, r]) => { const l = mesh(ball, std(green, .85), a, b, c, false); l.scale.setScalar(r); g.add(l); }); }
      else {
        const tall = th.props === "palms" ? 2.4 : 1.6, t = mesh(trunk, std(th.props === "palms" ? 0x9a7348 : 0x5d4a30, .9), 0, tall / 2, 0, false); t.scale.y = tall; g.add(t);
        const crown = new T.Group(); crown.position.y = tall; g.add(crown);
        for (let k = 0; k < 7; k++) { const leaf = new T.Group(); leaf.rotation.y = k / 7 * 6.283; const blade = mesh(cone, std(green, .8), 0, 0, .75, false); blade.scale.set(.2, 1.6, .05); blade.rotation.x = Math.PI / 2 + .3; leaf.add(blade); crown.add(leaf); }
        sway.push(crown);
      }
    }
    for (let i = 0; i < 260; i++) { const [x, z] = at(R + .6, 20), tuft = i % 3; const m = put(tuft ? cone : ball, tuft ? 0x4c9a3c : name === "swamp" ? 0x8c7a5a : [0xff6f91, 0xffd54a, 0xffffff, 0xb58cff][i % 4], x, Y + .08, z, .85); m.scale.set(tuft ? .07 : .08, tuft ? .22 : .08, tuft ? .07 : .08); if (name === "island" && tuft) m.material = std(0xd9b86a, .9); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rand() * .2, m = put(ball, th.hills, Math.cos(a) * 55, Y, Math.sin(a) * 55, 1); m.scale.set(9 + rand() * 6, 4 + rand() * 7, 9 + rand() * 6); }
    if (th.sea) {
      const sea = mesh(new T.RingGeometry(20, 90, 96, 1), new T.MeshStandardMaterial({ map: noiseTex("#2fa9c9", .18, 2000, [14, 14]), roughness: .25, metalness: .2 }), 0, Y + .03, 0, false); sea.rotation.x = -Math.PI / 2; scene.add(sea);
      st.onFrame.push((dt, t) => { if (reduced()) return; sea.material.map.offset.x = t * .012; sea.material.map.offset.y = Math.sin(t * .4) * .02; });
    }
    if (name === "swamp") for (let i = 0; i < 9; i++) { const [x, z] = at(6, 18), w = put(new T.CircleGeometry(1 + rand() * 1.6, 24), 0x35606a, x, Y + .02 + i * .001, z, .08); w.rotation.x = -Math.PI / 2; }
  }

  const clouds = new T.Group(); scene.add(clouds);
  if (name !== "hall") for (let i = 0; i < 12; i++) { const [x, z] = at(22, 45), y = 9 + rand() * 7; for (let k = 0; k < 4; k++) { const m = mesh(ball, std(0xffffff, 1), x + k * 1.1 - 1.6, y + (k % 2) * .4, z, false); m.scale.set(1.3, .7, 1); clouds.add(m); } }
  const motes = [];
  for (let i = 0; i < (name === "swamp" || name === "campsite" ? 30 : 10); i++) { const s = glowSprite(th.motes, .05 + rand() * .05); const [x, z] = at(R, 10); s.position.set(x, .3 + rand() * 3, z); s.userData.p = rand() * 6.283; scene.add(s); motes.push(s); }

  /* the character walks in and stands beside the apparatus, then watches it */
  const spot = o.heroAt || [-(R - .55), .75];   /* [x, z] where the character ends up */
  const hero = makeAthlete(o.kit || 0xff7a3d), end = new T.Vector3(spot[0], 0, spot[1]), from = new T.Vector3(-(R + 4.5), Y, 4.5);
  hero.scale.setScalar(o.heroScale || .95); hero.position.copy(reduced() ? end : from); scene.add(hero);
  st.onFrame.push((dt, t) => {
    if (st.camera.aspect < 1.15) end.set(-R * .5, 0, -R * .55); else end.set(spot[0], 0, spot[1]);
    const dx = end.x - hero.position.x, dz = end.z - hero.position.z, d = Math.hypot(dx, dz);
    if (d > .06) { const step = Math.min(d, dt * 1.7); hero.position.x += dx / d * step; hero.position.z += dz / d * step; hero.position.y = Math.hypot(hero.position.x, hero.position.z) < R ? 0 : Y; hero.rotation.y = Math.atan2(-dx, -dz); hero.userData.pose("walk", 2, dt, t); }
    else { hero.position.y = 0; hero.rotation.y = Math.atan2(hero.position.x, hero.position.z); hero.userData.pose("idle", 0, dt, t); }
    if (reduced()) return;
    motes.forEach(s => { s.position.y += Math.sin(t * .9 + s.userData.p) * dt * .18; });
    sway.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.1 + i) * .05; });
    clouds.rotation.y += dt * .006;
  });
  return { hero, ground };
}

/* A turning "blueprint" bubble that fills an empty build platform until empty() turns false. */
export function blueprint(st, empty, y = 1.1, r = 1.2) {
  const g = new T.Group(); g.position.y = y; st.scene.add(g);
  g.add(new T.Mesh(new T.SphereGeometry(r, 32, 24), new T.MeshBasicMaterial({ color: C(0x35d0ff), transparent: true, opacity: .16, depthWrite: false })));
  g.add(new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(r * 1.02, 2)), new T.LineBasicMaterial({ color: C(0x1f8fd0), transparent: true, opacity: .55 })));
  const ring = new T.Mesh(new T.TorusGeometry(r * 1.35, .04, 8, 80), new T.MeshBasicMaterial({ color: C(0xffd54a) })); g.add(ring);
  st.onFrame.push((dt, t) => { g.visible = empty(); if (reduced()) return; g.rotation.y += dt * .35; ring.rotation.x = Math.PI / 2 + Math.sin(t) * .25; g.position.y = y + Math.sin(t * 1.4) * .06; });
  return g;
}

/* A working chemistry bench around the apparatus (use with theme "hall"): bubbling test tubes,
   a lit burner, flasks and reagent bottles. The middle of the platform stays free. */
export function benchSet(st) {
  const put = (geo, mat, x, y, z, shadow = true) => { const m = mesh(geo, mat, x, y, z, shadow); st.scene.add(m); return m; };
  const glass = () => std(0xeaf6ff, .08, .1, { transparent: true, opacity: .3, depthWrite: false });
  const liquid = (c) => std(c, .2, 0, { transparent: true, opacity: .9 });
  const wood = std(0x8a5a36, .6), metal = std(0x9aa6b8, .35, .7), bubbles = [];
  const fizz = (x, z, y0, h, r) => { for (let i = 0; i < 5; i++) { const b = put(new T.SphereGeometry(.025, 8, 6), std(0xffffff, .2, 0, { transparent: true, opacity: .8 }), x, y0, z, false); b.userData = { x, z, y0, h, r, p: i / 5 }; bubbles.push(b); } };
  /* rack of test tubes, back right */
  put(new T.BoxGeometry(1.5, .08, .34), wood, 1.75, .04, -1.05); put(new T.BoxGeometry(1.5, .06, .34), wood, 1.75, .55, -1.05);
  [-.72, .72].forEach(d => put(new T.BoxGeometry(.06, .55, .3), wood, 1.75 + d, .3, -1.05));
  [0xe5383b, 0xff8a1f, 0xffd54a, 0x35c46a, 0x2f7dd1, 0x8a4fd6].forEach((c, i) => {
    const x = 1.15 + i * .24;
    put(new T.CylinderGeometry(.08, .08, .82, 16), glass(), x, .55, -1.05, false);
    put(new T.CylinderGeometry(.065, .065, .42, 16), liquid(c), x, .34, -1.05);
    if (i % 2 === 0) fizz(x, -1.05, .18, .38, .03);
  });
  /* burner with a flickering flame under a small flask, back left */
  put(new T.CylinderGeometry(.24, .3, .09, 24), metal, -1.75, .045, -1.0); put(new T.CylinderGeometry(.07, .07, .42, 16), metal, -1.75, .3, -1.0);
  const flames = [[0x3f8cff, .11, .36], [0xbfe6ff, .055, .2]].map(([c, r, h]) => put(new T.ConeGeometry(r, h, 16), new T.MeshBasicMaterial({ color: C(c), transparent: true, opacity: .8 }), -1.75, .51 + h / 2, -1.0, false));
  /* conical flasks and stoppered reagent bottles */
  const cone = [[0, 0], [.3, 0], [.28, .06], [.09, .42], [.09, .58]].map(([x, y]) => new T.Vector2(x, y));
  [[-1.0, -1.65, 0xa6f27a], [1.05, -1.75, 0xff9ac2]].forEach(([x, z, c]) => {
    put(new T.LatheGeometry(cone, 24), glass(), x, .01, z, false); put(new T.CylinderGeometry(.16, .27, .2, 24), liquid(c), x, .12, z); fizz(x, z, .05, .2, .1);
  });
  [[-2.35, -.2, 0x8a4a22], [-2.2, .45, 0x2f7dd1], [2.35, -.15, 0x35a06a]].forEach(([x, z, c]) => {
    put(new T.CylinderGeometry(.2, .2, .5, 20), liquid(c), x, .26, z); put(new T.CylinderGeometry(.08, .18, .14, 20), liquid(c), x, .58, z);
    put(new T.CylinderGeometry(.1, .1, .1, 16), std(0x22242c, .5), x, .7, z); put(new T.PlaneGeometry(.24, .18), std(0xffffff, .8), x, .28, z + .205, false);
  });
  const move = (dt, t) => {
    bubbles.forEach(b => { const u = b.userData, k = (t * .55 + u.p) % 1; b.position.set(u.x + Math.sin(k * 11 + u.p * 20) * u.r, u.y0 + k * u.h, u.z + Math.cos(k * 9) * u.r * .5); });
    flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * (9 + i * 4)) * .08; });
  };
  move(0, 0);
  st.onFrame.push((dt, t) => { if (!reduced()) move(dt, t); });
}
