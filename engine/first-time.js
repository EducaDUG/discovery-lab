/* "First time here?" (shared, built 2026-12-14; CLAUDE.md §28).
   One small button that opens a tutorial of at most five short steps, one at a time.
   It sits in the same row as "Ask Mr Guevara", never floats, and never opens by itself.
   Types: "full" | "simulation-only" | "external" | "lab" (hand-built pages). */
import { getLang } from "./i18n.js?v=10";
import { speak, stopSpeaking } from "./accessibility.js?v=21";

const CSS = `
.dl-first-btn{display:inline-flex;align-items:center;gap:.55em;margin:.9rem .6rem 0 0;padding:.62em 1.2em;border-radius:999px;cursor:pointer;
  border:1px solid #C8981F;background:#E3B230;color:#23282D;font:inherit;font-weight:700;font-size:.95rem}
.dl-first-btn:hover{filter:brightness(1.05)}
.dl-first-btn svg{width:1.15em;height:1.15em}
.dl-first{position:fixed;inset:0;z-index:9998;background:rgba(20,22,26,.55);display:flex;align-items:center;justify-content:center;padding:1rem;overflow:auto}
.dl-first__card{width:min(420px,100%);margin:auto;background:var(--surface,#fff);color:var(--ink,#23282D);border-radius:18px;padding:1.1rem 1.25rem 1.25rem;
  text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.3);border-top:6px solid #E3B230}
.dl-first__top{display:flex;justify-content:space-between;align-items:center;font-size:.85rem;color:var(--ink-2,#48515A)}
.dl-first__icon{width:5rem;height:5rem;margin:.6rem auto;border-radius:50%;display:grid;place-items:center;background:#2B3036;color:#E3B230}
.dl-first__icon svg{width:2.6rem;height:2.6rem}
.dl-first h2{margin:.2rem 0 .4rem;font-size:1.3rem;line-height:1.25}
.dl-first__text{margin:0 auto;max-width:30ch;line-height:1.5;min-height:4.5em}
.dl-first__dots{display:flex;gap:.45rem;justify-content:center;margin:.8rem 0}
.dl-first__dots i{width:.6rem;height:.6rem;border-radius:50%;background:var(--line-strong,#0003)}
.dl-first__dots i[data-on]{background:#2E7D5B;width:1.6rem;border-radius:999px}
.dl-first__row{display:flex;gap:.4rem;justify-content:center}
.dl-first button.dl-first__b{font:inherit;font-weight:600;min-height:44px;padding:.5em .85em;white-space:nowrap;border-radius:999px;cursor:pointer;
  border:1px solid var(--line-strong,#0004);background:var(--surface,#fff);color:var(--ink,#23282D)}
.dl-first button.dl-first__b--go{background:#2B3036;border-color:#2B3036;color:#fff}
.dl-first button.dl-first__b:disabled{visibility:hidden}`;

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  path: svg('<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 18H14a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6.5"/>'),
  read: svg('<path d="M12 6c-2-1.6-5-2-9-1.4V18c4-.6 7-.2 9 1.4 2-1.6 5-2 9-1.4V4.600C17 4 14 4.400 12 6zM12 6v13.4"/>'),
  touch: svg('<path d="M9 12V5a1.8 1.8 0 0 1 3.6 0v6M12.6 11a1.7 1.7 0 0 1 3.4 0v1M16 12a1.7 1.7 0 0 1 3.4 0v3c0 4-2.5 6.5-6 6.5-2.4 0-3.7-1-5-3L5.500 14.500a1.7 1.7 0 0 1 2.700-2L9 13.800"/>'),
  write: svg('<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19zM14.500 6.500l3 3"/>'),
  send: svg('<path d="M21 3L3 10.500l7 3 3 7zM10 13.500L21 3"/>')
};

/* Each step: [icon, English title, English text, Spanish title, Spanish text] */
function stepsFor(type, hasObservation) {
  const read = ["read", "Read before you click", "Every screen tells you what to do. Read it all to get the most out of it.",
    "Lee antes de pulsar", "Cada pantalla te dice qué hacer. Léela entera para aprovecharla al máximo."];
  const touch = ["touch", "Try things and watch", "Tap, drag and change things. See what happens. You can try again.",
    "Prueba y observa", "Toca, arrastra y cambia cosas. Mira qué pasa. Puedes volver a intentarlo."];
  const send = ["send", "Send your report", "At the end, download your PDF and send it to your teacher. It is like a scientist publishing results.",
    "Envía tu informe", "Al final, descarga tu PDF y envíalo a tu profesor. Es como un científico que publica sus resultados."];
  if (type === "full") return [
    ["path", "Work like a scientist",
      hasObservation ? "Follow the numbered steps. You start by observing and finish with your report." : "Follow the numbered steps. You start with your mission and finish with your report.",
      "Trabaja como un científico",
      hasObservation ? "Sigue los pasos numerados. Empiezas observando y terminas con tu informe." : "Sigue los pasos numerados. Empiezas con tu misión y terminas con tu informe."],
    read, touch,
    ["write", "Explain what you found", "Answer in your own words. Use what you saw in your own tests.",
      "Explica lo que descubriste", "Responde con tus palabras. Usa lo que viste en tus propias pruebas."],
    send];
  if (type === "external") return [
    ["path", "Explore, then check", "You will use a simulation from another website, then answer a short quiz here.",
      "Explora y comprueba", "Usarás una simulación de otra web y después harás un cuestionario aquí."],
    read,
    ["touch", "Open the simulation", "It opens in a new tab. Try the things listed, then come back to this page.",
      "Abre la simulación", "Se abre en otra pestaña. Prueba lo que se indica y vuelve a esta página."],
    ["write", "Answer the quiz", "Think about what you saw in the simulation.",
      "Responde el cuestionario", "Piensa en lo que viste en la simulación."],
    send];
  return [
    ["path", "Your mission", "Start at the top and work down, one part at a time.",
      "Tu misión", "Empieza arriba y avanza, parte por parte."],
    read, touch,
    ["write", "Answer the questions", "Show what you have learned from trying things out.",
      "Responde las preguntas", "Muestra lo que has aprendido al probar."],
    send];
}

/* host: where the button goes (before the other help buttons). Pass null on hand-built pages:
   the button is then placed under the page title as soon as the title exists. */
export function addFirstTimeButton(host, type, config) {
  if (!host) {
    const place = () => {
      const h1 = [...document.querySelectorAll("main h1")].find(h => h.offsetParent !== null);
      if (!h1) return false;
      const row = document.createElement("div"); h1.after(row);
      addFirstTimeButton(row, type, config);
      return true;
    };
    if (!place()) {
      const mo = new MutationObserver(() => { if (place()) mo.disconnect(); });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    return;
  }
  const es = getLang() === "es";
  const L = (en, sp) => (es ? sp : en);
  if (!document.getElementById("dl-first-css")) {
    const s = document.createElement("style"); s.id = "dl-first-css"; s.textContent = CSS; document.head.append(s);
  }
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "dl-first-btn";
  btn.innerHTML = `${svg('<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>')}<span>${L("First time here?", "¿Primera vez aquí?")}</span>`;
  btn.addEventListener("click", open);
  const sibling = host.querySelector(":scope > .dl-ask-btn, :scope > .dl-trailer-btn");
  if (sibling) sibling.before(btn); else host.append(btn);

  function open() {
    const steps = stepsFor(type, !!(config && config.question));
    let i = 0;
    const ov = document.createElement("div"); ov.className = "dl-first";
    ov.innerHTML = `<div class="dl-first__card" role="dialog" aria-modal="true" aria-labelledby="dl-first-title">
      <div class="dl-first__top"><span class="dl-first__n"></span><button type="button" class="dl-first__b" data-a="close">${L("Close", "Cerrar")}</button></div>
      <div aria-live="polite"><div class="dl-first__icon"></div><h2 id="dl-first-title"></h2><p class="dl-first__text"></p></div>
      <div class="dl-first__dots" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>
      <div class="dl-first__row">
        <button type="button" class="dl-first__b" data-a="back">${L("Back", "Atrás")}</button>
        <button type="button" class="dl-first__b" data-a="read">${L("▶ Read to me", "▶ Léemelo")}</button>
        <button type="button" class="dl-first__b dl-first__b--go" data-a="next"></button>
      </div></div>`;
    document.body.append(ov);
    const q = s => ov.querySelector(s);
    const text = () => { const s = steps[i]; return es ? [s[3], s[4]] : [s[1], s[2]]; };
    function paint() {
      const [h, p] = text();
      q(".dl-first__n").textContent = `${i + 1} / ${steps.length}`;
      q(".dl-first__icon").innerHTML = ICON[steps[i][0]];
      q("h2").textContent = h; q(".dl-first__text").textContent = p;
      ov.querySelectorAll(".dl-first__dots i").forEach((d, k) => d.toggleAttribute("data-on", k === i));
      q('[data-a="back"]').disabled = i === 0;
      q('[data-a="next"]').textContent = i === steps.length - 1 ? L("Start", "Empezar") : L("Next", "Siguiente");
    }
    function done() { stopSpeaking(); ov.remove(); document.removeEventListener("keydown", onKey); btn.focus(); }
    function onKey(e) { if (e.key === "Escape") done(); }
    ov.addEventListener("click", e => {
      if (e.target === ov) return done();
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      if (a === "close") return done();
      if (a === "read") return speak(text().join(". "), es ? "es" : "en");
      stopSpeaking();
      if (a === "back" && i > 0) i--;
      else if (a === "next") { if (i === steps.length - 1) return done(); i++; }
      paint();
    });
    document.addEventListener("keydown", onKey);
    paint();
    q('[data-a="next"]').focus();
  }
}
