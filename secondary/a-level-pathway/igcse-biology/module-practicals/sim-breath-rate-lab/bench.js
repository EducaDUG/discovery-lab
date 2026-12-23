/* Breath Rate Lab: a school sports hall (orbitable). Varnished wooden court with lines, wall bars, basketball hoops, high windows
   with daylight, a big wall clock, a volunteer who really breathes and jogs on the spot, and a table with two flasks (A and B) joined
   by tubes to a mouthpiece. Display only: every result is decided in app.js. */
/* global THREE */
import { T, C, makeStage, mesh, std, glassMat, canvasTex, noiseTex, reduced, rng } from "./kit.js?v=1";

export const ZONES = {
  person: { theta: .1, phi: 1.3, dist: 6.6, target: [-2.1, 1.5, 0] },
  flasks: { theta: -.12, phi: 1.22, dist: 5.4, target: [2.9, 1.5, 0] },
  whole: { theta: .08, phi: 1.12, dist: 11.5, target: [0, 1.8, 0] },
};
/* hydrogencarbonate indicator: 0 purple ... 2 orange (air) ... 4 yellow (high CO2); limewater uses its own pair */
export const COL = { purple: 0x8a3b9e, pink: 0xc0508a, orange: 0xf08432, amber: 0xf2b035, yellow: 0xf4d23a, clear: 0xdff1fb, milky: 0xf3f1e6 };
export const SHIRTS = [0xe8442f, 0x2f7de8, 0x2fb56a];

export function mountBench(host) {
  const st = makeStage(host, { cam: ZONES.whole, exposure: 1.1, shadowRange: 10, sunPos: [-4, 9, 7], envTop: "#cfe3f5", limits: { minDist: 2.2, maxDist: 16, minPhi: .4, maxPhi: 1.5 }, fitAspect: 1.7, swayAmp: .02 });
  if (!st) return null;
  const S = st.scene, r = rng(51);
  S.background = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9db7cf"); gr.addColorStop(1, "#e8e2d4"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  S.fog = new T.Fog(C(0xdcd8cc), 16, 36);
  /* varnished floor with court lines */
  const floor = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#c98f4f"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "rgba(255,230,170,.10)" : "rgba(90,50,10,.08)"; g.fillRect(0, i * h / 40, w, h / 40); }
    for (let i = 0; i < 700; i++) { g.fillStyle = "rgba(80,45,10," + (.04 + r() * .06) + ")"; g.fillRect(r() * w, r() * h, 20 + r() * 80, 1); }
    g.strokeStyle = "#f4f2ea"; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80); g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w / 2, h - 40); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 70, 0, 6.283); g.stroke(); g.strokeStyle = "#e3463a"; g.strokeRect(40, h / 2 - 110, 190, 220); g.strokeRect(w - 230, h / 2 - 110, 190, 220);
  });
  S.add(mesh(new T.BoxGeometry(15, .2, 8), std(0xc98f4f, .32, .02, { map: floor }), 0, -.1, 0, false));
  /* walls */
  const wall = noiseTex("#d9d3c3", .06, 3000, [6, 2], 256, 7);
  S.add(mesh(new T.BoxGeometry(15, 5.2, .2), std(0xd9d3c3, .9, 0, { map: wall }), 0, 2.6, -4.1, false));
  for (const sx of [-1, 1]) S.add(mesh(new T.BoxGeometry(.2, 5.2, 8), std(0xd9d3c3, .9, 0, { map: wall }), sx * 7.5, 2.6, 0, false));
  S.add(mesh(new T.BoxGeometry(15, .9, .22), std(0x2f5f8f, .8), 0, .45, -4.08, false));
  /* wall bars */
  const bar = std(0xb77d3e, .5);
  for (const x0 of [-6.6, 4.9]) { for (let i = 0; i < 12; i++) S.add(mesh(new T.CylinderGeometry(.03, .03, 1.7, 8), bar, x0 + .85, .5 + i * .27, -3.95, false).rotateZ(Math.PI / 2)); for (const dx of [0, 1.7]) S.add(mesh(new T.BoxGeometry(.08, 3.8, .1), bar, x0 + dx, 1.9, -3.95, false)); }
  /* high windows with daylight and glow panes */
  const wtex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,250,225,.95)"); gr.addColorStop(1, "rgba(255,250,225,.35)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const beams = [];
  for (let i = 0; i < 6; i++) { const x = -5.5 + i * 2.2; S.add(mesh(new T.BoxGeometry(1.5, 1.1, .06), new T.MeshBasicMaterial({ color: C(0xfff6d8), toneMapped: false }), x, 4.2, -3.97, false)); S.add(mesh(new T.BoxGeometry(1.6, .06, .1), std(0x555a60, .5, .4), x, 4.78, -3.95, false), mesh(new T.BoxGeometry(1.6, .06, .1), std(0x555a60, .5, .4), x, 3.62, -3.95, false)); S.add(mesh(new T.BoxGeometry(.05, 1.1, .1), std(0x555a60, .5, .4), x, 4.2, -3.95, false));
    const b = mesh(new T.PlaneGeometry(1.2, 6), new T.MeshBasicMaterial({ map: wtex, transparent: true, opacity: .25, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), x + .6, 2.2, -2.3, false); b.rotation.x = -.2; b.rotation.z = -.28; S.add(b); beams.push(b); }
  /* basketball hoops */
  for (const sx of [-1, 1]) { const hp = new T.Group(); hp.position.set(sx * 7.3, 3.3, 0); hp.add(mesh(new T.BoxGeometry(.06, 1, 1.5), std(0xf4f4f0, .3, .1, { transparent: true, opacity: .9 }), 0, .3, 0), mesh(new T.TorusGeometry(.26, .018, 8, 20), std(0xe0541f, .4, .5), -sx * .3, 0, 0).rotateX(Math.PI / 2)); S.add(hp); }
  /* benches along the back wall */
  for (const x of [-4.2, 4.6]) { S.add(mesh(new T.BoxGeometry(2.2, .12, .5), std(0xb77d3e, .5), x, .52, -3.4), mesh(new T.BoxGeometry(2.2, .06, .4), std(0x2f5f8f, .7), x, .62, -3.4, false)); for (const dx of [-.95, .95]) S.add(mesh(new T.BoxGeometry(.08, .5, .4), std(0x2a2f36, .5, .6), x + dx, .26, -3.4)); }
  /* wall clock (big, readable: used for the minute) */
  const clockCv = document.createElement("canvas"); clockCv.width = 256; clockCv.height = 128; const cg = clockCv.getContext("2d");
  const clockTex = new T.CanvasTexture(clockCv); clockTex.encoding = T.sRGBEncoding;
  function drawClock(txt, hot) { cg.fillStyle = "#101418"; cg.fillRect(0, 0, 256, 128); cg.fillStyle = hot ? "#ff5a3c" : "#7dffb4"; cg.font = "bold 78px monospace"; cg.textAlign = "center"; cg.fillText(txt, 128, 92); clockTex.needsUpdate = true; }
  drawClock("0:00", false);
  const clockM = mesh(new T.BoxGeometry(1.6, .8, .12), [std(0x1c2026), std(0x1c2026), std(0x1c2026), std(0x1c2026), new T.MeshBasicMaterial({ map: clockTex, toneMapped: false }), std(0x1c2026)], -2.1, 3.4, -3.95, false); S.add(clockM);

  /* ---------- the volunteer ---------- */
  const P = new T.Group(); P.position.set(-2.1, 0, 0); S.add(P);
  const skin = std(0xe0b08a, .6), shorts = std(0x1f2a44, .7), shoes = std(0xf4f4f4, .5);
  const shirtMat = std(SHIRTS[0], .6);
  const body = new T.Group(); body.position.y = 1.0; P.add(body);
  const torso = mesh(new T.CylinderGeometry(.33, .28, .8, 20), shirtMat, 0, .45, 0); body.add(torso);
  const chest = mesh(new T.SphereGeometry(.34, 20, 14), shirtMat, 0, .62, .02); chest.scale.set(1.05, .75, .72); body.add(chest);
  body.add(mesh(new T.CylinderGeometry(.29, .3, .22, 18), shorts, 0, .0, 0), mesh(new T.SphereGeometry(.19, 18, 14), skin, 0, 1.2, 0), mesh(new T.CylinderGeometry(.07, .08, .14, 10), skin, 0, .97, 0));
  body.add(mesh(new T.SphereGeometry(.2, 18, 12, 0, 6.283, 0, 1.7), std(0x3a2a1c, .8), 0, 1.24, -.02));
  const arms = [-1, 1].map(sx => { const g = new T.Group(); g.position.set(sx * .42, .78, 0); g.add(mesh(new T.CylinderGeometry(.07, .06, .5, 10), skin, 0, -.25, 0), mesh(new T.SphereGeometry(.065, 10, 8), skin, 0, -.52, 0)); body.add(g); return g; });
  const legs = [-1, 1].map(sx => { const g = new T.Group(); g.position.set(sx * .15, -.05, 0); g.add(mesh(new T.CylinderGeometry(.1, .08, .55, 12), skin, 0, -.28, 0), mesh(new T.CylinderGeometry(.085, .07, .5, 12), skin, 0, -.78, 0), mesh(new T.BoxGeometry(.16, .09, .3), shoes, 0, -1.04, .06)); body.add(g); return g; });
  const shadow = mesh(new T.CircleGeometry(.55, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false }), 0, .005, 0, false); shadow.rotation.x = -Math.PI / 2; P.add(shadow);
  /* breath puffs */
  const NP = 16, pp = new Float32Array(NP * 3); for (let k = 0; k < NP; k++) pp[k * 3 + 1] = -9;
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pp, 3)); const puffs = new T.Points(pg, new T.PointsMaterial({ color: 0xffffff, size: .1, transparent: true, opacity: .55, depthWrite: false })); P.add(puffs);
  const mat = mesh(new T.BoxGeometry(1.2, .04, .8), std(0x2a8f8f, .8), 0, .01, 0, false); P.add(mat);
  /* a quiet crowd of cones and a ball for set dressing */
  for (let i = 0; i < 4; i++) S.add(mesh(new T.ConeGeometry(.12, .3, 14), std(0xff7a1a, .6), -4.6 + i * .5, .15, 2.2));
  S.add(mesh(new T.SphereGeometry(.24, 18, 14), std(0xe5782b, .6), -5.2, .24, 1.2));

  /* ---------- the flask table (station B) ---------- */
  const table = new T.Group(); table.position.set(2.9, 0, 0); S.add(table);
  table.add(mesh(new T.BoxGeometry(3.4, .12, 1.4), std(0xb77d3e, .5, .05, { map: noiseTex("#b77d3e", .15, 3000, [4, 1], 256, 5) }), 0, .9, 0));
  for (const dx of [-1.55, 1.55]) for (const dz of [-.55, .55]) table.add(mesh(new T.BoxGeometry(.1, .9, .1), std(0x6a4a28, .7), dx, .45, dz));
  function flask(x, label) {
    const g = new T.Group(); g.position.set(x, .96, 0); table.add(g);
    const prof = [new T.Vector2(.0, 0), new T.Vector2(.5, 0), new T.Vector2(.52, .06), new T.Vector2(.2, .9), new T.Vector2(.19, 1.25), new T.Vector2(.22, 1.3)];
    g.add(mesh(new T.LatheGeometry(prof, 36), glassMat(0xeaf8ff, .3), 0, 0, 0, false));
    const liq = mesh(new T.CylinderGeometry(.43, .47, .5, 32), new T.MeshPhysicalMaterial({ color: C(COL.orange), transparent: true, opacity: .85, roughness: .1, depthWrite: false }), 0, .27, 0, false); liq.visible = false; g.add(liq);
    g.add(mesh(new T.CylinderGeometry(.24, .2, .2, 20), std(0x6e4a2b, .9), 0, 1.36, 0));
    const tag = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#222"; c.font = "bold 90px Arial"; c.textAlign = "center"; c.fillText(label, w / 2, 100); });
    g.add(mesh(new T.PlaneGeometry(.34, .34), new T.MeshBasicMaterial({ map: tag, toneMapped: false }), 0, 1.78, 0, false));
    const NB = 14, bp = new Float32Array(NB * 3); for (let k = 0; k < NB; k++) bp[k * 3 + 1] = -9;
    const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.BufferAttribute(bp, 3)); const bub = new T.Points(bg, new T.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .85, depthWrite: false })); g.add(bub);
    return { g, liq, bub, bg, bp, NB, on: 0, label };
  }
  const FA = flask(-.8, "A"), FB = flask(.8, "B");
  /* tubes: A inlet (long, in the liquid), B inlet from the mouthpiece; short outlets */
  const tubeMat = std(0xd6584a, .5);
  function pipe(pts) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); return mesh(new T.TubeGeometry(c, 30, .03, 8), tubeMat, 0, 0, 0, false); }
  table.add(pipe([[-.8, 2.34, 0], [-.8, 2.6, 0], [-1.3, 2.6, .3], [-1.3, 1.5, .5]]), pipe([[-.8, 2.34, .1], [-.8, 2.7, .2], [0, 2.7, .3], [.8, 2.7, .2], [.8, 2.34, .1]]), pipe([[.8, 2.34, -.1], [.8, 2.6, -.3], [1.3, 2.4, -.4], [1.5, 1.3, -.5]]));
  const mouth = mesh(new T.CylinderGeometry(.09, .09, .22, 14), std(0xf2f2f2, .4), 1.5, 1.2, -.5); table.add(mouth);

  /* the blower: a second volunteer breathing out through the mouthpiece */
  const BL = new T.Group(); BL.position.set(1.5, 0, -1.15); table.add(BL);
  const bsk = std(0xd9a37c, .6), bsh = std(0x3b7dd8, .6);
  BL.add(mesh(new T.CylinderGeometry(.3, .26, .8, 18), bsh, 0, 1.4, 0), mesh(new T.CylinderGeometry(.09, .1, .12, 10), bsk, 0, 1.9, 0), mesh(new T.CylinderGeometry(.09, .09, .9, 10), std(0x1f2a44, .7), -.12, .45, 0), mesh(new T.CylinderGeometry(.09, .09, .9, 10), std(0x1f2a44, .7), .12, .45, 0));
  const bhead = new T.Group(); bhead.position.y = 2.15; BL.add(bhead); bhead.add(mesh(new T.SphereGeometry(.2, 18, 14), bsk, 0, 0, 0), mesh(new T.SphereGeometry(.21, 18, 10, 0, 6.283, 0, 1.6), std(0x6a3b1c, .8), 0, .03, -.02));
  const cheeks = [-1, 1].map(sx => { const c = mesh(new T.SphereGeometry(.07, 12, 10), bsk, sx * .12, -.06, .15); bhead.add(c); return c; });
  const bwalk = Math.PI; let blow = 0;
  /* animation state (set by app.js) */
  const A = { act: "rest", hz: .25, t0: 0, puffAt: 0, ph: 0 };
  const sdust = 100, dp = new Float32Array(sdust * 3); for (let i = 0; i < sdust; i++) { dp[i * 3] = (r() - .5) * 13; dp[i * 3 + 1] = r() * 4; dp[i * 3 + 2] = (r() - .5) * 7; }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); S.add(new T.Points(dg, new T.PointsMaterial({ color: 0xfff6d0, size: .03, transparent: true, opacity: .6, depthWrite: false })));
  st.onFrame.push((dt, t) => {
    const calm = reduced();
    A.ph += dt * A.hz * 6.283; const br = Math.sin(A.ph);
    chest.scale.set(1.05 + br * .04, .75 + br * .05, .72 + br * .05);
    A.jv = (A.jv || 0) + ((A.act === "jog" && !calm ? 1 : 0) - (A.jv || 0)) * Math.min(1, dt * 3); A.rp = (A.rp || 0) + dt * 9 * A.jv; const jv = A.jv, k = Math.sin(A.rp) * jv;
    legs[0].rotation.x = k * .75; legs[1].rotation.x = -k * .75; arms[0].rotation.x = -k * .8; arms[1].rotation.x = k * .8;
    body.position.y = 1.0 + Math.abs(Math.sin(A.rp)) * .1 * jv + br * .005; body.rotation.x = .12 * jv + (A.act === "rest" ? Math.max(0, .35 - (A.jv || 0)) * .25 * (A.pant || 0) : 0);
    /* breath puffs rise when breathing out */
    if (br > .98 && t - A.puffAt > .3) { A.puffAt = t; for (let n = 0; n < NP; n++) if (pp[n * 3 + 1] < 0) { pp[n * 3] = (r() - .5) * .1; pp[n * 3 + 1] = 1.25 + 1.0; pp[n * 3 + 2] = .22; pp[n * 3 + 3 - 3 + 1] = 2.25; break; } }
    for (let n = 0; n < NP; n++) if (pp[n * 3 + 1] > 0) { pp[n * 3 + 2] += dt * .35; pp[n * 3 + 1] += dt * .12; if (pp[n * 3 + 2] > .9) pp[n * 3 + 1] = -9; }
    pg.attributes.position.needsUpdate = true;
    if (!calm) { for (let i = 0; i < sdust; i++) { dp[i * 3 + 1] += dt * .03; if (dp[i * 3 + 1] > 4.2) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; beams.forEach((b, i) => { b.material.opacity = .22 + Math.sin(t * .6 + i) * .06; }); }
    for (const F of [FA, FB]) if (F.on > 0) { F.on -= dt; for (let n = 0; n < F.NB; n++) { if (F.bp[n * 3 + 1] < 0 || F.bp[n * 3 + 1] > .75) { F.bp[n * 3] = (r() - .5) * .3; F.bp[n * 3 + 1] = .12 + r() * .1; F.bp[n * 3 + 2] = (r() - .5) * .3; } F.bp[n * 3 + 1] += dt * .6; } F.bg.attributes.position.needsUpdate = true; F.bub.visible = true; } else F.bub.visible = false;
  });
  const flk = k => (k === "A" ? FA : FB);
  st.onFrame.push((dt, t) => { blow = Math.max(0, blow - dt); const f = Math.min(1, blow / .45); const e = Math.sin(f * Math.PI); cheeks.forEach(c => c.scale.setScalar(1 + e * .9)); bhead.rotation.x = -e * .25; bhead.position.z = e * .25; const g = Math.sin(t * 2) * .02; BL.position.y = g; });
  return {
    st,
    zone(z) { st.flyTo(ZONES[z] || ZONES.whole); },
    shirt(i) { shirtMat.color.set(C(SHIRTS[i % 3])); },
    act(a) { A.act = a; },
    rate(hz) { A.hz = hz; },
    clock(txt, hot) { drawClock(txt, hot); },
    flasksReset() { for (const F of [FA, FB]) { F.liq.visible = false; F.on = 0; } },
    fill(kind) { for (const F of [FA, FB]) { F.liq.visible = true; F.liq.material.color.set(C(kind === "lime" ? COL.clear : COL.orange)); F.liq.material.opacity = kind === "lime" ? .4 : .85; } },
    breathe(k) { flk(k).on = .45; if (k === "B") blow = .45; },
    pant(v) { A.pant = v; },
    mix(kind, f) { const F = FB; if (kind === "lime") { F.liq.material.color.copy(C(COL.clear)).lerp(C(COL.milky), f); F.liq.material.opacity = .4 + f * .55; } else { F.liq.material.color.copy(C(COL.orange)).lerp(C(COL.yellow), f); } },
    burst(hex) { st.burst(new T.Vector3(2.9 + .8, 2.6, 0), hex, 22, 2, .07); st.punch(.95); },
    burstPerson(hex) { st.burst(new T.Vector3(-2.1, 2.5, 0), hex, 22, 2, .07); st.punch(.95); },
    dispose() { st.dispose(); },
  };
}
