/* Camp Sense Explorers - the 3D forest camp (vendored Three.js + kit controller + Kenney CC0 models).
   The student walks an explorer with the arrow keys (Space = jump) around a camp: tent, campfire,
   river with a waterfall, a sense trail with 5 glowing clues, a Body Lab ring, tree stumps with stars,
   and Max the dog, who follows the explorer and acts out what he needs.
   The scene only DISPLAYS state and reports where the explorer is; game logic lives in camp-ui.js. */
import { loadThree, loadModel, cloneModel } from "../../../../engine/game/assets.js?v=25";
import { createController } from "../../../../engine/game/controller.js?v=22";

const CHAR = new URL("../../../../engine/game/models/kenney-platformer/character.glb", import.meta.url).href;
const U = p => new URL("./models/" + p, import.meta.url).href;

/* places in the world (x, z) */
export const SPOTS = {
  spawn: [0, 22],
  bird: [-19, -12], flower: [-21, 8], berry: [-9, 19], cone: [11, 21], butterfly: [15, -13],
  lab: [-2, -24], max: [13, 4],
  bowl: [10, -2], water: [21, 6], tent: [-8, -3], ball: [4, 10], rug: [2, 2],
};
export const STUMPS = [[-28, -2, 1.2], [-30, 4, 2.2], [-27, 11, 3.2], [24, 18, 1.2], [28, 22, 2.2], [-12, -32, 1.4], [-6, -36, 2.6]];

export async function initScene(view, cb = {}) {
  let THREE;
  try { THREE = await loadThree(); } catch (e) { return null; }
  try { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) return null; } catch (e) { return null; }
  const reduced = cb.reduced || (() => false);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xd8eef3, 60, 230);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 700);
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const noise = (base, specks, rep, n = 3000) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = specks[(Math.random() * specks.length) | 0]; g.globalAlpha = rnd(.08, .35); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rnd(1, 4.5), 0, 7); g.fill(); } g.globalAlpha = 1; }, rep);
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(color), roughness: .85 }, o));
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
  const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.4)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const emojiTex = (e, bg) => tex(128, 128, g => { if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(); }
    g.font = "76px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 70); });
  const sprite = (t, s = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(s, s, s); return sp; };
  const labelTex = (txt, col) => tex(512, 128, g => { g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(8, 14, 496, 100, 50) : g.rect(8, 14, 496, 100); g.fill(); g.lineWidth = 8; g.strokeStyle = "#fff"; g.stroke();
    g.fillStyle = "#fff"; g.font = "800 50px 'Segoe UI Emoji','Segoe UI',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 66); });

  /* ---------- sky, sun, ground ---------- */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(560, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false,
    map: tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f7fd0"); gr.addColorStop(.45, "#8fd0ef"); gr.addColorStop(.58, "#fff1cf"); gr.addColorStop(1, "#bfe6c0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
  scene.add(new THREE.HemisphereLight(0xdcefff, 0x5b8a3c, .85));
  const sun = new THREE.DirectionalLight(0xffe7bf, 2); sun.position.set(-26, 40, 22); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 }); sun.shadow.bias = -.0006; scene.add(sun); scene.add(sun.target);
  const ground = mesh(new THREE.CircleGeometry(260, 72), M(0x4f9439, { map: noise("#4f9439", ["#3c7d2c", "#6cb048", "#8cc65c", "#2f6522"], 16, 4500) })); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; scene.add(ground);
  const dirt = M(0xc8ac7c, { map: noise("#c8ac7c", ["#a98c5c", "#dccaa0", "#8f764a"], 3) });
  const clearing = mesh(new THREE.CircleGeometry(12, 48), dirt, 0, .02, 2); clearing.rotation.x = -Math.PI / 2; scene.add(clearing);
  /* winding trail joining the clues */
  const trail = [SPOTS.spawn, SPOTS.berry, SPOTS.flower, [-24, -2], SPOTS.bird, SPOTS.lab, SPOTS.butterfly, [20, 4], SPOTS.cone, SPOTS.spawn];
  for (let i = 0; i < trail.length - 1; i++) { const [a, b] = [trail[i], trail[i + 1]]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6);
    for (let k = 0; k < n; k++) { const t = k / n, d = mesh(new THREE.CircleGeometry(rnd(.9, 1.3), 10), dirt, a[0] + (b[0] - a[0]) * t + rnd(-.3, .3), .03, a[1] + (b[1] - a[1]) * t + rnd(-.3, .3)); d.rotation.x = -Math.PI / 2; scene.add(d); } }

  /* mountains on the horizon */
  const mtnMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
  const mtnGeo = (r, h) => { const geo = new THREE.ConeGeometry(r, h, 9, 6), pos = geo.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), f = (y + h / 2) / h; if (f > .02 && f < .98) pos.setXYZ(i, pos.getX(i) * rnd(.9, 1.1), y + rnd(-1, 1) * h * .03, pos.getZ(i) * rnd(.9, 1.1));
      cols.push(...(f > .7 ? [.97, .98, 1] : f > .45 ? [.5, .5, .52] : [.3, .48, .25])); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); return geo; };
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28 + rnd(-.1, .1), r = rnd(170, 210), H = rnd(50, 105); const m = new THREE.Mesh(mtnGeo(rnd(38, 58), H), mtnMat); m.position.set(Math.cos(a) * r, H / 2 - 3, Math.sin(a) * r); scene.add(m); }

  /* ---------- river + waterfall ---------- */
  const waterTex = tex(128, 256, (g, w, h) => { g.fillStyle = "#3aa7d8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${rnd(.15, .45)})`; g.lineWidth = rnd(1, 3); const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 10, x, y + rnd(14, 30)); g.stroke(); } });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(2, 14);
  const river = mesh(new THREE.PlaneGeometry(9, 160), new THREE.MeshStandardMaterial({ map: waterTex, color: C(0x7fd0ff), roughness: .15, metalness: .1, transparent: true, opacity: .9 }), 23, .06, 0); river.rotation.x = -Math.PI / 2; river.castShadow = false; scene.add(river);
  const rockM = M(0x8a8f93, { map: noise("#8a8f93", ["#6c7176", "#a5aaae", "#5a5e62"], 2), flatShading: true });
  const cliff = mesh(new THREE.DodecahedronGeometry(16, 1), rockM, 25, 2, -66); cliff.scale.set(1.3, 1.1, .7); scene.add(cliff);
  const fallTex = waterTex.clone(); fallTex.needsUpdate = true; fallTex.repeat.set(2, 3);
  const fall = mesh(new THREE.PlaneGeometry(8, 17), new THREE.MeshBasicMaterial({ map: fallTex, color: 0xe8f8ff, transparent: true, opacity: .92 }), 23, 8.5, -55); fall.castShadow = false; scene.add(fall);
  const mist = []; for (let i = 0; i < 26; i++) { const s = sprite(glowTex, rnd(2, 4)); s.material.opacity = .5; s.position.set(23 + rnd(-4, 4), rnd(.5, 3), -54 + rnd(-1, 2)); scene.add(s); mist.push(s); }
  for (let i = 0; i < 26; i++) { const z = rnd(-70, 70), side = i % 2 ? 18 : 28; const r = mesh(new THREE.DodecahedronGeometry(rnd(.6, 1.5), 0), rockM, side + rnd(-1, 1), .3, z); scene.add(r); }

  /* ---------- camp: tent, campfire, logs, bowl, ball ---------- */
  const camp = new THREE.Group(); scene.add(camp);
  const tent = mesh(new THREE.ConeGeometry(5, 5.5, 4, 1, false), M(0xe0566b, { roughness: .7, map: noise("#e0566b", ["#c9465b", "#f07385"], 1, 900) }), SPOTS.tent[0], 2.75, SPOTS.tent[1] - 3); tent.rotation.y = Math.PI / 4; camp.add(tent);
  const door = mesh(new THREE.PlaneGeometry(2.4, 3.2), M(0x5a2430), SPOTS.tent[0], 1.6, SPOTS.tent[1] + .55); door.castShadow = false; camp.add(door);
  const logM = M(0x7a5232, { map: noise("#7a5232", ["#5b3a20", "#946a42"], 1) });
  [[-3, 2.2, 0], [3, 2.2, 0], [0, 6, 1.57]].forEach(([x, z, r]) => { const l = mesh(new THREE.CylinderGeometry(.45, .45, 4, 10), logM, x, .45, z); l.rotation.z = Math.PI / 2; l.rotation.y = r; camp.add(l); });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; camp.add(mesh(new THREE.DodecahedronGeometry(.42, 0), rockM, Math.cos(a) * 1.3, .25, 2 + Math.sin(a) * 1.3)); }
  for (let i = 0; i < 4; i++) { const w = mesh(new THREE.CylinderGeometry(.12, .14, 1.8, 6), logM, 0, .3, 2); w.rotation.z = 1.2; w.rotation.y = i * 1.57; camp.add(w); }
  const fireLight = new THREE.PointLight(0xff8a3a, 2.2, 16, 2); fireLight.position.set(0, 1.4, 2); camp.add(fireLight);
  const flames = []; const fireTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,240,170,1)"); r.addColorStop(.45, "rgba(255,140,40,.8)"); r.addColorStop(1, "rgba(255,60,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.userData.t = Math.random(); camp.add(s); flames.push(s); }
  const bowl = mesh(new THREE.CylinderGeometry(.75, .5, .4, 20), M(0x2f8fe0, { roughness: .3 }), SPOTS.bowl[0], .2, SPOTS.bowl[1]); camp.add(bowl);
  const kibble = mesh(new THREE.CylinderGeometry(.62, .62, .06, 20), M(0x9b5e2b), SPOTS.bowl[0], .38, SPOTS.bowl[1]); kibble.visible = false; camp.add(kibble);
  const ball = mesh(new THREE.SphereGeometry(.38, 16, 12), M(0xd8f03a, { roughness: .5 }), SPOTS.ball[0], .38, SPOTS.ball[1]); camp.add(ball);
  const rug = mesh(new THREE.CircleGeometry(1.6, 24), M(0x8a5bd6), SPOTS.rug[0], .05, SPOTS.rug[1] + 4); rug.rotation.x = -Math.PI / 2; camp.add(rug);

  /* ---------- glowing rings: clues, body lab, Max ---------- */
  const rings = {};
  const makeRing = (id, [x, z], col, icon, label) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const c = C(col);
    const disc = mesh(new THREE.CylinderGeometry(2, 2.2, .18, 36), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .4, roughness: .4 })); disc.position.y = .09; disc.castShadow = false; g.add(disc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 6, 28, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 3; g.add(beam);
    const ic = sprite(emojiTex(icon, col), 2.2); ic.position.y = 3.2; g.add(ic);
    let lab = null; if (label) { lab = sprite(labelTex(label, col), 1); lab.scale.set(5, 1.25, 1); lab.position.y = 5.2; g.add(lab); }
    return rings[id] = { id, g, disc, beam, ic, lab, x, z, done: false, pulse: 0 };
  };
  const CLUE_ICON = { bird: "🐦", flower: "🌸", berry: "🍓", cone: "🌰", butterfly: "🦋" };
  Object.entries(CLUE_ICON).forEach(([k, e]) => makeRing(k, SPOTS[k], "#f5a623", e));
  makeRing("lab", SPOTS.lab, "#8e5cf0", "💓", cb.labels?.lab || "Body Lab");
  makeRing("max", SPOTS.max, "#16b5a0", "🐶", cb.labels?.max || "Talk to Max");
  /* real-looking clue props next to their rings */
  const berryBush = mesh(new THREE.IcosahedronGeometry(1.4, 1), M(0x2f7a32), SPOTS.berry[0] - 2.6, 1.1, SPOTS.berry[1]); scene.add(berryBush);
  for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), b = rnd(-1, 1); scene.add(mesh(new THREE.SphereGeometry(.16, 8, 6), M(0xd8203a, { roughness: .35 }), SPOTS.berry[0] - 2.6 + Math.cos(a) * 1.35, 1.1 + b * 1.1, SPOTS.berry[1] + Math.sin(a) * 1.35)); }
  const cone = mesh(new THREE.ConeGeometry(.5, 1.2, 10, 5), M(0x7b4a24, { flatShading: true }), SPOTS.cone[0] + 2.4, .6, SPOTS.cone[1]); scene.add(cone);
  const butterflies = []; for (let i = 0; i < 4; i++) { const s = sprite(emojiTex("🦋"), 1); scene.add(s); butterflies.push({ s, t: rnd(0, 6), r: rnd(1.5, 3) }); }
  const birdSpr = sprite(emojiTex("🐦"), 1.3); birdSpr.position.set(SPOTS.bird[0] - 2, 6.5, SPOTS.bird[1]); scene.add(birdSpr);
  const notes = []; for (let i = 0; i < 3; i++) { const s = sprite(emojiTex("🎵"), .8); scene.add(s); notes.push({ s, t: i / 3 }); }

  /* ---------- tree stumps with stars to jump for ---------- */
  const colliders = [{ cx: 0, cz: 0, hw: 120, hd: 120, top: 0 }], stars = [];
  const starTex = emojiTex("⭐");
  STUMPS.forEach(([x, z, h], i) => {
    const s = mesh(new THREE.CylinderGeometry(1.3, 1.5, h, 14), logM, x, h / 2, z); scene.add(s);
    const top = mesh(new THREE.CylinderGeometry(1.28, 1.28, .05, 14), M(0xd9b27a), x, h + .02, z); scene.add(top);
    colliders.push({ cx: x, cz: z, hw: 1.2, hd: 1.2, top: h });
    const st = sprite(starTex, 1.2); st.position.set(x, h + 1.4, z); scene.add(st); stars.push({ i, s: st, x, z, y: h + 1.4, got: false });
  });

  /* ---------- models: explorer, Max, nature, wildlife ---------- */
  let hero = null, ctl = null, max = null;
  try { hero = cloneModel(await loadModel(CHAR)); hero.root.scale.setScalar(1.25); scene.add(hero.root); } catch (e) { console.warn("hero", e); }
  if (hero) {
    ctl = createController({ THREE, camera, canvas: renderer.domElement, host: view, character: hero, colliders, opts: { camDist: 11, camHeight: 6.5, lookHeight: 2.2, speed: 8, jumpV: 11 } });
    ctl.respawn(SPOTS.spawn[0], 0, SPOTS.spawn[1]); ctl.yaw = 0; ctl.snapCamera();
    ctl.on.jump = () => cb.onJump && cb.onJump();
  }
  try { max = cloneModel(await loadModel(U("pets/animal-dog.glb"))); max.root.scale.setScalar(2); max.root.position.set(SPOTS.max[0], 0, SPOTS.max[1]); scene.add(max.root); max.play("idle"); } catch (e) { console.warn("max", e); }
  const maxBubble = sprite(emojiTex("❤️", "#ffffff"), 1.6); maxBubble.visible = false; scene.add(maxBubble);
  const nearFree = (x, z, pad) => [...Object.values(SPOTS), ...STUMPS].some(([a, b]) => Math.hypot(x - a, z - b) < pad) || Math.abs(x - 23) < 7 || Math.hypot(x, z - 2) < 14;
  const live = [];
  (async () => {
    try {
      const nat = n => loadModel(U("nature/" + n + ".glb"));
      const put = (m, x, z, s) => { const o = m.scene.clone(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = rnd(0, 6.28); scene.add(o); };
      const trees = await Promise.all(["tree_detailed", "tree_default", "tree_cone", "tree_fat", "tree_detailed_dark", "tree_cone_dark"].map(nat));
      const small = await Promise.all(["plant_bushLarge", "plant_bushDetailed", "flower_purpleA", "flower_redA", "flower_yellowA", "mushroom_redGroup", "grass_large", "rock_largeA", "log_large"].map(nat));
      let n = 0; for (let i = 0; i < 500 && n < 170; i++) { const a = rnd(0, 6.28), r = rnd(30, 110), x = Math.cos(a) * r, z = Math.sin(a) * r; if (nearFree(x, z, 6)) continue; put(trees[i % trees.length], x, z, rnd(3.4, 6)); n++; }
      put(trees[0], SPOTS.bird[0] - 2, SPOTS.bird[1], 5); /* the bird's tree */
      for (let i = 0; i < 380; i++) { const a = rnd(0, 6.28), r = rnd(13, 60), x = Math.cos(a) * r, z = Math.sin(a) * r; if (nearFree(x, z, 2.6)) continue; put(small[i % small.length], x, z, rnd(1.5, 3)); }
      for (let i = 0; i < 30; i++) put(small[2 + (i % 3)], SPOTS.flower[0] - 2 + rnd(-2.5, 2.5), SPOTS.flower[1] + rnd(-2.5, 2.5), rnd(2, 3));
      const pet = n => loadModel(U("pets/animal-" + n + ".glb"));
      for (const [n, c, s, cx, cz, r, sp] of [["deer", 3, 2, -40, -40, 12, 2], ["bunny", 5, 1.3, -30, 30, 9, 1.5], ["fox", 2, 1.9, 40, -30, 10, 2.4], ["beaver", 2, 1.5, 30, 30, 5, 1.1]]) {
        const m = await pet(n);
        for (let i = 0; i < c; i++) { const a = cloneModel(m); a.root.scale.setScalar(s); a.root.position.set(cx + rnd(-r, r), 0, cz + rnd(-r, r)); scene.add(a.root); a.play("idle");
          live.push({ a, cx, cz, r, sp, tx: a.root.position.x, tz: a.root.position.z, wait: rnd(0, 4), face: 0 }); }
      }
      const fishM = await pet("fish"); for (let i = 0; i < 4; i++) { const a = cloneModel(fishM); a.root.scale.setScalar(.8); scene.add(a.root); a.play("walk"); live.push({ fish: true, a, t: rnd(0, 6), z0: rnd(-40, 40) }); }
    } catch (e) { console.warn("nature", e); }
  })();

  /* ---------- Max's behaviour ---------- */
  let maxMode = "follow", maxTarget = null, maxResolve = null, maxFace = 0, maxEmote = 0, wag = 0;
  function maxGo(spot, emoji) {
    return new Promise(res => { maxMode = "go"; maxTarget = spot; let once = false; const fin = () => { if (!once) { once = true; res(); } }; maxResolve = fin; setTimeout(fin, 3500); if (emoji) { maxBubble.material.map = emojiTex(emoji, "#ffffff"); maxBubble.visible = true; } });
  }
  function maxEmo(emoji, secs = 2.5) { maxBubble.material.map = emojiTex(emoji, "#ffffff"); maxBubble.visible = true; maxEmote = secs; wag = secs; }

  /* ---------- loop ---------- */
  const near = new Set(); let tm = 0, last = performance.now(), punchT = 0, raf = 0, alive = true;
  const fx = [];
  function burst(x, y, z, e = "✨", n = 14) { if (reduced()) n = 4; const t = emojiTex(e); for (let i = 0; i < n; i++) { const s = sprite(t, .7); s.position.set(x, y, z); scene.add(s); fx.push({ s, v: new THREE.Vector3(rnd(-5, 5), rnd(5, 10), rnd(-5, 5)), t: 0 }); } }
  function resize() { const w = view.clientWidth || 640, h = view.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 62 : 48; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(view); resize();
  function frame(now) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; tm += dt; const rd = reduced();
    if (ctl && !cb.frozen?.()) ctl.update(dt); else if (hero) { hero.play("idle"); hero.update(dt); }
    const p = ctl ? ctl.pos : new THREE.Vector3(...[SPOTS.spawn[0], 0, SPOTS.spawn[1]]);
    sun.position.set(p.x - 26, 40, p.z + 22); sun.target.position.set(p.x, 0, p.z);
    if (punchT > 0) { punchT -= dt; camera.fov = (camera.aspect < 1 ? 62 : 48) - Math.sin(punchT * 10) * 3 * punchT; camera.updateProjectionMatrix(); }
    /* proximity */
    for (const r of Object.values(rings)) {
      const d = Math.hypot(p.x - r.x, p.z - r.z), inside = d < 2.4;
      if (inside && !near.has(r.id)) { near.add(r.id); cb.onNear && cb.onNear(r.id); } else if (!inside && d > 3.4) near.delete(r.id);
      r.ic.position.y = 3.2 + (rd ? 0 : Math.sin(tm * 2 + r.x) * .3); r.beam.material.opacity = r.done ? .05 : .12 + Math.sin(tm * 3) * .04 + r.pulse * .5; r.pulse = Math.max(0, r.pulse - dt);
    }
    stars.forEach(s => { if (s.got) return; s.s.position.y = s.y + (rd ? 0 : Math.sin(tm * 3 + s.i) * .25);
      if (Math.hypot(p.x - s.x, p.z - s.z) < 1.6 && Math.abs(p.y + 1.2 - s.y) < 1.6) { s.got = true; s.s.visible = false; burst(s.x, s.y, s.z, "⭐", 12); cb.onStar && cb.onStar(s.i); } });
    /* water, fire, mist, butterflies, bird notes */
    if (!rd) { waterTex.offset.y -= dt * .25; fallTex.offset.y += dt * .9; }
    flames.forEach(f => { f.userData.t += dt * (rd ? .3 : 1.4); const t = f.userData.t % 1; f.position.set(Math.sin(f.userData.t * 7) * .25 * (1 - t), .5 + t * 2.6, 2 + Math.cos(f.userData.t * 5) * .25 * (1 - t)); f.scale.setScalar((1 - t) * 1.6 + .2); f.material.opacity = 1 - t; });
    fireLight.intensity = 2 + (rd ? 0 : Math.sin(tm * 13) * .3 + Math.sin(tm * 7) * .2);
    mist.forEach((m, i) => { m.position.y = .5 + ((tm * .6 + i * .13) % 3); m.material.opacity = .45 - ((tm * .6 + i * .13) % 3) * .14; });
    butterflies.forEach(b => { if (!rd) b.t += dt * 1.2; b.s.position.set(SPOTS.butterfly[0] + 2 + Math.cos(b.t) * b.r, 1.8 + Math.sin(b.t * 3) * .5, SPOTS.butterfly[1] + Math.sin(b.t * 1.3) * b.r); });
    notes.forEach(n => { if (!rd) n.t = (n.t + dt * .4) % 1; n.s.position.set(SPOTS.bird[0] - 1 + n.t * 2, 7 + n.t * 2.5, SPOTS.bird[1]); n.s.material.opacity = 1 - n.t; });
    /* wildlife */
    live.forEach(w => { if (w.fish) { if (!rd) w.t += dt * .7; w.a.root.position.set(23 + Math.sin(w.t) * 2.5, -.1, w.z0 + Math.cos(w.t * .5) * 8); w.a.root.rotation.y = w.t; w.a.update(dt); return; }
      const ps = w.a.root.position, dx = w.tx - ps.x, dz = w.tz - ps.z, d = Math.hypot(dx, dz);
      if (rd || d < .3) { w.wait -= dt; w.a.play("idle"); if (w.wait <= 0 && !rd) { w.tx = w.cx + rnd(-w.r, w.r); w.tz = w.cz + rnd(-w.r, w.r); w.wait = rnd(2, 6); } }
      else { const st = Math.min(d, w.sp * dt); ps.x += dx / d * st; ps.z += dz / d * st; w.a.root.rotation.y = Math.atan2(dx, dz); w.a.play("walk"); }
      w.a.update(dt); });
    /* Max */
    if (max) {
      const mp = max.root.position; let tx, tz, speed = 7;
      if (maxMode === "follow") { const back = ctl ? 3 : 0; tx = p.x + 2.2; tz = p.z + back; }
      else if (maxMode === "go") { [tx, tz] = maxTarget; speed = 9; }
      else { tx = mp.x; tz = mp.z; }
      const dx = tx - mp.x, dz = tz - mp.z, d = Math.hypot(dx, dz);
      if (d > (maxMode === "go" ? .4 : 2.2)) { const st = Math.min(d, speed * dt); mp.x += dx / d * st; mp.z += dz / d * st; const t = Math.atan2(dx, dz); let df = t - maxFace; df = Math.atan2(Math.sin(df), Math.cos(df)); maxFace += df * Math.min(1, dt * 8); max.play(d > 3 ? "run" : "walk"); }
      else { if (maxMode === "go") { maxMode = "stay"; const r = maxResolve; maxResolve = null; r && r(); } max.play(wag > 0 ? "eat" : "idle"); }
      max.root.rotation.y = maxFace + (wag > 0 && !rd ? Math.sin(tm * 18) * .12 : 0); wag = Math.max(0, wag - dt);
      max.update(dt);
      maxBubble.position.set(mp.x, 3.6 + (rd ? 0 : Math.sin(tm * 4) * .15), mp.z);
      if (maxEmote > 0) { maxEmote -= dt; if (maxEmote <= 0 && maxMode !== "go") maxBubble.visible = false; }
    }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; f.v.y -= 14 * dt; f.s.position.addScaledVector(f.v, dt); if (f.t > 1.4) { scene.remove(f.s); fx.splice(i, 1); } }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    THREE, camera, get pos() { return ctl ? ctl.pos : null; },
    setDone(id) { if (rings[id]) { rings[id].done = true; rings[id].disc.material.emissiveIntensity = .1; rings[id].ic.material.map = emojiTex("✅", "#2bb673"); } },
    flash(id) { const r = rings[id]; if (r) { r.pulse = 1; burst(r.x, 2, r.z, "✨", 14); punchT = .5; } },
    burstAt(spot, e) { const [x, z] = SPOTS[spot] || spot; burst(x, 2, z, e, 14); punchT = .4; },
    teleport(id) { const [x, z] = SPOTS[id] || rings[id] && [rings[id].x, rings[id].z]; if (ctl) { ctl.respawn(x, 0, z + 4.5); ctl.yaw = 0; ctl.snapCamera(); near.add(id); } },
    recenter() { this.teleport("spawn"); },
    stars: () => stars.filter(s => s.got).map(s => s.i), restoreStars(list) { list.forEach(i => { const s = stars[i]; if (s) { s.got = true; s.s.visible = false; } }); },
    maxFollow() { maxMode = "follow"; maxBubble.visible = false; },
    maxGo, maxEmo, showFood(on) { kibble.visible = on; },
    throwBall() { if (!ctl) return; const p = ctl.pos, a = -ctl.yaw; const x = p.x + Math.sin(a + Math.PI) * 8, z = p.z - Math.cos(a) * 8; ball.position.set(x, .38, z); return maxGo([x, z], "🎾"); },
    dispose() { alive = false; cancelAnimationFrame(raf); ctl && ctl.dispose(); },
  };
}
