/* DISCOVERY LAB - REVISION HUB SERIES core (engine/hub/hub.js)
   Shared by the Life Science revision hubs: bilingual helper, saved progress, the four-step lesson
   (Watch / Worked example / With hints / On your own), question cards, calculator, practice session and writing builder.
   All student text is written inline as L("English", "Spanish"), so nothing can be left untranslated.
   Switching language reloads the page; everything important is in localStorage, so nothing is lost. */
import { getLang } from "../i18n.js?v=10";
import { speak, stopSpeaking } from "../accessibility.js?v=21";

export const L = (en, es) => (getLang() === "es" ? es : en);
export const P = p => (Array.isArray(p) ? L(p[0], p[1]) : p);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
export function btn(label, fn, cls = "") { const b = el("button", "b " + cls, label); b.type = "button"; b.addEventListener("click", fn); return b; }
export const strip = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
export const reduced = () => { const a = document.documentElement.getAttribute("data-reduced-motion"); return a === "on" || (a !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches); };
export const shake = e => { e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); };
export const popIt = e => { e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); };
/* seeded shuffle so a saved session shows the same order in both languages */
export function shuffle(a, seed = Math.random() * 1e9) {
  let s = (seed >>> 0) || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const out = [...a]; for (let i = 0; i < 4; i++) r();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
export function toast(text) { $$(".dl-toast").forEach(t => t.remove()); const t = el("div", "dl-toast", text); t.setAttribute("role", "status"); document.body.appendChild(t); setTimeout(() => t.remove(), 3000); }

/* ---------------------------------------------------------------- saved state */
export function createStore(key) {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) { data = {}; }
  const save = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* storage blocked: the page still works */ } };
  return {
    data, save,
    get: (k, d) => (data[k] === undefined ? d : data[k]),
    set: (k, v) => { data[k] = v; save(); },
    clear: () => { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } location.reload(); }
  };
}

export function listenButton(getText) {
  const b = el("button", "b b--ghost", `<span aria-hidden="true">&#9654;</span> ${L("Read aloud", "Leer en voz alta")}`);
  b.type = "button";
  let on = false;
  b.addEventListener("click", () => { on = !on; if (!on) { stopSpeaking(); return; } speak(strip(typeof getText === "function" ? getText() : getText)); on = false; });
  return b;
}
export const stopVoice = () => stopSpeaking();

/* ---------------------------------------------------------------- numbers */
/* accepts "7", "7 cm", "7cm", "2,5", "seven/siete" */
const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
export function parseNum(s) {
  const t = String(s).trim().toLowerCase().replace(",", ".").replace("\u2212", "-").replace(/^\+\s*/, "");
  if (WORDS[t] !== undefined) return WORDS[t];
  const m = t.match(/^-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
}
export const unitOk = (s, units) => {
  const rest = String(s).trim().toLowerCase().replace(",", ".").replace("\u2212", "-").replace(/^\+\s*/, "").replace(/^-?\d+(\.\d+)?\s*/, "").replace(/\.$/, "");
  return !rest || !units || units.map(u => u.toLowerCase()).includes(rest);
};

/* ---------------------------------------------------------------- question card
   q = { type: "one"|"multi"|"tf"|"num", q:[en,es], o:[[en,es,isRight,note?]...], a:number, units:[..], unit:[en,es],
         hints:[[en,es]...], why:[en,es], trap:[en,es] } */
export function questionCard(q, { seed, onDone, hints = true, saved, onAnswer, extra } = {}) {
  const box = el("div", "q");
  const head = el("p", "q__p", `<span>${P(q.q)}</span>`);
  box.append(head);
  const body = el("div", "q__opts"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  let type = q.type || "one";
  let opts = q.o || [];
  if (type === "tf") opts = [["True", "Verdadero", q.a === true], ["False", "Falso", q.a === false]];
  const order = type === "tf" ? [0, 1] : shuffle(opts.map((_, i) => i), seed);
  let answered = false, tries = 0;

  function feedback(ok, note, value) {
    fb.innerHTML = `<div class="fb ${ok ? "ok" : "no"}"><b>${ok ? L("Yes.", "Sí.") : L("Not yet.", "Todavía no.")}</b> ${note ? P(note) + " " : ""}${ok ? P(q.why) : (q.trap ? P(q.trap) : P(q.why))}</div>`;
    const wrap = fb.firstChild;
    if (!ok && !saved) { const again = btn(L("Try again", "Intentar otra vez"), () => { answered = false; fb.innerHTML = ""; reset(); }, "b--ghost"); wrap.append(el("div", "row"), again); }
    if (extra) extra(wrap, ok);
    if (ok) popIt(box); else shake(box);
  }
  function finish(ok, note, value) {
    tries++;
    feedback(ok, note, value);
    if (onAnswer) onAnswer(ok, value, tries);
    if (ok && onDone) onDone();
  }
  function reset() { $$("button", body).forEach(b => { b.disabled = false; b.classList.remove("ok", "no"); b.setAttribute("aria-pressed", "false"); }); const i = $("input", body); if (i) { i.value = ""; i.disabled = false; i.focus(); } }

  if (type === "num") {
    body.style.display = "flex"; body.style.flexWrap = "wrap"; body.style.alignItems = "center";
    const inp = el("input"); inp.inputMode = "decimal"; inp.size = 8; inp.setAttribute("aria-label", L("Your answer", "Tu respuesta"));
    const unit = el("span", "", q.unit ? P(q.unit) : "");
    const check = () => {
      if (answered || !inp.value.trim()) return;
      answered = true; const v = inp.value;
      const ok = Math.abs(parseNum(v) - q.a) < 0.001 && unitOk(v, q.units);
      if (ok) inp.disabled = true;
      finish(ok, null, v);
      if (!ok) answered = false;
    };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    body.append(inp, unit, btn(L("Check", "Comprobar"), check));
    if (saved !== undefined) { inp.value = saved; answered = true; inp.disabled = true; feedback(Math.abs(parseNum(saved) - q.a) < 0.001 && unitOk(saved, q.units), null, saved); }
  } else if (type === "text") {
    /* typed term: q.accept lists every valid spelling in both languages; case, accents and punctuation are ignored */
    body.style.display = "flex"; body.style.flexWrap = "wrap"; body.style.alignItems = "center";
    const norm = v => String(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();
    const good = v => q.accept.some(a => norm(a) === norm(v));
    const inp = el("input"); inp.size = 22; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", L("Type the word", "Escribe la palabra"));
    const check = () => { if (answered || !inp.value.trim()) return; answered = true; const v = inp.value, ok = good(v); if (ok) inp.disabled = true; finish(ok, null, v); if (!ok) answered = false; };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    body.append(inp, btn(L("Check", "Comprobar"), check));
    if (saved !== undefined) { inp.value = saved; answered = true; inp.disabled = true; feedback(good(saved), null, saved); }
  } else {
    const multi = type === "multi";
    if (multi) head.insertAdjacentHTML("afterend", `<p class="caption">${L("Choose every correct answer, then press Check.", "Elige todas las respuestas correctas y pulsa Comprobar.")}</p>`);
    const btns = order.map(i => {
      const o = opts[i];
      const b = el("button", "", L(o[0], o[1])); b.type = "button"; b.dataset.i = i; b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (answered) return;
        if (multi) { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); return; }
        answered = true; const ok = !!o[2];
        b.classList.add(ok ? "ok" : "no");
        if (ok || saved !== undefined) btns.forEach(x => { x.disabled = true; if (opts[x.dataset.i][2]) x.classList.add("ok"); }); else btns.forEach(x => (x.disabled = true));
        finish(ok, o[3] ? [o[3][0], o[3][1]] : null, [i]);
      });
      return b;
    });
    body.append(...btns);
    const paintMulti = picked => btns.forEach(x => { const i = +x.dataset.i, on = picked.includes(i); x.disabled = true; x.setAttribute("aria-pressed", on); if (on) x.classList.add(opts[i][2] ? "ok" : "no"); });
    if (multi) {
      const check = btn(L("Check", "Comprobar"), () => {
        if (answered) return;
        const picked = btns.filter(x => x.getAttribute("aria-pressed") === "true").map(x => +x.dataset.i);
        if (!picked.length) return toast(L("Choose at least one answer.", "Elige al menos una respuesta."));
        answered = true;
        const ok = opts.every((o, i) => !!o[2] === picked.includes(i));
        paintMulti(picked); finish(ok, ok ? null : ["Some choices are missing or do not fit.", "Faltan opciones o alguna no encaja."], picked);
      });
      body.append(check);
    }
    if (saved !== undefined) {
      answered = true;
      if (multi) paintMulti(saved); else btns.forEach(x => { const i = +x.dataset.i; x.disabled = true; if (opts[i][2]) x.classList.add("ok"); else if (saved.includes(i)) x.classList.add("no"); });
      feedback(opts.every((o, i) => !!o[2] === saved.includes(i)), null, saved);
    }
  }
  box.append(body);
  if (hints && q.hints && q.hints.length) {
    let h = 0; const area = el("div");
    const hb = btn(L("Give me a hint", "Dame una pista"), () => { area.append(el("div", "hint", P(q.hints[h]))); h++; if (h >= q.hints.length) hb.remove(); }, "b--ghost");
    const r = el("div", "row"); r.append(hb); box.append(area, r);
  }
  box.append(fb);
  return box;
}

/* ---------------------------------------------------------------- four-step lessons */
export const STEP_NAMES = () => [L("1 Watch", "1 Mira"), L("2 Worked example", "2 Ejemplo resuelto"), L("3 Try with hints", "3 Con pistas"), L("4 On your own", "4 Sin ayuda")];
export function buildLesson(host, lesson, n, store, onComplete) {
  const done = () => store.get("done", {});
  host.innerHTML = "";
  host.append(el("div", "case__tag", `${lesson.tag ? P(lesson.tag) : L("Case file", "Expediente")} ${n}`), el("h2", "", P(lesson.title)), el("p", "", P(lesson.goal)));
  const tabs = el("div", "steps"); tabs.setAttribute("role", "tablist");
  const panel = el("div", "hb-pane"); panel.setAttribute("role", "tabpanel");
  const nav = el("div", "row");
  const tools = el("div", "row"); tools.append(listenButton(() => panel.innerText));
  host.append(tabs, tools, panel, nav);
  const stepKey = "step_" + lesson.id;
  let cur = store.get(stepKey, 0);
  const names = STEP_NAMES();
  const stepDone = () => store.get("steps_" + lesson.id, {});
  names.forEach((name, i) => { const b = el("button", "", name); b.type = "button"; b.setAttribute("role", "tab"); b.addEventListener("click", () => show(i)); tabs.append(b); });
  function mark(i) {
    const s = stepDone(); s[i] = 1; store.set("steps_" + lesson.id, s); tabs.children[i].classList.add("ok");
    if (i === 3) { const d = done(); if (!d[lesson.id]) { d[lesson.id] = 1; store.set("done", d); toast(L("Skill completed: ", "Destreza completada: ") + P(lesson.skill)); if (onComplete) onComplete(); } }
  }
  function show(i, scroll) {
    stopSpeaking(); cur = i; store.set(stepKey, i);
    $$("button", tabs).forEach((b, k) => { b.setAttribute("aria-selected", k === i); b.classList.toggle("ok", !!stepDone()[k]); });
    panel.innerHTML = "";
    lesson.steps[i](panel, () => mark(i), store);
    nav.innerHTML = "";
    if (i > 0) nav.append(btn("&larr; " + L("Back", "Atrás"), () => show(i - 1, true), "b--ghost"));
    if (i < 3) nav.append(btn(L("Next step", "Siguiente paso") + " &rarr;", () => { if (i < 2) mark(i); show(i + 1, true); }));
    if (scroll) host.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
  }
  show(cur);
}
/* several question cards; calls done when every one has been answered correctly */
export function questionSet(host, list, done, opts = {}) {
  let right = 0; const seen = new Set();
  list.forEach((q, i) => host.append(questionCard(q, Object.assign({ seed: 1000 + i * 37 + (q.q[0].length), onDone: () => { if (seen.has(i)) return; seen.add(i); right++; if (right === list.length) { done && done(); } } }, opts))));
}
export function steps(host, items) { const ol = el("ol", "work"); host.append(ol); let i = 0; const more = btn(L("Show the next step", "Ver el siguiente paso"), () => { ol.append(el("li", "", P(items[i]))); i++; if (i >= items.length) more.remove(); }, "b--amber"); const r = el("div", "row"); r.append(more); host.append(r); more.click(); }
export function words(host, list) { host.append(el("h4", "", L("New words", "Palabras nuevas")), el("ul", "words", list.map(w => `<li><b>${L(w[0], w[1])}</b>: ${L(w[2], w[3])}</li>`).join(""))); }

/* ---------------------------------------------------------------- calculator */
export function calculator() {
  const c = el("div", "calc"); const out = el("output", "", "0"); out.setAttribute("aria-live", "polite");
  const grid = el("div"); let expr = "";
  const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+", "C"];
  const solve = s => {
    const t = s.match(/\d+\.?\d*|[÷×−+]/g) || []; const a = [];
    for (let i = 0; i < t.length; i++) { if (t[i] === "×" || t[i] === "÷") { const x = +a.pop(), y = +t[++i]; a.push(t[i - 1] === "×" ? x * y : x / y); } else a.push(t[i]); }
    let v = +a[0]; for (let i = 1; i < a.length; i += 2) v = a[i] === "+" ? v + +a[i + 1] : v - +a[i + 1];
    return isFinite(v) ? String(Math.round(v * 1000) / 1000) : "?";
  };
  keys.forEach(k => { const b = el("button", "", k); b.type = "button"; b.addEventListener("click", () => { if (k === "C") expr = ""; else if (k === "=") expr = solve(expr); else expr += k; out.textContent = expr || "0"; }); grid.append(b); });
  c.append(out, grid); return c;
}
export function calcToggle(host) { const r = el("div", "row"), area = el("div"); r.append(btn(L("Calculator", "Calculadora"), () => { if (area.firstChild) area.innerHTML = ""; else area.append(calculator()); }, "b--ghost")); host.append(r, area); }

/* ---------------------------------------------------------------- practice session
   BANK items need: id, lesson (1..8). 20 drawn without replacement, at least 2 per lesson, state kept across languages. */
export function practice(host, BANK, store, lessonTitles, onFinish, words = {}) {
  const byId = Object.fromEntries(BANK.map(q => [q.id, q]));
  let S = store.get("session", null);
  if (S && !S.ids.every(i => byId[i])) S = null;
  function draw() {
    const seed = Math.floor(Math.random() * 1e9);
    const lessons = [...new Set(BANK.map(q => q.lesson))];
    let pick = []; lessons.forEach((l, k) => pick.push(...shuffle(BANK.filter(q => q.lesson === l), seed + k).slice(0, words.quota ? words.quota[l - 1] : 2)));
    const rest = shuffle(BANK.filter(q => !pick.includes(q)), seed + 99).slice(0, 20 - pick.length);
    S = { seed, ids: shuffle([...pick, ...rest], seed + 7).map(q => q.id), ans: {}, at: 0 };
    store.set("session", S); render();
  }
  function render() {
    host.innerHTML = "";
    const n = S.ids.length, answered = Object.keys(S.ans).length, right = Object.values(S.ans).filter(a => a.ok).length;
    host.append(el("p", "", `<b>${L("Question", "Pregunta")} ${Math.min(S.at + 1, n)} ${L("of", "de")} ${n}</b> &middot; ${L("answered", "respondidas")} ${answered} &middot; ${L("correct on the first try", "correctas al primer intento")} ${right}`));
    const m = el("div", "meter", "<i></i>"); m.firstChild.style.width = (answered / n * 100) + "%"; host.append(m);
    if (S.at >= n) return results();
    const id = S.ids[S.at], q = byId[id], a = S.ans[id];
    host.append(el("p", "caption", `${L("Skill", "Destreza")}: ${P(lessonTitles[q.lesson - 1])}`));
    host.append(questionCard(q, {
      seed: S.seed + S.at * 131, hints: false, saved: a ? a.v : undefined,
      onAnswer: (ok, v) => { if (!S.ans[id]) { S.ans[id] = { ok, v }; store.set("session", S); } },
      extra: (wrap, ok) => {
        if (ok) return;
        const r = el("div", "row"), slot = el("div");
        r.append(btn(L("Try a fresh one on this skill", "Probar otra nueva de esta destreza"), () => {
          const pool = BANK.filter(x => x.lesson === q.lesson && !S.ids.includes(x.id));
          const x = pool[Math.floor(Math.random() * pool.length)]; slot.innerHTML = ""; slot.append(questionCard(x, { hints: false }));
        }, "b--amber"));
        const link = el("a", "b b--ghost", words.back ? P(words.back) : L("Go back to the case file", "Volver al expediente")); link.href = "#l" + q.lesson; r.append(link);
        wrap.append(r, slot);
      }
    }));
    const nav = el("div", "row");
    if (S.at > 0) nav.append(btn("&larr; " + L("Back", "Atrás"), () => { S.at--; store.set("session", S); render(); }, "b--ghost"));
    nav.append(btn(S.at === n - 1 ? L("See my results", "Ver mis resultados") : L("Next", "Siguiente") + " &rarr;", () => { S.at++; store.set("session", S); render(); }));
    nav.append(btn(L("New set of 20", "Nueva tanda de 20"), draw, "b--ghost"));
    host.append(nav);
  }
  function results() {
    const n = S.ids.length, right = Object.values(S.ans).filter(a => a.ok).length, weak = {};
    S.ids.forEach(id => { const l = byId[id].lesson; if (!S.ans[id] || !S.ans[id].ok) weak[l] = (weak[l] || 0) + 1; });
    const box = el("div", "box box--key", `<h3>${right} / ${n}</h3><p>${right >= 16 ? L("Strong evidence that you know this. Try a new set to check it holds.", "Buena evidencia de que lo dominas. Prueba otra tanda para ver si se mantiene.") : words.weak ? P(words.weak) : L("Now you know where to look. Revisit these case files, then draw a new set.", "Ahora sabes dónde mirar. Repasa estos expedientes y saca otra tanda.")}</p>`);
    const ul = el("ul"); Object.keys(weak).sort().forEach(l => ul.append(el("li", "", `<a href="#l${l}">${P(lessonTitles[l - 1])}</a>: ${weak[l]} ${L("to repair", "por reparar")}`)));
    box.append(ul); host.append(box);
    const r = el("div", "row"); r.append(btn(L("New set of 20", "Nueva tanda de 20"), draw), btn("&larr; " + L("Look back", "Revisar"), () => { S.at = n - 1; render(); }, "b--ghost")); host.append(r);
    if (onFinish) onFinish(right, n);
  }
  if (!S) draw(); else render();
}

/* ---------------------------------------------------------------- guided writing
   task = { id, title, context, table?, frames:[[en,es]x5], checks:[[en,es]...], model:[en,es] } */
export function writingTask(task, store, onSaved) {
  const box = el("div", "box");
  box.append(el("h3", "", P(task.title)), el("p", "", P(task.context)));
  if (task.table) box.append(el("div", "scroll", task.table()));
  const key = "write_" + task.id;
  const data = store.get(key, { mode: "frames", parts: [], free: "", checks: [] });
  const labels = task.labels || [["My decision", "Mi decisión"], ["Two results, with units", "Dos resultados, con unidades"], ["Why they matter", "Por qué importan"], ["One limitation", "Una limitación"], ["A specific improvement", "Una mejora concreta"]];
  const area = el("div"); box.append(area);
  function render() {
    area.innerHTML = "";
    const chips = el("div", "chips");
    [["frames", L("With five prompts", "Con cinco guías")], ["short", L("Short prompts", "Guías cortas")], ["free", L("Blank page", "Página en blanco")]].forEach(([m, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", data.mode === m); b.addEventListener("click", () => { data.mode = m; store.set(key, data); render(); }); chips.append(b); });
    area.append(chips);
    if (data.mode === "free") {
      const t = el("textarea"); t.rows = 7; t.value = data.free; t.setAttribute("aria-label", P(task.title)); t.addEventListener("input", () => { data.free = t.value; store.set(key, data); });
      area.append(t);
    } else labels.forEach((lab, i) => {
      const id = `${task.id}_${i}`;
      area.append(el("label", "", `<b>${i + 1}. ${P(lab)}</b>${data.mode === "frames" ? `<br><span class="caption">${P(task.frames[i])}</span>` : ""}`));
      const t = el("textarea"); t.rows = 2; t.id = id; t.value = data.parts[i] || ""; area.lastChild.htmlFor = id;
      t.addEventListener("input", () => { data.parts[i] = t.value; store.set(key, data); });
      area.append(t);
    });
    const cmp = el("div"), checks = task.checks || labels;
    const r = el("div", "row");
    r.append(btn(L("Compare with a model (only you see this)", "Comparar con un modelo (solo tú lo ves)"), () => {
      const text = data.mode === "free" ? data.free : data.parts.join(" ");
      if (strip(text).trim().length < 30) return toast(L("Write your own draft first, then compare.", "Escribe primero tu borrador y luego compara."));
      cmp.innerHTML = "";
      cmp.append(el("div", "box box--key", `<b>${L("One possible answer (others can be just as good)", "Una respuesta posible (otras pueden ser igual de buenas)")}</b><p>${P(task.model)}</p>`));
      cmp.append(el("p", "", `<b>${L("Tick what your draft does:", "Marca lo que hace tu borrador:")}</b>`));
      const c = el("div", "chips");
      checks.forEach((ck, i) => { const b = el("button", "", P(ck)); b.type = "button"; b.setAttribute("aria-pressed", !!data.checks[i]); b.addEventListener("click", () => { data.checks[i] = !data.checks[i]; b.setAttribute("aria-pressed", data.checks[i]); store.set(key, data); if (checks.every((_, k) => data.checks[k])) { popIt(c); onSaved && onSaved(task.id); } }); c.append(b); });
      cmp.append(c);
    }));
    r.append(listenButton(() => P(task.context)));
    area.append(r, cmp);
  }
  render();
  return box;
}
