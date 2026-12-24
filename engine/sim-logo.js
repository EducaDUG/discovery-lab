/* Shows the simulation's own logo to the right of its title (loaded by first-time.js). */
import { logoSvg } from "./logos.js?v=42";

const parts = location.pathname.split("/").filter(Boolean);
const folder = parts[parts.length - (parts.at(-1)?.endsWith(".html") ? 2 : 1)] || "";
const art = logoSvg(folder);
function place() {
  const h1 = [...document.querySelectorAll("main h1")].find((h) => h.offsetParent !== null);
  if (!h1) return false;
  if (h1.parentNode.querySelector(":scope > .dl-logo")) return true;
  const s = document.createElement("style");
  s.textContent = `.dl-logo{float:right;width:clamp(72px,14vw,140px);margin:0 0 .6rem 1rem}
    .dl-logo svg{display:block;width:100%;height:auto;filter:drop-shadow(0 10px 14px #2B303640)}
    @media(max-width:600px){.dl-logo~h1{clear:right}}`;
  document.head.append(s);
  const badge = document.createElement("span");
  badge.className = "dl-logo"; badge.innerHTML = art;
  h1.parentNode.prepend(badge);
  return true;
}
if (art && !place()) {
  const mo = new MutationObserver(() => { if (place()) mo.disconnect(); });
  mo.observe(document.body, { childList: true, subtree: true });
}
