/* Lens Station: a field crew has mixed up the specimen gallery. Rebuild it with evidence from the microscope.
   All progress lives in api.state; the 3D scene and the eyepiece only read it. */
import { L, loadThree, hud, h, button, row, sfx, reduced, clamp, creditsHTML } from "../../../../../../engine/lab-kit.js?v=1";
import { buildWorld } from "./world.js?v=1";
import { POWERS, FIELD, ELODEA_CELL, draw, drawModel, blurFor, inFocus, offsetOnScreen, isGreen } from "./eyepiece.js?v=1";

const IDS = ["onion", "elodea", "cheek", "blood", "neuron", "amoeba"];
const NAMES = () => [L("Onion bulb skin", "Piel de cebolla"), L("Elodea pond-weed leaf", "Hoja de elodea"), L("Human cheek cells", "Células de la mejilla"), L("Red blood cells", "Glóbulos rojos"), L("Nerve cell", "Neurona"), L("Amoeba", "Ameba")];
const CLUES = () => ({
  onion: [["a", L("Box-shaped cells with firm walls and no green spots", "Células como cajas, con paredes firmes y sin puntos verdes")], ["b", L("Rows of walled cells packed with green spots", "Filas de células con pared llenas de puntos verdes")], ["c", L("One blob that lives alone and changes shape", "Una sola masa que vive sola y cambia de forma")]],
  elodea: [["a", L("Flat thin cells with a soft edge and one dark dot", "Células planas y finas, de borde blando y un punto oscuro")], ["b", L("Walled cells with many green spots inside", "Células con pared y muchos puntos verdes dentro")], ["c", L("Many small round discs with no wall", "Muchos discos pequeños y redondos sin pared")]],
  cheek: [["a", L("A tall wall around a large green centre", "Una pared alta alrededor de un centro verde grande")], ["b", L("Hundreds of small discs, pale in the middle", "Cientos de discos pequeños, claros en el centro")], ["c", L("A thin flat cell, soft irregular edge, no wall", "Una célula fina y plana, borde blando e irregular, sin pared")]],
  blood: [["a", L("Many small round discs, paler in the middle", "Muchos discos pequeños y redondos, más claros en el centro")], ["b", L("Long boxes lined up side by side with walls", "Cajas largas con pared, una al lado de otra")], ["c", L("One large shape reaching out in all directions", "Una forma grande que se estira en todas direcciones")]],
  neuron: [["a", L("Green spots packed around a square edge", "Puntos verdes apretados junto a un borde cuadrado")], ["b", L("A large cell body among many tiny dots of other cells", "Un cuerpo celular grande entre muchos puntitos de otras células")], ["c", L("Empty boxes where only the walls are left", "Cajas vacías en las que solo quedan las paredes")]],
  amoeba: [["a", L("A neat row of identical walled cells", "Una fila ordenada de células iguales con pared")], ["b", L("A smooth disc that is paler in the middle", "Un disco liso, más claro en el centro")], ["c", L("A single creature with bulging arms, living on its own", "Un solo ser con brazos abultados, que vive por sí mismo")]],
});
const RIGHT = { onion: "a", elodea: "b", cheek: "c", blood: "a", neuron: "b", amoeba: "c" };
const ORDER = [3, 5, 0, 4, 2, 1];            /* the crew's mixed-up trays */
const NAME_ORDER = [4, 2, 5, 1, 0, 3];       /* name cards in a fixed shuffled order */
const TRUTH = { cheek: { wall: false, chl: false }, onion: { wall: true, chl: false }, elodea: { wall: true, chl: true } };
const BAR = 15, CELL = 45;

const CSS = `
.ls .lk-msg:empty{display:none}
.ls .lk{overflow:clip}
.ls .lk-dock .lk-row>:not(button){text-transform:none}
.ls .lk-view{height:clamp(360px,68vh,660px)}
@media (min-width:900px){.ls .lk{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(19rem,1fr);align-items:start}.ls .lk-top,.ls .lk-banner{grid-column:1/-1}.ls .lk-view{position:sticky;top:70px}.ls .lk-dock{align-content:start;max-height:660px;overflow:auto}}
@media (max-width:899px){.ls .lk-view{position:sticky;top:60px;height:50vh;min-height:330px;z-index:5}}
.ls-cams{position:absolute;left:8px;right:8px;top:8px;display:flex;gap:6px;z-index:4;flex-wrap:wrap}
.ls-cams .lk-btn{min-height:40px;font-size:.74rem;background:rgba(8,12,24,.82);padding:.2em .7em}
.ls-eye{position:absolute;inset:54px 8px 58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;z-index:3;container-type:size}
.ls-eye[hidden]{display:none}
.ls-glass{position:relative;width:min(100cqw,calc(100cqh - 30px));aspect-ratio:1;border-radius:50%;overflow:hidden;border:10px solid #1d2733;box-shadow:0 0 0 3px #c9a050,0 18px 50px rgba(0,0,0,.6);background:#05070c;touch-action:none;cursor:grab}
.ls-glass:focus-visible{outline:4px solid #35d0ff;outline-offset:3px}
.ls-glass canvas{position:absolute;inset:0;width:100%!important;height:100%!important;transform:scale(1.03)}
.ls-glass .over{transform:none;pointer-events:none}
.ls-cap{font-weight:800;font-size:.74rem;background:rgba(8,12,24,.85);border-radius:9px;padding:.25em .7em;text-align:center}
.ls-say{margin:0;font-weight:700;color:#cfe0ff;font-size:.92rem;line-height:1.45}
.ls-step{margin:0;font-weight:900;font-size:1.08rem;color:#fff}
.ls-card{border:1px solid #2b3b60;border-radius:14px;padding:8px;background:#121b31;display:grid;gap:6px}
.ls-card img{width:100%;height:110px;object-fit:cover;border-radius:10px;display:block}
.ls-card.ok{border-color:#2bf0a0}
.ls-trays{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.ls-tray{padding:0;border:3px solid #33466f;border-radius:12px;overflow:hidden;background:#0b1120;cursor:pointer;color:#eef4ff;font:800 .68rem system-ui}
.ls-tray img{width:100%;height:62px;object-fit:cover;display:block}
.ls-tray span{display:block;padding:3px;min-height:2.6em}
.ls-tray[aria-pressed=true]{border-color:#ffd54a}
.ls-tray.ok{border-color:#2bf0a0}
.ls-measure{position:relative;width:100%;max-width:640px;touch-action:none;border-radius:16px;background:#f2efe4;box-shadow:0 18px 50px rgba(0,0,0,.55)}
.ls.hc .lk,.ls.hc .lk-dock,.ls.hc .lk-top,.ls.hc .ls-card{background:#000!important;color:#fff!important}
.ls.hc .lk-btn{background:#000;border:2px solid #fff;color:#fff}
.ls.hc .lk-btn[aria-pressed=true],.ls.hc .lk-btn.go{background:#ff0;color:#000;border-color:#ff0}
.ls.hc .ls-glass canvas:first-child{filter:contrast(1.35) saturate(1.2)}
.ls.flat .lk-view canvas:not(.ls-c){visibility:hidden}
.ls.nogal .lk .lk-view{height:150px;min-height:0}
@media (max-width:560px){.ls-eye{inset:96px 4px 76px}.ls-cams{gap:4px}.ls-cams .lk-btn{min-height:40px;font-size:.66rem;padding:.2em .45em}.ls .lk-msg{font-size:.76rem;padding:.45em .7em}}
`;

export function simulation(host, api) {
  host.classList.add("ls");
  const S = api.state;
  const def = { tab: "onion", view: "station", power: 40, focus: 20, off: [3.0, -2.2], outlined: false, traced: 0, green: [], model: false, cmp: {}, cmpOk: {},
    bars: 1, guess: 30, big: false, ruler: false, tries: [], tray: null, named: {}, clued: {}, lost: 0, hc: false, flat: false, seen: {} };
  for (const k in def) if (S[k] === undefined) S[k] = def[k];
  if (!document.getElementById("ls-css")) { const s = document.createElement("style"); s.id = "ls-css"; s.textContent = CSS; document.head.append(s); }
  loadThree().then(() => build(host, api, S));
}

function build(host, api, S) {
  const save = () => { log(); api.save(); };
  const ui = hud(host, { store: S, save, missions: [
    ["focus", L("Focus", "Enfoque")], ["inside", L("Inside a leaf", "Dentro de la hoja")], ["compare", L("Compare", "Comparar")], ["measure", L("Measure", "Medir")], ["gallery", L("Gallery", "Galería")]],
    ranks: [L("Visitor", "Visitante"), L("Slide handler", "Ayudante"), L("Lens operator", "Operador de lentes"), L("Cell tracker", "Rastreador de células"), L("Station microscopist", "Microscopista")] });

  const names = NAMES(); names.title = L("Specimen gallery", "Galería de muestras");
  const byId = id => names[IDS.indexOf(id)];
  const W = buildWorld(ui.view, names, IDS);
  if (!W) S.flat = true;

  /* ---------------- overlays on the view */
  const cams = h("div", "ls-cams");
  const VIEWS = [["station", L("Station", "Estación")], ["lens", L("Lens wheel", "Objetivos")], ["eye", L("Eyepiece", "Ocular")], ["gallery", L("Gallery", "Galería")]];
  const camBtns = VIEWS.map(([id, label]) => { const b = button(label, () => { setView(id); render(); }); b.dataset.v = id; return b; });
  const hcBtn = button(L("Contrast", "Contraste"), () => { S.hc = !S.hc; paintToggles(); save(); });
  const flatBtn = button(L("2D microscope", "Microscopio 2D"), () => { S.flat = !S.flat; if (S.flat) S.view = "eye"; paintToggles(); setView(S.view); render(); save(); });
  cams.append(...camBtns, hcBtn, flatBtn);
  const eye = h("div", "ls-eye"), glass = h("div", "ls-glass"), cv = document.createElement("canvas"), over = document.createElement("canvas"), cap = h("div", "ls-cap");
  cv.className = over.className = "ls-c"; over.classList.add("over");
  glass.tabIndex = 0; glass.setAttribute("role", "application");
  glass.setAttribute("aria-label", L("Eyepiece. Arrow keys move the slide, plus and minus turn the focus wheel.", "Ocular. Las flechas mueven la muestra, más y menos giran el enfoque."));
  glass.append(cv, over); eye.append(glass, cap);
  const mbox = h("div", "ls-eye"), mcv = document.createElement("canvas"); mcv.className = "ls-c ls-measure"; mbox.append(mcv);
  ui.view.append(cams, eye, mbox);
  if (window.__trailer) cams.style.display = "none";        /* clean picture for the recorder */
  function paintToggles() {
    host.classList.toggle("hc", S.hc); host.classList.toggle("flat", S.flat);
    hcBtn.setAttribute("aria-pressed", String(S.hc)); flatBtn.setAttribute("aria-pressed", String(S.flat));
  }

  function setView(v) {
    S.view = v;
    camBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    eye.hidden = v !== "eye"; mbox.hidden = v !== "measure";
    W && W.go(v);
    paintEye(); paintMeasure();
  }

  const M = { w: 640, h: 420 };
  /* ---------------- the eyepiece */
  const specimen = () => (S.tab === "inside" ? "elodea" : "onion");
  const spec = () => ({ name: specimen(), power: S.power, off: specimen() === "onion" ? S.off : [0, 0], ring: specimen() === "onion" });
  function paintEye() {
    W && W.set(S.power, S.focus);
    if (eye.hidden) return;
    const elo = specimen() === "elodea";
    over.width = over.height = 640;
    if (elo && S.model) {
      drawModel(cv, { wall: L("cell wall", "pared celular"), membrane: L("membrane", "membrana"), vacuole: L("vacuole", "vacuola"), chloro: L("chloroplasts", "cloroplastos"), nucleus: L("nucleus", "núcleo"), title: L("MODEL - not a photograph", "MODELO - no es una foto") });
      cv.style.filter = "none";
      cap.textContent = L("Drawn model of an Elodea cell", "Modelo dibujado de una célula de elodea");
      return;
    }
    draw(cv, spec());
    const blur = blurFor(S.power, S.focus);
    cv.style.filter = blur ? `blur(${blur.toFixed(1)}px)` : "none";
    cap.textContent = `${S.power}× · ${L("view", "campo")} ${L(FIELD[S.power], FIELD[S.power].replace(".", ","))} mm · ${inFocus(S.power, S.focus) ? L("in focus", "enfocado") : L("blurred", "borroso")} · ${(S.power === 400 ? L("real micrograph", "micrografía real") : L("built from a real micrograph", "hecho con una micrografía real"))}`;
    if (elo) {
      const g = over.getContext("2d");
      if (S.outlined || S.traced) {
        g.lineWidth = 7; g.strokeStyle = "#ff3fa4"; g.lineJoin = "round"; g.beginPath();
        for (let i = 0; i <= (S.outlined ? 4 : S.traced - 1); i++) { const p = ELODEA_CELL[i % 4]; i ? g.lineTo(p[0] * 640, p[1] * 640) : g.moveTo(p[0] * 640, p[1] * 640); }
        g.stroke();
      }
      if (S.power === 400 && !S.outlined) ELODEA_CELL.forEach((p, i) => {
        g.beginPath(); g.arc(p[0] * 640, p[1] * 640, 20, 0, 6.283); g.fillStyle = i === S.traced ? "#ffd54a" : i < S.traced ? "#ff3fa4" : "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#111"; g.stroke();
        g.fillStyle = "#111"; g.font = "900 24px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(i + 1, p[0] * 640, p[1] * 640 + 1);
      });
      S.green.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, 17, 0, 6.283); g.lineWidth = 5; g.strokeStyle = "#ffd54a"; g.stroke(); g.fillStyle = "#111"; g.fillRect(x + 9, y - 27, 22, 22); g.fillStyle = "#ffd54a"; g.font = "900 18px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(i + 1, x + 20, y - 15); });
    }
  }
  function pan(dx, dy) {                                  /* dx,dy as fractions of the field */
    if (specimen() !== "onion") return;
    const k = S.power / 400;
    const nx = S.off[0] + dx / k, ny = S.off[1] + dy / k, m = Math.min(1, 3.8 / (Math.hypot(nx, ny) || 1));   /* never push the cell right off the slide */
    S.off = [nx * m, ny * m];
    paintEye(); checkFocus(); live(); save();
  }
  function setFocus(v) { S.focus = clamp(Math.round(v), 0, 100); paintEye(); checkFocus(); live(); save(); }
  const centred = () => { const [x, y] = offsetOnScreen(S.off, S.power); return Math.hypot(x, y) < .12; };
  function setPower(p) {
    if (p === S.power) return;
    S.power = p; S.seen[specimen() + p] = true;
    if (specimen() === "onion") {
      const [x, y] = offsetOnScreen(S.off, p);
      if (Math.hypot(x, y) > .5) {                        /* lost: zoom gently back out */
        S.lost++; paintEye(); ui.msg(L("The cell slipped out of view. Zooming back: centre it first, then raise the power.", "La célula se salió del campo. Volvemos atrás: céntrala antes de subir el aumento."), "bad");
        setTimeout(() => { S.power = 40; paintEye(); render(); save(); }, reduced() ? 200 : 1400);
        save(); return;
      }
    }
    sfx("pop"); ui.msg(""); paintEye(); checkFocus(); render(); save();
  }
  function checkFocus() {
    if (specimen() === "onion" && S.power === 400 && centred() && inFocus(400, S.focus) && !S.explored.focus) {
      award("focus"); ui.msg(L("Clear outline! Sample stamped. You can see the walls and the edges are sharp.", "¡Contorno claro! Muestra sellada. Se ven las paredes y los bordes están nítidos."), "good"); render();
    }
  }
  function award(k) { if (ui.done(k)) { W && W.cheer(); W && W.st.punch(.93); save(); } }

  /* drag the slide, or tap on the leaf */
  let drag = null;
  glass.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; try { glass.setPointerCapture(e.pointerId); } catch (x) {} });
  glass.addEventListener("pointermove", e => { if (!drag) return; const r = glass.getBoundingClientRect(), dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); pan(dx / r.width, dy / r.height); });
  glass.addEventListener("pointerup", e => { if (drag && drag.moved < 9) { const r = cv.getBoundingClientRect(); tapLeaf((e.clientX - r.left) / r.width * 640, (e.clientY - r.top) / r.height * 640); } drag = null; });
  glass.addEventListener("pointercancel", () => drag = null);
  glass.addEventListener("keydown", e => {
    const m = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key];
    if (m) { e.preventDefault(); pan(...m); }
    if (e.key === "+" || e.key === "=") setFocus(S.focus + 2);
    if (e.key === "-") setFocus(S.focus - 2);
  });
  function tapLeaf(x, y) {
    if (specimen() !== "elodea" || S.model) return;
    if (S.power !== 400 || !inFocus(400, S.focus)) { ui.msg(L("Go to 400× and focus first, so you can trust what you tap.", "Pasa a 400× y enfoca primero, para fiarte de lo que tocas."), "bad"); return; }
    if (!S.outlined) {
      const near = ELODEA_CELL.findIndex(p => Math.hypot(p[0] * 640 - x, p[1] * 640 - y) < 44);
      if (near === S.traced) traceNext(); else ui.msg(L(`Trace the wall in order: tap dot ${S.traced + 1}.`, `Sigue la pared en orden: toca el punto ${S.traced + 1}.`), "bad");
      return;
    }
    addGreen(x, y);
  }
  function traceNext() {
    S.traced++; sfx("tick");
    if (S.traced >= 4) { S.outlined = true; S.traced = 4; ui.msg(L("Wall traced. It goes all round one cell. Now tap five green spots.", "Pared trazada. Rodea una célula entera. Ahora toca cinco puntos verdes."), "good"); }
    paintEye(); render(); save();
  }
  function addGreen(x, y) {
    if (S.green.length >= 5) return;
    if (!isGreen(cv, x, y)) { ui.msg(L("That spot is not green. Try a small green oval.", "Ese punto no es verde. Busca un óvalo verde pequeño."), "bad"); return; }
    if (S.green.some(([a, b]) => Math.hypot(a - x, b - y) < 26)) { ui.msg(L("You already counted that one.", "Ese ya lo contaste."), "bad"); return; }
    S.green.push([Math.round(x), Math.round(y)]); sfx("pop");
    if (S.green.length === 5) ui.msg(L("Five green spots observed. In plant cells these are chloroplasts, where light is collected.", "Cinco puntos verdes observados. En las plantas son cloroplastos, donde se capta la luz."), "good");
    paintEye(); render(); save();
  }
  function findGreen() {                                  /* keyboard route: scan for the next green spot */
    if (S.power !== 400 || !inFocus(400, S.focus)) { ui.msg(L("Go to 400× and focus first.", "Pasa a 400× y enfoca primero."), "bad"); return; }
    for (let n = 0; n < 400; n++) {
      const x = 120 + (n * 137) % 400, y = 120 + (n * 223) % 400;
      if (isGreen(cv, x, y) && !S.green.some(([a, b]) => Math.hypot(a - x, b - y) < 60)) { addGreen(x, y); return; }
    }
  }

  /* ---------------- measuring overlay */
  function paintMeasure() {
    if (mbox.hidden) return;
    mcv.width = M.w; mcv.height = M.h;
    const g = mcv.getContext("2d"), u = S.big ? 12 : 8;          /* pixels per micrometre */
    const x0 = (M.w - CELL * u) / 2;
    g.fillStyle = "#f2efe4"; g.fillRect(0, 0, M.w, M.h);
    g.fillStyle = "#3a2a10"; g.font = "900 24px system-ui"; g.textAlign = "center";
    g.fillText(L("Model cell (a drawing)", "Célula modelo (un dibujo)"), M.w / 2, 44);
    g.beginPath(); g.roundRect ? g.roundRect(x0, 80, CELL * u, 120, 34) : g.rect(x0, 80, CELL * u, 120); g.fillStyle = "#c9ecc0"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#3f7a39"; g.stroke();
    g.fillStyle = "#8a62c9"; g.beginPath(); g.arc(x0 + 14 * u, 140, 24, 0, 6.283); g.fill();
    for (let i = 0; i < S.bars; i++) {
      const x = x0 + i * BAR * u;
      g.fillStyle = i % 2 ? "#23506e" : "#101820"; g.fillRect(x, 232, BAR * u, 22);
      g.fillStyle = "#101820"; g.font = "800 22px system-ui"; g.fillText("15 µm", x + BAR * u / 2, 284);
    }
    g.setLineDash([6, 8]); g.strokeStyle = "#c0392b"; g.lineWidth = 3; [x0, x0 + CELL * u].forEach(x => { g.beginPath(); g.moveTo(x, 80); g.lineTo(x, 300); g.stroke(); }); g.setLineDash([]);
    if (S.ruler) {
      g.fillStyle = "#f6e27a"; g.fillRect(x0 - 8, 316, CELL * u + 16, 62); g.fillStyle = "#222";
      for (let i = 0; i <= CELL; i++) g.fillRect(x0 + i * u - 1, 316, 2, i % 5 ? 12 : 26);
      g.font = "800 19px system-ui"; for (let i = 0; i <= CELL; i += 15) g.fillText(i, x0 + i * u, 368);
    }
    g.font = "900 24px system-ui"; g.fillStyle = "#3a2a10"; g.fillText(S.big ? L("Enlarged: cell and bar grew together", "Ampliado: célula y barra crecen juntas") : L("One bar = 15 µm", "Una barra = 15 µm"), M.w / 2, 406);
  }
  mcv.addEventListener("pointerdown", e => { const r = mcv.getBoundingClientRect(); if ((e.clientY - r.top) / r.height * M.h < 310) addBar(1); });
  function addBar(d) { S.bars = clamp(S.bars + d, 1, 3); sfx("pop"); paintMeasure(); render(); save(); }
  function checkGuess() {
    S.tries.push(S.guess);
    if (S.guess === CELL) { award("measure"); ui.msg(L("Three bars of 15 µm make 45 µm. A good estimate.", "Tres barras de 15 µm son 45 µm. Buena estimación."), "good"); }
    else ui.msg(L("Not yet. Lay bars end to end until they reach the far side, then add their lengths.", "Todavía no. Pon barras una tras otra hasta el otro extremo y suma sus longitudes."), "bad");
    render(); save();
  }

  /* ---------------- the dock */
  const TABS = [["onion", L("1 Onion", "1 Cebolla"), "focus"], ["inside", L("2 Leaf", "2 Hoja"), "inside"], ["compare", L("3 Compare", "3 Comparar"), "compare"], ["measure", L("4 Measure", "4 Medir"), "measure"], ["gallery", L("5 Gallery", "5 Galería"), "gallery"]];
  function go(tab) {
    if (tab !== S.tab) ui.msg("");
    S.tab = tab;
    if (tab === "onion" || tab === "inside") setView(S.view === "station" || S.view === "gallery" || S.view === "measure" ? "eye" : S.view);
    else setView(tab === "measure" ? "measure" : tab === "gallery" ? (S.flat ? "eye" : "gallery") : "station");
    if (tab === "gallery" && S.flat) eye.hidden = true;
    host.classList.toggle("nogal", S.flat && tab === "gallery");
    render(); save();
  }
  let liveEl = null;
  function live() {
    if (!liveEl || !liveEl.isConnected) return;
    const f = inFocus(S.power, S.focus), c = centred();
    liveEl.textContent = specimen() === "onion"
      ? `${c ? L("Centred ✓", "Centrada ✓") : L("Not centred: drag the slide", "Sin centrar: arrastra la muestra")} · ${f ? L("Sharp ✓", "Nítido ✓") : L("Blurred: turn the focus wheel", "Borroso: gira el enfoque")}`
      : f ? L("Sharp ✓", "Nítido ✓") : L("Blurred: turn the focus wheel", "Borroso: gira el enfoque");
    const i = ui.dock.querySelector("input[type=range]"); if (i && +i.value !== S.focus) i.value = S.focus;
  }
  function focusControls() {
    const pw = row(L("Objective lens", "Objetivo"), ...POWERS.map(p => { const b = button(p + "×", () => { setView("eye"); setPower(p); }); b.setAttribute("aria-pressed", String(S.power === p)); return b; }));
    const lab = h("label", "lk-slide"), t = h("span", null, L("Focus wheel", "Rueda de enfoque")), i = document.createElement("input");
    i.type = "range"; i.min = 0; i.max = 100; i.value = S.focus; i.addEventListener("input", () => { if (eye.hidden) setView("eye"); setFocus(+i.value); }); lab.append(t, i);
    liveEl = h("p", "lk-note"); liveEl.setAttribute("aria-live", "off");
    return [pw, lab, liveEl];
  }
  const step = (t, s) => [h("p", "ls-step", t), h("p", "ls-say", s)];
  const next = (tab, label) => button(label, () => go(tab), "go");

  function render() {
    const nav = row(L("Stations (explore in any order)", "Puestos (en el orden que quieras)"), ...TABS.map(([id, label, m]) => { const b = button(label + (S.explored[m] ? " ✓" : ""), () => go(id)); b.setAttribute("aria-pressed", String(S.tab === id)); return b; }));
    ui.dock.textContent = ""; ui.dock.append(nav); liveEl = null;
    const D = (...k) => ui.dock.append(...k);
    if (S.tab === "onion") {
      D(...step(L("Find one cell and bring it into focus", "Busca una célula y enfócala"), L("The field crew marked one onion cell with a speck of ink. Start at 40×. Drag it to the middle, turn the focus wheel, then raise the power.", "El equipo marcó una célula de cebolla con una mota de tinta. Empieza en 40×. Llévala al centro, gira el enfoque y sube el aumento.")), ...focusControls(),
        row(L("Move the slide", "Mover la muestra"), ...[["←", -.1, 0], ["→", .1, 0], ["↑", 0, -.1], ["↓", 0, .1]].map(([a, x, y]) => { const b = button(a, () => { setView("eye"); pan(x, y); }); b.setAttribute("aria-label", L("Move slide ", "Mover ") + a); return b; })));
      if (S.power === 400) D(h("p", "lk-note", L("The field is much smaller now, so the cell fills more of it. The cell itself has not changed size.", "El campo es mucho más pequeño, así que la célula ocupa más. La célula no ha cambiado de tamaño.")));
      if (S.explored.focus) D(row(null, next("inside", L("Next: look inside a leaf", "Siguiente: dentro de una hoja"))));
    } else if (S.tab === "inside") {
      D(...step(L("Look inside an Elodea leaf", "Mira dentro de una hoja de elodea"), L("Go to 400×, focus, trace one cell wall, then tap five green spots.", "Pasa a 400×, enfoca, sigue la pared de una célula y toca cinco puntos verdes.")), ...focusControls());
      if (!S.outlined) D(row(L("Wall", "Pared"), button(L(`Trace to dot ${S.traced + 1}`, `Trazar hasta el punto ${S.traced + 1}`), () => { setView("eye"); if (S.power === 400 && inFocus(400, S.focus)) traceNext(); else ui.msg(L("Go to 400× and focus first.", "Pasa a 400× y enfoca primero."), "bad"); })));
      else if (S.green.length < 5) D(row(L(`Green spots: ${S.green.length} of 5`, `Puntos verdes: ${S.green.length} de 5`), button(L("Mark a green spot for me to check", "Marcar un punto verde"), () => { setView("eye"); findGreen(); })));
      if (S.green.length >= 5) {
        D(h("p", "lk-note", L("An ordinary microscope picture cannot show the thin cell membrane. To see where it sits, open the model.", "Una imagen de microscopio corriente no muestra la fina membrana. Para ver dónde está, abre el modelo.")),
          row(L("Model", "Modelo"), button(S.model ? L("Back to the micrograph", "Volver a la micrografía") : L("Open the labelled model", "Abrir el modelo con nombres"), () => { S.model = !S.model; setView("eye"); if (S.model) { S.sawModel = true; award("inside"); ui.msg(L("In the model: membrane just inside the wall, a large vacuole, chloroplasts round the edge.", "En el modelo: la membrana justo dentro de la pared, una gran vacuola y cloroplastos alrededor."), "good"); } render(); save(); }, "go")));
        if (S.explored.inside) D(row(null, next("compare", L("Next: compare three cells", "Siguiente: compara tres células"))));
      }
    } else if (S.tab === "compare") {
      D(...step(L("Which cells have what?", "¿Qué tiene cada célula?"), L("Look at each real micrograph, then choose yes or no.", "Mira cada micrografía real y elige sí o no.")));
      ["cheek", "onion", "elodea"].forEach(id => {
        const card = h("div", "ls-card" + (S.cmpOk[id] ? " ok" : "")), im = new Image(); im.src = `photos/${id}.jpg`; im.alt = byId(id);
        const v = S.cmp[id] || (S.cmp[id] = {});
        const yn = (key, label) => row(label, ...[[true, L("Yes", "Sí")], [false, "No"]].map(([val, txt]) => { const b = button(txt, () => { v[key] = val; S.cmpOk[id] = false; render(); save(); }); b.setAttribute("aria-pressed", String(v[key] === val)); b.setAttribute("aria-label", `${byId(id)}, ${label}: ${txt}`); return b; }));
        card.append(h("b", null, byId(id) + (S.cmpOk[id] ? " ✓" : "")), im, yn("wall", L("Cell wall?", "¿Pared celular?")), yn("chl", L("Green chloroplasts?", "¿Cloroplastos verdes?")));
        D(card);
      });
      D(row(null, button(L("Check my table", "Comprobar mi tabla"), () => {
        let ok = 0;
        for (const id in TRUTH) { const v = S.cmp[id] || {}; S.cmpOk[id] = v.wall === TRUTH[id].wall && v.chl === TRUTH[id].chl; if (S.cmpOk[id]) ok++; }
        if (ok === 3) { award("compare"); ui.msg(L("All three right. A plant cell from an underground bulb can have a wall and no chloroplasts.", "Las tres bien. Una célula de un bulbo bajo tierra puede tener pared y no tener cloroplastos."), "good"); }
        else ui.msg(L(`${ok} of 3 right. Look at the edges and at the colour again.`, `${ok} de 3 bien. Mira otra vez los bordes y el color.`), "bad");
        render(); save();
      }, "go")));
      if (S.explored.compare) D(row(null, next("measure", L("Next: measure a cell", "Siguiente: mide una célula"))));
    } else if (S.tab === "measure") {
      D(...step(L("How long is the model cell?", "¿Cuánto mide la célula modelo?"), L("The bar stands for 15 µm (micrometres: thousandths of a millimetre). Lay copies end to end, then estimate.", "La barra representa 15 µm (micrómetros: milésimas de milímetro). Pon copias seguidas y estima.")),
        row(L(`Scale bars laid: ${S.bars}`, `Barras puestas: ${S.bars}`), button(L("Add a bar", "Añadir barra"), () => addBar(1)), button(L("Remove a bar", "Quitar barra"), () => addBar(-1))),
        row(L("Tools", "Herramientas"), ...[["big", L("Enlarge", "Ampliar")], ["ruler", L("Ruler", "Regla")]].map(([k, label]) => { const b = button(label, () => { S[k] = !S[k]; paintMeasure(); render(); save(); }); b.setAttribute("aria-pressed", String(S[k])); return b; })),
        row(L(`My estimate: ${S.guess} µm`, `Mi estimación: ${S.guess} µm`), button("−5", () => { S.guess = clamp(S.guess - 5, 5, 90); render(); save(); }), button("+5", () => { S.guess = clamp(S.guess + 5, 5, 90); render(); save(); }), button(L("Check", "Comprobar"), checkGuess, "go")));
      if (S.explored.measure) D(row(null, next("gallery", L("Next: rebuild the gallery", "Siguiente: rehaz la galería"))));
    } else {
      D(...step(L("Rebuild the gallery", "Rehaz la galería"), L("Pick a tray. Choose its name, and the evidence that supports the name.", "Elige una bandeja. Ponle nombre y elige la prueba que lo apoya.")));
      const trays = h("div", "ls-trays");
      ORDER.forEach((n, pos) => {
        const id = IDS[n], done = S.named[id] && S.clued[id];
        const b = h("button", "ls-tray" + (done ? " ok" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(S.tray === id));
        const im = new Image(); im.src = `photos/${id}.jpg`; im.alt = L(`Tray ${pos + 1} micrograph`, `Micrografía de la bandeja ${pos + 1}`);
        b.append(im, h("span", null, done ? byId(id) + " ✓" : S.named[id] ? byId(id) + " ?" : L("Tray ", "Bandeja ") + (pos + 1)));
        b.addEventListener("click", () => { sfx("tick"); S.tray = id; render(); save(); });
        trays.append(b);
      });
      D(trays);
      const id = S.tray;
      if (id && !(S.named[id] && S.clued[id])) {
        const big = new Image(); big.src = `photos/${id}.jpg`; big.alt = L("The chosen micrograph, larger", "La micrografía elegida, ampliada"); big.style.cssText = "width:100%;border-radius:12px";
        D(big);
        if (id === "neuron") D(h("p", "lk-note", L("This thin slice shows the cell body. Its long fibres run out of the slice.", "Este corte fino muestra el cuerpo de la célula. Sus largas fibras salen del corte.")));
        if (!S.named[id]) D(row(L("1. Name it", "1. Ponle nombre"), ...NAME_ORDER.filter(n => !(S.named[IDS[n]])).map(n => button(names[n], () => {
          if (IDS[n] === id) { S.named[id] = true; sfx("ok"); ui.msg(L("The name fits. Now choose your evidence.", "El nombre encaja. Ahora elige tu prueba."), "good"); }
          else { S.lost++; ui.msg(L("That name does not fit what this micrograph shows. Look at the shape, edge and colour.", "Ese nombre no encaja con lo que se ve. Fíjate en la forma, el borde y el color."), "bad"); }
          render(); save();
        }))));
        else D(row(L("2. What shows it?", "2. ¿Qué lo demuestra?"), ...CLUES()[id].map(([k, text]) => button(text, () => {
          if (k === RIGHT[id]) {
            S.clued[id] = true; S.tray = null; sfx("win"); ui.msg(L(`${byId(id)} is back on the wall, with its evidence.`, `${byId(id)}: de vuelta en la pared, con su prueba.`), "good");
            paintFrames(); if (IDS.every(x => S.clued[x])) { award("gallery"); if (!S.flat) setView("gallery"); }
          } else ui.msg(L("That is not what this picture shows.", "Eso no es lo que muestra esta imagen."), "bad");
          render(); save();
        }))));
      }
      if (IDS.every(x => S.clued[x])) D(h("p", "lk-note", L("The gallery is restored. Now take the eight checks below.", "La galería está restaurada. Ahora haz las ocho preguntas de abajo.")));
      D(h("p", "ls-say", L("Micrographs: Wikimedia Commons (credits below).", "Micrografías: Wikimedia Commons (créditos abajo).")));
    }
    live();
  }
  function paintFrames() { W && W.frames(IDS.map(id => S.clued[id] ? 2 : 1)); }

  /* ---------------- evidence printed in the PDF */
  function log() {
    const yes = v => v ? L("yes", "sí") : "no";
    const tabs = [];
    const seen = [];
    if (Object.keys(S.seen).length || S.explored.focus) seen.push([byId("onion"), POWERS.filter(p => S.seen["onion" + p] || p === 40).map(p => p + "×").join(", "), S.explored.focus ? L("centred and in focus", "centrada y enfocada") : L("not yet focused", "sin enfocar")]);
    if (S.green.length || S.outlined) seen.push([byId("elodea"), POWERS.filter(p => S.seen["elodea" + p] || p === 400).map(p => p + "×").join(", "), L(`wall traced: ${yes(S.outlined)}; green spots marked: ${S.green.length}`, `pared trazada: ${yes(S.outlined)}; puntos verdes: ${S.green.length}`)]);
    IDS.filter(id => S.clued[id]).forEach(id => seen.push([byId(id), L("gallery", "galería"), CLUES()[id].find(c => c[0] === RIGHT[id])[1]]));
    if (seen.length) tabs.push({ title: L("Specimen views", "Muestras observadas"), cols: [L("Specimen", "Muestra"), L("Viewed at", "Visto a"), L("Evidence", "Prueba")], rows: seen });
    const cmp = Object.keys(TRUTH).filter(id => S.cmpOk[id]).map(id => [byId(id), yes(TRUTH[id].wall), yes(TRUTH[id].chl)]);
    if (cmp.length) tabs.push({ title: L("Comparison table (checked)", "Tabla comparativa (comprobada)"), cols: [L("Cell", "Célula"), L("Wall", "Pared"), L("Chloroplasts", "Cloroplastos")], rows: cmp });
    if (S.tries.length) tabs.push({ title: L("Scale attempts (bar = 15 um)", "Intentos de medida (barra = 15 um)"), cols: [L("Attempt", "Intento"), L("Estimate", "Estimación"), L("Result", "Resultado")], rows: S.tries.map((v, i) => [String(i + 1), v + " um", v === CELL ? L("correct", "correcto") : L("try again", "repetir")]) });
    S.labLog = tabs;
  }

  const cred = h("p", "q__hint"); cred.style.margin = "8px 12px";
  fetch("photos/credits.json").then(r => r.json()).then(c => { cred.innerHTML = creditsHTML(IDS.map(id => [byId(id), c[id].author, c[id].license, c[id].page])); }).catch(() => {});
  host.append(cred);
  paintToggles();
  host.classList.toggle("nogal", S.flat && S.tab === "gallery");
  W && W.frames(IDS.map(id => S.clued[id] ? 2 : 1));
  if (!W && S.view !== "measure") S.view = "eye";
  setView(S.view); render();
  if (S.tab === "onion" && !S.explored.focus && S.view === "station") ui.msg(L("A field crew mixed up the specimens. Start at station 1.", "El equipo de campo mezcló las muestras. Empieza en el puesto 1."));
  ui.view.addEventListener("ls-pick", () => { go(S.tab === "inside" ? "inside" : "onion"); });
}
