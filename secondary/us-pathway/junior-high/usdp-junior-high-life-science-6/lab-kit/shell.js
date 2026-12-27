/* Life Science 6 lab shell - mission tabs, XP, feedback and shared mini-mechanics for the course's
   simulation-only labs. Game state lives in api.state; the 3D scene only shows it. */
import { makeStage, L, sfx, muteButton, burstAt, floatText, shake, reduced, T } from "./kit.js?v=1";

export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const btn = (text, fn, cls = "ls-chip") => { const b = el("button", cls); b.type = "button"; b.innerHTML = text; if (fn) b.addEventListener("click", () => fn(b)); return b; };
export const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const RANKS = () => [L("Trainee", "Aprendiz"), L("Researcher", "Investigador"), L("Specialist", "Especialista"), L("Expert", "Experto"), L("Chief scientist", "Jefe científico")];

export function mountLab(host, api, spec) {
  const S = api.state;
  S.explored = S.explored || {}; S.m = S.m || {}; S.xp = S.xp || 0;
  host.classList.add("ls-lab");
  const hud = el("div", "ls-hud"), rank = el("div", "ls-rank"), bar = el("div", "ls-xp"), count = el("div", "ls-count");
  hud.append(rank, bar, count, muteButton("ls-mute"));
  const tabs = el("div", "ls-tabs"), body = el("div", "ls-body"), banner = el("div", "ls-banner");
  banner.setAttribute("role", "status");
  host.append(hud, tabs, banner, body);
  let stage = null, cleanups = [], current = -1;
  const total = spec.missions.length;
  const doneCount = () => spec.missions.filter(m => S.explored[m.id]).length;

  function paintHud() {
    const lvl = Math.min(4, Math.floor(S.xp / 80));
    rank.innerHTML = `<small>${L("Rank", "Rango")}</small><b>${RANKS()[lvl]}</b>`;
    bar.innerHTML = `<span>XP ${S.xp}</span><div><i style="width:${lvl >= 4 ? 100 : (S.xp % 80) / 80 * 100}%"></i></div>`;
    count.textContent = `★ ${doneCount()}/${total}`;
    [...tabs.children].forEach((t, i) => { t.setAttribute("aria-current", String(i === current)); t.dataset.done = String(!!S.explored[spec.missions[i].id]); });
  }

  function open(i) {
    cleanups.forEach(f => f()); cleanups = []; if (stage) stage.dispose(); stage = null;
    current = i; S.tab = i; api.save();
    body.innerHTML = ""; banner.textContent = ""; banner.classList.remove("on");
    const m = spec.missions[i];
    const view = el("div", "ls-view"), side = el("div", "ls-side");
    const stageEl = el("div", "ls-stage"), labels = el("div", "ls-labels");
    const overlay = el("div", "ls-overlay");
    view.append(stageEl); stageEl.append(labels, overlay);
    const brief = el("p", "ls-brief", L(...m.brief));
    const panel = el("div", "ls-panel"), say = el("p", "ls-say"); say.setAttribute("role", "status");
    side.append(brief, panel, say); body.append(view, side);
    const store = S.m[m.id] || (S.m[m.id] = {});
    const ctx = {
      store, panel, stageEl, overlay, view,
      save: () => api.save(),
      st: null,
      stage3d(opts) {
        stage = makeStage(stageEl, opts); ctx.st = stage;
        if (stage) {
          const v = new T.Vector3();
          stage.onFrame.push(() => {
            for (const l of labels.children) {
              l._obj.getWorldPosition(v); v.y += l._dy; v.project(stage.camera);
              const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || !l._obj.visible;
              l.style.display = off ? "none" : "";
              l.style.left = (v.x + 1) / 2 * 100 + "%"; l.style.top = (1 - v.y) / 2 * 100 + "%";
            }
          });
        }
        return stage;
      },
      label(obj, text, dy = 0) { const l = el("span", "ls-label", text); l._obj = obj; l._dy = dy; labels.append(l); return l; },
      unlabel() { labels.innerHTML = ""; },
      every(ms, fn) { const id = setInterval(fn, ms); cleanups.push(() => clearInterval(id)); return id; },
      later(ms, fn) { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); return id; },
      say(text, ok) { say.innerHTML = text; say.dataset.ok = ok === undefined ? "" : String(ok); if (ok === false) { sfx("bad"); shake(say); } },
      xp(n, at) { S.xp += n; api.save(); paintHud(); sfx("coin"); if (at) { floatText(at, "+" + n + " XP"); burstAt(at); } },
      good(text, n = 10, at) { ctx.say(text, true); ctx.xp(n, at || say); },
      done(text) {
        const first = !S.explored[m.id];
        S.explored[m.id] = true; api.save();
        banner.innerHTML = `<b>${L("Mission complete!", "¡Misión cumplida!")}</b> <span>${text || ""}</span>`; banner.classList.add("on");
        if (first) { ctx.xp(30, banner); sfx("win"); }
        if (i < total - 1) banner.append(btn(L("Next mission →", "Siguiente misión →"), () => { open(i + 1); tabs.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" }); }, "ls-go"));
        else if (doneCount() === total) banner.append(el("span", "ls-fin", L("All missions done. Scroll down to the quiz.", "Todas las misiones hechas. Baja al cuestionario.")));
        paintHud();
      },
    };
    paintHud();
    m.build(ctx);
  }

  spec.missions.forEach((m, i) => tabs.append(btn(`<small>${L("Mission", "Misión")} ${i + 1}</small><b>${L(...m.tab)}</b>`, () => open(i), "ls-tab")));
  open(Math.min(S.tab || 0, total - 1));
}

/* ---------------- shared mini-mechanics (all keyboard operable) ---------------- */
export function chips(parent, options, onPick, value) {
  const row = el("div", "ls-row");
  options.forEach(([k, label]) => {
    const b = btn(label, () => { [...row.children].forEach(x => x.setAttribute("aria-pressed", String(x === b))); onPick(k, b); });
    b.setAttribute("aria-pressed", String(k === value)); b.dataset.k = k; row.append(b);
  });
  parent.append(row); return row;
}
export function slider(parent, label, min, max, val, onInput, fmt = v => v) {
  const id = "ls" + Math.random().toString(36).slice(2, 8), r = el("div", "ls-slider");
  r.innerHTML = `<label for="${id}">${label}</label><output>${fmt(val)}</output><input id="${id}" type="range" min="${min}" max="${max}" value="${val}">`;
  const i = r.querySelector("input"), o = r.querySelector("output");
  i.addEventListener("input", () => { o.textContent = fmt(+i.value); onInput(+i.value); });
  r.input = i; parent.append(r); return r;
}
export function meter(parent, label) {
  const m = el("div", "ls-meter", `<span>${label}</span><div><i></i></div><b></b>`); parent.append(m);
  m.set = (pct, text, tone) => { const i = m.querySelector("i"); i.style.width = Math.max(0, Math.min(100, pct)) + "%"; m.querySelector("b").textContent = text == null ? Math.round(pct) + "%" : text; m.dataset.tone = tone || ""; };
  return m;
}
/* Cards one at a time (photo or text) into bins. items: {id, name, img?, bin, why} */
export function sorter(ctx, { items, bins, key = "sorted", onPlace, onDone }) {
  const got = ctx.store[key] || (ctx.store[key] = {});
  const card = el("div", "ls-card"), row = el("div", "ls-row ls-bins");
  ctx.panel.append(card, row);
  let order = shuffle(items.filter(i => !got[i.id]));
  const paint = () => {
    const it = order[0];
    const n = Object.keys(got).length;
    if (!it) { card.innerHTML = `<b>${L("All sorted!", "¡Todo clasificado!")}</b>`; row.hidden = true; return; }
    if (window.__trailer) card.dataset.k = it.bin;
    card.innerHTML = `${it.img ? `<img src="${it.img}" alt="${it.name}">` : ""}<b>${it.name}</b><small>${n + 1} / ${items.length}</small>`;
  };
  bins.forEach(([k, label]) => row.append(btn(label, b => {
    const it = order[0]; if (!it) return;
    if (it.bin !== k) { shake(b); ctx.say(it.why, false); return; }
    got[it.id] = k; ctx.save(); order.shift(); ctx.good(it.why, 6, b); onPlace && onPlace(it, k); paint();
    if (!order.length) onDone && onDone();
  }, "ls-bin")));
  if (window.__trailer) [...row.children].forEach((b, i) => b.dataset.b = bins[i][0]);
  paint();
  items.filter(i => got[i.id]).forEach(it => onPlace && onPlace(it, got[it.id]));
  return { done: () => !order.length };
}
/* A short queue of decisions: {q, options:[[label, isRight, why]]} */
export function quizQueue(ctx, { steps, key = "step", onRight, onDone }) {
  const box = el("div", "ls-q"); ctx.panel.append(box);
  const paint = () => {
    const i = ctx.store[key] || 0;
    if (i >= steps.length) { box.innerHTML = ""; return; }
    const s = steps[i];
    box.innerHTML = `<p><span>${i + 1}/${steps.length}</span> ${s.q}</p>`;
    const row = el("div", "ls-col"); box.append(row);
    shuffle(s.options).forEach(([label, ok, why]) => row.append(btn(label, b => {
      if (!ok) { shake(b); b.disabled = true; ctx.say(why, false); return; }
      ctx.store[key] = i + 1; ctx.save(); ctx.good(why, 8, b); onRight && onRight(i); paint();
      if (i + 1 >= steps.length) onDone && onDone();
    }, "ls-opt")));
    if (window.__trailer) [...row.children].forEach(b => b.dataset.r = s.options.find(o => o[0] === b.textContent)?.[1] ? "1" : "0");
  };
  paint();
  return box;
}
export const credits = (parent, list) => parent.append(el("p", "ls-credit", L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + list));
export async function loadCredits(parent, ids) {
  try {
    const c = await (await fetch("photos/credits.json")).json();
    credits(parent, ids.filter(i => c[i]).map(i => `<a href="${c[i].page}" target="_blank" rel="noopener">${c[i].author}</a>, ${c[i].license}`).join(" · "));
  } catch (e) {}
}
