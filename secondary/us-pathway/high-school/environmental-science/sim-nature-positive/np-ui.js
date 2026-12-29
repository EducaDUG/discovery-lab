/* Nature Positive - the game screen: HUD, tools, panels, guidance, field work, reviews and saving. */
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { sfx, muteButton } from "../../../../../engine/game/audio.js?v=29";
import { N, YEARS, T, TYPE, GOODS, B, BUILD_ORDER, CATS, ZONES, SPECIES, HIERARCHY, CHAPTERS, EVENTS } from "./np-data.js?v=1";
import * as E from "./np-sim.js?v=1";
import { createScene } from "./np-scene.js?v=1";
import { DILEMMAS, CONCEPTS, CRITTERS, applyOption } from "./np-cards.js?v=1";
import { CSS } from "./np-style.js?v=1";

const es = () => getLang() === "es";
const L = (en, sp) => (es() ? sp : en);
const P = (a) => a[es() ? 1 : 0];
const $ = (n) => "$" + Math.round(n).toLocaleString("en-US");
const PH = (id) => new URL(`./photos/${id}.jpg`, import.meta.url).href;
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "html") e.innerHTML = v; else if (k === "class") e.className = v; else e.setAttribute(k, v === true ? "" : v); }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
};
const svg = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  pause: svg('<path d="M9 5v14M15 5v14"/>'), play: svg('<path d="m7 5 12 7-12 7z"/>'), fast: svg('<path d="m4 6 8 6-8 6zM13 6l8 6-8 6z"/>'), next: svg('<path d="m6 5 10 7-10 7zM19 5v14"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), close: svg('<path d="M6 6l12 12M18 6 6 18"/>'), home: svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), minus: svg('<path d="M5 12h14"/>'), turn: svg('<path d="M20 11a8 8 0 1 0-2 6"/><path d="M20 4v7h-7"/>'), person: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'), heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/>'), coin: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.500 10h4a1.500 1.500 0 0 1 0 3h-3"/>'), leaf: svg('<path d="M5 19c0-9 6-14 14-14 0 9-5 14-14 14zM5 19l8-8"/>'), book: svg('<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13"/>'),
};
const GOODCOL = { food: "#e2b93b", timber: "#8b5e34", planks: "#d79b55", stone: "#9a968c", clay: "#b4603a", bricks: "#a8503a", ore: "#596879", tools: "#4f8fa8" };

export function launchGame(sim, { onClose } = {}) {
  if (document.querySelector(".np")) return;
  if (!document.getElementById("np-css")) document.head.append(h("style", { id: "np-css", html: CSS }));
  if (!window.THREE) {
    const s = h("script", { src: new URL("../../../../../engine/vendor/three.min.js", import.meta.url).href });
    s.onload = s.onerror = () => run(sim, onClose); document.head.append(s);
  } else run(sim, onClose);
}

function run(sim, onClose) {
  let s = E.deserialize(sim.state.game) || null;
  const fresh = !s;
  if (fresh) s = E.newGame();
  s.flags = s.flags || { cards: {}, field: {}, concepts: {}, reflections: [], seen: {}, recorded: {}, tut: 0 };
  const F = () => s.flags;
  let speed = 0, yearClock = 0, tool = null, tab = "build", brush = 1, cursor = s.hall, pending = null, overlay = "", modalStack = 0, scene = null, dead = false, seeds = null, waterPick = null;
  const low = (() => { try { return localStorage.getItem("np-low") === "1"; } catch { return false; } })();

  /* ---------- skeleton ---------- */
  const el = {};
  const root = h("div", { class: "np", role: "application", "aria-label": "Nature Positive" });
  el.map = h("div", { class: "np-map", tabindex: "0", "aria-label": L("Valley map. Arrow keys move the cursor, Enter selects, plus and minus zoom, Q and E rotate.", "Mapa del valle. Las flechas mueven el cursor, Intro selecciona, más y menos hacen zoom, Q y E giran.") });
  el.top = h("header", { class: "np-top" }); el.meters = h("div", { class: "np-meters" }); el.goods = h("div", { class: "np-goods" });
  el.advisor = h("div", { class: "np-advisor", "aria-live": "polite" }); el.panel = h("aside", { class: "np-panel", hidden: true }); el.tray = h("nav", { class: "np-tray", "aria-label": L("Tools", "Herramientas") });
  el.toasts = h("div", { class: "np-toasts", "aria-live": "polite" }); el.view = h("div", { class: "np-view" }); el.modals = h("div", { class: "np-modals" });
  root.append(el.map, el.top, el.meters, el.goods, el.advisor, el.view, el.panel, el.tray, el.toasts, el.modals);
  document.body.append(root);
  const prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";

  /* ---------- little helpers ---------- */
  const toast = (msg, kind = "") => { const t = h("div", { class: "np-toast " + kind }, msg); el.toasts.append(t); setTimeout(() => t.remove(), 5200); while (el.toasts.children.length > 3) el.toasts.firstChild.remove(); };
  const ibtn = (title, body) => h("button", { class: "np-i", type: "button", "aria-label": L("What is this: ", "Qué es: ") + title, onclick: (e) => { e.stopPropagation(); sfx.play("click"); modal(title, [h("p", {}, body)]); } }, "i");
  function modal(title, body, buttons, opts = {}) {
    modalStack++;
    const prev = document.activeElement;
    const close = () => { if (!wrap.isConnected) return; wrap.remove(); modalStack--; prev?.focus?.({ preventScroll: true }); opts.onClose?.(); if (!modalStack) refreshAll(); };
    const btns = (buttons || [{ label: L("Got it", "Entendido"), cls: "go" }]).map((b) => h("button", { type: "button", class: "np-btn " + (b.cls || ""), disabled: b.disabled, onclick: () => { sfx.play("click"); if (b.keep) b.fn?.(); else { close(); b.fn?.(); } } }, b.label));
    const box = h("div", { class: "np-modal " + (opts.wide ? "wide" : ""), role: "dialog", "aria-modal": "true", "aria-label": title },
      h("div", { class: "np-modal__head" }, h("h2", {}, title), opts.noX ? null : h("button", { type: "button", class: "np-x", "aria-label": L("Close", "Cerrar"), onclick: close, html: IC.close })),
      h("div", { class: "np-modal__body" }, body), h("div", { class: "np-modal__foot" }, btns));
    const wrap = h("div", { class: "np-veil" }, box);
    wrap.close = close; wrap.noX = opts.noX;
    el.modals.append(wrap);
    requestAnimationFrame(() => { (box.querySelector(".np-btn.go") || box.querySelector("button"))?.focus({ preventScroll: true }); box.querySelector(".np-modal__body").scrollTop = 0; });
    return close;
  }
  function save() { if (dead) return; sim.state.game = E.serialize(s); sim.saveState(); }
  function concept(id, quiet) { if (F().concepts[id]) return; F().concepts[id] = s.year + 1; const c = CONCEPTS.find((x) => x.id === id); if (!quiet) toast(L("Field guide: ", "Guía de campo: ") + P(c.n), "gold"); }
  const water = () => E.waterQuality(s);
  function sync(anim = true) { const w = water(); scene.sync(s, w.tile, { animate: anim }); }

  /* ---------- HUD ---------- */
  const SEASONS = [["Spring", "Primavera"], ["Summer", "Verano"], ["Autumn", "Otoño"], ["Winter", "Invierno"]];
  function stat(icon, value, label, info) { return h("div", { class: "np-stat" }, h("span", { class: "np-stat__ic", html: icon }), h("span", {}, h("b", {}, value), h("small", {}, label)), ibtn(label, info)); }
  function paintTop() {
    const season = SEASONS[Math.floor((yearClock % 1) * 4)];
    el.top.replaceChildren(
      h("button", { type: "button", class: "np-iconbtn", "aria-label": L("Leave the game (progress is saved)", "Salir del juego (se guarda el progreso)"), title: L("Leave (saved)", "Salir (guardado)"), onclick: exit, html: IC.close }),
      h("div", { class: "np-year" }, h("b", {}, L("Year ", "Año ") + s.year), h("small", {}, (s.sandbox ? L("Free play", "Juego libre") : L("of 50", "de 50")) + " · " + P(season))),
      stat(IC.coin, $(s.cash), L("Treasury", "Tesorería"), L("Money the town has in the bank. It comes from selling goods and from taxes, and pays wages, upkeep, imports and conservation. It can never go below zero: unpaid work simply stops.", "El dinero del pueblo. Viene de ventas e impuestos y paga sueldos, mantenimiento, importaciones y conservación. Nunca baja de cero: lo que no se paga, se detiene.")),
      stat(IC.person, `${s.pop}/${E.capacity(s)}`, L("Residents / homes", "Habitantes / plazas"), L("People living in town / beds available. People arrive when there are homes, food and work. About 7 in 10 residents are workers.", "Personas en el pueblo / plazas de vivienda. Llega gente si hay casa, comida y trabajo. Unas 7 de cada 10 trabajan.")),
      stat(IC.heart, s.wellbeing + "%", L("Wellbeing", "Bienestar"), L("How content people are: enough food, a home, work, school, clean water and nature near their houses.", "Cómo de contenta está la gente: comida, casa, trabajo, escuela, agua limpia y naturaleza cerca de casa.")),
      h("div", { class: "np-time", role: "group", "aria-label": L("Time controls", "Control del tiempo") },
        ...[[0, IC.pause, L("Pause", "Pausa")], [1, IC.play, L("Play", "Jugar")], [3, IC.fast, L("Fast", "Rápido")]].map(([v, ic, lab]) => h("button", { type: "button", class: "np-iconbtn" + (speed === v ? " on" : ""), "aria-pressed": speed === v ? "true" : "false", "aria-label": lab, title: lab, onclick: () => setSpeed(v), html: ic })),
        h("button", { type: "button", class: "np-iconbtn year", "aria-label": L("Advance one year", "Avanzar un año"), title: L("Advance one year", "Avanzar un año"), onclick: () => { setSpeed(0); advance(); }, html: IC.next + `<span>${L("+1 year", "+1 año")}</span>` })),
      h("button", { type: "button", class: "np-iconbtn", "aria-label": L("Restart the game", "Reiniciar la partida"), title: L("Restart", "Reiniciar"), onclick: () => { setSpeed(0); confirmRestart(); }, html: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>') }),
      h("button", { type: "button", class: "np-iconbtn", "aria-label": L("Menu", "Menú"), title: L("Menu", "Menú"), onclick: menu, html: IC.menu }),
    );
  }
  const DOM = [["economy", IC.coin, ["Economy", "Economía"]], ["community", IC.person, ["Community", "Comunidad"]], ["nature", IC.leaf, ["Nature", "Naturaleza"]]];
  function paintMeters() {
    const g = s.gates;
    el.meters.replaceChildren(...DOM.map(([id, ic, n]) => {
      const list = g[id].list, met = list.filter((x) => x[0]).length;
      const value = id === "nature" ? s.ix.nature : null;
      return h("button", { type: "button", class: `np-meter ${id} ${g[id].ok ? "ok" : ""}`, onclick: () => scorecard(id), "aria-label": `${P(n)}: ${met} ${L("of", "de")} ${list.length} ${L("goals met", "objetivos cumplidos")}` },
        h("span", { class: "np-meter__ic", html: ic }),
        h("span", { class: "np-meter__t" }, h("b", {}, P(n)), h("small", {}, value != null ? L(`index ${value} (start 100)`, `índice ${value} (inicio 100)`) : `${met}/${list.length} ${L("goals", "metas")}`)),
        h("span", { class: "np-meter__bar" }, h("i", { style: `width:${(met / list.length) * 100}%` })),
        h("span", { class: "np-meter__tag" }, g[id].ok ? "✓" : `${met}/${list.length}`));
    }));
  }
  function paintGoods() {
    el.goods.replaceChildren(...GOODS.filter((g) => s.stock[g.id] > 0 || ["food", "timber", "planks", "stone"].includes(g.id)).map((g) =>
      h("button", { type: "button", class: "np-good", title: P(g.n), onclick: () => ledger() }, h("i", { style: `background:${GOODCOL[g.id]}` }), h("b", {}, Math.round(s.stock[g.id])), h("small", {}, P(g.n)))),
      ibtn(L("Stores", "Almacén"), L(`Goods in storage (limit ${E.storeCap(s)} of each). Buildings use them as materials; anything above your reserve is sold automatically. Open the ledger to change that.`, `Recursos almacenados (máximo ${E.storeCap(s)} de cada uno). Sirven como materiales; lo que supere tu reserva se vende solo. Cambia esto en el libro de cuentas.`)));
  }

  /* ---------- guidance ---------- */
  function advice() {
    const f = F(), made = s.last ? s.last.made.food : s.tiles.filter((k) => k.b === "farm").length * 16;
    const houses = E.capacity(s), jobs = E.jobsFor(s), work = E.workforce(s), has = (t) => s.tiles.some((k) => k.b === t);
    if (s.finished && !s.sandbox) return [L("Year 50 reached. Open your final report.", "Has llegado al año 50. Abre tu informe final."), () => finalReport()];
    if (seeds) return [L(`Seed walk: tap the glowing old woodland parcels (${seeds.got}/5).`, `Recogida de semillas: toca las parcelas de bosque viejo iluminadas (${seeds.got}/5).`), () => scene.focus(seeds.spots[0], 14)];
    if (waterPick) return [L(`Water survey: tap the river ${waterPick.names[waterPick.got.length]}.`, `Muestreo de agua: toca el río ${waterPick.namesEs[waterPick.got.length]}.`), () => scene.focus(E.idx(Math.round(E.riverX(waterPick.ys[waterPick.got.length])), waterPick.ys[waterPick.got.length]), 16)];
    if (!f.seen.inspect) return [L("Tap any square of the valley to find out what lives there.", "Toca cualquier casilla del valle para descubrir qué hay."), () => { setTool(null); scene.focus(E.idx(3, 5), 17); }];
    if (s.counts.protected < 10) return [L(`Protect the ancient forest (dark old trees, top left): ${s.counts.protected}/10.`, `Protege el bosque antiguo (árboles viejos y oscuros, arriba a la izquierda): ${s.counts.protected}/10.`), () => { pickTool("zone", "protect"); brush = 3; paintTray(); scene.focus(E.idx(3, 5), 17); }];
    if (made < s.pop && s.tiles.filter((k) => k.b === "farm").length * 16 < s.pop) return [L("Not enough food. Build a farm on fertile soil (gold dots).", "Falta comida. Construye una granja en suelo fértil (puntos dorados)."), () => pickTool("build", "farm")];
    if (s.year === 0) return [L("Ready? Press ▶ Play, or +1 year, to start time.", "¿Listos? Pulsa ▶ Jugar o +1 año para que pase el tiempo."), () => advance()];
    if (nextField()) return [L("Field work is waiting: go and study your valley.", "Hay trabajo de campo: ve a estudiar tu valle."), () => fieldMenu()];
    if (houses <= s.pop) return [L("Homes are full. Build a cottage so people can move in.", "Las casas están llenas. Construye una para que llegue gente."), () => pickTool("build", "house")];
    if (jobs < work * 0.7) return [L("Some people have no work. Add a workplace (sawmill, forester, market, quarry).", "Hay gente sin trabajo. Añade un taller (aserradero, cabaña forestal, mercado, cantera)."), () => pickTool("build", has("sawmill") ? "market" : "sawmill")];
    if (s.last && s.last.notes.includes("nomature")) return [L("The forester has no grown trees to cut. Set a managed harvest zone on older woodland near the lodge (never ancient).", "La cabaña forestal no tiene árboles maduros. Marca zona de tala en bosque maduro cercano (nunca el antiguo)."), () => pickTool("zone", "managed")];
    if (water().mean < 68) return [L("The river is getting dirty. Plant riverbank buffers beside farms and works.", "El río se ensucia. Planta franjas de ribera junto a granjas y talleres."), () => { pickTool("zone", "buffer"); toggleOverlay("water"); }];
    if (s.last && s.last.flow < 0) return [L("You are spending more than you earn. Check the ledger.", "Gastas más de lo que ganas. Mira el libro de cuentas."), () => ledger()];
    const ch = chapter(), goal = ch.goals.find((g) => !s.goals[g.id]);
    if (goal) return [L("Chapter goal: ", "Meta del capítulo: ") + P(goal.n) + ".", () => chapters()];
    return [L("All chapter goals done. Let the years pass and look after the valley.", "Metas del capítulo cumplidas. Deja pasar los años y cuida el valle."), () => advance()];
  }
  function paintAdvisor() {
    const [text, go] = advice();
    if (el.advisor.dataset.t === text) return; el.advisor.dataset.t = text;
    el.advisor.replaceChildren(h("span", { class: "np-advisor__k" }, L("What to do now", "Qué hacer ahora")), h("span", { class: "np-advisor__t" }, text), h("button", { type: "button", class: "np-btn small go", onclick: () => { sfx.play("click"); go(); } }, L("Show me", "Enséñame")));
  }
  const chapter = () => CHAPTERS.find((c) => s.year < c.to) || CHAPTERS[4];

  /* ---------- tools tray ---------- */
  const LAYERS = [["", ["Normal view", "Vista normal"]], ["habitat", ["Habitat value", "Valor del hábitat"]], ["water", ["River quality", "Calidad del río"]], ["connect", ["Connected nature", "Naturaleza conectada"]], ["land", ["Land use", "Usos del suelo"]]];
  const LAYERKEY = { habitat: ["Red = poor for wildlife, green = rich habitat.", "Rojo = pobre para la fauna, verde = hábitat rico."], water: ["Green river = clean, red = polluted. Water flows from the far side towards you.", "Río verde = limpio, rojo = contaminado. El agua fluye desde el fondo hacia ti."], connect: ["Each colour is one joined patch. Fewer, bigger patches are better. Bright green is the biggest.", "Cada color es una mancha unida. Mejor pocas y grandes. El verde brillante es la mayor."], land: ["Green protected · blue restoring · pink irreplaceable · orange damaged · yellow fertile.", "Verde protegido · azul restaurando · rosa irremplazable · naranja dañado · amarillo fértil."] };
  function toggleOverlay(n) { overlay = overlay === n ? "" : n; scene.setOverlay(overlay); paintTray(); }
  function paintTray() {
    const tabs = [["build", ["Build", "Construir"]], ["zone", ["Care for land", "Cuidar la tierra"]], ["layers", ["Map layers", "Capas del mapa"]]];
    let items = [];
    if (tab === "build") items = BUILD_ORDER.map((id) => { const d = B[id], can = E.canPay(s, d.cost);
      return h("div", { class: "np-item" + (tool?.id === id ? " on" : "") + (can ? "" : " poor") }, h("button", { type: "button", class: "np-item__main", "aria-pressed": tool?.id === id ? "true" : "false", onclick: () => pickTool("build", id) }, h("b", {}, P(d.n)), h("small", {}, costText(d.cost))), ibtn(P(d.n), buildInfo(id))); });
    if (tab === "zone") items = [h("button", { type: "button", class: "np-brush", "aria-pressed": brush === 3 ? "true" : "false", onclick: () => { brush = brush === 1 ? 3 : 1; paintTray(); } }, L("Brush", "Pincel"), h("b", {}, brush === 1 ? "1 × 1" : "3 × 3")),
      ...Object.entries(ZONES).map(([id, z]) => h("div", { class: "np-item z-" + id + (tool?.id === id ? " on" : "") }, h("button", { type: "button", class: "np-item__main", "aria-pressed": tool?.id === id ? "true" : "false", onclick: () => pickTool("zone", id) }, h("b", {}, P(z.n)), h("small", {}, z.cash ? $(z.cash) + L(" per square", " por casilla") : L("free", "gratis"))), ibtn(P(z.n), P(z.i))))];
    if (tab === "layers") items = LAYERS.map(([id, n]) => h("div", { class: "np-item" + (overlay === id ? " on" : "") }, h("button", { type: "button", class: "np-item__main", "aria-pressed": overlay === id ? "true" : "false", onclick: () => { overlay = id; scene.setOverlay(id); paintTray(); } }, h("b", {}, P(n)), h("small", {}, id ? L("overlay", "capa") : L("map", "mapa")))));
    const scroll = el.tray.querySelector(".np-items")?.scrollLeft || 0;
    el.tray.replaceChildren(
      h("div", { class: "np-tabs", role: "tablist" }, tabs.map(([id, n]) => h("button", { type: "button", role: "tab", class: tab === id ? "on" : "", "aria-selected": tab === id ? "true" : "false", onclick: () => { tab = id; setTool(null); paintTray(); } }, P(n))),
        h("button", { type: "button", class: "np-guidebtn", onclick: () => fieldMenu() }, L("Field work", "Trabajo de campo"), nextField() ? h("i", { class: "np-dot" }) : null),
        h("button", { type: "button", class: "np-guidebtn", onclick: () => fieldGuide() }, L("Field guide", "Guía de campo")),
        h("button", { type: "button", class: "np-guidebtn", onclick: () => ledger() }, L("Ledger", "Cuentas"))),
      h("div", { class: "np-items" }, items),
      ...(overlay ? [h("p", { class: "np-key" }, P(LAYERKEY[overlay]))] : []));
    el.tray.querySelector(".np-items").scrollLeft = scroll;
  }
  const costText = (c) => Object.entries(c).filter(([, v]) => v).map(([g, v]) => (g === "cash" ? $(v) : `${v} ${P(GOODS.find((x) => x.id === g).n).toLowerCase()}`)).join(" + ") || L("free", "gratis");
  const flowText = (d) => [d.inp ? L("uses ", "usa ") + Object.entries(d.inp).map(([g, v]) => `${v} ${P(GOODS.find((x) => x.id === g).n).toLowerCase()}`).join(" + ") : "", d.out ? L("makes ", "produce ") + Object.entries(d.out).map(([g, v]) => `${v} ${P(GOODS.find((x) => x.id === g).n).toLowerCase()}`).join(" + ") + L(" a year", " al año") : ""].filter(Boolean).join(" · ");
  const buildInfo = (id) => { const d = B[id]; return `${P(d.i)} ${flowText(d)}${flowText(d) ? ". " : ""}${L("Workers", "Trabajadores")}: ${d.w}. ${L("Upkeep", "Mantenimiento")}: ${$(d.up)} ${L("a year", "al año")}. ${L("Cost", "Coste")}: ${costText(d.cost)}${L(" (plus any road)", " (más el camino)")}.`; };
  function setTool(t) { tool = t; pending = null; scene.setPreview(null); scene.setFertile(overlay === "land" || (t?.kind === "build" && t.id === "farm")); closePanel(); }
  function pickTool(kind, id) {
    sfx.play("click"); tab = kind === "build" ? "build" : "zone";
    if (tool && tool.id === id) setTool(null);
    else { setTool({ kind, id }); toast(kind === "build" ? L(`${P(B[id].n)}: tap a square to preview it.`, `${P(B[id].n)}: toca una casilla para verlo antes.`) : L(`${P(ZONES[id].n)}: tap squares to apply it.`, `${P(ZONES[id].n)}: toca casillas para aplicarlo.`)); }
    paintTray();
  }

  /* ---------- side panel ---------- */
  function openPanel(title, ...body) { el.panel.hidden = false; el.panel.replaceChildren(h("div", { class: "np-panel__head" }, h("h3", {}, title), h("button", { type: "button", class: "np-x", "aria-label": L("Close", "Cerrar"), onclick: () => { pending = null; scene.setPreview(null); closePanel(); }, html: IC.close })), h("div", { class: "np-panel__body" }, body)); }
  function closePanel() { el.panel.hidden = true; el.panel.replaceChildren(); }
  const bar = (label, v, note) => h("div", { class: "np-bar" }, h("span", {}, label), h("span", { class: "np-bar__t" }, h("i", { style: `width:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%;background:hsl(${Math.round(Math.max(0, Math.min(1, v)) * 125)},65%,42%)` })), h("b", {}, note ?? Math.round(v * 100) + "%"));
  function inspect(i) {
    const k = s.tiles[i];
    F().seen.inspect = true; F().seen["t" + k.t] = true;
    if (k.t === T.ANCIENT) concept("irreplace"); if (k.t === T.QUARRY) concept("renew"); if (k.t === T.WETLAND) concept("services"); if (k.t === T.BARE) concept("succession");
    if (k.b) {
      const d = B[k.b];
      openPanel(P(d.n), h("p", {}, P(d.i)), flowText(d) ? h("p", { class: "np-mono" }, flowText(d)) : null,
        h("p", { class: "np-mono" }, `${L("Workers", "Trabajadores")} ${d.w} · ${L("upkeep", "mantenimiento")} ${$(d.up)}${L("/year", "/año")}`),
        k.dep ? h("p", { class: "np-mono" }, L(`Left in the ground: ${k.amt}. When it is gone, it is gone.`, `Queda en el yacimiento: ${k.amt}. Cuando se acaba, se acaba.`)) : null,
        k.b !== "hall" && d.w ? h("button", { type: "button", class: "np-btn", onclick: () => { E.toggleBuilding(s, i); sync(); save(); inspect(i); refreshAll(); } }, k.off ? L("Start work again", "Volver a trabajar") : L("Pause this building", "Pausar este edificio")) : null,
        k.b !== "hall" ? h("button", { type: "button", class: "np-btn warn", onclick: () => modal(L("Demolish?", "¿Demoler?"), [h("p", {}, L("It costs $20. The land will be left damaged: demolishing never brings the old ecosystem back.", "Cuesta 20 $. El terreno queda dañado: demoler nunca devuelve el ecosistema anterior."))], [{ label: L("Keep it", "Mantener") }, { label: L("Demolish", "Demoler"), cls: "warn", fn: () => { if (E.demolish(s, i)) { sync(); save(); closePanel(); refreshAll(); } else toast(L("You need $20.", "Necesitas 20 $."), "bad"); } }]) }, L("Demolish", "Demoler")) : null);
      return;
    }
    const ty = TYPE[k.t];
    openPanel(k.r ? L("Road", "Camino") : P(ty.n),
      k.r ? h("p", {}, L("Carts and people travel here. Roads remove habitat and cut patches apart, so share them.", "Por aquí pasan carros y personas. Los caminos quitan hábitat y lo trocean: compártelos.")) : h("p", {}, P(ty.i)),
      bar(L("Habitat value", "Valor de hábitat"), E.habitatValue(k)),
      k.t !== T.RIVER && !k.r ? bar(L("Condition", "Estado"), k.c) : null,
      [T.NATIVE, T.MANAGED, T.PLANT, T.WETLAND, T.MEADOW, T.WETMEADOW].includes(k.t) ? bar(L("Maturity", "Madurez"), k.m) : null,
      k.t === T.RIVER ? bar(L("Water quality here", "Calidad del agua aquí"), water().tile[i] / 100, Math.round(water().tile[i]) + "/100") : null,
      h("ul", { class: "np-tags" }, [k.p ? L("Protected reserve", "Reserva protegida") : null, k.buf ? L("Riverbank buffer", "Franja de ribera") : null, k.z && k.z !== "buffer" ? L("Being restored", "En restauración") : null, k.f && !k.r ? L("Fertile soil", "Suelo fértil") : null, k.dep ? L("Deposit: ", "Yacimiento: ") + P(GOODS.find((g) => g.id === k.dep).n) + ` (${k.amt})` : null, k.a || k.t === T.ANCIENT ? L("Irreplaceable", "Irremplazable") : null].filter(Boolean).map((t) => h("li", {}, t))),
      k.t !== T.RIVER && !k.r && !k.p && ![T.BARE, T.QUARRY, T.FARM, T.URBAN].includes(k.t) ? h("button", { type: "button", class: "np-btn go", onclick: () => { applyZone("protect", i, 1); inspect(i); } }, L("Protect it", "Protegerlo")) : null,
      k.t === T.BARE || k.t === T.QUARRY ? h("button", { type: "button", class: "np-btn go", onclick: () => pickTool("zone", "woodland") }, L("Restore this kind of land", "Restaurar este terreno")) : null);
  }
  function showBuild(i) {
    const id = tool.id, p = E.preview(s, id, i), d = B[id];
    pending = i; scene.setPreview(id, i, p.path, p.ok); scene.setCursor(i, p.ok ? 0x7dffb0 : 0xff7a66);
    concept("hierarchy", true);
    openPanel(L("Before you build: ", "Antes de construir: ") + P(d.n),
      h("p", { class: "np-mono" }, L("Cost: ", "Coste: ") + costText(p.cost) + (p.path.length ? L(` · includes ${p.path.length} squares of road`, ` · incluye ${p.path.length} casillas de camino`) : "")),
      h("p", { class: "np-mono" }, `${L("Workers", "Trabajadores")} ${d.w} · ${L("upkeep", "mantenimiento")} ${$(d.up)}${L("/year", "/año")}${flowText(d) ? " · " + flowText(d) : ""}`),
      p.ok ? bar(L("Wild habitat lost", "Hábitat silvestre perdido"), Math.min(1, p.lost / 3), p.lost < 0.05 ? L("none", "nada") : p.lost.toFixed(1)) : null,
      p.why ? h("p", { class: "np-warn " + (p.critical ? "crit" : "") }, P(p.why)) : null,
      ...(p.warn || []).map((w) => h("p", { class: "np-warn" }, P(w))),
      h("ol", { class: "np-ladder" }, HIERARCHY.map((x) => h("li", { title: L(x[2], x[3]) }, h("b", {}, L(x[0], x[1])), h("span", {}, L(x[2], x[3]))))),
      h("button", { type: "button", class: "np-btn go", disabled: !p.ok, onclick: () => doBuild(id, i) }, p.ok ? L("Build it here", "Construir aquí") : L("Cannot build here", "Aquí no se puede")));
    if (!p.ok) sfx.play("wrong");
  }
  function doBuild(id, i) {
    const p = E.build(s, id, i);
    if (!p.ok) return showBuild(i);
    sfx.play("thud"); setTimeout(() => sfx.play("correct"), 250);
    pending = null; scene.setPreview(null); closePanel(); sync(true); save();
    if (p.lost > 1.5) toast(L("Built, but wild habitat was lost. Can you restore somewhere to make up for it?", "Construido, pero se perdió hábitat. ¿Puedes restaurar en otra parte?"), "bad");
    else toast(P(B[id].n) + L(" is going up.", " en obras."), "good");
    if (!E.canPay(s, B[id].cost)) setTool(null);
    refreshAll();
  }
  function applyZone(id, i, size = brush, confirmed = false) {
    const cells = size === 1 ? [i] : [i, ...E.around(i, 1)];
    const checks = cells.map((c) => [c, E.zoneCheck(s, id, c)]).filter(([, c]) => c.ok);
    if (!checks.length) { const c = E.zoneCheck(s, id, i); toast(P(c.why || ["Not here.", "Aquí no."]), "bad"); sfx.play("wrong"); return; }
    const warn = checks.find(([, c]) => c.warn);
    if (warn && !confirmed) return modal(L("Think first", "Piénsalo"), [h("p", {}, P(warn[1].warn))], [{ label: L("Leave it", "Dejarlo"), cls: "go" }, { label: L("Do it anyway", "Hacerlo igualmente"), cls: "warn", fn: () => applyZone(id, i, size, true) }]);
    let n = 0, cost = 0;
    for (const [c] of checks) { const r = E.zone(s, id, c); if (r.ok) { n++; cost += r.cost; } }
    if (!n) { toast(L("Not enough money.", "No hay dinero suficiente."), "bad"); return; }
    sfx.play(id === "wetland" || id === "buffer" ? "splash" : "pickup");
    scene.celebrate(i, id === "protect" ? 0x7dffb0 : id === "plant" || id === "managed" ? 0xd8b060 : 0xaaff66);
    toast(`${P(ZONES[id].n)}: ${n} ${L(n === 1 ? "square" : "squares", n === 1 ? "casilla" : "casillas")}${cost ? " · " + $(cost) : ""}`, "good");
    concept("hierarchy"); if (id === "buffer" || id === "wetland") concept("services"); if (id !== "protect") concept("succession", true);
    sync(false); save(); refreshAll();
  }
  function onPick(i) {
    if (dead || modalStack) return;
    cursor = i; scene.setCursor(i);
    if (seeds) return pickSeed(i);
    if (waterPick) return pickWater(i);
    if (!tool) { sfx.play("click"); inspect(i); }
    else if (tool.kind === "build") { if (pending === i && E.preview(s, tool.id, i).ok) doBuild(tool.id, i); else showBuild(i); }
    else { closePanel(); applyZone(tool.id, i); }
    paintAdvisor(); paintMeters();
  }

  /* ---------- time ---------- */
  const YEAR_SECONDS = 30;
  function setSpeed(v) { speed = s.finished && !s.sandbox ? 0 : v; sfx.play("click"); paintTop(); }
  let last = Date.now();
  const clock = setInterval(() => {
    const now = Date.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (!speed || modalStack || document.hidden || seeds || waterPick || pending != null) return;
    const before = Math.floor((yearClock % 1) * 4);
    yearClock += (dt * speed) / YEAR_SECONDS;
    scene.setSeason(yearClock % 1);
    if (yearClock >= 1) advance();
    else if (Math.floor(yearClock * 4) !== before) paintTop();
    const p = root.querySelector(".np-year"); if (p) p.style.setProperty("--p", (yearClock % 1) * 100 + "%");
  }, 250);
  function advance() {
    if (dead || (s.finished && !s.sandbox)) return finalReport();
    yearClock = 0;
    const goalsBefore = chapter();
    const rep = E.tick(s);
    if (!rep) return;
    scene.setSeason(0);
    for (const ev of rep.events) scene.weather(ev === "flood" || ev === "storm" || ev === "dry" ? ev : null, 9);
    sync(true);
    const parts = [L(`Year ${s.year}: earned ${$(rep.rev + rep.tax + rep.tour)}, spent ${$(rep.exp)}.`, `Año ${s.year}: ingresos ${$(rep.rev + rep.tax + rep.tour)}, gastos ${$(rep.exp)}.`)];
    toast(parts.join(" "), rep.flow >= 0 ? "good" : "bad");
    if (rep.notes.includes("depleted")) { concept("renew"); toast(L("A deposit has run out for good. Restore the site.", "Un yacimiento se ha agotado para siempre. Restaura el lugar."), "bad"); }
    if (rep.notes.includes("unpaid")) toast(L("Bills went unpaid: work slows next year.", "Quedaron pagos sin cubrir: el año que viene se trabaja menos."), "bad");
    if (s.shortFood.includes(s.year)) toast(L("Food ran short. People may leave.", "Faltó comida. La gente puede irse."), "bad");
    for (const g of rep.newGoals) { const goal = CHAPTERS.flatMap((c) => c.goals).find((x) => x.id === g); toast(L("Goal reached: ", "Meta conseguida: ") + P(goal.n) + " (+$40)", "gold"); sfx.play("levelup"); scene.celebrate(s.hall); }
    if (s.year >= 2) concept("baseline", true);
    const queue = [];
    for (const n of rep.notes) if (n.startsWith("extinct:")) { const sp = SPECIES.find((x) => x.id === n.slice(8)); queue.push((done) => modal(L("A species has gone", "Una especie ha desaparecido"), [h("img", { class: "np-photo", src: PH(sp.id), alt: P(sp.n) }), h("p", {}, L(`The ${sp.n[0].toLowerCase()} has disappeared from the valley. Money cannot bring it back within this story. `, `${sp.n[1]}: ha desaparecido del valle. El dinero no puede recuperarla en esta historia. `) + P(sp.need))], null, { onClose: done })); }
    for (const ev of rep.events) { const d = EVENTS[ev]; queue.push((done) => modal(P(d.n), [h("p", {}, P(d.why)), rep.floodCost ? h("p", { class: "np-warn" }, L(`Repairs cost ${$(rep.floodCost)}.`, `Las reparaciones cuestan ${$(rep.floodCost)}.`)) : null, ev === "flood" ? bar(L("Floodplain resilience", "Resiliencia de la llanura"), s.ix.resilience / 100) : null], null, { onClose: done })); if (ev === "flood" || ev === "dry") concept("resilience"); }
    if (s.year % 10 === 0 && s.year < YEARS && !s.sandbox) queue.push((done) => decade(done));
    const card = !s.sandbox && s.year % 3 === 0 && s.year < YEARS ? DILEMMAS.find((c) => c.after <= s.year && F().cards[c.id] == null) : null;
    if (card) queue.push((done) => council(card, done));
    const ch = chapter();
    if (ch !== goalsBefore && !s.sandbox) queue.push((done) => chapterIntro(ch, done));
    if (s.year >= 10 && !s.sandbox) record();
    if (s.finished && !s.sandbox) { setSpeed(0); sim.setResult("outcome", E.won(s) ? "nature-positive" : "not-yet"); queue.push(() => finalReport()); }
    save(); refreshAll();
    const step = () => { const q = queue.shift(); if (q) q(step); };
    step();
  }

  /* ---------- evidence ---------- */
  function row(r) { return { year: r.year, cash: r.cash, pop: r.pop, nature: r.nature, habitat: r.habitat, water: r.water, connect: r.connect, otter: r.otter, crayfish: r.crayfish, fritillary: r.fritillary, woodpecker: r.woodpecker }; }
  function record() {
    for (let y = 0; y <= s.year; y += 10) { if (F().recorded[y]) continue; const r = s.history.find((x) => x.year === y); if (!r) continue; sim.recordTrial(row(r)); F().recorded[y] = true; }
  }
  function snapshot() { const img = scene.screenshot(360); if (img) { s.snaps = s.snaps.filter((x) => x.year !== s.year); s.snaps.push({ year: s.year, img }); if (s.snaps.length > 7) s.snaps.splice(1, 1); } }

  /* ---------- council decisions ---------- */
  function council(card, done) {
    let chosen = null;
    const body = h("div", {}, h("p", { class: "np-who" }, P(card.who)), h("p", { class: "np-quote" }, P(card.text)));
    const out = h("div", { "aria-live": "polite" });
    const opts = h("div", { class: "np-opts" }, card.opts.map((o, n) => h("button", { type: "button", class: "np-opt", disabled: (o.cost || 0) > s.cash, onclick: (e) => {
      if (chosen != null) return; chosen = n; F().cards[card.id] = n; applyOption(s, card, n); concept("hierarchy"); if (card.id === "crayfishplague") concept("capacity");
      sfx.play("pickup"); [...opts.children].forEach((b) => (b.disabled = true)); e.currentTarget.classList.add("picked");
      out.replaceChildren(h("p", { class: "np-why" }, P(o.why)), h("button", { type: "button", class: "np-btn go", onclick: () => close() }, L("Carry on", "Seguir")));
      sync(false); save(); refreshAll(); out.lastChild.focus();
    } }, h("b", {}, P(o.n)), o.cost ? h("small", {}, $(o.cost)) : null)));
    body.append(opts, out);
    const close = modal(P(card.title), [body], [], { noX: true, onClose: done });
  }

  /* ---------- chapters, decade review ---------- */
  function chapterIntro(ch, done) { sfx.play("levelup"); modal(L("Chapter ", "Capítulo ") + P(ch.n), [h("p", {}, P(ch.intro)), goalList(ch)], [{ label: L("Start", "Empezar"), cls: "go" }], { onClose: done }); }
  const goalList = (ch) => h("ul", { class: "np-goals" }, ch.goals.map((g) => h("li", { class: s.goals[g.id] ? "done" : "" }, h("i", {}, s.goals[g.id] ? "✓" : "○"), P(g.n))));
  function chapters() { modal(L("Your chapters", "Tus capítulos"), CHAPTERS.map((c) => h("section", { class: "np-ch" + (c === chapter() ? " now" : "") }, h("h3", {}, `${P(c.n)} · ${L("years", "años")} ${c.from}–${c.to}`), h("p", {}, P(c.intro)), goalList(c)))); }
  function chart(title, key, colour, unit = "") {
    const d = s.history, W = 300, H = 110, vals = d.map((r) => r[key]), lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
    const X = (r) => 6 + (r.year / Math.max(1, d[d.length - 1].year)) * (W - 12), Y = (v) => H - 18 - ((v - lo) / span) * (H - 38);
    return h("figure", { class: "np-chart" }, h("figcaption", {}, `${title}: ${vals[0]}${unit} → ${vals[vals.length - 1]}${unit}`),
      h("div", { html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title} ${L("from", "de")} ${vals[0]} ${L("to", "a")} ${vals[vals.length - 1]}"><line x1="6" x2="${W - 6}" y1="${Y(vals[0])}" y2="${Y(vals[0])}" stroke="#8a9a90" stroke-dasharray="3 4"/><polyline fill="none" stroke="${colour}" stroke-width="3" stroke-linejoin="round" points="${d.map((r) => `${X(r)},${Y(r[key])}`).join(" ")}"/><circle cx="${X(d[d.length - 1])}" cy="${Y(vals[vals.length - 1])}" r="4" fill="${colour}"/><text x="6" y="${H - 4}">${L("year", "año")} 0</text><text x="${W - 6}" y="${H - 4}" text-anchor="end">${L("year", "año")} ${d[d.length - 1].year}</text></svg>` }));
  }
  const charts = () => h("div", { class: "np-charts" }, chart(L("Nature index", "Índice de naturaleza"), "nature", "#1e8f5a"), chart(L("River water quality", "Calidad del río"), "water", "#1f78b4"), chart(L("Residents", "Habitantes"), "pop", "#b5672b"), chart(L("Treasury", "Tesorería"), "cash", "#8a6a12"), chart(L("Otters", "Nutrias"), "otter", "#6b4a2c"), chart(L("Crayfish", "Cangrejos"), "crayfish", "#8a5a32"), chart(L("Marsh fritillaries", "Mariposas doncella"), "fritillary", "#d9621a"), chart(L("Woodpeckers", "Picos menores"), "woodpecker", "#b03a2e"));
  const snapsView = () => { const first = s.snaps[0], lastS = s.snaps[s.snaps.length - 1]; if (!first || !lastS || first === lastS) return null; return h("div", { class: "np-snaps" }, [first, lastS].map((x) => h("figure", {}, h("img", { src: x.img, alt: L(`The valley in year ${x.year}`, `El valle en el año ${x.year}`) }), h("figcaption", {}, L("Year ", "Año ") + x.year)))); };
  const DECADE_Q = [
    [10, ["Which choice so far has helped both people and nature?", "¿Qué decisión ha ayudado a la vez a las personas y a la naturaleza?"]],
    [20, ["What is the biggest trade-off you have had to make?", "¿Cuál ha sido el mayor dilema entre beneficios y costes?"]],
    [30, ["Which measure is worrying you, and why is it happening?", "¿Qué indicador te preocupa y por qué está pasando?"]],
    [40, ["What will you change in the last ten years?", "¿Qué cambiarás en los últimos diez años?"]],
  ];
  function decade(done) {
    setSpeed(0); snapshot(); save();
    const q = DECADE_Q.find((x) => x[0] === s.year);
    const area = q ? h("textarea", { class: "np-text", rows: "3", "aria-label": P(q[1]), placeholder: L("Write a sentence or two...", "Escribe una o dos frases...") }) : null;
    const go = () => { if (area && area.value.trim()) { F().reflections = F().reflections.filter((r) => r.y !== s.year); F().reflections.push({ y: s.year, q: q[1][0], a: area.value.trim().slice(0, 600) }); sim.setScienceMethod("reflection", F().reflections.map((r) => `Year ${r.y}: ${r.q} ${r.a}`).join(" | ")); save(); } };
    scene.overview();
    modal(L(`${s.year}-year review`, `Balance del año ${s.year}`), [h("p", {}, L("Compare today with Year 0. The dotted line in each chart is where you started.", "Compara hoy con el año 0. La línea de puntos de cada gráfica es donde empezaste.")), gatesView(), charts(), snapsView(), q ? h("label", { class: "np-q" }, P(q[1])) : null, area],
      [{ label: L("Fly over my valley", "Sobrevolar mi valle"), fn: () => { go(); scene.flyover(14, done); if (!scene.is3d) done?.(); } }, { label: L("Continue", "Continuar"), cls: "go", fn: () => { go(); done?.(); } }], { wide: true, noX: true });
  }
  const gatesView = () => h("div", { class: "np-gates" }, DOM.map(([id, ic, n]) => h("section", { class: s.gates[id].ok ? "ok" : "" }, h("h3", {}, h("span", { html: ic }), P(n), h("em", {}, s.gates[id].ok ? L("Thriving", "Va bien") : L("Not yet", "Todavía no"))), h("ul", {}, s.gates[id].list.map(([ok, t]) => h("li", { class: ok ? "done" : "" }, h("i", {}, ok ? "✓" : "✗"), P(t)))))));
  function scorecard(id) {
    sfx.play("click"); concept("np", true);
    const n = DOM.find((d) => d[0] === id)[2];
    const extra = id === "nature" ? h("div", {}, bar(L("Native habitat vs Year 0", "Hábitat nativo vs año 0"), s.ix.habPct / 200, Math.round(s.ix.habPct) + ""), bar(L("Species vs Year 0", "Especies vs año 0"), s.ix.spec / 200, Math.round(s.ix.spec) + ""), bar(L("Water, links and resilience", "Agua, conexión y resiliencia"), s.ix.func / 200, Math.round(s.ix.func) + ""), h("p", { class: "np-mono" }, L("Nature index = 40% habitat + 30% species + 30% river, connectivity and resilience. A simplified teaching index: a good average never hides a species that is declining, so each has its own gate.", "Índice = 40% hábitat + 30% especies + 30% río, conectividad y resiliencia. Es un índice didáctico simplificado: una buena media no puede ocultar una especie en declive, por eso cada condición se revisa aparte.")), speciesList()) : null;
    modal(P(n), [h("ul", { class: "np-goals" }, s.gates[id].list.map(([ok, t]) => h("li", { class: ok ? "done" : "" }, h("i", {}, ok ? "✓" : "○"), P(t)))), extra]);
  }
  const speciesList = () => h("ul", { class: "np-species" }, SPECIES.map((p) => { const sp = s.sp[p.id], pct = Math.round((100 * sp.n) / Math.max(1, sp.n0)); const trend = sp.n > sp.prev + 0.5 ? L("rising", "sube") : sp.n < sp.prev - 0.5 ? L("falling", "baja") : L("steady", "estable");
    const why = sp.why === "water" ? L("the water is not clean enough", "el agua no está lo bastante limpia") : sp.why === "more" ? L("its habitat can hold more", "su hábitat puede acoger más") : sp.why === "less" ? L("its habitat has shrunk or degraded", "su hábitat ha menguado o empeorado") : L("habitat is about the same", "el hábitat sigue parecido");
    return h("li", {}, h("img", { src: PH(p.id), alt: "" }), h("div", {}, h("b", {}, P(p.n)), h("small", {}, `${P(p.status)} · ${Math.round(sp.n)} ${P(p.unit)} (${L("start", "inicio")} ${sp.n0}) · ${trend}: ${why}`)), h("em", { class: pct >= 100 ? "up" : pct >= 60 ? "" : "down" }, pct + "%")); }));

  /* ---------- ledger, priorities, trade ---------- */
  function ledger() {
    const r = s.last;
    const rows = r ? [[L("Goods sold", "Ventas"), r.rev], [L("Taxes from workers", "Impuestos"), r.tax], [L("Nature visitors", "Visitantes"), r.tour], [L("Wages", "Sueldos"), -r.wages], [L("Upkeep", "Mantenimiento"), -r.upkeep], [L("Conservation care", "Cuidado de la naturaleza"), -r.care], [L("Food imports", "Comida importada"), -r.imports]] : [];
    const body = h("div", {});
    const paint = () => body.replaceChildren(
      r ? h("table", { class: "np-table" }, h("caption", {}, L(`Year ${r.year}`, `Año ${r.year}`)), rows.map(([n, v]) => h("tr", {}, h("th", {}, n), h("td", { class: v < 0 ? "neg" : "" }, (v < 0 ? "−" : "+") + $(Math.abs(v))))), h("tr", { class: "sum" }, h("th", {}, L("Operating balance", "Resultado")), h("td", { class: r.flow < 0 ? "neg" : "" }, (r.flow < 0 ? "−" : "+") + $(Math.abs(r.flow))))) : h("p", {}, L("No year has passed yet. Press +1 year.", "Aún no ha pasado ningún año. Pulsa +1 año.")),
      h("h3", {}, L("Selling: keep this much, sell the rest", "Ventas: guarda esta cantidad y vende el resto")),
      h("div", { class: "np-trade" }, GOODS.map((g) => h("div", {}, h("i", { style: `background:${GOODCOL[g.id]}` }), h("b", {}, P(g.n)), h("small", {}, `${L("have", "hay")} ${Math.round(s.stock[g.id])} · ${L("made", "hecho")} ${r ? r.made[g.id] : 0} · ${L("sold", "vendido")} ${r ? r.sold[g.id] : 0} · ${$(g.price)}`),
        h("span", {}, h("button", { type: "button", class: "np-step", "aria-label": L("Keep less ", "Guardar menos ") + P(g.n), onclick: () => { s.trade[g.id].keep = Math.max(0, s.trade[g.id].keep - 5); save(); paint(); } }, "−"), h("output", {}, L("keep ", "guardar ") + s.trade[g.id].keep), h("button", { type: "button", class: "np-step", "aria-label": L("Keep more ", "Guardar más ") + P(g.n), onclick: () => { s.trade[g.id].keep += 5; save(); paint(); } }, "+")),
        h("button", { type: "button", class: "np-btn small", "aria-pressed": s.trade[g.id].sell ? "true" : "false", onclick: () => { s.trade[g.id].sell = !s.trade[g.id].sell; save(); paint(); } }, s.trade[g.id].sell ? L("Selling", "Vendiendo") : L("Not selling", "Sin vender"))))),
      h("button", { type: "button", class: "np-btn", "aria-pressed": s.importFood ? "true" : "false", onclick: () => { s.importFood = !s.importFood; save(); paint(); } }, s.importFood ? L("Buying food when short ($7 each): ON", "Comprar comida si falta (7 $): SÍ") : L("Buying food when short: OFF", "Comprar comida si falta: NO")),
      h("h3", {}, L("Who gets workers first", "Quién recibe trabajadores primero")),
      h("ol", { class: "np-pri" }, s.pri.map((c, n) => h("li", {}, h("span", {}, P(CATS.find((x) => x[0] === c)[1])), h("button", { type: "button", class: "np-step", disabled: n === 0, "aria-label": L("Move up", "Subir"), onclick: () => { [s.pri[n - 1], s.pri[n]] = [s.pri[n], s.pri[n - 1]]; save(); paint(); } }, "↑")))),
      h("p", { class: "np-mono" }, L(`Workers available ${E.workforce(s)} · jobs ${E.jobsFor(s)}. An unstaffed building produces less or nothing.`, `Trabajadores ${E.workforce(s)} · puestos ${E.jobsFor(s)}. Un edificio sin personal produce menos o nada.`)));
    paint(); modal(L("Town ledger", "Libro de cuentas"), [body], null, { wide: true });
  }

  /* ---------- field guide ---------- */
  function fieldGuide() {
    const sp = SPECIES.map((p) => { const seen = s.sightings[p.id] != null || F().field["cam"] != null; return h("article", { class: "np-card" + (seen ? "" : " locked") }, h("img", { src: PH(p.id), alt: seen ? P(p.n) : L("Not yet seen", "Aún sin ver") }), h("h4", {}, seen ? P(p.n) : L("Not seen yet", "Sin avistar")), h("p", {}, seen ? h("span", {}, h("em", {}, p.sci), ". " + P(p.status) + ". " + P(p.need)) : L("Tap a glowing animal in the valley, or use the camera trap.", "Toca un animal que brille en el valle, o usa la cámara trampa."))); });
    const n = Object.keys(F().concepts).length;
    modal(L("Field guide", "Guía de campo"), [h("h3", {}, L("Wildlife", "Fauna")), h("div", { class: "np-cards" }, sp), h("h3", {}, L(`Big ideas ${n}/${CONCEPTS.length}`, `Grandes ideas ${n}/${CONCEPTS.length}`)), h("div", { class: "np-ideas" }, CONCEPTS.map((c) => h("details", { class: F().concepts[c.id] ? "" : "locked" }, h("summary", {}, F().concepts[c.id] ? P(c.n) : "? " + P(c.n)), h("p", {}, P(c.t))))), h("p", { class: "np-mono" }, L("Photo credits are listed on the activity page.", "Los créditos de las fotos están en la página de la actividad."))], null, { wide: true });
  }
  function sighting(id) {
    const p = SPECIES.find((x) => x.id === id), first = s.sightings[id] == null; s.sightings[id] = s.year; concept("capacity", true); sfx.play(first ? "win" : "pickup"); save();
    modal((first ? L("First sighting: ", "Primer avistamiento: ") : "") + P(p.n), [h("img", { class: "np-photo", src: PH(id), alt: P(p.n) }), h("p", {}, h("em", {}, p.sci), ". " + P(p.status) + "."), h("p", {}, P(p.need)), h("p", { class: "np-mono" }, L(`In your valley now: ${Math.round(s.sp[id].n)} ${p.unit[0]} (start ${s.sp[id].n0}).`, `En tu valle: ${Math.round(s.sp[id].n)} ${p.unit[1]} (inicio ${s.sp[id].n0}).`))]);
  }

  /* ---------- field work ---------- */
  const FIELD = [
    { id: "kick", from: 0, n: ["River kick sample", "Muestreo de invertebrados"], d: ["Catch river insects and read what they say about the water.", "Atrapa insectos del río y lee lo que dicen del agua."], run: kickSample },
    { id: "water", from: 3, n: ["Follow the river", "Sigue el río"], d: ["Test water at three places and find where pollution enters.", "Analiza el agua en tres puntos y descubre dónde entra la contaminación."], run: waterSurvey },
    { id: "seeds", from: 8, n: ["Seed collecting walk", "Recogida de semillas"], d: ["Gather local seed from old woodland. Restoration gets cheaper for 10 years.", "Recoge semillas locales del bosque viejo. Restaurar cuesta menos durante 10 años."], run: seedWalk },
    { id: "cam", from: 16, n: ["Camera trap", "Cámara trampa"], d: ["Who walked past last night? Identify the species.", "¿Quién pasó anoche? Identifica las especies."], run: cameraTrap },
  ];
  const period = () => Math.floor(Math.max(0, s.year - 0) / 12);
  const fieldOpen = (f) => s.year >= f.from && F().field[f.id] !== period();
  function nextField() { return FIELD.find(fieldOpen); }
  function fieldMenu() {
    let close;
    close = modal(L("Field work", "Trabajo de campo"), [h("p", {}, L("Scientists measure before they claim. Each survey opens again every 12 years.", "La ciencia mide antes de afirmar. Cada muestreo se abre de nuevo cada 12 años.")), h("div", { class: "np-opts" }, FIELD.map((f) => h("button", { type: "button", class: "np-opt", disabled: !fieldOpen(f), onclick: () => { close(); f.run(); } }, h("b", {}, P(f.n)), h("small", {}, s.year < f.from ? L(`opens in year ${f.from}`, `se abre el año ${f.from}`) : !fieldOpen(f) ? L("done for now", "hecho por ahora") : P(f.d)))))], [{ label: L("Back to the valley", "Volver al valle") }]);
  }
  function fieldDone(id, reward, msg) { F().field[id] = period(); s.surveys++; s.cash += reward; sfx.play("win"); toast(msg + ` (+${$(reward)})`, "gold"); save(); refreshAll(); }
  function kickSample() {
    setSpeed(0); concept("services", true);
    const w = water(), spot = w.tile.map((q, i) => [q, i]).filter(([, i]) => s.tiles[i].t === T.RIVER && Math.floor(i / N) > 14)[((s.year * 7) % 9)] || [w.mean, 0];
    const q = spot[0];
    const present = CRITTERS.filter((c) => q >= c.tol - (c.id === "bloodworm" ? 0 : 2));
    const bag = []; for (let n = 0; n < 5; n++) bag.push(present[(n * 3 + s.year) % present.length]);
    let step = 0, wrong = 0;
    const body = h("div", {}); let close;
    const paint = (fb) => {
      const c = bag[step];
      const options = [...CRITTERS].sort((a, b) => ((a.id.charCodeAt(1) + step) % 5) - ((b.id.charCodeAt(1) + step) % 5));
      body.replaceChildren(h("p", { class: "np-mono" }, L(`Animal ${step + 1} of ${bag.length} from your net`, `Animal ${step + 1} de ${bag.length} en tu red`)),
        h("img", { class: "np-photo", src: PH(c.id), alt: L("Unnamed river animal. Clue: ", "Animal sin nombre. Pista: ") + P(c.clue) }), h("p", { class: "np-quote" }, P(c.clue)),
        h("div", { class: "np-opts two" }, options.map((o) => h("button", { type: "button", class: "np-opt", onclick: (e) => {
          if (o.id !== c.id) { wrong++; sfx.play("wrong"); e.currentTarget.classList.add("no"); e.currentTarget.disabled = true; return; }
          sfx.play("correct"); step++; if (step >= bag.length) return result(); paint();
        } }, h("b", {}, P(o.n))))), ...(fb ? [fb] : []));
    };
    const result = () => {
      const kinds = [...new Set(bag)], score = kinds.reduce((a, c) => a + c.score, 0) / kinds.length;
      const verdict = score >= 7.5 ? L("Very clean water.", "Agua muy limpia.") : score >= 5 ? L("Fairly clean, with some pressure.", "Bastante limpia, con algo de presión.") : L("Polluted or low in oxygen.", "Contaminada o con poco oxígeno.");
      s.seen.kick = (s.seen.kick || []).concat([{ y: s.year, score: +score.toFixed(1), q: Math.round(q) }]);
      body.replaceChildren(h("h3", {}, L(`Sample score: ${score.toFixed(1)} of 10`, `Puntuación: ${score.toFixed(1)} de 10`)), h("p", {}, verdict), h("p", { class: "np-mono" }, L(`Measured water quality at this spot: ${Math.round(q)}/100.`, `Calidad medida en este punto: ${Math.round(q)}/100.`)), h("p", {}, L("Animals are living water monitors. They feel pollution that happened last week, not only what is in the water at this moment.", "Los animales son monitores vivos del agua: notan la contaminación de semanas atrás, no solo la de este momento.")), h("button", { type: "button", class: "np-btn go", onclick: () => close() }, L("Save the record", "Guardar el registro")));
      fieldDone("kick", 40, L("River sample complete", "Muestreo completado"));
    };
    paint();
    close = modal(L("River kick sample", "Muestreo del río"), [body], []);
  }
  function waterSurvey() {
    setSpeed(0); setTool(null); waterPick = { ys: [3, 14, 25], got: [], names: ["upstream (far end)", "in the middle, by the town", "downstream (near end)"], namesEs: ["aguas arriba (al fondo)", "en el medio, junto al pueblo", "aguas abajo (cerca)"] };
    overlay = ""; scene.setOverlay(""); scene.focus(E.idx(Math.round(E.riverX(3)), 3), 18); paintAdvisor();
    modal(L("Follow the river", "Sigue el río"), [h("p", {}, L("Water flows from the far end of the valley towards you. Tap the river at three places: upstream, by the town, and downstream. Follow the instruction bar.", "El agua fluye desde el fondo del valle hacia ti. Toca el río en tres puntos: aguas arriba, junto al pueblo y aguas abajo. Sigue la barra de instrucciones."))]);
  }
  function pickWater(i) {
    const k = s.tiles[i], y = Math.floor(i / N), want = waterPick.ys[waterPick.got.length];
    if (k.t !== T.RIVER || Math.abs(y - want) > 5) { sfx.play("wrong"); toast(L("Tap the river in the part named in the instruction bar.", "Toca el río en la zona que indica la barra."), "bad"); scene.focus(E.idx(Math.round(E.riverX(want)), want), 16); return; }
    const q = Math.round(water().tile[i]); waterPick.got.push(q); sfx.play("splash"); scene.celebrate(i, 0x66d0ff); toast(L(`Water quality here: ${q}/100`, `Calidad del agua aquí: ${q}/100`), "good");
    if (waterPick.got.length < 3) { paintAdvisor(); return; }
    const [a, b, c] = waterPick.got; waterPick = null;
    const drop = [["town", a - b], ["low", b - c]].sort((x, z) => z[1] - x[1])[0];
    let close;
    const fb = h("p", { class: "np-why", "aria-live": "polite" });
    const ans = a - c > 2 ? "human" : "same";
    const opts = [["human", ["Farms, works and buildings along the way add runoff, and natural banks can only clean part of it.", "Granjas, talleres y edificios añaden vertidos y las orillas naturales solo limpian una parte."]], ["rain", ["Rivers always become dirtier by themselves as they flow.", "Los ríos siempre se ensucian solos al fluir."]], ["same", ["Little changes: the banks are trapping most of what runs off the land.", "Cambia poco: las orillas atrapan casi todo lo que escurre."]]];
    close = modal(L("What did you find?", "¿Qué has descubierto?"), [h("table", { class: "np-table" }, [[L("Upstream", "Aguas arriba"), a], [L("By the town", "Junto al pueblo"), b], [L("Downstream", "Aguas abajo"), c]].map(([n, v]) => h("tr", {}, h("th", {}, n), h("td", {}, v + "/100")))), h("p", {}, L("Which explanation fits your three measurements best?", "¿Qué explicación encaja mejor con tus tres medidas?")), h("div", { class: "np-opts" }, opts.map(([id, t]) => h("button", { type: "button", class: "np-opt", onclick: (e) => {
      if (id !== ans) { sfx.play("wrong"); e.currentTarget.classList.add("no"); fb.textContent = id === "rain" ? L("Compare with a wild river: banks, plants and microbes clean water as it flows. Look at your numbers again.", "En un río natural las orillas, plantas y microbios limpian el agua. Vuelve a mirar tus números.") : L("Look at your three numbers again. Did the value change much?", "Vuelve a mirar tus tres números. ¿Cambió mucho?"); return; }
      sfx.play("correct"); fb.textContent = ans === "human" ? L("Yes. Check the River quality map layer to see where it drops, then add buffers or a reed bed just upstream.", "Sí. Mira la capa Calidad del río para ver dónde baja y añade franjas o un filtro de juncos justo antes.") : L("Yes. Your banks are doing their job. Keep them.", "Sí. Tus orillas cumplen su función. Consérvalas.");
      [...e.currentTarget.parentNode.children].forEach((x) => (x.disabled = true)); s.seen.water = (s.seen.water || []).concat([{ y: s.year, a, b, c }]); fieldDone("water", 40, L("River survey complete", "Estudio del río completado")); fb.after(h("button", { type: "button", class: "np-btn go", onclick: () => close() }, L("Done", "Hecho")));
    } }, h("b", {}, P(t))))), fb], [], {});
    paintAdvisor();
  }
  function seedWalk() {
    setSpeed(0); setTool(null);
    const old = s.tiles.map((k, i) => (k.t === T.ANCIENT || (k.t === T.NATIVE && k.m > 0.6) ? i : -1)).filter((i) => i >= 0);
    const spots = []; for (let n = 0; spots.length < 5 && n < old.length; n++) { const i = old[(n * 37 + s.year * 11) % old.length]; if (!spots.includes(i)) spots.push(i); }
    seeds = { spots, got: 0 }; overlay = ""; scene.setOverlay(""); showSeedSpot(); paintAdvisor();
    toast(L("Follow the white marker. Tap it to collect seed.", "Sigue el marcador blanco. Tócalo para recoger semillas."));
  }
  function showSeedSpot() { const i = seeds.spots[0]; scene.focus(i, 12); scene.setCursor(i, 0xfff27a); cursor = i; clearInterval(showSeedSpot.t); showSeedSpot.t = setInterval(() => seeds && scene.celebrate(seeds.spots[0], 0xfff27a), 1600); scene.celebrate(i, 0xfff27a); }
  function pickSeed(i) {
    const target = seeds.spots[0];
    if (i !== target && !E.around(target, 1).includes(i)) { toast(L("Look for the glowing square.", "Busca la casilla que brilla."), "bad"); scene.focus(target, 12); return; }
    seeds.spots.shift(); seeds.got++; sfx.streak(seeds.got);
    const sp = [["Oak acorns", "Bellotas de roble"], ["Alder cones", "Piñas de aliso"], ["Hazel nuts", "Avellanas"], ["Birch seed", "Semillas de abedul"], ["Devil's-bit scabious seed", "Semillas de sucisa"]][seeds.got - 1];
    toast(P(sp) + ` (${seeds.got}/5)`, "good");
    if (seeds.got >= 5 || !seeds.spots.length) { seeds = null; clearInterval(showSeedSpot.t); scene.setCursor(null); s.seedBonus = s.year + 10; fieldDone("seeds", 0, L("Seed collected: restoring woodland, meadows and buffers costs 30% less for 10 years", "Semillas recogidas: restaurar bosque, praderas y franjas cuesta 30% menos durante 10 años")); modal(L("Why local seed?", "¿Por qué semillas locales?"), [h("img", { class: "np-photo", src: PH("ancient"), alt: L("Old native woodland", "Bosque nativo antiguo") }), h("p", {}, L("Local seed is adapted to local soil and weather and to the animals that depend on it. Old habitat is the source that restoration grows from: another reason you cannot swap it for new planting.", "La semilla local está adaptada al suelo, al clima y a los animales que dependen de ella. El hábitat viejo es la fuente de la que nace la restauración: otra razón para no cambiarlo por plantaciones nuevas."))]); return; }
    showSeedSpot(); paintAdvisor();
  }
  function cameraTrap() {
    setSpeed(0);
    const order = [2, 0, 3, 1].map((n) => SPECIES[(n + Math.floor(s.year / 12)) % 4]);
    let step = 0; const body = h("div", {}); let close;
    const paint = () => {
      const p = order[step];
      body.replaceChildren(h("p", { class: "np-mono" }, L(`Image ${step + 1} of 4`, `Imagen ${step + 1} de 4`)), h("div", { class: "np-trap" }, h("img", { src: PH(p.id), alt: L("Camera trap image. Clue: ", "Imagen de cámara trampa. Pista: ") + P(p.need) }), h("span", {}, "● REC")), h("p", {}, L("Who is this?", "¿Quién es?")),
        h("div", { class: "np-opts two" }, SPECIES.map((o) => h("button", { type: "button", class: "np-opt", onclick: (e) => {
          if (o.id !== p.id) { sfx.play("wrong"); e.currentTarget.classList.add("no"); e.currentTarget.disabled = true; return; }
          sfx.play("correct"); if (s.sightings[p.id] == null) s.sightings[p.id] = s.year;
          body.replaceChildren(h("img", { class: "np-photo", src: PH(p.id), alt: P(p.n) }), h("h3", {}, P(p.n)), h("p", {}, P(p.need)), h("button", { type: "button", class: "np-btn go", onclick: () => { step++; if (step < 4) return paint(); close(); fieldDone("cam", 60, L("Camera trap survey complete", "Fototrampeo completado")); } }, step < 3 ? L("Next image", "Siguiente imagen") : L("Finish", "Terminar")));
        } }, h("b", {}, P(o.n))))));
    };
    paint(); close = modal(L("Camera trap", "Cámara trampa"), [body], []);
  }

  /* ---------- menu, help, restart ---------- */
  function menu() {
    let close;
    const item = (label, fn) => h("button", { type: "button", class: "np-opt", onclick: () => { close(); fn(); } }, h("b", {}, label));
    close = modal(L("Menu", "Menú"), [h("div", { class: "np-opts two" },
      item(L("How to play", "Cómo se juega"), help), item(L("What is Nature Positive?", "¿Qué es Positivo para la Naturaleza?"), () => intro(false)), item(L("Chapters and goals", "Capítulos y metas"), chapters), item(L("Charts so far", "Gráficas"), () => modal(L("Since Year 0", "Desde el año 0"), [gatesView(), charts(), snapsView()], null, { wide: true })),
      item(L("Year 0 ecosystem report", "Informe del año 0"), () => baselineReport()), item(L("Field work", "Trabajo de campo"), fieldMenu), item(L("Save now", "Guardar ahora"), () => { save(); toast(L("Saved in this browser. You can close the page and come back.", "Guardado en este navegador. Puedes cerrar y volver."), "good"); }),
      item((() => { try { return localStorage.getItem("np-low") === "1"; } catch { return false; } })() ? L("Graphics: light (tap for full)", "Gráficos: ligeros (toca para completos)") : L("Graphics: full (tap for light)", "Gráficos: completos (toca para ligeros)"), () => { try { localStorage.setItem("np-low", localStorage.getItem("np-low") === "1" ? "0" : "1"); } catch {} save(); teardown(); launchGame(sim, { onClose }); }),
      s.finished ? item(L("Final report", "Informe final"), finalReport) : null),
      h("button", { type: "button", class: "np-btn warn wide", onclick: () => { close(); confirmRestart(); } }, L("Restart the whole game", "Reiniciar toda la partida"))], [{ label: L("Back to the valley", "Volver al valle"), cls: "go" }]);
  }
  function confirmRestart() {
    modal(L("Are you sure?", "¿Seguro?"), [h("p", { class: "np-warn crit" }, L(`All progress will be deleted: your town (year ${s.year}), your records, your field guide and your reflections. This cannot be undone.`, `Se borrará todo el progreso: tu pueblo (año ${s.year}), tus registros, tu guía de campo y tus reflexiones. No se puede deshacer.`))],
      [{ label: L("No, keep my valley", "No, conservar mi valle"), cls: "go" }, { label: L("Yes, delete and restart", "Sí, borrar y reiniciar"), cls: "warn", fn: () => { dead = true; sim.resetInvestigation(); teardown(); launchGame(sim, { onClose }); } }]);
  }
  function help() {
    modal(L("How to play", "Cómo se juega"), [h("ul", { class: "np-help" }, [
      [L("Goal", "Objetivo"), L("In 50 years, make a town that pays its way, a community that thrives and a valley with more nature than you found.", "En 50 años, crea un pueblo que se pague solo, una comunidad próspera y un valle con más naturaleza de la que encontraste.")],
      [L("Look around", "Mirar"), L("Drag to move. Scroll or pinch to zoom. Right-drag, or two fingers, to turn.", "Arrastra para moverte. Rueda o pellizco para el zoom. Botón derecho o dos dedos para girar.")],
      [L("Act", "Actuar"), L("Pick a tool at the bottom, then tap a square. With no tool, tapping tells you what is there.", "Elige una herramienta abajo y toca una casilla. Sin herramienta, tocar te dice qué hay.")],
      [L("Time", "Tiempo"), L("Time only moves when you press play or +1 year. It never moves while you are away.", "El tiempo solo avanza si pulsas jugar o +1 año. Nunca avanza si no estás.")],
      [L("Keyboard", "Teclado"), L("Arrows move the marker · Enter select · Space pause or play · N next year · + − zoom · Q E turn · Esc close.", "Flechas mueven el marcador · Intro selecciona · Espacio pausa · N año siguiente · + − zoom · Q E girar · Esc cerrar.")],
    ].map(([t, d]) => h("li", {}, h("b", {}, t), h("span", {}, d))))]);
  }
  function exit() { save(); teardown(); onClose?.(); }

  /* ---------- opening and ending ---------- */
  function curve() {
    return h("div", { class: "np-curve", html: `<svg viewBox="0 0 420 220" role="img" aria-label="${L("Graph: nature falls until 2030 is reached, then recovers above the 2020 level by 2050", "Gráfica: la naturaleza deja de caer antes de 2030 y se recupera por encima del nivel de 2020 para 2050")}"><line x1="40" y1="190" x2="410" y2="190" stroke="currentColor"/><line x1="40" y1="20" x2="40" y2="190" stroke="currentColor"/><line x1="40" y1="100" x2="410" y2="100" stroke="currentColor" stroke-dasharray="4 5" opacity=".6"/><path d="M110 100 C160 122 180 134 205 134 C260 134 300 80 400 44" fill="none" stroke="#2fbf71" stroke-width="5" stroke-linecap="round"/><path d="M110 100 C170 126 280 160 400 182" fill="none" stroke="#d9573b" stroke-width="3" stroke-dasharray="7 6"/><path d="M40 62 C70 72 90 88 110 100" fill="none" stroke="currentColor" stroke-width="3"/><g fill="currentColor" font-size="13" font-weight="700"><text x="100" y="208">2020</text><text x="190" y="208">2030</text><text x="375" y="208">2050</text><text x="46" y="96">${L("2020 level", "nivel 2020")}</text><text x="150" y="172">${L("halt and reverse", "detener y revertir")}</text><text x="300" y="36" fill="#2fbf71">${L("recovery", "recuperación")}</text><text x="270" y="182" fill="#d9573b">${L("business as usual", "seguir igual")}</text><text x="46" y="18">${L("nature", "naturaleza")}</text></g></svg>` });
  }
  function intro(first = true) {
    concept("np", true);
    modal(L("Nature Positive", "Positivo para la Naturaleza"), [curve(), h("p", {}, P(CONCEPTS[0].t)), h("p", {}, L("Doing less harm is not enough. A town can cut its damage by half and still leave less nature every year. Nature Positive asks: is there more, healthier, better connected nature than at the starting line?", "Hacer menos daño no basta. Un pueblo puede reducirlo a la mitad y seguir dejando menos naturaleza cada año. Positivo para la Naturaleza pregunta: ¿hay más naturaleza, más sana y mejor conectada que en la línea de salida?")), first ? h("p", { class: "np-mono" }, L("In this game Year 0 is your baseline, and Year 50 is when you are assessed.", "En este juego el año 0 es tu línea base y en el año 50 se te evalúa.")) : null],
      [{ label: first ? L("Meet my valley", "Conocer mi valle") : L("Got it", "Entendido"), cls: "go", fn: () => first && scene.flyover(11, () => baselineReport(true)) }], { wide: true, noX: first });
    if (first && !scene.is3d) return;
  }
  function baselineReport(first) {
    const b = s.baseline, h0 = s.history[0];
    modal(L("Year 0 ecosystem report", "Informe del ecosistema, año 0"), [h("p", {}, L("Measure before you act. This is the baseline every later result is compared with.", "Medir antes de actuar. Esta es la línea base con la que se compara todo lo demás.")),
      h("table", { class: "np-table" }, [[L("Valley", "Valle"), L("784 squares of 1 hectare", "784 casillas de 1 hectárea")], [L("Ancient native forest (irreplaceable)", "Bosque antiguo (irremplazable)"), b.ancient + " ha"], [L("Squares with good wild habitat", "Casillas con buen hábitat"), b.wild + " ha"], [L("River water quality", "Calidad del agua"), Math.round(b.water) + "/100"], [L("Connectivity", "Conectividad"), Math.round(b.connectivity) + "/100"], [L("Floodplain resilience", "Resiliencia de la llanura"), Math.round(b.resilience) + "/100"], ...SPECIES.map((p) => [P(p.n), h0[p.id] + " " + P(p.unit)])].map(([n, v]) => h("tr", {}, h("th", {}, n), h("td", {}, v)))),
      h("p", {}, L("The valley is not pristine: there is drained, over-grazed land waiting to be restored.", "El valle no está intacto: hay tierra drenada y sobrepastoreada que espera ser restaurada."))],
      [{ label: first ? L("Start building", "Empezar") : L("Got it", "Entendido"), cls: "go", fn: () => { if (first) { F().seen.intro = true; snapshot(); scene.overview(); save(); chapterIntro(CHAPTERS[0]); } } }], { noX: first });
  }
  function finalReport() {
    setSpeed(0); pending = null; scene.setPreview(null); closePanel();
    if (!s.snaps.some((x) => x.year === s.year)) { scene.overview(); scene.renderNow(1); snapshot(); }
    record(); concept("gbf", true);
    const won = E.won(s);
    sim.setResult("outcome", won ? "nature-positive" : "not-yet");
    sim.setResult("final", { year: s.year, nature: s.ix.nature, cash: Math.round(s.cash), pop: s.pop, economy: s.gates.economy.ok, community: s.gates.community.ok, naturegate: s.gates.nature.ok });
    const built = s.decisions.filter((d) => d.k === "build").length, zoned = s.decisions.filter((d) => d.k === "zone").length, councils = s.decisions.filter((d) => d.k === "council");
    const ask = (id, q) => { const a = h("textarea", { class: "np-text", rows: "3", "aria-label": q }); a.value = (F().reflections.find((r) => r.id === id) || {}).a || ""; a.addEventListener("input", () => { F().reflections = F().reflections.filter((r) => r.id !== id); F().reflections.push({ id, y: 50, q, a: a.value.slice(0, 600) }); sim.setScienceMethod("reflection", F().reflections.filter((r) => r.a).map((r) => `Year ${r.y}: ${r.q} ${r.a}`).join(" | ")); save(); }); return h("label", { class: "np-q" }, q, a); };
    sim.setScienceMethod("question", L("Can a town grow and still leave its valley with more nature than before?", "¿Puede un pueblo crecer y dejar su valle con más naturaleza que antes?"));
    sim.setScienceMethod("variables", L("Changed: what was built and protected, and where. Measured: nature index, habitat, river water, connectivity, four species, money and people. Kept the same: the valley, the Year 0 baseline and the scenario seed.", "Cambiado: qué se construyó y protegió, y dónde. Medido: índice de naturaleza, hábitat, agua del río, conectividad, cuatro especies, dinero y habitantes. Igual: el valle, la línea base del año 0 y la semilla del escenario."));
    sim.setScienceMethod("conclusion", won ? L("By the test of this model the valley ended Nature Positive: economy, community and nature were all met.", "Según este modelo, el valle terminó Positivo para la Naturaleza: economía, comunidad y naturaleza se cumplieron.") : L("By the test of this model the valley was not yet Nature Positive: at least one of economy, community and nature was not met.", "Según este modelo, el valle aún no era Positivo para la Naturaleza: faltó al menos una de economía, comunidad y naturaleza."));
    sim.setScienceMethod("results", `Year 0 to ${s.year}: nature index 100 to ${s.ix.nature}; water ${Math.round(s.baseline.water)} to ${Math.round(s.ix.water)}; connectivity ${Math.round(s.baseline.connectivity)} to ${Math.round(s.ix.connectivity)}; residents 14 to ${s.pop}; treasury 600 to ${Math.round(s.cash)}. Economy gate ${s.gates.economy.ok ? "met" : "not met"}, community ${s.gates.community.ok ? "met" : "not met"}, nature ${s.gates.nature.ok ? "met" : "not met"}. ${built} buildings, ${zoned} land-care actions, ${councils.length} council decisions, ${s.surveys} field surveys. Scenario seed ${s.seed}.`);
    if (won) { sfx.play("win"); for (let n = 0; n < 6; n++) setTimeout(() => scene.celebrate(E.idx(4 + ((n * 7) % 20), 5 + ((n * 11) % 18)), [0xffe36b, 0x7dffb0, 0x8fd0ff][n % 3]), n * 350); }
    save();
    modal(won ? L("Your valley is Nature Positive!", "¡Tu valle es Positivo para la Naturaleza!") : L("Year 50: not Nature Positive yet", "Año 50: aún no es Positivo para la Naturaleza"), [
      h("p", { class: "np-lede" }, won ? L("The town pays its way, people thrive, and there is measurably more nature than at Year 0.", "El pueblo se paga solo, la gente prospera y hay, de forma medible, más naturaleza que en el año 0.") : L("All three must be met together. The red crosses show what is still missing. That honesty is part of being Nature Positive.", "Las tres deben cumplirse a la vez. Las cruces muestran lo que falta. Esa honestidad forma parte de ser Positivo para la Naturaleza.")),
      gatesView(), snapsView(), charts(), speciesList(),
      h("h3", {}, L("Your story", "Tu historia")), h("p", {}, L(`${built} buildings · ${zoned} land-care actions · ${s.surveys} field surveys · ${Object.keys(s.goals).length}/15 chapter goals`, `${built} edificios · ${zoned} acciones de cuidado · ${s.surveys} muestreos · ${Object.keys(s.goals).length}/15 metas`)),
      h("ol", { class: "np-time-line" }, councils.map((d) => { const c = DILEMMAS.find((x) => x.id === d.t); return h("li", {}, h("b", {}, L("Year ", "Año ") + d.y), " " + P(c.title) + " → " + P(c.opts[d.o].n)); })),
      h("h3", {}, L("Think back", "Reflexiona")), ask("both", L("Which choice improved both nature and people?", "¿Qué decisión mejoró a la vez la naturaleza y a las personas?")), ask("trade", L("What was your biggest trade-off?", "¿Cuál fue tu mayor dilema?")), ask("change", L("What would you change if you started again?", "¿Qué cambiarías si empezaras de nuevo?")),
      h("h3", {}, L("From this valley to the real world", "Del valle al mundo real")), h("ul", { class: "np-real" }, [L("2022: the Kunming-Montreal Global Biodiversity Framework set a goal to conserve 30% of land and sea by 2030, and to have 30% of degraded areas under restoration.", "2022: el Marco Mundial de Kunming-Montreal fijó conservar el 30% de tierras y mares para 2030 y tener en restauración el 30% de las zonas degradadas."), L("You can help: learn your local species, join a river or bird survey, plant native flowers, avoid peat compost, and ask organisations for their baseline and results, not just promises.", "Puedes ayudar: conoce tus especies locales, únete a un muestreo de río o de aves, planta flores nativas, evita la turba y pide a las organizaciones su línea base y resultados, no solo promesas.")].map((t) => h("li", {}, t))),
      h("p", { class: "np-mono" }, L("Now leave the game and press Next to record, explain and download your report.", "Ahora sal del juego y pulsa Siguiente para registrar, explicar y descargar tu informe."))],
      [{ label: L("Keep playing (free play)", "Seguir jugando (libre)"), fn: () => { s.sandbox = true; save(); refreshAll(); } }, { label: L("Go to my report", "Ir a mi informe"), cls: "go", fn: () => exit() }], { wide: true });
  }

  /* ---------- keyboard ---------- */
  function key(e) {
    if (dead) return;
    const veil = el.modals.lastElementChild;
    if (e.key === "Escape") { e.preventDefault(); if (veil) { if (!veil.noX) veil.close(); } else if (!el.panel.hidden) { pending = null; scene.setPreview(null); closePanel(); } else if (tool) { setTool(null); paintTray(); } return; }
    if (veil) { if (e.key === "Tab") { const f = [...veil.querySelectorAll("button:not([disabled]),textarea,summary")]; if (!f.length) return; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } return; }
    if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
    const onButton = e.target.tagName === "BUTTON";
    const move = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (move) { e.preventDefault(); const [x, y] = E.xy(cursor); cursor = E.idx(Math.max(0, Math.min(N - 1, x + move[0])), Math.max(0, Math.min(N - 1, y + move[1]))); scene.setCursor(cursor); scene.focus(cursor); el.map.focus({ preventScroll: true }); el.map.setAttribute("aria-label", tileName(cursor)); hover(cursor); }
    else if ((e.key === "Enter") && !onButton) { e.preventDefault(); onPick(cursor); }
    else if (e.key === " " && !onButton) { e.preventDefault(); setSpeed(speed ? 0 : 1); }
    else if (e.key === "n" || e.key === "N") advance();
    else if (e.key === "+" || e.key === "=") scene.zoom(0.85); else if (e.key === "-") scene.zoom(1.18);
    else if (e.key === "q" || e.key === "Q") scene.rotate(-0.4); else if (e.key === "e" || e.key === "E") scene.rotate(0.4);
  }
  const tileName = (i) => { const k = s.tiles[i]; return k.b ? P(B[k.b].n) : k.r ? L("Road", "Camino") : P(TYPE[k.t].n); };
  const tip = h("div", { class: "np-tip", "aria-live": "polite", hidden: true }); root.append(tip);
  function hover(i, animal) {
    if (dead) return;
    if (i == null) { tip.hidden = true; return; }
    tip.hidden = false; tip.textContent = animal ? L("Animal here: tap to identify", "Hay un animal: toca para identificarlo") : tileName(i);
    if (!seeds) { if (tool?.kind === "build" && pending == null) { const p = E.preview(s, tool.id, i); scene.setPreview(tool.id, i, p.path, p.ok); scene.setCursor(i, p.ok ? 0x7dffb0 : 0xff7a66); tip.textContent += p.ok ? L(" · can build", " · se puede") : L(" · cannot build", " · no se puede"); } else if (pending == null) { cursor = i; scene.setCursor(i); } }
  }
  const onHidden = () => { if (document.hidden) { speed = 0; save(); paintTop(); } };
  document.addEventListener("keydown", key); document.addEventListener("visibilitychange", onHidden);

  function refreshAll() { if (dead) return; s.gates = E.gates(s); paintTop(); paintMeters(); paintGoods(); paintAdvisor(); paintTray(); }
  function teardown() { dead = true; clearInterval(clock); clearInterval(showSeedSpot.t); document.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", onHidden); scene?.dispose(); trayWatch.disconnect(); sfx.music(false); root.remove(); document.documentElement.style.overflow = prevOverflow; }

  /* ---------- go ---------- */
  const trayWatch = new ResizeObserver(() => root.style.setProperty("--tray", el.tray.offsetHeight + "px")); trayWatch.observe(el.tray);
  scene = createScene(el.map, { low, onPick, onHover: hover, onSighting: (sp) => { if (!modalStack) sighting(sp); } });
  el.view.append(
    h("button", { type: "button", "aria-label": L("Zoom in", "Acercar"), onclick: () => scene.zoom(0.8), html: IC.plus }), h("button", { type: "button", "aria-label": L("Zoom out", "Alejar"), onclick: () => scene.zoom(1.25), html: IC.minus }),
    h("button", { type: "button", "aria-label": L("Turn the view", "Girar la vista"), onclick: () => scene.rotate(0.6), html: IC.turn }), h("button", { type: "button", "aria-label": L("See the whole valley", "Ver todo el valle"), onclick: () => scene.overview(), html: IC.home }));
  el.view.prepend(muteButton(getLang()));
  sync(false); refreshAll(); sfx.music(true);
  el.map.focus({ preventScroll: true });
  root.__np = { get s() { return s; }, get scene() { return scene; }, advance, onPick, pickTool };
  if (!F().seen.intro) intro(true);
  else if (s.finished && !s.sandbox) finalReport();
  else toast(L(`Welcome back. Your valley is in year ${s.year}.`, `Bienvenido de nuevo. Tu valle está en el año ${s.year}.`), "good");
}
