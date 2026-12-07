/* "Ask Mr Guevara" (shared, built 2026-12-07; CLAUDE.md §25).
   One button on every activity opens a help panel:
     - Start here: this activity's own first steps (config.startHere.steps, or an external activity's whatToDo),
       read aloud with the free voices, plus "Show me where" that makes config.startHere.target glow.
     - Questions answered in Diego's own recorded voice (engine/ask/<id>-<lang>.mp3, made ONCE for the whole site
       with tools/trailer/make-ask-clips.py, so a new activity costs no ElevenLabs credits). The first answer is
       chosen by activity type: "full" | "simulation-only" | "external".
   Sound only plays when the student presses play; every clip has its own pause control and Stop. */
import { getLang } from "./i18n.js?v=10";
import { speak, stopSpeaking } from "./accessibility.js?v=21";

const CSS = `
.dl-ask-btn{display:inline-flex;align-items:center;gap:.55em;margin:.9rem .6rem 0 0;padding:.6em 1.15em;border:0;border-radius:999px;
  background:linear-gradient(135deg,#1fb6a6,#2c7be5);color:#fff;font-weight:700;font-size:1rem;cursor:pointer;
  box-shadow:0 6px 18px rgba(44,123,229,.3);transition:transform .15s}
.dl-ask-btn:hover,.dl-ask-btn:focus-visible{transform:translateY(-2px)}
.dl-ask-btn svg{width:1.2em;height:1.2em}
.dl-ask{position:fixed;inset:0;z-index:9998;background:rgba(6,8,16,.6);display:flex;justify-content:flex-end}
.dl-ask__panel{width:min(440px,100%);height:100%;overflow:auto;background:var(--paper,#fff);color:var(--ink,#1b1b1b);
  padding:1.3rem 1.2rem 2rem;box-shadow:-12px 0 40px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:1rem}
.dl-ask__top{display:flex;align-items:center;gap:.8rem}
.dl-ask__avatar{flex:none;width:3rem;height:3rem;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#fff;
  background:linear-gradient(135deg,#1fb6a6,#2c7be5)}
.dl-ask__top h2{margin:0;font-size:1.25rem}
.dl-ask__top p{margin:.1rem 0 0;font-size:.9rem;opacity:.75}
.dl-ask__close{margin-left:auto;border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:.35em .9em;font:inherit;cursor:pointer}
.dl-ask__box{border-radius:14px;padding:1rem;background:rgba(44,123,229,.08);border:1px solid rgba(44,123,229,.25)}
.dl-ask__box h3{margin:0 0 .5rem;font-size:1.05rem}
.dl-ask__box ol{margin:0 0 .7rem;padding-left:1.3rem;display:grid;gap:.35rem}
.dl-ask__row{display:flex;flex-wrap:wrap;gap:.5rem}
.dl-ask__row button,.dl-ask__q{font:inherit;cursor:pointer;border-radius:999px;border:1px solid rgba(44,123,229,.5);background:#fff;color:#1d3f73;padding:.45em .95em}
.dl-ask__qs{display:grid;gap:.5rem}
.dl-ask__q{border-radius:12px;text-align:left;display:flex;align-items:center;gap:.6rem;padding:.7em .9em}
.dl-ask__q[aria-pressed="true"]{background:#2c7be5;color:#fff;border-color:#2c7be5}
.dl-ask__q svg{flex:none;width:1.1em;height:1.1em}
.dl-ask__player audio{width:100%}
.dl-ask__sub{margin:.5rem 0 0;font-size:.95rem;line-height:1.5}
.dl-ask-glow{outline:4px solid #f2b224 !important;outline-offset:4px;border-radius:10px;animation:dlAskGlow 1.2s ease-in-out 4}
@keyframes dlAskGlow{50%{outline-color:#e8743b;box-shadow:0 0 0 10px rgba(242,178,36,.25)}}
[data-reduced-motion="on"] .dl-ask-glow{animation:none}
@media (prefers-reduced-motion:reduce){.dl-ask-glow{animation:none}.dl-ask-btn{transition:none}}`;

const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>`;
let clipsPromise = null;
function clips() {
  if (!clipsPromise) clipsPromise = fetch(new URL("./ask/clips.json", import.meta.url)).then(r => r.json()).catch(() => ({}));
  return clipsPromise;
}

/* host: element to put the button in. type: "full" | "simulation-only" | "external".
   steps/target are optional overrides; by default they come from config.startHere (or config.whatToDo). */
export function addAskButton(host, config, type, opts = {}) {
  if (!host || !config) return;
  const es = getLang() === "es";
  const L = (en, sp) => (es ? sp : en);
  const sh = config.startHere || {};
  const steps = opts.steps || sh.steps || config.whatToDo || [];
  const target = opts.target || sh.target || null;
  if (!document.getElementById("dl-ask-css")) {
    const s = document.createElement("style"); s.id = "dl-ask-css"; s.textContent = CSS; document.head.append(s);
  }
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "dl-ask-btn";
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4M12 14.2v.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>${L("Ask Mr Guevara how this works", "Pregunta al profesor Guevara cómo funciona")}</span>`;
  btn.addEventListener("click", open);
  host.append(btn);

  async function open() {
    const data = await clips();
    const lang = es ? "es" : "en";
    const ov = document.createElement("div"); ov.className = "dl-ask";
    const p = document.createElement("div"); p.className = "dl-ask__panel";
    p.setAttribute("role", "dialog"); p.setAttribute("aria-modal", "true"); p.setAttribute("aria-labelledby", "dl-ask-title");
    p.innerHTML = `<div class="dl-ask__top"><div class="dl-ask__avatar" aria-hidden="true">MG</div><div>
      <h2 id="dl-ask-title">${L("Ask Mr Guevara", "Pregunta al profesor Guevara")}</h2>
      <p>${L("Tap a question to hear the answer.", "Toca una pregunta para escuchar la respuesta.")}</p></div>
      <button type="button" class="dl-ask__close">${L("Close", "Cerrar")}</button></div>`;
    ov.append(p); document.body.append(ov);

    if (steps.length) {
      const box = document.createElement("section"); box.className = "dl-ask__box";
      box.innerHTML = `<h3>${L("Start here", "Empieza aquí")}</h3>`;
      const ol = document.createElement("ol");
      steps.forEach(s => { const li = document.createElement("li"); li.textContent = typeof s === "string" ? s : (s.text || ""); ol.append(li); });
      const row = document.createElement("div"); row.className = "dl-ask__row";
      const read = document.createElement("button"); read.type = "button"; read.textContent = L("▶ Read the steps", "▶ Leer los pasos");
      read.addEventListener("click", () => { stopAudio(); speak([...ol.children].map((li, i) => `${i + 1}. ${li.textContent}`).join(" "), lang); });
      row.append(read);
      if (target && document.querySelector(target)) {
        const show = document.createElement("button"); show.type = "button"; show.textContent = L("Show me where to start", "Muéstrame dónde empezar");
        show.addEventListener("click", () => { done(); glow(target); });
        row.append(show);
      }
      box.append(ol, row); p.append(box);
    }

    const qs = document.createElement("div"); qs.className = "dl-ask__qs";
    const player = document.createElement("div"); player.className = "dl-ask__player";
    const audio = document.createElement("audio"); audio.controls = true; audio.preload = "none"; audio.hidden = true;
    const sub = document.createElement("p"); sub.className = "dl-ask__sub"; sub.setAttribute("aria-live", "polite");
    player.append(audio, sub);
    const ids = [`overview-${type}`, "stuck", "pdf", "language"].filter(id => data[id]);
    ids.forEach(id => {
      const b = document.createElement("button"); b.type = "button"; b.className = "dl-ask__q"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = PLAY; b.append(document.createTextNode(data[id].q[lang]));
      b.addEventListener("click", () => {
        stopSpeaking();
        qs.querySelectorAll(".dl-ask__q").forEach(x => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        audio.src = new URL(`./ask/${id}-${lang}.mp3`, import.meta.url).href; audio.hidden = false;
        sub.textContent = data[id][lang];
        audio.play().catch(() => {});
        b.after(player);
      });
      qs.append(b);
    });
    p.append(qs);

    function stopAudio() { audio.pause(); }
    const onKey = (e) => { if (e.key === "Escape") done(); };
    function done() { stopAudio(); stopSpeaking(); ov.remove(); document.removeEventListener("keydown", onKey); btn.focus(); }
    p.querySelector(".dl-ask__close").addEventListener("click", done);
    ov.addEventListener("click", (e) => { if (e.target === ov) done(); });
    document.addEventListener("keydown", onKey);
    p.querySelector(".dl-ask__close").focus();
  }
}

/* Make an element glow briefly so the student sees exactly where to start. */
export function glow(selector) {
  const t = document.querySelector(selector);
  if (!t) return;
  t.scrollIntoView({ behavior: document.documentElement.dataset.reducedMotion === "on" ? "auto" : "smooth", block: "center" });
  t.classList.remove("dl-ask-glow"); void t.offsetWidth; t.classList.add("dl-ask-glow");
  setTimeout(() => t.classList.remove("dl-ask-glow"), 5200);
  if (t.focus) setTimeout(() => t.focus({ preventScroll: true }), 400);
}
