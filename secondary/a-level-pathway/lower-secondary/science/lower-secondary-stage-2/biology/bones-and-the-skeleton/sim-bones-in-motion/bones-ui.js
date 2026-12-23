/* Bones in Motion - small UI helpers: DOM builder, particle burst, question card, word chips, passport. */
import { L, WORDS, PASSPORT_ORDER, ES } from "./bones-data.js?v=1";

export function h(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  kids.flat().forEach((k) => { if (k == null || k === false) return; e.append(k.nodeType ? k : document.createTextNode(k)); });
  return e;
}
export const btn = (label, cls = "btn", onClick) => { const b = h("button", cls, label); b.type = "button"; if (onClick) b.addEventListener("click", onClick); return b; };
export const reduced = () => document.documentElement.dataset.reducedMotion === "on" || (document.documentElement.dataset.reducedMotion !== "off" && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Reaction on every click path: shake for "not yet", pop + particles for success. */
export function shake(el) { if (reduced() || !el) return; el.classList.remove("bm-shake"); void el.offsetWidth; el.classList.add("bm-shake"); }
export function pop(el) { if (reduced() || !el) return; el.classList.remove("bm-pop"); void el.offsetWidth; el.classList.add("bm-pop"); }
export function burst(host, x = 50, y = 50, colour = "#62e6ca") {
  if (reduced() || !host) return;
  for (let i = 0; i < 12; i++) {
    const p = h("span", "bm-spark"); const a = (i / 12) * Math.PI * 2, d = 36 + Math.random() * 36;
    p.style.cssText = `left:${x}%;top:${y}%;background:${colour};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    host.append(p); setTimeout(() => p.remove(), 700);
  }
}

/* Debrief question: shuffled every time it is drawn, hint after a wrong try, reason after the right one. */
export function ask(host, { q, options, hint, reason, onDone, shuffleOpts = true }) {
  host.innerHTML = "";
  const card = h("div", "bm-ask");
  card.append(h("p", "bm-ask__q", q));
  const list = h("div", "bm-ask__opts");
  const fb = h("p", "bm-ask__fb"); fb.setAttribute("role", "status");
  let done = false, tries = 0;
  (shuffleOpts ? shuffle(options) : options).forEach((o) => {
    const b = btn(o.t, "bm-opt");
    b.addEventListener("click", () => {
      if (done) return;
      if (o.ok) {
        done = true; b.classList.add("is-right"); b.append(h("span", "bm-tick", " ✓"));
        fb.className = "bm-ask__fb is-good"; fb.textContent = (reason || L("Yes!", "¡Sí!"));
        list.querySelectorAll("button").forEach((x) => (x.disabled = true));
        pop(card); burst(card, 50, 30);
        onDone && onDone(tries === 0);
      } else {
        tries++; if(o.on)o.on(); shake(b); b.classList.add("is-wrong"); b.disabled = true; b.append(h("span", "bm-tick", " ✗"));
        fb.className = "bm-ask__fb is-bad";
        fb.textContent = o.why || (hint ? L("Not quite. Hint: ", "Casi. Pista: ") + hint : L("Not quite. Try another.", "Casi. Prueba otra."));
        if (o.why && hint) fb.textContent += " " + L("Hint: ", "Pista: ") + hint;
      }
    });
    list.append(b);
  });
  card.append(list, fb); host.append(card);
}

/* Passport: stamped words. State lives in sim.state.pp so a reload keeps it. */
export function stamp(sim, key) {
  const pp = (sim.state.pp = sim.state.pp || {});
  if (pp[key]) return false;
  pp[key] = 1; sim.saveState();
  document.dispatchEvent(new CustomEvent("bm-stamp", { detail: key }));
  return true;
}
export function wordCard(sim, key) {
  const w = WORDS[key]; const c = h("div", "bm-word");
  const say = ES() ? w.sayEs : w.say;
  const txt = `${ES() ? w.es : w.en}. ${L(w.mean[0], w.mean[1])}`;
  const sp = sim.speaker ? sim.speaker(() => txt) : null;
  c.append(h("div", "bm-word__top", h("strong", "bm-word__name", ES() ? w.es : w.en), h("span", "bm-word__say", L("say it: ", "dilo: ") + say), sp || ""),
    h("p", "bm-word__mean", L(w.mean[0], w.mean[1])), h("p", "bm-word__hook", "💡 " + L(w.hook[0], w.hook[1])));
  return c;
}
/* A row of word chips: tap one to see how to say it, what it means, and a memory hook. */
export function wordRow(sim, keys, label) {
  const wrap = h("div", "bm-words");
  wrap.append(h("p", "bm-words__label", label || L("Words to know (tap one):", "Palabras clave (toca una):")));
  const row = h("div", "bm-words__row"); const card = h("div", "bm-words__card"); card.setAttribute("aria-live", "polite");
  keys.forEach((k) => {
    const b = btn((ES() ? WORDS[k].es : WORDS[k].en), "bm-chip"); b.dataset.k = k;
    if (sim.state.pp && sim.state.pp[k]) b.classList.add("is-stamped");
    b.addEventListener("click", () => {
      row.querySelectorAll(".bm-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      card.innerHTML = ""; card.append(wordCard(sim, k)); stamp(sim, k); b.classList.add("is-stamped"); pop(card);
    });
    row.append(b);
  });
  wrap.append(row, card); return wrap;
}
export function passportBar(sim) {
  const bar = h("div", "bm-pass"); const label = h("span", "bm-pass__label"); const dots = h("span", "bm-pass__dots"); bar.append(h("span", "bm-pass__ico", "🛂"), label, dots);
  const paint = () => {
    const pp = sim.state.pp || {}; const n = PASSPORT_ORDER.filter((k) => pp[k]).length;
    label.textContent = L(`Bone Passport: ${n} of ${PASSPORT_ORDER.length} words stamped`, `Pasaporte óseo: ${n} de ${PASSPORT_ORDER.length} palabras selladas`);
    dots.innerHTML = ""; PASSPORT_ORDER.forEach((k) => { const d = h("span", "bm-dot" + (pp[k] ? " on" : "")); d.title = ES() ? WORDS[k].es : WORDS[k].en; d.textContent = pp[k] ? "★" : "·"; dots.append(d); });
  };
  paint(); document.addEventListener("bm-stamp", paint); bar.repaint = paint; return bar;
}

/* Drag a marker; the drop point is reported in client coordinates. Also works as a plain click on the stage. */
export function dragMarker(marker, { onMove, onDrop }) {
  marker.style.touchAction = "none";
  marker.addEventListener("pointerdown", (e) => {
    if (marker.disabled) return;
    e.preventDefault(); marker.setPointerCapture(e.pointerId); marker.classList.add("is-drag");
    const sx = e.clientX, sy = e.clientY;
    const move = (m) => { marker.style.transform = `translate(${m.clientX - sx}px,${m.clientY - sy}px)`; onMove && onMove(m.clientX, m.clientY); };
    const up = (u) => { marker.removeEventListener("pointermove", move); marker.removeEventListener("pointerup", up); marker.removeEventListener("pointercancel", up); marker.classList.remove("is-drag"); marker.style.transform = ""; const moved = Math.hypot(u.clientX - sx, u.clientY - sy) > 10; if (moved && u.type === "pointerup") onDrop(u.clientX, u.clientY); onMove && onMove(null); };
    marker.addEventListener("pointermove", move); marker.addEventListener("pointerup", up); marker.addEventListener("pointercancel", up);
  });
}

export const css = `
.bm{--navy:#0b2238;--navy2:#123a56;--mint:#62e6ca;--amber:#ffc75d;--tendon:#64ebff;--lig:#caa5ff;--muscle:#ff9983;color:var(--ink)}
.bm-pass{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;background:var(--navy);color:#eaf6ff;border-radius:12px;padding:.5rem .8rem;font:600 .82rem var(--font-data,system-ui)}
.bm-pass__dots{display:flex;gap:2px;flex-wrap:wrap}.bm-dot{width:1.1rem;text-align:center;color:#6f8ea8}.bm-dot.on{color:var(--amber)}
.bm-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin:.8rem 0}
.bm-tab{flex:1 1 9rem;display:flex;gap:.5rem;align-items:center;border:2px solid var(--line);background:var(--surface);border-radius:12px;padding:.55rem .7rem;font:inherit;cursor:pointer;min-height:44px;text-align:left;color:var(--ink)}
.bm-tab[aria-selected="true"]{border-color:var(--accent);background:var(--accent-wash)}
.bm-tab .n{width:1.6rem;height:1.6rem;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font:700 .8rem var(--font-data,system-ui);flex:none}
.bm-tab.done .n{background:#1f9d7a}.bm-tab.done .n::after{content:"✓"}.bm-tab.done .n span{display:none}
.bm-panel{border:1px solid var(--line);border-radius:16px;background:var(--surface);padding:var(--sp-4,1rem)}
.bm-title{margin:0 0 .2rem;font-family:var(--font-display);font-size:var(--step-1)}
.bm-task{margin:.2rem 0 .8rem;font-weight:600}
.bm-grid{display:grid;grid-template-columns:minmax(180px,38%) minmax(0,1fr);gap:1rem;align-items:start}
@media(max-width:560px){.bm-grid{grid-template-columns:1fr}}
.bm-stage{position:relative;background:radial-gradient(120% 90% at 50% 20%,#1c5476 0,#0b2238 70%);border-radius:16px;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.bm-stage img.base{display:block;width:100%;height:auto;pointer-events:none}
.bm-stage svg.over{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bm-reg{position:absolute;border-radius:10px;border:2px dashed transparent;background:transparent;cursor:pointer;padding:0}
.bm-reg:focus-visible{outline:3px solid var(--amber)}
.bm-reg.glow{border-color:var(--amber);background:rgba(255,199,93,.22);animation:bmglow 1.4s ease-in-out infinite}
.bm-reg.hint{border-color:#fff;background:rgba(255,255,255,.2)}
.bm-reg.ok{border:2px solid var(--mint);background:rgba(98,230,202,.2)}
@keyframes bmglow{50%{box-shadow:0 0 22px 6px rgba(255,199,93,.7)}}
[data-reduced-motion="on"] .bm-reg.glow{animation:none;box-shadow:0 0 16px 4px rgba(255,199,93,.7)}
.bm-tray{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin:.5rem 0}
.bm-marker{width:3.4rem;height:3.4rem;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 35% 30%,#ffe9a8,#e3a21c);color:#4a2c00;font:800 .9rem var(--font-data,system-ui);cursor:grab;display:grid;place-items:center;box-shadow:0 4px 12px #0006;position:relative;z-index:5}
.bm-marker.is-drag{cursor:grabbing;z-index:50;scale:1.15}
.bm-drop{margin:.3rem 0;display:flex;gap:.4rem;flex-wrap:wrap}
.bm-pin{position:absolute;width:1.7rem;height:1.7rem;margin:-.85rem 0 0 -.85rem;border-radius:50%;background:var(--amber);color:#2b1a00;border:2px solid #fff;font:800 .8rem var(--font-data,system-ui);display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 2px 8px #0008;z-index:3}
.bm-pin:focus-visible{outline:3px solid #fff}.bm-pin.seen{background:var(--mint)}
.bm-mk{position:absolute;width:1.6rem;height:1.6rem;margin:-.8rem 0 0 -.8rem;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a8,#e3a21c);border:2px solid #fff;display:grid;place-items:center;font:800 .7rem var(--font-data,system-ui);color:#4a2c00;z-index:3;animation:bmdrop .45s ease-out}
@keyframes bmdrop{from{transform:translateY(-30px) scale(1.5);opacity:0}}
.bm-flow{stroke:var(--amber);stroke-linecap:round;stroke-linejoin:round;fill:none;stroke-dasharray:14 12;animation:bmflow .9s linear infinite;filter:drop-shadow(0 0 4px #ffc75d)}
@keyframes bmflow{to{stroke-dashoffset:-26}}
[data-reduced-motion="on"] .bm-flow{animation:none}
.bm-break{stroke:#ff6b6b;stroke-width:10;stroke-dasharray:6 14;fill:none;stroke-linecap:round}
.bm-note{background:var(--accent-wash);border-left:4px solid var(--accent);border-radius:8px;padding:.5rem .8rem;margin:.5rem 0;min-height:2.4rem}
.bm-note.bad{background:#ffe9e6;border-left-color:#d6453a;color:#5a1510}
.bm-note.good{background:#e1f7ee;border-left-color:#1f9d7a;color:#0d4a37}
[data-tint="dark"] .bm-note.bad{background:#3a1613;color:#ffd9d4}[data-tint="dark"] .bm-note.good{background:#0f3328;color:#caf4e3}
.bm-words{margin:.6rem 0}.bm-words__label{margin:0 0 .3rem;font-weight:700;font-size:.85rem}
.bm-words__row{display:flex;gap:.4rem;flex-wrap:wrap}
.bm-chip{border:2px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:.35rem .85rem;font:inherit;font-weight:700;cursor:pointer;min-height:40px}
.bm-chip.is-stamped::before{content:"★ ";color:#d99100}.bm-chip[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-wash)}
.bm-word{border:2px solid var(--accent);border-radius:12px;padding:.6rem .8rem;margin-top:.5rem;background:var(--surface)}
.bm-word__top{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}.bm-word__name{font-size:1.15rem}.bm-word__say{font:600 .85rem var(--font-data,system-ui);background:var(--accent-wash);border-radius:6px;padding:.1rem .45rem}
.bm-word p{margin:.3rem 0 0}.bm-word__hook{font-style:italic}
.bm-ask{border:2px solid var(--line);border-radius:14px;padding:.8rem;margin-top:.8rem;background:var(--surface);position:relative;overflow:hidden}
.bm-ask__q{margin:0 0 .5rem;font-weight:700}.bm-ask__opts{display:grid;gap:.4rem}
.bm-opt{text-align:left;border:2px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:.6rem .8rem;font:inherit;cursor:pointer;min-height:44px}
.bm-opt:hover:not(:disabled),.bm-opt:focus-visible{border-color:var(--accent)}.bm-opt.is-right{border-color:#1f9d7a;background:#e1f7ee;color:#0d4a37}.bm-opt.is-wrong{opacity:.6;text-decoration:line-through}
.bm-ask__fb{margin:.5rem 0 0;min-height:1.4rem}.bm-ask__fb.is-good{color:#1b7a5f;font-weight:600}.bm-ask__fb.is-bad{color:#b3392f;font-weight:600}
.bm-shake{animation:bmshake .4s}@keyframes bmshake{25%{translate:-6px}75%{translate:6px}}
.bm-pop{animation:bmpop .45s}@keyframes bmpop{40%{scale:1.04}}
.bm-spark{position:absolute;width:8px;height:8px;border-radius:50%;pointer-events:none;animation:bmspark .7s ease-out forwards;z-index:20}
@keyframes bmspark{to{transform:translate(var(--dx),var(--dy));opacity:0}}
.bm-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin:.5rem 0}
.bm-read{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.5rem;margin:.6rem 0}
.bm-read>div{background:var(--navy);color:#eaf6ff;border-radius:12px;padding:.5rem .7rem}.bm-read b{display:block;font:800 1.4rem var(--font-data,system-ui);color:var(--mint)}.bm-read small{opacity:.85}
.bm-elbow{position:relative;border-radius:16px;overflow:hidden;background:#0b2238 url(art/backdrop.webp) center/cover;touch-action:none}
.bm-elbow canvas{display:block;width:100%;height:auto;cursor:grab;touch-action:none}
.bm-slider{width:100%;accent-color:var(--accent)}
.bm-tbl{width:100%;border-collapse:collapse;margin:.5rem 0;font-size:.9rem}.bm-tbl th,.bm-tbl td{border:1px solid var(--line);padding:.35rem .5rem;text-align:left}
.bm-done{background:linear-gradient(135deg,#0b2238,#1b5b6f);color:#fff;border-radius:16px;padding:1.2rem;text-align:center;margin-top:1rem}
.bm-done h3{margin:.2rem 0;font-family:var(--font-display);color:var(--amber)}
.bm-vid{width:100%;border-radius:14px;background:#0b2238;display:block}
.bm-credit{font-size:.78rem;opacity:.8}
.bm-calf svg{width:100%;height:auto;display:block;background:radial-gradient(120% 90% at 50% 20%,#1c5476,#0b2238);border-radius:16px}
.bm-calf .part{cursor:pointer}.bm-calf .part:focus-visible{outline:none;stroke:#fff;stroke-width:4}
.bm-spots{display:flex;gap:.5rem;flex-wrap:wrap;margin:.4rem 0}
`;
