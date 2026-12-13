/* Discovery Lab app: a circular-icon launcher over the same data/subjects.json the website uses. */
import { svg, glyphFor } from "./glyphs.js?v=1";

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

/* Worlds: the coloured families of icons. `match` is tested against the node's folder path. */
const WORLDS = [
  { id: "explorers", level: "primary", match: "primary/leap-science", g: "paw", c: ["#FFB347", "#FF5E62"], en: "Little Explorers", es: "Pequeños exploradores" },
  { id: "psci", level: "primary", match: "primary/science", g: "planet", c: ["#43E97B", "#0BA360"], en: "Science", es: "Ciencias" },
  { id: "maths", level: "primary", match: "primary/maths", g: "calculator", c: ["#FA709A", "#D6336C"], en: "Maths", es: "Matemáticas" },
  { id: "comp", level: "primary", match: "primary/computer-skills", g: "chip", c: ["#4FACFE", "#2563EB"], en: "Computers", es: "Informática" },
  { id: "challenge", level: "primary", match: "primary/primary-enrichment", g: "dice", c: ["#F9D423", "#F76B1C"], en: "Challenges", es: "Retos" },
  { id: "life", level: "secondary", match: "junior-high", g: "dna", c: ["#38EF7D", "#11998E"], en: "Life Science", es: "Ciencias de la vida" },
  { id: "space", level: "secondary", match: "earth-science", g: "rocket", c: ["#A18CD1", "#5B3CC4"], en: "Earth and Space", es: "Tierra y espacio" },
  { id: "env", level: "secondary", match: "environmental-science", g: "earth", c: ["#96E6A1", "#2F8F5B"], en: "Environment", es: "Medio ambiente" },
  { id: "sea", level: "secondary", match: "marine-science", g: "whale", c: ["#22D3EE", "#1D4ED8"], en: "Oceans", es: "Océanos" },
  { id: "energy", level: "secondary", match: "renewable-energy", g: "bolt", c: ["#FDE047", "#EA8A00"], en: "Energy", es: "Energía" },
  { id: "cam", level: "secondary", match: "a-level-pathway/lower-secondary", g: "flask", c: ["#C471F5", "#7C3AED"], en: "Stage 1 and 2 Science", es: "Ciencias Stage 1 y 2" },
  { id: "preig", level: "secondary", match: "a-level-pathway/pre-ig/science", g: "microscope", c: ["#2DD4BF", "#0F766E"], en: "Pre-IG Biology", es: "Biología Pre-IG" },
  { id: "spanish", level: "secondary", match: "pre-ig/spanish", g: "speech", c: ["#FF8A65", "#C62828"], en: "Spanish", es: "Español" },
  { id: "igcse", level: "secondary", match: "igcse-biology", g: "cell", c: ["#F472B6", "#9D174D"], en: "IGCSE Biology", es: "Biología IGCSE" },
];

let items = [];
const dirOf = (u) => new URL("./", u);
function walk(node, pageUrl, path, trail) {
  const here = path.concat(node.id);
  let url = node.url ? new URL(node.url, pageUrl) : new URL(node.id + "/", pageUrl);
  const isSim = node.type === "simulation";
  const isGuide = node.type === "guide";
  if (isSim && !node.url) url = new URL("activity.html", url);
  const open = (isSim && node.status === "live") || isGuide;
  if (open) {
    const key = here.join("/");
    const world = WORLDS.find((w) => key.includes(w.match));
    if (world && !items.some((i) => i.url === url.href)) {
      const revision = isGuide || /revision/.test(node.id);
      items.push({ id: node.id, key, node, url: url.href, world, revision, glyph: revision ? "book" : glyphFor(node.id), trail });
    }
  }
  if (node.hidden && !node.children) return;
  const base = node.url ? dirOf(url) : url;
  for (const child of node.children || []) walk(child, base, here, trail.concat(node));
}

/* ---------- state ---------- */
const state = { level: store.get("dlapp-level", "all"), tab: "home", q: "" };
let favs = store.get("dlapp-favs", []);
let recent = store.get("dlapp-recent", []);
const $ = (s) => document.querySelector(s);
const byId = (k) => items.find((i) => i.key === k);
const title = (i) => name(i.node).replace(/^.*?Sim \d+:\s*/i, "");

function icon(i, extra = "") {
  const badge = i.node.kind === "external" ? "↗" : favs.includes(i.key) ? "★" : "";
  return `<button class="app ${extra}" data-key="${esc(i.key)}">
    <span class="pic" style="--a:${i.world.c[0]};--b:${i.world.c[1]}">${svg(i.glyph)}${badge ? `<em class="badge">${badge}</em>` : ""}</span>
    <span class="lab">${esc(title(i))}</span></button>`;
}
const section = (head, list, attrs = "") => list.length
  ? `<section class="grp" ${attrs}><h2>${esc(head)} <small>${list.length}</small></h2><div class="grid">${list.map((i) => icon(i)).join("")}</div></section>` : "";

function render() {
  const visible = items.filter((i) => state.level === "all" || i.world.level === state.level);
  const h = new Date().getHours();
  $("#hello").textContent = h < 12 ? L("Good morning, explorer", "Buenos días") : h < 19 ? L("Good afternoon, explorer", "Buenas tardes") : L("Good evening, explorer", "Buenas noches");
  $("#date").textContent = new Date().toLocaleDateString(lang === "es" ? "es" : undefined, { weekday: "long", day: "numeric", month: "long" });
  $("#q").placeholder = L("Search experiments", "Buscar experimentos");
  $("#lang").textContent = lang === "es" ? "EN" : "ES";
  $("#lang").setAttribute("aria-label", L("Cambiar a español", "Switch to English"));
  document.documentElement.lang = lang;
  for (const b of document.querySelectorAll("[data-tab]")) {
    b.setAttribute("aria-current", b.dataset.tab === state.tab ? "page" : "false");
    b.querySelector("span").textContent = { home: L("Labs", "Labs"), worlds: L("Worlds", "Mundos"), favs: L("Favourites", "Favoritos"), install: L("Install", "Instalar") }[b.dataset.tab];
  }
  $("#levels").innerHTML = [["all", L("Everything", "Todo")], ["primary", L("Ages 7 to 11", "7 a 11 años")], ["secondary", L("Ages 11 to 18", "11 a 18 años")]]
    .map(([v, t]) => `<button data-level="${v}" aria-pressed="${state.level === v}">${t}</button>`).join("");
  $("#levels").hidden = state.tab === "install";
  $("#hero").hidden = state.tab !== "home" || !!state.q;

  const worlds = WORLDS.filter((w) => visible.some((i) => i.world === w));
  const view = $("#view");
  if (state.q) {
    const q = state.q.toLowerCase();
    const hit = items.filter((i) => `${i.node.name} ${i.node.name_es || ""} ${i.node.blurb || ""} ${i.world.en} ${i.world.es}`.toLowerCase().includes(q));
    view.innerHTML = section(L("Results", "Resultados"), hit) || `<p class="empty">${L("Nothing found. Try another word.", "No hay resultados. Prueba otra palabra.")}</p>`;
  } else if (state.tab === "home") {
    view.innerHTML = section(L("Continue", "Continuar"), recent.map(byId).filter(Boolean).slice(0, 8))
      + worlds.map((w) => section(w[lang], visible.filter((i) => i.world === w), `id="w-${w.id}"`)).join("");
  } else if (state.tab === "worlds") {
    view.innerHTML = `<div class="grid worlds">${worlds.map((w) => `<button class="app" data-world="${w.id}">
      <span class="pic" style="--a:${w.c[0]};--b:${w.c[1]}">${svg(w.g)}</span><span class="lab">${esc(w[lang])}<br><small>${visible.filter((i) => i.world === w).length}</small></span></button>`).join("")}</div>`;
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
    + card("Android", `<p><a class="big" href="DiscoveryLab.apk" download>${L("Download the APK", "Descargar el APK")}</a></p><p>${L("Open the file and allow installing from this source. Or in Chrome: menu, then Install app.", "Abre el archivo y permite instalar desde esta fuente. O en Chrome: menú y después Instalar aplicación.")}</p>`)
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
    <span class="pic" style="--a:${i.world.c[0]};--b:${i.world.c[1]}">${svg(i.glyph)}</span>
    <p class="world">${esc(i.world[lang])}</p><h2 id="sheet-title">${esc(title(i))}</h2>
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
  else if (b.dataset.level) { state.level = b.dataset.level; store.set("dlapp-level", state.level); render(); }
  else if (b.dataset.tab) { state.tab = b.dataset.tab; state.q = $("#q").value = ""; render(); scrollTo(0, 0); }
  else if (b.dataset.world) { state.tab = "home"; render(); $("#w-" + b.dataset.world)?.scrollIntoView({ behavior: "smooth" }); }
  else if (b.id === "play") play(current);
  else if (b.id === "fav") { favs = favs.includes(current.key) ? favs.filter((k) => k !== current.key) : [current.key, ...favs]; store.set("dlapp-favs", favs); sheet(current); render(); }
  else if (b.id === "close") $("#sheet").close();
  else if (b.id === "vback") { if (history.state?.play) history.back(); else closeViewer(); }
  else if (b.id === "lang") { lang = lang === "es" ? "en" : "es"; try { localStorage.setItem("dl-lang", lang); } catch {} render(); }
  else if (b.id === "surprise") {
    const pool = items.filter((i) => !i.revision && (state.level === "all" || i.world.level === state.level));
    sheet(pool[Math.floor(Math.random() * pool.length)]);
  } else if (b.id === "doinstall" && deferred) { deferred.prompt(); deferred = null; render(); }
});
$("#q").addEventListener("input", (e) => { state.q = e.target.value.trim(); if (state.tab === "install") state.tab = "home"; render(); });
addEventListener("popstate", () => { if (!history.state?.play && !$("#viewer").hidden) closeViewer(); });
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; if (state.tab === "install") render(); });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
fetch(new URL("data/subjects.json", ROOT), { cache: "no-cache" })
  .then((r) => r.json())
  .then((d) => { for (const n of d.tree) walk(n, ROOT, [], []); render(); })
  .catch(() => { $("#view").innerHTML = `<p class="empty">${L("No connection. Check the internet and open the app again.", "Sin conexión. Revisa internet y vuelve a abrir la app.")}</p>`; });
