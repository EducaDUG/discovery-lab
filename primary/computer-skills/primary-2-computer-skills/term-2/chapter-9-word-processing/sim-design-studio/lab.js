/* Design Studio: Style & Proofread — simulation-only lab (CLAUDE.md §19).
   State lives in api.state; scene.js only draws what it is given. */
import { mountExternalActivity } from "../../../../../../engine/external-activity.js?v=15";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { createScene } from "./scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const btn = (cls, label, onClick) => { const b = h("button", cls, label); b.type = "button"; b.addEventListener("click", onClick); return b; };

function mkSim(host, api) {
  const S = api.state;
  S.explored = S.explored || {}; S.done = S.done || {}; S.tab = S.tab || "type";
  const TEXT = [L("My Mini Guide", "Mi miniguía"), L("Amazing facts", "Datos curiosos"), L("Kiwis cannot fly.", "Los kiwis no vuelan."), L("Where they live", "Dónde viven"), L("Kiwis live in New Zealand.", "Los kiwis viven en Nueva Zelanda.")];
  S.blocks = S.blocks || TEXT.map(t => ({ t, style: "normal", font: "serif", size: 12 }));
  S.sel = S.sel || 0;
  S.layout = S.layout || { orient: "portrait", margin: "normal", align: "left", spacing: 1, indent: false, job: 0 };
  S.proof = S.proof || { fixed: {}, name: "" };
  S.ai = S.ai || {};

  const STATIONS = [["type", L("Type Foundry", "Fundición de letras"), "#ffb347"], ["layout", L("Layout Press", "Prensa de diseño"), "#35d0ff"], ["proof", L("Proof Desk", "Mesa de corrección"), "#ff7ab6"], ["find", L("Find & Replace", "Buscar y reemplazar"), "#2bf0a0"], ["ai", L("Rewrite Judge", "Juez de reescrituras"), "#a97bff"]];
  const GOALS = { type: ["title", "h1", "h2", "italic"], layout: ["jobs", "align", "space", "break", "tab"], proof: ["spell", "grammar", "name", "hidden"], find: ["all", "careful"], ai: ["ai"] };
  const total = Object.values(GOALS).flat().length;

  const top = h("div", "ww-top"), rank = h("div", "ww-rank"), miss = h("div", "ww-miss"); top.append(rank, miss);
  const grid = h("div", "ww-grid"), left = h("div", "ww-left"), view = h("div", "ww-view"), msg = h("div", "ww-msg"), nav = h("div", "ww-stations"), dock = h("div", "ww-dock");
  msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite"); nav.setAttribute("role", "tablist");
  view.append(msg); left.append(view, nav); grid.append(left, dock); host.append(top, grid);
  const scene = createScene(view, { lang: getLang() });

  const say = (t, kind = "") => { msg.textContent = t; msg.className = "ww-msg " + kind; };
  const explore = k => { S.explored[k] = true; api.save(); };
  function complete(key, text) {
    if (S.done[key]) return;
    S.done[key] = true; api.save(); hud(); scene.celebrate();
    const p = h("div", "ww-pop", "+100 XP"); view.append(p); setTimeout(() => p.remove(), 1200); say(text, "good");
  }
  const oops = t => { say(t, "bad"); scene.shake(); };
  function hud() {
    const n = Object.keys(S.done).length;
    const names = [L("Apprentice", "Aprendiz"), L("Typesetter", "Cajista"), L("Designer", "Diseñador"), L("Proofreader", "Corrector"), L("Studio Chief", "Jefe de estudio")];
    const lv = Math.min(4, Math.floor(n / 3.5));
    rank.innerHTML = `<div class="ww-badge">${lv + 1}</div><div><div class="ww-rn">${names[lv]}</div><div class="ww-xp"><i style="width:${n / total * 100}%"></i></div></div><span class="ww-num">${n * 100} XP</span>`;
    miss.innerHTML = ""; STATIONS.forEach(([k, name]) => miss.append(h("span", "ww-m" + (GOALS[k].every(g => S.done[g]) ? " done" : ""), name)));
  }
  function setTab(k) {
    S.tab = k; api.save();
    [...nav.children].forEach(b => b.setAttribute("aria-selected", b.dataset.k === k));
    dock.innerHTML = ""; scene.station(k); PANELS[k](dock);
  }
  STATIONS.forEach(([k, name, c]) => { const b = btn("ww-st", name, () => setTab(k)); b.dataset.k = k; b.style.setProperty("--c", c); b.setAttribute("role", "tab"); nav.append(b); });

  const card = (title, ...kids) => { const c = h("div", "ww-card"); c.append(h("h3", null, title), ...kids); return c; };
  const p = t => h("p", null, t);
  const tasks = items => { const u = h("ul", "ww-tasks"); items.forEach(([k, t]) => u.append(h("li", S.done[k] ? "ok" : "", t))); return u; };
  const seg = (opts, current, pick) => { const row = h("div", "ww-seg"); opts.forEach(([v, t]) => { const b = btn("", t, () => { row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); pick(v); }); b.setAttribute("aria-pressed", v === current); row.append(b); }); return row; };
  function choose(container, prompt, opts, onRight) {
    const box = h("div", "ww-ask"), row = h("div", "ww-opts"); box.append(p(`<strong>${prompt}</strong>`));
    opts.forEach(([text, right, why]) => { const b = btn("ww-opt", text, () => {
      if (right) { b.classList.add("right"); row.querySelectorAll("button").forEach(x => x.disabled = true); say(why, "good"); onRight(); }
      else { b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); oops(why); } }); row.append(b); });
    box.append(row); container.append(box);
  }
  const PANELS = {};

  /* ---------------- Type Foundry ---------------- */
  PANELS.type = d => {
    const list = h("div", "ww-doc"), tools = h("div", "ww-card"), toc = h("div", "ww-toc"), goals = h("div");
    const draw = () => {
      list.innerHTML = "";
      S.blocks.forEach((b, i) => {
        const x = btn("ww-blk " + b.style, b.t, () => { S.sel = i; draw(); });
        x.setAttribute("aria-pressed", S.sel === i);
        x.style.cssText = `font-family:${b.font === "serif" ? "'Times New Roman',serif" : "Arial,sans-serif"};font-size:${8 + b.size * .7}px;font-weight:${b.b ? 800 : 400};font-style:${b.i ? "italic" : "normal"};text-decoration:${b.u ? "underline" : "none"}`;
        list.append(x);
      });
      const heads = S.blocks.filter(b => b.style === "h1" || b.style === "h2");
      toc.innerHTML = `<b>${L("Contents (built from heading styles only)", "Índice (solo con estilos de encabezado)")}</b>` + (heads.length ? heads.map(b => `<div class="${b.style}">${b.t}</div>`).join("") : `<div>${L("Empty: no heading styles yet.", "Vacío: aún no hay encabezados.")}</div>`);
      goals.innerHTML = ""; goals.append(tasks([
        ["title", L("Title: Arial, 24 pt or bigger, bold.", "Título: Arial, 24 pt o más, negrita.")],
        ["h1", L("Give “Amazing facts” the Heading 1 style.", "Pon «Datos curiosos» en Encabezado 1.")],
        ["h2", L("Give “Where they live” the Heading 2 style.", "Pon «Dónde viven» en Encabezado 2.")],
        ["italic", L("Make “Kiwis cannot fly.” italic, still Normal, 12 pt.", "Pon «Los kiwis no vuelan.» en cursiva, Normal, 12 pt.")]]));
      scene.page({ blocks: S.blocks, sel: S.sel });
    };
    const check = () => {
      const [t, a, f, w] = S.blocks;
      if (t.font === "sans" && t.size >= 24 && t.b) complete("title", L("A clear title: bigger, bolder, easy to spot.", "Un título claro: grande, en negrita y visible."));
      if (a.style === "h1") complete("h1", L("Heading 1 marks a main section, and the contents noticed.", "Encabezado 1 marca una sección principal y el índice lo detecta."));
      if (w.style === "h2") complete("h2", L("Heading 2 marks a subsection.", "Encabezado 2 marca una subsección."));
      if (f.i && f.style === "normal" && f.size === 12) complete("italic", L("Italic adds emphasis without pretending to be a heading.", "La cursiva da énfasis sin fingir ser un encabezado."));
    };
    const change = (fn) => { fn(S.blocks[S.sel]); api.save(); scene.stamp(); check(); draw(); paintTools(); };
    function paintTools() {
      const b = S.blocks[S.sel]; tools.innerHTML = "";
      tools.append(h("h3", null, L("Tools for the selected line", "Herramientas para la línea elegida")),
        seg([["normal", "Normal"], ["h1", L("Heading 1", "Encabezado 1")], ["h2", L("Heading 2", "Encabezado 2")]], b.style, v => { explore("styles"); change(x => { x.style = v; x.size = v === "h1" ? 20 : v === "h2" ? 16 : 12; x.b = v !== "normal"; }); }),
        seg([["serif", "Times New Roman"], ["sans", "Arial"]], b.font, v => { explore("fonts"); change(x => x.font = v); }),
        seg([12, 16, 24, 36].map(n => [n, n + " pt"]), b.size, v => change(x => x.size = v)));
      const bi = h("div", "ww-row");
      [["b", "<b>B</b>"], ["i", "<i>I</i>"], ["u", "<u>U</u>"]].forEach(([k, t]) => { const x = btn("ww-t", t, () => change(o => o[k] = !o[k])); x.setAttribute("aria-pressed", !!b[k]); x.setAttribute("aria-label", { b: L("Bold", "Negrita"), i: L("Italic", "Cursiva"), u: L("Underline", "Subrayado") }[k]); bi.append(x); });
      tools.append(bi);
    }
    d.append(card(L("Tap a line, then style it", "Toca una línea y dale estilo"), list, toc, goals), tools);
    paintTools(); draw();
  };

  /* ---------------- Layout Press ---------------- */
  PANELS.layout = d => {
    const Y = S.layout;
    const goals = h("div");
    const paint = () => {
      goals.innerHTML = ""; goals.append(tasks([["jobs", L("Choose the orientation for both print jobs.", "Elige la orientación de los dos encargos.")], ["align", L("Centre the title, then try justified.", "Centra el título y prueba justificado.")], ["space", L("Set line spacing 1.5 and an indent.", "Pon interlineado 1,5 y sangría.")], ["break", L("Start chapter two on a new page that stays there.", "Empieza el capítulo dos en una página nueva que no se mueva.")], ["tab", L("Line up the prices so they never drift.", "Alinea los precios para que no se muevan.")]]));
      scene.page({ layout: Y });
    };
    const set = (k, v) => { Y[k] = v; api.save(); explore("layout"); scene.stamp(); paint(); };
    const JOBS = [["landscape", L("Job 1: a wide timetable with seven columns.", "Encargo 1: un horario ancho de siete columnas.")], ["portrait", L("Job 2: a formal letter to your head teacher.", "Encargo 2: una carta formal a la dirección.")]];
    const job = h("p");
    const jobText = () => job.innerHTML = `<strong>${S.done.jobs ? L("Both jobs printed.", "Los dos encargos impresos.") : JOBS[Y.job][1]}</strong>`;
    const c1 = card(L("Page setup", "Configurar página"), job,
      seg([["portrait", L("Portrait", "Vertical")], ["landscape", L("Landscape", "Horizontal")]], Y.orient, v => set("orient", v)),
      btn("ww-go", L("Print this job", "Imprimir el encargo"), () => {
        if (S.done.jobs) return say(L("Both jobs are done.", "Los dos encargos están hechos."), "good");
        if (Y.orient !== JOBS[Y.job][0]) return oops(Y.job === 0 ? L("Seven columns are squashed on a tall page. Which page is wide?", "Siete columnas quedan apretadas en una hoja alta. ¿Cuál es ancha?") : L("A letter reads best on a tall page.", "Una carta se lee mejor en una hoja alta."));
        scene.print(); if (Y.job === 0) { Y.job = 1; api.save(); say(L("Printed! Now the next job.", "¡Impreso! Ahora el siguiente."), "good"); } else complete("jobs", L("Orientation chosen by what the content needs.", "Orientación elegida según el contenido."));
        jobText();
      }),
      p(L("Margins: the white space around the page", "Márgenes: el espacio blanco alrededor")),
      seg([["narrow", L("Narrow", "Estrechos")], ["normal", "Normal"], ["wide", L("Wide", "Anchos")]], Y.margin, v => set("margin", v)));
    jobText();
    const tried = new Set();
    const c2 = card(L("Paragraph", "Párrafo"), p(L("Alignment", "Alineación")),
      seg([["left", L("Left", "Izquierda")], ["center", L("Centre", "Centro")], ["right", L("Right", "Derecha")], ["justify", L("Justify", "Justificado")]], Y.align, v => { set("align", v); tried.add(v); if (v === "justify") say(L("Justified: both edges line up, but word gaps can stretch.", "Justificado: ambos bordes rectos, pero los huecos se estiran.")); if (tried.has("center") && tried.has("justify")) complete("align", L("Centre suits short titles; left is easiest for paragraphs.", "El centro va bien a títulos; la izquierda, a párrafos.")); }),
      p(L("Line spacing and indent", "Interlineado y sangría")),
      seg([[1, "1.0"], [1.5, "1.5"], [2, "2.0"]], Y.spacing, v => { set("spacing", v); sp(); }),
      seg([[false, L("No indent", "Sin sangría")], [true, L("Indent", "Con sangría")]], Y.indent, v => { set("indent", v); sp(); }));
    function sp() { if (Y.spacing === 1.5 && Y.indent) complete("space", L("White space shows where ideas start.", "El espacio blanco muestra dónde empiezan las ideas.")); }

    const demo = h("div", "ww-pages");
    let method = "", added = 0;
    const pages = () => {
      const lines = 3 + added, gap = method === "enter" ? 5 : 0;
      const start = method === "break" ? 8 : lines + gap;
      demo.innerHTML = [0, 1].map(n => `<div class="ww-pg"><small>${n + 1}</small>${Array.from({ length: 8 }, (_, r) => { const i = n * 8 + r; return i < lines ? "<i></i>" : i === start && method ? `<b>${L("Chapter two", "Capítulo dos")}</b>` : "<span></span>"; }).join("")}</div>`).join("");
    };
    const c3 = card(L("New page: Enter or page break?", "Página nueva: ¿Intro o salto de página?"), p(L("Push chapter two to page 2, then add two more lines to chapter one.", "Lleva el capítulo dos a la página 2 y añade dos líneas al capítulo uno.")), demo,
      (() => { const r = h("div", "ww-row"); r.append(
        btn("ww-t", L("Press Enter many times", "Pulsar Intro muchas veces"), () => { method = "enter"; added = 0; pages(); explore("break"); }),
        btn("ww-t", L("Insert page break (Ctrl Enter)", "Insertar salto (Ctrl Intro)"), () => { method = "break"; added = 0; pages(); explore("break"); }),
        btn("ww-t", L("Add two lines above", "Añadir dos líneas arriba"), () => { if (!method) return oops(L("First choose how to start the new page.", "Primero elige cómo empezar la página nueva.")); added += 2; pages(); if (method === "enter") oops(L("The empty lines pushed chapter two down. It drifted!", "Las líneas vacías han empujado el capítulo dos. ¡Se ha movido!")); else complete("break", L("A page break keeps the new page exactly where it belongs.", "El salto de página mantiene la página nueva en su sitio.")); })); return r; })());
    pages();

    const list = h("pre", "ww-tabs"); let mode = "space", big = false;
    const ITEMS = [[L("Pencil", "Lápiz"), "$1"], [L("Notebook", "Cuaderno"), "$3"], [L("Water bottle", "Botella de agua"), "$8"]];
    const tabs = () => { list.style.fontSize = big ? "1.25rem" : ".95rem"; list.innerHTML = ITEMS.map(([a, b]) => mode === "tab" ? `<span>${a}</span><b>${b}</b>` : `<span>${a}${"&nbsp;".repeat(Math.max(2, 14 - a.length))}${b}</span>`).join(""); list.className = "ww-tabs " + mode; };
    const c4 = card(L("Tab stops", "Tabulaciones"), list, (() => { const r = h("div", "ww-row"); r.append(
      btn("ww-t", L("Use spaces", "Usar espacios"), () => { mode = "space"; tabs(); oops(L("Spaces cannot line up: letters have different widths.", "Con espacios no se alinea: cada letra tiene un ancho.")); }),
      btn("ww-t", L("Set a tab stop", "Poner tabulación"), () => { mode = "tab"; tabs(); explore("tab"); say(L("Now make the letters bigger to test it.", "Ahora agranda la letra para probarlo.")); }),
      btn("ww-t", L("Bigger letters", "Letra más grande"), () => { big = !big; tabs(); if (mode === "tab") complete("tab", L("A tab stop holds the column whatever the size.", "La tabulación mantiene la columna con cualquier tamaño.")); })); return r; })());
    tabs();
    d.append(card(L("Your design jobs", "Tus encargos"), goals), c1, c2, c3, c4); paint();
  };

  /* ---------------- Proof Desk ---------------- */
  PANELS.proof = d => {
    const P = S.proof;
    const WORDS = L(
      "The pengiun swims fast . It are a bird . Aroha saw one . Aroha says they make there nests near the sea .",
      "El pingüno nada rápido . Los pingüinos es aves . Aroha vio uno . Aroha dice que asen sus nidos cerca del mar .").split(" ");
    const RULES = L(
      { pengiun: ["spell", "red", [["pension", false], ["penguin", true], ["pending", false]]], are: ["grammar", "blue", [["is", true], ["am", false], ["be", false]]], there: ["hidden", "", [["their", true], ["they're", false], ["there", false]]] },
      { "pingüno": ["spell", "red", [["pingajo", false], ["pingüino", true], ["ping", false]]], es: ["grammar", "blue", [["son", true], ["eres", false], ["está", false]]], asen: ["hidden", "", [["hacen", true], ["hasen", false], ["asen", false]]] });
    const txt = h("div", "ww-proof"), pop = h("div", "ww-card"), goals = h("div"); pop.hidden = true;
    const current = w => P.fixed[w] || w;
    const draw = () => {
      txt.innerHTML = "";
      WORDS.forEach(w => {
        if (w === ".") return txt.append(".");
        const r = RULES[w]; let cls = "ww-w";
        if (r && !P.fixed[w] && r[1]) cls += " " + r[1];
        if (w === "Aroha" && !P.name) cls += " red";
        txt.append(" ", btn(cls, current(w), () => open(w)));
      });
      goals.innerHTML = ""; goals.append(tasks([["spell", L("Fix the spelling mistake.", "Corrige la falta de ortografía.")], ["grammar", L("Fix the grammar mistake.", "Corrige el error gramatical.")], ["name", L("Aroha is your friend’s name, spelt correctly. Deal with it for both.", "Aroha es el nombre de tu amiga y está bien. Resuélvelo en los dos.")], ["hidden", L("Find one mistake the checker did not underline.", "Encuentra un error que el corrector no subrayó.")]]));
      scene.page({ proof: WORDS.map(w => ({ t: current(w), mark: w === "Aroha" ? (P.name ? "" : "red") : RULES[w] && !P.fixed[w] ? RULES[w][1] : "" })) });
    };
    function open(w) {
      explore("proof"); pop.hidden = false; pop.innerHTML = ""; pop.append(h("h3", null, L("Checker: ", "Corrector: ") + current(w)));
      const row = h("div", "ww-opts");
      if (w === "Aroha") {
        const done = (how, text) => { P.name = how; api.save(); scene.stamp(); draw(); pop.hidden = true; complete("name", text); };
        row.append(btn("ww-opt", L("Change to “Aroma”", "Cambiar por «Aroma»"), () => oops(L("That changes your friend’s name. The checker is only guessing.", "Eso cambia el nombre de tu amiga. El corrector solo adivina."))),
          btn("ww-opt", L("Ignore once", "Omitir una vez"), () => oops(L("Ignore once skips one. The other Aroha stays underlined.", "Omitir una vez salta uno; el otro Aroha sigue subrayado."))),
          btn("ww-opt", L("Ignore all", "Omitir todo"), () => done("ignore", L("Ignore All skips every match in this document.", "Omitir todo salta todas las coincidencias de este documento."))),
          btn("ww-opt", L("Add to dictionary", "Añadir al diccionario"), () => done("dict", L("Added: it will be recognised in future documents too.", "Añadido: se reconocerá también en otros documentos."))));
      } else if (RULES[w] && !P.fixed[w]) {
        RULES[w][2].forEach(([s, ok]) => row.append(btn("ww-opt", s, () => {
          if (!ok) return oops(L("Read the whole sentence aloud. That one does not fit.", "Lee la frase entera en voz alta. Esa no encaja."));
          P.fixed[w] = s; api.save(); scene.stamp(); draw(); pop.hidden = true;
          complete(RULES[w][0], RULES[w][0] === "hidden" ? L("A real word in the wrong place. Only a careful reader finds it.", "Una palabra mal usada: solo la encuentra quien lee con atención.") : L("Fixed, because you chose the suggestion that fits.", "Corregido, porque elegiste la sugerencia que encaja."));
        })));
      } else row.append(p(L("No problem found here. Keep reading.", "Aquí no hay ningún problema. Sigue leyendo.")));
      pop.append(row);
    }
    d.append(card(L("Tap any word to check it", "Toca cualquier palabra para revisarla"), txt, goals), pop); draw();
  };

  /* ---------------- Find & Replace ---------------- */
  PANELS.find = d => {
    const BASE = L("The blue bird has blue wings. A bluebird sits on a blue rock.", "El pájaro azul tiene un ala azul. Un pez azulado nada junto a una roca azul.");
    const WORD = L("blue", "azul"), NEW = L("green", "verde");
    let text = BASE, idx = -1;
    const out = h("div", "ww-proof"), count = h("p", "ww-lbl"), inp = h("input", "ww-in");
    inp.value = ""; inp.placeholder = L("Word to find", "Palabra que buscar"); inp.setAttribute("aria-label", inp.placeholder);
    const hits = () => { const q = inp.value.trim().toLowerCase(); const r = []; if (!q) return r; let i = -1; const low = text.toLowerCase(); while ((i = low.indexOf(q, i + 1)) >= 0) r.push(i); return r; };
    const draw = () => {
      const H = hits(), n = inp.value.trim().length; let s = "", last = 0;
      H.forEach((i, k) => { s += text.slice(last, i) + `<mark class="${k === idx ? "cur" : ""}">${text.slice(i, i + n)}</mark>`; last = i + n; });
      out.innerHTML = s + text.slice(last); count.textContent = inp.value ? L(`${H.length} matches`, `${H.length} coincidencias`) : "";
      scene.page({ find: { text, q: inp.value.trim() } });
    };
    const goalBox = h("div");
    const goals = () => { goalBox.innerHTML = ""; goalBox.append(tasks([["all", L("Try Replace All, then check what it broke.", "Prueba Reemplazar todo y mira qué rompe.")], ["careful", L("Start again: change only the wings to green.", "Empieza de nuevo: cambia solo el ala a verde.")]])); };
    const wingsAt = () => BASE.indexOf(L("blue wings", "azul. Un"));
    const next = () => { const H = hits(); if (!H.length) return oops(L("Type a word that is in the text.", "Escribe una palabra que esté en el texto.")); idx = (idx + 1) % H.length; explore("find"); draw(); say(L(`Match ${idx + 1} of ${H.length}. Replace it, or find the next one.`, `Coincidencia ${idx + 1} de ${H.length}. Reemplaza o busca la siguiente.`)); };
    const one = () => { const H = hits(); if (idx < 0 || !H.length) return next(); const i = H[idx], n = inp.value.trim().length;
      text = text.slice(0, i) + NEW + text.slice(i + n); idx = -1; scene.stamp(); draw();
      if (text === BASE.slice(0, wingsAt()) + NEW + BASE.slice(wingsAt() + WORD.length)) { complete("careful", L("Only the match you meant has changed.", "Solo ha cambiado la que querías.")); goals(); }
      else if (i !== wingsAt()) oops(L("That was not the wings. Press Undo and check each match first.", "Esa no era la del ala. Deshaz y revisa cada coincidencia."));
    };
    const all = () => { if (!hits().length) return oops(L("Find the word first.", "Primero busca la palabra.")); text = text.replace(new RegExp(inp.value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), NEW); idx = -1; scene.stamp(); draw(); explore("replaceall"); complete("all", L("Replace All changed every match, even inside other words.", "Reemplazar todo cambió todo, incluso dentro de otras palabras.")); goals(); };
    inp.addEventListener("input", () => { idx = -1; draw(); });
    const r = h("div", "ww-row");
    r.append(btn("ww-go sm", L("Find next", "Buscar siguiente"), next), btn("ww-go sm", L("Replace this one", "Reemplazar esta"), one), btn("ww-go sm danger", L("Replace all", "Reemplazar todo"), all), btn("ww-go sm ghost", L("Undo / start again", "Deshacer / empezar"), () => { text = BASE; idx = -1; draw(); say(L("The original text is back.", "Vuelve el texto original.")); }));
    d.append(card(L(`Find “${WORD}”, replace with “${NEW}”`, `Busca «${WORD}» y pon «${NEW}»`), inp, count, out, r, goalBox)); goals(); draw();
  };

  /* ---------------- Rewrite Judge ---------------- */
  PANELS.ai = d => {
    const SETS = [
      [L("The bird was small and it was quick.", "El ave era pequeña y era rápida."), L("The small bird moved quickly.", "La pequeña ave se movía rápido."), true],
      [L("Some kiwis live in forests.", "Algunos kiwis viven en bosques."), L("All kiwis live in forests.", "Todos los kiwis viven en bosques."), false],
      [L("I think penguins are funny when they waddle.", "Creo que los pingüinos son graciosos al caminar."), L("Penguin locomotion exhibits considerable comedic properties.", "La locomoción del pingüino exhibe notables propiedades cómicas."), false],
      [L("We saw three kiwis at the sanctuary.", "Vimos tres kiwis en el santuario."), L("At the sanctuary, we saw three kiwis.", "En el santuario vimos tres kiwis."), true]];
    const c = card(L("Keep or reject each rewrite", "Acepta o rechaza cada reescritura"), p(L("Keep it only if it says the same thing and still sounds like you.", "Acéptala solo si dice lo mismo y sigue sonando a ti.")));
    SETS.forEach(([a, b, ok], i) => {
      const row = h("div", "ww-who"); row.append(p(`<small>${L("Yours", "Tuya")}</small><br>${a}`), p(`<small>${L("Suggested", "Sugerida")}</small><br><strong>${b}</strong>`),
        seg([[true, L("Keep", "Aceptar")], [false, L("Reject", "Rechazar")]], S.ai[i], v => {
          explore("ai"); scene.page({ compare: [a, b] });
          if (v !== ok) { row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false")); return oops(i === 1 ? L("Compare the first word. Has a fact changed?", "Mira la primera palabra. ¿Ha cambiado un dato?") : i === 2 ? L("Would a Year 6 writer say it like that?", "¿Lo diría así alguien de Año 6?") : L("The facts and the voice are the same here.", "Los datos y la voz son los mismos.")); }
          S.ai[i] = v; api.save(); scene.stamp(); say(v ? L("Same meaning, clear and still yours.", "Mismo sentido, claro y sigue siendo tuyo.") : L("Good catch.", "Bien visto."), "good");
          if (SETS.every((s, k) => S.ai[k] === s[2])) complete("ai", L("You are the editor: the tool only suggests.", "Editas tú: la herramienta solo sugiere."));
        }));
      c.append(row);
    });
    d.append(c); scene.page({ compare: [SETS[0][0], SETS[0][1]] });
  };

  hud(); setTab(S.tab);
  say(L("Pick a station. Drag the studio to look around.", "Elige una estación. Arrastra el estudio para mirar."));
}

mountExternalActivity({ simulation: mkSim });
