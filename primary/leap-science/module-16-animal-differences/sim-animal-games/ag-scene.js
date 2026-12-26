/* Animal Games - a sports ground for animal traits, an X-ray booth for backbones and a heat camera for body temperature. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(); scene.background = C("#a8dcf5");
  const camera = new THREE.PerspectiveCamera(38, 1.4, .1, 100);
  scene.add(new THREE.HemisphereLight(C("#ffffff"), C("#6a5a3a"), .72));
  const sl = new THREE.DirectionalLight(C("#fff0d0"), 1.05); sl.position.set(5, 10, 7); sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); Object.assign(sl.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sl.shadow.bias = -.001; scene.add(sl);
  const mats = {}; const M = h => mats[h] || (mats[h] = new THREE.MeshStandardMaterial({ color: C(h), roughness: .75 }));
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, c, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 20, 14), M(c), x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, c, x, y, z, p, n = 14) => mesh(new THREE.CylinderGeometry(a, b, h, n), M(c), x, y, z, p);
  const box = (w, h, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), M(c), x, y, z, p);
  const eyes = (x, y, z, p) => { for (const s of [-1, 1]) { ball(.09, "#ffffff", x, y, s * z, p); ball(.05, "#14213d", x + .06, y, s * (z + .02), p); } };
  const groundM = new THREE.MeshStandardMaterial({ color: C("#6fb548"), roughness: .9 });
  mesh(new THREE.CylinderGeometry(9, 9, .4, 56), groundM, 0, -.2, 0, scene);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (Math.sin(a) < .3) ball(.45 + (i % 3) * .12, ["#2f7d3a", "#3f8f4a"][i % 2], Math.cos(a) * 8.2, .4, Math.sin(a) * 8.2, scene); }
  /* animals face +x; userData.bones is shown by the X-ray */
  const legs = (g, c, x, z, h, r) => { for (const a of [-x, x]) for (const b of [-z, z]) cyl(r, r, h, c, a, h / 2, b, g); };
  const MAKE = {
    elephant: g => { ball(.95, "#9aa4b2", 0, 1.35, 0, g, 1.25, 1, .95); ball(.6, "#9aa4b2", 1.2, 1.75, 0, g); for (const s of [-1, 1]) ball(.5, "#848f9f", 1.05, 1.85, s * .6, g, .25, 1, .8); cyl(.2, .12, 1.3, "#9aa4b2", 1.85, 1.15, 0, g).rotation.z = .25; eyes(1.65, 1.95, .28, g); legs(g, "#848f9f", .65, .45, .9, .25); },
    camel: g => { ball(.7, "#d2a15f", 0, 1.45, 0, g, 1.35, .8, .8); ball(.35, "#d2a15f", -.1, 2, 0, g); cyl(.17, .24, 1.1, "#d2a15f", 1, 1.9, 0, g).rotation.z = -.6; ball(.32, "#d2a15f", 1.4, 2.4, 0, g, 1.4, .9, .9); eyes(1.6, 2.5, .22, g); legs(g, "#b98a4c", .6, .32, 1.1, .1); },
    rabbit: g => { ball(.55, "#e8ded0", 0, .65, 0, g, 1.2, 1, 1); ball(.36, "#e8ded0", .6, 1.1, 0, g); for (const s of [-1, 1]) ball(.14, "#d9c8b4", .5, 1.65, s * .16, g, .6, 2.6, .8); ball(.18, "#ffffff", -.7, .75, 0, g); eyes(.85, 1.18, .18, g); legs(g, "#d9c8b4", .35, .25, .25, .12); },
    fish: g => { ball(.65, "#f08a24", 0, 1, 0, g, 1.5, .9, .5); const t = mesh(new THREE.ConeGeometry(.45, .7, 4), M("#e8711a"), -1.2, 1, 0, g); t.rotation.z = -1.571; t.scale.z = .25; eyes(.65, 1.15, .25, g); },
    frog: g => { ball(.6, "#4fae3a", 0, .55, 0, g, 1.15, .75, 1.1); for (const s of [-1, 1]) { ball(.2, "#4fae3a", .35, 1.05, s * .28, g); ball(.11, "#ffffff", .48, 1.1, s * .28, g); ball(.06, "#14213d", .57, 1.1, s * .28, g); ball(.3, "#3c9130", -.4, .25, s * .6, g, 1.4, .5, .8); ball(.15, "#3c9130", .5, .12, s * .45, g, 1.3, .5, 1); } },
    snake: g => { for (let i = 0; i < 18; i++) ball(.24 - i * .006, i % 3 ? "#7a9c2e" : "#c9b13a", .9 - i * .15, .25, Math.sin(i * .6) * .45, g); ball(.3, "#7a9c2e", 1.15, .35, 0, g, 1.3, .8, 1); eyes(1.3, .5, .17, g); },
    snail: g => { ball(.3, "#c9a27a", .2, .25, 0, g, 3, .7, 1); ball(.55, "#a5522a", -.15, .8, 0, g, 1, 1, .7); ball(.3, "#d8813f", -.15, .8, .28, g, 1, 1, .5); for (const s of [-1, 1]) { cyl(.04, .04, .5, "#c9a27a", .95, .6, s * .14, g); ball(.09, "#14213d", .95, .88, s * .14, g); } },
    spider: g => { ball(.45, "#3b2f4a", -.25, .7, 0, g); ball(.3, "#4a3b5c", .35, .7, 0, g); eyes(.62, .76, .12, g); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = .5 - i * .33; cyl(.05, .05, .8, "#3b2f4a", x, .75, s * .55, g).rotation.x = s * 1.1; cyl(.05, .04, .75, "#3b2f4a", x, .4, s * .98, g).rotation.x = -s * .25; } },
    bird: g => { ball(.55, "#3d7fd1", 0, .9, 0, g, 1.2, .95, .9); ball(.32, "#3d7fd1", .55, 1.45, 0, g); const b = mesh(new THREE.ConeGeometry(.11, .34, 10), M("#f2a01e"), .95, 1.42, 0, g); b.rotation.z = -1.571; eyes(.7, 1.55, .22, g); for (const s of [-1, 1]) { ball(.38, "#2c65ad", -.1, 1, s * .5, g, 1.3, .7, .25); cyl(.05, .05, .45, "#e8711a", 0, .25, s * .18, g); } }
  };
  const BONES = { elephant: [1.35, 2.2], camel: [1.45, 1.8], rabbit: [.65, 1.2], fish: [1, 1.7], frog: [.55, .9], snake: [.25, 2.4], bird: [.9, 1.2] };
  const holder = new THREE.Group(); scene.add(holder);
  const cache = {};
  function animal(n) {
    if (cache[n]) return cache[n]; const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); (MAKE[n] || MAKE.fish)(body);
    const bones = new THREE.Group(); g.add(bones); bones.visible = false;
    if (BONES[n]) { const [y, len] = BONES[n]; for (let i = 0; i < 14; i++) { const x = -len / 2 + i * len / 13, z = n === "snake" ? Math.sin((.9 - x) * 4) * .45 : 0; const v = ball(.085, "#ffffff", x, y + .05, z, bones); v.castShadow = false; if (i > 2 && i < 10 && n !== "snake") { const rib = mesh(new THREE.TorusGeometry(.28, .028, 6, 14, Math.PI), M("#ffffff"), x, y - .22, 0, bones); rib.rotation.y = 1.571; } } }
    g.userData = { body, bones }; return (cache[n] = g);
  }
  /* see-through materials for the X-ray and heat-camera looks */
  const ghost = new THREE.MeshBasicMaterial({ color: C("#4aa8ff"), transparent: true, opacity: .28, depthWrite: false });
  const HOT = new THREE.MeshBasicMaterial({ color: C("#ff5a2a") }), COLD = new THREE.MeshBasicMaterial({ color: C("#3a4fd0") });
  const skin = (g, m) => g.userData.body.traverse(o => { if (o.isMesh) { o.userData.own ??= o.material; o.material = m || o.userData.own; } });
  /* props */
  const booth = new THREE.Group(); scene.add(booth); for (const x of [-2.4, 2.4]) box(.25, 3.4, .25, "#2b3a55", x, 1.7, -.2, booth); box(5.05, .25, .25, "#2b3a55", 0, 3.4, -.2, booth); box(4.6, .08, 1.8, "#2b3a55", 0, .04, 0, booth);
  const beam = mesh(new THREE.BoxGeometry(.06, 3.2, 1.6), new THREE.MeshBasicMaterial({ color: C("#7dffb0"), transparent: true, opacity: .35, depthWrite: false }), 0, 1.6, 0, booth);
  const track = new THREE.Group(); scene.add(track); for (let i = -3; i <= 3; i++) box(.07, .02, 2.4, "#ffffff", i * 1.2, .02, 0, track); box(8.4, .012, 2.4, "#c8663a", 0, .008, 0, track);
  const crate = box(1.1, 1.1, 1.1, "#9a6a3a", 2.6, .55, 0, track);
  let st = { view: "games", show: ["elephant"], look: null, warm: true, t0: 0 }, W = 0, H = 0, dead = false, last = performance.now(), cam = null;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); last = now; const t = now / 1000, calm = reduced();
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    const dark = st.look === "xray" || st.look === "heat"; scene.background.copy(C(dark ? "#101a33" : "#a8dcf5")); groundM.color.copy(C(dark ? "#1c2a48" : "#6fb548"));
    booth.visible = st.view === "xray" || st.view === "heat"; track.visible = st.view === "games"; crate.visible = !!st.crate;
    beam.visible = dark; beam.position.x = calm ? 0 : Math.sin(t * 1.4) * 2.1;
    const n = st.show.length;
    holder.children.slice().forEach(c => { if (!st.show.includes(c.userData.name)) holder.remove(c); });
    st.show.forEach((name, i) => {
      const g = animal(name); g.userData.name = name; if (g.parent !== holder) holder.add(g);
      const cols = n > 4 ? Math.ceil(n / 2) : n, row = n > 4 ? Math.floor(i / cols) : 0;
      g.position.set((i % cols - (cols - 1) / 2) * 2.5, calm ? 0 : Math.abs(Math.sin(t * 2.2 + i)) * (st.hop ? .3 : .06), n > 4 ? row * 3 - 1.5 : 0);
      g.scale.setScalar(n > 1 ? .75 : 1.25); g.rotation.y = n > 1 ? -1.1 : -.35 + (calm ? 0 : Math.sin(t * .5) * .2);
      if (st.run != null && n === 1) { g.position.x = -3.4 + st.run * (st.crate ? 4.4 : 6.8); g.rotation.y = 0; crate.position.x = st.crate ? g.position.x + 2.3 : 2.6; }
      const warm = name === "bird" || name === "rabbit" || name === "elephant" || name === "camel";
      skin(g, st.look === "xray" ? ghost : st.look === "heat" ? (warm ? HOT : COLD) : null); g.userData.bones.visible = st.look === "xray";
    });
    const fit = Math.max(1, 1.35 / camera.aspect), big = n > 4 ? 1.55 : n > 1 ? 1.2 : 1;
    const c = cam || [calm ? 0 : Math.sin(t * .2) * .4, 3.6 * fit * big, 8.6 * fit * big];
    camera.position.set(c[0], c[1], c[2]); camera.lookAt(0, 1, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set(n) { Object.assign(st, n); }, camera(x, y, z) { cam = x == null ? null : [x, y, z]; }, dispose() { dead = true; renderer.dispose(); } };
}
