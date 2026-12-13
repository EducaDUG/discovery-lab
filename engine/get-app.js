/* "Download our app": a button in the home page's dark banner that offers the right
   route for the visitor's device. Android gets the APK; Windows, Mac and Chromebook install the
   web app; iPhone and iPad add it to the Home Screen (Apple allows no direct download). */
import { getLang } from "./i18n.js?v=8";

const L = (en, es) => (getLang() === "es" ? es : en);
const APP = new URL("../app/", import.meta.url).href;
const installed = window.self !== window.top || !!window.DLAndroid
  || matchMedia("(display-mode: standalone)").matches || navigator.standalone;

function device() {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Windows/.test(ua)) return "windows";
  if (/CrOS/.test(ua)) return "chromebook";
  if (/Macintosh/.test(ua)) return "mac";
  return "other";
}
const NAMES = { android: "Android", ios: "iPhone / iPad", windows: "Windows", mac: "Mac", chromebook: "Chromebook" };

let deferred = null, dialog = null, chosen = "";
const steps = (list) => `<ol>${list.map((s) => `<li>${s}</li>`).join("")}</ol>`;
const action = (label, attrs, tag = "a") => `<${tag} class="ga-big" ${attrs}>${label}</${tag}>`;

function guide(d) {
  if (d === "android") return action(L("Download for Android", "Descargar para Android"), `href="${APP}DiscoveryLab.apk" download`) + steps([
    L("Tap the yellow button. The file is DiscoveryLab.apk.", "Toca el botón amarillo. El archivo es DiscoveryLab.apk."),
    L("Open your <b>Downloads</b> folder (or tap the download notification) and tap the file.", "Abre tu carpeta de <b>Descargas</b> (o toca la notificación) y pulsa el archivo."),
    L("If your phone asks, allow installing from your browser, then tap <b>Install</b>.", "Si el teléfono lo pide, permite instalar desde el navegador y pulsa <b>Instalar</b>."),
  ]);
  if (d === "ios") return action(L("Open the app page", "Abrir la página de la app"), `href="${APP}"`) + steps([
    L("Open that page in <b>Safari</b>.", "Abre esa página en <b>Safari</b>."),
    L("Tap the <b>Share</b> button (a square with an arrow).", "Toca el botón <b>Compartir</b> (un cuadrado con una flecha)."),
    L("Tap <b>Add to Home Screen</b>, then <b>Add</b>. The Discovery Lab icon appears with your apps.", "Toca <b>Añadir a pantalla de inicio</b> y después <b>Añadir</b>. El icono de Discovery Lab aparece con tus apps."),
  ]) + `<p>${L("On iPhone there is nothing to find in Downloads.", "En iPhone no tienes que buscar nada en Descargas.")}</p>`;
  if (deferred) return action(L("Install on this computer", "Instalar en este ordenador"), `type="button" data-install`, "button")
    + `<p>${L("Click Install in the box that appears. The app then has its own window and icon.", "Pulsa Instalar en el cuadro que aparece. La app tendrá su propia ventana e icono.")}</p>`;
  const open = action(L("Open the app", "Abrir la app"), `href="${APP}"`);
  if (d === "mac") return open + steps([
    L("In <b>Safari</b>: menu <b>File</b>, then <b>Add to Dock</b>.", "En <b>Safari</b>: menú <b>Archivo</b> y después <b>Añadir al Dock</b>."),
    L("In <b>Chrome</b>: click the install icon at the right of the address bar.", "En <b>Chrome</b>: pulsa el icono de instalar a la derecha de la barra de direcciones."),
  ]);
  return open + steps([
    L("Open that page in <b>Chrome</b> or <b>Edge</b>.", "Abre esa página en <b>Chrome</b> o <b>Edge</b>."),
    L("Click the <b>install icon</b> at the right of the address bar, then <b>Install</b>.", "Pulsa el <b>icono de instalar</b> a la derecha de la barra de direcciones y después <b>Instalar</b>."),
    L("If it is already installed, look for Discovery Lab in your apps.", "Si ya está instalada, busca Discovery Lab entre tus apps."),
  ]);
}

function paint() {
  const mine = device();
  dialog.innerHTML = `<button type="button" class="ga-close" aria-label="${L("Close", "Cerrar")}">✕</button>
    <img src="${APP}icon-192.png" alt="" width="72" height="72">
    <h2 id="ga-title">${L("Download our app", "Descarga nuestra app")}</h2>
    <p>${chosen === mine && NAMES[mine] ? L(`It looks like you are using ${NAMES[mine]}.`, `Parece que usas ${NAMES[mine]}.`) : NAMES[chosen] || ""}</p>
    ${guide(chosen)}
    <div class="ga-other"><span>${L("Another device?", "¿Otro dispositivo?")}</span>${Object.entries(NAMES).filter(([k]) => k !== chosen && k !== "chromebook")
      .map(([k, v]) => `<button type="button" data-device="${k}">${v}</button>`).join("")}</div>`;
}

function open() {
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.className = "ga-dialog";
    dialog.setAttribute("aria-labelledby", "ga-title");
    dialog.addEventListener("click", async (e) => {
      if (e.target === dialog || e.target.closest(".ga-close")) return dialog.close();
      const other = e.target.closest("[data-device]");
      if (other) { chosen = other.dataset.device; return paint(); }
      if (e.target.closest("[data-install]") && deferred) { const d = deferred; deferred = null; d.prompt(); dialog.close(); }
    });
    document.body.append(dialog);
  }
  chosen = device();
  paint();
  dialog.showModal();
}

const banner = document.querySelector(".hero__inner");
if (banner && !installed) {
  // The manifest lets Chrome and Edge offer "install" straight from the website.
  if (!document.querySelector('link[rel="manifest"]')) {
    const m = document.createElement("link");
    m.rel = "manifest"; m.href = `${APP}manifest.webmanifest`;
    document.head.append(m);
  }
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });

  const style = document.createElement("style");
  style.textContent = `
.ga-btn{flex:none;display:inline-flex;align-items:center;gap:.5rem;min-height:44px;padding:.3rem 1rem .3rem .4rem;border:0;border-radius:999px;background:#E3B230;color:#23282D;font:700 .85rem var(--font-ui);cursor:pointer;white-space:nowrap}
.ga-btn img{width:32px;height:32px;border-radius:50%}
.ga-btn:hover{filter:brightness(1.06)}
.hero__inner{position:relative}
.hero__inner .ga-btn{position:absolute;right:0;top:50%;transform:translateY(-50%);min-height:56px;padding:.5rem 1.5rem .5rem .6rem;font-size:1rem}
.hero__inner .ga-btn img{width:40px;height:40px}
@media(max-width:1100px){.hero__inner .ga-btn{position:static;transform:none;flex-basis:100%;justify-content:center;margin-top:1rem;width:100%;max-width:22rem}.hero__inner{flex-wrap:wrap}}
.ga-dialog{position:fixed;inset:0;margin:auto;height:fit-content;overflow:auto;width:min(440px,calc(100% - 24px));max-height:calc(100dvh - 24px);border:0;border-top:6px solid #E3B230;border-radius:20px;padding:1.5rem;background:#fff;color:#23282D;text-align:center;font-family:var(--font-ui)}
.ga-dialog::backdrop{background:#2B3036B3}
.ga-dialog h2{margin:.5rem 0;font-family:var(--font-display);font-size:1.5rem}
.ga-dialog ol{text-align:left;padding-left:1.3rem}.ga-dialog li{margin:.5rem 0}
.ga-dialog .ga-big{display:block;width:100%;margin:.8rem 0;padding:.85rem 1rem;border:0;border-radius:999px;background:#E3B230;color:#23282D;font:800 1.05rem var(--font-ui);text-decoration:none;cursor:pointer}
.ga-close{position:absolute;top:.7rem;right:.7rem;width:44px;height:44px;border-radius:50%;border:1px solid #23282D1F;background:#fff;color:#23282D;cursor:pointer}
.ga-other{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;margin-top:1rem;font-size:.85rem}
.ga-other span{width:100%;color:#616A73}
.ga-other button{min-height:40px;padding:0 .8rem;border-radius:999px;border:1px solid #23282D3D;background:#fff;color:#23282D;cursor:pointer;font:600 .85rem var(--font-ui)}`;
  document.head.append(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ga-btn";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = `<img src="${APP}icon-192.png" alt=""><span>${L("Download our app", "Descarga nuestra app")}</span>`;
  btn.addEventListener("click", open);
  banner.append(btn);
}
