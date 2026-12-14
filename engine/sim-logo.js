/* Shows the simulation's own logo to the right of its title (loaded by first-time.js). */
import { logoSvg } from "./logos.js?v=1";

const parts = location.pathname.split("/").filter(Boolean);
const folder = parts[parts.length - (parts.at(-1)?.endsWith(".html") ? 2 : 1)] || "";
const art = logoSvg(folder);
const colour = /\/maths\//.test(location.pathname) ? "#C9453B"
  : /computer/.test(location.pathname) ? "#2F7978"
  : /spanish/.test(location.pathname) ? "#A87F12" : "#2E7D5B";

function place() {
  const h1 = [...document.querySelectorAll("main h1")].find((h) => h.offsetParent !== null);
  if (!h1) return false;
  if (h1.parentNode.querySelector(":scope > .dl-logo")) return true;
  const s = document.createElement("style");
  s.textContent = `.dl-logo{float:right;width:clamp(68px,13vw,132px);aspect-ratio:1;margin:0 0 .6rem 1rem;border-radius:50%;display:grid;place-items:center;
    color:#fff;background:radial-gradient(circle at 30% 25%,#ffffff55,transparent 55%),${colour};box-shadow:0 12px 26px -10px #2B303699,inset 0 0 0 5px #ffffff2e}
    .dl-logo svg{width:66%;height:66%}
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
