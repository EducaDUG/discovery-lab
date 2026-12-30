/* The station above the fjord. The 3D layer only shows what the lab state says. */
import { T, C, makeStage, rng, std, mesh, tag, canvasTex, noiseTex, glassMat, glowSprite, reduced } from "../../../../../../engine/lab-kit.js?v=1";
import { makeAthlete } from "../../../../../../engine/lab-world.js?v=1";
import { photo } from "./eyepiece.js?v=1";

const CAMS = {
  station: { theta: .28, phi: 1.4, dist: 7.6, target: [0, 1.5, -.8] },
  lens: { theta: .55, phi: 1.2, dist: 2.3, target: [-.55, 1.42, -.2] },
  gallery: { theta: -1.02, phi: 1.42, dist: 5.4, target: [3.4, 1.55, -.4] },
  eye: { theta: .55, phi: 1.2, dist: 2.6, target: [-.55, 1.42, -.2] },
  measure: { theta: .05, phi: .85, dist: 3, target: [.55, .95, .1] },
};

export function buildWorld(view, names, ids) {
  const st = makeStage(view, { cam: CAMS.station, limits: { minPhi: .6, maxPhi: 1.52, minDist: 1.8, maxDist: 13 }, sun: 1.5, hemi: .5, exposure: .86, sunPos: [-6, 9, 3], shadowRange: 8, fitAspect: 1.3 });
  if (!st) return null;
  const S = st.scene, rand = rng(21);
  S.environment = null;
  S.background = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d86d8"); gr.addColorStop(.45, "#9fd0f5"); gr.addColorStop(.62, "#f4f7fb"); gr.addColorStop(1, "#6f8ba3"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0xcfe4f4), 30, 120);
  const add = (geo, mat, x, y, z, sh = true) => { const m = mesh(geo, mat, x, y, z, sh); S.add(m); return m; };
  const M = (c, r = .7, m = 0) => std(c, r, m);

  /* ------------------------------------------------ the fjord outside */
  const SEA = -5;
  const seaGeo = new T.PlaneGeometry(200, 160, 80, 60); seaGeo.rotateX(-Math.PI / 2);
  const sea = add(seaGeo, new T.MeshStandardMaterial({ color: C(0x1d5f86), roughness: .18, metalness: .35, flatShading: true }), 0, SEA, -55, false);
  const base = seaGeo.attributes.position.array.slice();
  function mountain(x, z, r, h0) {
    const h = h0 * .62;
    const geo = new T.ConeGeometry(r, h, 22, 14, true), p = geo.attributes.position, col = [];
    const snow = C(0xf4f8ff), rock = C(0x52687a), green = C(0x2f5a45), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), x0 = p.getX(i), z0 = p.getZ(i), up = (y + h / 2) / h;
      const n = Math.sin(x0 * 1.7 + z0 * 2.3) * .5 + Math.sin(x0 * .6 - z0 * .9 + y) * .5;
      const k = 1 + n * .16 * (1 - up * .6);
      p.setXYZ(i, x0 * k, y + n * .35 * (up > .05 && up < .95 ? 1 : 0), z0 * k);
      c.copy(up + n * .12 > .55 ? snow : up + n * .1 > .2 ? rock : green); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    add(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }), x, SEA + h / 2 - .2, z, false);
  }
  [[-34, -44, 20, 22], [-17, -66, 19, 25], [3, -84, 25, 27], [23, -62, 17, 21], [37, -40, 19, 25], [-48, -20, 18, 18], [50, -12, 20, 20], [14, -90, 20, 33], [-30, -88, 24, 30], [-56, 20, 20, 16], [56, 26, 22, 18]].forEach(m => mountain(...m));
  /* pines on the near shore */
  const pineG = new T.ConeGeometry(.7, 2.2, 8), pineM = M(0x1f4d38, .9);
  for (let i = 0; i < 130; i++) { const side = rand() < .5 ? -1 : 1, x = side * (9 + rand() * 20), z = -6 - rand() * 24; const s = .5 + rand() * .9; const m = add(pineG, pineM, x, SEA + 1.1 * s, z, false); m.scale.setScalar(s); }
  [-1, 1].forEach(s => { const bank = add(new T.SphereGeometry(16, 24, 12), M(0x3c5b47, .95), s * 25, SEA - 13.6, -15, false); bank.scale.set(1, .9, 1.4); });
  const boat = new T.Group(); S.add(boat);
  boat.add(mesh(new T.BoxGeometry(2.4, .5, .9), M(0xc8382f, .5), 0, .25, 0, false), mesh(new T.BoxGeometry(.8, .55, .7), M(0xf6f4ed, .5), -.3, .75, 0, false));
  boat.position.set(-14, SEA, -22);
  const birds = [];
  for (let i = 0; i < 7; i++) { const b = new T.Group(); [-1, 1].forEach(s => { const w = mesh(new T.BoxGeometry(.55, .03, .14), M(0xffffff, .6), s * .26, 0, 0, false); b.add(w); }); S.add(b); birds.push({ b, a: i * .9, r: 6 + i * .7, h: 2.6 + rand() * 2.4 }); }
  const clouds = [];
  for (let i = 0; i < 9; i++) { const s = glowSprite(0xffffff, 10 + rand() * 8); s.material.blending = T.NormalBlending; s.material.opacity = .5; s.scale.y *= .34; s.position.set(-50 + i * 12, 9 + rand() * 9, -60 - rand() * 20); S.add(s); clouds.push(s); }

  /* ------------------------------------------------ the station */
  const plank = canvasTex(256, 256, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#c99f6f" : "#bd9264"; g.fillRect(0, i * 32, 256, 31); g.fillStyle = "rgba(70,40,15,.25)"; for (let k = 0; k < 30; k++) g.fillRect(rand() * 256, i * 32 + rand() * 30, 14 + rand() * 30, 1); g.fillRect((i * 97) % 256, i * 32, 2, 31); } }, [4, 3]);
  add(new T.BoxGeometry(11, .2, 6.6), new T.MeshStandardMaterial({ map: plank, roughness: .75 }), 0, -.1, -.1);
  add(new T.BoxGeometry(11.3, .35, 6.9), M(0x38444f, .6, .3), 0, -.36, -.1, false);
  [-4.8, -1.6, 1.6, 4.8].forEach(x => [2.6, -2.8].forEach(z => add(new T.CylinderGeometry(.12, .16, 5, 10), M(0x48545f, .5, .5), x, -2.9, z, false)));
  add(new T.BoxGeometry(10, 1.6, 6), M(0x6b7280, .98), 0, -5.6, -.1, false);
  const steel = M(0x2f3b48, .35, .7);
  for (let x = -5.4; x <= 5.41; x += 1.8) add(new T.BoxGeometry(.09, 3.5, .09), steel, x, 1.75, -3.3);
  [.04, .75, 3.5].forEach(y => add(new T.BoxGeometry(10.9, .09, .11), steel, 0, y, -3.3));
  const pane = new T.Mesh(new T.PlaneGeometry(10.8, 3.4), glassMat(0xbfe2ff, .06)); pane.position.set(0, 1.75, -3.32); S.add(pane);
  for (let i = 0; i < 5; i++) { const beam = add(new T.BoxGeometry(.14, .14, 4.6), M(0x8a5a32, .7), -5 + i * 2.5, 3.6, -1.1, false); beam.rotation.x = .08; }
  /* hanging greenery */
  const leafG = new T.SphereGeometry(.055, 8, 6), leafM = M(0x3f8f45, .8), vines = [];
  [-4.6, -3.1, 2.3, 4.7].forEach((x, i) => { const v = new T.Group(); v.position.set(x, 3.55, -3.05); S.add(v); vines.push(v); for (let k = 0; k < 46; k++) { const m = mesh(leafG, leafM, Math.sin(k * 1.7 + i) * .11 * (1 - k / 70), -k * .024, Math.cos(k * 2.1) * .07, false); m.scale.set(1.6, .45, 1); m.rotation.set(k, k * 2.4, Math.sin(k)); v.add(m); } });

  /* bench */
  const top = M(0xe8ebee, .28, .1);
  add(new T.BoxGeometry(4.3, .09, 1.35), top, 0, .91, 0);
  add(new T.BoxGeometry(4.34, .03, 1.39), M(0x1f8a86, .5), 0, .855, 0);
  [-2.05, -.7, .7, 2.05].forEach(x => [-.55, .55].forEach(z => add(new T.CylinderGeometry(.045, .045, .88, 10), steel, x, .43, z)));

  /* ------------------------------------------------ the microscope */
  const scope = new T.Group(); scope.position.set(-.75, .955, -.1); scope.rotation.y = .35; S.add(scope);
  const white = M(0xeef1f4, .3, .2), dark = M(0x1c232b, .35, .6), brass = M(0xc9a050, .3, .8);
  const P = (geo, mat, x, y, z, par = scope) => { const m = mesh(geo, mat, x, y, z); par.add(m); return m; };
  P(new T.BoxGeometry(.5, .09, .62), dark, 0, .045, 0);
  const arm = P(new T.BoxGeometry(.14, .62, .16), white, 0, .38, -.24); arm.rotation.x = -.08;
  P(new T.BoxGeometry(.13, .15, .36), white, 0, .7, -.1);
  const tube = P(new T.CylinderGeometry(.075, .085, .3, 24), white, 0, .83, .05); tube.rotation.x = .0;
  const eyet = P(new T.CylinderGeometry(.052, .06, .2, 20), dark, 0, 1.04, .0); eyet.rotation.x = -.35;
  const nose = new T.Group(); nose.position.set(0, .66, .05); scope.add(nose);
  P(new T.CylinderGeometry(.105, .085, .055, 30), dark, 0, 0, 0, nose);
  [[.09, 0xd9483b], [.13, 0xf2c032], [.18, 0x2f7fd9]].forEach(([len, col], i) => {
    const a = i * 2.094, o = new T.Group(); o.position.set(Math.sin(a) * .06, -.02, Math.cos(a) * .06); o.rotation.set(Math.cos(a) * .22, 0, -Math.sin(a) * .22); nose.add(o);
    P(new T.CylinderGeometry(.03, .022, len, 18), brass, 0, -len / 2, 0, o);
    P(new T.TorusGeometry(.031, .006, 8, 24), M(col, .4), 0, -len * .35, 0, o).rotation.x = Math.PI / 2;
  });
  P(new T.BoxGeometry(.38, .03, .34), dark, 0, .4, .06);
  const slide = P(new T.BoxGeometry(.24, .008, .09), glassMat(0xcfeee8, .65), 0, .421, .06);
  P(new T.BoxGeometry(.05, .002, .045), M(0xc2558a, .5), 0, .427, .06);
  P(new T.CylinderGeometry(.07, .08, .06, 20), dark, 0, .12, .06);
  const lamp = P(new T.CylinderGeometry(.045, .045, .012, 20), new T.MeshBasicMaterial({ color: C(0xfff0b0) }), 0, .157, .06);
  const glow = glowSprite(0xffe28a, .42); glow.position.set(0, .19, .06); scope.add(glow);
  const knobs = [-1, 1].map(s => { const k = new T.Group(); k.position.set(s * .13, .3, -.24); scope.add(k); P(new T.CylinderGeometry(.085, .085, .06, 28), dark, 0, 0, 0, k).rotation.z = Math.PI / 2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; P(new T.BoxGeometry(.062, .012, .016), white, 0, Math.sin(a) * .085, Math.cos(a) * .085, k).rotation.x = -a; } return k; });
  st.pickable(scope, () => view.dispatchEvent(new CustomEvent("ls-pick", { detail: "scope" })));

  /* ------------------------------------------------ specimens on the bench */
  const onion = new T.Group(); onion.position.set(.35, .955, .12); S.add(onion);
  const half = P(new T.SphereGeometry(.15, 32, 20, 0, 6.283, 0, Math.PI / 2), M(0x8e2f63, .45), 0, 0, 0, onion); half.position.y = 0;
  const cut = canvasTex(128, 128, g => { g.fillStyle = "#f4e9f1"; g.beginPath(); g.arc(64, 64, 63, 0, 6.283); g.fill(); g.strokeStyle = "#9c4d80"; g.lineWidth = 2.5; for (let r = 10; r < 62; r += 9) { g.beginPath(); g.arc(64, 64, r, 0, 6.283); g.stroke(); } });
  const face = new T.Mesh(new T.CircleGeometry(.149, 32), new T.MeshStandardMaterial({ map: cut, roughness: .5 })); face.rotation.x = -Math.PI / 2; face.position.set(.32, .004, .05); onion.add(face);
  onion.add(mesh(new T.ConeGeometry(.04, .09, 10), M(0xb7894f, .9), 0, .18, 0));
  const jar = new T.Group(); jar.position.set(1.05, .955, -.2); S.add(jar);
  P(new T.CylinderGeometry(.17, .17, .42, 28, 1, true), glassMat(0xbfeaff, .22), 0, .21, 0, jar);
  P(new T.CylinderGeometry(.162, .162, .33, 28), glassMat(0x7fd0c0, .3), 0, .17, 0, jar);
  const weed = [];
  [-.05, .04, 0].forEach((x, i) => { const w = new T.Group(); w.position.set(x, .02, (i - 1) * .05); jar.add(w); weed.push(w); for (let k = 0; k < 14; k++) for (let n = 0; n < 3; n++) { const l = mesh(new T.ConeGeometry(.012, .07, 5), M(0x3f9b2f, .7), 0, k * .024, 0, false); l.rotation.set(1.2, n * 2.09 + k * .6, 0, "YXZ"); l.translateY(.03); w.add(l); } });
  const bubbles = Array.from({ length: 14 }, (_, i) => { const b = new T.Mesh(new T.SphereGeometry(.009, 8, 6), glassMat(0xffffff, .8)); b.userData = { p: rand(), x: (rand() - .5) * .2, z: (rand() - .5) * .2 }; jar.add(b); return b; });
  const dish = new T.Group(); dish.position.set(1.6, .955, .28); S.add(dish);
  P(new T.CylinderGeometry(.15, .14, .035, 28), glassMat(0xffffff, .35), 0, .018, 0, dish);
  [.0, .5].forEach((a, i) => { const sw = P(new T.CylinderGeometry(.006, .006, .25, 8), M(0xe8d5b0, .8), 0, .045, i * .05 - .02, dish); sw.rotation.set(0, a, Math.PI / 2); P(new T.SphereGeometry(.016, 10, 8), M(0xffffff, .95), Math.cos(a) * .12, .045, i * .05 - .02 - Math.sin(a) * .12, dish); });
  /* bottles */
  [[-1.75, 0x35b8d0], [-1.55, 0xd08a35], [1.85, 0x6fd06a]].forEach(([x, col], i) => { add(new T.CylinderGeometry(.075, .085, .2, 18), glassMat(col, .65), x, 1.06, -.38 + i * .03); add(new T.CylinderGeometry(.03, .03, .07, 10), dark, x, 1.19, -.38 + i * .03); });
  /* the model cell and its scale bar, standing on the bench for the measuring mission */
  const rulerTex = canvasTex(256, 64, g => { g.fillStyle = "#f6e27a"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#222"; for (let i = 0; i <= 45; i++) g.fillRect(6 + i * 5.4, 0, 2, i % 5 ? 16 : 30); });
  add(new T.BoxGeometry(.72, .012, .09), new T.MeshStandardMaterial({ map: rulerTex, roughness: .5 }), .55, .965, .45);

  /* ------------------------------------------------ the gallery wall (right) */
  const wall = new T.Group(); wall.position.set(4.75, 0, -.5); wall.rotation.y = -Math.PI / 2; S.add(wall);
  wall.add(mesh(new T.BoxGeometry(4.2, 2.9, .12), M(0x22313f, .8), 0, 1.6, -.1));
  const frameTex = (i, state) => {
    const t = canvasTex(320, 260, g => {
      g.fillStyle = state === 2 ? "#0e3b2e" : "#2a3646"; g.fillRect(0, 0, 320, 260);
      const im = photo(ids[i]);
      if (state > 0 && im.complete && im.naturalWidth) { const s = Math.min(im.naturalWidth, im.naturalHeight * 1.5); g.drawImage(im, (im.naturalWidth - s) / 2, 0, s, s / 1.5, 10, 10, 300, 200); }
      else { g.fillStyle = "#8ea3bd"; g.font = "900 110px system-ui"; g.textAlign = "center"; g.fillText("?", 160, 150); }
      g.fillStyle = state === 2 ? "#7dffb4" : "#ffd54a"; g.font = "800 27px system-ui"; g.textAlign = "center";
      g.fillText(state === 2 ? names[i] : "? ? ?", 160, 242);
    });
    return t;
  };
  const frames = ids.map((id, i) => {
    const x = (i % 3 - 1) * 1.3, y = 2.25 - Math.floor(i / 3) * 1.15;
    const rim = mesh(new T.BoxGeometry(1.16, .96, .05), M(0x93a6ba, .3, .8), x, y, 0); wall.add(rim);
    const mat = new T.MeshBasicMaterial({ toneMapped: false });
    const p = new T.Mesh(new T.PlaneGeometry(1.08, .88), mat); p.position.set(x, y, .03); wall.add(p);
    const gl = glowSprite(0x7dffb4, 1.7); gl.position.set(x, y, -.02); gl.material.opacity = 0; wall.add(gl);
    return { mat, gl, x, y, state: -1 };
  });
  const headTag = tag(names.title, "#7dffb4", .95); headTag.position.set(4.55, 3.25, -.5); S.add(headTag);

  /* ------------------------------------------------ the researcher */
  const who = makeAthlete(0xf1f4f7); S.add(who);
  who.traverse(o => { if (o.isMesh && o.geometry.type === "PlaneGeometry") o.visible = false; });
  { const hips = who.userData.hips, trousers = M(0x2b3a57, .8);      /* a lab researcher: trousers and a long white coat */
    hips.children.slice(2).forEach(leg => leg.traverse(o => { if (o.isMesh && o.material.color.r < .75 && o.material.color.g < .75) o.material = trousers; }));
    const coat = mesh(new T.CylinderGeometry(.185, .27, .46, 24, 1, true), new T.MeshStandardMaterial({ color: C(0xf1f4f7), roughness: .6, side: T.DoubleSide }), 0, -.16, 0); coat.scale.z = .74; hips.add(coat); }
  const spots = { station: [-1.95, .75, 2.5], lens: [-1.6, -.75, -.6], eye: [-1.6, -.75, -.6], measure: [1.5, -.85, -.5], gallery: [3.2, .9, 2.0] };
  who.position.set(...[spots.station[0], 0, spots.station[1]]); who.rotation.y = spots.station[2];
  let goal = spots.station, cheer = 0;

  /* ------------------------------------------------ motion */
  let cam = "station", power = 40, focus = 20;
  st.onFrame.push((dt, t) => {
    const still = reduced();
    if (!still) {
      const p = seaGeo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(base[i * 3] * .45 + t) * .12 + Math.sin(base[i * 3 + 2] * .7 + t * 1.4) * .1);
      p.needsUpdate = true;
      boat.position.x = ((t * .7 + 14) % 40) - 20;
      birds.forEach(o => { const a = o.a + t * .18; o.b.position.set(Math.cos(a) * o.r - 3, o.h, -12 + Math.sin(a) * 4); o.b.rotation.y = -a; o.b.children.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * 6 + o.a) * .35); });
      clouds.forEach((c, i) => { c.position.x += dt * (.2 + i * .02); if (c.position.x > 60) c.position.x = -60; });
      vines.forEach((v, i) => v.rotation.z = Math.sin(t * .9 + i) * .05);
      weed.forEach((w, i) => w.rotation.z = Math.sin(t * 1.3 + i * 2) * .12);
      bubbles.forEach(b => { b.userData.p = (b.userData.p + dt * .25) % 1; b.position.set(b.userData.x, .03 + b.userData.p * .3, b.userData.z); });
    }
    nose.rotation.y += (power === 40 ? 0 - nose.rotation.y : power === 100 ? -2.094 - nose.rotation.y : -4.189 - nose.rotation.y) * Math.min(1, dt * 6);
    knobs.forEach(k => k.rotation.x += (focus * .12 - k.rotation.x) * Math.min(1, dt * 8));
    glow.material.opacity = .55 + (still ? 0 : Math.sin(t * 3) * .12);
    const dx = goal[0] - who.position.x, dz = goal[1] - who.position.z, d = Math.hypot(dx, dz);
    if (d > .05) { const step = still ? d : Math.min(d, dt * 1.8); who.position.x += dx / d * step; who.position.z += dz / d * step; who.rotation.y = Math.atan2(-dx, -dz); who.userData.pose("walk", 2, dt, t); }
    else { who.rotation.y += (goal[2] - who.rotation.y) * Math.min(1, dt * 5); who.userData.pose("idle", 0, dt, t); }
    if (cheer > 0) { cheer -= dt; const k = Math.min(1, cheer); who.children[0].children.forEach(c => { if (c.isGroup && c.children.length) c.children.filter(a => a.isGroup && Math.abs(a.position.x) > .2).forEach(a => { a.rotation.z = Math.sign(a.position.x) * 2.3 * k; a.rotation.x = 0; }); }); }
  });

  return {
    st,
    go(view2, snap) { cam = view2; st.flyTo(CAMS[view2] || CAMS.station, snap); goal = spots[view2] || spots.station; st.setOrbit(view2 !== "eye"); },
    set(p, f) { power = p; focus = f; },
    cheer() { cheer = 3; st.burst(new T.Vector3(who.position.x, 2.2, who.position.z), 0xffd54a, 60, 2.4, .12); },
    frames(states) {
      states.forEach((s, i) => {
        const f = frames[i];
        const paint = () => { f.mat.map && f.mat.map.dispose(); f.mat.map = frameTex(i, s); f.mat.needsUpdate = true; };
        if (f.state === s) return;
        const fresh = f.state >= 0 && s === 2; f.state = s; photo(ids[i], paint); paint();
        f.gl.material.opacity = s === 2 ? .4 : 0;
        if (fresh) st.burst(new T.Vector3(4.6, f.y, -.5 + f.x), 0x7dffb4, 40, 1.6, .09);
      });
    },
  };
}
