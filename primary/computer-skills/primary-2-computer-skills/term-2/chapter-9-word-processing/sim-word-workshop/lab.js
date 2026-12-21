/* Word Workshop: Write, Save & Share — simulation-only lab (CLAUDE.md §19).
   State lives in api.state; the 3D scene (scene.js) only reads it. */
import { mountExternalActivity } from "../../../../../../engine/external-activity.js?v=15";
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { createScene } from "./scene.js?v=1";

const L = (en, es) => getLang() === "es" ? es : en;
const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const btn = (cls, label, onClick) => { const b = h("button", cls, label); b.type = "button"; b.addEventListener("click", onClick); return b; };

const START = () => L(
`My Mini Guide
My favourite animal is a penguin.
It can swim very fast.
Penguins live near cold seaas.
They waddle on land.`,
`Mi miniguía
Mi animal favorito es un pingüino.
Puede nadar muy rápido.
Los pingüinos viven en mares fríoss.
Caminan balanceándose en tierra.`);

function mkSim(host, api) {
  const S = api.state;
  S.explored = S.explored || {};
  S.tab = S.tab || "machine";
  S.done = S.done || {};
  if (S.doc == null) S.doc = START();
  S.clip = S.clip || "";
  S.machine = S.machine || {};
  S.saves = S.saves || {};
  S.share = S.share || {};
  S.acc = S.acc || { c: 0, alt: "", ai: {} };

  const STATIONS = [
    ["machine", L("Time Machine", "Máquina del tiempo"), "#ffb347"],
    ["edit", L("Editing Bench", "Banco de edición"), "#35d0ff"],
    ["save", L("Save Vault", "Cámara de guardado"), "#2bf0a0"],
    ["share", L("Share Gate", "Puerta de compartir"), "#a97bff"],
    ["access", L("Access & AI", "Acceso e IA"), "#ff7ab6"],
  ];

  /* ---- shell ---- */
  const top = h("div", "ww-top");
  const rank = h("div", "ww-rank"), miss = h("div", "ww-miss");
  top.append(rank, miss);
  const grid = h("div", "ww-grid");
  const left = h("div", "ww-left");
  const view = h("div", "ww-view");
  const msg = h("div", "ww-msg"); msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite");
  view.append(msg);
  const nav = h("div", "ww-stations"); nav.setAttribute("role", "tablist");
  left.append(view, nav);
  const dock = h("div", "ww-dock");
  grid.append(left, dock);
  host.append(top, grid);

  const scene = createScene(view, { lang: getLang() });

  function say(text, kind = "") { msg.textContent = text; msg.className = "ww-msg " + kind; }
  function pop(text) { const p = h("div", "ww-pop", text); view.append(p); setTimeout(() => p.remove(), 1200); }
  function xp() { return Object.keys(S.done).length; }
  function complete(key, text) {
    if (S.done[key]) return;
    S.done[key] = true; api.save(); hud(); pop("+" + L("100 XP", "100 XP")); scene.celebrate();
    say(text, "good");
  }
  function explore(k) { S.explored[k] = true; api.save(); }

  function hud() {
    const total = 14, n = xp();
    const names = [L("Typist", "Mecanógrafo"), L("Editor", "Editor"), L("Designer", "Diseñador"), L("Publisher", "Publicador"), L("Word Master", "Maestro de textos")];
    const lv = Math.min(4, Math.floor(n / 3));
    rank.innerHTML = `<div class="ww-badge">${lv + 1}</div><div><div class="ww-rn">${names[lv]}</div><div class="ww-xp"><i style="width:${Math.min(100, n / total * 100)}%"></i></div></div><span class="ww-num">${n * 100} XP</span>`;
    miss.innerHTML = "";
    const ok = {
      machine: S.done.undo && S.done.program && S.done.help,
      edit: S.done.animal && S.done.move && S.done.dup && S.done.typo && S.done.rescue,
      save: S.done.cabinet && S.done.pdf, share: S.done.share, access: S.done.contrast && S.done.alt && S.done.ai,
    };
    STATIONS.forEach(([k, name]) => miss.append(h("span", "ww-m" + (ok[k] ? " done" : ""), name)));
  }

  function setTab(k) {
    S.tab = k; api.save();
    [...nav.children].forEach(b => b.setAttribute("aria-selected", b.dataset.k === k));
    dock.innerHTML = ""; PANELS[k](dock); scene.station(k); sync();
  }
  STATIONS.forEach(([k, name, c]) => {
    const b = btn("ww-st", name, () => setTab(k)); b.dataset.k = k; b.style.setProperty("--c", c); b.setAttribute("role", "tab"); nav.append(b);
  });

  function sync() {
    scene.update({ doc: S.doc, clip: S.clip, saves: S.saves, share: S.share, acc: S.acc });
  }

  const card = (title, ...kids) => { const c = h("div", "ww-card"); c.append(h("h3", null, title)); c.append(...kids); return c; };
  const p = t => h("p", null, t);
  const task = (key, text) => h("li", S.done[key] ? "ok" : "", text);

  /* multiple choice without position or icon giveaways */
  function choose(container, prompt, opts, onRight) {
    const box = h("div", "ww-ask"); box.append(p(`<strong>${prompt}</strong>`));
    const row = h("div", "ww-opts");
    opts.forEach(([text, right, why]) => {
      const b = btn("ww-opt", text, () => {
        if (right) { b.classList.add("right"); row.querySelectorAll("button").forEach(x => x.disabled = true); say(why, "good"); onRight(); }
        else { b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); say(why, "bad"); scene.shake(); }
      });
      row.append(b);
    });
    box.append(row); container.append(box); return box;
  }

  /* ---------------------------------------------------------------- panels */
  const PANELS = {};

  PANELS.machine = d => {
    const sheet = h("div", "ww-sheet", S.machine.typed || "");
    const WORD = L("My favourte animal", "Mi animal favrito");
    const out = h("div");
    const type = btn("ww-go", L("Type on the typewriter", "Escribir en la máquina"), () => {
      S.machine.typed = ""; let i = 0; type.disabled = true;
      const id = setInterval(() => {
        S.machine.typed += WORD[i++]; sheet.textContent = S.machine.typed; scene.key(S.machine.typed);
        if (i >= WORD.length) { clearInterval(id); type.disabled = false; api.save(); explore("typewriter"); say(L("Oh no, a spelling mistake! The ink is already on the paper.", "¡Oh no, una falta! La tinta ya está en el papel."), "bad"); fix.hidden = false; }
      }, 90);
    });
    const fix = h("div"); fix.hidden = !S.machine.typed || S.done.undo;
    fix.append(btn("ww-go ghost", L("Retype the whole page", "Volver a escribir toda la página"), () => { say(L("A typewriter cannot undo: you start a fresh sheet and type it all again.", "La máquina de escribir no deshace: hoja nueva y a teclear todo otra vez."), "bad"); scene.shake(); type.click(); }),
      btn("ww-go", L("Use a word processor: fix it in place", "Usar un procesador de textos: corregir ahí mismo"), () => {
        S.machine.typed = L("My favourite animal", "Mi animal favorito"); sheet.textContent = S.machine.typed; scene.key(S.machine.typed); fix.hidden = true;
        complete("undo", L("Fixed in one second, and Undo can reverse it. That is editing.", "Arreglado en un segundo, y Deshacer lo puede revertir. Eso es editar."));
      }));
    d.append(card(L("1 · Typewriter vs word processor", "1 · Máquina de escribir o procesador"), type, sheet, fix, out));

    const apps = card(L("2 · Pick the right word processor", "2 · Elige el procesador adecuado"));
    let solved = 0;
    const next = () => { solved++; if (solved >= 2) { explore("programs"); complete("program", L("You matched each tool to its job.", "Has elegido cada herramienta según la tarea.")); } };
    choose(apps, L("Two classmates must edit one report at the same time from different homes.", "Dos compañeros deben editar a la vez un informe desde casas distintas."), [
      [L("An installed app with the file saved on one laptop", "Una app instalada con el archivo en un solo portátil"), false, L("Only one laptop has that file, so the other person cannot reach it.", "Solo un portátil tiene el archivo: la otra persona no puede abrirlo.")],
      [L("An online editor in the browser with a shared link", "Un editor en línea en el navegador con enlace compartido"), true, L("Online editors save to the cloud, so two people can edit together.", "Los editores en línea guardan en la nube y permiten editar juntos.")],
      [L("A plain text file sent back and forth on a memory stick", "Un archivo de texto plano que va y viene en un USB"), false, L("Passing copies around creates different versions that do not match.", "Pasar copias crea versiones distintas que no coinciden.")]], next);
    choose(apps, L("You will write on a long journey with no internet at all.", "Vas a escribir en un viaje largo sin ningún internet."), [
      [L("A word processor installed on your own computer", "Un procesador instalado en tu propio ordenador"), true, L("Installed apps such as Word or LibreOffice Writer work offline.", "Las apps instaladas como Word o LibreOffice Writer funcionan sin conexión.")],
      [L("A website editor that you have never opened before", "Un editor web que nunca has abierto antes"), false, L("A website you have not set up for offline use needs the internet.", "Una web sin modo sin conexión necesita internet.")],
      [L("A shared cloud document that is only stored online", "Un documento en la nube guardado solo en línea"), false, L("If it is only online, you cannot open it without a connection.", "Si solo está en línea, no puedes abrirlo sin conexión.")]], next);
    d.append(apps);

    const help = card(L("3 · Help detective", "3 · Detective de ayuda"), p(L("Search the Help box to find how to make your title bigger.", "Busca en la Ayuda cómo agrandar tu título.")));
    const row = h("div", "ww-row"); const inp = h("input", "ww-in"); inp.setAttribute("aria-label", L("Help search box", "Cuadro de búsqueda de ayuda")); inp.placeholder = L("Type what you want to do", "Escribe lo que quieres hacer");
    const res = h("div", "ww-res");
    const go = () => {
      const q = inp.value.toLowerCase(); explore("help");
      if (/(font|letter|text|letra|fuente|texto)/.test(q) && /(size|big|large|tama|grand)/.test(q)) {
        res.innerHTML = L("<b>Change font size</b><br>1. Select the text. 2. Open the size box in the toolbar. 3. Choose a bigger number (points).", "<b>Cambiar el tamaño de letra</b><br>1. Selecciona el texto. 2. Abre la casilla de tamaño en la barra. 3. Elige un número mayor (puntos).");
        complete("help", L("Good search: name the thing and what you want to change.", "Buena búsqueda: nombra el elemento y lo que quieres cambiar."));
      } else { res.textContent = L("No useful result. Try naming the thing (font) and what to change (size).", "Sin resultado útil. Nombra el elemento (letra) y qué cambiar (tamaño)."); scene.shake(); }
    };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    row.append(inp, btn("ww-go sm", L("Search", "Buscar"), go)); help.append(row, res); d.append(help);
  };

  PANELS.edit = d => {
    const hist = [S.doc]; let at = 0, lastCut = "", lastCopy = "";
    const ta = h("textarea", "ww-ed"); ta.value = S.doc; ta.rows = 7; ta.spellcheck = false;
    ta.setAttribute("aria-label", L("Your document", "Tu documento"));
    const list = h("ul", "ww-tasks");
    const set = (v, caret, record = true) => {
      ta.value = v; if (caret != null) ta.setSelectionRange(caret, caret);
      if (record) { hist.splice(at + 1); hist.push(v); at = hist.length - 1; }
      S.doc = v; api.save(); sync(); check();
    };
    const sel = () => [ta.selectionStart, ta.selectionEnd];
    const clipTo = (t, kind) => { S.clip = t; if (kind === "cut") lastCut = t; else lastCopy = t; api.save(); clipEl.textContent = t; scene.clip(t); explore(kind); };
    const need = () => say(L("Select some text first: drag over it, or use Shift and the arrow keys.", "Primero selecciona texto: arrastra por encima o usa Mayús y las flechas."), "bad");
    const act = {
      cut() { const [a, b] = sel(); if (a === b) return need(); clipTo(ta.value.slice(a, b), "cut"); set(ta.value.slice(0, a) + ta.value.slice(b), a); say(L("Cut: gone from the page, safe on the clipboard.", "Cortado: fuera de la página, a salvo en el portapapeles.")); },
      copy() { const [a, b] = sel(); if (a === b) return need(); clipTo(ta.value.slice(a, b), "copy"); say(L("Copied: the original stays and the clipboard holds a copy.", "Copiado: el original se queda y el portapapeles guarda una copia."), "good"); },
      paste() { if (!S.clip) return say(L("The clipboard is empty. Cut or copy something first.", "El portapapeles está vacío. Corta o copia algo primero."), "bad"); const [a, b] = sel(); set(ta.value.slice(0, a) + S.clip + ta.value.slice(b), a + S.clip.length); scene.paste(); say(L("Pasted where your cursor was.", "Pegado donde estaba el cursor.")); },
      undo() { if (at === 0) return say(L("Nothing left to undo.", "No queda nada que deshacer.")); at--; set(hist[at], null, false); explore("undo"); if (rescued) { complete("rescue", L("Undo saved the day!", "¡Deshacer al rescate!")); check(); } },
      redo() { if (at >= hist.length - 1) return say(L("Nothing to redo.", "No hay nada que rehacer.")); at++; set(hist[at], null, false); },
      word() { const v = ta.value; let [a] = sel(); const re = /[\p{L}\p{N}]/u; if (!re.test(v[a] || "") && re.test(v[a - 1] || "")) a--; let s = a, e = a; while (s > 0 && re.test(v[s - 1])) s--; while (e < v.length && re.test(v[e])) e++; ta.setSelectionRange(s, e); },
      line() { const v = ta.value; const [a] = sel(); const s = v.lastIndexOf("\n", a - 1) + 1; let e = v.indexOf("\n", a); e = e < 0 ? v.length : e + 1; ta.setSelectionRange(s, e); },
    };
    let rescued = false;
    const bar = h("div", "ww-tool");
    [["word", L("Select word", "Seleccionar palabra")], ["line", L("Select line", "Seleccionar línea")], ["cut", L("Cut", "Cortar") + " <kbd>Ctrl X</kbd>"], ["copy", L("Copy", "Copiar") + " <kbd>Ctrl C</kbd>"], ["paste", L("Paste", "Pegar") + " <kbd>Ctrl V</kbd>"], ["undo", L("Undo", "Deshacer") + " <kbd>Ctrl Z</kbd>"], ["redo", L("Redo", "Rehacer") + " <kbd>Ctrl Y</kbd>"]].forEach(([k, label]) => {
      const b = btn("ww-t", label, () => { act[k](); ta.focus({ preventScroll: true }); });
      b.addEventListener("pointerdown", e => e.preventDefault()); bar.append(b);
    });
    ta.addEventListener("keydown", e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z") { e.preventDefault(); e.shiftKey ? act.redo() : act.undo(); }
      else if (k === "y") { e.preventDefault(); act.redo(); }
    });
    ta.addEventListener("cut", () => { const [a, b] = sel(); if (a !== b) clipTo(ta.value.slice(a, b), "cut"); });
    ta.addEventListener("copy", () => { const [a, b] = sel(); if (a !== b) { clipTo(ta.value.slice(a, b), "copy"); check(); } });
    ta.addEventListener("input", e => { set(ta.value, null); scene.key(ta.value); if (/^delete/.test(e.inputType || "")) explore("delete"); });

    const lines = () => ta.value.split("\n").map(x => x.trim()).filter(Boolean);
    const A = L("penguin", "pingüino"), WADDLE = L("They waddle on land.", "Caminan balanceándose en tierra."), SWIM = L("It can swim very fast.", "Puede nadar muy rápido."), TITLE = L("My Mini Guide", "Mi miniguía");
    const count = (v, s) => v.split(s).length - 1;
    function check() {
      const v = ta.value, ls = lines();
      const fav = ls.find(x => x.startsWith(L("My favourite animal is", "Mi animal favorito es")));
      if (fav && !fav.toLowerCase().includes(A) && /\s(an?|un|una)\s+\p{L}{3,}/u.test(fav)) complete("animal", L("Selected and replaced: typing over a selection swaps it.", "Seleccionado y sustituido: escribir sobre la selección la cambia."));
      const iw = v.indexOf(WADDLE), is = v.indexOf(SWIM);
      if (iw >= 0 && is >= 0 && iw < is && lastCut.includes(WADDLE.slice(0, 8))) complete("move", L("Sentence moved with Cut and Paste.", "Frase movida con Cortar y Pegar."));
      if (count(v, TITLE) >= 2 && lastCopy.includes(TITLE)) complete("dup", L("Duplicated with Copy and Paste.", "Duplicado con Copiar y Pegar."));
      if (/(seas\b|fríos\.)/.test(v) && !/(seaas|fríoss)/.test(v)) complete("typo", L("Typo fixed. Backspace removes before the cursor, Delete removes after it.", "Errata corregida. Retroceso borra antes del cursor; Supr, después."));
      list.innerHTML = "";
      list.append(
        task("animal", L(`Replace only the word “${A}” with another animal (keep “a” or “an”).`, `Sustituye solo la palabra «${A}» por otro animal (mantén «un» o «una»).`)),
        task("move", L(`Cut “${WADDLE}” and paste it above “${SWIM}”`, `Corta «${WADDLE}» y pégala encima de «${SWIM}»`)),
        task("dup", L("Copy the title and paste a second copy at the end.", "Copia el título y pega otra copia al final.")),
        task("typo", L("Delete the extra letter in the sentence about the seas.", "Borra la letra que sobra en la frase sobre los mares.")),
        task("rescue", L("Press the Disaster button, then Undo it.", "Pulsa el botón Desastre y luego deshazlo.")));
    }
    const boom = btn("ww-go danger", L("Disaster: wipe my page", "Desastre: borrar mi página"), () => { if (!ta.value) return act.undo(); rescued = true; set("", 0); scene.shake(); say(L("Everything vanished! Which button brings it back?", "¡Todo ha desaparecido! ¿Qué botón lo recupera?"), "bad"); });
    const again = btn("ww-go ghost", L("Start the text again", "Empezar el texto de nuevo"), () => set(START(), 0));
    const clipEl = h("div", "ww-clip", ""); clipEl.textContent = S.clip;
    d.append(card(L("Editing Bench: real keys, real clipboard", "Banco de edición: teclas y portapapeles reales"), bar, ta, h("p", "ww-lbl", L("On the clipboard", "En el portapapeles")), clipEl, list, boom, again));
    check();
  };

  PANELS.save = d => {
    const c1 = card(L("1 · Name it and choose a place", "1 · Ponle nombre y elige dónde"), p(L("Name this file so you can find it next month. Include the chapter and what it is.", "Ponle un nombre que encuentres el mes que viene. Incluye el capítulo y qué es.")));
    const inp = h("input", "ww-in"); inp.value = S.saves.name || ""; inp.placeholder = L("File name", "Nombre del archivo"); inp.setAttribute("aria-label", L("File name", "Nombre del archivo"));
    const row = h("div", "ww-row");
    const save = where => {
      const n = inp.value.trim();
      if (!/9/.test(n) || !/(guide|gu[ií]a)/i.test(n)) { say(L("Make the name clear: include 9 for the chapter and the word Guide.", "Que el nombre sea claro: incluye el 9 del capítulo y la palabra Guía."), "bad"); scene.shake(); return; }
      S.saves.name = n; S.saves[where] = true; api.save(); sync(); scene.fly(where); explore("save-" + where);
      say(where === "cloud" ? L("Saved to the cloud: open it from any device you sign in on.", "Guardado en la nube: ábrelo desde cualquier dispositivo con tu cuenta.") : L("Saved locally: it lives in a folder on this computer.", "Guardado en local: vive en una carpeta de este ordenador."), "good");
      if (S.saves.local && S.saves.cloud) complete("cabinet", L("Two places, two copies: your work is much safer.", "Dos lugares, dos copias: tu trabajo está mucho más seguro."));
    };
    row.append(btn("ww-go sm", L("Save to this computer", "Guardar en este ordenador"), () => save("local")), btn("ww-go sm", L("Save to the cloud", "Guardar en la nube"), () => save("cloud")));
    c1.append(inp, row, h("p", "ww-lbl", L("Try both places.", "Prueba los dos sitios."))); d.append(c1);

    const c2 = card(L("2 · Choose the file type for the job", "2 · Elige el tipo de archivo"), p(L("Pick a type to see what happens to your page, then solve both orders.", "Elige un tipo para ver qué le pasa a tu página y resuelve los dos encargos.")));
    const prev = h("div", "ww-prev");
    const show = type => {
      S.saves.type = type; api.save(); sync(); explore("types");
      const [t, ...rest] = S.doc.split("\n");
      prev.className = "ww-prev t-" + type; prev.textContent = "";
      prev.append(h("strong"), h("span")); prev.firstChild.textContent = t || ""; prev.lastChild.textContent = rest.join(" ");
      say({ docx: L(".docx: styles kept and still easy to edit.", ".docx: conserva estilos y se edita fácilmente."), odt: L(".odt: open format, styles kept and editable.", ".odt: formato abierto, conserva estilos y es editable."), txt: L(".txt: every bit of formatting is gone, only the letters remain.", ".txt: desaparece todo el formato, solo quedan las letras."), pdf: L(".pdf: the layout is locked and looks the same everywhere.", ".pdf: el diseño queda fijo y se ve igual en todas partes.") }[type]);
    };
    const types = h("div", "ww-row"); ["docx", "odt", "txt", "pdf"].forEach(t => types.append(btn("ww-t", "." + t, () => show(t))));
    c2.append(types, prev);
    let n = 0; const next = () => { if (++n >= 2) complete("pdf", L("Right format for the right purpose.", "El formato correcto para cada fin.")); };
    choose(c2, L("Your finished poster goes to a print shop. It must look exactly the same there.", "Tu cartel terminado va a una imprenta. Debe verse exactamente igual allí."), [
      [".txt", false, L("Plain text throws away fonts, pictures and layout.", "El texto plano tira fuentes, imágenes y diseño.")],
      [".pdf", true, L("A PDF keeps the page layout.", "El PDF conserva el diseño de la página.")],
      [".docx", false, L("It may shift if the shop has different fonts or software.", "Puede moverse si la imprenta tiene otras fuentes o programas.")]], next);
    choose(c2, L("Your partner must keep writing your guide tonight.", "Tu pareja debe seguir escribiendo tu guía esta noche."), [
      [".docx", true, L("An editable file lets them carry on where you stopped.", "Un archivo editable permite seguir donde lo dejaste.")],
      [".pdf", false, L("A PDF is for reading a finished page, not for writing more.", "Un PDF es para leer una página terminada, no para seguir escribiendo.")],
      [".jpg", false, L("A picture of the page cannot be typed into.", "En una foto de la página no se puede escribir.")]], next);
    d.append(c2);
  };

  PANELS.share = d => {
    const WHO = [["teacher", L("Ms Kaya, your teacher, reads and marks the finished guide", "La profesora Kaya lee y califica la guía terminada"), "view"],
      ["partner", L("Sam, your team partner, writes half of the guide", "Sam, tu pareja de equipo, escribe la mitad de la guía"), "edit"],
      ["family", L("Your grandparent wants to read it at the weekend", "Tu abuelo quiere leerla el fin de semana"), "view"],
      ["stranger", L("Someone online you have never met asks for the link", "Alguien de internet que no conoces pide el enlace"), "none"]];
    const LV = [["none", L("No access", "Sin acceso")], ["view", L("Viewer", "Lector")], ["edit", L("Editor", "Editor")]];
    const c = card(L("Set the right permission for each person", "Da el permiso correcto a cada persona"));
    WHO.forEach(([k, label]) => {
      const row = h("div", "ww-who"); row.append(p(label)); const seg = h("div", "ww-seg");
      LV.forEach(([v, t]) => { const b = btn("", t, () => { S.share[k] = v; api.save(); seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); sync(); scene.person(k); explore("share"); }); b.setAttribute("aria-pressed", S.share[k] === v); seg.append(b); });
      row.append(seg); c.append(row);
    });
    c.append(btn("ww-go", L("Open the gate and test", "Abrir la puerta y probar"), () => {
      const bad = WHO.filter(([k, , want]) => S.share[k] !== want);
      if (bad.length) {
        const [k, , want] = bad[0]; scene.shake(); scene.person(k);
        say(!S.share[k] ? L("Give every person a setting first.", "Primero elige un permiso para cada persona.") : want === "none" ? L("A stranger should get no access at all.", "Un desconocido no debe tener ningún acceso.") : S.share[k] === "edit" ? L("Too much power: this person only needs to read, not change your words.", "Demasiado poder: esta persona solo necesita leer, no cambiar tus palabras.") : L("Not enough: check what this person has to do with the guide.", "No es suficiente: piensa qué tiene que hacer esta persona con la guía."), "bad");
      } else complete("share", L("Every person has just the access they need, and no more.", "Cada persona tiene justo el acceso que necesita, ni más."));
    }));
    d.append(c);
  };

  PANELS.access = d => {
    const PAIRS = [["#f6ec8a", "#ffffff"], ["#b9b9b9", "#ffffff"], ["#e0457b", "#7a2cbf"], ["#1d1d28", "#ffffff"], ["#ffffff", "#14305c"]];
    const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const c1 = card(L("1 · Contrast test: make the title readable", "1 · Contraste: haz legible el título"));
    const sample = h("div", "ww-sample", L("My Mini Guide", "Mi miniguía")), meter = h("p", "ww-lbl");
    const paint = i => {
      S.acc.c = i; const [fg, bg] = PAIRS[i]; const [a, b] = [lum(fg), lum(bg)]; const r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      sample.style.color = fg; sample.style.background = bg; meter.textContent = L("Contrast ratio ", "Contraste ") + r.toFixed(1) + " : 1 · " + (r >= 4.5 ? L("easy to read", "se lee bien") : L("hard to read", "cuesta leerlo"));
      api.save(); sync(); return r;
    };
    const sw = h("div", "ww-row"); PAIRS.forEach(([fg, bg], i) => { const b = btn("ww-sw", "Aa", () => { explore("contrast"); if (paint(i) >= 4.5) complete("contrast", L("Strong contrast helps everyone, not only people with weak sight.", "Un buen contraste ayuda a todos, no solo a quien ve poco.")); else scene.shake(); }); b.style.color = fg; b.style.background = bg; b.setAttribute("aria-label", L("Colour pair ", "Combinación ") + (i + 1)); sw.append(b); });
    c1.append(sample, meter, sw); paint(S.acc.c); d.append(c1);

    const c2 = card(L("2 · Alt text for the picture", "2 · Texto alternativo para la imagen"));
    const img = h("img", "ww-photo"); img.src = "photos/penguin.jpg"; img.alt = L("Photo used in the guide", "Foto usada en la guía");
    c2.append(img, h("p", "ww-credit"));
    fetch("photos/credits.json").then(r => r.json()).then(j => { const k = j["penguin"]; c2.querySelector(".ww-credit").innerHTML = `${L("Photo", "Foto")}: ${k.author} · <a href="${k.source}" target="_blank" rel="noopener">${k.license}</a>`; }).catch(() => {});
    choose(c2, L("A screen reader reads the alt text aloud. Which one helps?", "Un lector de pantalla lee el texto alternativo. ¿Cuál ayuda?"), [
      [L("Picture number one for my school guide", "Imagen número uno para mi guía escolar"), false, L("This says nothing about what is in the picture.", "No dice nada de lo que hay en la imagen.")],
      [L("The head of a king penguin, seen close up", "La cabeza de un pingüino rey, vista de cerca"), true, L("It describes the important content, briefly.", "Describe brevemente el contenido importante.")],
      [L("A very nice photo that I really like a lot", "Una foto muy bonita que me gusta muchísimo"), false, L("An opinion does not tell a reader what the picture shows.", "Una opinión no explica lo que muestra la imagen.")]], () => { S.acc.alt = "ok"; explore("alt"); sync(); complete("alt", L("Alt text written for people who cannot see the picture.", "Texto alternativo para quien no puede ver la imagen.")); });
    d.append(c2);

    const c3 = card(L("3 · AI assistant: you stay in charge", "3 · Asistente de IA: mandas tú"), p(L("The AI suggests four changes. Accept or reject each one.", "La IA propone cuatro cambios. Acepta o rechaza cada uno.")));
    const AI = [[L("Fix “It are a bird” to “It is a bird”.", "Cambiar «Ellos es un ave» por «Es un ave»."), true, L("A clear grammar fix that keeps your meaning.", "Una corrección clara que mantiene tu idea.")],
      [L("Add: “Penguins can fly for hundreds of kilometres.”", "Añadir: «Los pingüinos vuelan cientos de kilómetros»."), false, L("False: penguins cannot fly. Always check facts.", "Falso: los pingüinos no vuelan. Comprueba siempre los datos.")],
      [L("Add your home address so readers can write to you.", "Añadir tu dirección para que te escriban."), false, L("Never put personal details in a document you share.", "Nunca pongas datos personales en un documento compartido.")],
      [L("Write the whole guide again in the AI's own words.", "Reescribir toda la guía con las palabras de la IA."), false, L("Then it would no longer show what you know.", "Entonces ya no mostraría lo que tú sabes.")]];
    AI.forEach(([text, ok, why], i) => {
      const row = h("div", "ww-who"); row.append(p(text)); const seg = h("div", "ww-seg");
      [[true, L("Accept", "Aceptar")], [false, L("Reject", "Rechazar")]].forEach(([v, t]) => {
        const b = btn("", t, () => {
          explore("ai");
          if (v !== ok) { say(why, "bad"); scene.shake(); return; }
          S.acc.ai[i] = v; api.save(); seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); say(why, "good"); scene.paste();
          if (Object.keys(S.acc.ai).length === AI.length) complete("ai", L("You checked every suggestion. You are the author.", "Has revisado cada sugerencia. Tú eres la autora o el autor."));
        });
        b.setAttribute("aria-pressed", S.acc.ai[i] === v); seg.append(b);
      });
      row.append(seg); c3.append(row);
    });
    d.append(c3);
  };

  hud(); setTab(S.tab);
  say(L("Pick a station. Drag the 3D desk to look around.", "Elige una estación. Arrastra el escritorio 3D para mirar."));
}

mountExternalActivity({ simulation: mkSim });
