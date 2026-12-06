/* Discovery Lab trailer button (shared).
   config.trailer = { "en": "trailer-en.mp4", "es": "trailer-es.mp4", "youtube_en": "", "youtube_es": "" }
   Shows a "Watch the trailer" button. Plays the local MP4 in an overlay (works offline / on filtered
   school wifi); if a YouTube link is set for the current language it also offers "Open on YouTube". */
import { getLang } from "./i18n.js?v=10";

const CSS = `
.dl-trailer-btn{display:inline-flex;align-items:center;gap:.55em;margin-top:.9rem;padding:.6em 1.15em;border:0;border-radius:999px;
  background:linear-gradient(135deg,#f2b224,#e8743b);color:#1d1407;font-weight:700;font-size:1rem;cursor:pointer;
  box-shadow:0 6px 18px rgba(232,116,59,.35);transition:transform .15s}
.dl-trailer-btn:hover,.dl-trailer-btn:focus-visible{transform:translateY(-2px)}
.dl-trailer-btn svg{width:1.2em;height:1.2em}
.dl-trailer{position:fixed;inset:0;z-index:9999;background:rgba(6,8,16,.88);display:flex;align-items:center;justify-content:center;padding:4vw}
.dl-trailer__box{width:min(1100px,100%);display:flex;flex-direction:column;gap:.7rem}
.dl-trailer video{width:100%;border-radius:14px;background:#000;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.dl-trailer__row{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}
.dl-trailer__row a,.dl-trailer__row button{padding:.5em 1em;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font:inherit;cursor:pointer;text-decoration:none}
@media (prefers-reduced-motion:reduce){.dl-trailer-btn{transition:none}}`;

export function addTrailerButton(host, config) {
  const tr = config && config.trailer;
  if (!tr) return;
  const es = getLang() === "es";
  const src = (es ? tr.es : tr.en) || tr.en || tr.es;
  if (!src) return;
  const yt = es ? (tr.youtube_es || tr.youtube_en) : (tr.youtube_en || tr.youtube_es);
  if (!document.getElementById("dl-trailer-css")) {
    const s = document.createElement("style"); s.id = "dl-trailer-css"; s.textContent = CSS; document.head.append(s);
  }
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "dl-trailer-btn";
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg><span>${es ? "Ver el tráiler" : "Watch the trailer"}</span>`;
  btn.addEventListener("click", () => open());
  host.append(btn);

  function open() {
    const ov = document.createElement("div");
    ov.className = "dl-trailer"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", es ? "Tráiler" : "Trailer");
    const box = document.createElement("div"); box.className = "dl-trailer__box";
    const v = document.createElement("video");
    v.src = src; v.controls = true; v.autoplay = true; v.playsInline = true;
    const row = document.createElement("div"); row.className = "dl-trailer__row";
    if (yt) { const a = document.createElement("a"); a.href = yt; a.target = "_blank"; a.rel = "noopener"; a.textContent = es ? "Ver en YouTube" : "Open on YouTube"; row.append(a); }
    const close = document.createElement("button"); close.type = "button"; close.textContent = es ? "Cerrar" : "Close";
    row.append(close); box.append(v, row); ov.append(box); document.body.append(ov);
    const done = () => { v.pause(); ov.remove(); document.removeEventListener("keydown", onKey); btn.focus(); };
    const onKey = (e) => { if (e.key === "Escape") done(); };
    close.addEventListener("click", done);
    ov.addEventListener("click", (e) => { if (e.target === ov) done(); });
    document.addEventListener("keydown", onKey);
    close.focus();
  }
}
