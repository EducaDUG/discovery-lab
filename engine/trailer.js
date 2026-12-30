/* Discovery Lab trailer button (shared).
   config.trailer = { "en": "trailer-en.mp4", "es": "trailer-es.mp4", "youtube_en": "", "youtube_es": "" }
   Shows a "Watch the trailer" button and plays the MP4 in an overlay. On morehumaned.com the videos are
   served from Cloudflare R2 (media.morehumaned.com, see tools/trailer/r2_upload.py) to keep the published
   site small; anywhere else, or if that fails, the MP4 next to the page is used. If a YouTube link is set for the current language it also offers "Open on YouTube". */
import { getLang } from "./i18n.js?v=10";

const MEDIA = "https://media.morehumaned.com/";

function mediaUrl(src) {
  if (!/(^|\.)morehumaned\.com$/.test(location.hostname)) return src;
  const u = new URL(src, location.href);
  const m = u.pathname.match(/^\/discovery-lab\/(.+\.mp4)$/);
  return m ? MEDIA + m[1] : src;
}

const CSS = `
.dl-trailer-btn{display:inline-flex;align-items:center;gap:.6em;margin-top:.9rem;padding:.62em 1.2em;border:1px solid var(--line-strong,#23282D3D);border-radius:999px;
  background:var(--surface,#fff);color:var(--ink,#23282D);font-weight:600;font-size:.95rem;letter-spacing:.01em;cursor:pointer;
  box-shadow:0 1px 2px rgba(0,0,0,.06);transition:transform .15s,border-color .15s}
.dl-trailer-btn:hover,.dl-trailer-btn:focus-visible{transform:translateY(-1px);border-color:var(--ink,#23282D)}
.dl-trailer-btn svg{width:1.15em;height:1.15em;color:#D9A440}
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
    const remote = mediaUrl(src);
    if (remote !== src) v.addEventListener("error", () => { v.src = src; v.play().catch(() => {}); }, { once: true });
    v.src = remote; v.controls = true; v.autoplay = true; v.playsInline = true;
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
