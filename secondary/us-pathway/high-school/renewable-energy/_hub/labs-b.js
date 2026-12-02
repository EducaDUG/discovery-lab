/* Labs for Modules 4-6: Sorting Conveyor (shared), Commons Pond, Population Pressure, Wildlife Corridors, City Planner. */
import { $, $$, el, clamp, lerp, rnd, C, mat, box, cyl, sph, mesh, ground, makeTurbine, makeTree, makeHouse, particles, glowTex, labelSprite, makeStage, labShell, reduced, at } from "./scene.js?v=4";

const shuf = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* ================================================================ shared: sorting conveyor */
export function labSorter(host, ctx, cfg) {
  const N = 10; const BC = ["#e8a030", "#4aa3e0", "#41b883", "#d2553e", "#9a6ad8", "#e86aa0"];
  const lab = labShell(host, { id: cfg.id, ctx, title: cfg.title, blurb: cfg.blurb,
    missions: [{ id: "streak", text: "Get 5 correct in a row", test: s => s.best >= 5 }, { id: "round", text: "Finish a round of " + N + " with 8 or more right", test: s => s.finished && s.score >= 8 }, { id: "all", text: "Send a crate into every bin correctly", test: s => s.bins.size >= cfg.bins.length }] });
  const S = { i: 0, score: 0, streak: 0, best: 0, bins: new Set(), finished: false, queue: [], lock: false };
  const rS = lab.readout("Score", "/ " + N), rK = lab.readout("Streak"), rI = lab.readout("Crate");
  const st = makeStage(lab.stageHost, { cam: [0, 5.5, 9], target: [0, 1, 0], auto: 0.03, sky: ["#30406a", "#7a8fb8", "#e8c9a0"], fog: 0x7a8fb8, hint: "Drag to look around - sort with the buttons or keys 1-" + cfg.bins.length });
  let crate, label, belt, binMeshes = [], tex;
  if (st.ok) {
    st.add(ground(40, "#5a6b50")); belt = box(14, 0.3, 2, "#2e3238", 0, 0.5, 0, { roughness: 0.9 }); st.add(belt);
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 8; const x = cv.getContext("2d"); x.fillStyle = "#2e3238"; x.fillRect(0, 0, 64, 8); x.fillStyle = "#4a4f58"; for (let i = 0; i < 8; i++) x.fillRect(i * 8, 0, 3, 8); tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(10, 1); belt.material.map = tex;
    cfg.bins.forEach((b, i) => { const n = cfg.bins.length; const x0 = (i - (n - 1) / 2) * 2.4; const m = box(1.8, 1.2, 1.4, BC[i % 6], x0, 0.6, -3.4, { roughness: 0.5 }); const open = box(1.5, 0.05, 1.1, "#1a1d22", x0, 1.22, -3.4); st.add(m); st.add(open); const sp = labelSprite(b.label, "#fff", "rgba(10,14,28,.8)"); sp.position.set(x0, 2.1, -3.4); st.add(sp); binMeshes.push(m); });
    crate = new THREE.Group(); crate.add(box(1, 0.9, 1, "#c89a58", 0, 0.45, 0, { roughness: 0.8 })); crate.add(box(1.04, 0.1, 1.04, "#8a6a38", 0, 0.9, 0)); crate.position.set(-7, 0.65, 0); st.add(crate);
    for (let i = 0; i < 3; i++) st.add(at(makeTree(1.6), -8 + i * 8, 0, 5));
    const spark = particles(60, "#fff6a0", 0.16); st.add(spark.points); st.spark = spark; const sd = Array.from({ length: 60 }, () => ({ v: [rnd(-1, 1), rnd(1, 3), rnd(-1, 1)], t: 9 })); st.sd = sd;
    st.onFrame((dt, t) => { if (!reduced()) tex.offset.x -= dt * 0.25; crate.rotation.y = Math.sin(t) * 0.05; if (crate.userData.anim) crate.userData.anim(dt);
      sd.forEach((p, i) => { p.t += dt; const u = Math.min(p.t, 2); spark.pos[i * 3] = (p.o ? p.o[0] : 0) + p.v[0] * u; spark.pos[i * 3 + 1] = (p.o ? p.o[1] : 0) + p.v[1] * u - 3 * u * u; spark.pos[i * 3 + 2] = (p.o ? p.o[2] : 0) + p.v[2] * u; if (p.t > 1.2) spark.pos[i * 3 + 1] = -50; }); spark.touch(); });
  }
  const bar = el("div", "sorter__item"); lab.controls.appendChild(bar);
  const btns = cfg.bins.map((b, i) => { const x = el("button", "btn sorter__bin", `<kbd>${i + 1}</kbd> ${b.label}`); x.type = "button"; x.style.setProperty("--c", BC[i % 6]); x.addEventListener("click", () => pick(i)); lab.controls.appendChild(x); return x; });
  host.addEventListener("keydown", e => { const k = +e.key; if (k >= 1 && k <= cfg.bins.length && !/INPUT|SELECT/.test(e.target.tagName)) pick(k - 1); });
  const again = lab.button("Play again", () => start(), "btn--signal"); again.hidden = true;
  function start() { S.queue = shuf(cfg.items).slice(0, N); S.i = 0; S.score = 0; S.streak = 0; S.finished = false; again.hidden = true; btns.forEach(b => b.disabled = false); next(); }
  function next() { const it = S.queue[S.i]; S.lock = false; bar.innerHTML = `<small>Crate ${S.i + 1} of ${S.queue.length}</small><p>${it.text}</p>`; rS.set(S.score); rK.set(S.streak ? "x" + S.streak : "-"); rI.set((S.i + 1) + " / " + S.queue.length);
    if (st.ok) { crate.position.set(-7, 0.65, 0); crate.scale.setScalar(1); crate.visible = true; crate.userData.anim = dt => { if (crate.position.x < 0) crate.position.x += dt * 9; else crate.userData.anim = null; }; } }
  function pick(i) {
    if (S.lock || S.finished) return; const it = S.queue[S.i]; const ok = cfg.bins[i].id === it.answer; S.lock = true;
    if (ok) { S.score++; S.streak++; S.best = Math.max(S.best, S.streak); S.bins.add(it.answer); ctx.xp(5, ""); ctx.burst(btns[i]); lab.say(it.why || "Correct!", "ok"); if (st.ok) fly(i, true); }
    else { S.streak = 0; const right = cfg.bins.find(b => b.id === it.answer).label; lab.say("Not quite. This one is " + right + ". " + (it.why || ""), "bad"); btns[i].classList.add("shake"); setTimeout(() => btns[i].classList.remove("shake"), 500); if (st.ok) fly(cfg.bins.findIndex(b => b.id === it.answer), false); }
    rS.set(S.score); rK.set(S.streak ? "x" + S.streak : "-"); lab.check(S);
    setTimeout(() => { S.i++; if (S.i >= S.queue.length) finish(); else next(); }, reduced() ? 600 : 1500);
  }
  function fly(bi, good) {
    const bx = (bi - (cfg.bins.length - 1) / 2) * 2.4; let t = 0; const x0 = crate.position.x;
    crate.userData.anim = dt => { t += dt * 1.6; const u = Math.min(t, 1); crate.position.x = lerp(x0, bx, u); crate.position.z = lerp(0, -3.4, u); crate.position.y = 0.65 + Math.sin(u * 3.14) * 1.6 + (u > 0.9 ? -0.3 : 0); crate.rotation.y += dt * 6;
      if (u >= 1) { crate.userData.anim = null; crate.visible = !good; if (good) { st.sd.forEach(p => { p.t = 0; p.o = [bx, 1.4, -3.4]; p.v = [rnd(-1.5, 1.5), rnd(2, 4), rnd(-1.5, 1.5)]; }); st.punch(0.1); } else crate.position.z = 0; } };
  }
  function finish() { S.finished = true; btns.forEach(b => b.disabled = true); again.hidden = false; bar.innerHTML = `<p><b>Round complete: ${S.score} / ${S.queue.length}.</b> ${S.score >= 8 ? "Excellent sorting!" : "Run another round to lock it in."}</p>`; lab.check(S); ctx.xp(S.score >= 8 ? 20 : 8, "Sorting round"); }
  start();
}

/* ================================================================ M4: Commons pond */
export function labCommons(host, ctx) {
  const lab = labShell(host, { id: "commons", ctx, title: "Commons Pond Lab", blurb: "A village shares one pond. Decide how many fish you take each season. Others fish too. Can the pond last twelve seasons?",
    missions: [
      { id: "survive", text: "Reach season 12 with 60+ fish still in the pond", test: s => s.season >= 12 && s.stock >= 60 },
      { id: "collapse", text: "Cause the tragedy: let the pond fall below 10 fish", test: s => s.collapsed },
      { id: "deal", text: "Switch on the village agreement and finish a season", test: s => s.dealUsed },
    ] });
  const S = { stock: 120, season: 1, take: 10, deal: false, dealUsed: false, collapsed: false, others: 3, hist: [], over: false };
  const K = 200, R = 0.45, rF = lab.readout("Fish in pond"), rSe = lab.readout("Season", "/ 12"), rY = lab.readout("Your catch", "fish"), rT = lab.readout("Whole village catch");
  const sl = lab.slider("My catch this season", 0, 40, S.take, 1, v => v + " fish", v => { S.take = v; });
  const dl = lab.button("Village agreement: OFF", function () { S.deal = !S.deal; this.textContent = "Village agreement: " + (S.deal ? "ON (everyone takes 6)" : "OFF"); });
  const go = lab.button("Fish this season", () => step(), "btn--signal"); lab.button("Restart pond", () => reset());
  const st = makeStage(lab.stageHost, { cam: [8, 6, 9], target: [0, 0.5, 0], auto: 0.07, hint: "Drag to orbit the pond" });
  const fishes = []; let pond;
  if (st.ok) {
    st.add(ground(40, "#76a24f")); pond = mesh(new THREE.CylinderGeometry(5, 5.3, 0.4, 40), new THREE.MeshStandardMaterial({ color: C("#2c7fb0"), roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.1, 0, false); st.add(pond);
    for (let i = 0; i < 70; i++) { const f = mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(["#f08a3a", "#f2c14e", "#e86a4a"][i % 3]), 0, 0.35, 0); f.scale.set(2, 0.8, 1); f.userData = { a: rnd(0, 6.28), r: rnd(0.8, 4.3), s: rnd(0.3, 0.8) * (Math.random() < 0.5 ? 1 : -1) }; st.add(f); fishes.push(f); }
    for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.add(box(1, 0.2, 0.4, "#8a5a2a", 0, 0.35, 0)); b.add(cyl(0.02, 0.02, 0.9, "#5a3a1a", 0, 0.8, 0, 6)); b.userData = { a: i * 1.57 + 0.4, r: 5.9 }; st.add(b); fishes.boats = (fishes.boats || []).concat(b); }
    for (let i = 0; i < 8; i++) st.add(at(makeTree(1.5), Math.cos(i) * 8.5, 0, Math.sin(i) * 8.5));
    st.onFrame((dt, t) => { fishes.forEach((f, i) => { const u = f.userData; u.a += dt * u.s * 0.6; f.position.set(Math.cos(u.a) * u.r, 0.34 + Math.sin(t * 2 + i) * 0.03, Math.sin(u.a) * u.r); f.rotation.y = -u.a + (u.s > 0 ? 0 : Math.PI) + Math.PI / 2 * 0; });
      (fishes.boats || []).forEach((b, i) => { b.userData.a += dt * 0.05; b.position.set(Math.cos(b.userData.a) * b.userData.r, 0.05 + Math.sin(t + i) * 0.04, Math.sin(b.userData.a) * b.userData.r); b.rotation.y = -b.userData.a; }); });
  }
  function draw() { if (!st.ok) return; const shown = Math.round(clamp(S.stock, 0, K) / K * 70); fishes.forEach((f, i) => { f.visible = i < shown; }); pond.material.color = C(S.stock < 30 ? "#6a6a52" : "#2c7fb0"); }
  function step() {
    if (S.over) return; const mine = S.deal ? 6 : S.take, others = S.deal ? 6 * S.others : Math.round(S.others * (4 + Math.min(10, S.season))); const want = mine + others; const catchTot = Math.min(S.stock, want);
    S.dealUsed = S.dealUsed || S.deal; const left = S.stock - catchTot; S.stock = Math.max(0, Math.round(left + R * left * (1 - left / K)));
    rY.set(Math.round(mine * catchTot / Math.max(1, want))); rT.set(catchTot);
    if (S.stock < 10) { S.collapsed = true; S.over = true; lab.say("The pond has collapsed. Each fisher was rational alone, but together they destroyed the shared resource: the Tragedy of the Commons.", "bad"); }
    else if (S.season >= 12) { S.over = true; lab.say(S.stock >= 60 ? "Twelve seasons and a healthy pond. Rules and trust protect a commons." : "You made it, but the stock is low. A smaller catch would have kept more fish.", S.stock >= 60 ? "ok" : ""); }
    else { S.season++; lab.say(S.stock > S.hist.slice(-1)[0] ? "The pond is recovering." : "Stock is falling. Fish reproduce faster when the pond is neither empty nor full, so overfishing hurts future catches."); }
    S.hist.push(S.stock); rF.set(S.stock, S.stock < 40 ? "bad" : "good"); rSe.set(S.season); draw(); lab.check(S); if (S.over) go.textContent = "Season over - restart pond";
  }
  function reset() { Object.assign(S, { stock: 120, season: 1, over: false, hist: [120] }); go.textContent = "Fish this season"; rF.set(S.stock, "good"); rSe.set(1); rY.set("-"); rT.set("-"); draw(); lab.say("Other fishers take more as the seasons go by. What will you do?"); }
  reset();
}

/* ================================================================ M5: Population pressure */
export function labPopulation(host, ctx) {
  const lab = labShell(host, { id: "population", ctx, title: "Population Pressure Lab", blurb: "Population grows by a percentage each year; food can usually only grow by a fixed amount. Change farming technology and education, then run 1800 to 2100.",
    missions: [
      { id: "over", text: "Watch population overshoot the food supply", test: s => s.over },
      { id: "bal", text: "Reach 2100 without ever outrunning food", test: s => s.year >= 2100 && !s.everOver },
      { id: "edu", text: "Run once with education and health care ON", test: s => s.year >= 2100 && s.edu },
    ] });
  const S = { year: 1800, pop: 1, food: 1.4, tech: 1, edu: false, over: false, everOver: false };
  const rY = lab.readout("Year"), rP = lab.readout("People", "billion"), rF = lab.readout("Food can feed", "billion"), rG = lab.readout("Growth per year");
  lab.slider("Farming technology (food growth)", 0, 3, S.tech, 0.1, v => "x" + v.toFixed(1), v => { S.tech = v; });
  lab.button("Education and health care: OFF", function () { S.edu = !S.edu; this.textContent = "Education and health care: " + (S.edu ? "ON" : "OFF"); });
  const play = lab.button("Run 1800 to 2100", () => run(), "btn--signal");
  const st = makeStage(lab.stageHost, { cam: [0, 6, 11], target: [0, 2, 0], auto: 0.05, sky: ["#2b4a7a", "#7fa6cf", "#ffe3b8"], hint: "Drag to orbit - green is food, red is people" });
  let popB, foodB, dots;
  if (st.ok) {
    st.add(ground(40, "#80a65a")); st.add(box(9, 0.2, 5, "#d8d2c0", 0, 0.1, 0));
    popB = box(1.5, 1, 1.5, "#d2553e", -2, 0.5, 0, { emissive: C("#d2553e"), emissiveIntensity: 0.15 }); foodB = box(1.5, 1, 1.5, "#41b883", 2, 0.5, 0, { emissive: C("#41b883"), emissiveIntensity: 0.15 }); st.add(popB); st.add(foodB);
    const l1 = labelSprite("People", "#fff"); l1.position.set(-2, 0.1, 2.2); st.add(l1); const l2 = labelSprite("Food", "#fff"); l2.position.set(2, 0.1, 2.2); st.add(l2);
    dots = particles(400, "#ffd0c0", 0.1); st.add(dots.points); const sd = Array.from({ length: 400 }, () => ({ a: rnd(0, 6.28), r: rnd(0.2, 1), y: rnd(0, 1) })); st.sd = sd;
    st.onFrame((dt, t) => { const n = Math.floor(clamp(S.pop / 10, 0.02, 1) * 400); sd.forEach((p, i) => { if (i < n) { p.a += dt * 0.3; dots.pos[i * 3] = -2 + Math.cos(p.a) * p.r * 1.6; dots.pos[i * 3 + 1] = popB.scale.y + 0.3 + p.y * 1.2 + Math.sin(t * 3 + i) * 0.05; dots.pos[i * 3 + 2] = Math.sin(p.a) * p.r * 1.6; } else dots.pos[i * 3 + 1] = -50; }); dots.touch(); });
  }
  function draw() { if (!st.ok) return; popB.scale.y = Math.max(0.05, S.pop * 0.8); popB.position.y = popB.scale.y / 2; foodB.scale.y = Math.max(0.05, S.food * 0.8); foodB.position.y = foodB.scale.y / 2; foodB.material.color = C(S.over ? "#8a8a3a" : "#41b883"); }
  function growth() { const tr = clamp((S.year - 1900) / 120, 0, 1); return 0.0075 + 0.012 * Math.sin(clamp((S.year - 1800) / 160, 0, 1) * 3.1) * (S.edu ? 1 - 0.85 * tr : 1 - 0.25 * tr); }
  function tick() { S.year++; const g = growth(); S.pop *= 1 + g; S.food += 0.012 * S.tech * (1 + (S.year - 1800) / 150); S.over = S.pop > S.food; if (S.over) { S.everOver = true; S.pop = lerp(S.pop, S.food, 0.12); } rY.set(S.year); rP.set(S.pop.toFixed(1)); rF.set(S.food.toFixed(1), S.over ? "bad" : "good"); rG.set((g * 100).toFixed(1) + "%"); draw(); lab.check(S); }
  function run() { if (lab.timer) return; Object.assign(S, { year: 1800, pop: 1, food: 1.4, over: false, everOver: false }); lab.say("Thomas Malthus argued population grows geometrically but food only arithmetically."); lab.timer = setInterval(() => { tick(); if (S.year >= 2100) { clearInterval(lab.timer); lab.timer = 0; lab.say(S.everOver ? "Population pushed past what the food supply could feed. Education, health care and better farming all change the curve." : "Balanced. Slower growth plus rising food kept people fed."); } }, reduced() ? 15 : 45); }
  draw(); rY.set(1800); rP.set("1.0"); rF.set("1.4"); rG.set("-"); lab.say("Press Run, then try different technology levels and the education switch.");
}

/* ================================================================ M6: Wildlife corridors */
export function labCorridor(host, ctx) {
  const lab = labShell(host, { id: "corridor", ctx, title: "Wildlife Corridor Lab", blurb: "Three nature reserves are surrounded by farms and roads. Choose their size, link them with corridors, and count how many species survive.",
    missions: [
      { id: "iso", text: "See how isolated reserves lose species (no corridors)", test: s => s.sawIso },
      { id: "link", text: "Link all three reserves and reach 30 species", test: s => s.links === 2 && s.total >= 30 },
      { id: "road", text: "Build the road, then repair the link with a wildlife crossing", test: s => s.roadBuilt && s.crossing && s.links === 2 },
    ] });
  const S = { size: 3, ab: false, bc: false, road: false, crossing: false, total: 0, links: 0, sawIso: false, roadBuilt: false };
  const rT = lab.readout("Species surviving"), rB = lab.readout("Reserves linked");
  lab.slider("Reserve size (hectares x 100)", 1, 8, S.size, 1, v => v * 100 + " ha", v => { S.size = v; update(); });
  const bAB = lab.button("Corridor A to B: OFF", function () { S.ab = !S.ab; this.textContent = "Corridor A to B: " + (S.ab ? "ON" : "OFF"); update(); });
  const bBC = lab.button("Corridor B to C: OFF", function () { S.bc = !S.bc; this.textContent = "Corridor B to C: " + (S.bc ? "ON" : "OFF"); update(); });
  const bR = lab.button("Build a highway across the corridor", function () { S.road = !S.road; if (S.road) { S.roadBuilt = true; S.crossing = false; } this.textContent = S.road ? (S.crossing ? "Highway with wildlife crossing" : "Add a wildlife crossing") : "Build a highway across the corridor"; update(); });
  bR.addEventListener("click", () => { }); bR.onclick = null;
  const bX = lab.button("Add wildlife crossing", () => { if (S.road) { S.crossing = true; update(); } });
  const st = makeStage(lab.stageHost, { cam: [0, 9, 11], target: [0, 0, 0], auto: 0.04, hint: "Drag to orbit the landscape" });
  const patches = [], animals = []; let road, bridge, links = [];
  const pos = [[-5, 0], [0, -1.5], [5, 0.5]];
  if (st.ok) {
    st.add(ground(40, "#c9b46a")); pos.forEach(([x, z], i) => { const g = new THREE.Group(); const base = cyl(1, 1, 0.3, "#3f8a4a", 0, 0.15, 0, 28); g.add(base); for (let k = 0; k < 10; k++) { const t = makeTree(rnd(0.9, 1.4)); t.position.set(rnd(-0.8, 0.8), 0.3, rnd(-0.8, 0.8)); g.add(t); } g.position.set(x, 0, z); st.add(g); patches.push(g); });
    for (let i = 0; i < 2; i++) { const a = pos[i], b = pos[i + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const c = box(len - 2, 0.08, 0.7, "#6aae4e", (a[0] + b[0]) / 2, 0.08, (a[1] + b[1]) / 2); c.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); c.visible = false; st.add(c); links.push(c); }
    road = box(2, 0.1, 18, "#2a2d33", 2.4, 0.06, -0.4, { roughness: 0.9 }); road.rotation.y = 0.02; road.visible = false; st.add(road); bridge = box(2.4, 0.18, 1.1, "#7aa65a", 2.4, 0.5, -0.4); bridge.visible = false; st.add(bridge);
    for (let i = 0; i < 9; i++) { const m = sph(0.12, ["#f2c14e", "#e86a4a", "#fff"][i % 3], 0, 0.3, 0); st.add(m); animals.push({ m, p: Math.random(), l: i % 2, dir: 1 }); }
    st.onFrame((dt) => { animals.forEach(a => { const link = links[a.l]; const open = link.visible && !(S.road && !S.crossing && a.l === 1 ? true : false); if (!link.visible) { const c = pos[a.l]; a.m.position.set(c[0] + Math.cos(a.p * 30) * 0.6, 0.35, c[1] + Math.sin(a.p * 30) * 0.6); a.p += dt * 0.05; return; } a.p += dt * 0.12 * a.dir; if (a.p > 1 || a.p < 0) a.dir *= -1; a.p = clamp(a.p, 0, 1); const A = pos[a.l], B = pos[a.l + 1]; const blocked = S.road && !S.crossing && a.l >= 0 && ((A[0] + B[0]) / 2 > 0 || true) && a.p > 0.5; const p = blocked ? Math.min(a.p, 0.48) : a.p; a.m.position.set(lerp(A[0], B[0], p), 0.3 + Math.sin(a.p * 12) * 0.08, lerp(A[1], B[1], p)); }); });
  }
  function update() {
    const area = S.size; const l1 = S.ab && !(S.road && !S.crossing && false), l2 = S.bc && !(S.road && !S.crossing); const connected = [l1 ? 1 : 0, l2 ? 1 : 0]; S.links = connected[0] + connected[1];
    const deg = [connected[0], connected[0] + connected[1], connected[1]]; let tot = 0; deg.forEach(d => { tot += Math.round(4.2 * Math.pow(area * 1, 0.5) * (d ? 1.18 + d * 0.1 : 0.7)); }); S.total = tot;
    if (!S.ab && !S.bc) S.sawIso = true;
    rT.set(S.total, S.total >= 30 ? "good" : S.total < 14 ? "bad" : ""); rB.set(S.links + " of 2");
    if (st.ok) { patches.forEach(g => { g.scale.set(0.6 + area * 0.12, 1, 0.6 + area * 0.12); }); links[0].visible = S.ab; links[1].visible = S.bc; road.visible = S.road; bridge.visible = S.road && S.crossing; }
    lab.say(S.road && !S.crossing ? "The highway cuts the corridor: animals will not cross, so the reserves behave as islands again." : S.links === 2 ? "Connected habitats share animals and genes, so populations are bigger and safer." : "Small, isolated patches lose species: low population numbers, no new animals arriving, and inbreeding.");
    lab.check(S);
  }
  update();
}

/* ================================================================ M6: City planner */
export function labCity(host, ctx) {
  const lab = labShell(host, { id: "city", ctx, title: "City Planner Lab", blurb: "Plan housing for 10,000 homes. Compare sprawl with smart growth: density, an urban growth boundary, a transit line and mixed-use shops.",
    missions: [
      { id: "sprawl", text: "See sprawl: density of 4 or less uses 1,500+ acres", test: s => s.dens <= 4 && s.acres >= 1500 },
      { id: "smart", text: "Smart growth: under 400 acres and under 6 car trips per household", test: s => s.acres < 400 && s.trips < 6 },
      { id: "all", text: "Turn on boundary, transit and mixed-use together", test: s => s.ugb && s.transit && s.mixed },
    ] });
  const S = { dens: 4, ugb: false, transit: false, mixed: false, acres: 0, trips: 0 };
  const rA = lab.readout("Land used", "acres"), rG = lab.readout("Farmland and nature kept"), rT = lab.readout("Car trips per household per day"), rC = lab.readout("Transport CO₂", "tonnes per household per year");
  lab.slider("Housing density", 2, 60, S.dens, 1, v => v + " homes per acre", v => { S.dens = v; update(); });
  [["ugb", "Urban growth boundary"], ["transit", "Light-rail transit line"], ["mixed", "Mixed-use core (shops, jobs, homes)"]].forEach(([k, n]) => { const w = el("label", "chk"); const i = el("input"); i.type = "checkbox"; i.addEventListener("change", () => { S[k] = i.checked; update(); }); w.append(i, el("span", "", n)); lab.controls.appendChild(w); });
  const st = makeStage(lab.stageHost, { cam: [8, 9, 12], target: [0, 0, 0], auto: 0.06, hint: "Drag to orbit your city" });
  let city, ring, train, rail; const MAXR = 9;
  if (st.ok) {
    st.add(ground(50, "#7aa851")); city = new THREE.Group(); st.add(city); ring = mesh(new THREE.TorusGeometry(1, 0.05, 6, 64), mat("#e8402a", { emissive: C("#e8402a"), emissiveIntensity: 0.4 }), 0, 0.06, 0, false); ring.rotation.x = Math.PI / 2; ring.visible = false; st.add(ring);
    rail = box(18, 0.06, 0.25, "#d8d8d8", 0, 0.05, 0); rail.visible = false; st.add(rail); train = box(1.4, 0.5, 0.5, "#4aa3e0", 0, 0.35, 0, { emissive: C("#4aa3e0"), emissiveIntensity: 0.2 }); train.visible = false; st.add(train);
    for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), r = rnd(MAXR + 1.5, 15); st.add(at(makeTree(1.6), Math.cos(a) * r, 0, Math.sin(a) * r)); }
    st.onFrame((dt, t) => { train.position.x = Math.sin(t * 0.6) * 8; });
  }
  function build() {
    if (!st.ok) return; while (city.children.length) city.remove(city.children[0]); const acres = S.acres, rad = Math.min(MAXR + 4, Math.sqrt(acres / 3.14159) * 0.075 * 5.2) ; const R = clamp(rad, 1.4, 14); const n = Math.min(260, Math.round(40 + S.dens * 4.4)); const tall = S.dens > 25;
    for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n) * R; const h = tall || (S.mixed && r < R * 0.3) ? makeHouse("#d8dde6", "#6a7a8a") : makeHouse(["#f1e4cf", "#e9d8b8"][i % 2]); const sc = tall ? 0.5 : 0.65; h.scale.set(sc, tall ? sc * (1.5 + (1 - r / R) * 3) : sc, sc); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); h.rotation.y = a; city.add(h); }
    ring.visible = S.ugb; ring.scale.setScalar(Math.min(R + 1.2, MAXR + 3)); rail.visible = S.transit; train.visible = S.transit;
  }
  function update() {
    S.acres = Math.round(10000 / S.dens * (S.ugb ? 0.92 : 1)); let trips = 10.5 - 4.5 * (1 - Math.exp(-(S.dens - 2) / 12)) ; if (S.transit) trips -= 1.6 * clamp(S.dens / 20, 0.2, 1.1); if (S.mixed) trips -= 1.3; trips = clamp(trips, 2.5, 11); S.trips = +trips.toFixed(1);
    const kept = Math.max(0, 100 - S.acres / 30); rA.set(S.acres.toLocaleString(), S.acres > 1500 ? "bad" : S.acres < 400 ? "good" : ""); rG.set(Math.round(kept) + "%"); rT.set(S.trips.toFixed(1), S.trips < 6 ? "good" : S.trips > 9 ? "bad" : ""); rC.set((S.trips * 365 * 0.0034 * 2.6).toFixed(1));
    build(); lab.say(S.dens <= 4 ? "Low density spreads homes far apart: more roads and pipes to build, more farmland lost, and every trip needs a car." : S.ugb && S.transit && S.mixed ? "Compact, transit-oriented, mixed-use: shops and jobs close to homes, so many trips can be walked, cycled or taken by train." : "Higher density saves land and makes transit and walking work."); lab.check(S);
  }
  update();
}
