/* Greenhouse Shift: a fair test of light hours on bean seedlings, in a walk-in glasshouse.
   All game state lives in api.state and runs on setInterval; the 3D layer only reads it. */
import { L, T, C, loadThree, makeStage, hud, h, button, row, sfx, rng, std, mesh, tag, canvasTex, noiseTex, glowSprite, reduced, clamp, lerp } from "../../../../../../engine/lab-kit.js?v=1";
import { makeAthlete } from "../../../../../../engine/lab-world.js?v=1";

const IDS = { A: ["A1", "A2", "A3", "A4", "A5", "A6"], B: ["B1", "B2", "B3", "B4", "B5", "B6"] };
/* fixed simulated open-leaf counts after 7 days (the model, never a claim about a real variety) */
const COUNTS = { 6: [3, 2, 3, 4, 3, 3], 12: [4, 4, 3, 5, 4, 4] };
const BENCH_X = { A: -1.75, B: 1.75 };
const SLOT = i => [(i % 2 ? .42 : -.42), (Math.floor(i / 2) - 1) * .95 - .3];
const WATERS = [["less", () => L("Less (10 mL)", "Menos (10 mL)")], ["same", () => L("Medium (20 mL)", "Media (20 mL)")], ["more", () => L("More (30 mL)", "Más (30 mL)")]];
const ML = { less: 10, same: 20, more: 30 };
const mark = k => k === "A" ? "●" : "■";
const benchName = k => L("Bench ", "Mesa ") + k + " " + mark(k);
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

const REASONS = [
  ["food", () => L("Plants use light to make the food they grow with", "Las plantas usan la luz para fabricar el alimento con el que crecen")],
  ["heat", () => L("Plants only grow when a lamp makes the air hot", "Las plantas solo crecen cuando una lámpara calienta el aire")],
  ["rest", () => L("Plants need long dark nights to grow any leaves", "Las plantas necesitan noches largas para tener hojas")],
];
const CLAIMS = [
  ["avg", () => L("12 h plants had more open leaves on average, though some counts overlap", "Las plantas de 12 h tuvieron más hojas abiertas de media, aunque algunos valores coinciden")],
  ["prove", () => L("This proves that every kind of bean always grows best with 12 hours of light", "Esto demuestra que toda judía siempre crece mejor con 12 horas de luz")],
  ["none", () => L("Light made no difference at all, because some plants had the same count", "La luz no influyó nada, porque algunas plantas tenían el mismo número")],
];

const CSS = `
.gh .lk-msg:empty{display:none}
.gh .lk{overflow:clip}
.gh .lk-view{height:clamp(340px,66vh,640px)}
@media (min-width:900px){.gh .lk{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(19rem,1fr);align-items:start}.gh .lk-top,.gh .lk-banner{grid-column:1/-1}.gh .lk-view{position:sticky;top:70px}.gh .lk-dock{align-content:start;max-height:640px;overflow:auto}}
@media (max-width:899px){.gh .lk-view{position:sticky;top:60px;height:46vh;z-index:5}}
.gh-cams{position:absolute;left:8px;bottom:64px;display:flex;gap:6px;z-index:3;flex-wrap:wrap}
.gh-cams .lk-btn{min-height:36px;font-size:.74rem;background:rgba(8,12,24,.82)}
.gh-badges{position:absolute;right:8px;top:52px;display:flex;gap:6px;z-index:3}
.gh-badge{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:1.35rem;background:rgba(8,12,24,.75);border:2px solid #33466f;filter:grayscale(1);opacity:.55}
@media (max-width:560px){.gh-cams{bottom:6px;gap:4px;flex-wrap:nowrap}.gh-cams .lk-btn{min-height:36px;padding:.2em .5em;font-size:.66rem}.gh .lk-msg{bottom:48px;font-size:.78rem}.gh .gh-badge{width:34px;height:34px;font-size:1rem}}
.gh-badge.on{filter:none;opacity:1;border-color:#ffd54a;box-shadow:0 0 16px rgba(255,213,74,.6)}
.gh-step{margin:0;font-weight:900;font-size:1.08rem;color:#fff}
.gh-say{margin:0;font-weight:700;color:#cfe0ff;font-size:.92rem;line-height:1.45}
.gh-lens{position:absolute;inset:0;z-index:6;background:rgba(5,9,18,.82);display:grid;place-items:center;padding:8px}
.gh-lens__in{display:grid;gap:8px;justify-items:center;width:100%;max-height:100%}
.gh-lens__glass{position:relative;width:min(100%,380px,calc(100% - 0px));max-width:min(420px,42vh);aspect-ratio:1;border-radius:50%;border:12px solid #b98a3e;box-shadow:0 0 0 4px #5b4016,0 0 40px rgba(120,255,200,.35),inset 0 0 40px rgba(0,0,0,.5);overflow:hidden}
.gh-lens__glass canvas{position:absolute;inset:0;width:100%!important;height:100%!important}
.gh-leaf{position:absolute;width:22%;height:22%;transform:translate(-50%,-50%);border-radius:50%;border:2px dashed rgba(255,255,255,.55);background:transparent;color:#fff;font:900 1.1rem system-ui;cursor:pointer}
.gh-leaf.on{border:3px solid #ffd54a;background:rgba(255,213,74,.12);text-shadow:0 0 6px #000,0 0 10px #000;font-size:1.35rem}
.gh-leaf.bud{width:15%;height:15%}
.gh-plot{display:grid;grid-template-columns:auto repeat(5,1fr);gap:4px;align-items:end;background:#0b1424;border:1px solid #2b3b60;border-radius:14px;padding:10px}
.gh-plot b{font-size:.78rem;color:#a9c4ff;align-self:center}
.gh-col{display:flex;flex-direction:column-reverse;gap:3px;align-items:center;min-height:36px;border-radius:8px;padding:2px}
.gh-col.over{background:rgba(255,213,74,.18);outline:2px solid #ffd54a}
.gh-dot{min-width:34px;min-height:28px;border-radius:999px;border:1px solid #fff5;font:800 .68rem system-ui;color:#07120b;background:#7dffb4;cursor:pointer;padding:0 3px}
.gh-dot.B{background:#ffd54a;border-radius:8px}
.gh-dot[aria-pressed=true]{outline:3px solid #fff}
.gh-axis{font:800 .75rem system-ui;color:#cfe0ff;text-align:center}
.gh-poster{margin:0;padding:.8em 1em;border-radius:12px;background:#fff4d6;color:#3a2a05;font-weight:900;border:3px dashed #c98f1e;transform:rotate(-1deg)}
`;

export function simulation(host, api) {
  host.classList.add("gh");
  const S = api.state;
  const def = { step: 0, pred: null, reason: null, light: { A: 6, B: 6 }, water: { A: "same", B: "more" }, order: { A: IDS.A.slice(), B: IDS.B.slice() },
    counted: {}, picks: {}, claim: null, challenged: false, counter: false, runs: [], stats: {}, seen: {} };
  for (const k in def) if (S[k] === undefined) S[k] = def[k];
  if (S.step === 3) S.step = 2; /* a reload during the time-lapse returns to the setup */
  if (!document.getElementById("gh-css")) { const s = document.createElement("style"); s.id = "gh-css"; s.textContent = CSS; document.head.append(s); }
  loadThree().then(() => build(host, api, S));
}

function build(host, api, S) {
  const save = () => { log(); api.save(); };
  const ui = hud(host, { store: S, save, missions: [
    ["predict", L("Prediction", "Predicción")], ["fair", L("Fair trial", "Prueba justa")], ["count", L("Leaf lens", "Lupa de hojas")], ["claim", L("Evidence stamp", "Sello de evidencia")]],
    ranks: [L("Visitor", "Visitante"), L("Apprentice grower", "Aprendiz"), L("Grower", "Cultivador"), L("Head grower", "Jefe de invernadero"), L("Plant scientist", "Científico de plantas")] });

  const counts = id => COUNTS[S.light[id[0]]][+id[1] - 1];
  const fair = () => S.light.A !== S.light.B && S.water.A === S.water.B;
  const grown = () => S.step >= 4;

  /* the exported evidence: settings, counts and what the student did (printed in the PDF) */
  function log() {
    const tabs = [];
    const hist = [];
    if (S.pred) hist.push([L("Prediction", "Predicción"), predText(S.pred) + " · " + (REASONS.find(r => r[0] === S.reason)?.[1]() || "-")]);
    S.runs.forEach((r, i) => hist.push([L("Trial ", "Prueba ") + (i + 1), r]));
    if (S.claim) hist.push([L("Final claim", "Conclusión final"), CLAIMS.find(c => c[0] === S.claim)[1]()]);
    if (hist.length) tabs.push({ title: L("Exploration history", "Historial de exploración"), cols: [L("Step", "Paso"), L("What happened", "Qué pasó")], rows: hist });
    if (grown()) tabs.push({ title: L("Settings and open-leaf record (7 simulated days)", "Ajustes y registro de hojas abiertas (7 días simulados)"),
      cols: [L("Plant", "Planta"), L("Light (h)", "Luz (h)"), L("Water (mL)", "Agua (mL)"), L("Open leaves", "Hojas abiertas"), L("Counted by hand", "Contada a mano")],
      rows: ["A", "B"].flatMap(k => IDS[k].map(id => [id, String(S.light[k]), String(ML[S.water[k]]), String(counts(id)), S.counted[id] ? L("yes", "sí") : "-"])) });
    S.labLog = tabs;
  }
  const predText = p => p === "same" ? L("Both the same", "Las dos igual") : p === "12" ? L("12 h gives more open leaves", "12 h da más hojas abiertas") : L("6 h gives more open leaves", "6 h da más hojas abiertas");

  /* ---------------------------------------------------------------- 3D world */
  const st = T ? makeStage(ui.view, { exposure: .92, cam: { theta: .1, phi: 1.4, dist: 7.2, target: [0, 1.35, 0] }, limits: { minPhi: .25, maxPhi: 1.52, minDist: 2, maxDist: 12 }, shadowRange: 8, sunPos: [5, 10, 3], sun: 1.5, hemi: .5, orbit: true, swayAmp: .05 }) : null;
  const W = st ? world(st) : null;
  const VIEWS = {
    enter: { theta: .1, phi: 1.4, dist: 7.2, target: [0, 1.35, 0] },
    bench: { theta: 0, phi: 1.42, dist: 2.7, target: [0, 1.4, 2.1] },
    over: { theta: 0, phi: .46, dist: 7.6, target: [0, .9, -.3] },
    A: { theta: .35, phi: 1.02, dist: 3.9, target: [BENCH_X.A, 1.2, -.3] },
    B: { theta: -.35, phi: 1.02, dist: 3.9, target: [BENCH_X.B, 1.2, -.3] },
  };
  const view = k => st && st.flyTo(VIEWS[k]);
  if (st) {
    const cams = h("div", "gh-cams");
    [["enter", L("Doorway", "Entrada")], ["bench", L("Bench height", "A la altura")], ["over", L("Overhead", "Desde arriba")], ["A", "A ●"], ["B", "B ■"]].forEach(([k, t]) => cams.append(button(t, () => view(k))));
    ui.view.append(cams);
  }
  const badges = h("div", "gh-badges"); const B = {};
  [["predict", "📓", L("Grower's notebook", "Cuaderno del cultivador")], ["count", "🔍", L("Leaf lens", "Lupa")], ["claim", "✅", L("Evidence stamp", "Sello de evidencia")]].forEach(([k, ic, name]) => {
    const b = h("span", "gh-badge", ic); b.title = name; b.setAttribute("role", "img"); B[k] = b; badges.append(b); });
  ui.view.append(badges);
  const paintBadges = () => { for (const k in B) { B[k].classList.toggle("on", !!S.explored[k]); B[k].setAttribute("aria-label", B[k].title + ": " + (S.explored[k] ? L("earned", "conseguido") : L("locked", "bloqueado"))); } };
  const chipDay = ui.chip(L("Day", "Día")), chipA = ui.chip("● A"), chipB = ui.chip("■ B");
  const paintChips = day => { chipDay.set(day == null ? (grown() ? 7 : 0) : day); chipA.set(S.light.A + " h"); chipB.set(S.light.B + " h"); };

  function award(k) { if (ui.done(k)) { paintBadges(); st && st.punch(.93); W && W.cheer(); } }

  /* ------------------------------------------------------------------- dock */
  const dock = ui.dock;
  const head = (n, title, say) => { dock.innerHTML = ""; dock.append(h("p", "gh-step", n + " · " + title), h("p", "gh-say", say)); };
  const go = (step) => { S.step = step; save(); render(); };
  const pick = (title, items, cur, fn) => {
    const kids = items.map(([id, label]) => { const b = button(label, () => { fn(id); kids.forEach(x => x.setAttribute("aria-pressed", String(x === b))); }); b.setAttribute("aria-pressed", String(id === cur)); return b; });
    return row(title, ...kids);
  };

  function render() {
    paintChips(); paintBadges(); closeLens();
    if (W) W.sync();
    if (S.step === 0) return notice();
    if (S.step === 1) return predict();
    if (S.step === 2) return setup();
    if (S.step === 4) return inspect();
    if (S.step === 5) return claim();
    return finale();
  }

  function notice() {
    head("1/5", L("Something is odd", "Algo raro"), L("Two bean shoots, same age. One is tall and pale, the other short and green. Look closely at each, then choose what you notice.", "Dos brotes de judía de la misma edad. Uno es alto y pálido; el otro, bajo y verde. Míralos de cerca y elige lo que observas."));
    const facts = [["tall", L("Look at the pale shoot", "Mira el brote pálido"), L("Long thin stem, tiny yellow leaves still folded. It grew in a dark cupboard, stretching to find light.", "Tallo largo y fino, hojitas amarillas aún plegadas. Creció en un armario oscuro, estirándose para buscar luz.")],
      ["green", L("Look at the green shoot", "Mira el brote verde"), L("Short sturdy stem and wide green leaves that are open. It grew on a windowsill.", "Tallo corto y fuerte y hojas verdes abiertas. Creció en la ventana.")]];
    const kids = facts.map(([k, label, text]) => button(label, () => { S.seen[k] = true; ui.msg(text, "good"); view("bench"); st && st.punch(.9); save(); next.disabled = !(S.seen.tall && S.seen.green); }));
    const next = button(L("Open the grower's notebook", "Abrir el cuaderno"), () => go(1), "go"); next.disabled = !(S.seen.tall && S.seen.green);
    dock.append(row(null, ...kids), row(null, next));
    view(S.seen.tall ? "bench" : "enter");
  }

  function predict() {
    head("2/5", L("Predict", "Predice"), L("Tomorrow's bean crop needs a light timer. After 7 days, which schedule will give more open leaves?", "El cultivo de mañana necesita un temporizador de luz. Tras 7 días, ¿qué horario dará más hojas abiertas?"));
    const next = button(L("Save my prediction", "Guardar mi predicción"), () => { award("predict"); ui.msg(L("Saved. Right or wrong, a prediction with a reason is good science.", "Guardada. Acierte o no, una predicción con razón es buena ciencia."), "good"); go(2); }, "go");
    next.disabled = !(S.pred && S.reason);
    const on = () => { next.disabled = !(S.pred && S.reason); save(); };
    dock.append(pick(L("I think", "Creo que"), [["12", predText("12")], ["6", predText("6")], ["same", predText("same")]], S.pred, v => { S.pred = v; on(); }),
      pick(L("Because", "Porque"), REASONS.map(([id, f]) => [id, f()]), S.reason, v => { S.reason = v; on(); }), row(null, next));
    view("enter");
  }

  function setup() {
    head("3/5", L("Set a fair trial", "Prepara una prueba justa"), L("Six matched bean plants on each bench: same variety, age, pot and temperature. You set the timer and the water.", "Seis plantas iguales en cada mesa: misma variedad, edad, maceta y temperatura. Tú ajustas el temporizador y el agua."));
    const warn = h("p", "lk-note"); warn.setAttribute("aria-live", "polite");
    const check = () => {
      const w = S.water.A !== S.water.B, l = S.light.A === S.light.B;
      warn.textContent = w ? L("⚠ The water differs as well. If the leaves differ, was it light or water?", "⚠ El agua también es distinta. Si las hojas cambian, ¿fue la luz o el agua?")
        : l ? L("⚠ Both benches get the same light, so there is nothing to compare yet.", "⚠ Las dos mesas reciben la misma luz: aún no hay nada que comparar.")
          : L("✓ Only the hours of light differ. This is a fair test.", "✓ Solo cambian las horas de luz. Es una prueba justa.");
      warn.style.borderLeftColor = w || l ? "#ff5468" : "#2bf0a0";
      paintChips(); W && W.sync(); save();
    };
    ["A", "B"].forEach(k => {
      dock.append(pick(benchName(k) + " · " + L("light each day", "luz al día"), [[6, L("6 hours", "6 horas")], [12, L("12 hours", "12 horas")]], S.light[k], v => { S.light[k] = v; view(k); check(); }),
        pick(benchName(k) + " · " + L("water each day", "agua al día"), WATERS.map(([id, f]) => [id, f()]), S.water[k], v => { S.water[k] = v; view(k); check(); }));
    });
    dock.append(warn, row(null, button(L("⏩ Run 7 days", "⏩ Pasar 7 días"), run, "go")));
    check(); view("over");
  }

  let timer = 0;
  function run() {
    S.step = 3; clearInterval(timer);
    head("3/5", L("Seven days pass", "Pasan siete días"), L("Blinds down: only the lamps light the plants. Watch the roof arcs: each gold lamp is one hour of light.", "Persianas bajadas: solo las lámparas iluminan. Mira los arcos del techo: cada luz dorada es una hora."));
    view("enter"); st && st.flyTo({ theta: 0, phi: 1.18, dist: 6.8, target: [0, 1.7, -.3] });
    const t0 = performance.now(), DUR = reduced() || !st ? 300 : 9000;
    timer = setInterval(() => {
      if (!host.isConnected) return clearInterval(timer);
      const k = clamp((performance.now() - t0) / DUR, 0, 1), day = Math.max(1, Math.ceil(k * 7));
      chipDay.set(day);
      W && W.time(k < .5 ? k / .5 * 24 : null, Math.max(0, (k - .3) / .7), k < 1);
      if (k >= 1) { clearInterval(timer); finishRun(); }
    }, 50);
  }
  function finishRun() {
    const desc = `A ${S.light.A} h, ${ML[S.water.A]} mL · B ${S.light.B} h, ${ML[S.water.B]} mL · ` + (fair() ? L("fair", "justa") : L("not fair", "no justa"));
    S.runs.push(desc); if (S.runs.length > 6) S.runs.shift();
    S.counted = {}; S.picks = {}; S.claim = null; S.counter = false; S.challenged = false;
    if (fair()) { award("fair"); S.step = 4; save(); render(); ui.msg(L("A fair trial. Now check the leaves with your lens.", "Prueba justa. Ahora revisa las hojas con la lupa."), "good"); return; }
    S.step = 2; save(); render();
    W && W.time(null, 1, false); view("over");
    ui.msg(S.water.A !== S.water.B ? L("You changed two things, so you cannot tell which one mattered. Match the water and run again.", "Cambiaste dos cosas y no se sabe cuál influyó. Iguala el agua y repite.")
      : L("Same light on both benches, so there is no comparison. Change one timer and run again.", "La misma luz en las dos mesas: no hay comparación. Cambia un temporizador y repite."), "bad");
  }

  /* -------------------------------------------------------------- leaf lens */
  let lens = null;
  function closeLens() { if (lens) { lens.remove(); lens = null; } }
  function openLens(id) {
    if (S.step !== 4 && S.step !== 6) return;
    closeLens(); view(id[0]);
    const n = counts(id), tapped = new Set(S.counted[id] ? [...Array(n).keys()] : []);
    lens = h("div", "gh-lens"); lens.setAttribute("role", "dialog"); lens.setAttribute("aria-label", L("Leaf lens, plant ", "Lupa, planta ") + id);
    const inner = h("div", "gh-lens__in"), title = h("p", "gh-step", "🔍 " + id + " · " + S.light[id[0]] + " h"), glass = h("div", "gh-lens__glass"), out = h("p", "gh-say");
    out.setAttribute("aria-live", "polite");
    const cv = document.createElement("canvas"); cv.width = cv.height = 600; glass.append(cv);
    const seed = id.charCodeAt(0) * 7 + +id[1];
    const spots = drawPlantTop(cv, n, seed);
    const tell = () => out.textContent = L(`Open leaves you have tapped: ${tapped.size}`, `Hojas abiertas que has tocado: ${tapped.size}`);
    spots.forEach((p, i) => {
      const b = h("button", "gh-leaf" + (p.bud ? " bud" : ""), tapped.has(i) ? String([...tapped].indexOf(i) + 1) : ""); b.type = "button";
      b.style.left = p.x / 6 + "%"; b.style.top = p.y / 6 + "%";
      b.setAttribute("aria-label", p.bud ? L("Folded bud in the middle", "Yema plegada en el centro") : L("Leaf ", "Hoja ") + (i + 1));
      if (tapped.has(i)) b.classList.add("on");
      b.addEventListener("click", () => {
        if (p.bud) { sfx("bad"); out.textContent = L("That one is still folded. It is not an open leaf yet.", "Esa aún está plegada. Todavía no es una hoja abierta."); return; }
        if (tapped.has(i)) { tapped.delete(i); b.classList.remove("on"); b.textContent = ""; } else { tapped.add(i); b.classList.add("on"); b.textContent = tapped.size; sfx("pop"); }
        const on = [...glass.querySelectorAll(".gh-leaf.on")]; on.forEach((x, j) => x.textContent = j + 1); tell();
      });
      glass.append(b);
    });
    tell();
    const checkB = button(L("Check the plant record", "Comprobar el registro"), () => {
      if (tapped.size !== n) { sfx("bad"); out.textContent = L(`The record does not match your ${tapped.size}. Look for a leaf you missed or tapped twice.`, `El registro no coincide con tu ${tapped.size}. Busca una hoja olvidada.`); return; }
      S.counted[id] = true; sfx("win"); save();
      const both = ["A", "B"].every(k => IDS[k].some(x => S.counted[x]));
      if (both) award("count");
      closeLens(); render();
      ui.msg(L(`${id}: ${n} open leaves. The record agrees.`, `${id}: ${n} hojas abiertas. El registro coincide.`), "good");
    }, "go");
    const shut = button(L("Close", "Cerrar"), () => closeLens());
    inner.append(title, glass, out, row(null, checkB, shut)); lens.append(inner); ui.view.append(lens);
    lens.addEventListener("keydown", e => { if (e.key === "Escape") closeLens(); });
    glass.querySelector("button")?.focus({ preventScroll: true });
    ui.view.scrollIntoView({ block: "nearest" });
  }

  function plot(selectable, onPick) {
    const p = h("div", "gh-plot");
    ["A", "B"].forEach(k => {
      p.append(h("b", null, `${mark(k)} ${S.light[k]} h`));
      for (let v = 2; v <= 6; v++) p.append(col(k, v));
    });
    function col(k, v) {
      const c = h("div", "gh-col");
      if (S.counter && (v === 3 || v === 4)) c.classList.add("over");
      IDS[k].filter(id => counts(id) === v && (S.allIn || S.counted[id])).forEach(id => {
        const d = h("button", "gh-dot " + k, id); d.type = "button";
        d.setAttribute("aria-label", `${id}: ${v} ${L("open leaves", "hojas abiertas")}, ${S.light[k]} h`);
        d.setAttribute("aria-pressed", String(S.picks[k] === id));
        d.addEventListener("click", () => selectable ? onPick(id) : openLens(id));
        c.append(d);
      });
      return c;
    }
    p.append(h("span"));
    for (let v = 2; v <= 6; v++) p.append(h("span", "gh-axis", v + ""));
    return p;
  }

  function inspect() {
    const mine = ["A", "B"].filter(k => IDS[k].some(id => S.counted[id])).length;
    head("4/5", L("Inspect the leaves", "Inspecciona las hojas"), L("Tap a pot (or a button below). Count at least one plant on each bench with the lens. Then record the rest.", "Toca una maceta (o un botón). Cuenta con la lupa al menos una planta de cada mesa. Después registra las demás."));
    ["A", "B"].forEach(k => dock.append(row(benchName(k) + ` · ${S.light[k]} h`, ...S.order[k].map(id => {
      const b = button(id + (S.counted[id] ? " ✓" + counts(id) : ""), () => openLens(id)); return b; }))));
    dock.append(row(null, button(L("🔀 Move the pots around", "🔀 Cambiar macetas de sitio"), () => {
      ["A", "B"].forEach(k => S.order[k].push(S.order[k].shift())); save(); render(); view("over");
      ui.msg(L("The pots moved, but each keeps its own label and its own record.", "Las macetas se movieron, pero cada una conserva su etiqueta y su registro."), "good"); })));
    if (mine === 2 && !S.allIn) dock.append(row(null, button(L("Record all 12 plants", "Registrar las 12 plantas"), () => { S.allIn = true; save(); render(); ui.msg(L("All twelve counts are in the dot plot.", "Los doce recuentos están en el gráfico."), "good"); }, "go")));
    dock.append(h("p", "gh-say", L("Dot plot: each token is one plant. Columns are open leaves.", "Gráfico de puntos: cada ficha es una planta. Las columnas son hojas abiertas.")), plot(false));
    if (S.allIn) {
      ["A", "B"].forEach(k => {
        const vals = IDS[k].map(counts), m = mean(vals), lo = Math.min(...vals), hi = Math.max(...vals), out = h("p", "lk-note");
        out.hidden = !S.stats[k];
        out.textContent = L(`${S.light[k]} h: ${vals.join(" + ")} = ${m * 6} leaves. Shared equally among 6 plants: ${m} (the mean). Range = most − fewest = ${hi} − ${lo} = ${hi - lo}.`,
          `${S.light[k]} h: ${vals.join(" + ")} = ${m * 6} hojas. Repartidas entre 6 plantas: ${m} (la media). Rango = máximo − mínimo = ${hi} − ${lo} = ${hi - lo}.`);
        dock.append(row(null, button(L(`Mean and range for ${S.light[k]} h`, `Media y rango de ${S.light[k]} h`), () => { S.stats[k] = true; save(); out.hidden = false; ready(); })), out);
      });
      const next = button(L("Someone is making a claim…", "Alguien afirma algo…"), () => go(5), "go");
      const ready = () => { next.hidden = !(S.stats.A && S.stats.B); };
      ready(); dock.append(row(null, next));
    }
    view("over");
  }

  function claim() {
    head("5/5", L("Check the claim", "Comprueba la afirmación"), L("Rafa pinned this to the door. Does your evidence support every word?", "Rafa colgó esto en la puerta. ¿Tus datos apoyan cada palabra?"));
    dock.append(h("p", "gh-poster", L("“12 hours wins every time! EVERY 12 h plant had more open leaves than EVERY 6 h plant.”", "«¡12 horas gana siempre! TODAS las plantas de 12 h tuvieron más hojas que TODAS las de 6 h».")));
    const low = S.light.A === 6 ? "A" : "B", high = low === "A" ? "B" : "A";
    if (!S.challenged) {
      dock.append(row(null, button(L("Rafa is right", "Rafa tiene razón"), () => ui.msg(L("Check the dots at 3 and 4 before you agree. One counterexample breaks an “every” claim.", "Mira los puntos en 3 y 4 antes de aceptar. Un solo contraejemplo rompe un «todas»."), "bad")),
        button(L("Not every time: I can show it", "No siempre: puedo demostrarlo"), () => { S.challenged = true; save(); render(); }, "go")), plot(false));
    } else if (!S.counter) {
      const tryIt = id => {
        S.picks[id[0]] = id;
        const a = S.picks[low], b = S.picks[high];
        if (a && b) {
          if (counts(a) >= counts(b)) { S.counter = true; ui.msg(L(`${a} (6 h) has ${counts(a)} leaves and ${b} (12 h) has ${counts(b)}. The groups overlap at 3 and 4.`, `${a} (6 h) tiene ${counts(a)} hojas y ${b} (12 h) tiene ${counts(b)}. Los grupos coinciden en 3 y 4.`), "good"); }
          else ui.msg(L(`${b} still beats ${a}. Find a 6 h plant with as many leaves as a 12 h plant.`, `${b} aún supera a ${a}. Busca una planta de 6 h con tantas hojas como una de 12 h.`), "bad");
        }
        save(); render();
      };
      dock.append(h("p", "gh-say", L("Tap one 6 h plant and one 12 h plant that prove Rafa wrong.", "Toca una planta de 6 h y una de 12 h que demuestren que Rafa se equivoca.")), plot(true, tryIt));
    } else {
      dock.append(plot(false), pick(L("Now write the fair claim", "Ahora escribe la conclusión justa"), CLAIMS.map(([id, f]) => [id, f()]), S.claim, id => {
        if (id !== "avg") { ui.msg(id === "prove" ? L("Too big: this was one simulated variety and twelve plants.", "Demasiado: fue una sola variedad simulada y doce plantas.") : L("Some counts match, but the means differ: 3 and 4.", "Algunos valores coinciden, pero las medias son distintas: 3 y 4."), "bad"); return; }
        S.claim = id; award("claim"); go(6);
      }));
    }
    view("over");
  }

  function finale() {
    const right = S.pred === "12";
    head("★", L("Evidence stamp earned", "Sello de evidencia conseguido"), right
      ? L("Your prediction matched the evidence, and you kept the claim as big as the data allows.", "Tu predicción coincidió con los datos y tu conclusión no dice más de lo que muestran.")
      : L("Your prediction did not match, and you followed the evidence anyway. That is exactly what scientists do.", "Tu predicción no coincidió y aun así seguiste los datos. Eso hacen los científicos."));
    dock.append(h("p", "lk-note", L("Tomorrow's crop: set the timer to 12 hours. The model shows more open leaves on average, not on every plant.", "Cultivo de mañana: temporizador a 12 horas. El modelo muestra más hojas de media, no en cada planta.")), plot(false),
      row(null, button(L("Try another trial", "Probar otro ensayo"), () => { S.allIn = false; S.stats = {}; go(2); })));
    W && W.finale();
    view("enter");
  }

  /* ------------------------------------------------------------- the world */
  function world(st) {
    const scene = st.scene, r = rng(23);
    const low = (navigator.hardwareConcurrency || 8) <= 4;
    if (low) { st.renderer.setPixelRatio(1); st.sun.shadow.mapSize.set(1024, 1024); }
    const skyTex = canvasTex(8, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#3d7fd1"); gr.addColorStop(.45, "#a9d8f5"); gr.addColorStop(.62, "#ffe3b0"); gr.addColorStop(1, "#c9e0a8"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
    const duskTex = canvasTex(8, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#0b1030"); gr.addColorStop(.55, "#2b2f66"); gr.addColorStop(.65, "#6d4a6e"); gr.addColorStop(1, "#1a2330"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
    scene.background = skyTex; scene.environment = null;
    scene.fog = new T.Fog(C(0xcfe6e0), 22, 70);

    /* ground outside, to the horizon */
    const grass = mesh(new T.CircleGeometry(80, 48), new T.MeshStandardMaterial({ map: noiseTex("#5f9e46", .2, 2600, [30, 30]), roughness: 1 }), 0, -.02, 0, false); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
    const ico = new T.IcosahedronGeometry(1, 1), dummy = new T.Object3D();
    const inst = (geo, mat, n, place) => { const m = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } scene.add(m); return m; };
    [0x3f8f45, 0x5aab4c, 0x2f7a50].forEach(col => inst(ico, std(col, .9), 70, d => { const a = r() * 6.283, q = 13 + r() * 26, s = .8 + r() * 1.5; d.position.set(Math.cos(a) * q, s * .8, Math.sin(a) * q); d.scale.set(s, s * 1.25, s); }));
    inst(ico, std(0x6f9f6a, 1), 22, (d, i) => { const a = i / 22 * 6.283; d.position.set(Math.cos(a) * 55, -1, Math.sin(a) * 55); d.scale.set(11 + r() * 6, 5 + r() * 6, 11 + r() * 6); });

    /* floor: warm terracotta tiles with a brass-edged path */
    const tiles = canvasTex(256, 256, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const l = 44 + r() * 9; g.fillStyle = `hsl(18,38%,${l}%)`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = "rgba(40,20,10,.55)"; g.lineWidth = 3; g.strokeRect(i * 64, j * 64, 64, 64); } }, [4, 6]);
    const floor = mesh(new T.PlaneGeometry(11, 16), new T.MeshStandardMaterial({ map: tiles, roughness: .6, metalness: .05 }), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const path = mesh(new T.PlaneGeometry(1.5, 16), new T.MeshStandardMaterial({ map: noiseTex("#d9c9a8", .18, 2200, [1, 10]), roughness: .5 }), 0, .005, 0, false); path.rotation.x = -Math.PI / 2; path.receiveShadow = true; scene.add(path);
    const brass = std(0xc9973d, .28, .85), iron = std(0x2f5d56, .45, .6), wood = std(0x8a5a34, .7), stone = std(0xbfb6a6, .8);
    [-.78, .78].forEach(x => scene.add(mesh(new T.BoxGeometry(.05, .03, 16), brass, x, .015, 0, false)));

    /* the glasshouse: brick plinth, iron arches, glass */
    const roof = new T.Group(); scene.add(roof);
    const glass = new T.MeshPhysicalMaterial({ color: C(0xdff6ff), transparent: true, opacity: .09, roughness: .03, metalness: 0, depthWrite: false, side: T.DoubleSide });
    [-5.4, 5.4].forEach(x => { scene.add(mesh(new T.BoxGeometry(.3, .7, 16), std(0x9c5338, .85, 0, { map: noiseTex("#c9c0b8", .35, 1500, [1, 12]) }), x, .35, 0, false));
      for (let z = -8; z <= 8; z += 2) scene.add(mesh(new T.CylinderGeometry(.06, .06, 2.5, 8), iron, x, 1.9, z, false));
      const pane = mesh(new T.PlaneGeometry(16, 2.4), glass, x, 1.9, 0, false); pane.rotation.y = Math.PI / 2; scene.add(pane);
      scene.add(mesh(new T.BoxGeometry(.12, .12, 16), iron, x, 3.1, 0, false)); });
    for (let z = -8; z <= 8; z += 2) { const a = new T.Mesh(new T.TorusGeometry(5.4, .065, 8, 48, Math.PI), iron); a.position.set(0, 3.1, z); a.scale.y = .62; roof.add(a);
      const a2 = new T.Mesh(new T.TorusGeometry(3.3, .03, 6, 40, Math.PI), brass); a2.position.set(0, 3.95, z); a2.scale.y = .5; roof.add(a2); }
    [0, .55, 1.05].forEach(k => [-1, 1].forEach(s => { const an = Math.PI / 2 - s * k; roof.add(mesh(new T.BoxGeometry(.07, .07, 16), iron, Math.cos(an) * 5.4, 3.1 + Math.sin(an) * 5.4 * .62, 0, false)); }));
    const vault = new T.Mesh(new T.CylinderGeometry(5.42, 5.42, 16, 40, 1, true, -Math.PI / 2, Math.PI), glass); vault.rotation.x = -Math.PI / 2; const vg = new T.Group(); vg.position.y = 3.1; vg.scale.y = .62; vg.add(vault); roof.add(vg);
    /* far end wall with a rose window */
    const rose = canvasTex(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.translate(256, 256); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = `hsla(${[190, 45, 140, 20][i % 4]},80%,65%,.85)`; g.beginPath(); g.ellipse(0, -140, 48, 100, 0, 0, 7); g.fill(); g.strokeStyle = "#243f3a"; g.lineWidth = 10; g.stroke(); } g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fillStyle = "#ffe08a"; g.fill(); g.lineWidth = 12; g.stroke(); g.beginPath(); g.arc(0, 0, 246, 0, 7); g.stroke(); });
    const win = new T.Mesh(new T.CircleGeometry(1.7, 48), new T.MeshBasicMaterial({ map: rose, transparent: true })); win.position.set(0, 3.9, -8); scene.add(win);
    for (let x = -4.8; x <= 4.8; x += 1.2) scene.add(mesh(new T.BoxGeometry(.07, 3, .07), iron, x, 1.5, -8, false));

    /* brass sun lantern at the end of the path */
    scene.add(mesh(new T.CylinderGeometry(.8, 1, .5, 24), stone, 0, .25, -6), mesh(new T.CylinderGeometry(.5, .6, .25, 24), brass, 0, .62, -6));
    const core = new T.Mesh(new T.CylinderGeometry(.33, .33, 1.2, 24), new T.MeshBasicMaterial({ color: C(0xffe9a3), transparent: true, opacity: .85 })); core.position.set(0, 1.35, -6); scene.add(core);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; scene.add(mesh(new T.CylinderGeometry(.025, .025, 1.3, 6), brass, Math.cos(a) * .4, 1.38, -6 + Math.sin(a) * .4, false)); }
    scene.add(mesh(new T.ConeGeometry(.55, .5, 24), brass, 0, 2.25, -6), mesh(new T.SphereGeometry(.1, 16, 12), brass, 0, 2.56, -6));
    const orbit = [0, 1].map(i => { const o = new T.Mesh(new T.TorusGeometry(.75 + i * .2, .015, 6, 60), brass); o.position.set(0, 1.45, -6); o.rotation.x = 1 + i; scene.add(o); return o; });
    const halo = glowSprite(0xffd97a, 2.6); halo.position.set(0, 1.5, -6); scene.add(halo);

    /* lush borders: broad leaves, flowers, hanging baskets and vines */
    const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.bezierCurveTo(.55, .15, .55, .7, 0, 1.05); leafShape.bezierCurveTo(-.55, .7, -.55, .15, 0, 0);
    const leafGeo = new T.ShapeGeometry(leafShape, 8);
    { const p = leafGeo.attributes.position, uv = leafGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x + .5, y); p.setZ(i, x * x * .55 - Math.sin(y * 3) * .07); } leafGeo.computeVertexNormals(); }
    const leafTex = (base, vein) => canvasTex(256, 256, g => { const gr = g.createLinearGradient(0, 256, 256, 0); gr.addColorStop(0, base); gr.addColorStop(1, "#9fe070"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = vein; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 10); g.stroke(); g.lineWidth = 2; for (let i = 1; i < 7; i++) [-1, 1].forEach(s => { g.beginPath(); g.moveTo(128, 256 - i * 34); g.quadraticCurveTo(128 + s * 45, 240 - i * 36, 128 + s * 100, 215 - i * 38); g.stroke(); }); });
    const leafMat = new T.MeshStandardMaterial({ map: leafTex("#2f8a3a", "#d6f5b0"), side: T.DoubleSide, roughness: .55 });
    const darkLeaf = new T.MeshStandardMaterial({ map: leafTex("#1d5c34", "#8fd08a"), side: T.DoubleSide, roughness: .6 });
    const paleLeaf = std(0xe6dd6a, .6, 0, { side: T.DoubleSide });
    const border = (mat, n) => inst(leafGeo, mat, n, d => { const side = r() < .5 ? -1 : 1; d.position.set(side * (3.9 + r() * 1.2), .1 + r() * .5, -7.6 + r() * 15); d.rotation.set(-.3 - r() * .8, r() * 6.283, (r() - .5), "YXZ"); d.scale.setScalar(.45 + r() * .7); });
    border(leafMat, low ? 160 : 300); border(darkLeaf, low ? 120 : 240);
    [0xff6f91, 0xffd54a, 0xffffff, 0xc58cff].forEach(col => inst(ico, std(col, .6, 0, { emissive: C(col), emissiveIntensity: .12 }), 34, d => { const side = r() < .5 ? -1 : 1; d.position.set(side * (3.7 + r() * 1.3), .35 + r() * .6, -7.5 + r() * 14.8); d.scale.setScalar(.035 + r() * .045); }));
    const swing = [];
    [[-3.6, -4], [3.6, -4], [-3.6, 0], [3.6, 0], [-3.6, 4], [3.6, 4]].forEach(([x, z]) => {
      const g = new T.Group(); g.position.set(x, 4.3, z); scene.add(g); swing.push(g);
      g.add(mesh(new T.CylinderGeometry(.008, .008, 1, 4), iron, 0, .5, 0, false), mesh(new T.SphereGeometry(.22, 16, 10, 0, 6.283, Math.PI / 2, Math.PI / 2), wood, 0, 0, 0, false));
      for (let i = 0; i < 26; i++) { const l = new T.Mesh(leafGeo, i % 3 ? leafMat : darkLeaf); const a = r() * 6.283; l.position.set(Math.cos(a) * .18, -r() * .5, Math.sin(a) * .18); l.rotation.set(2 + r(), a, 0); l.scale.setScalar(.16 + r() * .14); g.add(l); }
    });
    /* potting clutter */
    [[-4.3, 3], [4.2, -2.5], [-4.2, -5]].forEach(([x, z]) => { for (let i = 0; i < 3; i++) scene.add(mesh(new T.CylinderGeometry(.2 - i * .02, .13, .26, 16), std(0xbb6038, .8), x + i * .42, .13, z + (i % 2) * .2)); });
    const can = new T.Group(); can.position.set(3.3, 0, 2.7); scene.add(can);
    can.add(mesh(new T.CylinderGeometry(.24, .26, .4, 20), brass, 0, .2, 0), mesh(new T.CylinderGeometry(.025, .05, .5, 10), brass, -.38, .34, 0), mesh(new T.TorusGeometry(.17, .025, 8, 24, Math.PI), brass, 0, .42, 0));
    can.children[1].rotation.z = .9;

    /* light shafts, mist, motes, butterflies */
    const shaftTex = canvasTex(64, 256, g => { const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(.5, "rgba(255,240,200,.9)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = "destination-in"; const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, "#000"); v.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = v; g.fillRect(0, 0, 64, 256); });
    const shaftMat = new T.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: .11, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.PlaneGeometry(.9, 7), shaftMat); s.position.set(-3 + i * 1.5, 3, -5 + i * 1.6); s.rotation.z = .5; scene.add(s); }
    const mist = []; for (let i = 0; i < 16; i++) { const s = glowSprite(0xffffff, 1.6 + r()); s.material.opacity = .07; s.material.blending = T.NormalBlending; s.position.set((r() < .5 ? -1 : 1) * (3.6 + r()), .3 + r() * .5, -7 + r() * 14); s.userData.p = r() * 6.3; scene.add(s); mist.push(s); }
    const motes = []; for (let i = 0; i < 40; i++) { const s = glowSprite(0xfff1b0, .03 + r() * .03); s.position.set((r() - .5) * 8, .8 + r() * 3.5, (r() - .5) * 12); s.userData.p = r() * 6.3; scene.add(s); motes.push(s); }
    const flies = [0xffa23a, 0x6fd8ff, 0xffe35c].map((col, i) => { const g = new T.Group(); const m = new T.MeshBasicMaterial({ color: C(col), side: T.DoubleSide }); const wings = [-1, 1].map(s => { const w = new T.Mesh(leafGeo, m); w.scale.set(.11, .13, .11); const p = new T.Group(); p.add(w); w.rotation.z = -s * Math.PI / 2; g.add(p); return p; }); g.userData = { wings, i }; scene.add(g); return g; });

    /* explorer with a backpack */
    const hero = makeAthlete(0xd8c49a); hero.position.set(-1.15, 0, 3.9); scene.add(hero);
    hero.userData.spine.children.forEach(c => { if (c.geometry && c.geometry.type === "PlaneGeometry") c.visible = false; });
    const pack = new T.Group(); pack.position.set(0, .38, .24); hero.userData.spine.add(pack);
    pack.add(mesh(new T.BoxGeometry(.34, .42, .16), std(0x2f6e58, .7)), mesh(new T.BoxGeometry(.3, .12, .18), std(0x8a5a34, .7), 0, .2, 0));
    [-.2, .2].forEach(x => pack.add(mesh(new T.CylinderGeometry(.04, .04, .26, 10), std(0x7dffb4, .2, 0, { emissive: C(0x2bf0a0), emissiveIntensity: .6 }), x, -.05, .02)));

    /* plants */
    const terra = std(0xc0643b, .75, 0, { map: noiseTex("#e8d5cc", .2, 900, [2, 1]) });
    const soil = { less: std(0xa98058, 1), same: std(0x6d4a30, 1), more: std(0x3b2718, .6) };
    const stemMat = std(0x6fae46, .6), paleStem = std(0xf0eec4, .6);
    const potGeo = new T.CylinderGeometry(.2, .15, .28, 24), rimGeo = new T.TorusGeometry(.2, .028, 8, 28), soilGeo = new T.CircleGeometry(.185, 24);
    function bean(n) {
      const g = new T.Group(), stem = mesh(new T.CylinderGeometry(.016, .024, .5, 8), stemMat, 0, .25, 0); g.add(stem);
      const leaves = [];
      for (let i = 0; i < n; i++) { const piv = new T.Group(), l = mesh(leafGeo, leafMat); piv.position.y = .2 + (i / Math.max(1, n)) * .32; piv.rotation.y = i * 2.4; l.rotation.x = Math.PI / 2 - .35; l.position.z = .03; l.scale.setScalar(.34 - i * .012); piv.add(l); g.add(piv); leaves.push(piv); }
      const bud = mesh(new T.ConeGeometry(.022, .065, 8), stemMat, 0, .53, 0); g.add(bud);
      return { g, leaves, bud };
    }
    const benches = {};
    ["A", "B"].forEach(k => {
      const x = BENCH_X[k], g = new T.Group(); g.position.x = x; scene.add(g);
      g.add(mesh(new T.BoxGeometry(1.8, .09, 3.3), wood, 0, .86, -.3), mesh(new T.BoxGeometry(1.86, .05, 3.36), brass, 0, .8, -.3));
      [-.8, .8].forEach(a => [-1.8, 1.2].forEach(b => g.add(mesh(new T.CylinderGeometry(.05, .06, .8, 10), iron, a, .4, b))));
      const pots = IDS[k].map((id, i) => {
        const p = new T.Group(); g.add(p); const body = mesh(potGeo, terra, 0, .14, 0), rim = mesh(rimGeo, terra, 0, .28, 0); rim.rotation.x = Math.PI / 2;
        const sl = mesh(soilGeo, soil.same, 0, .272, 0, false); sl.rotation.x = -Math.PI / 2; p.add(body, rim, sl);
        const label = tag(mark(k) + " " + id, k === "A" ? "#7dffb4" : "#ffd54a", .55); label.position.set(0, .1, .26); p.add(label);
        const holder = new T.Group(); holder.position.y = .27; p.add(holder);
        const hit = new T.Mesh(new T.CylinderGeometry(.3, .26, .95, 10), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .48; p.add(hit);
        st.pickable(p, () => { sfx("tick"); if (S.step === 4 || S.step === 6) openLens(id); else ui.msg(L(`${mark(k)} ${id}: one bean seedling. It keeps this label all the way through.`, `${mark(k)} ${id}: una plántula. Conserva esta etiqueta hasta el final.`)); });
        return { p, holder, soil: sl, id, plant: null, n: 0 };
      });
      /* lamp bar, light cone, watering pipe */
      [-1.9, 1.3].forEach(z => g.add(mesh(new T.CylinderGeometry(.025, .025, 1.75, 8), iron, -.88, 1.7, z, false)));
      const lampMat = new T.MeshBasicMaterial({ color: C(0xffd9f0) });
      const rig = new T.Group(); g.add(rig);
      [-.45, 0, .45].forEach(a => { rig.add(mesh(new T.BoxGeometry(.13, .06, 2.9), brass, a, 2.56, -.3, false)); const s = new T.Mesh(new T.BoxGeometry(.1, .02, 2.82), lampMat); s.position.set(a, 2.52, -.3); rig.add(s); });
      [-1.9, 1.3].forEach(z => rig.add(mesh(new T.BoxGeometry(1.8, .04, .04), iron, 0, 2.6, z, false)));
      const coneMat = new T.MeshBasicMaterial({ map: canvasTex(8, 128, c => { const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,200,240,.85)"); gr.addColorStop(1, "rgba(255,200,240,0)"); c.fillStyle = gr; c.fillRect(0, 0, 8, 128); }), transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      const cone = new T.Mesh(new T.CylinderGeometry(.75, 1.15, 1.6, 4, 1, true), coneMat); cone.position.set(0, 1.72, -.3); cone.rotation.y = Math.PI / 4; cone.scale.z = 1.9; g.add(cone);
      /* roof arc: 24 bulbs, one per hour */
      const bulbs = [...Array(24)].map((_, i) => { const a = Math.PI - i / 23 * Math.PI, m = new T.Mesh(new T.SphereGeometry(.055, 10, 8), new T.MeshBasicMaterial({ color: C(0x33415e) })); m.position.set(Math.cos(a) * .9, 2.85 + Math.sin(a) * .75, -.3); g.add(m); return m; });
      const arc = new T.Mesh(new T.TorusGeometry(.9, .012, 6, 60, Math.PI), brass); arc.position.set(0, 2.85, -.3); arc.scale.y = .75 / .9; g.add(arc);
      const hours = tag("6 h", "#ffd54a", .9); hours.position.set(0, 3.05, -.3); g.add(hours);
      const drops = [...Array(18)].map(() => { const d = mesh(new T.SphereGeometry(.016, 6, 5), std(0x6fd0ff, .1, 0, { emissive: C(0x1f8fd0), emissiveIntensity: .5 }), 0, 0, 0, false); d.visible = false; g.add(d); return d; });
      /* brass timer dial on the front of the bench */
      const face = n => canvasTex(256, 256, c => { c.fillStyle = "#f3e2b4"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
        c.fillStyle = "#ffc233"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 108, -Math.PI / 2, -Math.PI / 2 + n / 24 * 6.2832); c.fill();
        c.strokeStyle = "#4a3413"; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; c.lineWidth = i % 6 ? 3 : 8; c.beginPath(); c.moveTo(Math.sin(a) * 94, -Math.cos(a) * 94); c.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.stroke(); }
        c.fillStyle = "#3a2708"; c.font = "900 54px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n + " h", 0, 52); });
      const faces = { 6: face(6), 12: face(12) }, dialMat = new T.MeshBasicMaterial({ map: faces[6] });
      g.add(mesh(new T.CircleGeometry(.24, 40), dialMat, 0, .64, 1.385, false), mesh(new T.TorusGeometry(.25, .035, 10, 40), brass, 0, .64, 1.39));
      const needle = new T.Group(); needle.position.set(0, .64, 1.41); needle.add(mesh(new T.BoxGeometry(.022, .19, .012), iron, 0, .085, 0, false)); g.add(needle);
      g.add(mesh(new T.SphereGeometry(.028, 12, 10), brass, 0, .64, 1.415, false));
      benches[k] = { dialMat, faces, needle, g, rig, pots, lampMat, coneMat, bulbs, hours, hoursText: "", drops };
    });

    /* two clue shoots on a potting table in the aisle */
    const clue = new T.Group(); clue.position.set(0, 0, 2.1); scene.add(clue);
    clue.add(mesh(new T.CylinderGeometry(.6, .6, .07, 32), wood, 0, .98, 0), mesh(new T.CylinderGeometry(.06, .18, .95, 12), iron, 0, .48, 0));
    [-.24, .24].forEach((x, i) => {
      const p = new T.Group(); p.position.set(x, 1.01, 0); clue.add(p);
      p.add(mesh(potGeo, terra, 0, .14, 0)); const sl = mesh(soilGeo, soil.same, 0, .285, 0, false); sl.rotation.x = -Math.PI / 2; p.add(sl);
      if (i === 0) { const curve = new T.CatmullRomCurve3([[0, .27, 0], [.03, .5, 0], [-.02, .75, .02], [.02, .93, 0], [.09, .92, 0]].map(v => new T.Vector3(...v)));
        p.add(mesh(new T.TubeGeometry(curve, 30, .011, 8), paleStem)); [-.5, .5].forEach(a => { const l = mesh(leafGeo, paleLeaf, .09, .92, 0); l.scale.set(.11, .14, .14); l.rotation.set(Math.PI - .3, 0, a); p.add(l); }); }
      else { p.add(mesh(new T.CylinderGeometry(.022, .03, .24, 10), stemMat, 0, .39, 0)); [0, 1, 2, 3].forEach(j => { const piv = new T.Group(), l = mesh(leafGeo, leafMat); piv.position.y = .46 + (j % 2) * .06; piv.rotation.y = j * Math.PI / 2 + .4; l.rotation.x = Math.PI / 2 - .3; l.scale.setScalar(.2); piv.add(l); p.add(piv); }); }
      st.pickable(p, () => { sfx("pop"); ui.msg(i === 0 ? L("Tall, thin and pale: it grew in the dark.", "Alto, fino y pálido: creció a oscuras.") : L("Short, sturdy and green: it grew in the light.", "Bajo, fuerte y verde: creció con luz."), "good"); });
    });

    /* roof shutters that open for the finale */
    const slats = []; for (let i = 0; i < 12; i++) { const s = mesh(new T.BoxGeometry(3.2, .05, .62), std(0x4f7d72, .6, .3), 0, 6.05, -7 + i * 1.25, false); s.rotation.x = .12; roof.add(s); slats.push(s); }
    const wave = new T.Mesh(new T.PlaneGeometry(11, 2), new T.MeshBasicMaterial({ map: shaftTex, color: C(0xffe9a3), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); wave.rotation.set(-Math.PI / 2, 0, Math.PI / 2); wave.geometry = new T.PlaneGeometry(3, 11); wave.position.y = 1.7; scene.add(wave);

    let dusk = 0, duskGoal = 0, grow = grown() ? 1 : 0, sweep = null, open = 0, openGoal = 0, waveT = -1, cheerT = 0;
    function setPlants() {
      ["A", "B"].forEach(k => benches[k].pots.forEach(o => {
        const slot = S.order[k].indexOf(o.id), [x, z] = SLOT(slot);
        st.tween(o.p.position, { x, y: .9, z }, .6);
        o.soil.material = soil[S.water[k]];
        const n = S.step >= 3 ? counts(o.id) : 1;
        if (o.n !== n) { if (o.plant) o.holder.remove(o.plant.g); o.plant = bean(n); o.holder.add(o.plant.g); o.n = n; }
      }));
    }
    ["A", "B"].forEach(k => benches[k].pots.forEach(o => { const [x, z] = SLOT(S.order[k].indexOf(o.id)); o.p.position.set(x, .9, z); }));
    const api3 = {
      sync() { setPlants(); duskGoal = 0; openGoal = S.step >= 6 ? 1 : 0; grow = grown() ? 1 : 0; sweep = null; clue.visible = S.step < 3; },
      time(hour, g, running) { if (running) { setPlants(); clue.visible = false; } sweep = hour; grow = g; duskGoal = running ? 1 : 0; },
      finale() { openGoal = 1; waveT = 0; st.burst(new T.Vector3(0, 3, -1), 0xffd54a, 80, 3); st.burst(new T.Vector3(-1.7, 2, 0), 0x7dffb4, 40); st.burst(new T.Vector3(1.7, 2, 0), 0x7dffb4, 40); },
      cheer() { cheerT = 1; st.burst(new T.Vector3(0, 2.2, .5), 0xffd54a, 40); },
    };
    const lit = C(0xffd54a), unlit = C(0x33415e), lampOn = C(0xffd9f0), lampOff = C(0x2a2533);
    st.onFrame.push((dt, t) => {
      const still = reduced();
      dusk = still ? duskGoal : lerp(dusk, duskGoal, 1 - Math.exp(-dt * 2.5));
      open = still ? openGoal : lerp(open, openGoal, 1 - Math.exp(-dt * 1.6));
      scene.background = dusk > .5 ? duskTex : skyTex;
      st.sun.intensity = 1.35 * (1 - dusk * .6) + open * .35; st.hemi.intensity = .55 - dusk * .12 + open * .12;
      scene.fog.color.copy(C(0xcfe6e0)).lerp(C(0x232949), dusk);
      shaftMat.opacity = .11 * (1 - dusk) + open * .09;
      ["A", "B"].forEach(k => {
        const b = benches[k]; b.rig.visible = st.camera.position.y < 4.6; const n = S.light[k], on = sweep == null ? 1 : clamp((n - sweep) * 1.2, 0, 1), running = duskGoal > 0;
        b.lampMat.color.copy(lampOff).lerp(lampOn, running ? on : .7);
        b.coneMat.opacity = (running ? .34 * on : .08);
        b.bulbs.forEach((m, i) => { m.material.color.copy(i < n ? lit : unlit); m.scale.setScalar(sweep != null && Math.floor(sweep) === i ? 1.8 : 1); });
        b.dialMat.map = b.faces[n]; b.needle.rotation.z = lerp(b.needle.rotation.z, -n / 24 * 6.2832, still ? 1 : 1 - Math.exp(-dt * 6));
        const txt = n + " h"; if (txt !== b.hoursText) { b.hoursText = txt; const s = tag(txt, "#ffd54a", .9); b.hours.material.map = s.material.map; b.hours.scale.copy(s.scale); b.hours.material.needsUpdate = true; }
        b.pots.forEach(o => { if (!o.plant) return; const sc = S.step >= 3 ? .35 + .65 * grow : .5; o.plant.g.scale.setScalar(sc); o.plant.leaves.forEach((l, i) => { const q = S.step >= 3 ? clamp(grow * (o.n + 1) - i, 0.05, 1) : 1; l.scale.setScalar(q); });
          o.plant.g.rotation.z = still ? 0 : Math.sin(t * 1.3 + +o.id[1] + (k === "B" ? 2 : 0)) * .03; });
        const nd = running ? ML[S.water[k]] / 2 : 0;
        b.drops.forEach((d, i) => { d.visible = !still && i < nd; if (!d.visible) return; const q = (t * 1.1 + i * .173) % 1, [x, z] = SLOT(i % 6); d.position.set(x + .06, 1.9 - q * .72, z); });
      });
      slats.forEach((s, i) => { s.rotation.x = .12 + open * 1.45; });
      if (waveT >= 0 && !still) { waveT += dt; wave.position.z = 6 - waveT * 5; wave.material.opacity = Math.max(0, .55 * Math.sin(Math.min(1, waveT / 2.6) * Math.PI)); if (waveT > 2.6) waveT = -1; }
      roof.visible = st.camera.position.y < 5.2;
      const hz = st.camera.position.z < hero.position.z + 1.1 && st.camera.position.y < 3; hero.visible = !hz;
      cheerT = Math.max(0, cheerT - dt);
      if (!still) {
        hero.userData.pose("idle", 0, dt, t); hero.rotation.y = -.1 + Math.sin(t * .4) * .12; hero.position.y = cheerT ? Math.abs(Math.sin(cheerT * 9)) * .12 : 0;
        orbit.forEach((o, i) => { o.rotation.z += dt * (i ? -.5 : .35); });
        halo.material.opacity = .55 + Math.sin(t * 1.2) * .08; halo.material.transparent = true;
        mist.forEach(s => { s.position.z += Math.sin(t * .2 + s.userData.p) * dt * .12; });
        motes.forEach(s => { s.position.y += Math.sin(t * .7 + s.userData.p) * dt * .12; s.position.x += Math.cos(t * .5 + s.userData.p) * dt * .08; });
        swing.forEach((g, i) => { g.rotation.z = Math.sin(t * .8 + i) * .035; });
        flies.forEach(f => { const i = f.userData.i, a = t * (.25 + i * .07) + i * 2.1; f.position.set(Math.cos(a) * (3 - i * .4), 2.2 + Math.sin(a * 2.3) * .5, Math.sin(a) * 4 - 1); f.rotation.y = -a; f.userData.wings.forEach((w, j) => { w.rotation.z = (j ? -1 : 1) * Math.sin(t * 14) * .8; }); });
      }
    });
    setPlants();
    return api3;
  }

  log(); render();
}

/* The lens picture: the plant seen from above, one big leaf per open leaf and a folded bud. */
function drawPlantTop(cv, n, seed) {
  const g = cv.getContext("2d"), r = rng(seed), spots = [];
  const bg = g.createRadialGradient(300, 300, 40, 300, 300, 330); bg.addColorStop(0, "#7a5134"); bg.addColorStop(.7, "#4a2e1b"); bg.addColorStop(1, "#24160c"); g.fillStyle = bg; g.fillRect(0, 0, 600, 600);
  for (let i = 0; i < 900; i++) { g.fillStyle = `hsla(${22 + r() * 18},40%,${10 + r() * 35}%,.8)`; g.beginPath(); g.arc(r() * 600, r() * 600, 1 + r() * 4, 0, 7); g.fill(); }
  const turn = r() * 6.283;
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * 6.283 + (r() - .5) * .25, len = 215 + r() * 25, wid = 72 + r() * 14 - n * 2;
    g.save(); g.translate(300, 300); g.rotate(a);
    g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 24; g.shadowOffsetY = 12;
    g.strokeStyle = "#5f9a3a"; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.lineTo(60, 0); g.stroke();
    const gr = g.createLinearGradient(50, -wid, len, wid); gr.addColorStop(0, "#2f7d32"); gr.addColorStop(.55, "#54ad43"); gr.addColorStop(1, "#8fd260");
    g.fillStyle = gr; g.beginPath(); g.moveTo(45, 0); g.bezierCurveTo(80, -wid * 1.45, len - 40, -wid, len + 15, 0); g.bezierCurveTo(len - 40, wid, 80, wid * 1.45, 45, 0); g.fill();
    g.shadowColor = "transparent"; g.strokeStyle = "rgba(214,245,170,.85)"; g.lineWidth = 4; g.beginPath(); g.moveTo(45, 0); g.quadraticCurveTo(len * .6, -8, len, 0); g.stroke();
    g.lineWidth = 2; for (let v = 1; v < 5; v++) [-1, 1].forEach(s => { const x = 55 + v * (len - 80) / 5; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 25, s * wid * .35, x + 45, s * wid * .62); g.stroke(); });
    for (let d = 0; d < 3; d++) { const x = 90 + r() * (len - 130), y = (r() - .5) * wid; const dg = g.createRadialGradient(x - 2, y - 2, 1, x, y, 8); dg.addColorStop(0, "rgba(255,255,255,.95)"); dg.addColorStop(1, "rgba(180,230,255,.15)"); g.fillStyle = dg; g.beginPath(); g.arc(x, y, 4 + r() * 4, 0, 7); g.fill(); }
    g.restore();
    spots.push({ x: 300 + Math.cos(a) * len * .7, y: 300 + Math.sin(a) * len * .7 });
  }
  g.save(); g.translate(300, 300);
  g.fillStyle = "#a7d96c"; [-.5, .5].forEach(a => { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 14, 42, 0, 0, 7); g.fill(); g.strokeStyle = "#5f9a3a"; g.lineWidth = 3; g.stroke(); g.restore(); });
  g.restore();
  spots.push({ x: 300, y: 300, bud: true });
  return spots;
}
