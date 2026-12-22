/* Publishing House: Build & Publish — simulation-only lab (CLAUDE.md §19). */
import { mountExternalActivity } from "../../../../../../engine/external-activity.js?v=16";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { createScene } from "./scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const btn = (cls, label, onClick) => { const b = h("button", cls, label); b.type = "button"; b.addEventListener("click", onClick); return b; };

function mkSim(host, api) {
  const S = api.state;
  S.explored = S.explored || {}; S.done = S.done || {}; S.tab = S.tab || "pic";
  S.pic = S.pic || { size: 1, wrap: "inline", credit: false, alt: false };
  S.tb = S.tb || { rows: 2, cols: 2, header: false, list: "", head: false, num: false };

  const STATIONS = [["pic", L("Picture Desk", "Mesa de imágenes"), "#ffb347"], ["table", L("Table Workshop", "Taller de tablas"), "#35d0ff"], ["hist", L("Version Vault", "Cámara de versiones"), "#ff7ab6"], ["print", L("Print Room", "Sala de impresión"), "#2bf0a0"], ["refs", L("Reference Library", "Biblioteca"), "#a97bff"]];
  const GOALS = { pic: ["licence", "resize", "wrap", "alt"], table: ["grid", "header", "lists", "foot"], hist: ["restore", "review"], print: ["preview", "pdf", "range"], refs: ["toc", "note", "link"] };
  const total = Object.values(GOALS).flat().length;

  const top = h("div", "ww-top"), rank = h("div", "ww-rank"), miss = h("div", "ww-miss"); top.append(rank, miss);
  const grid = h("div", "ww-grid"), left = h("div", "ww-left"), view = h("div", "ww-view"), msg = h("div", "ww-msg"), nav = h("div", "ww-stations"), dock = h("div", "ww-dock");
  msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite"); nav.setAttribute("role", "tablist");
  view.append(msg); left.append(view, nav); grid.append(left, dock); host.append(top, grid);
  const scene = createScene(view, { lang: getLang() });

  const say = (t, kind = "") => { msg.textContent = t; msg.className = "ww-msg " + kind; };
  const explore = k => { S.explored[k] = true; api.save(); };
  let goalList = [];
  const checks = () => goalList.forEach(([k, li]) => li.className = S.done[k] ? "ok" : "");
  const tasks = items => { const u = h("ul", "ww-tasks"); goalList = items.map(([k, t]) => { const li = h("li", S.done[k] ? "ok" : "", t); u.append(li); return [k, li]; }); return u; };
  function complete(key, text) {
    if (S.done[key]) return;
    S.done[key] = true; api.save(); hud(); scene.celebrate(); checks();
    const p = h("div", "ww-pop", "+100 XP"); view.append(p); setTimeout(() => p.remove(), 1200); say(text, "good");
  }
  const oops = t => { say(t, "bad"); scene.shake(); };
  function hud() {
    const n = Object.keys(S.done).length;
    const names = [L("Intern", "Aprendiz"), L("Writer", "Redacción"), L("Editor", "Edición"), L("Publisher", "Publicación"), L("Press Boss", "Dirección")];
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
  const seg = (opts, current, pick) => { const row = h("div", "ww-seg"); opts.forEach(([v, t]) => { const b = btn("", t, () => { row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); pick(v); }); b.setAttribute("aria-pressed", v === current); row.append(b); }); return row; };
  const row = (...kids) => { const r = h("div", "ww-row"); r.append(...kids); return r; };
  function choose(container, prompt, opts, onRight) {
    const box = h("div", "ww-ask"), r = h("div", "ww-opts"); box.append(p(`<strong>${prompt}</strong>`));
    opts.forEach(([text, right, why]) => { const b = btn("ww-opt", text, () => {
      if (right) { b.classList.add("right"); r.querySelectorAll("button").forEach(x => x.disabled = true); say(why, "good"); scene.stamp(); onRight(); }
      else { b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); oops(why); } }); r.append(b); });
    box.append(r); container.append(box);
  }
  const PANELS = {};

  /* ---------------- Picture Desk ---------------- */
  PANELS.pic = d => {
    const P = S.pic, paint = () => { api.save(); scene.page({ pic: P }); };
    const c1 = card(L("Your jobs", "Tus tareas"), tasks([["licence", L("Choose a picture you may use, and credit it.", "Elige una imagen que puedas usar y cítala.")], ["resize", L("Make it bigger without squashing the penguin.", "Agrándala sin deformar al pingüino.")], ["wrap", L("Let the words flow beside the picture.", "Haz que el texto rodee la imagen.")], ["alt", L("Describe the picture for someone who cannot see it.", "Describe la imagen para quien no puede verla.")]]));
    const c2 = card(L("1. Which picture?", "1. ¿Qué imagen?"));
    choose(c2, L("Your guide will be shared with families.", "Tu guía se compartirá con las familias."), [
      [L("Any image from a search result", "Cualquier imagen de una búsqueda"), false, L("Finding a picture does not give you permission to use it.", "Encontrar una imagen no da permiso para usarla.")],
      [L("A photo with a free licence, plus a credit", "Una foto con licencia libre y su autor"), true, L("Licence checked, author credited.", "Licencia comprobada y autor citado.")],
      [L("A photo with the watermark cropped off", "Una foto con la marca de agua recortada"), false, L("Removing a watermark takes someone's work.", "Quitar la marca es apropiarse del trabajo ajeno.")]], () => { P.credit = true; paint(); complete("licence", L("Credit added under the picture.", "Autoría añadida bajo la imagen.")); });
    const c3 = card(L("2. Resize", "2. Cambiar tamaño"), row(
      btn("ww-t", L("Drag a side handle", "Arrastrar un lado"), () => { P.size = "wide"; paint(); explore("resize"); oops(L("Stretched! A side handle changes only the width.", "¡Deformada! Un lado cambia solo la anchura.")); }),
      btn("ww-t", L("Drag a corner handle", "Arrastrar una esquina"), () => { P.size = 1.4; paint(); explore("resize"); complete("resize", L("A corner keeps the shape.", "La esquina mantiene la forma.")); })));
    const c4 = card(L("3. Wrapping", "3. Ajuste de texto"), seg([["inline", L("In line", "En línea")], ["wrap", L("Wrap text", "Ajustar texto")], ["topbottom", L("Top and bottom", "Arriba y abajo")]], P.wrap, v => { P.wrap = v; paint(); explore("wrap"); if (v === "wrap") complete("wrap", L("Words now flow round the picture.", "Las palabras rodean la imagen.")); else say(v === "inline" ? L("In line: the picture sits like a giant letter.", "En línea: la imagen actúa como una letra gigante.") : L("Top and bottom: no words beside it.", "Arriba y abajo: sin texto a los lados.")); }));
    const c5 = card(L("4. Alt text", "4. Texto alternativo"));
    choose(c5, L("Pick the most useful description.", "Elige la descripción más útil."), [
      [L("Image number 4, inserted today", "Imagen número 4, insertada hoy"), false, L("That says nothing about what is shown.", "No dice qué se ve.")],
      [L("The head of a king penguin, seen close up", "La cabeza de un pingüino rey, de cerca"), true, L("Short, specific and true to the photo.", "Breve, concreto y fiel a la foto.")],
      [L("A very nice picture that I really like", "Una imagen muy bonita que me gusta"), false, L("An opinion does not describe the picture.", "Una opinión no describe la imagen.")]], () => { P.alt = true; paint(); complete("alt", L("A screen reader can now describe it.", "Un lector de pantalla ya puede describirla.")); });
    d.append(c1, c2, c3, c4, c5); paint();
  };

  /* ---------------- Table Workshop ---------------- */
  PANELS.table = d => {
    const T = S.tb;
    const DATA = [[L("Bird", "Ave"), L("Height", "Altura"), L("Home", "Hogar")], ["Kiwi", "40 cm", L("Forest", "Bosque")], [L("King penguin", "Pingüino rey"), "90 cm", L("Coast", "Costa")], ["Kea", "48 cm", L("Mountains", "Montañas")]];
    const tbl = h("table", "ww-table");
    const paint = () => {
      api.save(); tbl.innerHTML = "";
      for (let r = 0; r < T.rows; r++) { const tr = h("tr"); for (let c = 0; c < T.cols; c++) tr.append(h(r === 0 && T.header ? "th" : "td", null, DATA[r][c])); tbl.append(tr); }
      scene.page({ table: { rows: DATA.slice(0, T.rows).map(x => x.slice(0, T.cols)), header: T.header, list: T.list, head: T.head, num: T.num } });
    };
    const grow = () => { paint(); explore("table"); scene.stamp(); if (T.rows === 4 && T.cols === 3) complete("grid", L("Every fact has its own cell.", "Cada dato tiene su celda.")); };
    const c1 = card(L("Your jobs", "Tus tareas"), tasks([["grid", L("Make room for three birds, each with height and home.", "Haz sitio para tres aves, con altura y hogar.")], ["header", L("Make the top row a header row.", "Convierte la fila superior en encabezado.")], ["lists", L("Choose the right kind of list twice.", "Elige dos veces el tipo de lista correcto.")], ["foot", L("Set up the header and the page numbers.", "Configura el encabezado y la numeración.")]]));
    const c2 = card(L("Build the table", "Construye la tabla"), tbl, row(
      btn("ww-t", L("Add row", "Añadir fila"), () => { T.rows = Math.min(4, T.rows + 1); grow(); }), btn("ww-t", L("Add column", "Añadir columna"), () => { T.cols = Math.min(3, T.cols + 1); grow(); }),
      btn("ww-t", L("Header row", "Fila de encabezado"), () => { T.header = !T.header; paint(); scene.stamp(); if (T.header) complete("header", L("The header row names each column.", "El encabezado nombra cada columna.")); })));
    const c3 = card(L("Bullets or numbers?", "¿Viñetas o números?"));
    const got = new Set(); const one = (q, kind) => { T.list = kind; paint(); got.add(q); if (got.size === 2) complete("lists", L("Numbers for order, bullets for no order.", "Números si hay orden; viñetas si no.")); };
    const opts = right => [["bul", L("Bulleted list", "Lista con viñetas")], ["num", L("Numbered list", "Lista numerada")]].map(([k, t]) => [t, k === right, k === right ? L("Yes, that fits.", "Sí, encaja.") : L("Ask yourself: does the order matter?", "Pregúntate: ¿importa el orden?")]);
    choose(c3, L("Steps for saving a file as a PDF", "Pasos para guardar un archivo como PDF"), opts("num"), () => one(1, "num"));
    choose(c3, L("Things a kiwi likes to eat", "Cosas que le gusta comer a un kiwi"), opts("bul"), () => one(2, "bul"));
    const done = () => complete("foot", L("The header repeats and numbers update themselves.", "El encabezado se repite y los números se actualizan."));
    const c4 = card(L("Header and footer", "Encabezado y pie"), p(L("Put the title in the header, then number every page.", "Pon el título en el encabezado y numera las páginas.")), row(
      btn("ww-t", L("Title in header", "Título en encabezado"), () => { T.head = true; paint(); scene.stamp(); say(L("It repeats on every page.", "Se repite en cada página.")); if (T.num) done(); }),
      btn("ww-t", L("Type 1 at the bottom", "Escribir 1 abajo"), () => oops(L("A typed 1 would say 1 on every page.", "Un 1 escrito saldría igual en todas las páginas."))),
      btn("ww-t", L("Automatic page numbers", "Números automáticos"), () => { T.num = true; paint(); scene.stamp(); say(L("Each page now counts itself.", "Cada página se numera sola.")); if (T.head) done(); })));
    d.append(c1, c2, c3, c4); paint();
  };

  /* ---------------- Version Vault ---------------- */
  PANELS.hist = d => {
    const VERS = [[L("Monday", "Lunes"), [L("Kiwis cannot fly.", "Los kiwis no vuelan."), L("They hunt at night.", "Cazan de noche."), L("They have long beaks.", "Tienen el pico largo.")]], [L("Tuesday", "Martes"), [L("Kiwis cannot fly.", "Los kiwis no vuelan."), L("They have long beaks.", "Tienen el pico largo.")]], [L("Today", "Hoy"), [L("asdfgh banana banana", "asdfgh plátano plátano")]]];
    const show = lines => scene.page({ hist: lines });
    const c1 = card(L("Your jobs", "Tus tareas"), tasks([["restore", L("A friend pasted nonsense. Restore the best version.", "Alguien pegó tonterías. Restaura la mejor versión.")], ["review", L("Accept or reject every suggestion.", "Acepta o rechaza cada sugerencia.")]]));
    const pre = h("div", "ww-proof");
    const openV = i => { pre.innerHTML = VERS[i][1].join("<br>"); show(VERS[i][1]); };
    let shown = 2;
    const c2 = card(L("Version history", "Historial de versiones"), p(L("Open each version before you restore. You need all three facts.", "Abre cada versión antes de restaurar. Necesitas los tres datos.")),
      seg(VERS.map((v, i) => [i, v[0]]), 2, i => { shown = i; openV(i); explore("history"); }), pre,
      btn("ww-go", L("Restore the version on screen", "Restaurar la versión en pantalla"), () => { if (shown === 0) { scene.stamp(); complete("restore", L("Monday is back, with all three facts.", "Vuelve el lunes, con los tres datos.")); } else oops(shown === 1 ? L("Tuesday is tidy, but one fact is missing.", "El martes está limpio, pero falta un dato.") : L("That is the damaged one.", "Esa es la dañada.")); }));
    const SUG = [[L("Kiwis <del>is</del> <ins>are</ins> shy birds.", "Los kiwis <del>es</del> <ins>son</ins> aves tímidas."), true, L("That fixes the grammar.", "Corrige la gramática.")], [L("They live in <del>New Zealand</del> <ins>Antarctica</ins>.", "Viven en <del>Nueva Zelanda</del> <ins>la Antártida</ins>."), false, L("That would add a false fact.", "Añadiría un dato falso.")], [L("Their eggs are <ins>very large for their size</ins>.", "Sus huevos son <ins>muy grandes para su tamaño</ins>."), true, L("A true and useful detail.", "Un detalle cierto y útil.")]];
    const got = {};
    const c3 = card(L("Suggesting mode (Track Changes)", "Modo sugerencias (control de cambios)"));
    SUG.forEach(([text, ok, why], i) => { const r = h("div", "ww-who"), line = p(text); r.append(line, seg([[true, L("Accept", "Aceptar")], [false, L("Reject", "Rechazar")]], null, v => {
      explore("review"); show([line.textContent]);
      if (v !== ok) { r.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false")); return oops(L("Read it again. Is the new version true and correct?", "Léelo otra vez. ¿La versión nueva es cierta y correcta?")); }
      got[i] = true; scene.stamp(); say(why, "good"); if (Object.keys(got).length === 3) complete("review", L("The writer decides what stays.", "Quien escribe decide qué se queda."));
    })); c3.append(r); });
    d.append(c1, c2, c3); openV(2);
  };

  /* ---------------- Print Room ---------------- */
  PANELS.print = d => {
    const st = { fixed: !!S.done.preview, seen: false };
    const paint = () => scene.page({ print: st });
    const c1 = card(L("Your jobs", "Tus tareas"), tasks([["preview", L("Check the preview and fix the problem.", "Mira la vista previa y arregla el problema.")], ["pdf", L("Send it so it looks the same everywhere.", "Envíalo para que se vea igual en todas partes.")], ["range", L("Print only pages 2 to 3 of your six pages.", "Imprime solo las páginas 2 a 3 de seis.")]]));
    const c2 = card(L("Print preview", "Vista previa"), row(
      btn("ww-t", L("Open preview", "Abrir vista previa"), () => { st.seen = true; explore("preview"); paint(); say(L("Look at the bottom: a heading is stranded alone.", "Mira abajo: un título se ha quedado solo.")); }),
      btn("ww-t", L("Add page break before the heading", "Salto de página antes del título"), () => { if (!st.seen) return oops(L("Preview first, so you know what needs fixing.", "Primero mira la vista previa.")); st.fixed = true; paint(); scene.stamp(); complete("preview", L("The heading now stays with its text.", "El título queda junto a su texto.")); })));
    const c3 = card(L("Send it to families", "Envíalo a las familias"));
    choose(c3, L("Which keeps the layout and is hard to change by accident?", "¿Cuál mantiene el diseño y no cambia por error?"), [
      [L("The editable .docx file", "El archivo editable .docx"), false, L("A .docx can shift between devices and be edited.", "Un .docx puede moverse entre equipos y editarse.")], [L("Export a .pdf copy", "Exportar una copia .pdf"), true, L("A PDF keeps fonts and layout.", "El PDF mantiene letras y diseño.")], [L("A .txt plain text file", "Un archivo de texto .txt"), false, L(".txt throws away pictures and formatting.", ".txt pierde imágenes y formato.")]], () => { scene.print(); complete("pdf", L("Exported as PDF.", "Exportado como PDF.")); });
    const inp = h("input", "ww-in"); inp.placeholder = L("Pages, e.g. 1-6", "Páginas, p. ej. 1-6"); inp.setAttribute("aria-label", L("Page range", "Intervalo de páginas"));
    const c4 = card(L("Print settings", "Opciones de impresión"), inp, btn("ww-go", L("Print", "Imprimir"), () => { explore("range"); if (inp.value.replace(/\s/g, "") === "2-3") { scene.print(); complete("range", L("Only two pages printed. Paper saved.", "Solo dos páginas. Papel ahorrado.")); } else oops(L("Write the first page, a hyphen, then the last page.", "Escribe la primera página, un guion y la última.")); }));
    d.append(c1, c2, c3, c4); paint();
  };

  /* ---------------- Reference Library ---------------- */
  PANELS.refs = d => {
    const R = { heads: 2, toc: 0, note: !!S.done.note, link: S.done.link ? L("Kiwi facts from the conservation department", "Datos sobre kiwis") : "" };
    const paint = () => scene.page({ refs: R });
    const c1 = card(L("Your jobs", "Tus tareas"), tasks([["toc", L("Insert a contents list, add a section, then update it.", "Inserta un índice, añade una sección y actualízalo.")], ["note", L("Put your source at the foot of the same page.", "Pon tu fuente al pie de la misma página.")], ["link", L("Add a link with helpful display text.", "Añade un enlace con un texto útil.")]]));
    const c2 = card(L("Table of contents", "Índice"), row(
      btn("ww-t", L("Insert contents", "Insertar índice"), () => { R.toc = R.heads; paint(); explore("toc"); scene.stamp(); say(L("Built from your heading styles. Now add a section.", "Hecho con los estilos de encabezado. Añade una sección.")); }),
      btn("ww-t", L("Add a Heading 1 section", "Añadir sección (Encabezado 1)"), () => { R.heads = 3; paint(); if (R.toc && R.toc < 3) oops(L("The contents list has not noticed yet.", "El índice aún no se ha enterado.")); }),
      btn("ww-t", L("Update contents", "Actualizar índice"), () => { if (!R.toc || R.heads < 3) return oops(L("Insert the list and add the section first.", "Primero inserta el índice y añade la sección.")); R.toc = 3; paint(); scene.stamp(); complete("toc", L("Updated: the new section is listed.", "Actualizado: la sección nueva aparece.")); })));
    const c3 = card(L("Footnote or endnote?", "¿Nota al pie o final?"));
    choose(c3, L("The reader should see the source on the same page.", "La fuente debe verse en la misma página."), [
      [L("Insert an endnote", "Insertar nota al final"), false, L("An endnote waits at the end of the document.", "La nota final está al final del documento.")], [L("Insert a footnote", "Insertar nota al pie"), true, L("A footnote sits at the bottom of that page.", "La nota al pie va abajo en esa página.")]], () => { R.note = true; paint(); complete("note", L("Source added at the foot of the page.", "Fuente añadida al pie.")); });
    const c4 = card(L("Hyperlink", "Hipervínculo"));
    choose(c4, L("Which display text is most helpful?", "¿Qué texto del enlace ayuda más?"), [
      [L("Click here", "Pincha aquí"), false, L("It does not say where you will go.", "No dice adónde lleva.")], ["https://www.example.org/birds?id=88213", false, L("A long address is hard to read aloud.", "Una dirección larga cuesta leerla.")], [L("Kiwi facts from the conservation department", "Datos sobre kiwis del departamento de conservación"), true, L("The reader knows what is behind the link.", "Se sabe qué hay detrás del enlace.")]], () => { R.link = L("Kiwi facts from the conservation department", "Datos sobre kiwis"); paint(); complete("link", L("A clear link.", "Un enlace claro.")); });
    d.append(c1, c2, c3, c4); paint();
  };

  hud(); setTab(S.tab);
  say(L("Pick a station. Drag the newsroom to look around.", "Elige una estación. Arrastra la redacción para mirar."));
}

mountExternalActivity({ simulation: mkSim });
