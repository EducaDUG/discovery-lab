/* Discovery Lab app: a circular-icon launcher over the same data/subjects.json the website uses. */
import { svg, glyphFor } from "./glyphs.js?v=16";
import { logoSvg, folderSvg, FLAGS } from "../engine/logos.js?v=60";

const ROOT = new URL("../", location.href);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let lang = "en";
try { lang = localStorage.getItem("dl-lang") === "es" ? "es" : "en"; } catch {}
const L = (en, es) => (lang === "es" ? es : en);
const name = (n) => (lang === "es" && n.name_es) || n.name;
const field = (n, f) => (lang === "es" && n[f + "_es"]) || n[f] || "";
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

/* Brand colours from the website: yellow, red, green (plus its teal and slate). */
const YELLOW = "y", RED = "r", GREEN = "g", TEAL = "t", SLATE = "s";

const SUBJECTS = [
  { id: "bio", g: "leaf", k: GREEN, en: "Biology and Life Science", es: "Biología y ciencias de la vida" },
  { id: "chem", g: "flask", k: RED, en: "Chemistry", es: "Química" },
  { id: "phys", g: "bolt", k: YELLOW, en: "Physics", es: "Física" },
  { id: "space", g: "rocket", k: SLATE, en: "Earth and Space", es: "Tierra y espacio" },
  { id: "ocean", g: "whale", k: TEAL, en: "Oceans", es: "Océanos" },
  { id: "env", g: "earth", k: GREEN, en: "Environment and Energy", es: "Medio ambiente y energía" },
  { id: "maths", g: "calculator", k: RED, en: "Maths", es: "Matemáticas" },
  { id: "comp", g: "chip", k: TEAL, en: "Computer Science", es: "Informática" },
  { id: "lang", g: "speech", k: YELLOW, en: "Spanish and English", es: "Español e inglés" },
  { id: "gen", g: "book", k: SLATE, en: "General Science", es: "Ciencias generales" },
];
function subjectOf(key, node) {
  if (/spanish|enrichment\/english/.test(key)) return "lang";
  if (/maths/.test(key)) return "maths";
  if (/computer/.test(key)) return "comp";
  if (/marine/.test(key)) return "ocean";
  if (/renewable-energy|environmental/.test(key)) return "env";
  if (/earth-science/.test(key) || node.theme === "earth") return "space";
  if (/chemistry|acid|separation|sugar/.test(key)) return "chem";
  if (/physics|circuit|renewable-resources/.test(key)) return "phys";
  if (/lower-secondary-stage-2.*revision|year-7/.test(key)) return "gen";
  return "bio";
}

/* Themes cut across subjects and ages; one experiment can sit in several. */
const THEMES = [
  { id: "sci", g: "microscope", k: GREEN, en: "Scientific skills", es: "Habilidades científicas",
    has: (i) => /practicals|exam-skills|command|microscope|ph-lab|acid|separation|food-tests|enzyme|osmosis|circuit-workshop|cell-structure|gren|detective|dew-point|seed|dice|result-inspector/.test(i.key) },
  { id: "math", g: "calculator", k: RED, en: "Maths skills", es: "Habilidades matemáticas", has: (i) => i.subject === "maths" || /dice|punnett|tycoon|reservoir|grid-commander|sun-seasons/.test(i.key) },
  { id: "digi", g: "chip", k: TEAL, en: "Computer science and digital", es: "Informática y competencia digital", has: (i) => i.subject === "comp" },
  { id: "body", g: "heart", k: RED, en: "Human body and health", es: "Cuerpo humano y salud", has: (i) => /nutrition|pentagon|body-detect|camp-sense|digestive|breath|lung|heart|circulation|cardio|respiratory|frame-and|command-centre|puberty|cycle-lab/.test(i.key) },
  { id: "life", g: "paw", k: GREEN, en: "Living things and genetics", es: "Seres vivos y genética", has: (i) => i.subject === "bio" && /plant|cell|animal|ranger|cold|veggie|taxonomy|invertebrate|vertebrate|seed|gene|punnett|selection|moth|ecosystem|life|kingdom|breeding|clone|gren|food|greenhouse|nature-positive/.test(i.key) },
  { id: "force", g: "bolt", k: YELLOW, en: "Energy, forces and matter", es: "Energía, fuerzas y materia", has: (i) => ["phys", "chem"].includes(i.subject) || /energy|solar|power|carbon|forge|gravity/.test(i.key) },
  { id: "planet", g: "earth", k: TEAL, en: "Our planet and water", es: "Nuestro planeta y el agua", has: (i) => ["env", "ocean"].includes(i.subject) || /earth-in-motion|dig-crew|precipitation|dew-point|ecosystem|nature-positive/.test(i.key) },
  { id: "space", g: "rocket", k: SLATE, en: "Space", es: "El espacio", has: (i) => /solar-system|orbit|space-rock|gravity|sun-seasons|stellar|birth-of/.test(i.key) },
  { id: "talk", g: "speech", k: YELLOW, en: "Languages and thinking", es: "Idiomas y pensamiento", has: (i) => i.subject === "lang" },
  { id: "exam", g: "book", k: SLATE, en: "Exam and revision", es: "Exámenes y repaso", has: (i) => i.revision || /exam|command-words|practicals/.test(i.key) },
];
const VIEWS = [["levels", "School level", "Nivel escolar"], ["subjects", "Subject", "Materia"], ["themes", "Theme and skills", "Temas y habilidades"]];

let items = [], tree = [];
const byFolder = new Map();
function walk(node, pageUrl, path) {
  const here = path.concat(node.id);
  const isSim = node.type === "simulation", isGuide = node.type === "guide";
  let url = node.url ? new URL(node.url, pageUrl) : new URL(node.id + "/", pageUrl);
  if (isSim && !node.url) url = new URL("activity.html", url);
  const folder = new URL("./", url).href;
  node._folder = folder;
  if ((node.children || []).length && !byFolder.has(folder)) byFolder.set(folder, node);
  if ((isSim && node.status === "live") || isGuide) {
    let it = items.find((i) => i.url === url.href);
    if (!it) {
      const key = here.join("/"), subject = subjectOf(key, node);
      const revision = isGuide || /revision/.test(node.id);
      it = { id: node.id, key, node, url: url.href, subject, revision, level: here[0], colour: SUBJECTS.find((s) => s.id === subject).k, glyph: revision ? "book" : glyphFor(node.id) };
      items.push(it);
    }
    node._item = it;
  }
  for (const child of node.children || []) walk(child, node.url ? new URL("./", url) : url, here);
}
/* A node that only links elsewhere (e.g. Year 2-3 modules) shows what lives at that address. */
const kids = (n) => ((n.children || []).length ? n.children : byFolder.get(n._folder)?.children || []).filter((c) => !c.hidden);
function below(n, seen = new Set()) {
  if (n._item) seen.add(n._item);
  else if (n.url && !(n.children || []).length) { const t = byFolder.get(n._folder); if (t && t !== n) below(t, seen); }
  for (const c of n.children || []) if (!c.hidden) below(c, seen);
  return [...seen];
}

/* ---------- state ---------- */
const state = { view: store.get("dlapp-view", "levels"), age: store.get("dlapp-level", "all"), tab: "home", q: "", path: [] };
try { state.path = JSON.parse(sessionStorage.getItem("dlapp-path")) || []; sessionStorage.removeItem("dlapp-path"); } catch {}
let favs = store.get("dlapp-favs", []);
let recent = store.get("dlapp-recent", []);
const $ = (s) => document.querySelector(s);
const byId = (k) => items.find((i) => i.key === k);
const title = (i) => name(i.node).replace(/^.*?Sim \d+:\s*/i, "");

const art = (i) => logoSvg(i.node.id) || svg(i.glyph);
function icon(i) {
  const badge = i.node.kind === "external" ? "↗" : favs.includes(i.key) ? "★" : "";
  return `<button class="app" data-key="${esc(i.key)}">
    <span class="pic ${i.colour}${logoSvg(i.node.id) ? " art" : ""}">${art(i)}${badge ? `<em class="badge">${badge}</em>` : ""}</span>
    <span class="lab">${esc(title(i))}</span></button>`;
}
function folder(id, label, glyph, colour, count) {
  return `<button class="app" data-open="${esc(id)}"><span class="pic ring ${colour}${!FLAGS[id] && folderSvg(glyph) ? " art" : ""}">${FLAGS[id] || folderSvg(glyph) || svg(glyph)}<em class="badge">${count}</em></span><span class="lab">${esc(label)}</span></button>`;
}
const grid = (html, cls = "") => `<div class="grid ${cls}">${html}</div>`;
const section = (head, list) => list.length ? `<h2>${esc(head)} <small>${list.length}</small></h2>${grid(list.map(icon).join(""))}` : "";

const NODE_LOOK = { primary: ["sprout", YELLOW], secondary: ["microscope", RED], "us-pathway": ["star", GREEN], "a-level-pathway": ["book", RED] };
function nodeFolder(n) {
  const list = below(n);
  if (!list.length) return "";
  const tally = {};
  list.forEach((i) => (tally[i.subject] = (tally[i.subject] || 0) + 1));
  const main = SUBJECTS.find((s) => s.id === Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0]);
  const look = NODE_LOOK[n.id] || [main.g, main.k];
  return folder(n.id, name(n), look[0], look[1], list.length);
}

function browse() {
  const pool = items.filter((i) => state.age === "all" || i.level === state.age);
  const depth = state.path.length;
  if (state.view === "levels") {
    let list = tree, node = null;
    const crumbs = [];
    for (const id of state.path) { node = list.find((c) => c.id === id); if (!node) break; crumbs.push(name(node)); list = kids(node); }
    const sims = list.filter((c) => c._item).map((c) => c._item);
    const folders = list.filter((c) => !c._item).map(nodeFolder).join("");
    return head(crumbs) + (folders ? grid(folders, depth ? "" : "big-grid") : "") + (sims.length ? grid(sims.map(icon).join("")) : "")
      + (!folders && !sims.length ? `<p class="empty">${L("Coming soon.", "Muy pronto.")}</p>` : "");
  }
  const groups = state.view === "subjects" ? SUBJECTS : THEMES;
  const inGroup = (g) => pool.filter((i) => (state.view === "subjects" ? i.subject === g.id : g.has(i)));
  const chosen = groups.find((g) => g.id === state.path[0]);
  if (!chosen) return grid(groups.map((g) => { const n = inGroup(g).length; return n ? folder(g.id, g[lang], g.g, g.k, n) : ""; }).join(""), "big-grid");
  const list = inGroup(chosen);
  return head([chosen[lang]]) + section(L("Primary", "Primaria"), list.filter((i) => i.level === "primary")) + section(L("Secondary", "Secundaria"), list.filter((i) => i.level === "secondary"));
}
/* One spare history entry while inside a folder, so the phone's Back button goes up one level. */
const guard = () => { if (!history.state?.nav) history.pushState({ nav: 1 }, ""); };
const up = () => { state.path = state.path.slice(0, -1); render(); };
function head(crumbs) {
  if (!crumbs.length) return "";
  return `<div class="crumb"><button class="round" id="up" aria-label="${L("Back", "Atrás")}">‹</button><div><p>${esc([L("All", "Todo"), ...crumbs.slice(0, -1)].join(" › "))}</p><h2>${esc(crumbs[crumbs.length - 1])}</h2></div></div>`;
}

function render() {
  $("#q").placeholder = L("Search experiments", "Buscar experimentos");
  $("#lang").textContent = lang === "es" ? "EN" : "ES";
  $("#lang").setAttribute("aria-label", L("Cambiar a español", "Switch to English"));
  $("#surprise").textContent = L("Surprise me", "Sorpréndeme");
  $("#motto").textContent = L("Learn it by doing it.", "Aprende haciendo.");
  document.documentElement.lang = lang;
  for (const b of document.querySelectorAll("[data-tab]")) {
    b.setAttribute("aria-current", b.dataset.tab === state.tab ? "page" : "false");
    b.querySelector("span").textContent = { home: L("Explore", "Explorar"), favs: L("Favourites", "Favoritos"), install: L("Install", "Instalar") }[b.dataset.tab];
  }
  const home = state.tab === "home" && !state.q;
  $("#hero").hidden = !(home && !state.path.length);
  $("#views").hidden = !home;
  $("#views").innerHTML = `<p>${L("Browse by", "Explorar por")}</p><div>` + VIEWS.map(([v, en, es]) => `<button data-view="${v}" aria-pressed="${state.view === v}">${L(en, es)}</button>`).join("") + "</div>";
  $("#ages").hidden = !home || state.view === "levels";
  $("#ages").innerHTML = [["all", L("All ages", "Todas")], ["primary", L("Ages 7 to 11", "7 a 11 años")], ["secondary", L("Ages 11 to 18", "11 a 18 años")]]
    .map(([v, t]) => `<button data-level="${v}" aria-pressed="${state.age === v}">${t}</button>`).join("");

  const view = $("#view");
  if (state.q) {
    const q = state.q.toLowerCase();
    const hit = items.filter((i) => { const s = SUBJECTS.find((x) => x.id === i.subject); return `${i.node.name} ${i.node.name_es || ""} ${i.node.blurb || ""} ${s.en} ${s.es}`.toLowerCase().includes(q); });
    view.innerHTML = section(L("Results", "Resultados"), hit) || `<p class="empty">${L("Nothing found. Try another word.", "No hay resultados. Prueba otra palabra.")}</p>`;
  } else if (state.tab === "home") {
    view.innerHTML = browse() + (state.path.length ? "" : section(L("Continue", "Continuar"), recent.map(byId).filter(Boolean).slice(0, 6)));
  } else if (state.tab === "favs") {
    view.innerHTML = section(L("Favourites", "Favoritos"), favs.map(byId).filter(Boolean))
      || `<p class="empty">${L("Open an experiment and tap the star to keep it here.", "Abre un experimento y toca la estrella para guardarlo aquí.")}</p>`;
  } else view.innerHTML = installHTML();
}

/* ---------- install ---------- */
let deferred = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone || !!window.DLAndroid;
function installHTML() {
  if (standalone()) return `<p class="empty">${L("You are already using the app. Enjoy!", "Ya estás usando la app. ¡Disfruta!")}</p>`;
  const card = (t, body) => `<div class="card"><h3>${t}</h3>${body}</div>`;
  return (deferred ? `<button class="big" id="doinstall">${L("Install on this device", "Instalar en este dispositivo")}</button>` : "")
    + card("Android", `<p><a class="big" href="DiscoveryLab.apk" download>${L("Download the APK", "Descargar el APK")}</a></p><p>${L("Then open your Downloads folder, tap the file and allow installing from your browser. Or in Chrome: menu, then Install app.", "Después abre tu carpeta de Descargas, toca el archivo y permite instalar desde el navegador. O en Chrome: menú y después Instalar aplicación.")}</p>`)
    + card("iPhone / iPad", `<p>${L("Open this page in Safari, tap Share, then Add to Home Screen.", "Abre esta página en Safari, toca Compartir y después Añadir a pantalla de inicio.")}</p>`)
    + card("Windows", `<p>${L("Open this page in Edge or Chrome and click the install icon at the right of the address bar.", "Abre esta página en Edge o Chrome y pulsa el icono de instalar a la derecha de la barra de direcciones.")}</p>`)
    + card("Mac", `<p>${L("Safari: File, then Add to Dock. Chrome: click the install icon in the address bar.", "Safari: Archivo y después Añadir al Dock. Chrome: pulsa el icono de instalar en la barra de direcciones.")}</p>`);
}

/* ---------- detail sheet ---------- */
let current = null;
function sheet(i) {
  current = i;
  const n = i.node;
  $("#sheet-body").innerHTML = `
    <span class="pic ${i.colour}${logoSvg(i.node.id) ? " art" : ""}">${art(i)}</span>
    <p class="world">${esc(SUBJECTS.find((s) => s.id === i.subject)[lang])}</p><h2 id="sheet-title">${esc(title(i))}</h2>
    <p>${esc(field(n, "blurb") || field(n, "subtitle"))}</p>
    <p class="meta">${[n.minutes && `${n.minutes} min`, n.questionCount && `${n.questionCount} ${L("questions", "preguntas")}`].filter(Boolean).join(" · ")}</p>
    <button class="big" id="play">${i.revision ? L("Open", "Abrir") : L("Play", "Jugar")}</button>
    <button class="ghost" id="fav">${favs.includes(i.key) ? "★ " + L("Remove from favourites", "Quitar de favoritos") : "☆ " + L("Add to favourites", "Añadir a favoritos")}</button>`;
  if (!$("#sheet").open) $("#sheet").showModal();
}

/* ---------- viewer (the simulation runs inside the app) ---------- */
function play(i) {
  $("#sheet").close();
  recent = [i.key, ...recent.filter((k) => k !== i.key)].slice(0, 12); store.set("dlapp-recent", recent);
  $("#vtitle").textContent = title(i);
  $("#vback").setAttribute("aria-label", L("Back to the app", "Volver a la app"));
  const f = document.createElement("iframe");
  f.title = title(i); f.allow = "fullscreen; autoplay; accelerometer; gyroscope"; f.allowFullscreen = true; f.src = i.url;
  f.addEventListener("load", () => {
    try { // the app has its own bar: hide the website header inside it
      const st = f.contentDocument.createElement("style");
      st.textContent = ".site-head{display:none!important}";
      f.contentDocument.head.append(st);
    } catch {}
    if (window.DLAndroid) bridgeDownloads(f.contentWindow);
  });
  $("#frame").replaceChildren(f);
  $("#viewer").hidden = false; document.body.classList.add("playing");
  history.pushState({ play: i.key }, "");
}
function closeViewer() {
  $("#viewer").hidden = true; document.body.classList.remove("playing");
  $("#frame").replaceChildren(); render();
}
/* The Android WebView cannot save blob: downloads (the evidence PDF) by itself: hand them to Java. */
function bridgeDownloads(win) {
  try {
    const proto = win.HTMLAnchorElement.prototype;
    const send = (a) => {
      if (!a.download || !/^(blob|data):/.test(a.href)) return false;
      const fileName = a.download;
      win.fetch(a.href).then((r) => r.blob()).then((b) => {
        const rd = new FileReader();
        rd.onload = () => window.DLAndroid.save(fileName, b.type || "application/pdf", String(rd.result).split(",")[1]);
        rd.readAsDataURL(b);
      });
      return true;
    };
    const click = proto.click, dispatch = proto.dispatchEvent;
    proto.click = function () { if (!send(this)) click.call(this); };
    proto.dispatchEvent = function (e) { return e.type === "click" && send(this) ? true : dispatch.call(this, e); };
    win.document.addEventListener("click", (e) => { const a = e.target.closest?.("a[download]"); if (a && send(a)) e.preventDefault(); }, true);
  } catch {}
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.key) sheet(byId(b.dataset.key));
  else if (b.dataset.level) { state.age = b.dataset.level; store.set("dlapp-level", state.age); render(); }
  else if (b.dataset.view) { state.view = b.dataset.view; state.path = []; store.set("dlapp-view", state.view); render(); }
  else if (b.dataset.open) { state.path = state.path.concat(b.dataset.open); guard(); render(); scrollTo(0, 0); }
  else if (b.id === "up") up();
  else if (b.dataset.tab) { state.tab = b.dataset.tab; state.q = $("#q").value = ""; if (state.tab === "home") state.path = []; render(); scrollTo(0, 0); }
  else if (b.id === "play") play(current);
  else if (b.id === "fav") { favs = favs.includes(current.key) ? favs.filter((k) => k !== current.key) : [current.key, ...favs]; store.set("dlapp-favs", favs); sheet(current); render(); }
  else if (b.id === "close") $("#sheet").close();
  else if (b.id === "vback") { if (history.state?.play) history.back(); else closeViewer(); }
  else if (b.id === "lang") { lang = lang === "es" ? "en" : "es"; try { localStorage.setItem("dl-lang", lang); } catch {} render(); }
  else if (b.id === "surprise") {
    const pool = items.filter((i) => !i.revision && (state.age === "all" || i.level === state.age));
    sheet(pool[Math.floor(Math.random() * pool.length)]);
  } else if (b.id === "doinstall" && deferred) { deferred.prompt(); deferred = null; render(); }
});
$("#q").addEventListener("input", (e) => { state.q = e.target.value.trim(); if (state.tab === "install") state.tab = "home"; render(); });
addEventListener("popstate", () => {
  if (history.state?.play) return;
  if (!$("#viewer").hidden) return closeViewer();
  if (state.path.length) { up(); if (state.path.length) guard(); }
});
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; if (state.tab === "install") render(); });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
fetch(new URL("data/subjects.json", ROOT), { cache: "no-cache" })
  .then((r) => r.json())
  .then((d) => { tree = d.tree; for (const n of tree) walk(n, ROOT, []); render(); })
  .catch(() => { $("#view").innerHTML = `<p class="empty">${L("No connection. Check the internet and open the app again.", "Sin conexión. Revisa internet y vuelve a abrir la app.")}</p>`; });

/* Updating: swipe down at the top (or up at the very end) to refresh. Coming back to the app
   also refreshes it when a newer version or a new experiment has been published. */
const refresh = () => {
  try { sessionStorage.setItem("dlapp-path", JSON.stringify(state.path)); } catch {}
  location.reload();
};
const pill = document.body.appendChild(document.createElement("div"));
pill.className = "pull";
pill.setAttribute("role", "status");
let from = null, way = 0, dist = 0;
const reset = () => { from = null; way = dist = 0; pill.style.transform = ""; pill.classList.remove("show", "ready"); };
addEventListener("touchstart", (e) => {
  reset();
  if (e.touches.length !== 1 || document.body.classList.contains("playing")) return;
  const top = scrollY <= 0, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  if (top || end) from = { x: e.touches[0].clientX, y: e.touches[0].clientY, top, end };
}, { passive: true });
addEventListener("touchmove", (e) => {
  if (!from) return;
  const dy = e.touches[0].clientY - from.y, dx = e.touches[0].clientX - from.x;
  way = dy > 0 && from.top ? 1 : dy < 0 && from.end ? -1 : 0;
  dist = way && Math.abs(dy) > Math.abs(dx) ? Math.abs(dy) : 0;
  const ready = dist > 110;
  pill.classList.toggle("show", dist > 30);
  pill.classList.toggle("ready", ready);
  pill.classList.toggle("low", way < 0);
  pill.textContent = ready ? L("Release to update", "Suelta para actualizar")
    : way < 0 ? L("Swipe up to update", "Desliza hacia arriba para actualizar") : L("Swipe down to update", "Desliza hacia abajo para actualizar");
}, { passive: true });
addEventListener("touchend", () => {
  if (dist > 110) { pill.textContent = L("Updating…", "Actualizando…"); from = null; refresh(); }
  else reset();
});
addEventListener("touchcancel", reset);

let seen = null;
const catalogue = async () => (await fetch(new URL("data/subjects.json", ROOT), { cache: "no-store" })).text();
catalogue().then((t) => (seen = t)).catch(() => {});
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || document.body.classList.contains("playing")) return;
  try {
    const html = await (await fetch("index.html", { cache: "no-store" })).text();
    const next = html.match(/app\.js\?v=\d+/)?.[0];
    if ((next && !import.meta.url.endsWith(next)) || (seen && (await catalogue()) !== seen)) refresh();
  } catch {}
});
