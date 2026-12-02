/* Labs for Modules 1-3: Wind Wake Lab, Greenhouse Earth, Dam Power, Tide Barrage, Grid Balance, Efficient Home. */
import { $, $$, el, clamp, lerp, rnd, C, mat, box, cyl, sph, mesh, ground, makeTurbine, makeTree, makeHouse, particles, glowTex, labelSprite, makeStage, labShell, reduced, at } from "./scene.js?v=4";

/* ================================================================ M1: Wind farm wake lab */
export function labWind(host, ctx) {
  const lab = labShell(host, { id: "wind", ctx, title: "Wind Farm Wake Lab", blurb: "Pack more turbines into the field, then try the fish-school layout John Dabiri found. Watch the wake losses and the megawatts.",
    missions: [
      { id: "mw", text: "Reach 20 MW or more", test: s => s.mw >= 20 },
      { id: "layouts", text: "Try all three layouts", test: s => s.seen.size >= 3 },
      { id: "dense", text: "Get wake loss under 12% with 16+ turbines", test: s => s.n >= 16 && s.loss < 0.12 },
    ] });
  const S = { n: 10, layout: "grid", seen: new Set(["grid"]), mw: 0, loss: 0 };
  const rMw = lab.readout("Power", "MW"), rLoss = lab.readout("Wake loss", ""), rDen = lab.readout("Power density", "MW per acre");
  lab.slider("Turbines in the field", 2, 25, S.n, 1, v => v + " turbines", v => { S.n = v; update(); });
  lab.select("Layout", [["grid", "Straight grid"], ["stagger", "Staggered rows"], ["school", "Fish-school pairs (counter-rotating)"]], S.layout, v => { S.layout = v; S.seen.add(v); update(); });
  const st = makeStage(lab.stageHost, { cam: [9, 7, 11], target: [0, 1, 0], auto: 0.08, hint: "Drag to orbit - watch the wind streaks" });
  const turbines = new THREE.Group(); let rotors = [];
  if (st.ok) { st.add(ground(40, "#7aa851")); st.add(turbines); }
  /* wake model: spacing in rotor diameters */
  function model() {
    const sD = 14 / Math.sqrt(S.n), base = clamp(0.62 * Math.exp(-(sD - 1.2) / 1.7), 0, 0.6);
    const f = { grid: 1, stagger: 0.68, school: 0.3 }[S.layout]; S.loss = base * f; S.mw = S.n * 2 * (1 - S.loss);
  }
  function layout() {
    if (!st.ok) return; while (turbines.children.length) turbines.remove(turbines.children[0]); rotors = [];
    const n = S.n, cols = Math.ceil(Math.sqrt(n)); const pts = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols; let x = (c - (cols - 1) / 2) * (12 / cols) , z = (r - (Math.ceil(n / cols) - 1) / 2) * (12 / cols);
      if (S.layout === "stagger" && r % 2) x += 6 / cols;
      if (S.layout === "school") { const pair = Math.floor(c / 2), side = c % 2; x = (pair - (Math.ceil(cols / 2) - 1) / 2) * (13 / cols) * 2 + (side ? 0.55 : -0.55); z += side ? 0.25 : -0.25; }
      pts.push([x, z, S.layout === "school" && (i % cols) % 2 ? -1 : 1]);
    }
    pts.forEach(([x, z, dir]) => { const t = makeTurbine(1.1, dir < 0 ? "#bfe8ff" : "#f4f6f8"); t.position.set(x, 0, z); t.userData.dir = dir; t.rotation.y = Math.PI / 2 * 0 ; turbines.add(t); rotors.push(t.userData.rotor); });
  }
  if (st.ok) {
    const wind = particles(260, "#ffffff", 0.09); st.add(wind.points); const seed = Array.from({ length: 260 }, () => [rnd(-9, 9), rnd(0.3, 3.4), rnd(-7, 7), rnd(0.6, 1.4)]);
    st.onFrame((dt, t) => { const spd = 1 + (1 - S.loss) * 1.6; rotors.forEach((r, i) => { r.rotation.z -= dt * (reduced() ? 0.4 : spd * 2.6) * (turbines.children[i].userData.dir || 1); });
      for (let i = 0; i < wind.n; i++) { const s = seed[i]; s[0] += dt * 3.2 * s[3]; if (s[0] > 9) s[0] = -9; wind.pos[i * 3] = s[0]; wind.pos[i * 3 + 1] = s[1]; wind.pos[i * 3 + 2] = s[2]; } wind.touch(); });
  }
  function update() {
    model(); layout(); rMw.set(S.mw.toFixed(1)); rLoss.set(Math.round(S.loss * 100) + "%", S.loss > 0.3 ? "bad" : S.loss < 0.12 ? "good" : "");
    rDen.set((S.mw / 4.9).toFixed(1)); lab.say(S.layout === "school" ? "Counter-rotating pairs steer the wind around each other, so the next turbine gets more. Biomimicry!" : S.layout === "stagger" ? "Staggering rows lets some wind slip past the turbine in front." : "In a straight grid every turbine sits in the shadow of the one upstream."); lab.check(S);
  }
  update();
}

/* ================================================================ M1: Greenhouse Earth */
export function labGreenhouse(host, ctx) {
  const lab = labShell(host, { id: "greenhouse", ctx, title: "Greenhouse Earth Lab", blurb: "Slide through time. More CO₂ means more of the infrared heat bounces back to the surface instead of escaping to space.",
    missions: [
      { id: "base", text: "Visit the 1950 baseline", test: s => s.year <= 1952 },
      { id: "now", text: "Find the year CO₂ passes 400 ppm", test: s => s.ppm >= 400 && s.ppm < 405 && s.scn === "bau" },
      { id: "net", text: "Run Net-zero to 2050 and watch CO₂ fall", test: s => s.scn === "net" && s.year >= 2050 },
    ] });
  const S = { year: 2026, scn: "bau", ppm: 425, peak: 0 };
  const ppmAt = (y, scn) => { const hist = [[1950, 311], [1960, 317], [1970, 326], [1980, 339], [1990, 354], [2000, 369], [2010, 390], [2020, 414], [2026, 425]]; if (y <= 2026) { for (let i = 1; i < hist.length; i++) if (y <= hist[i][0]) return lerp(hist[i - 1][1], hist[i][1], (y - hist[i - 1][0]) / (hist[i][0] - hist[i - 1][0])); }
    const k = (y - 2026); return scn === "bau" ? 425 + 2.6 * k + 0.012 * k * k * 2 : (k <= 14 ? 425 + 1.1 * k : 440.4 - 1.5 * (k - 14)); };
  const rP = lab.readout("CO₂", "ppm"), rD = lab.readout("Change since 1950"), rT = lab.readout("Warming vs 1850", "°C"), rTr = lab.readout("Heat trapped");
  const sl = lab.slider("Year", 1950, 2050, S.year, 1, v => v, v => { S.year = v; update(); });
  lab.select("Future scenario (after 2026)", [["bau", "Business as usual"], ["net", "Net-zero by 2040"]], S.scn, v => { S.scn = v; update(); });
  lab.button("Play 1950 to 2050", () => { if (lab.timer) return; S.year = 1950; lab.timer = setInterval(() => { S.year += 1; sl.set(S.year); update(); if (S.year >= 2050) { clearInterval(lab.timer); lab.timer = 0; } }, reduced() ? 60 : 90); }, "btn--signal");
  const st = makeStage(lab.stageHost, { cam: [0, 2.2, 7], target: [0, 0, 0], auto: 0.1, sky: ["#02040c", "#0a1230", "#16224a"], fog: 0x0a1230, fogNear: 30, fogFar: 90, light: 0.9, hint: "Drag to orbit the planet" });
  let atm, ir, sunP, trapped = 0.5;
  if (st.ok) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const x = cv.getContext("2d"); x.fillStyle = "#1c5fa8"; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i++) { x.fillStyle = ["#3e8f4a", "#7a9a4a", "#c8b878"][i % 3]; x.beginPath(); x.ellipse(Math.random() * 512, 30 + Math.random() * 196, 10 + Math.random() * 40, 6 + Math.random() * 20, Math.random() * 3, 0, 6.3); x.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    const earth = mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), 0, 0, 0); st.add(earth);
    atm = mesh(new THREE.SphereGeometry(1.78, 40, 28), new THREE.MeshBasicMaterial({ color: C("#ff8a5a"), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); st.add(atm);
    ir = particles(160, "#ff5a3c", 0.12); sunP = particles(90, "#ffe27a", 0.1); st.add(ir.points); st.add(sunP.points);
    const sunPos = [-7, 2, 3]; const seedIR = Array.from({ length: 160 }, () => ({ a: rnd(0, 6.3), b: rnd(-0.9, 0.9), t: Math.random(), bounce: Math.random() })); const seedS = Array.from({ length: 90 }, () => ({ t: Math.random(), y: rnd(-1.2, 1.2), z: rnd(-1.2, 1.2) }));
    st.onFrame(dt => { earth.rotation.y += dt * 0.1;
      seedS.forEach((p, i) => { p.t = (p.t + dt * 0.35) % 1; sunP.pos[i * 3] = lerp(-7, -1.55, p.t); sunP.pos[i * 3 + 1] = p.y * (1 - p.t * 0.3); sunP.pos[i * 3 + 2] = p.z * (1 - p.t * 0.3); }); sunP.touch();
      seedIR.forEach((p, i) => { p.t += dt * 0.45; if (p.t > 1) { p.t = 0; p.a = rnd(0, 6.3); p.bounce = Math.random(); } const bounce = p.bounce < trapped; const r = bounce ? (p.t < 0.5 ? lerp(1.55, 1.8, p.t * 2) : lerp(1.8, 1.55, (p.t - 0.5) * 2)) : lerp(1.55, 3.6, p.t);
        ir.pos[i * 3] = Math.cos(p.a) * Math.cos(p.b) * r; ir.pos[i * 3 + 1] = Math.sin(p.b) * r; ir.pos[i * 3 + 2] = Math.sin(p.a) * Math.cos(p.b) * r; }); ir.touch(); });
  }
  function update() {
    S.ppm = ppmAt(S.year, S.scn); trapped = clamp(0.38 + (S.ppm - 280) / 650, 0.2, 0.95); const dT = 2 * Math.log2(S.ppm / 280) ; const warm = 1.1 + (dT - 1.2) * 0.9 * 0 + (Math.log2(S.ppm / 311) * 2);
    rP.set(Math.round(S.ppm)); rD.set((S.ppm >= 311 ? "+" : "") + ((S.ppm / 311 - 1) * 100).toFixed(0) + "%"); rT.set("+" + (0.2 + dT * 0.55).toFixed(1), dT > 1.4 ? "bad" : ""); rTr.set(Math.round(trapped * 100) + "%", trapped > 0.7 ? "bad" : "");
    if (atm) atm.material.opacity = 0.06 + trapped * 0.2; S.peak = Math.max(S.peak, S.ppm);
    lab.say(S.year >= 2050 && S.scn === "net" ? "CO₂ peaked then fell: net-zero means emissions drop until removals match what we still release." : "Most visible light passes through. Greenhouse gases absorb the infrared heat and send part of it back down."); lab.check(S);
  }
  update();
}

/* ================================================================ M2: Dam power lab */
export function labDam(host, ctx) {
  const lab = labShell(host, { id: "dam", ctx, title: "Dam Power Lab", blurb: "Power = efficiency × water density × gravity × flow × head. Raise the reservoir, open the gates and see how each term changes the megawatts.",
    missions: [
      { id: "p100", text: "Generate 100 MW or more", test: s => s.mw >= 100 },
      { id: "low", text: "Make 60 MW with a head under 60 m", test: s => s.mw >= 60 && s.head < 60 },
      { id: "fish", text: "Switch on the fish ladder and keep 40 MW", test: s => s.fish && s.mw >= 40 },
    ] });
  const S = { head: 60, q: 120, fish: false, mw: 0 };
  const rP = lab.readout("Electric power", "MW"), rH = lab.readout("Homes powered (approx.)"), rF = lab.readout("Water flow", "m³ per s");
  lab.slider("Head (reservoir height above turbines)", 10, 200, S.head, 1, v => v + " m", v => { S.head = v; update(); });
  lab.slider("Gate opening (flow)", 0, 300, S.q, 5, v => v + " m³/s", v => { S.q = v; update(); });
  lab.button("Fish ladder: OFF", function () { S.fish = !S.fish; this.textContent = "Fish ladder: " + (S.fish ? "ON" : "OFF"); update(); });
  const st = makeStage(lab.stageHost, { cam: [10, 6, 12], target: [0, 2.5, 0], auto: 0.07, hint: "Drag to orbit the dam" });
  let res, wall, flow, tur, ladder; const fish = [];
  if (st.ok) {
    st.add(ground(50, "#6b8f4c"));
    wall = box(1.2, 5, 9, "#bdb8ae", 0, 2.5, 0, { roughness: 0.95 }); st.add(wall);
    res = mesh(new THREE.BoxGeometry(11, 1, 9), new THREE.MeshStandardMaterial({ color: C("#2f7fb8"), transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.1 }), -6.6, 2.5, 0, false); st.add(res);
    const river = mesh(new THREE.BoxGeometry(14, 0.3, 4), new THREE.MeshStandardMaterial({ color: C("#2f86bd"), roughness: 0.2 }), 7.7, 0.15, 0, false); st.add(river);
    st.add(box(2.2, 1.4, 2.6, "#9aa6b0", 2.6, 0.7, 0)); tur = new THREE.Group(); tur.position.set(2.6, 1.55, 0); for (let i = 0; i < 6; i++) { const b = box(0.1, 0.5, 0.05, "#d9dde0", 0, 0.28, 0); const g = new THREE.Group(); g.rotation.z = i * 1.047; g.add(b); tur.add(g); } st.add(tur);
    const pen = mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.6, 16), mat("#6a7077", { metalness: 0.6, roughness: 0.4 }), 1.4, 2, 0); pen.rotation.z = -0.5; st.add(pen);
    flow = particles(140, "#bfe9ff", 0.14); st.add(flow.points); const seed = Array.from({ length: 140 }, () => ({ t: Math.random() }));
    ladder = box(0.6, 0.12, 2.6, "#c8c2b0", 0.2, 1.8, 3.3); ladder.visible = false; st.add(ladder); st.add(at(makeTree(1.4), -4, 0, 6)); st.add(at(makeTree(1.2), 5, 0, -6));
    for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat("#ff9a6a"), 0, 0, 0); f.scale.set(2, 1, 1); f.visible = false; st.add(f); fish.push({ m: f, t: i / 6 }); }
    st.onFrame((dt, t) => { tur.rotation.z -= dt * (0.5 + S.q / 40); const k = S.q / 300;
      seed.forEach((p, i) => { p.t = (p.t + dt * (0.2 + k)) % 1; const u = p.t; flow.pos[i * 3] = lerp(-0.4, 2.6, u); flow.pos[i * 3 + 1] = lerp(S.head / 40 + 1.5, 1.4, u * u); flow.pos[i * 3 + 2] = Math.sin(i) * 0.15 * (k > 0.02 ? 1 : 0) + (i % 5 - 2) * 0.12; }); flow.touch();
      fish.forEach(f => { f.m.visible = S.fish; if (!S.fish) return; f.t = (f.t + dt * 0.12) % 1; f.m.position.set(lerp(2.2, -1.8, f.t), lerp(0.4, 1.9, f.t), 3.3 + Math.sin(t * 3 + f.t * 6) * 0.1); f.m.rotation.y = 3.14; }); });
  }
  function update() {
    const q = S.q * (S.fish ? 0.95 : 1); S.mw = 0.9 * 1000 * 9.81 * q * S.head / 1e6; rP.set(S.mw.toFixed(1)); rH.set(Math.round(S.mw * 750).toLocaleString()); rF.set(Math.round(q));
    if (st.ok) { const h = 0.4 + S.head / 40; res.scale.y = h; res.position.y = h / 2; wall.scale.y = Math.max(0.5, (h + 0.8) / 5); wall.position.y = 2.5 * wall.scale.y; ladder.visible = S.fish; }
    lab.say(S.fish ? "A fish ladder lets migrating fish climb past the dam. It diverts a little water, so output drops slightly." : "Double the head and you double the power, at the same flow. Double the flow and you also double it."); lab.check(S);
  }
  update();
}

/* ================================================================ M2: Tide barrage lab */
export function labTide(host, ctx) {
  const lab = labShell(host, { id: "tide", ctx, title: "Tidal Barrage Lab", blurb: "Tides come from the Moon and Sun. When they line up you get big spring tides. Power rises with the square of the tidal range.",
    missions: [
      { id: "spring", text: "Set a spring tide (range 5.5 m or more)", test: s => s.range >= 5.5 },
      { id: "neap", text: "Set a neap tide (range under 2.8 m)", test: s => s.range < 2.8 },
      { id: "day", text: "Run the 24-hour clock once", test: s => s.ran },
    ] });
  const S = { phase: 0, range: 5, hour: 0, ran: false, mw: 0 };
  const rR = lab.readout("Tidal range", "m"), rP = lab.readout("Barrage power", "MW"), rT = lab.readout("Moon phase");
  lab.slider("Moon phase", 0, 1, S.phase, 0.01, v => ["New", "Waxing", "Full", "Waning"][Math.floor(v * 4) % 4] + " moon", v => { S.phase = v; update(); });
  lab.button("Run 24 hours", () => { if (lab.timer) return; S.hour = 0; lab.timer = setInterval(() => { S.hour += 0.25; if (S.hour >= 24) { clearInterval(lab.timer); lab.timer = 0; S.ran = true; S.hour = 24; } update(); }, reduced() ? 30 : 70); }, "btn--signal");
  const st = makeStage(lab.stageHost, { cam: [8, 5, 10], target: [0, 1, 0], auto: 0.09, sky: ["#1b3a6b", "#6aa3d8", "#ffd9a8"], fog: 0xa8c8e6, hint: "Drag to orbit the barrage" });
  let sea, moon; const level = () => { const r = 2 + 4 * Math.abs(Math.cos(S.phase * Math.PI * 2)); return r; };
  if (st.ok) {
    const geo = new THREE.PlaneGeometry(30, 30, 40, 40); geo.rotateX(-Math.PI / 2);
    sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C("#1f78b4"), roughness: 0.15, metalness: 0.15, transparent: true, opacity: 0.92 })); sea.receiveShadow = true; st.add(sea);
    st.add(box(14, 0.6, 14, "#a28a64", 0, -0.4, 6, { roughness: 1 })); const wall = box(0.8, 3.4, 9, "#9aa0a6", 0, 1.3, 0, { roughness: 0.9 }); st.add(wall);
    for (let i = -2; i <= 2; i++) st.add(cyl(0.3, 0.3, 0.9, "#e8b830", 0, 0.6, i * 1.7, 16, { metalness: 0.4 }));
    moon = sph(0.7, "#e9e6dc", 6, 7, -6, { emissive: C("#4a4a44") }); st.add(moon); st.add(at(makeHouse(), -6, 0.4, 7)); st.add(at(makeTree(1.3), -8, 0.4, 5));
    const pos = geo.attributes.position; const base = Float32Array.from(pos.array);
    st.onFrame((dt, t) => { for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; pos.array[i * 3 + 1] = Math.sin(x * 0.5 + t * 1.2) * 0.07 + Math.cos(z * 0.6 + t) * 0.05; } pos.needsUpdate = true;
      const h = 0.5 * S.range * Math.sin(S.hour / 12.42 * Math.PI * 2) + S.range * 0.5 + 0.3; sea.position.y = h - 1.2; moon.position.x = 6 * Math.cos(S.phase * 6.28 + 1); moon.position.z = -6 * Math.sin(S.phase * 6.28 + 1); });
  }
  function update() {
    S.range = level(); S.mw = 1.1 * S.range * S.range; rR.set(S.range.toFixed(1)); rP.set(S.mw.toFixed(0), S.mw > 30 ? "good" : ""); rT.set(["New moon (Sun and Moon line up)", "First quarter (they pull at right angles)", "Full moon (Sun and Moon line up)", "Last quarter (they pull at right angles)"][Math.round(S.phase * 4) % 4]);
    lab.say(S.range > 5 ? "Spring tide: Sun, Moon and Earth in a line, so the big range gives big power. Nothing to do with the season." : S.range < 3 ? "Neap tide: Sun and Moon pull at right angles, so the range is small." : "Somewhere between spring and neap."); lab.check(S);
  }
  update();
}

/* ================================================================ M3: Grid balance lab */
export function labGrid(host, ctx) {
  const lab = labShell(host, { id: "grid", ctx, title: "Grid Balance Lab", blurb: "Keep the lights on for a whole day. Build solar, wind and batteries, then press Run and see whether supply meets demand each hour.",
    missions: [
      { id: "run", text: "Run a full day", test: s => s.ran },
      { id: "share", text: "Reach 60% renewable share", test: s => s.ran && s.share >= 60 },
      { id: "nogas", text: "Zero blackout hours with gas switched OFF", test: s => s.ran && !s.gas && s.out === 0 },
    ] });
  const S = { solar: 8, wind: 6, bat: 20, gas: true, hour: 0, ran: false, share: 0, out: 0, running: false };
  const demand = h => 11 + 5.5 * Math.exp(-((h - 8) ** 2) / 6) + 7 * Math.exp(-((h - 19) ** 2) / 7) - 2.5 * Math.exp(-((h - 3) ** 2) / 8);
  const sun = h => Math.max(0, Math.sin((h - 6) / 12 * Math.PI)) ** 1.3;
  const windF = h => clamp(0.42 + 0.3 * Math.sin(h / 24 * 6.28 * 1.2 + 1) + 0.16 * Math.sin(h * 1.7), 0.05, 0.95);
  const rSh = lab.readout("Renewable share", "%"), rBl = lab.readout("Blackout hours"), rCo = lab.readout("Gas CO₂", "tonnes"), rH = lab.readout("Hour of the day");
  lab.slider("Solar", 0, 25, S.solar, 1, v => v + " GW", v => { S.solar = v; reset(); });
  lab.slider("Wind", 0, 25, S.wind, 1, v => v + " GW", v => { S.wind = v; reset(); });
  lab.slider("Battery", 0, 120, S.bat, 5, v => v + " GWh", v => { S.bat = v; reset(); });
  lab.button("Gas backup: ON", function () { S.gas = !S.gas; this.textContent = "Gas backup: " + (S.gas ? "ON" : "OFF"); reset(); });
  const runBtn = lab.button("Run the day", () => run(), "btn--signal");
  const st = makeStage(lab.stageHost, { cam: [0, 7, 13], target: [0, 1.5, 0], auto: 0.05, sky: ["#0f1d46", "#3a5a9a", "#f2b480"], fog: 0x5a78a8, hint: "Drag to orbit the city and the 24-hour chart" });
  const cols = []; let city = [];
  if (st.ok) {
    st.add(ground(50, "#4f7a46")); const base = box(14, 0.25, 4, "#2b3340", 0, 0.12, 0, { roughness: 0.8 }); st.add(base);
    for (let h = 0; h < 24; h++) { const g = new THREE.Group(); g.position.set(-6.6 + h * 0.575, 0.25, 0); const parts = ["#f6c945", "#4aa3e0", "#41b883", "#d2553e"].map((c, i) => { const m = box(0.42, 1, 0.42, c, 0, 0.5, 0, { emissive: C(c), emissiveIntensity: 0.12 }); m.visible = false; g.add(m); return m; }); const dm = box(0.12, 1, 0.12, "#e8e8f0", 0.28, 0.5, 0); g.add(dm); g.userData.dm = dm; g.userData.p = parts; st.add(g); cols.push(g); }
    for (let i = 0; i < 12; i++) { const hs = makeHouse(["#f1e4cf", "#e9d8b8", "#d8e4ea"][i % 3]); hs.position.set(-5.5 + (i % 6) * 2.1, 0, 4 + Math.floor(i / 6) * 1.7); hs.scale.setScalar(0.9); hs.userData.win = hs.children[hs.children.length - 1]; st.add(hs); city.push(hs); }
    st.onFrame(() => {});
  }
  const state = { soc: 0 };
  function hourCalc(h, bat) {
    const d = demand(h), s = S.solar * sun(h), w = S.wind * windF(h), ren = s + w; let bt = 0, gas = 0, un = 0; let soc = bat.soc;
    if (ren >= d) { const surplus = ren - d; const charge = Math.min(surplus, (S.bat - soc)); soc += charge; bt = -charge; }
    else { let need = d - ren; const dis = Math.min(need, soc, S.bat > 0 ? Math.max(S.bat / 3, 0) : 0); soc -= dis; bt = dis; need -= dis; if (S.gas) gas = need; else un = need; }
    bat.soc = soc; return { d, s, w, bt: Math.max(bt, 0), gas, un, ren: Math.min(ren, d) };
  }
  function draw(h, r) {
    if (!st.ok) return; const g = cols[h]; const sc = 0.25; let y = 0; const vals = [Math.min(r.s, r.d), Math.min(r.w, Math.max(0, r.d - r.s)), r.bt, r.gas]; g.userData.p.forEach((m, i) => { const v = Math.max(0, vals[i]) * sc; m.visible = v > 0.01; m.scale.y = Math.max(0.001, v); m.position.y = y + v / 2; y += v; });
    g.userData.dm.scale.y = r.d * sc; g.userData.dm.position.y = r.d * sc / 2;
  }
  function lights(on) { city.forEach(hs => { const w = hs.userData.win; w.material.emissive = C(on ? "#ffcf6a" : "#000000"); w.material.emissiveIntensity = on ? 1.4 : 0; }); }
  function reset() { clearInterval(lab.timer); lab.timer = 0; S.running = false; S.ran = false; S.hour = 0; state.soc = 0; cols.forEach(c => { c.userData.p.forEach(m => m.visible = false); c.userData.dm.scale.y = 0.01; }); lights(true); rSh.set("-"); rBl.set("-"); rCo.set("-"); rH.set("-"); runBtn.textContent = "Run the day"; lab.say("Set your mix, then press Run. Solar only makes power in daylight, wind comes and goes, batteries move energy to the evening peak."); }
  let tot = { ren: 0, d: 0, gas: 0, out: 0 };
  function run() {
    if (S.running) return; reset(); S.running = true; tot = { ren: 0, d: 0, gas: 0, out: 0 }; runBtn.textContent = "Running..."; const bat = { soc: S.bat * 0.5 };
    lab.timer = setInterval(() => { const h = S.hour; const r = hourCalc(h, bat); draw(h, r); tot.d += r.d; tot.ren += r.ren + r.bt; tot.gas += r.gas; if (r.un > 0.3) tot.out++; lights(r.un <= 0.3); rH.set(String(h).padStart(2, "0") + ":00"); S.hour++;
      S.share = Math.min(100, Math.round(tot.ren / Math.max(1, tot.d) * 100)); S.out = tot.out; rSh.set(S.share, S.share >= 60 ? "good" : ""); rBl.set(tot.out, tot.out ? "bad" : "good"); rCo.set(Math.round(tot.gas * 490));
      if (S.hour >= 24) { clearInterval(lab.timer); lab.timer = 0; S.running = false; S.ran = true; runBtn.textContent = "Run again"; lab.say(tot.out === 0 ? "Lights on all day. Storage and a diverse mix make a renewable grid reliable." : "Blackouts at " + tot.out + " hours. More storage, or a different solar and wind balance, would help."); lab.check(S); } }, reduced() ? 40 : 330);
  }
  reset();
}

/* ================================================================ M3: Efficient home */
export function labHome(host, ctx) {
  const lab = labShell(host, { id: "home", ctx, title: "Efficient Home Lab", blurb: "Upgrade a leaky house one step at a time. Switch on the heat camera to see where warmth escapes, then compare bills, CO₂ and payback.",
    missions: [
      { id: "cut40", text: "Cut the energy bill by 40% or more", test: s => s.cut >= 40 },
      { id: "cam", text: "Use the heat camera", test: s => s.cam },
      { id: "pay", text: "Pick an upgrade that pays back in under 5 years", test: s => s.fast },
    ] });
  const UP = [["ins", "Wall and loft insulation", 3000, 0.18], ["led", "LED lighting", 150, 0.05], ["hp", "Heat pump", 8000, 0.25], ["tstat", "Smart thermostat", 250, 0.06], ["solar", "Rooftop solar", 12000, 0.0, 4500]];
  const S = { on: {}, cam: false, cut: 0, fast: false };
  const rK = lab.readout("Energy use", "kWh / year"), rB = lab.readout("Yearly bill", "$"), rC = lab.readout("CO₂", "kg / year"), rCut = lab.readout("Saved vs today"), rPay = lab.readout("Cost of upgrades", "$");
  const boxes = {};
  UP.forEach(([id, name, cost]) => { const w = el("label", "chk"); const i = el("input"); i.type = "checkbox"; i.addEventListener("change", () => { S.on[id] = i.checked; update(); }); w.append(i, el("span", "", `${name} <small>($${cost.toLocaleString()})</small>`)); lab.controls.appendChild(w); boxes[id] = i; });
  lab.button("Heat camera: OFF", function () { S.cam = !S.cam; this.textContent = "Heat camera: " + (S.cam ? "ON" : "OFF"); update(); });
  const st = makeStage(lab.stageHost, { cam: [6, 3.6, 7], target: [0, 1, 0], auto: 0.08, hint: "Drag to orbit the house" });
  let walls, roofM, glow; const arrows = [];
  if (st.ok) {
    st.add(ground(30, "#6a9a4a")); const h = makeHouse("#f1e4cf", "#9a4a2a"); h.scale.setScalar(2.2); st.add(h); walls = h.children[0]; roofM = h.children[1];
    glow = particles(70, "#ff6a3a", 0.2); st.add(glow.points); st.add(at(makeTree(1.6), -4, 0, 1)); st.add(at(makeTree(1.3), 4.5, 0, -2));
    const panels = box(1.6, 0.06, 0.9, "#1c3b6e", 0.6, 2.05, 0.1, { metalness: 0.6, roughness: 0.2 }); panels.rotation.x = -0.45; panels.visible = false; st.add(panels); st.userPanels = panels;
    const seed = Array.from({ length: 70 }, () => ({ t: Math.random(), a: rnd(0, 6.28), r: rnd(1.1, 1.7), y: rnd(0.2, 1.7) }));
    st.onFrame(dt => { const leak = leakFactor(); seed.forEach((p, i) => { p.t = (p.t + dt * 0.4) % 1; const rr = p.r + p.t * 1.6 * (0.4 + leak); glow.pos[i * 3] = Math.cos(p.a) * rr; glow.pos[i * 3 + 1] = p.y + p.t * 0.6; glow.pos[i * 3 + 2] = Math.sin(p.a) * rr * 0.8; }); glow.touch(); glow.points.visible = S.cam; glow.points.material.opacity = Math.min(1, leak * 1.3); });
  }
  const leakFactor = () => 1 - (S.on.ins ? 0.55 : 0) - (S.on.hp ? 0.1 : 0);
  function update() {
    let k = 10000, cost = 0, solar = 0, minPay = 99; UP.forEach(([id, , c, f, sol]) => { if (!S.on[id]) return; cost += c; if (sol) solar = sol; else { const saved = k * f; k -= saved; const pay = c / (saved * 0.16); minPay = Math.min(minPay, pay); } });
    const net = Math.max(0, k - solar); S.cut = Math.round((1 - net / 10000) * 100); if (solar) minPay = Math.min(minPay, 12000 / (solar * 0.16)); S.fast = minPay < 5 && Object.values(S.on).some(Boolean);
    rK.set(Math.round(net).toLocaleString()); rB.set(Math.round(net * 0.16).toLocaleString()); rC.set(Math.round(net * 0.39).toLocaleString()); rCut.set(S.cut + "%", S.cut >= 40 ? "good" : ""); rPay.set(cost.toLocaleString());
    if (st.ok) { const l = leakFactor(); walls.material.color = C(S.cam ? (l > 0.7 ? "#e8402a" : l > 0.4 ? "#e8a030" : "#3a80d0") : "#f1e4cf"); roofM.material.color = C(S.cam ? (l > 0.7 ? "#f0a020" : "#4a90c8") : "#9a4a2a"); st.userPanels.visible = !!S.on.solar; }
    lab.say(S.on.ins ? "Insulation is usually the cheapest big saving: less heat leaves, so the heating works less." : "Try the heat camera: red means heat is pouring out. Efficiency means getting the same comfort from less energy."); lab.check(S);
  }
  update();
}
