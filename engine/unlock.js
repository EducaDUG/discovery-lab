/* Discovery Lab - "Unlocked!" celebration (shared, build once).
   showUnlock({ title, sub, go, later, onGo, lang }) -> one full-screen firework
   (a few shells launch, burst and fade, ONCE) plus an accessible pop-up card.
   Safe by design: no flashing (particles only, smooth fades), skipped fireworks
   under reduced motion (card still shows), Esc/Later closes, sound only if the
   student has not muted (engine/game/audio.js master switch). */
export function showUnlock(o = {}) {
  const es = String(o.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const reduced = document.documentElement.getAttribute("data-reduced-motion") === "on" ||
    (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const prevFocus = document.activeElement;
  const wrap = document.createElement("div");
  wrap.className = "dl-unlock no-print";
  wrap.innerHTML = `<style>
    .dl-unlock{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;background:rgba(5,10,30,.55);animation:dlu-in .35s ease both}
    .dl-unlock canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .dl-unlock__card{position:relative;max-width:min(92vw,26rem);text-align:center;padding:1.6rem 1.4rem;border-radius:20px;color:#fff;background:linear-gradient(160deg,#16356f,#0b1533);border:2px solid #ffd35a;box-shadow:0 20px 60px rgba(0,0,0,.5);animation:dlu-pop .5s cubic-bezier(.2,1.4,.4,1) both}
    .dl-unlock__tag{display:inline-block;font:700 .72rem var(--font-data,monospace);letter-spacing:.12em;text-transform:uppercase;color:#1a1200;background:#ffd35a;border-radius:999px;padding:.2rem .7rem}
    .dl-unlock__card h2{margin:.7rem 0 .3rem;font-family:var(--font-display,inherit);font-size:1.6rem;color:#fff}
    .dl-unlock__card p{margin:0 0 1.1rem;color:#d4e0ff}
    .dl-unlock__row{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap}
    @keyframes dlu-in{from{opacity:0}to{opacity:1}}
    @keyframes dlu-pop{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}
    @media (prefers-reduced-motion:reduce){.dl-unlock,.dl-unlock__card{animation:none}}
  </style><canvas aria-hidden="true"></canvas>
  <div class="dl-unlock__card" role="dialog" aria-modal="true" aria-labelledby="dlu-t">
    <span class="dl-unlock__tag">${L("Unlocked!", "¡Desbloqueado!")}</span>
    <h2 id="dlu-t"></h2><p id="dlu-s"></p>
    <div class="dl-unlock__row"><button type="button" class="btn btn--signal" data-u="go"></button><button type="button" class="btn" data-u="later"></button></div></div>`;
  wrap.querySelector("#dlu-t").textContent = o.title || L("Bonus game unlocked!", "¡Juego extra desbloqueado!");
  wrap.querySelector("#dlu-s").textContent = o.sub || "";
  const goB = wrap.querySelector('[data-u="go"]'), laterB = wrap.querySelector('[data-u="later"]');
  goB.textContent = o.go || L("Take me there", "Llévame allí"); laterB.textContent = o.later || L("Later", "Luego");
  document.body.append(wrap);
  let raf = 0, closed = false;
  const close = (go) => { if (closed) return; closed = true; cancelAnimationFrame(raf); document.removeEventListener("keydown", key, true); wrap.remove(); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch {} if (go && o.onGo) o.onGo(); };
  const key = (e) => { if (e.key === "Escape") { e.preventDefault(); close(false); } else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === goB ? laterB : goB).focus(); } };
  document.addEventListener("keydown", key, true);
  goB.onclick = () => close(true); laterB.onclick = () => close(false);
  goB.focus();
  try { import("./game/audio.js").then(m => { if (m.sfx && m.sfx.isOn()) m.sfx.streak(4); }).catch(() => {}); } catch {}
  if (reduced) return { close };
  /* One firework show: 3 shells rise, burst, fade. ~3.2 s then the canvas goes quiet. */
  const cv = wrap.querySelector("canvas"), ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const cols = ["#ffd35a", "#ff6b9a", "#6be3ff", "#9bff8a", "#c79bff", "#ffffff"];
  const shells = [[.3, .32, 0], [.7, .28, 450], [.5, .2, 900]].map(([x, y, t]) => ({ x: x * W, y: y * H, t, sy: H, fired: false }));
  const ps = []; const t0 = performance.now(); let last = t0;
  const burst = (s) => { const c = cols[(Math.random() * cols.length) | 0], c2 = cols[(Math.random() * cols.length) | 0];
    for (let i = 0; i < 110; i++) { const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 5) * dpr; ps.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: i % 3 ? c : c2 }); } };
  (function frame(now) {
    if (closed) return; const t = now - t0, k60 = Math.min(3, (now - last) / 16.7); last = now;
    ctx.clearRect(0, 0, W, H);
    shells.forEach(s => { if (t < s.t) return; const k = Math.min(1, (t - s.t) / 380);
      if (k < 1) { ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(s.x, s.sy + (s.y - s.sy) * k, 3 * dpr, 0, 7); ctx.fill(); }
      else if (!s.fired) { s.fired = true; burst(s); } });
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.x += p.vx * k60; p.y += p.vy * k60; p.vy += .045 * dpr * k60; p.vx *= Math.pow(.985, k60); p.life -= .011 * k60;
      if (p.life <= 0) { ps.splice(i, 1); continue; } ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8 * dpr; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * dpr, 0, 7); ctx.fill(); }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    if (t < 3600 || ps.length) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  })(t0);
  return { close };
}

/* gateBonus(el): inside a Discovery Lab lab, keep a bonus-game card hidden until the first reading is logged
   (engine.js sets window.__dlTrialCount and fires "dl-trial"), then reveal every gated card and show ONE
   "Bonus game(s) unlocked!" firework. Outside a lab, or once a reading exists, it does nothing (card stays visible). */
const gated = [];
let gateWired = false;
export function gateBonus(el, o = {}) {
  if (!el || typeof window.__dlTrialCount !== "number" || window.__dlTrialCount > 0) return false;
  el.style.display = "none"; gated.push(el);
  if (!gateWired) {
    gateWired = true;
    document.addEventListener("dl-trial", () => {
      const live = gated.filter(g => g.isConnected), n = live.length; gated.length = 0;
      live.forEach(g => { g.style.display = ""; });
      if (!n) return;
      const es = String(o.lang || document.documentElement.lang || "en").startsWith("es");
      showUnlock({ lang: o.lang, title: n > 1 ? (es ? "¡Juegos extra desbloqueados!" : "Bonus games unlocked!") : (es ? "¡Juego extra desbloqueado!" : "Bonus game unlocked!"),
        sub: es ? "Opcionales, sin notas, solo por diversión." : "Optional, no marks, just for fun.",
        onGo: () => live[0].scrollIntoView({ behavior: "smooth", block: "center" }) });
    }, { once: true });
  }
  return true;
}
