/* Catalase pH Lab — the 3D practical bench (hyper-real, orbitable).
   Zones: five pH buffer flasks, potato-extract beaker and hydrogen peroxide bottle, the boiling tube with bung and delivery tube,
   a glass trough where oxygen bubbles emerge, and a stopwatch. The scene only DISPLAYS state; every result is decided in app.js
   (game state never depends on rAF). */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, glowTex as glowTexture, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  buffers: { theta: -.35, phi: .95, dist: 3.4, target: [-2.6, .3, .5] },
  tube: { theta: .1, phi: 1.0, dist: 3.1, target: [.6, .6, 0] },
  trough: { theta: .25, phi: .85, dist: 2.7, target: [1.5, .3, .2] },
  whole: { theta: 0, phi: .85, dist: 9.2, target: [-.3, .4, .1] },
};
export const BUF = [[2, 0xe8452c], [4, 0xf29a2e], [7, 0x58c46a], [10, 0x3d6fd8], [12, 0x7a4cc2]];
const SRC = [1.3, .2, .15], SURF = .43, FX = [-3.7, -3.2, -2.7, -2.2, -1.7];

function bottle(x, z, colour, labelText, labelBg = "#f6f1e3") {
  const g = new T.Group();
  g.add(mesh(new T.CylinderGeometry(.13, .14, .38, 28), glassMat(colour, .55), 0, .19, 0));
  g.add(mesh(new T.CylinderGeometry(.12, .12, .3, 28), new T.MeshStandardMaterial({ color: C(colour), transparent: true, opacity: .85, roughness: .2 }), 0, .16, 0, false));
  g.add(mesh(new T.CylinderGeometry(.05, .07, .08, 20), glassMat(colour, .6), 0, .42, 0));
  g.add(mesh(new T.CylinderGeometry(.06, .06, .07, 20), std(0x222222, .5), 0, .49, 0));
  const lab = canvasTex(256, 96, (c, w, h) => { c.fillStyle = labelBg; c.fillRect(0, 0, w, h); c.fillStyle = "#c22"; c.fillRect(0, 0, w, 10); c.fillStyle = "#111"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText(labelText, w / 2, 62); });
  g.add(mesh(new T.CylinderGeometry(.142, .142, .14, 28, 1, true, -.9, 1.8), new T.MeshStandardMaterial({ map: lab, roughness: .6, transparent: true }), 0, .2, 0, false));
  g.position.set(x, 0, z); return g;
}

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 7, sunPos: [3, 8, 6], envTop: "#f4f8ff", limits: { minDist: 1.6, maxDist: 14, minPhi: .3, maxPhi: 1.45 }, fitAspect: 1.5, swayAmp: .06 });
  if (!st) return null;
  const S = st.scene;
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2d3a"); gr.addColorStop(1, "#4e6170"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0x2c3d4a), 13, 32);
  S.add(mesh(new T.BoxGeometry(10.4, .16, 3.2), std(0x2b2f33, .35, .05, { map: noiseTex("#2b2f33", .12, 3000, [3, 1.2], 256, 9) }), 0, -.08, 0));
  S.add(mesh(new T.BoxGeometry(10.4, 1.6, 3), std(0x2f4150, .6, .1), 0, -.96, .05));
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e9eef0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9c4c9"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [10, 3]);
  S.add(mesh(new T.PlaneGeometry(10.4, 3.4), std(0xffffff, .5, 0, { map: tiles }), 0, 1.7, -1.5));

  /* ---------- five buffer flasks ---------- */
  const flasks = BUF.map(([ph, col], i) => {
    const g = new T.Group(); g.position.set(FX[i], 0, .55);
    const prof = [[.0, 0], [.17, 0], [.17, .03], [.15, .1], [.06, .3], [.055, .42], [.07, .44]].map(p => new T.Vector2(p[0] < .001 ? .001 : p[0], p[1]));
    g.add(mesh(new T.LatheGeometry(prof, 32), glassMat(0xffffff, .22), 0, 0, 0, false));
    g.add(mesh(new T.CylinderGeometry(.145, .16, .13, 32), new T.MeshPhysicalMaterial({ color: C(col), transparent: true, opacity: .85, roughness: .1, clearcoat: .6 }), 0, .075, 0, false));
    const lab = canvasTex(128, 80, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#" + col.toString(16).padStart(6, "0"); c.fillRect(0, 0, w, 14); c.fillStyle = "#111"; c.font = "bold 42px Arial"; c.textAlign = "center"; c.fillText("pH " + ph, w / 2, 60); });
    g.add(mesh(new T.PlaneGeometry(.28, .17), new T.MeshStandardMaterial({ map: lab }), 0, .1, .172, false));
    const ring = mesh(new T.TorusGeometry(.22, .012, 8, 40), new T.MeshBasicMaterial({ color: 0xffd75e }), 0, .005, 0, false); ring.rotation.x = Math.PI / 2; ring.visible = false; g.add(ring);
    S.add(g); return { g, ring };
  });
  /* potato extract beaker + H2O2 bottle */
  const pot = new T.Group(); pot.position.set(-.9, 0, .7);
  pot.add(mesh(new T.CylinderGeometry(.2, .2, .42, 32, 1, true), glassMat(0xffffff, .22), 0, .21, 0, false), mesh(new T.CylinderGeometry(.19, .19, .26, 32), new T.MeshPhysicalMaterial({ color: C(0xe9dcb4), transparent: true, opacity: .93, roughness: .25, clearcoat: .4 }), 0, .14, 0, false));
  const potLab = canvasTex(160, 70, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.font = "bold 22px Arial"; c.textAlign = "center"; c.fillText("POTATO", w / 2, 30); c.fillText("EXTRACT", w / 2, 58); });
  pot.add(mesh(new T.PlaneGeometry(.26, .12), new T.MeshStandardMaterial({ map: potLab }), 0, .26, .205, false)); S.add(pot);
  S.add(bottle(-.3, .75, 0xbfe6f5, "H2O2 5%"));

  /* ---------- clamp stand + boiling tube ---------- */
  const stand = new T.Group(); stand.position.set(.5, 0, -.15);
  stand.add(mesh(new T.BoxGeometry(.6, .05, .4), std(0x3a3f45, .5, .6), 0, .025, 0), mesh(new T.CylinderGeometry(.022, .022, 1.7, 14), std(0xb8bec4, .3, .9), -.22, .87, 0));
  stand.add(mesh(new T.BoxGeometry(.3, .03, .05), std(0xb8bec4, .3, .9), -.08, 1.0, 0));
  stand.add(mesh(new T.TorusGeometry(.115, .012, 8, 24).rotateX(Math.PI / 2), std(0xb8bec4, .3, .9), 0, 1.0, 0));
  S.add(stand);
  const tube = new T.Group(); tube.position.set(.5, .05, -.15);
  tube.add(mesh(new T.CylinderGeometry(.1, .1, 1.0, 32, 1, true), glassMat(0xffffff, .22), 0, .55, 0, false), mesh(new T.SphereGeometry(.1, 28, 14, 0, 6.283, Math.PI / 2, Math.PI / 2), glassMat(0xffffff, .22), 0, .05, 0, false));
  const liqMat = new T.MeshPhysicalMaterial({ color: C(0xf3f3ee), transparent: true, opacity: .9, roughness: .2, clearcoat: .5 });
  const liq = mesh(new T.CylinderGeometry(.088, .088, 1, 28), liqMat, 0, 0, 0, false), cap = mesh(new T.SphereGeometry(.088, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), liqMat, 0, 0, 0, false);
  tube.add(liq, cap);
  const foam = mesh(new T.CylinderGeometry(.09, .09, 1, 24), new T.MeshStandardMaterial({ color: C(0xfdfdf8), transparent: true, opacity: .85, roughness: .9 }), 0, .3, 0, false); foam.visible = false; tube.add(foam);
  let level = 0; const setLevel = h => { level = h; liq.visible = cap.visible = h > .005; liq.scale.y = Math.max(h, .001); liq.position.y = .05 + h / 2; foam.position.y = .05 + h + foam.scale.y / 2; };
  setLevel(0);
  const bung = new T.Group(); bung.add(mesh(new T.CylinderGeometry(.105, .085, .12, 24), std(0xb5472a, .7), 0, 1.07, 0, true)); bung.visible = false; tube.add(bung);
  S.add(tube);
  const curve = new T.CatmullRomCurve3([[.5, 1.14, -.15], [.5, 1.32, -.15], [.8, 1.38, -.1], [1.3, 1.2, .1], [1.3, .55, .15], [SRC[0], SRC[1], SRC[2]]].map(p => new T.Vector3(...p)));
  const dTube = mesh(new T.TubeGeometry(curve, 40, .018, 10), glassMat(0xffffff, .5), 0, 0, 0, false); dTube.visible = false; S.add(dTube);

  /* ---------- glass trough with water ---------- */
  const tr = new T.Group(); tr.position.set(1.5, 0, .2);
  tr.add(mesh(new T.CylinderGeometry(.62, .55, .5, 40, 1, true), glassMat(0xffffff, .3), 0, .25, 0, false), mesh(new T.CylinderGeometry(.55, .55, .02, 40), glassMat(0xffffff, .4), 0, .01, 0, false));
  const wTop = mesh(new T.CircleGeometry(.6, 40).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: C(0x8fd3f0), transparent: true, opacity: .7, roughness: .02, clearcoat: 1, depthWrite: false }), 0, .43, 0, false); tr.add(wTop);
  tr.add(mesh(new T.CylinderGeometry(.585, .53, .42, 40), new T.MeshPhysicalMaterial({ color: C(0x3aa6d8), transparent: true, opacity: .32, roughness: .05, depthWrite: false }), 0, .22, 0, false));
  S.add(tr);
  /* oxygen bubbles (pool) */
  const bubMat = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: .05, clearcoat: 1 });
  const pool = Array.from({ length: 36 }, () => { const m = mesh(new T.SphereGeometry(.04, 14, 10), bubMat, 0, -5, 0, false); m.visible = false; S.add(m); return { m, on: false, v: 0 }; });
  const r = rng(11);
  function emit() { const b = pool.find(p => !p.on); if (!b) return; b.on = true; b.v = .55 + r() * .25; b.m.visible = true; b.m.scale.setScalar(.7 + r() * .7); b.m.position.set(SRC[0] + (r() - .5) * .03, SRC[1], SRC[2] + (r() - .5) * .03); }

  /* ---------- wall: catalase poster + shelf ---------- */
  const poster = canvasTex(640, 400, (g, w, h) => {
    g.fillStyle = "#0f2a3c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd75e"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("ENZYMES: CATALASE", w / 2, 56);
    g.fillStyle = "#e8f4fb"; g.font = "bold 34px Arial"; g.fillText("2H₂O₂  →  2H₂O  +  O₂", w / 2, 120);
    BUF.forEach(([ph, col], i) => { g.fillStyle = "#" + col.toString(16).padStart(6, "0"); g.fillRect(60 + i * 100, 180, 88, 64); g.fillStyle = "#111"; g.font = "bold 28px Arial"; g.fillText("pH" + ph, 104 + i * 100, 222); });
    g.fillStyle = "#9db4c4"; g.font = "22px Arial"; g.fillText("each enzyme has an optimum pH", w / 2, 300); g.fillText("extreme pH changes the active site", w / 2, 340);
  });
  S.add(mesh(new T.BoxGeometry(2.1, 1.35, .05), std(0x1b2a34, .5), -1.9, 1.5, -1.46), mesh(new T.PlaneGeometry(2, 1.25), new T.MeshBasicMaterial({ map: poster, toneMapped: false }), -1.9, 1.5, -1.43, false));
  S.add(mesh(new T.BoxGeometry(3.2, .06, .4), std(0x8a6038, .6), 2.4, 1.3, -1.3));
  [[0xbfe6f5, "H2O2 5%", 1.4], [0xe9dcb4, "POTATO", 1.9], [0xf4f1e6, "STARCH", 2.4], [0x3d64d8, "BIURET", 2.9], [0xc98a2a, "IODINE", 3.4]].forEach(b => { const bt = bottle(b[2], -1.3, b[0], b[1]); bt.position.y = 1.33; S.add(bt); });

  /* ---------- the stopwatch ---------- */
  const swCanvas = document.createElement("canvas"); swCanvas.width = 320; swCanvas.height = 180;
  const swTex = new T.CanvasTexture(swCanvas); swTex.encoding = T.sRGBEncoding;
  function drawSw(txt, hot) { const g = swCanvas.getContext("2d"); g.fillStyle = "#12161c"; g.fillRect(0, 0, 320, 180); g.strokeStyle = "#ffd75e"; g.lineWidth = 6; g.strokeRect(5, 5, 310, 170); g.fillStyle = hot ? "#7dffb4" : "#ffd75e"; g.font = "bold 78px monospace"; g.textAlign = "center"; g.fillText(txt, 160, 108); g.font = "bold 22px monospace"; g.fillStyle = "#9db4c4"; g.fillText("min : sec", 160, 150); swTex.needsUpdate = true; }
  drawSw("00:00");
  const sw = new T.Group(); sw.position.set(3.7, 0, -.45);
  sw.add(mesh(new T.BoxGeometry(.9, .55, .08), std(0x20262e, .4), 0, .55, 0), mesh(new T.BoxGeometry(.2, .3, .2), std(0x20262e, .4), 0, .15, 0));
  sw.add(mesh(new T.PlaneGeometry(.82, .46), new T.MeshBasicMaterial({ map: swTex, toneMapped: false }), 0, .55, .045, false)); S.add(sw);

  const NM = 120, mPos = new Float32Array(NM * 3);
  for (let i = 0; i < NM; i++) { mPos[i * 3] = (r() - .5) * 10; mPos[i * 3 + 1] = r() * 2.6; mPos[i * 3 + 2] = (r() - .5) * 2.6; }
  const mGeo = new T.BufferGeometry(); mGeo.setAttribute("position", new T.BufferAttribute(mPos, 3));
  S.add(new T.Points(mGeo, new T.PointsMaterial({ color: 0xfff3d6, size: .02, transparent: true, opacity: .5, depthWrite: false })));

  const anim = { shake: 0, rate: 0, acc: 0, pulse: 0 };
  st.onFrame.push((dt, t) => {
    if (!reduced()) { for (let i = 0; i < NM; i++) { mPos[i * 3 + 1] += dt * .03; if (mPos[i * 3 + 1] > 2.6) mPos[i * 3 + 1] = 0; } mGeo.attributes.position.needsUpdate = true; }
    pool.forEach(b => { if (!b.on) return; b.m.position.y += dt * b.v; b.m.position.x += Math.sin(t * 5 + b.v * 9) * dt * .02; if (b.m.position.y >= SURF) { b.on = false; b.m.visible = false; if (!reduced()) st.burst(new T.Vector3(b.m.position.x, SURF + .02, b.m.position.z), 0xffffff, 4, .35, .03); } });
    if (anim.shake > 0) { anim.shake = Math.max(0, anim.shake - dt * .8); tube.rotation.z = reduced() ? 0 : Math.sin(t * 22) * .05 * anim.shake; } else tube.rotation.z = 0;
    flasks.forEach(f => { if (f.ring.visible) f.ring.rotation.z = t; });
    if (anim.pulse > 0) { anim.pulse = Math.max(0, anim.pulse - dt * 1.2); liqMat.emissive = liqMat.emissive || new T.Color(0); liqMat.emissive.setRGB(.25 * anim.pulse, .25 * anim.pulse, .18 * anim.pulse); }
    if (!reduced()) { const p = wTop.geometry.attributes.position; /* circle geometry: gentle ripple on vertex y after rotation */ }
  });

  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    stopwatch(txt, hot) { drawSw(txt, hot); },
    select(i) { flasks.forEach((f, k) => { f.ring.visible = k === i; if (k === i && !reduced()) st.tween(f.g.position, { z: .75 }, .25); else st.tween(f.g.position, { z: .55 }, .25); }); },
    /* tube contents: level 0..1 of the tube, colour hex */
    fill(h, hex) { st.tween({ get v() { return level; }, set v(x) { setLevel(x); } }, { v: h }, .5); if (hex != null) liqMat.color.copy(C(hex)); anim.pulse = 1; },
    setColour(hex) { liqMat.color.copy(C(hex)); },
    foam(k) { foam.visible = k > 0; foam.scale.y = Math.max(.001, k * .35); foam.position.y = .05 + level + foam.scale.y / 2; },
    bung(on) { bung.visible = on; dTube.visible = on; },
    emit, shake() { anim.shake = 1.2; },
    clearBubbles() { pool.forEach(b => { b.on = false; b.m.visible = false; }); },
    burst(where, colour) { const p = { buffers: [-2.7, .5, .5], tube: [.5, .9, -.15], trough: [1.5, .5, .2] }[where] || [0, 1, 0]; st.burst(new T.Vector3(...p), colour, 28, 2, .07); st.punch(.92); },
    dispose() { st.dispose(); },
  };
}
