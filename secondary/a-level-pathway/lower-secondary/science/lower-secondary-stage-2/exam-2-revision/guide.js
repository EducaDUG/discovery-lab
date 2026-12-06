/* Exam 2 Revision Website: lessons 7-9. Plain ES module on top of engine/revision-kit.js. Vendored Three.js (window.THREE), no network. */
import { mysteryCard } from "../../../../../../engine/game/mystery.js?v=26";
import { BANK } from "./quiz-data.js?v=1";
import { mountGrid } from "./grid.js?v=5";
import { buildIsland } from "./island.js?v=2";
import { make3D, labelSprite, $, $$, el, rnd, clamp, shuffle, shake, popIt, burstOn, T, L, isES, initLang, translateDom, observeDom, initProgress, flipCards, makeSorter, makeMatch, makeAnswer, makeOrder, rafLoop, rr, initHotspots, loadCredits, initQuiz, wireBooklet, reduced } from "../../../../../../engine/revision-kit.js?v=12";

await initLang();

/* ---------------------------------------------------------------- progress */
const LAB_NAMES = { body: "Body Energy Lab", power: "Power Station Lab", site: "Site Planner", time: "Fossil Fuel Time Machine" };
const LAB_HOW = {
  body: "Eat at least 3 different foods and stay active for 15 seconds in total",
  power: "Look at all 7 energy sources in the Power Station Lab",
  site: "Choose the best source correctly for at least 4 places",
  time: "Take swamp plants AND sea creatures past 200 million years, then burn one"
};
const P = initProgress({
  store: "dl-ls2-exam2-revision-v1",
  badges: prog => [
    ...[7, 8, 9].map(n => ["Lesson " + n, () => prog.lessons[n], "Press “Mark lesson complete” on Lesson " + n]),
    ...Object.keys(LAB_NAMES).map(k => [LAB_NAMES[k], () => prog.labs[k], LAB_NAMES[k] + ": " + LAB_HOW[k]]),
    ["Energy island", () => prog.labs.island, "Move the Sun and wind sliders in the 3D energy island and compare all three sources"],
    ["Photo hunter", () => prog.labs.photos, "Real photos: find every part on all four photos"],
    ["Energy grid game", () => prog.labs.bonus, "Finish a Keep the Lights On day"],
    ["Exam 80%", () => prog.quiz, "Score 80% or more on a 20-question practice exam"]
  ]
});
const award = P.award;

/* ---------------------------------------------------------------- Lesson 7 */
const EN = [
  ["C", "Chemical", "Stored in food, fuels and batteries. Released when food is respired or a fuel burns.", "#c9791b"],
  ["K", "Kinetic", "The energy of moving things, such as your muscles when you run.", "#2f7dd1"],
  ["T", "Thermal", "Heat. It keeps your body warm and is lost whenever energy is transferred.", "#c43a52"],
  ["G", "Gravitational potential", "Stored because of height. The higher something is, the more it has.", "#8a4fc0"]
];
flipCards($("#enGrid"), EN, 4);

makeSorter($("#sortEnergy"), [
  ["A banana before it is eaten", 0, "Food stores chemical energy."], ["A sprinter running", 1, "Moving things have kinetic energy."],
  ["Your warm skin after exercise", 2, "Heat is thermal energy."], ["A skier at the top of a hill", 3, "Height gives gravitational potential energy."],
  ["A battery in a torch", 0, "Batteries store chemical energy."], ["A rolling football", 1, "Moving: kinetic energy."],
  ["A hot cup of tea", 2, "Thermal energy."], ["A book on a high shelf", 3, "Stored because of its height."],
  ["Bread in the cupboard", 0, "Chemical energy is stored in the carbohydrates."], ["A cyclist speeding downhill", 1, "Fast moving: kinetic energy."]
], ["Chemical", "Kinetic", "Thermal", "Gravitational potential"]);

makeMatch($("#matchFood"), [
  ["Banana", "Chemical energy for movement and warmth"], ["Bread", "Carbohydrates for brain and muscle energy"],
  ["Chocolate", "Quick-release energy (sugar and fat)"], ["Water", "Hydration, but no energy: not a fuel"]
]);

makeOrder($("#orderRun"), [
  ["Food", "Chemical energy is stored in the food"], ["Digestion", "Food is broken down and absorbed"], ["Respiration", "Chemical energy is released in the cells"],
  ["Muscles move", "Kinetic energy: you run"], ["Heat", "Some energy always leaves as thermal energy"]
]);

makeAnswer($("#ans1"), [
  ["Food stores chemical energy.", true],
  ["Digestion and respiration release the chemical energy so the body can use it.", true],
  ["Chemical energy is transformed into kinetic energy (movement) and thermal energy (heat).", true],
  ["Energy is conserved: it is transferred or stored, never created or destroyed.", true],
  ["The transfer is not 100% efficient, so some energy is always lost as heat.", true],
  ["Thermal energy keeps the body warm and helps regulate body temperature.", true],
  ["Kinetic energy powers daily activities such as walking, running, breathing and a beating heart.", true],
  ["Energy the body does not use is stored, for example as fat.", true],
  ["Bread and chocolate store chemical energy, but water is not an energy store.", true],
  ["Climbing stairs gives gravitational potential energy, which comes from the chemical energy in food.", true],
  ["Energy is created inside the muscles when we move.", false],
  ["All the chemical energy becomes movement and none is lost.", false],
  ["Water is the body's main chemical energy store.", false],
  ["Energy is destroyed when food is digested.", false]
], $("#ans1Check"), $("#ans1Reset"), $("#ans1Out"));

/* ---------------------------------------------------------------- Lesson 8 */
makeMatch($("#matchFuel"), [
  ["Coal", "Ancient land plants"], ["Oil", "Ancient sea creatures"], ["Natural gas", "Sea creatures under more pressure, deeper underground"], ["Biomass", "Plants and waste (a renewable fuel)"]
]);
makeSorter($("#sortFossil"), [
  ["Coal", 0, "Coal is a fossil fuel."], ["Wind", 1, "Wind is renewable."], ["Natural gas", 0, "A fossil fuel."], ["Wood from regrown trees", 1, "Wood is biomass: it can be regrown."],
  ["Oil", 0, "A fossil fuel."], ["Sunlight", 1, "Sunlight is renewable."], ["Petrol made from crude oil", 0, "It comes from oil, a fossil fuel."], ["Wood pellets", 1, "Biomass, not a fossil fuel."]
], ["Fossil fuel", "NOT a fossil fuel"]);
makeOrder($("#orderPower"), [
  ["Burn the fuel", "Combustion releases heat"], ["Water becomes steam", "The heat boils the water"], ["Steam turns the turbine", "Thermal energy becomes kinetic energy"],
  ["Turbine drives the generator", "The spinning turbine turns the generator"], ["Electricity is made", "Sent to homes and schools"]
]);
makeAnswer($("#ans2"), [
  ["Burning fossil fuels releases carbon dioxide.", true],
  ["Carbon dioxide traps heat in the atmosphere, which contributes to climate change.", true],
  ["Fossil fuels formed from ancient plants and sea creatures over millions of years.", true],
  ["Once used they cannot be replaced quickly, so they are non-renewable.", true],
  ["Fossil fuels are renewable because they are natural.", false],
  ["Carbon dioxide cools the planet.", false],
  ["Fossil fuels form again within a few years.", false]
], $("#ans2Check"), $("#ans2Reset"), $("#ans2Out"));

/* ---------------------------------------------------------------- Lesson 9 */
makeMatch($("#matchCons"), [
  ["Solar", "Does not work well on cloudy days or at night"], ["Wind", "Needs windy weather"], ["Hydroelectric", "Dams can flood habitats"],
  ["Biomass", "Still releases some CO₂"], ["Geothermal", "Only works in certain places"]
]);
makeSorter($("#sortPlace"), [
  ["A hot, cloudless desert", 0, "Strong, frequent sunshine suits solar."], ["A flat, windy coastal plain", 1, "Open, windy land suits wind power."],
  ["A rainy mountain valley with fast rivers", 2, "Plenty of flowing water suits hydroelectric."], ["A volcanic island with hot springs", 3, "Heat close to the surface suits geothermal."],
  ["A sunny region with very little wind", 0, "Sunshine is the best resource there."], ["A steep river gorge with water all year", 2, "A dam or hydro scheme can use the flow."],
  ["An open hilltop battered by wind", 1, "A good wind site."], ["A land with hot rocks near the surface", 3, "Geothermal: heat from inside the Earth."]
], ["Solar", "Wind", "Hydroelectric", "Geothermal"]);
makeSorter($("#sortWeather"), [
  ["Solar panels at midnight", 0, "No sunlight means no output."], ["Wind turbines on a calm day", 0, "No wind means no output."],
  ["A geothermal plant during a storm", 1, "Earth's heat is always there."], ["A biomass boiler with a full fuel store", 1, "It does not rely on the weather while it has fuel."],
  ["Solar panels on a cloudy day", 0, "Cloud cuts the output."], ["Geothermal at night", 1, "It works day and night."]
], ["Affected by weather", "Works in any weather"]);
makeSorter($("#sortVenn"), [
  ["Replaced naturally", 0, "That is what renewable means."], ["Will eventually run out", 1, "Non-renewable resources are used up."],
  ["Can generate electricity", 2, "Both kinds can drive generators."], ["Sun, wind and water", 0, "These are renewable."],
  ["Coal, oil and natural gas", 1, "Fossil fuels are non-renewable."], ["Takes millions of years to form", 1, "That is why fossil fuels are non-renewable."],
  ["Can be used for heating homes", 2, "Gas boilers, geothermal and biomass all heat buildings."]
], ["Renewable", "Non-renewable", "Both"]);
makeAnswer($("#ans3"), [
  ["Which resources each region really has: wind, sun, rivers, hot rocks, or crops and waste.", true],
  ["Weather and reliability: solar and wind vary, geothermal runs all the time.", true],
  ["The cost of building and installing the equipment.", true],
  ["Environmental effects, such as dams flooding habitats or biomass still releasing CO₂.", true],
  ["Backup and storage, such as batteries, for cloudy or still days.", true],
  ["Government investment and policy to support the change.", true],
  ["Different regions may need different sources, so no single source is perfect everywhere.", true],
  ["A windy plain suits wind, a sunny desert suits solar, and a river valley suits hydroelectric power.", true],
  ["Only the cheapest source should be chosen in every region.", false],
  ["All renewable sources work equally well everywhere.", false],
  ["Weather does not matter for renewables.", false],
  ["Renewables release more CO₂ than coal.", false]
], $("#ans3Check"), $("#ans3Reset"), $("#ans3Out"));

/* ---- hyper-real 3D helpers for the three bench labs (the old 2D canvas stays as the fallback) ---- */
function lab3d(stageId, cv, cam, target) {
  const host = $(stageId); if (!host) return null;
  const S = make3D(host, { cam, target, auto: 0, real: true, hint: "Drag sideways to turn it" });
  if (!S) { host.remove(); return null; }
  cv.style.display = "none";
  const THREE = S.THREE;
  const bench = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.75 })); bench.rotation.x = -Math.PI / 2; bench.position.y = -1.7; bench.receiveShadow = true; S.scene.add(bench);
  S.glass = new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.25, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  S.pm = (col, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: col, roughness: 0.4, clearcoat: 0.5 }, o));
  S.hook = fn => { const orig = S.renderer.render.bind(S.renderer); S.renderer.render = (a, b) => { fn(performance.now() / 1000); orig(a, b); }; };
  S.dots = (n, size, col, o = {}) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.4 }, o)), n); m.count = 0; m.frustumCulled = false; S.scene.add(m); return m; };
  S.flame = (x, y, z, col) => { const g = new THREE.Group(); for (let i = -1; i <= 1; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 10), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); f.position.set(i * 0.22, 0.25, 0); g.add(f); } g.position.set(x, y, z); g.visible = false; S.scene.add(g); return g; };
  return S;
}
const _m4 = (S, im, i, x, y, z, s = 1) => { const d = _m4.d || (_m4.d = new S.THREE.Object3D()); d.position.set(x, y, z); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); };


/* ================================================================ LAB 1: BODY ENERGY */
(function () {
  const cv = $("#bodyCanvas");
  const FOOD = { banana: [25, 4, "banana"], bread: [30, 8, "bread"], choc: [40, 2, "chocolate"], water: [0, 1, "water"] };
  const ACT = [{ n: "Resting", use: 0.7, k: 0 }, { n: "Walking", use: 3, k: 0.25 }, { n: "Running", use: 7, k: 0.25 }, { n: "Sprinting", use: 14, k: 0.25 }];
  let store, kin, heat, fat, eaten, queue, parts, phase, act, activeT, kinds, tip;
  function reset() { store = 0; kin = 0; heat = 0; fat = 0; eaten = 0; queue = []; parts = []; phase = 0; activeT = 0; kinds = kinds || new Set(); setTip("Eat chocolate and sprint: it releases energy fastest. Energy in always equals movement + heat + stored."); }
  function setTip(t) { $("#bodyTip").textContent = t; }
  act = 0; reset();
  $("#bodyAct").addEventListener("change", e => { act = +e.target.value; if (act === 0) setTip("At rest the body still uses a little energy, and all of it leaves as heat."); else setTip(`${T(ACT[act].n)}: ${T("about a quarter becomes movement and the rest leaves as heat, so the body is not 100% efficient.")}`); });
  $("#bodyEat").addEventListener("click", () => {
    const f = FOOD[$("#bodyFood").value]; kinds.add($("#bodyFood").value);
    if (f[0] === 0) { setTip("Water has no energy: it keeps you hydrated, but it is not a fuel."); shake($("#bodyEat")); return; }
    queue.push({ left: f[0], rate: f[0] / f[1] }); eaten += f[0]; popIt($("#bodyEat"));
    for (let i = 0; i < 8; i++) parts.push({ x: 90, y: 90, vx: rnd(10, 40), vy: rnd(10, 60), c: "#f3d36b", life: 1 });
    setTip(`${T("You ate")} ${T(f[2])}: ${T("its chemical energy is released over about")} ${f[1]} ${T("seconds.")} ${f[1] <= 2 ? T("That is quick-release energy.") : T("A steadier supply.")}`);
  });
  $("#bodyReset").addEventListener("click", reset);
  const bar = (id, tid, v, max, txt) => { $(id).style.width = clamp(v / max * 100, 0, 100) + "%"; $(tid).textContent = txt; };
  rafLoop(cv, (ctx, dt) => {
    // digestion -> store
    queue.forEach(q => { const take = Math.min(q.left, q.rate * dt); q.left -= take; store += take; });
    queue = queue.filter(q => q.left > 0.01);
    if (store > 100) { fat += store - 100; store = 100; }
    // use
    const A = ACT[act]; let used = Math.min(store, A.use * dt); store -= used;
    const k = A.k * used, h = used - k; kin += k; heat += h; if (act > 0 && used > 0) activeT += dt;
    if (act > 0 && used < A.use * dt - 1e-6) setTip("Your energy store is empty: eat something to keep moving!");
    phase += dt * (act === 0 ? 0 : 3 + act * 3.5) * (used > 0 || act === 0 ? 1 : 0.2);
    if (used > 0) { if (Math.random() < dt * 20 * A.use / 5) parts.push({ x: 330 + rnd(-15, 15), y: 200, vx: rnd(-20, 20), vy: rnd(-70, -30), c: "#ff8b4c", life: 1 }); if (k > 0 && Math.random() < dt * 20 * A.use / 8) parts.push({ x: 360, y: 260, vx: rnd(60, 120), vy: rnd(-10, 10), c: "#7dc6ff", life: 1 }); }
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.8; }); parts = parts.filter(p => p.life > 0);
    if (kinds.size >= 3 && activeT >= 15) award("body");
    const err = Math.abs(eaten - (store + kin + heat + fat + queue.reduce((a, q) => a + q.left, 0)));
    $("#bodyHud").textContent = `${T(A.n)}${err < 0.5 ? " · " + T("energy in = movement + heat + stored") : ""}`;
    bar("#mChem", "#tChem", store, 100, Math.round(store)); bar("#mKin", "#tKin", kin, 80, Math.round(kin)); bar("#mHeat", "#tHeat", heat, 300, Math.round(heat)); bar("#mFat", "#tFat", fat, 60, Math.round(fat));
    // draw
    ctx.clearRect(0, 0, 640, 480); const g = ctx.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, "#102a36"); g.addColorStop(1, "#08141a"); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 480);
    ctx.fillStyle = "#1c3a2c"; ctx.fillRect(0, 380, 640, 100); ctx.strokeStyle = "#2f5a44"; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const x = ((i * 70 - phase * 40) % 700 + 700) % 700 - 30; ctx.beginPath(); ctx.moveTo(x, 395); ctx.lineTo(x + 28, 395); ctx.stroke(); }
    // energy store (battery gauge)
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; rr(ctx, 30, 120, 70, 220, 10); ctx.stroke(); ctx.fillStyle = "#f3d36b"; const sh = store / 100 * 210; ctx.fillRect(34, 336 - sh, 62, sh);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif"; ctx.fillText(T("Chemical"), 30, 112); ctx.fillText(T("energy store"), 22, 360);
    // fat blob
    ctx.fillStyle = "#ffd9a8"; const fr = 8 + fat * 0.5; ctx.beginPath(); ctx.arc(555, 340, fr, 0, 6.28); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(T("Stored as fat"), 500, 400 - 0);
    // arrow from store to body
    ctx.strokeStyle = act > 0 && store > 0 ? "#f3d36b" : "#ffffff44"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(105, 230); ctx.lineTo(250, 230); ctx.stroke(); ctx.beginPath(); ctx.moveTo(250, 215); ctx.lineTo(268, 230); ctx.lineTo(250, 245); ctx.stroke();
    // runner
    const sw = Math.sin(phase) * (act === 0 ? 0 : 0.9), bob = act === 0 ? 0 : Math.abs(Math.sin(phase)) * 6, cx = 340, top = 150 - bob;
    ctx.strokeStyle = "#e8f4ee"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, top, 20, 0, 6.28); ctx.fillStyle = "#e8f4ee"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, top + 22); ctx.lineTo(cx, top + 105); ctx.stroke();
    const limb = (x, y, a, l) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l); ctx.stroke(); };
    limb(cx, top + 40, sw, 60); limb(cx, top + 40, -sw, 60); limb(cx, top + 105, -sw, 75); limb(cx, top + 105, sw, 75);
    ctx.fillStyle = "#ff8b4c"; ctx.font = "13px sans-serif"; ctx.fillText(act > 0 ? T("heat") : "", cx + 30, top - 10);
    parts.forEach(p => { ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 6.28); ctx.fill(); }); ctx.globalAlpha = 1;
    ctx.fillStyle = "#7dc6ff"; ctx.fillText(act > 0 ? T("movement") : "", 470, 235);
  });

  /* ---- 3D view: runner on a treadmill track, energy-store gauge, heat and movement particles, fat store ---- */
  (function () {
    const S = lab3d("#bodyStage", cv, [0, 1.0, 7.4], [0, 0.2, 0]); if (!S) return; const THREE = S.THREE, sc = S.scene;
    const X = x => (x - 320) * 0.01, Y = y => (300 - y) / 100;
    const track = new THREE.Mesh(new THREE.BoxGeometry(7, 0.1, 2.2), S.pm(0x1c3a2c, { roughness: 0.8 })); track.position.y = -1.6; track.receiveShadow = true; sc.add(track);
    const stripes = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.08), new THREE.MeshBasicMaterial({ color: 0x4f8f6f })); m.position.y = -1.54; sc.add(m); return m; });
    const skin = S.pm(0xe8f4ee, { clearcoat: 0.2 }), shirt = S.pm(0x3a8fd8);
    const run = new THREE.Group(); sc.add(run);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), skin); head.position.y = 1.55; head.castShadow = true; run.add(head);
    const torso = new THREE.Mesh(THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.2, 0.6, 6, 14) : new THREE.CylinderGeometry(0.2, 0.2, 0.9, 14), shirt); torso.position.y = 0.95; torso.castShadow = true; run.add(torso);
    const limb = (len, mat) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, len, 10), mat); m.position.y = -len / 2; m.castShadow = true; g.add(m); return g; };
    const aL = limb(0.7, skin), aR = limb(0.7, skin), lL = limb(0.9, S.pm(0x25324a)), lR = limb(0.9, S.pm(0x25324a));
    aL.position.set(0, 1.2, 0.25); aR.position.set(0, 1.2, -0.25); lL.position.set(0, 0.55, 0.12); lR.position.set(0, 0.55, -0.12); run.add(aL, aR, lL, lR); run.position.set(0.2, -1.55, 0);
    const gm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.3), S.glass); gm.position.set(X(65), Y(230), 0); sc.add(gm);
    const gf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1, 0.22), S.pm(0xf3d36b, { emissive: 0x7a5a00, emissiveIntensity: 0.4 })); sc.add(gf);
    const gl = labelSprite(THREE, L("Chemical energy store", "Almacén de energía química")); gl.position.set(X(65), Y(100), 0); gl.scale.set(1.8, 0.45, 1); sc.add(gl);
    const fatBlob = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), S.pm(0xffd9a8)); fatBlob.position.set(X(555), -1.2, 0); sc.add(fatBlob);
    const fl = labelSprite(THREE, T("Stored as fat")); fl.position.set(X(555), -1.95, 0.4); fl.scale.set(1.3, 0.33, 1); sc.add(fl);
    const pp = S.dots(120, 0.07, 0xffffff, { emissive: 0x333333 }); const cc = new THREE.Color();
    S.hook(t => {
      const A = ACT[act], sw = Math.sin(phase) * (act === 0 ? 0 : 0.9), bob = act === 0 ? 0 : Math.abs(Math.sin(phase)) * 0.06;
      run.position.y = -1.55 + bob; aL.rotation.z = sw; aR.rotation.z = -sw; lL.rotation.z = -sw; lR.rotation.z = sw; torso.rotation.z = act > 0 ? -0.1 : 0; run.rotation.y = 0;
      stripes.forEach((m, i) => { m.position.x = (((i * 0.6 - phase * 0.4) % 7.2) + 7.2) % 7.2 - 3.6; m.position.z = 0.9; });
      const h = Math.max(0.02, store / 100 * 2.1); gf.scale.y = h; gf.position.set(X(65), -0.85 + h / 2 - 0.05, 0);
            const n = Math.min(120, parts.length); parts.slice(0, n).forEach((p, i) => { _m4(S, pp, i, X(p.x), Y(p.y), Math.sin(i * 5) * 0.3, clamp(p.life, 0.1, 1)); pp.setColorAt(i, cc.set(p.c)); }); pp.count = n; pp.instanceMatrix.needsUpdate = true; if (pp.instanceColor) pp.instanceColor.needsUpdate = true;
      fatBlob.scale.setScalar(0.18 + Math.cbrt(fat) * 0.12);
    });
      })();
})();

/* ================================================================ LAB 2: POWER STATION */
(function () {
  const cv = $("#psCanvas");
  const SRC = {
    coal: { n: "Coal power station", co2: 100, ren: false, steps: [["Coal burns", "Combustion releases the chemical energy in the coal as heat. It also releases CO₂ and smoke.", "#6b5b4a"], ["Water becomes steam", "The heat boils water into high-pressure steam.", "#ff8b4c"], ["Steam turns the turbine", "Thermal energy becomes kinetic energy as the steam spins the blades.", "#7dc6ff"], ["Generator", "The spinning turbine drives the generator.", "#9aa8b5"], ["Electricity", "Electrical energy travels along cables to homes.", "#f3d36b"]] },
    gas: { n: "Natural gas power station", co2: 55, ren: false, steps: [["Gas burns", "Natural gas is burned for heat and releases CO₂ (less than coal).", "#4c8ff0"], ["Water becomes steam", "The heat boils water into steam.", "#ff8b4c"], ["Steam turns the turbine", "Steam spins the turbine blades.", "#7dc6ff"], ["Generator", "The turbine drives the generator.", "#9aa8b5"], ["Electricity", "Electricity is sent through the grid.", "#f3d36b"]] },
    bio: { n: "Biomass power station", co2: 25, ren: true, steps: [["Biomass burns", "Plants, wood or waste are burned. It is renewable but still releases CO₂.", "#4c9a52"], ["Water becomes steam", "The heat boils water into steam.", "#ff8b4c"], ["Steam turns the turbine", "Steam spins the turbine.", "#7dc6ff"], ["Generator", "The turbine drives the generator.", "#9aa8b5"], ["Electricity", "Electricity is produced.", "#f3d36b"]] },
    geo: { n: "Geothermal power station", co2: 3, ren: true, steps: [["Hot rocks", "Heat from inside the Earth warms water underground.", "#c43a52"], ["Water becomes steam", "The hot rocks turn water into steam. Nothing is burned.", "#ff8b4c"], ["Steam turns the turbine", "Steam spins the turbine.", "#7dc6ff"], ["Generator", "The turbine drives the generator.", "#9aa8b5"], ["Electricity", "Works day and night in any weather.", "#f3d36b"]] },
    wind: { n: "Wind farm", co2: 0, ren: true, steps: [["Moving air", "Wind has kinetic energy.", "#bfe0ff"], ["Blades turn the turbine", "The wind pushes the blades round. No fuel is burned.", "#7dc6ff"], ["Generator", "The turbine drives the generator.", "#9aa8b5"], ["Electricity", "Only works when the wind blows.", "#f3d36b"]] },
    hydro: { n: "Hydroelectric dam", co2: 0, ren: true, steps: [["Water behind a dam", "Stored water has gravitational potential energy.", "#4c8ff0"], ["Water flows down", "The falling water gains kinetic energy.", "#7dc6ff"], ["Turbine spins", "Moving water turns the turbine.", "#7dc6ff"], ["Generator", "The turbine drives the generator.", "#9aa8b5"], ["Electricity", "Reliable, but the dam can flood habitats.", "#f3d36b"]] },
    solar: { n: "Solar power plant", co2: 0, ren: true, steps: [["Sunlight", "Light energy from the Sun.", "#f3d36b"], ["Solar panel", "Panels turn light energy straight into electricity. No turbine and no burning.", "#2f6fd0"], ["Electricity", "Free energy, but not at night or on cloudy days.", "#f3d36b"]] }
  };
  const sel = $("#psSrc"); sel.innerHTML = Object.keys(SRC).map(k => `<option value="${k}">${T(SRC[k].n)}</option>`).join("");
  let key = "coal", lvl = 60, wx = "sun", hot = -1, seen = new Set(["coal"]), flow = 0, puffs = [];
  function weather() { return key === "solar" ? (wx === "sun" ? 1 : 0.2) : key === "wind" ? (wx === "sun" ? 1 : 0.15) : 1; }
  function chips() {
    const box = $("#psSteps"); box.innerHTML = "";
    SRC[key].steps.forEach((s, i) => { const b = el("button", i === hot ? "on" : "", `${i + 1}. ${T(s[0])}`); b.addEventListener("click", () => { hot = i; $("#psInfo").innerHTML = `<b>${T(s[0])}</b><p>${T(s[1])}</p>`; chips(); }); box.append(b); });
    $("#psHud").textContent = T(SRC[key].n) + (SRC[key].ren ? " (" + T("renewable") + ")" : " (" + T("non-renewable") + ")");
  }
  sel.addEventListener("change", () => { key = sel.value; hot = -1; seen.add(key); chips(); $("#psInfo").innerHTML = `<b>${T(SRC[key].n)}</b><p>${SRC[key].ren ? T("A renewable source.") : T("A non-renewable fossil fuel.")} ${T("Tap a step to learn what happens.")}</p>`; if (seen.size >= 7) award("power"); });
  $("#psLvl").addEventListener("input", e => { lvl = +e.target.value; $("#psLvlLbl").textContent = lvl + "%"; });
  $("#psWx").addEventListener("change", e => { wx = e.target.value; });
  chips();
  rafLoop(cv, (ctx, dt) => {
    const S = SRC[key], out = lvl * weather(), co = S.co2 * lvl / 100;
    flow += dt * (0.4 + out / 80);
    $("#mEl").style.width = out + "%"; $("#tEl").textContent = Math.round(out) + " MW"; $("#mCo").style.width = clamp(co, 0, 100) + "%"; $("#tCo").textContent = Math.round(co);
    if (co > 0 && Math.random() < dt * (3 + co / 8)) puffs.push({ x: 90 + rnd(-10, 10), y: 150, life: 1, r: rnd(8, 16) });
    puffs.forEach(p => { p.y -= dt * 40; p.x += dt * 10; p.life -= dt * 0.35; p.r += dt * 6; }); puffs = puffs.filter(p => p.life > 0);
    ctx.clearRect(0, 0, 640, 480); const g = ctx.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, wx === "sun" || key !== "solar" && key !== "wind" ? "#2a5a86" : "#3a4048"); g.addColorStop(1, "#0b1a24"); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 480);
    if (wx === "cloud") { ctx.fillStyle = "rgba(200,205,210,.5)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(80 + i * 150, 50 + (i % 2) * 14, 36, 0, 6.28); ctx.fill(); } } else { ctx.fillStyle = "#f3d36b"; ctx.beginPath(); ctx.arc(560, 60, 30, 0, 6.28); ctx.fill(); }
    puffs.forEach(p => { ctx.fillStyle = `rgba(90,90,90,${p.life * 0.5})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); });
    const n = S.steps.length, bw = Math.min(110, 600 / n - 16), gap = (640 - n * bw) / (n + 1), y0 = 230;
    S.steps.forEach((s, i) => {
      const x = gap + i * (bw + gap);
      if (i > 0) { const px = gap + (i - 1) * (bw + gap) + bw; ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, y0 + 40); ctx.lineTo(x, y0 + 40); ctx.stroke(); for (let k = 0; k < 3; k++) { const t = ((flow * 0.8 + k / 3 + i * .1) % 1); ctx.fillStyle = s[2]; ctx.beginPath(); ctx.arc(px + (x - px) * t, y0 + 40, 5, 0, 6.28); ctx.fill(); } }
      ctx.fillStyle = s[2]; ctx.globalAlpha = i === hot ? 1 : 0.85; rr(ctx, x, y0, bw, 80, 12); ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = i === hot ? 4 : 2; ctx.strokeStyle = i === hot ? "#fff" : "#ffffff66"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; const words = T(s[0]).split(" "); const lines = []; let cur = ""; words.forEach(w => { if ((cur + " " + w).trim().length > 11) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }); lines.push(cur);
      lines.forEach((l, k) => ctx.fillText(l, x + bw / 2, y0 + 36 - (lines.length - 1) * 8 + k * 16)); ctx.textAlign = "left";
      ctx.fillStyle = "#9bbdb0"; ctx.font = "11px sans-serif"; ctx.fillText(String(i + 1), x + 4, y0 - 6);
    });
    // pylon and glow at the end
    const ex = gap + (n - 1) * (bw + gap) + bw / 2; ctx.strokeStyle = "#e8f4ee"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex, y0 + 85); ctx.lineTo(ex - 22, 420); ctx.moveTo(ex, y0 + 85); ctx.lineTo(ex + 22, 420); ctx.moveTo(ex - 18, 380); ctx.lineTo(ex + 18, 380); ctx.stroke();
    ctx.fillStyle = `rgba(243,211,107,${0.2 + out / 160})`; ctx.beginPath(); ctx.arc(ex, y0 + 40, 56 + out / 5, 0, 6.28); ctx.fill();
    ctx.fillStyle = S.ren ? "#3fd9a0" : "#ff9d8d"; ctx.font = "bold 14px sans-serif"; ctx.fillText(S.ren ? T("RENEWABLE") : T("NON-RENEWABLE"), 20, 440);
    ctx.fillStyle = "#cfe4dc"; ctx.font = "12px sans-serif"; ctx.fillText(S.co2 > 0 ? T("Releases CO₂ when running") : T("No CO₂ when running"), 20, 460);
  });

  /* ---- 3D view: the energy chain as glowing blocks, flowing energy, smoke, pylon, sun or clouds ---- */
  (function () {
    const S = lab3d("#psStage", cv, [0, 1.6, 8.2], [0, 0.2, 0]); if (!S) return; const THREE = S.THREE, sc = S.scene;
    const X = x => (x - 320) * 0.0105, Y = y => (300 - y) / 100;
    const chain = new THREE.Group(); sc.add(chain); let lastKey = null, blocks = [], labs = [], links = [];
    const sunM = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), new THREE.MeshBasicMaterial({ color: 0xf3d36b })); sunM.position.set(X(560), 2.6, -1); sc.add(sunM);
    const clouds = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc8cdd2, roughness: 1 })); m.scale.set(1.6, 0.7, 0.8); m.position.set(X(80 + i * 150), 2.5 + (i % 2) * 0.2, -1); sc.add(m); return m; });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf3d36b, transparent: true, opacity: 0.3 })); sc.add(glow);
    const pylon = new THREE.Group(); [[-0.3, 0], [0.3, 0]].forEach(p => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), S.pm(0xe8f4ee)); l.position.set(p[0] * 0.8, -0.8, 0); l.rotation.z = p[0] * 0.4; pylon.add(l); }); sc.add(pylon);
    const smoke = S.dots(40, 0.25, 0x5a5a5a, { transparent: true, opacity: 0.45, roughness: 1 });
    const flowD = S.dots(30, 0.07, 0xffffff, { emissive: 0xffffff }); const cc = new THREE.Color();
    function build() {
      blocks.forEach(b => chain.remove(b)); labs.forEach(l => chain.remove(l)); links.forEach(l => chain.remove(l)); blocks = []; labs = []; links = [];
      const Sx = SRC[key], n = Sx.steps.length, bw = Math.min(110, 600 / n - 16), gap = (640 - n * bw) / (n + 1);
      Sx.steps.forEach((s, i) => { const cx = gap + i * (bw + gap) + bw / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(bw / 100, 0.8, 0.7), S.pm(new THREE.Color(s[2]), { roughness: 0.5, emissive: new THREE.Color(s[2]), emissiveIntensity: 0.12 })); b.position.set(X(cx), Y(270), 0); b.castShadow = true; chain.add(b); blocks.push(b);
        const l = labelSprite(THREE, String(i + 1)); l.scale.set(0.5, 0.25, 1); l.position.set(X(cx), Y(270) + 0.65, 0.3); chain.add(l); labs.push(l); });
      lastKey = key; S.cx = blocks.map(b => b.position.x);
      const last = blocks[blocks.length - 1]; pylon.position.set(last.position.x, Y(270) - 0.4, 0); glow.position.set(last.position.x, Y(270), 0);
    }
    S.hook(t => {
      if (lastKey !== key) build();
      const Sx = SRC[key], out = lvl * weather(), co = Sx.co2 * lvl / 100;
      blocks.forEach((b, i) => { b.material.emissiveIntensity = i === hot ? 0.9 : 0.12 + Math.sin(t * 2 + i) * 0.04; b.scale.y = i === hot ? 1.12 : 1; });
      glow.scale.setScalar(0.9 + out / 80); glow.material.opacity = 0.15 + out / 300;
      sunM.visible = wx === "sun"; clouds.forEach(c => c.visible = wx === "cloud");
      const n = Math.min(40, puffs.length); puffs.slice(0, n).forEach((p, i) => _m4(S, smoke, i, X(p.x) + 0.3, Y(p.y) + 0.4, 0, 0.3 + p.r * 0.06)); smoke.count = n; smoke.instanceMatrix.needsUpdate = true;
      let k = 0; for (let i = 1; i < blocks.length; i++) for (let q = 0; q < 3; q++) { const u = ((flow * 0.8 + q / 3 + i * 0.1) % 1); const x0 = S.cx[i - 1] + 0.45, x1 = S.cx[i] - 0.45; _m4(S, flowD, k, x0 + (x1 - x0) * u, Y(270) + 0.1, 0.3); flowD.setColorAt(k, cc.set(Sx.steps[i][2])); k++; }
      flowD.count = k; flowD.instanceMatrix.needsUpdate = true; if (flowD.instanceColor) flowD.instanceColor.needsUpdate = true;
    });
  })();
})();

/* ================================================================ LAB 3: SITE PLANNER */
(function () {
  const SRC = ["solar", "wind", "hydro", "geo", "bio"], SN = { solar: "Solar", wind: "Wind", hydro: "Hydroelectric", geo: "Geothermal", bio: "Biomass" };
  const LOC = [
    { n: "Windy flat plain", d: "Open farmland, strong steady winds, no big rivers.", s: { wind: 90, solar: 55, hydro: 15, geo: 10, bio: 40 }, why: "Open land and strong wind make wind turbines the best choice." },
    { n: "Sunny desert", d: "Hot, cloudless days, almost no rain or wind.", s: { solar: 95, wind: 40, hydro: 5, geo: 15, bio: 5 }, why: "Strong, frequent sunshine suits solar panels." },
    { n: "Rainy mountain valley", d: "Plenty of rain and fast-flowing rivers.", s: { hydro: 92, wind: 45, solar: 30, geo: 10, bio: 50 }, why: "Lots of flowing water makes hydroelectric the best choice." },
    { n: "Volcanic island", d: "Hot springs and hot rocks close to the surface.", s: { geo: 95, wind: 55, solar: 50, hydro: 25, bio: 30 }, why: "Heat near the surface means geothermal works all day and night." },
    { n: "Farmland with crop waste", d: "Lots of crops and agricultural waste, moderate wind.", s: { bio: 85, wind: 70, solar: 55, hydro: 20, geo: 10 }, why: "Plenty of plant waste to burn makes biomass a good fit, though it still releases CO₂." },
    { n: "Cloudy northern coast", d: "Cloudy, long dark winters, strong sea winds.", s: { wind: 85, hydro: 60, solar: 25, geo: 15, bio: 55 }, why: "Little sunshine but strong winds: wind power works best." }
  ];
  let li = -1, picked = null, right = 0, tries = 0, prog = 0, anim = null;
  const locs = $("#spLocs"), pick = $("#spPick"), bars = $("#spBars"), cv = $("#spChart");
  LOC.forEach((l, i) => { const b = el("button", "sp__loc", `<b>${T(l.n)}</b>${T(l.d)}`); b.addEventListener("click", () => choose(i)); locs.append(b); });
  SRC.forEach(s => { const b = el("button", "btn btn--ghost", T(SN[s])); b.dataset.s = s; b.addEventListener("click", () => answer(s, b)); pick.append(b); });
  function choose(i) {
    li = i; picked = null; prog = 0; $$(".sp__loc", locs).forEach((b, k) => b.classList.toggle("on", k === i)); bars.innerHTML = ""; $$("button", pick).forEach(b => b.disabled = false);
    $("#spInfo").innerHTML = `<b>${T(LOC[i].n)}</b><p>${T(LOC[i].d)} ${T("Which source would you build here?")}</p>`;
  }
  function answer(s, b) {
    if (li < 0) { $("#spInfo").innerHTML = `<b>${T("Pick a place first")}</b><p>${T("Tap a place on the left.")}</p>`; shake(b); return; }
    if (picked) return; picked = s; const L = LOC[li]; const best = SRC.reduce((a, k) => L.s[k] > L.s[a] ? k : a, SRC[0]);
    tries++; if (s === best) { right++; popIt(b); } else shake(b);
    $$("button", pick).forEach(x => x.disabled = true);
    bars.innerHTML = SRC.map(k => `<div class="sp__bar ${k === best ? "best" : ""}"><span>${T(SN[k])}</span><i><u data-v="${L.s[k]}"></u></i><b>${L.s[k]}</b></div>`).join("");
    requestAnimationFrame(() => $$(".sp__bar u", bars).forEach(u => u.style.width = u.dataset.v + "%"));
    $("#spInfo").innerHTML = `<b>${s === best ? T("Best choice!") : T("Not the best here.")}</b><p>${T(L.why)}</p>`;
    $("#spScore").textContent = `${T("Best choices found:")} ${right} ${T("of")} ${tries}`; if (right >= 4) award("site");
    prog = 0;
  }
  function out(src, h, L) {
    const base = L.s[src], hr = h % 24;
    if (src === "solar") return Math.max(0, Math.sin(Math.PI * (hr - 6) / 12)) * base * (L.n.startsWith("Cloudy") ? 0.8 : 1);
    if (src === "wind") return base * (0.65 + 0.35 * Math.sin(hr * 0.9 + L.n.length));
    return base;
  }
  rafLoop(cv, (ctx, dt) => {
    ctx.clearRect(0, 0, 640, 300); ctx.fillStyle = "#0a1b15"; ctx.fillRect(0, 0, 640, 300);
    ctx.strokeStyle = "#ffffff22"; ctx.lineWidth = 1; for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(40, 30 + i * 55); ctx.lineTo(620, 30 + i * 55); ctx.stroke(); }
    ctx.fillStyle = "#a9c9bc"; ctx.font = "12px sans-serif"; [0, 6, 12, 18, 24].forEach(h => ctx.fillText(h + ":00", 40 + h / 24 * 560 - 12, 292)); ctx.fillText(T("Output over 24 hours"), 44, 20);
    if (li < 0 || !picked) { ctx.fillStyle = "#cfe4dc"; ctx.font = "14px sans-serif"; ctx.fillText(T("Choose a source to see its output over a day."), 150, 150); return; }
    prog = Math.min(1, prog + dt * 0.5); const L = LOC[li];
    ctx.strokeStyle = "#3fd9a0"; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 96 * prog; i++) { const h = i / 4, x = 40 + h / 24 * 580, y = 250 - out(picked, h, L) * 2.2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.fillStyle = "#f3d36b"; ctx.fillText(T(SN[picked]) + ": " + (picked === "solar" ? T("no output at night") : picked === "wind" ? T("changes with the wind") : T("steady all day")), 300, 20);
  });
  /* 3D site: the chosen place as a little landscape, the chosen source built on it, a day passing as the chart draws */
  (function () {
    const host = $("#spStage"); if (!host) return;
    const S = make3D(host, { cam: [0, 5.5, 11], target: [0, 0.4, 0], auto: 0.08, real: true, hint: "Drag sideways to turn it" });
    if (!S) { host.remove(); return; }
    const THREE = S.THREE, sc = S.scene, M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c).convertSRGBToLinear(), roughness: 0.85, envMapIntensity: 0.15 }, o));
    const BIOME = [ // ground, sky, extras
      { g: 0x7fae4a, sky: 0x9fd0f5 }, { g: 0xe2c27a, sky: 0xbfe2ff }, { g: 0x4f8a3c, sky: 0x8fa9bb },
      { g: 0x4a3a34, sky: 0xa6b9c9 }, { g: 0x9bb84e, sky: 0xa9d6f2 }, { g: 0x6f8a6a, sky: 0x8e9aa6 }];
    if (sc.fog) { sc.fog.near = 18; sc.fog.far = 45; } sc.traverse(o => { if (o.isHemisphereLight || o.isAmbientLight) o.intensity *= 0.45; });
    const geo = new THREE.PlaneGeometry(22, 22, 72, 72); geo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(geo, M(0x7fae4a)); ground.receiveShadow = true; sc.add(ground);
    const base0 = geo.attributes.position.array.slice();
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(22, 7).rotateX(-Math.PI / 2), M(0x2f78b8, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 })); sea.position.set(0, -0.05, 6.5); sc.add(sea);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 22).rotateX(-Math.PI / 2), M(0x3d8fd6, { roughness: 0.1, metalness: 0.2 })); river.position.y = 0.06; sc.add(river);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a })); sc.add(sun);
    const dirL = sc.children.find(o => o.isDirectionalLight);
    const extras = new THREE.Group(); sc.add(extras);
    const site = new THREE.Group(); sc.add(site);
    let spin = [], puffs = [];
    function shapeLand(i) {
      const p = geo.attributes.position.array;
      for (let k = 0; k < p.length; k += 3) { const x = base0[k], z = base0[k + 2]; let y = 0;
        if (i === 1) y = 0.25 * Math.sin(x * 0.9) * Math.cos(z * 0.7);
        if (i === 2) y = Math.max(0, Math.abs(x) - 1.2) * 0.75 + 0.1 * Math.sin(z * 2);
        if (i === 3) { const r = Math.hypot(x, z + 1); y = Math.max(0, 2.6 - r * 0.7) - (r < 0.8 ? 0.6 : 0); }
        if (i === 5) y = z > 2.2 ? -0.4 : 0.15 * Math.sin(x + z);
        p[k + 1] = y; }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      ground.material.color.set(BIOME[i].g).convertSRGBToLinear(); S.scene.background = new THREE.Color(BIOME[i].sky);
      sea.visible = i === 5 || i === 3; river.visible = i === 2;
      extras.clear();
      if (i === 1) for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.7, 8), M(0x3f8a3a)); c.position.set(rnd(-5, 5), 0.35, rnd(-5, 2)); c.castShadow = true; extras.add(c); }
      if (i === 0 || i === 4) for (let k = 0; k < 7; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.9), M(i === 4 ? 0xd9b64a : 0x8fbf5a)); t.position.set(rnd(-5, 5), 0.03, rnd(-5, 3)); extras.add(t); }
      if (i === 2 || i === 4) for (let k = 0; k < 8; k++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 8), M(0x2f6b34)); const x = rnd(-5.5, 5.5); tr.position.set(x, 0.55 + (i === 2 ? Math.max(0, Math.abs(x) - 1.2) * 0.75 : 0), rnd(-5, 4)); tr.castShadow = true; extras.add(tr); }
      if (i === 5) for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.5, 0.9), 10, 8), M(0xdfe5ea, { transparent: true, opacity: 0.85 })); c.position.set(rnd(-6, 6), rnd(4, 5), rnd(-5, 2)); extras.add(c); }
    }
    function build(src) {
      site.clear(); spin = []; puffs = []; if (!src) return;
      if (src === "solar") for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.6), M(0x1d3c7a, { roughness: 0.2, metalness: 0.6 })); p.position.set(-1.5 + c * 1, 0.45, -1 + r * 0.8); p.rotation.x = -0.5; p.castShadow = true; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4), M(0x999999)); leg.position.set(p.position.x, 0.2, p.position.z); site.add(p, leg); }
      if (src === "wind") for (let k = 0; k < 3; k++) { const x = -2 + k * 2, mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3, 10), M(0xf2f2f2)); mast.position.set(x, 1.5, -1 + k * 0.4); mast.castShadow = true; const hub = new THREE.Group(); hub.position.set(x, 3, -0.85 + k * 0.4); for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.3, 0.03), M(0xffffff)); bl.position.y = 0.65; const arm = new THREE.Group(); arm.rotation.z = b * Math.PI * 2 / 3; arm.add(bl); hub.add(arm); } site.add(mast, hub); spin.push(hub); }
      if (src === "hydro") { const dam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.5), M(0xb8b2a6)); dam.position.set(0, 0.65, -1); dam.castShadow = true; const lake = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 3), M(0x2f78b8, { roughness: 0.1, transparent: true, opacity: 0.85 })); lake.position.set(0, 0.55, -2.8); site.add(dam, lake); for (let k = 0; k < 14; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), M(0xbfe6ff)); d.userData.f = k / 14; site.add(d); puffs.push(d); } }
      if (src === "geo") { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1), M(0xd0d4d8)); b.position.set(1.6, 0.4, 1); const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 8), M(0x888888)); pipe.rotation.z = Math.PI / 2; pipe.position.set(0.6, 0.2, 1); site.add(b, pipe); for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), M(0xffffff, { transparent: true, opacity: 0.6 })); s.userData.f = k / 10; s.userData.x = 1.4; site.add(s); puffs.push(s); } }
      if (src === "bio") { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.1), M(0x9a6a44)); b.position.set(0, 0.5, 0); const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.6, 10), M(0x7a7a7a)); ch.position.set(0.5, 1.6, 0); const pile = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.6, 10), M(0xc9a24a)); pile.position.set(-1.6, 0.3, 0.6); site.add(b, ch, pile); for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), M(0x777777, { transparent: true, opacity: 0.55 })); s.userData.f = k / 10; s.userData.x = 0.5; site.add(s); puffs.push(s); } }
      site.traverse(o => { if (o.isMesh) o.castShadow = true; });
      if (!reduced()) { site.scale.setScalar(0.01); site.userData.grow = 1; }
    }
    let shownLi = -2, shownSrc = null;
    const orig = S.renderer.render.bind(S.renderer);
    S.renderer.render = (a, b) => {
      const t = performance.now() / 1000;
      if (li !== shownLi) { shownLi = li; if (li >= 0) shapeLand(li); }
      if (picked !== shownSrc) { shownSrc = picked; build(picked); }
      if (site.userData.grow) { const s = Math.min(1, site.scale.x + 0.06); site.scale.setScalar(s); if (s >= 1) site.userData.grow = 0; }
      const hr = picked ? (prog * 24) : 12 + Math.sin(t * 0.2) * 2, ang = Math.PI * (hr - 6) / 12, day = Math.max(0, Math.sin(ang));
      sun.position.set(Math.cos(ang) * -7, Math.sin(ang) * 6, -3); sun.visible = day > 0;
      if (dirL) { dirL.position.copy(sun.position).setY(Math.max(0.5, sun.position.y)); dirL.intensity = 0.15 + day * 1.1; }
      if (li >= 0) S.scene.background.set(BIOME[li].sky).multiplyScalar(0.25 + 0.75 * day);
      const wind = li >= 0 ? LOC[li].s.wind / 100 : 0.5;
      spin.forEach(h => { if (!reduced()) h.rotation.z -= 0.02 + wind * 0.08; });
      puffs.forEach(p => { const f = (p.userData.f + t * 0.25) % 1; if (picked === "hydro") p.position.set(rnd(-0.8, 0.8), 1.2 - f * 1.2, -0.7 + f * 0.6); else { p.position.set(p.userData.x + Math.sin(f * 6) * 0.15, 1 + f * 2.5, 1 - (picked === "bio" ? 1 : 0)); p.scale.setScalar(0.5 + f); p.material.opacity = 0.6 * (1 - f); } });
      orig(a, b);
    };
  })();
})();

/* ================================================================ LAB 4: FOSSIL FUEL TIME MACHINE */
(function () {
  const cv = $("#ffCanvas"); let ffLast = "", kind = "plants", yr = 0, play = false, burnT = 0, co = 0, burned = false, best = { plants: 0, sea: 0 }, flame = [];
  const setY = v => { yr = clamp(v, 0, 300); $("#ffYr").value = yr; $("#ffYrLbl").textContent = Math.round(yr) + " " + T("million years"); best[kind] = Math.max(best[kind], yr); };
  $("#ffYr").addEventListener("input", e => { play = false; $("#ffPlay").textContent = "Fast forward"; setY(+e.target.value); });
  $$("#ffTabs button").forEach(b => b.addEventListener("click", () => { kind = b.dataset.k; $$("#ffTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); co = 0; burned = false; setY(0); }));
  $("#ffPlay").addEventListener("click", () => { play = !play; $("#ffPlay").textContent = play ? "Pause" : "Fast forward"; });
  $("#ffReset").addEventListener("click", () => { play = false; co = 0; burned = false; setY(0); $("#ffPlay").textContent = "Fast forward"; });
  $("#ffBurn").addEventListener("click", () => {
    if (yr < 100) { $("#ffInfo").innerHTML = `<b>${T("Not a fuel yet")}</b><p>${T("It has only been buried for")} ${Math.round(yr)} ${T("million years. Fast forward to turn it into a fuel first.")}</p>`; shake($("#ffBurn")); return; }
    burnT = 3; burned = true; ffLast = ""; co += Math.round(yr / 3);
    $("#ffInfo").innerHTML = `<b>${T("Combustion!")}</b><p>${T("The stored chemical energy is released as heat and light, and")} ${Math.round(yr / 3)} ${T("units of carbon dioxide go into the air. It took about")} ${Math.round(yr)} ${T("million years to form but only minutes to burn: that is why it is non-renewable.")}</p>`;
    if (best.plants >= 200 && best.sea >= 200 && burned) award("time");
  });
  function stage() {
    if (kind === "plants") return yr < 40 ? ["Peat", "Dead swamp plants pile up and are covered by mud."] : yr < 120 ? ["Brown coal", "Pressure and heat squeeze the water out of the plants."] : yr < 200 ? ["Coal", "Millions of years of pressure make hard, black coal."] : ["Hard coal (rich in energy)", "Coal is mostly carbon and stores lots of chemical energy."];
    return yr < 40 ? ["Dead sea creatures", "Tiny sea creatures sink and are buried in mud on the sea floor."] : yr < 120 ? ["Organic mud", "Layers of sand and mud press down and warm them."] : yr < 220 ? ["Oil", "Heat and pressure turn the remains into liquid oil."] : ["Oil and natural gas", "Under more pressure, deeper down, gas forms above the oil."];
  }
  rafLoop(cv, (ctx, dt) => {
    if (play) { setY(yr + dt * 30); if (yr >= 300) { play = false; $("#ffPlay").textContent = "Fast forward"; } }
    const [nm, desc] = stage(); const press = yr / 3, energy = clamp((yr - 20) / 1.8, 0, 100);
    if (!burnT || burnT <= 0) { if (yr > 0 && ffLast !== nm) { ffLast = nm; $("#ffInfo").innerHTML = `<b>${T(nm)}</b><p>${T(desc)}</p>`; } }
    $("#ffHud").textContent = `${Math.round(yr)} ${T("million years")}: ${T(nm)}`; $("#mPress").style.width = press + "%"; $("#tPress").textContent = Math.round(press) + "%"; $("#mStore").style.width = energy + "%"; $("#tStore").textContent = Math.round(energy) + "%"; $("#mFCo").style.width = clamp(co / 1.0, 0, 100) + "%"; $("#tFCo").textContent = co;
    ctx.clearRect(0, 0, 640, 480);
    const sky = ctx.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, "#2a5a86"); sky.addColorStop(1, "#7fb4d6"); ctx.fillStyle = sky; ctx.fillRect(0, 0, 640, 120);
    // surface scene
    if (kind === "plants") { ctx.fillStyle = "#3b6b3a"; ctx.fillRect(0, 100, 640, 30); for (let i = 0; i < 14; i++) { const x = 20 + i * 46, h = 30 + (i * 17) % 30; ctx.strokeStyle = "#2f8f3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, 110); ctx.quadraticCurveTo(x - 10, 110 - h, x + 12, 110 - h - 8); ctx.stroke(); } }
    else { ctx.fillStyle = "#1c5f8a"; ctx.fillRect(0, 100, 640, 40); ctx.fillStyle = "#cfe9f5"; for (let i = 0; i < 8; i++) { const x = (i * 83 + performance.now() / 40) % 700 - 30; ctx.beginPath(); ctx.ellipse(x, 120 + (i % 3) * 8, 14, 5, 0, 0, 6.28); ctx.fill(); } }
    // sediment layers growing with time
    const layers = Math.floor(yr / 20), top = 135, base = 440, band = (base - top) / 15;
    const cols = ["#b99a6b", "#a58257", "#8d6b45", "#7a5c3a", "#6d5232"];
    for (let i = 0; i < Math.min(layers, 12); i++) { ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(0, top + i * band, 640, band + 1); }
    // remains layer
    const ry = top + Math.min(layers, 12) * band, rh = 30 + Math.min(40, yr / 6);
    let rc; if (kind === "plants") rc = yr < 40 ? "#5b7a2e" : yr < 120 ? "#6a4a2a" : yr < 200 ? "#2c2420" : "#111"; else rc = yr < 40 ? "#d98a8a" : yr < 120 ? "#5a3f46" : "#b7791f";
    ctx.fillStyle = rc; ctx.fillRect(0, ry, 640, rh);
    if (kind === "sea" && yr >= 220) { ctx.fillStyle = "rgba(220,240,255,.8)"; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(40 + i * 44, ry - 10 - (i % 3) * 8 + Math.sin(performance.now() / 400 + i) * 3, 6, 0, 6.28); ctx.fill(); } ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif"; ctx.fillText(T("natural gas"), 270, ry - 28); }
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif"; ctx.fillText(T(nm), 16, Math.min(ry + rh / 2 + 5, 470));
    // pressure arrows
    ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const x = 70 + i * 120, a = Math.min(1, press / 50) * 24; if (a > 4) { ctx.beginPath(); ctx.moveTo(x, ry - a - 18); ctx.lineTo(x, ry - 6); ctx.lineTo(x - 6, ry - 14); ctx.moveTo(x, ry - 6); ctx.lineTo(x + 6, ry - 14); ctx.stroke(); } }
    // burning
    if (burnT > 0) { burnT -= dt; for (let i = 0; i < 3; i++) flame.push({ x: 320 + rnd(-40, 40), y: 120, vx: rnd(-20, 20), vy: rnd(-80, -40), t: 1, c: Math.random() < 0.6 ? "#ff8b4c" : "#6b6b6b" }); }
    flame.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.t -= dt * 0.6; ctx.globalAlpha = clamp(f.t, 0, 1); ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.c === "#6b6b6b" ? 12 : 7, 0, 6.28); ctx.fill(); }); ctx.globalAlpha = 1; flame = flame.filter(f => f.t > 0);
    if (burnT > 0) { ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif"; ctx.fillText(T("CO₂ + heat + light"), 250, 70); }
  });

  /* ---- 3D view: surface scene, sediment layers building up, remains changing, pressure arrows, burning ---- */
  (function () {
    const S = lab3d("#ffStage", cv, [0, 0.6, 8.4], [0, 0, 0]); if (!S) return; const THREE = S.THREE, sc = S.scene;
    const Y = y => (300 - y) / 100;
    const cols = [0xb99a6b, 0xa58257, 0x8d6b45, 0x7a5c3a, 0x6d5232];
    const layers = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 2.4), S.pm(cols[i % 5], { roughness: 0.95, clearcoat: 0 })); m.castShadow = m.receiveShadow = true; m.visible = false; sc.add(m); return m; });
    const rem = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 2.4), S.pm(0x5b7a2e, { roughness: 0.9, clearcoat: 0 })); sc.add(rem);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 2.4), S.pm(0x3b6b3a, { roughness: 1, clearcoat: 0 })); ground.position.y = Y(115); sc.add(ground);
    const wat = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 2.4), S.pm(0x1c5f8a, { transparent: true, opacity: 0.8 })); wat.position.y = Y(120); sc.add(wat);
    const plants = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6 + (i % 3) * 0.2, 6), S.pm(0x2f8f3a)); m.position.set(-2.8 + i * 0.5, Y(100) + 0.4, Math.sin(i * 3) * 0.7); sc.add(m); return m; });
    const fish = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), S.pm(0xcfe9f5)); m.scale.set(1.6, 0.6, 0.6); sc.add(m); return m; });
    const arrows = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.rotation.x = Math.PI; sc.add(m); return m; });
    const fp = S.dots(80, 0.12, 0xff8b4c, { emissive: 0x552200 }); const cc = new THREE.Color();
    const lbl = labelSprite(THREE, T("Peat")); lbl.scale.set(1.8, 0.45, 1); sc.add(lbl); let lastNm = "";
    S.hook(t => {
      const [nm] = stage(); const lc = Math.floor(yr / 20), band = 0.203; const nL = Math.min(lc, 12);
      layers.forEach((m, i) => { m.visible = i < nL; m.position.y = Y(135) - band * (i + 0.5); m.scale.y = 1; });
      const ry = Y(135) - nL * band, rh = (30 + Math.min(40, yr / 6)) / 100; rem.scale.y = rh / 0.5; rem.position.y = ry - rh / 2 - 0.0;
      let rc; if (kind === "plants") rc = yr < 40 ? 0x5b7a2e : yr < 120 ? 0x6a4a2a : yr < 200 ? 0x2c2420 : 0x111111; else rc = yr < 40 ? 0xd98a8a : yr < 120 ? 0x5a3f46 : 0xb7791f; rem.material.color.set(rc);
      ground.visible = kind === "plants"; plants.forEach(p => p.visible = kind === "plants"); wat.visible = kind !== "plants"; fish.forEach((f, i) => { f.visible = kind !== "plants"; f.position.set(((i * 0.9 + t * 0.4) % 6.4) - 3.2, Y(120) + 0.1 + Math.sin(t + i) * 0.1, Math.sin(i * 2) * 0.6); });
      const press = yr / 3, a = Math.min(1, press / 50); arrows.forEach((m, i) => { m.visible = a * 24 > 4; m.position.set(-2.4 + i * 1.2, ry + 0.3 + a * 0.3 + Math.sin(t * 3 + i) * 0.05, 0.9); m.scale.setScalar(0.5 + a); });
      const n = Math.min(80, flame.length); flame.slice(0, n).forEach((f, i) => { _m4(S, fp, i, (f.x - 320) * 0.01, Y(f.y), 0.3, clamp(f.t, 0.2, 1) * (f.c === "#6b6b6b" ? 1.8 : 1)); fp.setColorAt(i, cc.set(f.c)); }); fp.count = n; fp.instanceMatrix.needsUpdate = true; if (fp.instanceColor) fp.instanceColor.needsUpdate = true;
      lbl.position.set(-2.2, Math.min(ry - rh / 2, Y(135)) , 1.3);
    });
  })();
  setY(0);
})();


/* ================================================================ 3D ENERGY ISLAND */
buildIsland({ award, T });

/* ================================================================ PRACTICE EXAM */
initQuiz({ BANK, labels: ["Energy and you", "Fuels", "Renewable resources"], first: 7, award, P });

/* ================================================================ REAL-PHOTO LABELLING */
const SETS = {
    wind: { name: "Wind farm", img: "photos/wind.jpg", alt: "Wind turbines standing over green farmland", tasks: [
      ["Tap a wind turbine.", .525, .55, "Wind turbine", "Moving air spins the blades, which drive a generator. It releases no CO₂ while running."],
      ["Tap the crop field. Land under wind turbines can still be farmed.", .30, .90, "Farmland", "Wind farms can share land with crops, but they only work when the wind blows."]] },
    hydro: { name: "Hydroelectric dam", img: "photos/hydro.jpg", alt: "A huge hydroelectric dam holding back a river", tasks: [
      ["Tap the dam wall.", .617, .52, "Dam wall", "The dam holds back water, which stores gravitational potential energy."],
      ["Tap the reservoir (the water stored behind the dam).", .87, .27, "Reservoir", "Building a reservoir floods land, which can harm habitats."]] },
    solar: { name: "Solar farm", img: "photos/solar.jpg", alt: "A long row of solar panels in dry open land", tasks: [
      ["Tap a row of solar panels.", .45, .52, "Solar panels", "Solar panels turn sunlight directly into electricity, but not at night or in cloud."],
      ["Tap the bare ground. Solar farms need lots of flat, sunny land.", .20, .80, "Open land", "Sunny, open places such as deserts are good locations for solar farms."]] },
    geo: { name: "Geothermal plant", img: "photos/geo.jpg", alt: "A geothermal power plant with white steam rising across a volcanic landscape", tasks: [
      ["Tap the plume of steam.", .32, .40, "Steam", "Heat from inside the Earth makes steam that turns turbines, day and night."],
      ["Tap the power station buildings with red roofs.", .86, .58, "Power station", "Geothermal only works where hot rocks are close to the surface."]] }
  };
initHotspots(SETS, "wind", award);

/* ================================================================ BONUS GAME + PHOTO CREDITS + BOOKLET + TRANSLATION */
$("#bonusPlay").addEventListener("click", () => { mountGrid($("#bonusHost"), { onFinish: r => { if (r.score > 0) award("bonus"); } }); $("#bonusHost").scrollIntoView({ block: "center" }); });
loadCredits($("#credits"));
wireBooklet("Exam-2-Revision-Booklet");
P.render();
translateDom();
observeDom();

/* ---- Bonus round 2: Mystery Game from the shared game kit ---- */
{
  const es = isES(); const Q = (a, b) => es ? b : a;
  $("#bonusHost").after(mysteryCard({ lang: es ? "es" : "en", unlock: false, onFinish: r => { if (r && r.score > 0) award("bonus"); }, questions: [
    { q: Q("Which of these is a renewable energy resource?", "¿Cuál de estos es un recurso energético renovable?"), options: [Q("Wind", "Viento"), Q("Coal", "Carbón"), Q("Natural gas", "Gas natural")], answer: 0, hook: Q("Wind will not run out.", "El viento no se agota.") },
    { q: Q("Which of these is a fossil fuel?", "¿Cuál de estos es un combustible fósil?"), options: [Q("Coal", "Carbón"), Q("Solar", "Solar"), Q("Hydroelectric", "Hidroeléctrica")], answer: 0, hook: Q("Fossil fuels took millions of years to form.", "Los combustibles fósiles tardaron millones de años en formarse.") },
    { q: Q("Burning fossil fuels mainly releases which gas that adds to global warming?", "Quemar combustibles fósiles libera sobre todo qué gas que contribuye al calentamiento global?"), options: [Q("Carbon dioxide", "Dióxido de carbono"), Q("Oxygen", "Oxígeno"), Q("Nitrogen", "Nitrógeno")], answer: 0, hook: Q("CO2 traps heat in the air.", "El CO2 retiene el calor en el aire.") },
    { q: Q("Which resource uses moving water to make electricity?", "¿Qué recurso usa agua en movimiento para producir electricidad?"), options: [Q("Hydroelectric", "Hidroeléctrica"), Q("Geothermal", "Geotérmica"), Q("Biomass", "Biomasa")], answer: 0, hook: Q("Water turns the turbines.", "El agua mueve las turbinas.") }
  ] }));
}
