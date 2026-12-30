/* FocusBeat Evidence Desk - the student is the editor of a night radio newsroom.
   Claim -> mixer (six paired records) -> scale -> balanced re-run -> broadcast booth,
   plus the "Broadcast Delay" bonus. All state lives in sim.state. The 3D studio only
   reads that state: every action also has a button, so it works without WebGL. */
import { L, T, C, loadThree, makeStage, hud, h, button, row, sfx, audio, rng, std, mesh, tag, canvasTex, noiseTex, glowSprite, reduced, shake, photoNotes, creditsHTML, miniGame } from "../../../../../../engine/lab-kit.js?v=1";
import { speak, stopSpeaking } from "../../../../../../engine/accessibility.js?v=21";

/* ------------------------------------------------------------------ data */
const KIDS = [["A", "●", 5, 7, 0xff7a3d], ["B", "▲", 6, 8, 0x35d0ff], ["C", "■", 7, 6, 0xff5ca8], ["D", "◆", 4, 6, 0x9b7bff], ["E", "★", 8, 8, 0xffd54a], ["F", "✚", 6, 7, 0x2bf0a0]];
const SIM_BASE = [5, 6, 7, 4, 8, 6];
const name = k => `${k[0]} ${k[1]}`;
const num = v => String(Math.round(v * 10) / 10).replace(".", L(".", ","));

const CSS = `
.fb .lk-view{height:clamp(300px,52vh,520px)}
.fb .lk-msg:empty{display:none}
.fb-tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;background:#101a30}
.fb-tabs .lk-btn{white-space:nowrap}
.fb-cap{margin:0;font-size:1.15rem;font-weight:900;color:#ffd54a;text-align:center;padding:.6em;border:1px dashed #6b5a22;border-radius:14px}
.fb-pairs{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:8px}
.fb-pair{border:1px solid #2b3b60;border-radius:14px;padding:8px;background:#141d33;display:grid;gap:6px}
.fb-pair.pinned{border-color:#2bf0a0}
.fb-pair b{font-size:1rem}
.fb-discs{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.fb-disc{min-height:70px;border-radius:12px;border:1px solid #33466f;background:radial-gradient(circle at 50% 42%,#ffd54a 0 7px,#0a0f1c 8px 24px,#222c45 25px 27px,#0a0f1c 28px);color:#eef4ff;font:inherit;font-weight:800;font-size:.72rem;cursor:pointer;display:grid;align-content:space-between;padding:4px}
.fb-disc span{background:rgba(8,12,24,.88);border-radius:8px;padding:1px 3px}
.fb-disc[aria-pressed=true]{border-color:#2bf0a0;box-shadow:0 0 10px rgba(43,240,160,.45)}
.fb-wave{display:flex;align-items:center;gap:2px;height:22px}.fb-wave i{flex:1;background:#35d0ff;border-radius:2px;opacity:.55}
.fb table{width:100%;border-collapse:collapse;font-size:.86rem}.fb td,.fb th{border:1px solid #2b3b60;padding:.3em .4em;text-align:center}
.fb-scroll{overflow-x:auto}
.fb-head{border:1px solid #2b3b60;border-radius:14px;padding:.7em .9em;background:#141d33;margin:0;font-weight:800}
.fb-head small{display:block;color:#93a7d1;text-transform:uppercase;letter-spacing:.06em}
.fb-head.air{border-color:#2bf0a0;background:#0f2a22}
.fb-flash{animation:fbpulse 1.6s ease-in-out 3}@keyframes fbpulse{50%{box-shadow:0 0 0 6px rgba(255,213,74,.55)}}
[data-reduced-motion=on] .fb-flash{animation:none;box-shadow:0 0 0 3px #ffd54a}`;

/* ------------------------------------------------------------ 3D studio */
function screenTex(draw) {
  const cv = document.createElement("canvas"); cv.width = 768; cv.height = 432;
  const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.minFilter = T.LinearFilter;
  return { t, paint(...a) { draw(cv.getContext("2d"), cv.width, cv.height, ...a); t.needsUpdate = true; } };
}
function studio(view, onPick) {
  const st = makeStage(view, { cam: { theta: 0, phi: 1.16, dist: 8.2, target: [0, 1.35, -.4] }, limits: { minPhi: .5, maxPhi: 1.45, minDist: 3.5, maxDist: 13 }, fitAspect: 1.5, sun: 1.1, hemi: .5, sunColor: 0xbfd2ff, shadowRange: 8, swayAmp: .08 });
  if (!st) return null;
  const sc = st.scene, r = rng(31);
  const add = (geo, mat, x, y, z, sh) => { const m = mesh(geo, mat, x, y, z, sh); sc.add(m); return m; };
  const box = (w, hh, d) => new T.BoxGeometry(w, hh, d);
  sc.background = C(0x070b18);
  const lit = (color, k = 1) => new T.MeshBasicMaterial({ color: C(color), toneMapped: false, transparent: k < 1, opacity: k });

  /* floor, walls, rug */
  add(box(26, .2, 22), std(0x3a2a22, .65, .05, { map: noiseTex("#9a7a63", .3, 2400, [6, 6]) }), 0, -1.3, 1);
  add(new T.CylinderGeometry(4.6, 4.6, .03, 48), std(0x283a63, .95), 0, -1.18, .6, false);
  const wall = std(0x202b47, .92, 0, { map: noiseTex("#8d9bbd", .22, 2000, [3, 2]) });
  add(box(.3, 7, 12), wall, -7.2, 2.1, 1); add(box(.3, 7, 12), wall, 7.2, 2.1, 1);
  add(box(14.4, 1.7, .3), wall, 0, -.5, -4.2); add(box(14.4, 1.3, .3), wall, 0, 4.95, -4.2);
  [-6.6, -2.4, 2.4, 6.6].forEach(x => add(box(x === -6.6 || x === 6.6 ? 1.2 : .18, 4, .34), std(0x141b2e, .7, .3), x, 2.35, -4.2));
  for (let s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(box(.12, .85, .85), std((i + j) % 2 ? 0x31406a : 0x25325a, 1), s * 7, .9 + j * .95, -2.6 + i * .95);

  /* the city at night, beyond the window */
  const sky = canvasTex(1024, 512, (g, w, hh) => {
    const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#050a1c"); gr.addColorStop(.62, "#1a2a58"); gr.addColorStop(1, "#40305c"); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.2 + r() * .7})`; g.fillRect(r() * w, r() * hh * .5, r() > .9 ? 3 : 1.5, 1.5); }
    g.fillStyle = "#fdf3c8"; g.beginPath(); g.arc(820, 90, 34, 0, 7); g.fill(); g.fillStyle = "#14224a"; g.beginPath(); g.arc(806, 80, 30, 0, 7); g.fill();
  });
  add(new T.PlaneGeometry(26, 9), new T.MeshBasicMaterial({ map: sky }), 0, 2.6, -11, false);
  const windows = [];
  for (let i = 0; i < 26; i++) {
    const w = .55 + r() * .75, hh = 1.3 + r() * 2.7, x = -9.5 + i * .76, z = -7.6 - r() * 2.4;
    const tex = canvasTex(64, 128, (g, cw, ch) => { g.fillStyle = "#0b1126"; g.fillRect(0, 0, cw, ch); for (let y = 6; y < ch - 6; y += 11) for (let xx = 6; xx < cw - 8; xx += 13) if (r() > .55) { g.fillStyle = r() > .3 ? "#ffd98a" : "#8fd3ff"; g.fillRect(xx, y, 6, 6); } });
    add(box(w, hh, .4), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), x, -.6 + hh / 2, z, false);
  }
  add(box(22, .1, 3), std(0x0b1d3d, .12, .85), 0, -.55, -6.2, false);
  for (let i = 0; i < 22; i++) { const s = glowSprite([0xffd54a, 0x35d0ff, 0xff7a3d, 0x2bf0a0][i % 4], .45); s.position.set(-6.3 + i * .6, -.3 + (i % 2) * .06, -5.4); s.material.opacity = .12; sc.add(s); windows.push(s); }

  /* the mixing desk */
  const walnut = std(0x5a3420, .45, .1, { map: noiseTex("#b98a66", .35, 1600, [4, 1]) }), metal = std(0x28324a, .35, .7, { map: noiseTex("#aab4c8", .18, 2600, [3, 2]) });
  add(box(6.6, .2, 2.3), walnut, 0, 0, .5); add(box(6.2, .12, 1.85), metal, 0, .16, .55);
  [-3, 3].forEach(x => add(box(.22, 1.2, 1.9), walnut, x, -.7, .5));
  add(box(6.6, .14, .18), std(0x1c2236, .5, .4), 0, .14, 1.68);
  const channels = KIDS.map((k, i) => {
    const x = -2.45 + i * .98;
    add(box(.06, .03, .85), std(0x05070d, .6), x - .12, .235, .85);
    const knob = add(box(.3, .16, .2), std(k[4], .35, .3), x - .12, .31, 1.18);
    knob.add(mesh(box(.32, .02, .03), lit(0xffffff), 0, .09, 0, false));
    const leds = []; for (let j = 0; j < 7; j++) leds.push(add(box(.09, .03, .07), lit(0x12203a), x + .24, .24, 1.2 - j * .12, false));
    for (let j = 0; j < 3; j++) add(new T.CylinderGeometry(.075, .09, .1, 16), std([0xd8dfee, k[4], 0x7785a8][j], .3, .6), x - .26 + j * .26, .28, .12);
    const sym = tag(name(k), "#" + k[4].toString(16).padStart(6, "0"), 1.05); sym.position.set(x, .36, 1.82); sc.add(sym);
    /* the two records of this student, on the rack behind the desk */
    add(box(.05, 1.25, .05), std(0x8b97b8, .3, .8), x, .85, -.55);
    const discs = [0, 1].map(j => {
      const g = new T.Group(); g.position.set(x, .72 + j * .62, -.52);
      const d = mesh(new T.CylinderGeometry(.29, .29, .04, 40), std(0x0b0e16, .22, .6), 0, 0, 0); d.rotation.x = Math.PI / 2; g.add(d);
      for (const rr of [.17, .23]) g.add(mesh(new T.TorusGeometry(rr, .005, 6, 40), std(0x3a4566, .3, .8), 0, 0, .025, false));
      const lab = mesh(new T.CircleGeometry(.1, 24), std(k[4], .5), 0, 0, .026, false); g.add(lab);
      g.add(mesh(box(.02, .08, .004), lit(0xffffff), 0, .05, .03, false));
      sc.add(g); st.pickable(d, () => onPick(i, j));
      let label = null;
      return { g, lab, base: .72 + j * .62, set(text) { if (label) { sc.remove(label); label.material.map.dispose(); label = null; } if (text) { label = tag(text, "#2bf0a0", .9); label.position.set(x, g.position.y, -.3); sc.add(label); } } };
    });
    st.pickable(knob, () => onPick(i, -1));
    return { x, knob, leds, discs, up: false };
  });

  /* wall screen (chart / claim), ON AIR sign */
  const screen = screenTex((g, w, hh, s) => {
    g.fillStyle = "#08101f"; g.fillRect(0, 0, w, hh); g.strokeStyle = "#35d0ff"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, hh - 6);
    g.textAlign = "center"; g.fillStyle = "#ffd54a"; g.font = "800 40px system-ui,sans-serif"; g.fillText(s.title, w / 2, 58);
    if (s.bars) {
      const base = s.base, top = 8, H = 270;
      s.bars.forEach(([label, v, col], i) => { const bh = Math.max(4, (v - base) / (top - base) * H), x = 190 + i * 250; g.fillStyle = col; g.fillRect(x, 355 - bh, 140, bh); g.fillStyle = "#fff"; g.font = "800 40px system-ui,sans-serif"; g.fillText(num(v), x + 70, 345 - bh); g.font = "700 30px system-ui,sans-serif"; g.fillText(label, x + 70, 395); });
      g.textAlign = "left"; g.fillStyle = base ? "#ff98a4" : "#93a7d1"; g.font = "700 26px system-ui,sans-serif"; g.fillText(L("Axis starts at ", "El eje empieza en ") + num(base), 24, 420);
    } else {
      g.fillStyle = "#fff";
      let size = 52, lines;
      do { g.font = `800 ${size}px system-ui,sans-serif`; lines = [""]; String(s.text).split(" ").forEach(wd => { const i = lines.length - 1; if (lines[i] && g.measureText(lines[i] + " " + wd).width > w - 80) lines.push(wd); else lines[i] = lines[i] ? lines[i] + " " + wd : wd; }); size -= 3; } while (lines.length * size * 1.3 > hh - 110 && size > 22);
      lines.forEach((ln, i) => g.fillText(ln, w / 2, 90 + (hh - 90 - lines.length * size * 1.3) / 2 + size + i * size * 1.3));
    }
  });
  add(box(3.3, 1.95, .1), std(0x111726, .4, .6), 0, 3.05, -2.1);
  add(new T.PlaneGeometry(3.12, 1.76), new T.MeshBasicMaterial({ map: screen.t, toneMapped: false }), 0, 3.05, -2.04, false);
  add(box(.05, 2.2, .05), std(0x333d5c, .4, .7), 0, 1.1, -2.15);
  const signTex = canvasTex(256, 96, (g, w, hh) => { g.fillStyle = "#2a0a10"; g.fillRect(0, 0, w, hh); g.fillStyle = "#ff5468"; g.font = "900 46px system-ui,sans-serif"; g.textAlign = "center"; g.fillText(L("ON AIR", "AL AIRE"), w / 2, 64); });
  const sign = add(box(1.25, .48, .1), new T.MeshBasicMaterial({ map: signTex, color: 0x444444, toneMapped: false }), 3.7, 3.55, -3.9, false);
  const signGlow = glowSprite(0xff5468, 2.2); signGlow.position.set(3.7, 3.55, -3.7); signGlow.material.opacity = 0; sc.add(signGlow);

  /* reel-to-reel, microphone, lamp, mug, speakers, plant */
  const deck = new T.Group(); deck.position.set(-4.4, .55, -.3); deck.rotation.y = .45; sc.add(deck);
  deck.add(mesh(box(1.7, 1.2, .35), std(0x9aa4bb, .3, .75), 0, 0, 0));
  const reels = [-.42, .42].map(x => { const g = new T.Group(); g.position.set(x, .18, .22); g.add(mesh(new T.TorusGeometry(.33, .035, 8, 36), std(0xe8edf7, .25, .7), 0, 0, 0)); for (let i = 0; i < 3; i++) { const s = mesh(box(.62, .05, .03), std(0xc7cede, .3, .6), 0, 0, 0); s.rotation.z = i * Math.PI / 3; g.add(s); } const tape = mesh(new T.CylinderGeometry(.19, .19, .05, 28), std(0x3b2316, .5), 0, 0, -.02); tape.rotation.x = Math.PI / 2; g.add(tape); deck.add(g); return g; });
  add(box(1.9, 1.15, .9), walnut, -4.4, -.62, -.3);
  const mic = new T.Group(); mic.position.set(2.95, .2, 1.05); sc.add(mic);
  const arm = mesh(new T.CylinderGeometry(.03, .03, 1.3, 10), std(0x333d5c, .3, .9), .2, .65, 0); arm.rotation.z = -.3; mic.add(arm);
  mic.add(mesh(new T.CylinderGeometry(.13, .13, .36, 24), std(0xc9d2e4, .25, .9), -.02, 1.36, 0));
  mic.add(mesh(new T.TorusGeometry(.17, .012, 8, 32), std(0x11141c, .6), -.02, 1.36, .19));
  const lampShade = add(new T.ConeGeometry(.24, .28, 24, 1, true), std(0xffb84a, .4, .4, { side: T.DoubleSide, emissive: C(0x7a4a10) }), -3, .95, .0);
  add(new T.CylinderGeometry(.025, .025, .85, 8), std(0xd9b25a, .3, .9), -3, .5, 0); const lg = new T.PointLight(C(0xffc16a), 1.4, 5); lg.position.set(-3, .85, .2); sc.add(lg);
  const lg2 = new T.PointLight(C(0x35d0ff), .9, 8); lg2.position.set(1.5, 2.4, 1.6); sc.add(lg2);
  add(new T.CylinderGeometry(.12, .1, .24, 20), std(0xff5ca8, .35), 2.95, .22, .25);
  const steam = []; for (let i = 0; i < 4; i++) { const s = glowSprite(0xdfe8ff, .16); s.position.set(2.95, .4 + i * .13, .25); s.material.opacity = .2; sc.add(s); steam.push(s); }
  const cones = []; [-5.6, 5.6].forEach(x => { add(box(1.05, 1.9, .8), std(0x171d2e, .55, .3), x, -.25, -2.4); [[-.55, .2], [.25, .34]].forEach(([y, rr]) => { const c = add(new T.ConeGeometry(rr, .12, 28), std(0x2c3550, .4, .6), x, y, -1.97); c.rotation.x = -Math.PI / 2; cones.push(c); }); });
  add(new T.CylinderGeometry(.32, .24, .55, 16), std(0xb4613d, .8), 5.6, -.92, -.2);
  for (let i = 0; i < 16; i++) { const leaf = add(new T.SphereGeometry(.22, 10, 8), std(i % 2 ? 0x2f8f4e : 0x45a862, .75), 5.6 + (r() - .5) * .7, -.45 + r() * .75, -.2 + (r() - .5) * .5); leaf.scale.set(.55, 1, .35); leaf.rotation.z = (r() - .5) * 1.6; }

  /* Rio, the night engineer: nods to the beat behind the desk */
  const rio = new T.Group(); rio.position.set(4.25, -.35, -.55); rio.rotation.y = -.5; sc.add(rio);
  const skin = std(0xc98d63, .65), shirt = std(0x2f9e8f, .7), dark = std(0x241a2e, .75);
  rio.add(mesh(new T.CylinderGeometry(.3, .38, .9, 20), shirt, 0, .45, 0));
  rio.add(mesh(new T.SphereGeometry(.3, 20, 14), shirt, 0, .9, 0));
  [-.14, .14].forEach(x => rio.add(mesh(new T.CylinderGeometry(.11, .1, .85, 12), dark, x, -.4, 0)));
  const head = new T.Group(); head.position.set(0, 1.42, 0); rio.add(head);
  head.add(mesh(new T.SphereGeometry(.27, 28, 20), skin, 0, 0, 0));
  const hair = mesh(new T.SphereGeometry(.29, 28, 18, 0, Math.PI * 2, 0, Math.PI * .52), dark, 0, .02, -.02); hair.rotation.x = -.3; head.add(hair);
  [-.09, .09].forEach(x => head.add(mesh(new T.SphereGeometry(.028, 8, 8), std(0x14101c, .2), x, .01, .255, false)));
  const smile = mesh(new T.TorusGeometry(.07, .012, 6, 16, Math.PI), std(0x6e2a2a, .5), 0, -.08, .25, false); smile.rotation.z = Math.PI; head.add(smile);
  head.add(mesh(new T.TorusGeometry(.31, .03, 8, 28, Math.PI), std(0x11141c, .4, .6), 0, .04, 0));
  [-.3, .3].forEach(x => { const c = mesh(new T.CylinderGeometry(.09, .09, .1, 18), std(0xff7a3d, .35, .3), x, 0, 0); c.rotation.z = Math.PI / 2; head.add(c); });
  const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .34, .88, 0); a.add(mesh(new T.CylinderGeometry(.075, .065, .65, 12), shirt, 0, -.3, 0)); a.add(mesh(new T.SphereGeometry(.085, 12, 10), skin, 0, -.66, 0)); a.rotation.z = s * .22; rio.add(a); return a; });

  /* floating notes of dust */
  const n = 220, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * 13; p[i * 3 + 1] = -1 + r() * 6; p[i * 3 + 2] = (r() - .5) * 8; }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(p, 3));
  const motes = new T.Points(geo, new T.PointsMaterial({ size: .035, color: C(0xbfd8ff), transparent: true, opacity: .45, depthWrite: false })); sc.add(motes);

  const state = { beat: 1, air: false, pulse: -1 };
  st.onFrame.push((dt, t) => {
    const calm = reduced();
    channels.forEach((ch, i) => {
      ch.discs.forEach(d => { if (!calm) d.g.rotation.z -= dt * (ch.up ? 1.6 : .35); });
      const level = ch.up ? 3 + Math.round(2 + 1.8 * Math.sin(t * 5 + i * 1.7)) : Math.round(1 + Math.sin(t * 1.6 + i) * .8);
      ch.leds.forEach((l, j) => l.material.color.copy(C(j < level ? (j > 4 ? 0xff5468 : j > 2 ? 0xffd54a : 0x2bf0a0) : 0x12203a)));
      const s = state.pulse === i && !calm ? 1 + .25 * Math.abs(Math.sin(t * 3)) : 1; ch.knob.scale.set(s, s, s);
    });
    if (calm) return;
    reels.forEach(g => g.rotation.z -= dt * (state.air ? 3 : 1.1));
    head.position.y = 1.42 + Math.sin(t * 3.4) * .025; head.rotation.x = Math.sin(t * 3.4) * .07;
    arms[1].rotation.x = -.5 + Math.sin(t * 2.1) * .18; arms[0].rotation.x = -.3 + Math.sin(t * 1.7 + 1) * .12;
    cones.forEach((c, i) => c.scale.y = 1 + Math.max(0, Math.sin(t * 7 + i)) * (state.air ? .5 : .15));
    steam.forEach((s, i) => { s.position.y = .38 + ((t * .16 + i * .25) % 1) * .6; s.material.opacity = .24 * (1 - (s.position.y - .38) / .6); });
    windows.forEach((s, i) => s.material.opacity = state.air ? .75 + .25 * Math.sin(t * 2 + i) : .12);
    motes.rotation.y = Math.sin(t * .05) * .15;
  });

  return {
    st, state,
    channel(i, up, v) { const ch = channels[i]; ch.up = up; st.tween(ch.knob.position, { z: up ? .55 : 1.18 }, .45); ch.discs.forEach((d, j) => { d.set(null); st.tween(d.g.position, { y: d.base + (up ? .16 + j * .06 : 0), z: up ? -.3 : -.52 }, .45, { done: () => d.set(v && v[j]) }); }); },
    burst(i) { st.burst(new T.Vector3(channels[i].x, 1.4, -.3), KIDS[i][4]); },
    screen(s) { screen.paint(s); },
    air(on) { state.air = on; sign.material.color.set(on ? 0xffffff : 0x444444); signGlow.material.opacity = on ? .8 : 0; if (calm()) windows.forEach(s => s.material.opacity = on ? .8 : .12); if (on) for (let i = 0; i < 6; i++) setTimeout(() => st.burst(new T.Vector3(-5 + i * 2, 2.4, -3.6), KIDS[i][4], 30, 2.6, .12), i * 160); },
    fly(where) { st.flyTo({ 0: { theta: 0, phi: 1.14, dist: 8.8, target: [0, 1.6, -.8] }, 1: { theta: 0, phi: 1.1, dist: 8.2, target: [0, 1.35, 0] }, 2: { theta: 0, phi: 1.45, dist: 5.4, target: [0, 2.7, -2] }, 3: { theta: -.2, phi: 1.08, dist: 7.2, target: [0, 1, 0] }, 4: { theta: .12, phi: 1.18, dist: 9.8, target: [0, 1.55, -.9] } }[where]); },
  };
  function calm() { return reduced(); }
}

/* closing theme: a short original melody */
function theme() {
  if (audio.muted) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)(); let t = ac.currentTime + .05;
    [[392, .16], [523, .16], [659, .16], [587, .16], [784, .34], [659, .16], [880, .5]].forEach(([f, d]) => {
      [f, f / 2].forEach((ff, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? "sine" : "triangle"; o.frequency.value = ff; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.06, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05); }); t += d;
    });
    setTimeout(() => ac.close(), 2500);
  } catch (e) {}
}

/* --------------------------------------------------------- observation */
export function observation(host, sim) {
  const credits = [["desk", "mesa de mezclas", "Rodrigo César", L("Public domain", "Dominio público"), "https://commons.wikimedia.org/wiki/File:Mixing_console.jpg"],
    ["microphone", "micrófono", "Galak76", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Studio_microphone_with_pop-shield_crop.jpg"],
    ["student", "estudiante", "Heidy Garcia", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Smiling_Student_Working_on_Assignments_at_Desk.jpg"]];
  photoNotes(host, sim, [
    { id: "desk", src: "./photos/desk.jpg", alt: L("A mixing desk with many faders", "Una mesa de mezclas con muchos controles"), note: L("A desk can make one voice louder than another. Editors choose what you notice first.", "Una mesa puede subir una voz más que otra. Quien edita decide qué notas primero.") },
    { id: "mic", src: "./photos/mic.jpg", alt: L("A studio microphone with a pop shield", "Un micrófono de estudio con filtro"), note: L("The ad says “helps EVERYONE”. That is one word about every single listener.", "El anuncio dice «ayuda a TODOS». Esa sola palabra habla de cada oyente.") },
    { id: "student", src: "./photos/student.jpg", alt: L("A student working at a desk with paper", "Un estudiante trabajando con papeles"), note: L("A student who takes a test twice has already practised once the second time.", "Quien hace una prueba dos veces ya ha practicado cuando la repite.") },
  ], creditsHTML(credits.map(c => [L(c[0], c[1]), c[2], c[3], c[4]])));
  sim.setScienceMethod("observation", L("A radio ad claims that FocusBeat helps everyone remember more.", "Un anuncio de radio afirma que FocusBeat ayuda a todos a recordar más."));
}

/* -------------------------------------------------------------- the lab */
export function investigate(host, sim) {
  host.innerHTML = "";
  if (!document.getElementById("fb-css")) { const s = document.createElement("style"); s.id = "fb-css"; s.textContent = CSS; document.head.append(s); }
  const S = sim.state;
  S.pins = S.pins || {}; S.up = S.up || {}; S.match = S.match || {}; S.order = S.order || KIDS.map(() => "silent"); S.runs = S.runs || []; S.head = S.head || {}; S.baseline = S.baseline || 0; S.tab = S.tab || 0; S.open = S.open || 0;
  const save = () => sim.saveState();
  sim.setScienceMethod({
    question: L("Does the original test show that FocusBeat helps everyone remember more words?", "¿Muestra la prueba original que FocusBeat ayuda a todos a recordar más palabras?"),
    variables: L("Changed: background audio (silence or FocusBeat). Measured: words correctly recalled. Watch out: which test came first, list difficulty and study time.", "Cambiado: audio de fondo (silencio o FocusBeat). Medido: palabras recordadas. Cuidado: qué prueba fue primero, dificultad de la lista y tiempo de estudio."),
  });

  const wrap = h("div"); host.append(wrap);
  const hd = hud(wrap, {
    missions: [["claim", L("Claim", "Afirmación")], ["pairs", L("Records", "Discos")], ["match", L("Match", "Parejas")], ["scale", L("Scale", "Escala")], ["rerun", L("Re-run", "Repetición")], ["air", L("On air", "Al aire")]],
    ranks: [L("Runner", "Becario"), L("Reporter", "Reportero"), L("Fact-checker", "Verificador"), L("Editor", "Editor"), L("Chief editor", "Jefe de redacción")], store: S, save,
  });
  hd.root.classList.add("fb");
  const tabsRow = h("div", "fb-tabs"); hd.root.insertBefore(tabsRow, hd.view);
  let scene = null;
  const dock = hd.dock;
  const TABS = [L("1 Claim", "1 Afirmación"), L("2 Mixer", "2 Mesa"), L("3 Scale", "3 Escala"), L("4 Re-run", "4 Repetir"), L("5 Booth", "5 Cabina")];
  const NEED = [null, L("recognise the claim first", "reconoce primero la afirmación"), L("match the records first", "empareja primero los discos"), L("make your honest scale first", "crea primero tu escala honesta"), L("test the rival explanation first", "prueba primero la otra explicación")];
  function tabs() {
    tabsRow.textContent = "";
    TABS.forEach((label, i) => {
      const b = button((i > S.open ? "🔒 " : "") + label, () => { if (i > S.open) { hd.msg(L("Locked: ", "Bloqueado: ") + NEED[i] + ".", "bad"); shake(b); return; } S.tab = i; save(); show(); });
      b.setAttribute("aria-pressed", String(S.tab === i)); tabsRow.append(b);
    });
  }
  function unlock(n, text) { if (S.open >= n) return; S.open = n; save(); tabs(); hd.msg(text, "good"); sfx("win"); }
  const next = i => button(L("Go to ", "Ir a ") + TABS[i] + " →", () => { S.tab = i; save(); show(); }, "go");
  const note = text => h("p", "lk-note", text);
  const say = text => { hd.msg(text); if (!audio.muted) speak(text); };

  const means = () => [KIDS.reduce((a, k) => a + k[2], 0) / 6, KIDS.reduce((a, k) => a + k[3], 0) / 6];
  const chartState = base => ({ title: L("Mean words recalled", "Media de palabras recordadas"), base, bars: [[L("Silent", "Silencio"), means()[0], "#7f92bd"], ["FocusBeat", means()[1], "#ff7a3d"]] });

  function table(rows, head) {
    const w = h("div", "fb-scroll"), t = h("table"), tr = h("tr"); head.forEach(x => tr.append(h("th", null, x))); t.append(tr);
    rows.forEach(r => { const x = h("tr"); r.forEach(c => x.append(h("td", null, String(c)))); t.append(x); }); w.append(t); return w;
  }

  /* ---- 1: the claim ---- */
  function claimView() {
    const ad = L("FocusBeat helps everyone remember more.", "FocusBeat ayuda a todos a recordar más.");
    const cap = h("p", "fb-cap", "“" + ad + "”"); dock.append(cap);
    dock.append(row(null, button(L("▶ Play the ad", "▶ Escuchar el anuncio"), () => { cap.classList.remove("fb-flash"); void cap.offsetWidth; cap.classList.add("fb-flash"); try { navigator.vibrate && navigator.vibrate([40, 60, 40]); } catch (e) {} sfx("pop"); say(ad); })));
    const opts = [["some", L("Some students enjoy studying more with it", "Algunos disfrutan más estudiando con él")], ["all", L("Every single student remembers more with it", "Cada estudiante sin excepción recuerda más")], ["avg", L("A class average can go up while it is playing", "La media de una clase puede subir mientras suena")]];
    dock.append(row(L("What exactly is the ad claiming?", "¿Qué afirma exactamente el anuncio?"), ...opts.map(([id, label]) => button(label, b => {
      if (id !== "all") { shake(b); hd.msg(L("Look at the word “everyone”. How many students does it cover?", "Fíjate en la palabra «todos». ¿A cuántos estudiantes incluye?"), "bad"); return; }
      b.setAttribute("aria-pressed", "true"); hd.done("claim"); unlock(1, L("Claim recognised. The mixer is unlocked!", "Afirmación reconocida. ¡Mesa desbloqueada!")); show();
    }))));
    if (S.open > 0) dock.append(row(null, next(1)));
    scene && scene.screen({ title: L("TONIGHT'S AD", "ANUNCIO DE HOY"), text: "“" + ad + "”" });
  }

  /* ---- 2: the mixer ---- */
  const heads = () => S.inspected ? [L("Silent", "Silencio"), "FocusBeat"] : [L("Take 1", "Toma 1"), L("Take 2", "Toma 2")];
  const words = v => `${v} ${L("words", "palabras")}`;
  function lift(i) {
    if (S.open < 1) return;
    S.up[i] = true; save(); sfx("pop"); try { navigator.vibrate && navigator.vibrate(25); } catch (e) {}
    if (S.tab !== 1) { S.tab = 1; }
    show();
  }
  function pin(i, j) {
    S.pins[i] = S.pins[i] || [false, false]; S.pins[i][j] = true; sim.mark("pinned_record"); save();
    scene && scene.burst(i);
    if (KIDS.every((k, x) => S.pins[x] && S.pins[x][0] && S.pins[x][1])) hd.done("pairs");
    show();
  }
  function inspect() {
    if (!S.inspected) {
      S.inspected = true;
      KIDS.forEach(k => sim.recordTrial({ run: L("First", "1.ª"), who: name(k), silent: k[2], music: k[3], first: L("Silent", "Silen."), change: (k[3] > k[2] ? "+" : "") + (k[3] - k[2]) }));
      const [a, b] = means(); sim.recordTrial({ run: L("First", "1.ª"), who: L("Mean", "Media"), silent: num(a), music: num(b), first: L("Silent", "Silen."), change: "+" + num(b - a) });
      save();
    }
    show(); say(L("Test order shown: every student did the silent test first and the FocusBeat test second.", "Orden mostrado: todos hicieron primero la prueba en silencio y después la de FocusBeat."));
  }
  function mixerView() {
    const all = KIDS.every((k, x) => S.pins[x] && S.pins[x][0] && S.pins[x][1]);
    dock.append(note(L("Lift a fader to line up one student's two records, then touch both discs to pin the scores.", "Sube un control para alinear los dos discos de un estudiante y toca ambos para fijar sus puntuaciones.")));
    const grid = h("div", "fb-pairs"), hs = heads();
    KIDS.forEach((k, i) => {
      const p = S.pins[i] || [false, false], card = h("div", "fb-pair" + (p[0] && p[1] ? " pinned" : ""));
      card.append(h("b", null, name(k)));
      if (!S.up[i]) card.append(button(L("Lift fader", "Subir control"), () => lift(i)));
      else {
        const ds = h("div", "fb-discs");
        [0, 1].forEach(j => { const d = h("button", "fb-disc"); d.type = "button"; d.setAttribute("aria-pressed", String(p[j])); d.append(h("span", null, hs[j]), h("span", null, p[j] ? words(k[2 + j]) : L("Pin", "Fijar"))); d.addEventListener("click", () => { sfx("tick"); pin(i, j); }); ds.append(d); });
        card.append(ds);
        const wv = h("div", "fb-wave"); wv.setAttribute("aria-hidden", "true"); const r = rng(i + 3); for (let x = 0; x < 22; x++) { const b = h("i"); b.style.height = 20 + r() * 80 + "%"; wv.append(b); } card.append(wv);
      }
      grid.append(card);
    });
    dock.append(grid, h("p", "lk-note", L("The wave shows the audio only. It does not show how many words anyone remembered.", "La onda muestra solo el audio. No muestra cuántas palabras recordó nadie.")));
    if (all && !S.inspected) dock.append(row(null, button(L("🔍 Inspect the test order", "🔍 Revisar el orden de las pruebas"), inspect, "go")));
    if (S.inspected) {
      dock.append(note(L("Order: everyone did Silent FIRST and FocusBeat SECOND.", "Orden: todos hicieron PRIMERO silencio y DESPUÉS FocusBeat.")));
      if (!S.rival) dock.append(row(L("What could explain a score going up?", "¿Qué podría explicar que suba una puntuación?"), ...[
        ["music", L("Only the music, as nothing else changed", "Solo la música, pues nada más cambió")], ["both", L("The music, or practice from the first try", "La música o la práctica del primer intento")], ["practice", L("Only practice, as music never matters", "Solo la práctica, la música nunca influye")]].map(([id, label]) => button(label, b => {
          if (id !== "both") { shake(b); hd.msg(L("Two things differ on the second test. Can this test tell them apart?", "En la segunda prueba cambian dos cosas. ¿Puede esta prueba separarlas?"), "bad"); return; }
          S.rival = true; save(); hd.msg(L("Yes. Now match the records.", "Sí. Ahora empareja los discos."), "good"); show();
        }))));
      else {
        const tasks = [["up", L("Rose by 2 words", "Subió 2 palabras"), k => k[3] - k[2] === 2], ["same", L("Stayed the same", "Se quedó igual"), k => k[3] === k[2]], ["down", L("Fell by 1 word", "Bajó 1 palabra"), k => k[3] - k[2] === -1]];
        tasks.forEach(([id, label, test]) => dock.append(row(label + (S.match[id] != null ? "  ✓ " + name(KIDS[S.match[id]]) : ""), ...KIDS.map((k, i) => {
          const b = button(name(k), () => {
            if (!test(k)) { shake(b); hd.msg(L(`${name(k)}: ${k[2]} then ${k[3]}. Try another.`, `${name(k)}: ${k[2]} y luego ${k[3]}. Prueba con otro.`), "bad"); return; }
            S.match[id] = i; save(); hd.msg(L("Match!", "¡Pareja!"), "good");
            if (tasks.every(([t]) => S.match[t] != null)) { hd.done("match"); unlock(2, L("Records matched. The scale control is unlocked!", "Discos emparejados. ¡Control de escala desbloqueado!")); }
            show();
          });
          b.setAttribute("aria-pressed", String(S.match[id] === i)); return b;
        }))));
        if (S.open >= 2) dock.append(row(null, next(2)));
      }
    }
    if (scene) {
      scene.screen(S.inspected ? chartState(0) : { title: L("SIX STUDENTS", "SEIS ESTUDIANTES"), text: L("Two records each. What happened to each pair?", "Dos discos cada uno. ¿Qué pasó en cada pareja?") });
      KIDS.forEach((k, i) => { const p = S.pins[i] || []; scene.channel(i, !!S.up[i], [p[0] ? `${S.inspected ? L("S ", "S ") : "1: "}${k[2]}` : null, p[1] ? `${S.inspected ? "FB " : "2: "}${k[3]}` : null]); });
      scene.state.pulse = KIDS.findIndex((k, i) => !S.up[i]);
    }
  }

  /* ---- 3: the scale ---- */
  function scaleView() {
    const [a, b] = means();
    dock.append(note(L("Drag the start of the axis away from zero and watch the bars. The numbers never change.", "Arrastra el inicio del eje lejos de cero y mira las barras. Los números no cambian.")));
    const lab = h("label", "lk-slide"), t = h("span"), inp = document.createElement("input"), read = h("p", "fb-head");
    Object.assign(inp, { type: "range", min: 0, max: 5.5, step: .5, value: S.baseline });
    const keep = button(L("Keep this honest scale", "Guardar esta escala honesta"), () => {
      if (S.baseline !== 0) { shake(keep); hd.msg(L("The axis still hides part of each bar. Where should it start?", "El eje aún oculta parte de cada barra. ¿Dónde debe empezar?"), "bad"); return; }
      if (!S.stretched) { shake(keep); hd.msg(L("First stretch the story: drag the slider far to the right.", "Primero exagera la historia: arrastra el control a la derecha."), "bad"); return; }
      sim.setScienceMethod("analysis", L("Means 6 (silent) and 7 (FocusBeat). Starting the axis above zero made a 1-word gap look much bigger.", "Medias 6 (silencio) y 7 (FocusBeat). Empezar el eje por encima de cero hizo que 1 palabra pareciera mucho más."));
      hd.done("scale"); unlock(3, L("Honest scale saved. The re-run is open!", "Escala honesta guardada. ¡Repetición abierta!")); show();
    }, "go");
    const paint = () => {
      t.textContent = `${L("Axis starts at", "El eje empieza en")} ${num(S.baseline)}`;
      read.textContent = L(`The FocusBeat bar LOOKS ${num((b - S.baseline) / (a - S.baseline))} times as tall as Silent. The real gap is ${num(b - a)} word.`, `La barra de FocusBeat PARECE ${num((b - S.baseline) / (a - S.baseline))} veces más alta que Silencio. La diferencia real es ${num(b - a)} palabra.`);
      scene && scene.screen(chartState(S.baseline));
    };
    inp.addEventListener("input", () => { S.baseline = +inp.value; if (S.baseline >= 4) { S.stretched = true; sim.mark("stretched_axis"); } save(); paint(); });
    lab.append(t, inp); dock.append(lab, read, table([[L("Silent", "Silencio"), num(a)], ["FocusBeat", num(b)]], [L("Condition", "Condición"), L("Mean words", "Media")]), row(null, keep));
    paint();
    if (S.open >= 3) dock.append(row(null, next(3)));
  }

  /* ---- 4: the balanced re-run ---- */
  const firstName = o => o === "silent" ? L("Silent first", "Silencio primero") : L("FocusBeat first", "FocusBeat primero");
  function runTest() {
    if (S.runs.length >= 5) { hd.msg(L("Five runs are logged. Use the reset button to start again.", "Ya hay cinco repeticiones. Usa el botón de reinicio para empezar."), "bad"); return; }
    const rows = SIM_BASE.map((v, i) => { const o = S.order[i]; return { i, o, silent: v + (o === "music" ? 1 : 0), music: v + (o === "silent" ? 1 : 0) }; });
    const ts = rows.reduce((a, r) => a + r.silent, 0), tm = rows.reduce((a, r) => a + r.music, 0), balanced = S.order.filter(o => o === "silent").length === 3;
    S.runs.push({ order: [...S.order], ts, tm, balanced });
    const tagRun = L("New ", "Nueva ") + S.runs.length;
    rows.forEach(r => sim.recordTrial({ run: tagRun, who: name(KIDS[r.i]), silent: r.silent, music: r.music, first: r.o === "silent" ? L("Silent", "Silen.") : L("Music", "Música"), change: (r.music > r.silent ? "+" : "") + (r.music - r.silent) }));
    sim.recordTrial({ run: tagRun, who: L("Mean", "Media"), silent: num(ts / 6), music: num(tm / 6), first: balanced ? "3 + 3" : L("Uneven", "Desig."), change: num((tm - ts) / 6) });
    if (balanced) {
      sim.setScienceMethod("results", L(`Balanced practice-only model: silent total ${ts}, music total ${tm}, both means ${num(ts / 6)}.`, `Modelo equilibrado de solo práctica: total silencio ${ts}, total música ${tm}, ambas medias ${num(ts / 6)}.`));
      sim.setResult("balanced_gap", num((tm - ts) / 6));
      hd.done("rerun"); unlock(4, L("Rival explanation tested. The broadcast booth is open!", "Explicación alternativa probada. ¡Cabina abierta!"));
    } else sfx("pop");
    save(); show();
    if (!balanced) hd.msg(L("The order is uneven, so practice still favours one side. Try three students each way.", "El orden está desequilibrado y la práctica favorece a un lado. Prueba tres de cada."), "bad");
  }
  function rerunView() {
    dock.append(note(L("A NEW simulated sample, kept apart from the real records. Choose which test each student does first, then run it.", "Una muestra NUEVA y simulada, separada de los discos reales. Elige qué prueba hace primero cada estudiante y ejecútala.")));
    const grid = h("div", "fb-pairs");
    KIDS.forEach((k, i) => {
      const card = h("div", "fb-pair"); card.append(h("b", null, name(k)), h("span", null, L(`Silent skill: ${SIM_BASE[i]} words`, `Base en silencio: ${SIM_BASE[i]}`)));
      const b = button(firstName(S.order[i]), () => { S.order[i] = S.order[i] === "silent" ? "music" : "silent"; save(); show(); });
      b.setAttribute("aria-label", `${name(k)}: ${firstName(S.order[i])}. ${L("Change order", "Cambiar orden")}`); card.append(b); grid.append(card);
    });
    const n = S.order.filter(o => o === "silent").length;
    dock.append(grid, row(L(`Silent first: ${n} · FocusBeat first: ${6 - n}`, `Silencio primero: ${n} · FocusBeat primero: ${6 - n}`), button(L("▶ Run the test", "▶ Ejecutar la prueba"), runTest, "go")));
    const last = S.runs[S.runs.length - 1];
    if (last) {
      dock.append(table(S.runs.map((r, x) => [x + 1, `${r.order.filter(o => o === "silent").length} + ${r.order.filter(o => o === "music").length}`, `${r.ts} (${num(r.ts / 6)})`, `${r.tm} (${num(r.tm / 6)})`]), [L("Run", "Vez"), L("Order", "Orden"), L("Silent", "Silencio"), "FocusBeat"]));
      dock.append(note(L("Model rule, now revealed: whichever test comes SECOND gains 1 word from practice. The music itself adds nothing in this model.", "Regla del modelo, ahora visible: la prueba que va SEGUNDA gana 1 palabra por práctica. En este modelo la música no añade nada.")));
      if (last.balanced) dock.append(note(L("This shows ONE possible explanation for the first results. It does not show that real music has no effect.", "Esto muestra UNA explicación posible de los primeros resultados. No demuestra que la música real no tenga efecto.")));
    }
    if (S.open >= 4) dock.append(row(null, next(4)));
    scene && scene.screen(last ? { title: L("PRACTICE-ONLY MODEL", "MODELO DE SOLO PRÁCTICA"), base: 0, bars: [[L("Silent", "Silencio"), last.ts / 6, "#7f92bd"], ["FocusBeat", last.tm / 6, "#ff7a3d"]] } : { title: L("NEW SAMPLE", "MUESTRA NUEVA"), text: L("Who goes first?", "¿Quién va primero?") });
    if (scene) { scene.state.pulse = -1; KIDS.forEach((k, i) => scene.channel(i, !!last, last ? [`${L("S ", "S ")}${SIM_BASE[i] + (last.order[i] === "music" ? 1 : 0)}`, `FB ${SIM_BASE[i] + (last.order[i] === "silent" ? 1 : 0)}`] : null)); }
  }

  /* ---- 5: the booth ---- */
  const PARTS = [
    ["who", L("Who?", "¿Quién?"), [["all", L("Every student", "Todo estudiante")], ["avg", L("On average, this group", "De media, este grupo")], ["none", L("No student at all", "Ningún estudiante")]]],
    ["what", L("What happened?", "¿Qué pasó?"), [["proof", L("had their memory improved by FocusBeat", "mejoró su memoria gracias a FocusBeat")], ["more", L("recalled more words in the FocusBeat test", "recordó más palabras en la prueba con FocusBeat")], ["nothing", L("showed that the music does nothing", "demostró que la música no hace nada")]]],
    ["but", L("What must listeners know?", "¿Qué debe saber el oyente?"), [["buy", L("so try it before your next test", "así que pruébalo antes de tu examen")], ["done", L("so no more testing is needed", "así que no hace falta probar más")], ["order", L("but music always came second, so practice may explain it", "pero la música fue siempre segunda y la práctica puede explicarlo")]]],
  ];
  const sentence = () => { const [w, x, y] = PARTS.map(([id, , o]) => { const f = o.find(v => v[0] === S.head[id]); return f ? f[1] : "…"; }); return `${w} ${x}, ${y}`; };
  const chosen = () => PARTS.every(([id]) => S.head[id]);
  function boothView() {
    const orig = h("p", "fb-head"); orig.append(h("small", null, L("Original headline", "Titular original")), document.createTextNode(L("FocusBeat helps everyone remember more.", "FocusBeat ayuda a todos a recordar más.")));
    dock.append(orig);
    dock.append(row(L("1. Pin the counterexample: one student who breaks “everyone”", "1. Fija el contraejemplo: un estudiante que rompa «todos»"), ...KIDS.map((k, i) => {
      const b = button(`${name(k)}: ${k[2]} → ${k[3]}`, () => {
        if (k[3] > k[2]) { shake(b); hd.msg(L("This student did remember more. Find one who did not.", "Este estudiante sí recordó más. Busca uno que no."), "bad"); return; }
        S.counter = i; save(); hd.msg(L("Pinned. That one record breaks “everyone”.", "Fijado. Ese disco rompe el «todos»."), "good"); show();
      });
      b.setAttribute("aria-pressed", String(S.counter === i)); return b;
    })));
    PARTS.forEach(([id, label, opts]) => dock.append(row("2. " + label, ...opts.map(([v, text]) => { const b = button(text, () => { S.head[id] = v; S.aired = false; save(); show(); }); b.setAttribute("aria-pressed", String(S.head[id] === v)); return b; }))));
    const mine = h("p", "fb-head" + (S.aired ? " air" : "")); mine.append(h("small", null, S.aired ? L("Your corrected broadcast (on air)", "Tu emisión corregida (al aire)") : L("Your draft", "Tu borrador")), document.createTextNode(sentence())); dock.append(mine);
    const conf = [["low", L("Not very sure", "Poco seguro")], ["mid", L("Fairly sure", "Bastante seguro")], ["high", L("Very sure", "Muy seguro")]];
    const nx = [["balance", L("Balance the order with more students", "Equilibrar el orden con más alumnos")], ["lists", L("Check the two word lists are equally hard", "Comprobar que las listas son igual de difíciles")], ["school", L("Repeat the test at another school", "Repetir la prueba en otra escuela")]];
    const pick = (key, title, items) => dock.append(row(title, ...items.map(([v, text]) => { const b = button(text, () => { S[key] = v; save(); show(); }); b.setAttribute("aria-pressed", String(S[key] === v)); return b; })));
    pick("conf", L("3. How sure are you of your headline?", "3. ¿Cuánto confías en tu titular?"), conf);
    pick("nx", L("4. What would you test next?", "4. ¿Qué probarías después?"), nx);
    dock.append(row(null, button(L("🎙 Authorise the broadcast", "🎙 Autorizar la emisión"), () => {
      if (S.counter == null) { hd.msg(L("Pin the counterexample first.", "Primero fija el contraejemplo."), "bad"); return; }
      if (!chosen() || !S.conf || !S.nx) { hd.msg(L("Finish every part of the headline and both choices.", "Completa todo el titular y las dos elecciones."), "bad"); return; }
      const bad = S.head.who !== "avg" ? L("Check WHO: did every record, or no record, do the same thing?", "Revisa QUIÉN: ¿hicieron lo mismo todos los discos, o ninguno?") : S.head.what !== "more" ? L("Say only what was counted. The test did not prove a cause.", "Di solo lo que se contó. La prueba no demostró una causa.") : S.head.but !== "order" ? L("Tell listeners about the rival explanation you tested.", "Cuenta a los oyentes la explicación alternativa que probaste.") : "";
      if (bad) { hd.msg(bad, "bad"); return; }
      S.aired = true; save();
      const k = KIDS[S.counter];
      sim.setScienceMethod({
        conclusion: L(`Original claim: "FocusBeat helps everyone remember more." Revised: "${sentence()}." Counterexample: ${name(k)} went ${k[2]} to ${k[3]}.`, `Afirmación original: «FocusBeat ayuda a todos a recordar más». Revisada: «${sentence()}». Contraejemplo: ${name(k)} pasó de ${k[2]} a ${k[3]}.`),
        reflection: L(`Confidence: ${conf.find(c => c[0] === S.conf)[1]}. Next: ${nx.find(c => c[0] === S.nx)[1]}.`, `Confianza: ${conf.find(c => c[0] === S.conf)[1]}. Siguiente: ${nx.find(c => c[0] === S.nx)[1]}.`),
      });
      sim.setResult("revised_headline", sentence()); sim.setResult("counterexample", name(k));
      hd.done("air"); show(); hd.msg(L("ON AIR! A fair headline. The harbour lights up. Now go to Record.", "¡AL AIRE! Un titular justo. El puerto se ilumina. Ahora ve a Registro."), "good"); theme();
    }, "go")));
    if (scene) { scene.screen({ title: S.aired ? L("ON AIR", "AL AIRE") : L("DRAFT HEADLINE", "BORRADOR"), text: chosen() ? sentence() : L("Write a fair headline.", "Escribe un titular justo.") }); KIDS.forEach((k, i) => scene.channel(i, S.counter === i, S.counter === i ? [`S ${k[2]}`, `FB ${k[3]}`] : null)); scene.state.pulse = -1; }
  }

  let lastTab = -1;
  function show() {
    const y = window.scrollY; dock.textContent = ""; tabs();
    const moved = lastTab !== S.tab; lastTab = S.tab;
    if (scene) { if (moved) { scene.fly(S.tab); if (S.tab === 0 || S.tab === 2) KIDS.forEach((k, i) => scene.channel(i, false, null)); scene.state.pulse = -1; } const on = !!S.aired && S.tab === 4; if (on !== scene.state.air) scene.air(on); }
    [claimView, mixerView, scaleView, rerunView, boothView][S.tab]();
    dock.append(row(null, button(S.tableOnly ? L("Show the 3D studio", "Ver el estudio 3D") : L("Table-only view (hide 3D)", "Solo tablas (ocultar 3D)"), () => { S.tableOnly = !S.tableOnly; save(); show(); })));
    if (S.tableOnly) dock.append(table(KIDS.map(k => [name(k), S.inspected ? k[2] : "–", S.inspected ? k[3] : "–"]), [L("Student", "Alumno"), L("Silent", "Silencio"), "FocusBeat"]));
    hd.view.hidden = !!S.tableOnly;
    window.scrollTo(0, y);
  }

  /* bonus: live broadcast delay */
  const bonus = h("div"); bonus.style.marginTop = "18px"; host.append(bonus); broadcastDelay(bonus);

  show();
  loadThree().then(() => {
    scene = studio(hd.view, (i, j) => { if (S.tab !== 1) return; if (j < 0 || !S.up[i]) lift(i); else pin(i, j); });
    if (scene) { lastTab = -1; show(); }
  });
}

/* ------------------------------------------------ bonus: Broadcast Delay */
function broadcastDelay(host) {
  const CARDS = () => [
    [1, L("It works for EVERY student!", "¡Funciona para TODOS!"), L("“Every” needs every record.", "«Todos» exige todos los discos.")],
    [0, L("In this group the mean rose by 1 word.", "En este grupo la media subió 1 palabra."), L("That is exactly what was counted.", "Eso es exactamente lo contado.")],
    [1, L("Science proves music boosts your brain!", "¡La ciencia prueba que la música potencia el cerebro!"), L("Six students cannot prove that.", "Seis alumnos no pueden probarlo.")],
    [0, L("One student remembered fewer words.", "Un alumno recordó menos palabras."), L("C went from 7 to 6.", "C pasó de 7 a 6.")],
    [1, L("Three times better with FocusBeat!", "¡Tres veces mejor con FocusBeat!"), L("A cut axis, not a real result.", "Un eje recortado, no un resultado real.")],
    [0, L("Music came second, so practice may matter.", "La música fue segunda: la práctica puede influir."), L("A fair rival explanation.", "Una explicación alternativa justa.")],
    [1, L("Music does nothing. Case closed!", "La música no hace nada. ¡Caso cerrado!"), L("A model is not proof about real music.", "Un modelo no prueba nada sobre la música real.")],
    [0, L("A balanced test would tell us more.", "Una prueba equilibrada diría más."), L("Good science asks for a fair test.", "La buena ciencia pide una prueba justa.")],
    [1, L("Nobody needs to test this again!", "¡Nadie necesita probarlo otra vez!"), L("Small tests should be repeated.", "Las pruebas pequeñas se repiten.")],
    [0, L("We measured words recalled, not happiness.", "Medimos palabras recordadas, no alegría."), L("Name what was measured.", "Di qué se midió.")],
  ];
  miniGame(host, {
    title: L("Broadcast Delay", "Retardo de emisión"),
    how: L("Lines slide towards ON AIR. Bleep the overclaims; let fair lines through.", "Las frases avanzan hacia AL AIRE. Pita las exageraciones; deja pasar las justas."),
    keys: [["b", L("Bleep it (B)", "Pitar (B)")]],
    make(api) {
      const deck = CARDS().sort(() => Math.random() - .5); let n = 0, x = 0, done = false, wait = 0, beep = 0;
      const card = () => deck[n % deck.length];
      const nextCard = () => { n++; x = 0; done = false; };
      const bleep = () => { if (done) return; done = true; wait = 1.1; beep = .5; const c = card(); c[0] ? api.good(L("Bleeped! ", "¡Pitado! ") + c[2], 12) : api.bad(L("That line was fair. ", "Esa frase era justa. ") + c[2]); };
      return {
        key: bleep, tap: bleep,
        step(dt) {
          beep = Math.max(0, beep - dt);
          if (done) { wait -= dt; if (wait <= 0) nextCard(); return; }
          x += dt / 8.5;
          if (x >= 1) { done = true; wait = 1.2; const c = card(); c[0] ? api.bad(L("An overclaim went on air. ", "Salió al aire una exageración. ") + c[2]) : api.good(L("Fair line on air. ", "Frase justa al aire. ") + c[2], 10); }
        },
        draw(g, w, hh) {
          const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#0a1024"); gr.addColorStop(1, "#2a1c48"); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
          const t = performance.now() / 1000;
          for (let i = 0; i < 46; i++) { const bh = 8 + Math.abs(Math.sin(t * 3 + i * .7)) * hh * .16; g.fillStyle = `hsla(${190 + i * 3},85%,62%,.45)`; g.fillRect(i * w / 46 + 1, hh * .78 - bh / 2, w / 46 - 3, bh); }
          const air = w - 34; g.fillStyle = "#ff5468"; g.fillRect(air, 0, 4, hh); g.save(); g.translate(air + 22, hh * .4); g.rotate(Math.PI / 2); g.font = "900 16px system-ui,sans-serif"; g.textAlign = "center"; g.fillText(L("ON AIR", "AL AIRE"), 0, 0); g.restore();
          const cw = Math.min(250, w * .62), ch = 112, cx = 10 + x * (air - cw - 10), cy = hh * .16 + Math.sin(t * 2) * 3, c = card();
          g.fillStyle = done ? (beep > 0 ? "#111" : "#1d2944") : "#f6f4ed"; g.beginPath(); g.roundRect ? g.roundRect(cx, cy, cw, ch, 14) : g.rect(cx, cy, cw, ch); g.fill();
          g.fillStyle = done ? "#9fb4dd" : "#111726"; g.font = "800 16px system-ui,sans-serif"; g.textAlign = "left";
          if (beep > 0) { g.fillStyle = "#ffd54a"; g.font = "900 28px system-ui,sans-serif"; g.fillText("BEEEEP", cx + 20, cy + 64); return; }
          let line = "", y = cy + 30; c[1].split(" ").forEach(word => { if (g.measureText(line + word).width > cw - 26) { g.fillText(line, cx + 13, y); y += 22; line = ""; } line += word + " "; }); g.fillText(line, cx + 13, y);
        },
      };
    },
  });
}
