/* The copyright line on every Discovery Lab page. One place to change it.
   engine/i18n.js imports this, and tools/add-copyright.py adds it at publish time to any page,
   so new pages get it automatically. It follows <html lang>. */
(() => {
  if (window.__dlCopy || window.top !== window) return;   /* once per page, never inside an embed */
  /* More Human Ed and Play Lab pages borrow our scripts but have their own line */
  if (!location.pathname.includes("/discovery-lab/")) return;
  window.__dlCopy = true;
  const TEXT = {
    en: "\u00A9 2026 Diego Urrutia Guevara, More Human Ed. All rights reserved.",
    es: "\u00A9 2026 Diego Urrutia Guevara, More Human Ed. Todos los derechos reservados.",
  };
  const start = () => {
    const line = document.createElement("div"), style = document.createElement("style");
    line.className = "dl-copy";
    line.setAttribute("role", "contentinfo");
    style.textContent = ".dl-copy{display:block;box-sizing:border-box;width:100%;flex:0 0 100%;grid-column:1/-1;margin:0;padding:4px 10px calc(4px + env(safe-area-inset-bottom));font:400 11px/1.35 inherit;font-family:inherit;text-align:center;opacity:.7;pointer-events:none}" +
      "@media (max-width:640px){.dl-copy{padding-left:76px;padding-right:76px}}" +
      ".dl-copy--fixed{position:fixed;left:0;bottom:0;z-index:5;font-size:9px;text-shadow:0 0 3px rgba(128,128,128,.6)}";
    document.head.append(style);
    const host = document.querySelector("[data-copyright-host], footer.site-foot") || document.body;
    const paint = () => { line.textContent = TEXT[document.documentElement.lang.startsWith("es") ? "es" : "en"]; };
    const inFlow = el => !/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(el.tagName) && !/fixed|absolute/.test(getComputedStyle(el).position) && el.offsetHeight > 0;
    const place = () => {
      if (line.parentNode !== host) host.append(line);
      else for (let n = line.nextElementSibling; n; n = n.nextElementSibling) if (inFlow(n)) { host.append(line); break; }
      /* full-screen pages that cannot scroll, or side-by-side bodies: pin it to the bottom edge */
      const s = getComputedStyle(document.body);
      const locked = host === document.body && (s.overflowY === "hidden" || (s.display === "flex" && s.flexDirection === "row" && s.flexWrap === "nowrap"));
      line.classList.toggle("dl-copy--fixed", locked);
    };
    paint(); place();
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    new MutationObserver(place).observe(host, { childList: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
