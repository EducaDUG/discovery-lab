/* Fermentation Lab: an early-morning artisan bakery (orbitable). A boiling tube of yeast and glucose under paraffin oil, a delivery tube and a tube of
   hydrogencarbonate indicator. Bubbles leave at the rate the model gives. Display only: the science and marking live in app.js. */
import { T, C, makeStage, mesh, std, canvasTex, noiseTex, glassMat, glowSprite, reduced, rng } from "./kit.js?v=1";

export const VARIABLES = {
  temp: { values: [10, 20, 30, 40, 50, 60], rate: [6, 14, 27, 38, 16, 0], unit: "°C" },
  glucose: { values: [0, 2, 4, 8, 12], rate: [1, 12, 22, 31, 33], unit: "%" },
  ph: { values: [3, 4, 5, 7, 9], rate: [9, 24, 33, 22, 7], unit: "pH" },
  yeast: { values: [0.5, 1, 2, 4], rate: [8, 16, 29, 40], unit: "g" },
};
/* bubbles per minute for one trial: the model value with a small seeded scatter; no oil lets oxygen in and makes the result unreliable */
export function bubbleRate(v, i, rep, flags = []) {
  const base = VARIABLES[v].rate[i], r = rng(i * 101 + rep * 37 + v.length * 13)();
  let n = base + (base ? Math.round((r - .5) * 3) : 0);
  if (flags.includes("oilbad")) n = Math.round(n * (.5 + r * .2));
  if (flags.includes("waitbad")) n = Math.round(n * (.4 + r * .4));
  return Math.max(0, n);
}

export const ZONES = {
  whole: { theta: .12, phi: 1.28, dist: 5.6, target: [0, 1.25, 0] },
  tube: { theta: .1, phi: 1.36, dist: 2.7, target: [-.75, 1.25, 0] },
  ind: { theta: -.1, phi: 1.36, dist: 2.7, target: [.75, 1.0, 0] },
  wide: { theta: -.75, phi: 1.2, dist: 10, target: [0, 1.4, -1] },
};

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.05, shadowRange: 9, sunPos: [-5, 8, 5], envTop: "#ffe3bd", limits: { minDist: 1.6, maxDist: 16, minPhi: .5, maxPhi: 1.52 }, fitAspect: 1.6, swayAmp: .012 });
  if (!st) return null;
  const S = st.scene, r = rng(4);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3a2418"); gr.addColorStop(1, "#8a5a36"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  /* brick wall, stone oven with a fire, window at dawn, shelves of loaves, wooden counter */
  const brick = canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#5a3324"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 26) for (let x = -(y / 26 % 2) * 32; x < w; x += 64) { g.fillStyle = `hsl(${14 + r() * 10},${45 + r() * 15}%,${30 + r() * 14}%)`; g.fillRect(x + 2, y + 2, 60, 22); } }, [3, 2]);
  S.add(mesh(new T.PlaneGeometry(16, 8), std(0xffffff, .95, 0, { map: brick }), 0, 4, -3.2, false));
  const floor = mesh(new T.PlaneGeometry(20, 14), std(0x8c6a4c, .9, 0, { map: noiseTex("#8c6a4c", .2, 4000, [8, 6], 256, 2) }), 0, -1.1, 1, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const wood = std(0xb07a45, .6, 0, { map: noiseTex("#b07a45", .18, 3000, [5, 1], 256, 6) });
  S.add(mesh(new T.BoxGeometry(5.6, .16, 1.9), wood, 0, -.08, 0), mesh(new T.BoxGeometry(5.3, 1, 1.6), std(0x6e4527, .8), 0, -.65, 0));
  const stone = std(0xb9a58c, .95, 0, { map: noiseTex("#b9a58c", .25, 5000, [2, 2], 256, 8) });
  S.add(mesh(new T.BoxGeometry(2.6, 2.4, 1), stone, -3.6, .5, -2.6));
  const dome = mesh(new T.SphereGeometry(1.3, 24, 14, 0, 6.283, 0, 1.57), stone, -3.6, 1.7, -2.6); S.add(dome);
  const hole = mesh(new T.CircleGeometry(.6, 24, 0, Math.PI), new T.MeshBasicMaterial({ color: 0x1a0b05 }), -3.6, .7, -2.08, false); S.add(hole);
  const flames = [0, 1, 2, 3, 4].map(i => { const f = glowSprite(i % 2 ? 0xff7a1f : 0xffc23d, .5); f.position.set(-3.95 + i * .17, .85, -2.02); S.add(f); return f; });
  const win = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#7aa9e0"); gr.addColorStop(.6, "#ffc58a"); gr.addColorStop(1, "#ffe9b8"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#4a2d1c"; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h / 2 - 5, w, 10); g.lineWidth = 18; g.strokeStyle = "#4a2d1c"; g.strokeRect(0, 0, w, h); });
  S.add(mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: win, toneMapped: false }), 3.2, 2.7, -3.15, false));
  const crust = std(0xc98a3f, .75, 0, { map: noiseTex("#c98a3f", .3, 2500, [2, 1], 128, 12) });
  for (const y of [2.2, 3.35]) { S.add(mesh(new T.BoxGeometry(3.4, .09, .55), wood, -.2, y, -2.9)); for (let i = 0; i < 6; i++) { const l = mesh(new T.SphereGeometry(.24, 18, 12), crust, -1.6 + i * .57, y + .2, -2.9); l.scale.set(1, .68, .9); S.add(l); } }
  const sack = std(0xd9c8a3, 1, 0, { map: noiseTex("#d9c8a3", .12, 3000, [2, 2], 128, 14) });
  for (const [x, z] of [[2.9, -1.6], [3.7, -1.9]]) S.add(mesh(new T.CylinderGeometry(.34, .46, 1, 16), sack, x, -.6, z), mesh(new T.SphereGeometry(.34, 16, 10), sack, x, -.12, z));
  const bowl = mesh(new T.SphereGeometry(.42, 24, 14, 0, 6.283, 1.57, 1.57), glassMat(0xdfefff, .25), 2.05, .42, .1); const dough = mesh(new T.SphereGeometry(.38, 24, 14), std(0xe8c98e, .9), 2.05, .3, .1); dough.scale.set(1, .6, 1); S.add(bowl, dough);

  /* ---- apparatus ---- */
  const tube = x => { const g = new T.Group(); g.position.set(x, 0, 0); const gm = glassMat(0xdff4ff, .22);
    g.add(mesh(new T.CylinderGeometry(.27, .27, 1.75, 32, 1, true), gm, 0, 1.18, 0, false), mesh(new T.SphereGeometry(.27, 32, 14, 0, 6.283, 1.57, 1.57), gm, 0, .305, 0, false), mesh(new T.TorusGeometry(.275, .022, 10, 32).rotateX(1.5708), gm, 0, 2.06, 0, false)); S.add(g); return g; };
  tube(-.75); tube(.75);
  const liquid = (x, color, h, y, op) => { const m = mesh(new T.CylinderGeometry(.245, .245, h, 28), new T.MeshStandardMaterial({ color: C(color), transparent: true, opacity: op, roughness: .25, depthWrite: false }), x, y, 0, false); S.add(m); return m; };
  const yeastM = liquid(-.75, 0xcaa765, .85, .73, .85), oil = liquid(-.75, 0xf3d64b, .14, 1.23, .7), ind = liquid(.75, 0xd8344a, .8, .7, .72);
  S.add(mesh(new T.CylinderGeometry(.29, .26, .2, 20), std(0xd9782d, .7), -.75, 2.1, 0), mesh(new T.CylinderGeometry(.29, .26, .12, 20), std(0xd9782d, .7), .75, 2.07, 0));
  const path = new T.CatmullRomCurve3([[-.75, 1.6, 0], [-.75, 2.35, 0], [-.6, 2.55, 0], [0, 2.6, 0], [.6, 2.55, 0], [.75, 2.35, 0], [.75, .55, 0]].map(p => new T.Vector3(...p)));
  S.add(mesh(new T.TubeGeometry(path, 80, .035, 12), glassMat(0xffffff, .45), 0, 0, 0, false));
  const stand = std(0x333a40, .35, .7); S.add(mesh(new T.BoxGeometry(2.4, .08, .7), stand, 0, .04, 0), mesh(new T.CylinderGeometry(.03, .03, 2.5, 10), stand, 0, 1.3, -.32), mesh(new T.BoxGeometry(1.75, .06, .1), stand, 0, 1.75, -.3));
  /* water bath around the yeast tube, tinted by temperature */
  const bath = mesh(new T.CylinderGeometry(.52, .52, .95, 32, 1, true), glassMat(0xbfe2ff, .25), -.75, .56, 0, false), water = liquid(-.75, 0x4aa8ff, .8, .48, .2); water.scale.set(2, 1, 2); water.renderOrder = -1; S.add(bath);
  const tag = txt => { const t = canvasTex(256, 96, (g, w, h) => { g.fillStyle = "rgba(255,250,240,.94)"; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = "#3a2112"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 2); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(.72, .27, 1); s.renderOrder = 6; return s; };
  let label = null;
  const setTag = txt => { if (label) { S.remove(label); label.material.map.dispose(); label.material.dispose(); label = null; } if (!txt) return; label = tag(txt); label.position.set(-1.45, 1.5, .3); S.add(label); };

  /* ---- bubbles: released into the indicator at the model rate (one sim minute = 10 s) ---- */
  const bGeo = new T.SphereGeometry(.055, 12, 10), bMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .15, emissive: 0x9a9a9a });
  const pool = [...Array(26)].map(() => { const m = new T.Mesh(bGeo, bMat); m.visible = false; S.add(m); return m; });
  const foam = [...Array(40)].map(() => { const m = mesh(new T.SphereGeometry(.02 + r() * .02, 8, 6), bMat, -.75 + (r() - .5) * .36, .4 + r() * .7, (r() - .5) * .36, false); S.add(m); return m; });
  let rate = 0, acc = 0, next = 0, turn = 0, oilOn = true;
  const red = C(0xd8344a), yellow = C(0xf2d024);
  st.onFrame.push((dt, t) => {
    flames.forEach((f, i) => { f.scale.setScalar(.42 + (reduced() ? 0 : .12 * Math.sin(t * 7 + i * 2))); });
    if (rate > 0) { acc += dt * rate / 10; while (acc >= 1) { acc--; const b = pool[next++ % pool.length]; b.visible = true; b.position.set(.75 + (r() - .5) * .16, .56, .05 + (r() - .5) * .1); } turn = Math.min(1, turn + dt * rate / 320); }
    pool.forEach(b => { if (!b.visible) return; b.position.y += dt * .9; b.position.x += Math.sin(t * 9 + b.position.y * 14) * dt * .06; if (b.position.y > 1.1) b.visible = false; });
    foam.forEach((b, i) => { b.visible = rate > 0 && i < rate; if (b.visible) { b.position.y += dt * (.06 + (i % 5) * .02); if (b.position.y > 1.12) b.position.y = .36; } });
    ind.material.color.copy(red).lerp(yellow, turn);
  });
  return {
    st,
    setup(flags) { oilOn = !flags.includes("oilbad"); oil.visible = oilOn; },
    set(v, value, unit) { rate = 0; turn = 0; setTag(v && value != null ? `${value} ${unit}`.trim() : ""); const hot = v === "temp" ? value : 30; water.material.color.copy(C(hot < 25 ? 0x4aa8ff : hot < 45 ? 0xffb347 : 0xff5a36)); yeastM.material.color.copy(C(v === "yeast" ? [0xddc48c, 0xcaa765, 0xb58f4c, 0x9c7636][[0.5, 1, 2, 4].indexOf(value)] : 0xcaa765)); },
    run(n) { rate = n; acc = .9; turn = 0; if (!n) return; st.punch(.97); },
    stop() { rate = 0; },
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    burst(hex) { st.burst(new T.Vector3(.75, 1.3, .2), hex, 20, 1.4, .045); },
    dispose() { st.dispose(); },
  };
}
