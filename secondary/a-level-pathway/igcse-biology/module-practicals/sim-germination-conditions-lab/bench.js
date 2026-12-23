/* Germination Conditions Lab: a bright school kitchen-garden classroom (orbitable). Worktop under a sunny window, a fridge with an
   open door, a warm incubator cabinet, and ONE boiling tube of cress seeds on cotton wool that the student moves, wets, boils or wraps in foil.
   Seeds swell, send out a white radicle and then a green shoot as the days pass. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

/* where the tube stands for each temperature level: fridge, bench, warm cabinet, hot cabinet */
export const SPOTS = [[4.55, 1.22, -3.05], [-.5, 1.0, -2.9], [2.1, 1.07, -3.05], [2.1, 1.07, -3.05]];
export const ZONES = {
  whole: { theta: .08, phi: 1.2, dist: 10.5, target: [1.3, 2.0, -2.6] },
  fridge: { theta: .22, phi: 1.28, dist: 3.8, target: [4.5, 1.9, -3.0] },
  bench: { theta: -.05, phi: 1.3, dist: 4.4, target: [-.3, 1.7, -3.0] },
};

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.12, shadowRange: 9, sunPos: [-3, 8, 5], envTop: "#fff3d6", limits: { minDist: 1.8, maxDist: 16, minPhi: .5, maxPhi: 1.52 }, fitAspect: 1.7, swayAmp: .015 });
  if (!st) return null;
  const S = st.scene, r = rng(31);
  S.background = C(0xf6efe0); S.fog = new T.Fog(C(0xf6efe0), 16, 36);

  /* ---- room: wooden floor, mint wall, tiled splashback, window with a sunny garden ---- */
  const floorTex = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${30 + r() * 6},${42 + r() * 8}%,${52 + r() * 8}%)`; g.fillRect(0, i * 64, w, 63); g.fillStyle = "rgba(60,30,10,.18)"; g.fillRect(0, i * 64 + 62, w, 2); for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(80,45,15,.10)"; g.fillRect(r() * w, i * 64 + r() * 60, 30 + r() * 80, 1); } } });
  floorTex.repeat.set(3, 3); S.add(mesh(new T.BoxGeometry(18, .2, 12), std(0xd09a60, .55, 0, { map: floorTex }), 1.5, -.1, -1, false));
  const wall = std(0xc9e7d6, .9);
  S.add(mesh(new T.BoxGeometry(18, 5, .2), wall, 1.5, 2.4, -4.1, false), mesh(new T.BoxGeometry(.2, 5, 12), wall, -7.5, 2.4, -1, false), mesh(new T.BoxGeometry(.2, 5, 12), wall, 10.5, 2.4, -1, false));
  const tiles = canvasTex(512, 128, (g, w, h) => { g.fillStyle = "#f7f7f2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#cfd6d0"; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  tiles.repeat.set(5, 1); S.add(mesh(new T.BoxGeometry(18, .9, .06), std(0xffffff, .3, 0, { map: tiles }), 1.5, 1.45, -3.96, false));
  /* window: sky + hedge, frame, sill */
  const sky = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#58b4f0"); gr.addColorStop(.7, "#cdeafc"); gr.addColorStop(1, "#8fcf6a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${.5 + r() * .4})`; g.beginPath(); g.ellipse(20 + r() * 220, 30 + r() * 80, 30 + r() * 25, 11 + r() * 6, 0, 0, 6.3); g.fill(); } for (let i = 0; i < 18; i++) { g.fillStyle = `hsl(${105 + r() * 25},${45 + r() * 15}%,${28 + r() * 14}%)`; g.beginPath(); g.arc(r() * w, h - 28 + r() * 20, 16 + r() * 18, 0, 6.3); g.fill(); } });
  const WX = -2.7, WY = 2.9;
  S.add(mesh(new T.PlaneGeometry(3.6, 2.2), new T.MeshBasicMaterial({ map: sky, toneMapped: false }), WX, WY, -3.99, false));
  const fr = std(0xffffff, .4);
  S.add(mesh(new T.BoxGeometry(3.9, .12, .14), fr, WX, WY + 1.16, -3.95, false), mesh(new T.BoxGeometry(3.9, .12, .14), fr, WX, WY - 1.16, -3.95, false), mesh(new T.BoxGeometry(.12, 2.4, .14), fr, WX - 1.9, WY, -3.95, false), mesh(new T.BoxGeometry(.12, 2.4, .14), fr, WX + 1.9, WY, -3.95, false), mesh(new T.BoxGeometry(.08, 2.3, .1), fr, WX, WY, -3.95, false), mesh(new T.BoxGeometry(3.7, .08, .1), fr, WX, WY, -3.95, false));
  S.add(mesh(new T.BoxGeometry(4.3, .1, .45), std(0xf0e6d2, .5), WX, WY - 1.25, -3.8, false));
  /* sunbeam from the window (soft additive cone) */
  const beam = mesh(new T.CylinderGeometry(1.0, 1.6, 4.2, 4, 1, true), new T.MeshBasicMaterial({ color: C(0xfff0b8), transparent: true, opacity: .07, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), WX + .8, 1.9, -2.2, false); beam.rotation.set(.9, .5, .1); S.add(beam);
  /* plants on the sill */
  for (const x of [-4.1, -3.3, -1.6, -.9]) { S.add(mesh(new T.CylinderGeometry(.2, .15, .3, 14), std(0xc66a3b, .8), x, WY - 1.05, -3.75)); for (let k = 0; k < 4; k++) { const lf = mesh(new T.SphereGeometry(.16, 10, 8), std(k % 2 ? 0x3f8f3a : 0x62b04a, .8), x + (r() - .5) * .2, WY - .72 + r() * .2, -3.75 + (r() - .5) * .15, false); lf.scale.y = .7; S.add(lf); } }
  /* wall clock + poster */
  const clk = canvasTex(128, 128, (g, w) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 60, 0, 6.3); g.fill(); g.strokeStyle = "#333"; g.lineWidth = 6; g.stroke(); g.fillStyle = "#333"; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 2, 4, 4); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); });
  S.add(mesh(new T.CircleGeometry(.4, 28), new T.MeshBasicMaterial({ map: clk, toneMapped: false }), 1.1, 3.9, -3.98, false));

  /* ---- worktop and cupboards ---- */
  const wood = std(0xb77d3e, .5, .05, { map: noiseTex("#b77d3e", .15, 3000, [4, 1], 256, 5) });
  S.add(mesh(new T.BoxGeometry(8.6, .12, 1.5), std(0xe9e4d8, .35, 0, { map: noiseTex("#e9e4d8", .05, 2500, [5, 1], 256, 8) }), .3, .94, -3.2));
  S.add(mesh(new T.BoxGeometry(8.6, .9, 1.4), std(0x4f8a73, .6), .3, .45, -3.25), mesh(new T.BoxGeometry(.05, .8, .05), std(0x2f5a4a, .5), .3, .45, -2.52));
  for (let i = 0; i < 6; i++) S.add(mesh(new T.BoxGeometry(1.3, .72, .04), std(0x5b9d84, .55), -3.4 + i * 1.5, .45, -2.54, false), mesh(new T.SphereGeometry(.05, 10, 8), std(0xe6e6e0, .3, .8), -3.4 + i * 1.5 + .45, .6, -2.5, false));
  /* test tube rack with spare tubes, stopwatch, labels on the worktop */
  S.add(mesh(new T.BoxGeometry(1.5, .08, .35), wood, -2.2, 1.04, -2.75));
  for (let i = 0; i < 4; i++) { S.add(mesh(new T.CylinderGeometry(.1, .1, .75, 14, 1, true), glassMat(0xeaf8ff, .25), -2.7 + i * .33, 1.43, -2.75, false)); S.add(mesh(new T.CylinderGeometry(.07, .07, .2, 10), std(0xf4f1ea, 1), -2.7 + i * .33, 1.17, -2.75, false)); }
  const sw = new T.Group(); sw.position.set(1.0, .99, -2.7); S.add(sw); sw.add(mesh(new T.CylinderGeometry(.16, .16, .05, 20), std(0x37474f, .3, .6), 0, 0, 0), mesh(new T.CircleGeometry(.13, 20), new T.MeshBasicMaterial({ color: C(0xe8f4ff), toneMapped: false }), 0, .027, 0, false).rotateX(-Math.PI / 2));

  /* ---- fridge with an opening door ---- */
  const FX = 4.55, FZ = -3.05;
  const fm = std(0xe8edf0, .35, .15);
  S.add(mesh(new T.BoxGeometry(.08, 3.5, 1.5), fm, FX - .75, 1.75, FZ + .0), mesh(new T.BoxGeometry(.08, 3.5, 1.5), fm, FX + .75, 1.75, FZ), mesh(new T.BoxGeometry(1.58, .08, 1.5), fm, FX, 3.5, FZ), mesh(new T.BoxGeometry(1.58, .12, 1.5), fm, FX, .06, FZ), mesh(new T.BoxGeometry(1.5, 3.5, .06), fm, FX, 1.75, FZ - .72));
  S.add(mesh(new T.BoxGeometry(1.42, .05, 1.2), glassMat(0xdff5ff, .45), FX, 1.2, FZ + .05, false), mesh(new T.BoxGeometry(1.42, .05, 1.2), glassMat(0xdff5ff, .45), FX, 2.3, FZ + .05, false));
  const fridgeLight = mesh(new T.PlaneGeometry(1.3, .1), new T.MeshBasicMaterial({ color: C(0xdff6ff), toneMapped: false }), FX, 3.4, FZ, false); fridgeLight.rotation.x = Math.PI / 2; S.add(fridgeLight);
  S.add(mesh(new T.BoxGeometry(1.4, 3.3, .02), new T.MeshBasicMaterial({ color: C(0xcfeaf7), transparent: true, opacity: .32, depthWrite: false }), FX, 1.78, FZ - .68, false));
  const door = new T.Group(); door.position.set(FX - .75, 0, FZ + .75); S.add(door);
  door.add(mesh(new T.BoxGeometry(1.5, 3.5, .1), fm, .75, 1.75, .05), mesh(new T.BoxGeometry(.07, 1.0, .12), std(0x9aa3ad, .3, .8), 1.35, 1.9, .15));
  const therm = canvasTex(128, 64, (g, w, h) => { g.fillStyle = "#0e2a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#7dffb4"; g.font = "bold 38px monospace"; g.textAlign = "center"; g.fillText("4 °C", w / 2, 44); });
  door.add(mesh(new T.PlaneGeometry(.42, .21), new T.MeshBasicMaterial({ map: therm, toneMapped: false }), .75, 2.6, .115, false));
  const doorTex = (txt, col) => canvasTex(128, 64, (g, w, h) => { g.fillStyle = "#101a22"; g.fillRect(0, 0, w, h); g.fillStyle = col; g.font = "bold 40px monospace"; g.textAlign = "center"; g.fillText(txt, w / 2, 46); });

  /* ---- warm incubator cabinet ---- */
  const IX = 2.1, IZ = -3.1;
  const im = std(0xcfd6dc, .4, .35);
  S.add(mesh(new T.BoxGeometry(1.75, .08, 1.15), im, IX, 1.0, IZ), mesh(new T.BoxGeometry(1.75, .08, 1.15), im, IX, 2.75, IZ), mesh(new T.BoxGeometry(.08, 1.75, 1.15), im, IX - .83, 1.88, IZ), mesh(new T.BoxGeometry(.08, 1.75, 1.15), im, IX + .83, 1.88, IZ), mesh(new T.BoxGeometry(1.7, 1.75, .06), im, IX, 1.88, IZ - .55));
  const warm = mesh(new T.BoxGeometry(1.5, 1.6, 1.0), new T.MeshBasicMaterial({ color: C(0xffa84a), transparent: true, opacity: .0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), IX, 1.88, IZ, false); S.add(warm);
  S.add(mesh(new T.BoxGeometry(1.64, 1.66, .04), glassMat(0xbfe3ff, .22), IX, 1.88, IZ + .58, false), mesh(new T.BoxGeometry(1.75, .26, .12), std(0x37474f, .4, .5), IX, 2.88, IZ + .5));
  const disp = canvasTex(128, 64, (g, w, h) => { g.fillStyle = "#101a22"; g.fillRect(0, 0, w, h); });
  const dispMat = new T.MeshBasicMaterial({ map: disp, toneMapped: false }); S.add(mesh(new T.PlaneGeometry(.55, .2), dispMat, IX, 2.88, IZ + .57, false));
  function paintDisp(txt, col) { const g = disp.image.getContext("2d"); g.fillStyle = "#101a22"; g.fillRect(0, 0, 128, 64); g.fillStyle = col; g.font = "bold 40px monospace"; g.textAlign = "center"; g.fillText(txt, 64, 46); disp.needsUpdate = true; }

  /* ---- the day board on the wall ---- */
  const board = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); });
  const bm = new T.MeshBasicMaterial({ map: board, toneMapped: false }); S.add(mesh(new T.PlaneGeometry(1.1, .55), bm, 6.4, 3.3, -3.96, false), mesh(new T.BoxGeometry(1.2, .65, .05), std(0x6a4a28, .6), 6.4, 3.3, -4.0, false));
  function paintBoard(day, total, txt) { const g = board.image.getContext("2d"); g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#d9475e"; g.fillRect(0, 0, 256, 32); g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.fillText(txt, 128, 24); g.fillStyle = "#1c3a2a"; g.font = "bold 64px sans-serif"; g.fillText(day > 0 ? String(day) : "0", 100, 98); g.font = "bold 24px sans-serif"; g.fillText("/ " + total, 190, 96); board.needsUpdate = true; }
  paintBoard(0, 5, "DAY");

  /* ---- the boiling tube (moves, wets, boils, foil) ---- */
  const TG = new T.Group(); S.add(TG);
  const TR = .21, TH = 1.25;
  TG.add(mesh(new T.CylinderGeometry(TR, TR, TH, 28, 1, true), glassMat(0xeaf8ff, .28), 0, TH / 2 + .1, 0, false), mesh(new T.SphereGeometry(TR, 24, 14, 0, 6.2832, Math.PI / 2, Math.PI / 2), glassMat(0xeaf8ff, .28), 0, .1, 0, false));
  const lip = mesh(new T.TorusGeometry(TR, .018, 8, 28), glassMat(0xffffff, .5), 0, TH + .1, 0, false); lip.rotation.x = Math.PI / 2; TG.add(lip);
  /* cotton wool plug */
  const wool = mesh(new T.CylinderGeometry(TR - .02, TR - .03, .45, 24), std(0xf6f3ec, 1, 0, { map: noiseTex("#f6f3ec", .12, 1800, [2, 2], 128, 3) }), 0, .35, 0, false); TG.add(wool);
  const dampMat = new T.MeshPhysicalMaterial({ color: C(0x6fb8f0), transparent: true, opacity: 0, roughness: .05, depthWrite: false });
  const dampCyl = mesh(new T.CylinderGeometry(TR - .015, TR - .02, .44, 24), dampMat, 0, .35, 0, false); TG.add(dampCyl);
  const waterMat = new T.MeshPhysicalMaterial({ color: C(0x7fc4ff), transparent: true, opacity: 0, roughness: .04, depthWrite: false });
  const water = mesh(new T.CylinderGeometry(TR - .015, TR - .015, .8, 24), waterMat, 0, .62, 0, false); TG.add(water);
  const oilMat = new T.MeshPhysicalMaterial({ color: C(0xf2c230), transparent: true, opacity: 0, roughness: .1, depthWrite: false });
  const oil = mesh(new T.CylinderGeometry(TR - .012, TR - .012, .09, 24), oilMat, 0, 1.0, 0, false); TG.add(oil);
  /* cling film + label */
  const film = mesh(new T.CylinderGeometry(TR + .02, TR + .02, .02, 24), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, roughness: .05, clearcoat: 1, depthWrite: false }), 0, TH + .12, 0, false); TG.add(film);
  const foil = mesh(new T.CylinderGeometry(TR + .035, TR + .035, TH - .05, 28, 1, true), new T.MeshStandardMaterial({ color: 0xc9ced4, roughness: .25, metalness: .85, side: T.DoubleSide }), 0, TH / 2 + .1, 0, true); foil.visible = false; TG.add(foil);
  /* seeds with radicles and shoots */
  const seedM = new T.MeshStandardMaterial({ color: C(0x9a6a36), roughness: .7 }), deadM = new T.MeshStandardMaterial({ color: C(0x4a3a2a), roughness: .9 });
  const radM = std(0xfaf6e8, .6), shM = std(0x6fcf4a, .6), lfM = std(0x3fa83a, .6);
  const seeds = [];
  for (let i = 0; i < 10; i++) {
    const g = new T.Group(), a = i / 10 * 6.283 * 1.6 + r(), rad = .02 + (i % 5) * .03 + r() * .02, layer = i < 6 ? 0 : 1;
    g.position.set(Math.cos(a) * rad, .6 + layer * .05, Math.sin(a) * rad); g.rotation.y = r() * 6;
    const body = mesh(new T.SphereGeometry(.04, 10, 8), seedM, 0, 0, 0, false); body.scale.set(1.3, .9, 1); g.add(body);
    const radicle = mesh(new T.CylinderGeometry(.007, .012, 1, 6), radM, 0, 0, 0, false); radicle.visible = false; g.add(radicle);
    const shoot = mesh(new T.CylinderGeometry(.008, .01, 1, 6), shM, 0, 0, 0, false); shoot.visible = false; g.add(shoot);
    const l1 = mesh(new T.SphereGeometry(.03, 8, 6), lfM, 0, 0, 0, false), l2 = mesh(new T.SphereGeometry(.03, 8, 6), lfM, 0, 0, 0, false); l1.scale.set(1.4, .35, 1); l2.scale.set(1.4, .35, 1); l1.visible = l2.visible = false; g.add(l1, l2);
    TG.add(g); seeds.push({ g, body, radicle, shoot, l1, l2, th: .06 + i * .045 + r() * .05 });
  }
  const A = { temp: 1, water: 1, oxy: 0, dark: 0, dry: false, p: 0, n: 0, dead: false, swell: 0, door: 0, doorT: 0, heat: 0 };
  /* cold mist in the fridge, warm shimmer in the cabinet, dust in the sunbeam */
  const NM = 40, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = FX + (r() - .5) * 1.2; mp[i * 3 + 1] = .4 + r() * 3; mp[i * 3 + 2] = FZ + (r() - .5) * .9; }
  const mg = new T.BufferGeometry(); mg.setAttribute("position", new T.BufferAttribute(mp, 3)); const mist = new T.Points(mg, new T.PointsMaterial({ color: 0xdff4ff, size: .05, transparent: true, opacity: .8, depthWrite: false })); S.add(mist);
  const nd = 80, dp = new Float32Array(nd * 3); for (let i = 0; i < nd; i++) { dp[i * 3] = -6 + r() * 5; dp[i * 3 + 1] = .8 + r() * 3.6; dp[i * 3 + 2] = -3.6 + r() * 3.4; }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); S.add(new T.Points(dg, new T.PointsMaterial({ color: 0xfff6d0, size: .035, transparent: true, opacity: .7, depthWrite: false })));

  function placeTube() {
    const s = SPOTS[A.temp]; TG.position.set(s[0], s[1], s[2]);
    A.doorT = A.temp === 0 ? 1.45 : 0;
    paintDisp(A.temp === 3 ? "50 °C" : A.temp === 2 ? "30 °C" : "OFF", A.temp === 3 ? "#ff6a4a" : A.temp === 2 ? "#ffc14a" : "#6b7d88");
  }
  function applyLook() {
    dampMat.opacity = A.water === 1 && !A.oxy ? .38 : 0;
    waterMat.opacity = A.oxy ? .5 : 0; water.visible = !!A.oxy; oilMat.opacity = A.oxy ? .85 : 0; oil.visible = !!A.oxy;
    foil.visible = !!A.dark;
    wool.material.color.setHex(A.water === 0 ? 0xf6f3ec : 0xe6edf2);
    seedUpdate();
  }
  function seedUpdate() {
    const p = A.p, swell = A.water === 1 ? Math.min(1, p * 3) : 0;
    seeds.forEach((s, i) => {
      const lives = i < A.n && !A.dead, y0 = A.oxy ? .0 : .0;
      s.body.material = A.dead && p > .25 ? deadM : seedM;
      const k = 1 + swell * .35; s.body.scale.set(1.3 * k, .9 * k, k);
      const rl = lives ? Math.max(0, Math.min(1, (p - s.th) / .45)) : 0, sl = lives ? Math.max(0, Math.min(1, (p - s.th - .28) / .35)) : 0;
      s.radicle.visible = rl > 0.02; if (s.radicle.visible) { const L1 = .02 + rl * .2; s.radicle.scale.set(1, L1, 1); s.radicle.position.set(.02 * rl, -L1 / 2 - .01, 0); s.radicle.rotation.z = .25; }
      s.shoot.visible = sl > .02; s.l1.visible = s.l2.visible = sl > .5;
      if (s.shoot.visible) { const L2 = .02 + sl * .26; s.shoot.scale.set(1, L2, 1); s.shoot.position.set(-.02, L2 / 2 + .02, 0); s.l1.position.set(-.02 - .03, L2 + .03, 0); s.l2.position.set(-.02 + .03, L2 + .03, 0); s.l1.rotation.z = .5; s.l2.rotation.z = -.5; }
    });
  }
  placeTube(); applyLook();

  st.onFrame.push((dt, t) => {
    const calm = reduced();
    A.door += (A.doorT - A.door) * Math.min(1, dt * (calm ? 30 : 3)); door.rotation.y = -A.door;
    warm.material.opacity = A.temp >= 2 ? (A.temp === 3 ? .16 : .09) * (.92 + .08 * Math.sin(t * 2)) : 0;
    mist.visible = A.temp === 0 && A.door > .6;
    if (mist.visible && !calm) { for (let i = 0; i < NM; i++) { mp[i * 3 + 1] -= dt * .12; mp[i * 3] += Math.sin(t + i) * dt * .02; if (mp[i * 3 + 1] < .3) mp[i * 3 + 1] = 3.4; } mg.attributes.position.needsUpdate = true; }
    if (!calm) { for (let i = 0; i < nd; i++) { dp[i * 3 + 1] += dt * .03; dp[i * 3] += dt * .015; if (dp[i * 3 + 1] > 4.4) dp[i * 3 + 1] = .8; } dg.attributes.position.needsUpdate = true; }
  });
  return {
    st,
    zone(z) { if (z === "tube") { const s = SPOTS[A.temp]; st.flyTo({ theta: A.temp === 0 ? .25 : .02, phi: 1.38, dist: 2.7, target: [s[0], s[1] + .62, s[2]] }); } else st.flyTo(ZONES[z] || ZONES.whole); },
    cond(o) { Object.assign(A, o); placeTube(); applyLook(); },
    grow(p, n, dead) { A.p = p; A.n = n; A.dead = !!dead; seedUpdate(); },
    day(d, total) { paintBoard(d, total || 5, "DAY"); },
    burst(hex) { const s = SPOTS[A.temp]; st.burst(new T.Vector3(s[0], s[1] + .9, s[2] + .2), hex, 22, 2, .07); st.punch(.95); },
    dispose() { st.dispose(); },
  };
}
