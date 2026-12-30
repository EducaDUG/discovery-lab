/* ==========================================================================
   DISCOVERY LAB — ACTIVITY ENGINE   (engine/engine.js)

   Built once, shared by every activity. Given an activity's config.json and a
   simulation module, this renders the whole Interactive Learning Package:

     Orient → Predict → Investigate → Record → Explain → Apply → Check → Evidence

   The engine owns the scaffolding — the progress rail, the stages, the standard
   question types and their auto-marking, autosave, the tamper-evident checksum,
   and the PDF "Learning Evidence" export (the only file a student downloads —
   see CLAUDE.md Section 5). The ACTIVITY owns only its own content: the config,
   and two custom visuals it draws itself (the Orient diagram and the
   Investigate simulation). No activity edits this file.

   Contract — activity.html does only this:

     import { mountActivity } from "../../.../engine/engine.js?v=38";
     mountActivity({
       simulation: {
         orient(host, sim)      { ... draw the teaching diagram ... },
         investigate(host, sim) { ... draw the lab; call sim.recordTrial(...) },
       }
     });

   config.json (fetched from ./config.json) supplies mission, questions, rubric
   and marking. Answer keys and expected points live ONLY there / in the
   internal payload used to build the PDF — never in the visible page. These
   are formative activities; a curious student can read the source, and the
   spec never pretends otherwise.
   ========================================================================== */

import { speak, stopSpeaking, ttsEnabled, speakerButton } from "./accessibility.js?v=21";
import { t, getLang, localizeConfig } from "./i18n.js?v=10";
import { stampHeader, introText, closingText } from "./pdf-personal.js?v=1";
import { showUnlock } from "./unlock.js?v=3";
import { addTrailerButton } from "./trailer.js?v=3";
import { addAskButton } from "./ask-guevara.js?v=17";

const ENGINE_URL = new URL(".", import.meta.url);
const SCHEMA = 3;                                   // bump discards incompatible saves

/* --- tiny DOM helpers ---------------------------------------------------- */
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const frag = (...kids) => { const f = document.createDocumentFragment(); kids.forEach(k => k && f.append(k)); return f; };

/* Stable pseudo-random from a string — keeps shuffled options in the same order
   across reloads so a restored answer still lines up. */
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* djb2 → base36, formatted XXXX-XXXX. Tamper-EVIDENT, not tamper-proof. */
function checksum(obj) {
  const s = JSON.stringify(obj);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  let h2 = 52711;
  for (let i = s.length - 1; i >= 0; i--) h2 = ((h2 << 5) + h2 + s.charCodeAt(i)) >>> 0;
  const raw = (h.toString(36) + h2.toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(8, "0").slice(0, 8);
  return raw.slice(0, 4) + "-" + raw.slice(4, 8);
}

const sanitize = s => String(s || "").trim().replace(/[^\w\d]+/g, "-").replace(/^-+|-+$/g, "") || "x";
const todayISO = () => new Date().toISOString();
const dateStamp = () => new Date().toISOString().slice(0, 10);

/* ========================================================================
   QUESTION TYPES — each returns a small controller
   { node, get(), set(v), mark(), clearMark(), answered(), score(), max }
   ======================================================================== */

function qShell(q, index) {
  const wrap = el("div", "q anim-pop");
  wrap.dataset.qid = q.id || `q${index}`;
  const head = el("div");
  head.style.display = "flex"; head.style.gap = "var(--sp-3)";
  head.style.justifyContent = "space-between"; head.style.alignItems = "baseline";
  const promptWrap = el("div");
  const prompt = el("p", "q__prompt", q.prompt);
  promptWrap.append(prompt);
  head.append(promptWrap);
  if (q.marks) head.append(el("span", "q__marks", q.marks === 1 ? t("mark") : t("marks", { n: q.marks })));
  wrap.append(head);
  if (ttsEnabled) promptWrap.prepend(speakerBtn(() => q.prompt));
  if (q.hint) wrap.append(el("p", "q__hint", q.hint));
  return { wrap, prompt };
}

function speakerBtn(getText) {
  const b = speakerButton(getText);
  b.style.marginRight = "var(--sp-2)";
  return b;
}

function makeMC(q, index, multi) {
  const { wrap } = qShell(q, index);
  const list = el("div", "options");
  list.setAttribute("role", multi ? "group" : "radiogroup");
  list.setAttribute("aria-label", q.prompt);
  const name = `${q.id}-${index}`;
  const inputs = [];
  /* Randomise option order so the right answer isn't always first. Seeded by the
     question id + page path: stable across reloads/languages, different per question
     and per activity. Set keepOrder:true on a question to opt out (e.g. ordered scales). */
  const optsInOrder = q.keepOrder ? q.options : shuffle(q.options, seeded(q.id + "|" + location.pathname));
  optsInOrder.forEach(opt => {
    const row = el("label", "option");
    row.dataset.optid = opt.id;
    const input = el("input");
    input.type = multi ? "checkbox" : "radio";
    input.name = name; input.value = opt.id;
    const txt = el("span", null, opt.label);
    row.append(input, txt);
    list.append(row);
    inputs.push(input);
  });
  wrap.append(list);
  const feedback = el("p", "q__hint");
  feedback.style.marginTop = "var(--sp-3)"; feedback.hidden = true;
  wrap.append(feedback);

  const ctl = {
    node: wrap, max: q.marks || 1,
    get: () => multi ? inputs.filter(i => i.checked).map(i => i.value) : (inputs.find(i => i.checked)?.value ?? null),
    set: v => {
      const vals = multi ? (v || []) : (v == null ? [] : [v]);
      inputs.forEach(i => { i.checked = vals.includes(i.value); });
    },
    answered: () => multi ? inputs.some(i => i.checked) : inputs.some(i => i.checked),
    score() {
      if (multi) {
        const pick = new Set(this.get()); const key = new Set(q.answer || []);
        if (pick.size !== key.size) return 0;
        for (const k of key) if (!pick.has(k)) return 0;
        return this.max;
      }
      return this.get() === q.answer ? this.max : 0;
    },
    clearMark() { list.querySelectorAll(".option").forEach(o => o.removeAttribute("data-mark")); feedback.hidden = true; },
    mark() {
      const keys = new Set(multi ? (q.answer || []) : [q.answer]);
      list.querySelectorAll(".option").forEach(o => {
        const id = o.dataset.optid;
        const checked = o.querySelector("input").checked;
        if (keys.has(id)) o.dataset.mark = "correct";
        else if (checked) o.dataset.mark = "incorrect";
        else o.removeAttribute("data-mark");
      });
      if (q.explain) { feedback.textContent = q.explain; feedback.hidden = false; }
      inputs.forEach(i => { i.disabled = true; });
    },
    lock() { inputs.forEach(i => { i.disabled = true; }); },
    unlock() { inputs.forEach(i => { i.disabled = false; }); },
    onChange(cb) { inputs.forEach(i => i.addEventListener("change", cb)); },
  };
  return ctl;
}

function makeNumeric(q, index) {
  const { wrap } = qShell(q, index);
  const field = el("div", "field");
  const row = el("div", "cluster");
  const input = el("input", "input");
  input.type = "number"; input.inputMode = "decimal";
  input.style.maxWidth = "10rem";
  if (q.min != null) input.min = q.min; if (q.max != null) input.max = q.max;
  if (q.step != null) input.step = q.step;
  input.setAttribute("aria-label", q.prompt);
  row.append(input);
  if (q.unit) row.append(el("span", "readout__unit", q.unit));
  field.append(row);
  wrap.append(field);
  const feedback = el("p", "q__hint"); feedback.style.marginTop = "var(--sp-3)"; feedback.hidden = true;
  wrap.append(feedback);

  const ctl = {
    node: wrap, max: q.marks || 1,
    get: () => input.value === "" ? null : Number(input.value),
    set: v => { if (v != null) input.value = v; },
    answered: () => input.value !== "",
    score() { const v = this.get(); return v != null && Math.abs(v - q.answer) <= (q.tolerance || 0) ? this.max : 0; },
    clearMark() { input.removeAttribute("data-mark"); feedback.hidden = true; },
    mark() {
      const ok = this.score() > 0;
      input.style.borderColor = ok ? "var(--positive)" : "var(--negative)";
      feedback.textContent = (ok ? t("correct") : t("answer-was", { answer: q.answer, unit: q.unit || "" })) + (q.explain || "");
      feedback.hidden = false; input.disabled = true;
    },
    lock() { input.disabled = true; }, unlock() { input.disabled = false; },
    onChange(cb) { input.addEventListener("input", cb); },
  };
  return ctl;
}

function makeMatch(q, index) {
  const { wrap } = qShell(q, index);
  const rights = q.pairs.map(p => p.right).concat(q.distractors || []);
  const order = shuffle(rights, seeded((q.id || "m") + "|rights"));
  const table = el("div", "match");
  table.style.display = "grid"; table.style.gap = "var(--sp-3)"; table.style.marginTop = "var(--sp-4)";
  const selects = [];
  const leftOrder = shuffle(q.pairs, seeded((q.id || "m") + "|lefts"));
  leftOrder.forEach(pair => {
    const rowEl = el("div", "match__row");
    rowEl.style.display = "grid";
    rowEl.style.gridTemplateColumns = "minmax(6rem,1fr) minmax(9rem,1.4fr)";
    rowEl.style.gap = "var(--sp-3)"; rowEl.style.alignItems = "center";
    rowEl.dataset.left = pair.left;
    const label = el("span", null, pair.left); label.style.fontWeight = "600";
    const sel = el("select", "select");
    sel.setAttribute("aria-label", t("match-aria", { left: pair.left }));
    sel.append(new Option(t("choose"), ""));
    order.forEach(r => sel.append(new Option(r, r)));
    rowEl.append(label, sel);
    table.append(rowEl);
    selects.push({ sel, correct: pair.right, left: pair.left, rowEl });
  });
  wrap.append(table);
  const feedback = el("p", "q__hint"); feedback.style.marginTop = "var(--sp-3)"; feedback.hidden = true;
  wrap.append(feedback);

  const ctl = {
    node: wrap, max: q.marks || q.pairs.length,
    get: () => selects.map(s => ({ left: s.left, value: s.sel.value })),
    set: v => { (v || []).forEach(item => { const s = selects.find(x => x.left === item.left); if (s) s.sel.value = item.value; }); },
    answered: () => selects.some(s => s.sel.value !== ""),
    score() { const per = this.max / q.pairs.length; return selects.reduce((n, s) => n + (s.sel.value === s.correct ? per : 0), 0); },
    clearMark() { selects.forEach(s => { s.rowEl.style.borderLeft = ""; s.sel.style.borderColor = ""; }); feedback.hidden = true; },
    mark() {
      let right = 0;
      selects.forEach(s => {
        const ok = s.sel.value === s.correct;
        if (ok) right++;
        s.sel.style.borderColor = ok ? "var(--positive)" : "var(--negative)";
        s.rowEl.style.borderLeft = `3px solid ${ok ? "var(--positive)" : "var(--negative)"}`;
        s.rowEl.style.paddingLeft = "var(--sp-3)";
        s.sel.disabled = true;
        if (!ok) { const hint = el("span", "q__hint", `→ ${s.correct}`); hint.style.gridColumn = "2"; s.rowEl.after(hint); }
      });
      feedback.textContent = t("match-of", { right, total: q.pairs.length }) + (q.explain || "");
      feedback.hidden = false;
    },
    lock() { selects.forEach(s => { s.sel.disabled = true; }); },
    unlock() { selects.forEach(s => { s.sel.disabled = false; }); },
    onChange(cb) { selects.forEach(s => s.sel.addEventListener("change", cb)); },
  };
  return ctl;
}

function makeSlider(q, index) {
  const { wrap } = qShell(q, index);
  const field = el("div", "field");
  const readoutRow = el("div", "cluster");
  const read = el("span", "readout");
  const unit = el("span", "readout__unit", q.unit || "");
  read.append(unit);
  const val = document.createTextNode(String(q.default ?? q.min ?? 0));
  read.prepend(val);
  readoutRow.append(read);
  const input = el("input");
  input.type = "range";
  input.min = q.min ?? 0; input.max = q.max ?? 100; input.step = q.step ?? 1;
  input.value = q.default ?? q.min ?? 0;
  input.style.width = "100%"; input.style.accentColor = "var(--accent)";
  input.setAttribute("aria-label", q.prompt);
  input.addEventListener("input", () => { val.textContent = input.value; });
  field.append(readoutRow, input);
  wrap.append(field);
  return {
    node: wrap, max: 0,               // predictions are never scored
    get: () => Number(input.value),
    set: v => { if (v != null) { input.value = v; val.textContent = v; } },
    answered: () => true,
    score: () => 0, mark() {}, clearMark() {}, lock() { input.disabled = true; }, unlock() { input.disabled = false; },
    onChange(cb) { input.addEventListener("input", cb); },
  };
}

function makeQuestion(q, index) {
  switch (q.type) {
    case "mc": return makeMC(q, index, false);
    case "multi": return makeMC(q, index, true);
    case "numeric": return makeNumeric(q, index);
    case "match": return makeMatch(q, index);
    case "slider": return makeSlider(q, index);
    default: { const c = makeMC({ ...q, options: q.options || [] }, index, false); return c; }
  }
}

/* ========================================================================
   THE ENGINE
   ======================================================================== */

/* The base 8-stage sequence (every non-science activity, and every science
   activity built before 2026-09-18 — see the "expanded" sequence below and
   CLAUDE.md §14's amendment history). Never change this array; it is what
   every existing activity that does NOT opt into the expanded sequence
   still runs on, unchanged. */
const BASE_STAGE_IDS = ["orient", "predict", "investigate", "record", "explain", "apply", "check", "evidence"];
/* The expanded 10-stage sequence (agreed 2026-09-18) — real Observation and
   Question stages inserted after Orient, Predict renamed to Hypothesis,
   Investigate renamed to Experiment. Record/Explain/Apply/Check/Evidence
   keep their names ("Record is fine... Explain is fine... Apply is fine" —
   Diego was explicit these should NOT be renamed, only Record gets an
   additional "Results" heading inside its own content). This is opt-in per
   activity via config.question (see hasExpandedMethod below) precisely so
   it can be the standing template for every NEW science simulation without
   silently changing any activity built before this date. */
const EXPANDED_STAGE_IDS = ["orient", "observation", "question", "predict", "investigate", "record", "explain", "apply", "check", "evidence"];
const SCIENCE_STAGE_WORD = { predict: "hypothesis", investigate: "experiment" };

export async function mountActivity({ simulation = {} } = {}) {
  const root = document.getElementById("lab-root");
  if (!root) { console.error("Discovery Lab: no #lab-root on the page."); return; }

  let config;
  try {
    const res = await fetch("./config.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    config = localizeConfig(await res.json(), getLang());
  } catch (e) {
    root.append(el("p", "nav-empty", t("activity-load-error")));
    return;
  }

  /* Marker-only marking specification (markingScheme, rubric levels/source,
     markingInstructions) lives in a SEPARATE file, marking.json, next to
     config.json — never in config.json itself, and never fetched until the
     student actually generates a teacher-facing PDF. This is a client-side
     best-effort separation, not real security: marking.json is still a
     plain static file anyone who knows/guesses the URL can fetch directly at
     any time, since GitHub Pages has no server logic to gate it by
     submission status. See CLAUDE.md Section 5's assessment-security
     amendment for the honest limits of this approach. */
  async function fetchMarking() {
    try {
      const res = await fetch("./marking.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (e) {
      console.error("Discovery Lab: marking.json missing or invalid", e);
      return null;
    }
  }

  /* assessmentMode: "formative" (default — practice, single combined PDF,
     matches every activity's current behaviour) or "assessed" (graded
     work/tests — locks answers on Final Submit, splits the export into a
     student receipt and a teacher-only marking PDF). See CLAUDE.md §5. */
  const assessmentMode = config.assessmentMode === "assessed" ? "assessed" : "formative";
  const isTeacherView = new URLSearchParams(location.search).get("teacher") === "1";

  document.title = `${config.title} — Discovery Lab`;
  if (config.ageBand) document.documentElement.setAttribute("data-age-band", config.ageBand);
  if (config.theme) document.documentElement.setAttribute("data-theme", config.theme);

  /* config.question is the signal an activity opts into the expanded,
     10-stage scientific-method sequence (real Observation + Question
     stages, Predict→Hypothesis, Investigate→Experiment). Activities built
     before 2026-09-18 never set this, so they run the unchanged base
     sequence — this is deliberate: it is how "don't change the ones from
     previous days" is enforced structurally, not just by convention. */
  const hasExpandedMethod = !!config.question;
  const STAGE_IDS = hasExpandedMethod ? EXPANDED_STAGE_IDS : BASE_STAGE_IDS;
  function stageLabel(id) {
    const word = hasExpandedMethod && SCIENCE_STAGE_WORD[id];
    return word ? t(`method.${word}`) : t(`stage.${id}`);
  }
  const STAGES = STAGE_IDS.map(id => [id, stageLabel(id)]);

  const STORE_KEY = `dl-activity:${config.activityId}:${config.version}`;
  const simURL = window.location.href.split("#")[0].split("?")[0];

  /* --- state ------------------------------------------------------------ */
  const fresh = () => ({
    schema: SCHEMA, activityId: config.activityId, version: config.version,
    startedAt: todayISO(), stage: 0,
    predict: null, predictInitial: null, question: null,
    trials: [], simResults: {}, custom: {}, scienceMethod: {},
    evidence: { prediction_recorded_before_testing: false, prediction_revised: false },
    explain: "", apply: "",
    kc: {}, kcMarked: false,
    badges: [], student: "",
    locked: false, submittedAt: null,
  });
  let state = load() || fresh();
  window.__dlTrialCount = (state.trials || []).length;   /* lets the game kit know whether a reading exists yet */
  const AL = config.adaptiveLevels && config.adaptiveLevels.enabled ? config.adaptiveLevels : null;
  const bank = () => config.knowledgeCheckBank || [];
  /* The questions this student actually received: the plain list, or the adaptive plan. */
  const kcList = () => !(AL && bank().length) ? (config.knowledgeCheck || []) : (state.kcPlan || []).map(id => bank().find(b => b.id === id)).filter(Boolean);
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!raw || raw.schema !== SCHEMA) return null;         // discard old schema gracefully
      return raw;
    } catch { return null; }
  }
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {} }, 150);
  }

  /* --- header + rail ---------------------------------------------------- */
  const header = el("header", "nav-title");
  header.append(el("p", "eyebrow", `${config.module || ""}`.trim() || config.course || "Discovery Lab"));
  header.append(el("h1", null, config.title));
  if (config.subtitle) header.append(el("p", "nav-title__blurb", config.subtitle));
  const meta = el("p", "tile__meta");
  meta.textContent = [config.activityId, config.estimatedMinutes ? `~${config.estimatedMinutes} min` : null,
    `v${config.version}`].filter(Boolean).join("  ·  ");
  header.append(meta);
  addAskButton(header, config, "full");
  addTrailerButton(header, config);
  root.append(header);

  const rail = el("nav", "rail"); rail.setAttribute("aria-label", t("activity-progress"));
  const railSteps = STAGES.map(([id, label], i) => {
    const step = el("button", "rail__step");
    step.type = "button";
    step.dataset.stage = id;
    step.setAttribute("aria-label", t("go-to-stage", { label, i: i + 1, n: STAGES.length }));
    const dot = el("span", "rail__dot", String(i + 1));
    const lab = el("span", "rail__label", label);
    step.append(dot, lab);
    step.addEventListener("click", () => goto(i));
    rail.append(step);
    return step;
  });
  root.append(rail);

  const stagesWrap = el("div", "stages");
  root.append(stagesWrap);

  /* --- build stages ----------------------------------------------------- */
  const stageEls = {};
  STAGES.forEach(([id]) => {
    const s = el("section", "stage"); s.id = `stage-${id}`; s.hidden = true;
    s.setAttribute("aria-label", id);
    stagesWrap.append(s);
    stageEls[id] = s;
  });

  const controllers = {};   // question controllers by area

  /* --------- sim API handed to the activity (declared before the stage
     builders run, because buildOrient/buildInvestigate hand it to the sim) -- */
  const sim = {
    config,
    get trials() { return state.trials; },
    get state() { return state.custom; },
    /* Every evidence-writing method below no-ops once state.locked is true —
       the one central enforcement point for "answers become immutable after
       Final Submit" (CLAUDE.md §5/§6) that works for every activity's own
       Investigate code without per-activity changes. */
    recordTrial(row) {
      if (state.locked) return state.trials.length;
      state.trials.push({ ...row });
      save(); refreshRecord();
      window.__dlTrialCount = state.trials.length;
      try { document.dispatchEvent(new CustomEvent("dl-trial", { detail: { n: state.trials.length } })); } catch {}
      return state.trials.length;
    },
    /* Once-per-student firework + pop-up for any unlock moment (levels, badges, bonus games...). */
    unlock(o) { return unlockOnce(o); },
    clearTrials() {
      if (state.locked) return;
      state.trials = []; state.pinned = [];
      save(); refreshRecord();
    },
    /* Full reset of the Investigate stage: trials AND whatever private
       progress an activity has been keeping in sim.state (state.custom) —
       e.g. a matched/labelled-so-far map, a game phase, a turn counter.
       Without clearing state.custom too, a re-mounted activity would still
       "remember" prior progress even though its Record was wiped, which
       reads as broken rather than reset. */
    resetInvestigation() {
      if (state.locked) return;
      state.trials = []; state.pinned = [];
      state.custom = {};
      save(); refreshRecord();
    },
    setResult(k, v) { if (state.locked) return; state.simResults[k] = v; save(); },
    setScienceMethod(k, v) {
      if (state.locked) return;
      if (typeof k === "object" && k !== null) { Object.assign(state.scienceMethod, k); }
      else { state.scienceMethod[k] = v; }
      save();
    },
    mark(k, v = true) { if (state.locked) return; state.evidence[k] = v; save(); },
    saveState() { if (!state.locked) save(); },
    award(id, label) {
      if (state.badges.find(b => b.id === id)) return false;
      state.badges.push({ id, label }); save(); renderBadges();
      toast(t("badge-unlocked", { label }), "correct");
      return true;
    },
    hasBadge(id) { return !!state.badges.find(b => b.id === id); },
    speak, ttsEnabled, speaker: getText => speakerBtn(getText),
    toast,
  };

  const evWraps = []; /* live copies of the Record on Explain/Apply (see evidencePanel) */

  /* "My records" side panel (CLAUDE.md §12.15 extension, built 2026-11-27): the
     student's Record stays one tap away on EVERY stage, so they never leave the
     page they are working on to look something up. Same live, pinnable table. */
  const rl = (en, es) => getLang() === "es" ? es : en;
  const recFab = el("button", "recfab no-print", ""); recFab.type = "button"; recFab.hidden = true; recFab.setAttribute("aria-expanded", "false");
  const recDrawer = el("aside", "recdrawer no-print"); recDrawer.hidden = true; recDrawer.setAttribute("aria-label", rl("My records", "Mis registros"));
  const recHead = el("div", "recdrawer__head"); const recClose = el("button", "btn btn--ghost", rl("Close", "Cerrar")); recClose.type = "button";
  recHead.append(el("strong", null, rl("My records and goals", "Mis registros y metas")), recClose);
  const recNotes = el("div", "recdrawer__notes"); const recBody = el("div", "recdrawer__body"); recBody._open = true; evWraps.push(recBody);
  recDrawer.append(recHead, recNotes, recBody); document.body.append(recFab, recDrawer);
  function setRecDrawer(open) { recDrawer.hidden = !open; recFab.setAttribute("aria-expanded", String(open)); document.body.classList.toggle("recdrawer-open", open); if (open) recClose.focus(); else if (!recFab.hidden) recFab.focus(); }
  recFab.addEventListener("click", () => { updateRecDrawer(); setRecDrawer(recDrawer.hidden); });
  recClose.addEventListener("click", () => setRecDrawer(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !recDrawer.hidden) setRecDrawer(false); });
  function renderRecNotes(id) {
    recNotes.textContent = "";
    const goals = (config.orient || {}).successCriteria || [];
    if (goals.length) {
      const d = el("details", "evpanel card"); d.append(el("summary", "evpanel__sum", rl("What I am aiming for", "A qué apunto")));
      const ul = el("ul"); goals.forEach(g => ul.append(el("li", null, g))); d.append(ul); recNotes.append(d);
    }
    if (id === "apply" && state.explain) {
      const d = el("details", "evpanel card"); d.open = true; d.append(el("summary", "evpanel__sum", rl("My Explain answer", "Mi respuesta de Explicar")));
      d.append(el("p", null, state.explain)); recNotes.append(d);
    }
  }
  function updateRecDrawer() {
    const id = (STAGES[state.stage || 0] || [])[0];
    const hasRec = state.trials.length > 0 && ((config.record || {}).columns || []).length > 0;
    const hasGoals = ((config.orient || {}).successCriteria || []).length > 0;
    const show = (hasRec || hasGoals) && id && id !== "record" && id !== "evidence" && id !== "orient";
    recFab.hidden = !show; recFab.textContent = hasRec ? rl("My records", "Mis registros") + " (" + state.trials.length + ")" : rl("My goals", "Mis metas");
    if (!show && !recDrawer.hidden) setRecDrawer(false);
    renderRecNotes(id);
  }
  buildOrient(stageEls.orient);
  if (hasExpandedMethod) { buildObservation(stageEls.observation); buildQuestion(stageEls.question); }
  buildPredict(stageEls.predict);
  buildInvestigate(stageEls.investigate);
  buildRecord(stageEls.record);
  buildExplain(stageEls.explain);
  buildApply(stageEls.apply);
  buildCheck(stageEls.check);
  buildEvidence(stageEls.evidence);

  /* Visual + interaction lock for a submitted Assessed-Mode attempt. The
     real enforcement is the state.locked guards above (sim.* methods and
     each stage's own onChange/input handlers) — this pass just disables the
     rendered controls so the read-only state is obvious, and never blocks
     the accessibility panel or read-aloud, which live outside these
     sections. */
  if (state.locked) {
    ["predict", "explain", "apply", "check", "investigate"].forEach(id => {
      const s = stageEls[id];
      if (!s) return;
      s.querySelectorAll("input, textarea, select, button").forEach(node => { node.disabled = true; });
      const banner = el("p", "toast toast--info");
      banner.textContent = t("submission-locked", { date: state.submittedAt ? new Date(state.submittedAt).toLocaleString() : "" });
      s.prepend(banner);
    });
  }

  /* --- nav bar ---------------------------------------------------------- */
  const navBar = el("div", "lab-nav no-print");
  const back = el("button", "btn btn--ghost", t("back"));
  const next = el("button", "btn", t("next"));
  const spacer = el("span"); spacer.style.flex = "1";
  navBar.append(back, spacer, next);
  root.append(navBar);
  injectEngineStyles();

  back.addEventListener("click", () => goto(state.stage - 1));
  next.addEventListener("click", () => {
    const gate = gateFor(state.stage);
    if (gate) { toast(gate, "info"); return; }
    goto(state.stage + 1);
  });

  function gateFor(i) {
    const id = STAGES[i][0];
    if (id === "predict" && !controllers.predict?.answered())
      return t("gate.predict");
    if (id === "investigate" && state.trials.length === 0)
      return t("gate.investigate");
    return null;
  }

  function goto(i) {
    i = Math.max(0, Math.min(STAGES.length - 1, i));
    state.stage = i; save();
    STAGES.forEach(([id], idx) => {
      const s = stageEls[id];
      s.hidden = idx !== i;
      if (idx === i) { s.classList.remove("stage__enter"); void s.offsetWidth; s.classList.add("stage__enter"); }
      railSteps[idx].dataset.state = idx < i ? "done" : idx === i ? "current" : "";
      railSteps[idx].querySelector(".rail__dot").textContent = idx < i ? "✓" : String(idx + 1);
    });
    if (STAGES[i][0] === "record") refreshRecord();
    updateRecDrawer();
    if (STAGES[i][0] === "investigate") state._investigateSeen = true;
    back.disabled = i === 0;
    next.style.visibility = i === STAGES.length - 1 ? "hidden" : "";
    stopSpeaking();
    root.scrollIntoView({ behavior: document.documentElement.getAttribute("data-reduced-motion") === "on" ? "auto" : "smooth", block: "start" });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ---------------- stage builders ------------------------------------- */
  function stageHead(host, kicker, title, lede) {
    const h = el("div", "stage__head");
    h.append(el("p", "eyebrow", kicker));
    const titleRow = el("div"); titleRow.style.display = "flex"; titleRow.style.gap = "var(--sp-2)"; titleRow.style.alignItems = "center";
    titleRow.append(el("h2", null, title));
    h.append(titleRow);
    if (lede) { const p = el("p", "nav-title__blurb", lede); if (ttsEnabled) { const row = el("div","cluster"); row.append(speakerBtn(()=>`${title}. ${lede}`), p); h.append(row);} else h.append(p); }
    host.append(h);
    return h;
  }

  function buildOrient(host) {
    const o = config.orient || {};
    stageHead(host, t("mission"), config.title, o.mission);

    /* Scientific-method vocabulary, made visible where it starts: the
       observation that kicks off the enquiry and the question it raises.
       Previously captured only for the evidence PDF (see setScienceMethod)
       and never actually shown to the student — see the method-rail note
       above for why that mattered. */
    if (o.scientificObservation || o.scientificQuestion) {
      const sci = el("div", "card sci-orient");
      if (o.scientificObservation) {
        sci.append(el("p", "eyebrow", t("sci-observation")));
        sci.append(el("p", null, o.scientificObservation));
      }
      if (o.scientificQuestion) {
        sci.append(el("p", "eyebrow", t("sci-question")));
        sci.append(el("p", "sci-orient__question", o.scientificQuestion));
      }
      host.append(sci);
    }

    /* CGA Da Vinci policy: every activity states a clear learning objective and
       visible success criteria up front, and names how it connects to the course.
       See CLAUDE.md Section 13. All three are optional in config but strongly
       expected — the panel simply omits whatever an activity has not supplied. */
    if (o.objective || (o.successCriteria && o.successCriteria.length) || o.courseLink) {
      const brief = el("div", "card lesson-brief");
      if (o.objective) {
        brief.append(el("p", "eyebrow", t("what-learning")));
        brief.append(el("p", "lesson-brief__obj", o.objective));
      }
      if (o.courseLink) {
        const cl = el("p", "lesson-brief__course");
        cl.append(el("span", "lesson-brief__tag", t("course-link")), document.createTextNode(o.courseLink));
        brief.append(cl);
      }
      if (o.successCriteria && o.successCriteria.length) {
        brief.append(el("p", "eyebrow", t("by-the-end")));
        const ul = el("ul", "success-list");
        o.successCriteria.forEach(sc => {
          const li = el("li");
          li.append(el("span", "success-list__tick", "✓"), el("span", null, sc));
          ul.append(li);
        });
        brief.append(ul);
      }
      host.append(brief);
    }

    const grid = el("div", "orient-grid");
    // teaching diagram (custom) on one side, sequenced steps on the other
    const visual = el("div", "orient-visual panel");
    if (simulation.orient) simulation.orient(visual, sim);
    grid.append(visual);

    const side = el("div", "stack");
    if (o.steps?.length) {
      const card = el("div", "card");
      card.append(el("p", "eyebrow", t("how-this-works")));
      const ol = el("ol", "steps-list");
      o.steps.forEach((stp, i) => { const li = el("li"); li.append(el("span", "steps-list__n", String(i + 1)), el("span", null, stp)); ol.append(li); });
      card.append(ol);
      side.append(card);
    }
    if (o.realLife) {
      const rc = el("div", "card real-life");
      rc.append(el("p", "eyebrow", t("real-life")));
      const p = el("p", null, o.realLife);
      if (ttsEnabled) { const row = el("div", "cluster"); row.append(speakerBtn(() => o.realLife), p); rc.append(row); } else rc.append(p);
      side.append(rc);
    }
    grid.append(side);
    host.append(grid);
  }

  /* --- Observation & Question — the two new stages of the expanded
     scientific-method sequence (agreed 2026-09-18), only built when
     hasExpandedMethod is true. Observation is a real activity — the
     simulation supplies its own simulation.observation(host, sim), the
     same optional-hook pattern already used for orient/investigate — never
     a wall of text; Question asks the student to actually identify the
     scientific question this investigation answers, not just read it. --- */
  function buildObservation(host) {
    const o = config.observation || {};
    stageHead(host, stageLabel("observation"), o.title || t("observation.title"), o.lede || t("observation.lede"));
    /* A dedicated sub-container, never the raw host — simulation.observation
       (like simulation.investigate's simHost) owns and clears ITS OWN
       element; handing it the same host stageHead just wrote into would let
       its own `host.innerHTML = ""` wipe the kicker/title/lede too. */
    const obsHost = el("div", "sim-host");
    host.append(obsHost);
    if (simulation.observation) {
      simulation.observation(obsHost, sim);
    } else {
      obsHost.append(el("p", "nav-empty", t("observation.no-activity")));
    }
  }

  function buildQuestion(host) {
    const q = config.question || {};
    stageHead(host, stageLabel("question"), q.title || t("question.title"), q.lede || t("question.lede"));
    const ctl = makeQuestion({ ...q, id: "question" }, 0);
    controllers.question = ctl;
    if (state.question != null) ctl.set(state.question);
    ctl.onChange(() => { state.question = ctl.get(); save(); });
    host.append(ctl.node);
    const note = el("p", "q__hint"); note.style.marginTop = "var(--sp-4)";
    note.textContent = t("question.note");
    host.append(note);
  }

  function buildPredict(host) {
    const p = config.predict || {};
    stageHead(host, stageLabel("predict"), t("before-touch"), p.lede || (hasExpandedMethod ? t("hypothesis.lede") : t("predict.lede")));
    const ctl = makeQuestion({ ...p, id: "predict" }, 0);
    controllers.predict = ctl;
    if (state.predict != null) ctl.set(state.predict);
    ctl.onChange(() => {
      if (state.locked) return;
      state.predict = ctl.get();
      if (state.predictInitial == null && ctl.answered()) {
        state.predictInitial = JSON.stringify(state.predict);
        if (!state._investigateSeen) state.evidence.prediction_recorded_before_testing = true;
      }
      if (state._investigateSeen && state.predictInitial != null && JSON.stringify(state.predict) !== state.predictInitial)
        state.evidence.prediction_revised = true;
      save();
    });
    host.append(ctl.node);
    const note = el("p", "q__hint"); note.style.marginTop = "var(--sp-4)";
    note.textContent = hasExpandedMethod ? t("hypothesis.note") : t("predict.note");
    host.append(note);
  }

  function buildInvestigate(host) {
    stageHead(host, stageLabel("investigate"), config.investigate?.title || t("laboratory"), config.investigate?.lede);
    const badgeShelf = el("div", "badge-shelf"); badgeShelf.id = "badge-shelf";
    host.append(badgeShelf);
    renderBadges();
    const simHost = el("div", "sim-host");
    if (simulation.investigate) {
      /* Every simulation gets a reset — a student should always be able to
         start the investigation over, whatever the mechanic. Re-invoking
         investigate() on a freshly emptied host is the same idempotent
         mount every activity already performs (they all clear their own
         host.innerHTML first), so this needs no per-activity opt-in. */
      const resetRow = el("div", "cluster");
      resetRow.style.justifyContent = "flex-end";
      resetRow.style.marginBottom = "var(--sp-2)";
      const resetBtn = el("button", "btn btn--signal");
      resetBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>' + t("reset-investigation").replace(/^↺\s*/, "");
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => {
        if (!window.confirm(t("reset-investigation-confirm"))) return;
        sim.resetInvestigation();
        simHost.innerHTML = "";
        simulation.investigate(simHost, sim);
        toast(t("reset-investigation-done"), "info");
      });
      resetRow.append(resetBtn);
      host.append(resetRow, simHost);
      simulation.investigate(simHost, sim);
    } else {
      host.append(simHost);
      simHost.append(el("p", "nav-empty", t("sim-not-wired")));
    }
  }

  function buildRecord(host) {
    const r = config.record || {};
    stageHead(host, stageLabel("record"), t("investigation-record"), r.intro || t("record.intro"));
    const scroll = el("div", "table-scroll");
    const table = el("table", "data-table"); table.id = "record-table";
    scroll.append(table);
    host.append(scroll);
    const empty = el("p", "nav-empty"); empty.id = "record-empty";
    empty.textContent = r.emptyText || t("record.empty");
    host.append(empty);
  }

  function refreshRecord() {
    const r = config.record || {}; const cols = r.columns || [];
    const table = document.getElementById("record-table");
    const empty = document.getElementById("record-empty");
    if (!table) return;
    table.textContent = "";
    if (!state.trials.length) { empty.hidden = false; table.hidden = true; evWraps.forEach(fillEvidencePanel); updateRecDrawer(); return; }
    empty.hidden = true; table.hidden = false;
    const thead = el("thead"); const htr = el("tr");
    htr.append(el("th", null, "#"));
    cols.forEach(c => htr.append(el("th", null, c.unit ? `${c.label} (${c.unit})` : c.label)));
    thead.append(htr); table.append(thead);
    const tb = el("tbody");
    state.trials.forEach((row, i) => {
      const tr = el("tr");
      tr.append(el("td", null, String(i + 1)));
      cols.forEach(c => tr.append(el("td", null, row[c.key] == null ? "—" : String(row[c.key]))));
      tb.append(tr);
    });
    table.append(tb);
    evWraps.forEach(fillEvidencePanel); updateRecDrawer();
  }

  /* Read-only copy of the Investigation Record shown on Explain/Apply so the
     student never flips back (CLAUDE.md §12.15). Rows can be pinned ("Use as
     evidence"); once any are pinned only those show, with a toggle for all. */
  function evidencePanel(host) {
    const wrap = el("div", "evpanel-wrap"); host.append(wrap);
    wrap._showAll = null; wrap._open = true; evWraps.push(wrap);
    fillEvidencePanel(wrap);
  }
  /* Redrawn every time the trial log changes, so a student who does the
     activity in one sitting (no trials when the page loaded) still sees their
     records on Explain/Apply. Open/closed and "show all" are remembered. */
  function fillEvidencePanel(wrap) {
    const cols = (config.record || {}).columns || [];
    wrap.textContent = "";
    if (!state.trials.length || !cols.length) return;
    state.pinned = (state.pinned || []).filter(i => i < state.trials.length);
    if (wrap._showAll === null || !state.pinned.length) wrap._showAll = !state.pinned.length;
    const det = el("details", "evpanel card"); det.open = wrap._open;
    det.addEventListener("toggle", () => { wrap._open = det.open; });
    det.append(el("summary", "evpanel__sum", t("evpanel.title")));
    det.append(el("p", "evpanel__hint", t("evpanel.hint")));
    const bar = el("div", "cluster no-print");
    const tog = el("button", "btn btn--ghost", ""); tog.type = "button";
    bar.append(tog);
    const scroll = el("div", "table-scroll");
    const table = el("table", "data-table");
    scroll.append(table); det.append(bar, scroll); wrap.append(det);
    function draw() {
      table.textContent = "";
      const htr = el("tr"); htr.append(el("th", null, "#"));
      cols.forEach(c => htr.append(el("th", null, c.unit ? `${c.label} (${c.unit})` : c.label)));
      htr.append(el("th", null, t("evpanel.use")));
      const th = el("thead"); th.append(htr); table.append(th);
      const tb = el("tbody");
      state.trials.forEach((row, i) => {
        const pinned = state.pinned.includes(i);
        if (!wrap._showAll && !pinned) return;
        const tr = el("tr"); if (pinned) tr.className = "evpanel__row--on";
        tr.append(el("td", null, String(i + 1)));
        cols.forEach(c => tr.append(el("td", null, row[c.key] == null ? "—" : String(row[c.key]))));
        const td = el("td"); const b = el("button", "btn btn--ghost", pinned ? t("evpanel.pinned") : t("evpanel.pin"));
        b.type = "button"; b.setAttribute("aria-pressed", String(pinned));
        b.setAttribute("aria-label", t("evpanel.aria", { n: i + 1 }));
        b.disabled = !!state.locked;
        b.addEventListener("click", () => {
          const k = state.pinned.indexOf(i);
          if (k >= 0) state.pinned.splice(k, 1); else state.pinned.push(i);
          if (!state.pinned.length) wrap._showAll = true;
          save(); evWraps.forEach(fillEvidencePanel);
        });
        td.append(b); tr.append(td); tb.append(tr);
      });
      table.append(tb);
      tog.hidden = !state.pinned.length;
      tog.textContent = wrap._showAll ? t("evpanel.only", { n: state.pinned.length }) : t("evpanel.all");
    }
    tog.addEventListener("click", () => { wrap._showAll = !wrap._showAll; draw(); });
    draw();
  }

  function buildWritten(host, cfg, key, kicker, title) {
    stageHead(host, kicker, title, cfg.lede);
    evidencePanel(host);
    const ctl = qShell({ ...cfg, id: key, marks: cfg.maxMarks }, 0);
    host.append(ctl.wrap);
    const field = el("div", "field");
    const ta = el("textarea", "textarea");
    ta.setAttribute("aria-label", cfg.prompt);
    ta.value = state[key] || "";
    ta.placeholder = cfg.placeholder || t("answer-placeholder");
    const counter = el("p", "counter");
    const min = cfg.minChars || 0;
    const upd = () => { const n = ta.value.trim().length; counter.textContent = min ? t("chars.aim", { n, min }) : t("chars", { n }); counter.style.color = min && n < min ? "var(--caution)" : "var(--ink-3)"; };
    ta.addEventListener("input", () => { if (state.locked) return; state[key] = ta.value; save(); upd(); });
    if (state.locked) ta.readOnly = true;
    upd();
    field.append(ta, counter);
    ctl.wrap.append(field);
    if (cfg.frame) { const fr = el("p", "q__hint"); fr.textContent = cfg.frame; fr.style.marginTop = "var(--sp-2)"; ctl.wrap.append(fr); }
    /* skillFocus: a short, safe, non-answer-revealing statement of the broad
       skill being assessed ("Use evidence from your investigation and
       explain your reasoning clearly.") — never the analytic mark scheme,
       which lives only in marking.json. See CLAUDE.md §5. */
    if (cfg.skillFocus) {
      const sk = el("p", "q__hint"); sk.style.marginTop = "var(--sp-2)"; sk.style.fontStyle = "italic";
      sk.textContent = t("skill-focus", { text: cfg.skillFocus });
      ctl.wrap.append(sk);
    }
  }
  function buildExplain(host) { buildWritten(host, config.explain || {}, "explain", stageLabel("explain"), t("explain.title")); }
  function buildApply(host)   { buildWritten(host, config.apply   || {}, "apply",   stageLabel("apply"),   t("apply.title")); }

  function buildCheck(host) {
    stageHead(host, t("knowledge-check"), t("show-what-know"), t("check.lede"));
    const list = el("div", "stack"); list.style.setProperty("--flow", "var(--sp-5)");
    controllers.kc = [];
    const addQuestion = (q, i) => {
      const ctl = makeQuestion(q, i);
      controllers.kc.push({ ctl, q });
      if (state.kc[q.id] != null) ctl.set(state.kc[q.id]);
      ctl.onChange(() => { if (state.locked) return; state.kc[q.id] = ctl.get(); save(); });
      list.append(ctl.node);
      return ctl;
    };
    const adaptive = !!(AL && bank().length);
    if (!adaptive) (config.knowledgeCheck || []).forEach(addQuestion);
    if (adaptive) host.append(adaptiveHeader(host, list));
    host.append(list);

    function mountBar() {
    const bar = el("div", "cluster no-print"); bar.style.marginTop = "var(--sp-5)";
    const checkBtn = el("button", "btn", t("check-answers"));
    const result = el("div"); result.id = "kc-result";
    bar.append(checkBtn);
    host.append(bar, result);

    /* Opt-in (config.checkRetries): a wrong answer gets its clue (q.retry) and can be tried
       again; the mark is the FIRST attempt, and both attempts are printed in the PDF. */
    const es = () => getLang() === "es";
    function retryPending() {
      if (!config.checkRetries || state.locked) return false;
      const todo = controllers.kc.filter(({ ctl }) => !ctl.answered());
      if (todo.length) { result.textContent = es() ? "Responde todas las preguntas antes de comprobar." : "Answer every question before checking."; return true; }
      if (!state.kcFirst) { state.kcFirst = {}; controllers.kc.forEach(({ ctl, q }) => { state.kcFirst[q.id] = { answer: ctl.get(), score: ctl.score() }; }); save(); }
      let right = 0;
      controllers.kc.forEach(({ ctl, q }) => {
        const ok = ctl.score() >= ctl.max; if (ok) right++;
        let tip = ctl.node.querySelector(".q__retry");
        if (!tip) { tip = el("p", "q__hint q__retry"); ctl.node.append(tip); }
        tip.textContent = ok ? "\u2713 " + (es() ? "Correcto." : "Correct.") : "\u21bb " + (q.retry || (es() ? "Todav\u00eda no. Int\u00e9ntalo otra vez." : "Not yet. Try again."));
      });
      if (right === controllers.kc.length) return false;
      result.textContent = `${right} / ${controllers.kc.length} ` + (es() ? "correctas. Lee las pistas y prueba otra vez." : "correct. Read the clues and try again.");
      return true;
    }
    function doMark() {
      if (retryPending()) return;
      let got = 0, max = 0;
      controllers.kc.forEach(({ ctl, q }) => { ctl.mark(); const first = config.checkRetries && state.kcFirst && state.kcFirst[q.id]; got += first ? first.score : ctl.score(); max += ctl.max; });
      state.kcMarked = true; state.kcScore = { got: round1(got), max }; save();
      renderKCResult(result, round1(got), max);
      checkBtn.textContent = t("answers-checked"); checkBtn.disabled = true;
      unlockOnce({ key: "evidence", title: t("unlock.evidence.title"), sub: t("unlock.evidence.sub"), go: t("unlock.evidence.go"), onGo: () => goto(STAGES.length - 1) });
    }
    checkBtn.addEventListener("click", doMark);
    if (state.kcMarked) {
      controllers.kc.forEach(({ ctl }) => ctl.mark());
      renderKCResult(result, state.kcScore.got, state.kcScore.max);
      checkBtn.textContent = t("answers-checked"); checkBtn.disabled = true;
    }
    }
    if (adaptive) adaptiveFlow(host, list, addQuestion, mountBar); else mountBar();
  }

  /* ---------------- Adaptive Levels (CLAUDE.md section 21.1) ----------------
     config.adaptiveLevels = { enabled, startLevel (3), openingSlots (2), names:{en:[5],es:[5]} }
     config.knowledgeCheckBank = [ { id, slot, level 1-5, ...normal question fields } ]
     One question per slot is served; the level moves one step at a time from the last two
     signals (question/hypothesis answers that carry an `answer`, then each quiz answer).
     Opening slots are served at the start level to everyone. The level is recorded beside the
     grade and never subtracted from it: every level is out of 100%. ?level=1..5 is a teacher
     override; in practice (formative) mode the student may pick a level or leave it on Auto. */
  function levelNames() {
    const lang = getLang() === "es" ? "es" : "en";
    const d = { en: ["Explorer", "Navigator", "Pathfinder", "Trailblazer", "Pioneer"], es: ["Explorador", "Navegante", "Buscador", "Pionero", "Vanguardia"] };
    const n = (AL && AL.names && (AL.names[lang] || AL.names.en)) || d[lang];
    return n.length >= 5 ? n : d[lang];
  }
  function slotOrder() { return [...new Set(bank().map(b => b.slot))]; }
  function pickFor(slot, level) {
    const items = bank().filter(b => b.slot === slot);
    let best = null, bd = 99;
    items.forEach(b => { const d = b.level ? Math.abs(b.level - level) + (b.level > level ? 0.1 : 0) : 0; if (d < bd) { bd = d; best = b; } });
    return best;
  }
  function urlLevel() { const m = /[?&]level=([1-5])\b/.exec(location.search); return m ? +m[1] : 0; }
  function sameAnswer(a, b) { return JSON.stringify(Array.isArray(a) ? [...a].sort() : a) === JSON.stringify(Array.isArray(b) ? [...b].sort() : b); }
  function ensureAdaptiveState() {
    if (state.kcPlan) return;
    state.kcPlan = []; state.levelPath = []; state.signals = [];
    const fixed = urlLevel();
    state.levelFixed = !!fixed; state.levelSource = fixed ? "teacher" : "adaptive";
    state.level = fixed || AL.startLevel || 3;
    if (!fixed) {
      [["question", config.question, state.question], ["hypothesis", config.predict, state.predict]].forEach(([src, cfg, val]) => {
        if (cfg && cfg.answer != null && val != null) recordSignal(sameAnswer(val, cfg.answer), src);
      });
    }
    save();
  }
  function recordSignal(correct, src) {
    if (state.levelFixed) return;
    state.signals.push(!!correct);
    const last = state.signals.slice(-2);
    let move = 0;
    if (last.length === 2 && last.every(Boolean)) move = 1; else if (last.length === 2 && last.every(x => !x)) move = -1;
    state.level = Math.max(1, Math.min(5, state.level + move));
    state.levelPath.push({ src, correct: !!correct, level: state.level });
  }
  function adaptiveHeader(host, list) {
    ensureAdaptiveState();
    const wrap = el("div", "cluster no-print"); wrap.style.marginBottom = "var(--sp-4)";
    const chip = el("span", "score-chip"); chip.id = "lvl-chip";
    const paint = () => { chip.textContent = (getLang() === "es" ? "Tu nivel: " : "Your level: ") + levelNames()[state.level - 1]; };
    paint(); state.paintLevel = paint;
    wrap.append(chip);
    if (!AL.assessed && config.assessmentMode !== "assessed" && !state.locked && !urlLevel()) {
      const sel = el("select", "input"); sel.style.maxWidth = "14rem";
      sel.setAttribute("aria-label", getLang() === "es" ? "Elige tu nivel" : "Choose your level");
      const names = levelNames();
      [["auto", getLang() === "es" ? "Automático (recomendado)" : "Automatic (recommended)"], ...names.map((n, i) => [String(i + 1), n])].forEach(([v, l]) => { const o = el("option", null, l); o.value = v; sel.append(o); });
      sel.value = state.levelSource === "self" ? String(state.level) : "auto";
      sel.addEventListener("change", () => {
        if (Object.keys(state.kc).length) { sel.value = state.levelSource === "self" ? String(state.level) : "auto"; toast(getLang() === "es" ? "Ya empezaste: termina esta ronda para cambiar de nivel." : "You have already started: finish this round to change level.", "info"); return; }
        state.kcPlan = null; state.kcMarked = false; ensureAdaptiveState();
        if (sel.value !== "auto") { state.levelFixed = true; state.levelSource = "self"; state.level = +sel.value; state.levelPath = [{ src: "self-chosen", correct: null, level: state.level }]; }
        /* write now: the delayed save() would be lost by the reload */
        clearTimeout(saveTimer);
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
        location.reload();
      });
      wrap.append(sel);
    }
    return wrap;
  }
  function adaptiveFlow(host, list, addQuestion, mountBar) {
    const slots = slotOrder(), opening = AL.openingSlots == null ? 2 : AL.openingSlots;
    const names = () => levelNames()[state.level - 1];
    function showPlanned() {
      state.kcPlan.forEach((id, i) => {
        const q = bank().find(b => b.id === id); if (!q) return;
        const ctl = addQuestion(q, i);
        if (i < state.kcPlan.length - 1) ctl.lock();
      });
    }
    function addNext() {
      const i = state.kcPlan.length, slot = slots[i];
      /* everyone opens at the start level, unless a level was chosen (teacher ?level= or the student's own pick) */
      const q = pickFor(slot, i < opening && !state.levelFixed ? (AL.startLevel || 3) : state.level);
      state.kcPlan.push(q.id); save();
      return addQuestion(q, i);
    }
    if (!state.kcPlan.length) addNext(); else showPlanned();
    const done = () => state.kcPlan.length >= slots.length;
    const nextBar = el("div", "cluster no-print"); nextBar.style.marginTop = "var(--sp-4)";
    const nextBtn = el("button", "btn", getLang() === "es" ? "Siguiente pregunta" : "Next question");
    nextBar.append(nextBtn);
    function refresh() {
      const cur = controllers.kc[controllers.kc.length - 1];
      nextBtn.disabled = !cur || !cur.ctl.answered();
      if (done() && !state.kcMarked) { nextBar.remove(); }
    }
    controllers.kc.forEach(k => k.ctl.onChange(refresh));
    nextBtn.addEventListener("click", () => {
      const cur = controllers.kc[controllers.kc.length - 1];
      if (!cur.ctl.answered()) return;
      cur.ctl.lock();
      recordSignal(cur.ctl.score() > 0, "quiz");
      save();
      if (state.paintLevel) state.paintLevel();
      const ctl = addNext(); ctl.onChange(refresh);
      if (done()) { nextBar.remove(); mountBar(); } else refresh();
    });
    if (done()) { mountBar(); } else { host.append(nextBar); refresh(); }
    if (state.kcMarked) { nextBar.remove(); }
    void names;
  }

  function renderKCResult(host, got, max) {
    host.textContent = "";
    const pct = Math.round((got / max) * 100);
    const card = el("div", "toast toast--info anim-pop"); card.style.marginTop = "var(--sp-4)";
    const chip = el("span", "score-chip"); chip.append(document.createTextNode(`${got}`), el("span", "readout__unit", `/ ${max}`));
    const msg = el("span", null, pct >= 80 ? t("kc.excellent") : pct >= 50 ? t("kc.good") : t("kc.review"));
    card.append(chip, msg);
    host.append(card);
  }

  function buildEvidence(host) {
    stageHead(host, t("generate-evidence"), t("finish-hand-in"), t("evidence.lede"));

    // Visible rubric — criteria and weights only. No answer keys, no expected points.
    const rb = config.rubric || {}; const crit = rb.criteria || [];
    const total = crit.reduce((n, c) => n + (c.max || 0), 0);
    const rubricCard = el("div", "card");
    rubricCard.append(el("p", "eyebrow", t("how-marked")));
    if (rb.note) rubricCard.append(el("p", "q__hint", rb.note));
    const scroll = el("div", "table-scroll");
    const rtable = el("table", "rubric");
    const thead = el("thead"); const htr = el("tr");
    [t("criterion"), t("what-good-shows"), t("marks-col")].forEach(h => htr.append(el("th", null, h)));
    thead.append(htr); rtable.append(thead);
    const tb = el("tbody");
    /* Student-safe rubric only: label, max marks, and studentHint — a short,
       generic statement of the skill assessed (e.g. "Use evidence clearly
       from your own investigation"). Deliberately NEVER renders `levels` or
       `source`, even if a config accidentally carries them — those are
       content-specific/structural marking data and belong only in
       marking.json, read only when building the teacher PDF. See CLAUDE.md
       §5's assessment-security amendment. */
    crit.forEach(c => {
      const tr = el("tr");
      tr.append(el("td", null, c.label + (c.auto ? t("auto") : "")));
      const descCell = el("td");
      descCell.append(document.createTextNode(c.studentHint || c.descriptor || ""));
      tr.append(descCell);
      tr.append(el("td", null, `${c.max}  (${Math.round((c.max / total) * 100)}%)`));
      tb.append(tr);
    });
    const trTot = el("tr");
    const tdTot = el("td", null, t("total")); tdTot.style.fontWeight = "700"; tdTot.colSpan = 2;
    const tdTotN = el("td", null, `${total}  (100%)`); tdTotN.style.fontWeight = "700";
    trTot.append(tdTot, tdTotN); tb.append(trTot);
    rtable.append(tb); scroll.append(rtable); rubricCard.append(scroll);
    rubricCard.append(el("p", "q__hint", t("grade-note", { total })));
    host.append(rubricCard);

    // Name + generate
    const gen = el("div", "card"); gen.style.marginTop = "var(--sp-5)";
    const field = el("div", "field");
    field.append(Object.assign(el("label", "field__label", t("your-name")), { htmlFor: "student-name" }));
    const nameInput = el("input", "input"); nameInput.id = "student-name"; nameInput.autocomplete = "off";
    nameInput.placeholder = t("name-placeholder"); nameInput.value = state.student || "";
    nameInput.disabled = state.locked;
    nameInput.addEventListener("input", () => { if (state.locked) return; state.student = nameInput.value; save(); });
    field.append(nameInput);
    gen.append(field);

    const status = el("div"); status.id = "gen-status";

    if (assessmentMode === "formative") {
      /* Formative Mode (default — practice work): unchanged single-PDF
         flow. The one combined PDF (student answers + full marking
         specification) is generated only when the student is done and
         clicks Generate — it is still the single document a tutor relies
         on, per this project's real 1:1-tutoring workflow, so it is not
         split or gated here. What HAS changed is that the marking
         specification itself now lives in marking.json, fetched only at
         this point, and the on-page rubric above never showed it anyway. */
      const upload = el("p", "toast toast--info"); upload.style.marginTop = "var(--sp-4)";
      upload.append(el("strong", null, t("upload-important")), document.createTextNode(t("upload-note")));
      gen.append(upload);

      const btnRow = el("div", "cluster no-print"); btnRow.style.marginTop = "var(--sp-4)";
      const genBtn = el("button", "btn btn--lg btn--signal", t("generate-evidence"));
      btnRow.append(genBtn);
      gen.append(btnRow, status);

      genBtn.addEventListener("click", async () => {
        if (!state.student.trim()) { toast(t("type-name-first"), "info"); nameInput.focus(); return; }
        if (!state.kcMarked) { toast(t("check-first"), "info"); return; }
        genBtn.disabled = true; genBtn.textContent = t("building-files");
        try {
          await generateTeacherPDF(status);
          genBtn.textContent = t("generate-again");
          genBtn.disabled = false;
        } catch (e) {
          console.error(e);
          toast(t("pdf-error"), "info");
          genBtn.disabled = false; genBtn.textContent = t("generate-evidence");
        }
      });

      const clearRow = el("div", "cluster no-print"); clearRow.style.marginTop = "var(--sp-6)";
      const clearBtn = el("button", "btn btn--ghost", t("clear-work"));
      clearBtn.addEventListener("click", () => {
        if (confirm(t("clear-confirm"))) {
          try { localStorage.removeItem(STORE_KEY); } catch {}
          state = fresh(); location.reload();
        }
      });
      clearRow.append(clearBtn);
      gen.append(clearRow);
    } else {
      /* Assessed Mode: Final Submit locks the attempt and produces ONLY a
         student submission receipt (their own answers/evidence + a
         confirmation + timestamp — no marking scheme, no rubric levels, no
         mark-source mapping). The full teacher marking PDF is a SEPARATE,
         not-automatically-offered action, reachable only via ?teacher=1 on
         the URL — a convenience gate for the teacher's own use during a 1:1
         session, never real security (marking.json is still a fetchable
         static file). See CLAUDE.md §5. */
      if (!state.locked) {
        const warn = el("p", "toast toast--info"); warn.style.marginTop = "var(--sp-4)";
        warn.append(el("strong", null, t("assessed.lock-warning-title")), document.createTextNode(t("assessed.lock-warning-body")));
        gen.append(warn);

        const btnRow = el("div", "cluster no-print"); btnRow.style.marginTop = "var(--sp-4)";
        const submitBtn = el("button", "btn btn--lg btn--signal", t("assessed.final-submit"));
        btnRow.append(submitBtn);
        gen.append(btnRow, status);

        submitBtn.addEventListener("click", async () => {
          if (!state.student.trim()) { toast(t("type-name-first"), "info"); nameInput.focus(); return; }
          if (!state.kcMarked) { toast(t("check-first"), "info"); return; }
          if (!confirm(t("assessed.confirm-submit"))) return;
          submitBtn.disabled = true; submitBtn.textContent = t("building-files");
          try {
            state.locked = true; state.submittedAt = new Date().toISOString(); save();
            await generateStudentReceipt(status);
            toast(t("assessed.submitted-toast"), "correct");
            setTimeout(() => location.reload(), 1400);
          } catch (e) {
            console.error(e);
            state.locked = false; state.submittedAt = null; save();
            toast(t("pdf-error"), "info");
            submitBtn.disabled = false; submitBtn.textContent = t("assessed.final-submit");
          }
        });
      } else {
        const submitted = el("p", "toast toast--correct"); submitted.style.marginTop = "var(--sp-4)";
        submitted.textContent = t("assessed.submitted-on", { date: state.submittedAt ? new Date(state.submittedAt).toLocaleString() : "" });
        gen.append(submitted);

        const btnRow = el("div", "cluster no-print"); btnRow.style.marginTop = "var(--sp-4)";
        const receiptBtn = el("button", "btn btn--lg", t("assessed.download-receipt-again"));
        btnRow.append(receiptBtn);
        gen.append(btnRow, status);
        receiptBtn.addEventListener("click", async () => {
          receiptBtn.disabled = true; receiptBtn.textContent = t("building-files");
          try { await generateStudentReceipt(status); } catch (e) { console.error(e); toast(t("pdf-error"), "info"); }
          receiptBtn.disabled = false; receiptBtn.textContent = t("assessed.download-receipt-again");
        });

        if (isTeacherView) {
          const teacherCard = el("div", "card"); teacherCard.style.marginTop = "var(--sp-5)";
          teacherCard.style.border = "2px solid var(--signal)";
          teacherCard.append(el("p", "eyebrow", t("assessed.teacher-only")));
          teacherCard.append(el("p", "q__hint", t("assessed.teacher-note")));
          const teacherBtn = el("button", "btn btn--lg", t("assessed.teacher-generate"));
          teacherBtn.style.marginTop = "var(--sp-3)";
          teacherCard.append(teacherBtn);
          const teacherStatus = el("div"); teacherCard.append(teacherStatus);
          teacherBtn.addEventListener("click", async () => {
            teacherBtn.disabled = true; teacherBtn.textContent = t("building-files");
            try { await generateTeacherPDF(teacherStatus); } catch (e) { console.error(e); toast(t("pdf-error"), "info"); }
            teacherBtn.disabled = false; teacherBtn.textContent = t("assessed.teacher-generate");
          });
          host.append(teacherCard);
        }
      }
    }

    host.append(gen);
  }

  /* --------- evidence payload + export --------------------------------- */
  /* marking: the fetched marking.json (or null for the student receipt,
     which must never carry markingScheme/levels/source — see CLAUDE.md §5). */
  function buildPayload(marking) {
    const completed = todayISO();
    const autoScore = state.kcScore ? state.kcScore.got : 0;
    const autoMax = state.kcScore ? state.kcScore.max : kcList().reduce((n, q) => n + (q.marks || 1), 0);

    /* readable answers for the PDF: option ids (a, b, c...) -> the option text the student saw */
    const optLabel = (q, v) => {
      if (!q || !Array.isArray(q.options) || v == null) return v;
      const m = id => { const o = q.options.find(x => x.id === id); return o ? o.label : id; };
      return Array.isArray(v) ? v.map(m) : (typeof v === "string" ? m(v) : v);
    };
    const autoMarked = kcList().map(q => {
      const ctl = controllers.kc.find(k => k.q.id === q.id)?.ctl;
      const ans = state.kc[q.id];
      return {
        id: q.id, question: q.prompt, type: q.type, level: q.level || null,
        student_answer: ans, student_answer_text: (q.type === "mc" || q.type === "multi") ? optLabel(q, ans) : ans, correct_answer: q.answer,
        marks_available: q.marks || 1,
        marks_awarded: config.checkRetries && state.kcFirst && state.kcFirst[q.id] ? round1(state.kcFirst[q.id].score) : ctl ? round1(ctl.score()) : 0,
        first_attempt_text: config.checkRetries && state.kcFirst && state.kcFirst[q.id] ? optLabel(q, state.kcFirst[q.id].answer) : null,
      };
    });

    const predictCfg = config.predict || {};
    const prediction = {
      question: predictCfg.prompt,
      student_prediction: state.predict, student_prediction_text: optLabel(config.predict, state.predict),
      recorded_before_testing: !!state.evidence.prediction_recorded_before_testing,
      revised_after_testing: !!state.evidence.prediction_revised,
    };

    const constructed = [
      wrapConstructed(config.explain, state.explain, marking && marking.explain),
      wrapConstructed(config.apply, state.apply, marking && marking.apply),
    ].filter(Boolean);

    const rb = config.rubric || {}; const crit = (rb.criteria || []);
    const markingCrit = (marking && marking.rubric && marking.rubric.criteria) || [];
    const rubricOut = {};
    crit.forEach(c => {
      const mc = markingCrit.find(m => m.key === c.key) || {};
      rubricOut[c.key] = {
        max: c.max, auto: !!c.auto, awarded: c.auto ? autoScore : null,
        descriptor: c.descriptor || null,
        // levels/source are marker-only — present only when `marking` (marking.json) was supplied,
        // i.e. never on the student receipt. Never sourced from `config` (config.json is public).
        levels: mc.levels || null,
        source: mc.source || null,
      };
    });
    const rubricTotal = crit.reduce((n, c) => n + (c.max || 0), 0);
    const autoPct = autoMax ? Math.round((autoScore / autoMax) * 100) : 0;

    const core = {
      activity_id: config.activityId, activity_version: config.version, differentiated: !!AL,
      adaptive_levels: AL ? { final_level: state.level, final_name: levelNames()[(state.level || 3) - 1], source: state.levelSource || "adaptive", path: state.levelPath || [] } : null,
      student: state.student.trim(), course: config.course, pathway: config.pathway,
      module: config.module, activity_name: config.title,
      simulation_url: simURL,
      assessment_mode: assessmentMode,
      locked: !!state.locked,
      submitted_at: state.submittedAt || null,
      learning_objective: (config.orient && config.orient.objective) || null,
      success_criteria: (config.orient && config.orient.successCriteria) || [],
      learning_focus: config.learningFocus || null,
      started: state.startedAt, completed,
      record_columns: (config.record && config.record.columns) || [],
      simulation_results: { trials_run: state.trials.length, ...state.simResults, trials: state.trials },
      interaction_evidence: {
        trials_run: state.trials.length,
        ...state.evidence,
        badges_earned: state.badges,
      },
      prediction,
      scientific_method: {
        observation: null, question: null, hypothesis: null, variables: null,
        results: null, analysis: null, conclusion: null, reflection: null,
        ...state.scienceMethod,
      },
      auto_marked: autoMarked,
      auto_marked_score: `${autoScore}/${autoMax}`,
      auto_marked_percent: autoPct,
      constructed_responses: constructed,
      rubric: { ...rubricOut, total_marks: rubricTotal, grade_is: "marks ÷ total × 100 = percentage" },
      marking_instructions: (marking && marking.markingInstructions) || null,
      is_marker_copy: !!marking,
    };
    const sum = checksum({ ...core, checksum: undefined });
    return { ...core, integrity_checksum: sum, integrity_note: t("pdf.integrity-note") };
  }
  /* markingCfg: the fetched marking.json's entry for this question (e.g.
     marking.explain) — null on the student receipt, where marking_scheme
     must never be populated. */
  function wrapConstructed(cfg, answer, markingCfg) {
    if (!cfg) return null;
    const scheme = (markingCfg && markingCfg.markingScheme) || null;
    const maxMarks = cfg.maxMarks || (scheme ? scheme.reduce((n, pt) => n + (pt.marks || 0), 0) : 3);
    return {
      question: cfg.prompt, response: (answer || "").trim(),
      marking_context: { max_marks: maxMarks, marking_scheme: scheme },
    };
  }

  /* Teacher/marker PDF — the complete document (student evidence + full
     analytic marking scheme + rubric levels/source). In Formative Mode this
     is the ONE PDF a student generates and hands in (unchanged real-world
     workflow: this project has no separate teacher portal, the tutor marks
     from the file the student uploads). In Assessed Mode it is a SEPARATE,
     not-automatically-offered action — see buildEvidence's ?teacher=1 gate. */
  async function generateTeacherPDF(statusHost) {
    const marking = await fetchMarking();
    const payload = buildPayload(marking);
    const suffix = assessmentMode === "assessed" ? "_TEACHER" : "";
    const base = [sanitize(payload.student), sanitize(config.course), sanitize(config.module), sanitize(config.title), dateStamp()].join("_") + suffix;

    const jsPDF = await loadJsPDF();
    const pdfBlob = buildPDF(jsPDF, payload);
    downloadBlob(pdfBlob, `${base}.pdf`);

    statusHost.textContent = "";
    const done = el("div", "toast toast--correct anim-pop"); done.style.marginTop = "var(--sp-4)";
    done.append(el("strong", null, t("done")), document.createTextNode(t("file-downloaded", { base, checksum: payload.integrity_checksum })));
    statusHost.append(done);
    celebrate(1);
  }

  /* Student submission receipt (Assessed Mode) — the student's own answers,
     evidence and a submission confirmation. Deliberately built WITHOUT ever
     fetching marking.json, so the marking scheme is never in memory or in
     this document. */
  async function generateStudentReceipt(statusHost) {
    const payload = buildPayload(null);
    const base = [sanitize(payload.student), sanitize(config.course), sanitize(config.module), sanitize(config.title), dateStamp()].join("_") + "_receipt";

    const jsPDF = await loadJsPDF();
    const pdfBlob = buildStudentPDF(jsPDF, payload);
    downloadBlob(pdfBlob, `${base}.pdf`);

    statusHost.textContent = "";
    const done = el("div", "toast toast--correct anim-pop"); done.style.marginTop = "var(--sp-4)";
    done.append(el("strong", null, t("done")), document.createTextNode(t("file-downloaded", { base, checksum: payload.integrity_checksum })));
    statusHost.append(done);
    celebrate(1);
  }

  function renderBadges() {
    const shelf = document.getElementById("badge-shelf");
    if (!shelf) return;
    shelf.textContent = "";
    if (!state.badges.length) { shelf.hidden = true; return; }
    shelf.hidden = false;
    shelf.append(el("span", "eyebrow", t("discoveries")));
    state.badges.forEach(b => shelf.append(el("span", "badge badge--correct", b.label)));
  }

  /* --------- little shared UI ------------------------------------------ */
  function toast(msg, kind = "info") {
    let host = document.getElementById("dl-toast");
    if (!host) { host = el("div"); host.id = "dl-toast"; host.className = "dl-toast-host no-print"; document.body.append(host); }
    const t = el("div", `toast toast--${kind} anim-pop`, msg);
    host.append(t);
    while (host.children.length > 4) host.firstChild.remove();   // cap the stack
    if (sim && ttsEnabled()) speak(msg);
    // each toast schedules its OWN removal — never a shared timer, or a fast
    // burst of toasts would cancel each other's removal and linger forever.
    setTimeout(() => { t.style.opacity = "0"; setTimeout(() => t.remove(), 300); }, 4200);
  }
  function unlockOnce(o = {}) {
    state.unlockSeen = state.unlockSeen || {};
    if (o.key) { if (state.unlockSeen[o.key]) return false; state.unlockSeen[o.key] = true; save(); }
    showUnlock({ lang: getLang(), ...o }); return true;
  }
  function celebrate(ratio) {
    if (document.documentElement.getAttribute("data-reduced-motion") === "on") return;
    if (ratio < 0.5) return;
    const host = el("div", "confetti no-print"); document.body.append(host);
    const colors = ["var(--accent)", "var(--signal)", "var(--positive)", "var(--caution)"];
    for (let i = 0; i < 28; i++) {
      const c = el("i"); c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = (Math.random() * 0.3) + "s";
      c.style.transform = `translateY(0) rotate(${Math.random() * 360}deg)`;
      host.append(c);
    }
    setTimeout(() => host.remove(), 2200);
  }

  /* "Experiment complete" unlock: sims already show a completion card (class names below) when the student
     finishes their investigation; the engine turns that moment into a once-only firework pop-up. */
  (function watchComplete() {
    const sel = ".cyc-complete,.invdone,.lc-invdone,.ssl-complete,.sp-complete,.cx-complete";
    const host = stageEls.investigate; if (!host) return;
    const fire = (node) => unlockOnce({ key: "experiment-complete", title: rl("Experiment complete!", "¡Experimento completo!"),
      sub: rl("Great work - your readings are saved in your Record. Time to explain what you found.", "¡Buen trabajo! Tus lecturas están en tu Registro. Ahora explica lo que encontraste."),
      go: rl("Go to my Record", "Ir a mi Registro"), onGo: () => goto(Math.max(0, STAGES.findIndex(s => s[0] === "record"))) });
    new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches(sel) || n.querySelector(sel))) { fire(n); return; } })
      .observe(host, { childList: true, subtree: true });
  })();

  /* --------- boot ------------------------------------------------------- */
  goto(state.stage || 0);
  refreshRecord();
  if (state.badges.length) renderBadges();
}

/* ========================================================================
   PDF — hand-laid with jsPDF (never window.print)
   ======================================================================== */
function loadJsPDF() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = new URL("vendor/jspdf.umd.min.js", ENGINE_URL).href;
    s.onload = () => window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error("jsPDF missing"));
    s.onerror = () => reject(new Error("jsPDF failed to load"));
    document.head.appendChild(s);
  });
}

function buildPDF(jsPDF, p) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 54; const RIGHT = W - M; const CW = W - M * 2;
  let y = M;

  const ink = [29, 33, 28], mut = [110, 118, 112], accent = [22, 116, 79], line = [200, 205, 198];
  const setColor = c => doc.setTextColor(c[0], c[1], c[2]);

  function ensure(space) { if (y + space > H - M) { footer(); doc.addPage(); y = M; } }
  function rule(c = line) { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.75); doc.line(M, y, RIGHT, y); y += 12; }
  function h(text, size = 13) { ensure(size + 12); doc.setFont("helvetica", "bold"); doc.setFontSize(size); setColor(accent); doc.text(pdfSafe(text).toUpperCase(), M, y); y += size + 4; setColor(ink); }
  function para(text, size = 10, style = "normal", color = ink, gap = 5) {
    doc.setFont("helvetica", style); doc.setFontSize(size); setColor(color);
    const lines = doc.splitTextToSize(pdfSafe(text), CW);
    lines.forEach(ln => { ensure(size + 3); doc.text(ln, M, y); y += size + 3; });
    y += gap;
  }
  function kv(label, value) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); setColor(mut);
    ensure(14); doc.text(pdfSafe(label), M, y);
    doc.setFont("helvetica", "normal"); setColor(ink);
    const lines = doc.splitTextToSize(pdfSafe(value || "-"), CW - 130);
    doc.text(lines, M + 130, y); y += Math.max(14, lines.length * 13);
  }
  function footer() {
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); setColor(mut);
    doc.text(pdfSafe(p.activity_name + "  -  " + (p.integrity_checksum || "")), M, H - 28);
    doc.text("Discovery Lab", RIGHT, H - 28, { align: "right" });
    doc.setDrawColor(line[0], line[1], line[2]); doc.setLineWidth(0.5); doc.line(M, H - 40, RIGHT, H - 40);
  }

  // Masthead
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); setColor(accent);
  doc.text(t("pdf.masthead"), M, y); y += 6;
  rule(accent);
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); setColor(ink);
  doc.text(doc.splitTextToSize(pdfSafe(p.activity_name), CW), M, y + 8); y += 30;
  para(`${p.course}  -  ${p.module}`, 10, "normal", mut, 8);

  kv(t("pdf.student"), p.student);
  kv(t("pdf.course"), `${p.course}  (${p.pathway})`);
  kv(t("pdf.completed"), new Date(p.completed).toLocaleString());
  kv(t("pdf.activityId"), `${p.activity_id}   v${p.activity_version}`);
  y += 2;

  // Upload banner — with a real clickable link to the live activity
  ensure(46);
  doc.setFillColor(235, 245, 239); doc.setDrawColor(accent[0], accent[1], accent[2]);
  doc.roundedRect(M, y, CW, 40, 4, 4, "FD");
  doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); setColor(accent);
  doc.text(t("pdf.upload-banner"), M + 12, y + 15);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); setColor(mut);
  doc.text(t("pdf.open-live-yourself"), M + 12, y + 30);
  doc.setFont("helvetica", "bold"); setColor(accent);
  doc.textWithLink(t("pdf.open-live"), M + 12 + doc.getTextWidth(t("pdf.open-live-yourself") + "  "), y + 30, { url: p.simulation_url });
  y += 52;

  // About this activity — the skills and curriculum content it develops.
  // One high-quality paragraph for parents, teachers and school leadership.
  const lf = p.learning_focus;
  if (lf && (lf.summary || (lf.skills && lf.skills.length))) {
    h(t("pdf.about-activity"));
    if (lf.skills && lf.skills.length) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); setColor(mut);
      ensure(14); doc.text(t("pdf.skills-practised"), M, y);
      doc.setFont("helvetica", "normal"); setColor(accent);
      const skillLines = doc.splitTextToSize(pdfSafe(lf.skills.join("  -  ")), CW - 110);
      doc.text(skillLines, M + 110, y); y += Math.max(14, skillLines.length * 12) + 2;
      setColor(ink);
    }
    if (lf.summary) para(lf.summary, 9.5, "normal", ink, 8);
  }

  { const intro = introText({ student: pdfSafe(p.student), activity: pdfSafe(p.activity_name), differentiated: !!p.differentiated });
    if (intro) para(intro, 9.5, "italic", mut, 8); }
  if (p.adaptive_levels) {
    const a = p.adaptive_levels;
    para(`Adaptive Levels (teacher note): final level L${a.final_level} (${pdfSafe(a.final_name)}), placed by ${pdfSafe(a.source)}. Path: ${(a.path || []).map(x => "L" + x.level + (x.correct === true ? "+" : x.correct === false ? "-" : "")).join(" > ") || "-"}. Every level is marked out of 100%; the level is recorded beside the grade and never subtracted from it.`, 8.5, "normal", mut, 8);
  }

  // Score summary
  h(t("pdf.result"));
  const autoPct = p.auto_marked_percent;
  para(t("pdf.auto-summary", { score: p.auto_marked_score, pct: autoPct }), 10);

  // Mission / prediction
  h(t("pdf.prediction"));
  para(p.prediction.question, 10, "italic", mut, 3);
  para(t("pdf.your-prediction") + fmt(p.prediction.student_prediction_text != null ? p.prediction.student_prediction_text : p.prediction.student_prediction), 10);
  para(t("pdf.recorded-before", {
    a: p.prediction.recorded_before_testing ? t("pdf.yes") : t("pdf.no"),
    b: p.prediction.revised_after_testing ? t("pdf.yes") : t("pdf.no"),
  }), 9, "normal", mut, 6);

  // Scientific method — observation through reflection, wherever the activity supplied them.
  const smLabels = {
    observation: t("pdf.observation"), question: t("pdf.question"), hypothesis: t("pdf.hypothesis"),
    variables: t("pdf.variables"), results: t("pdf.results"), analysis: t("pdf.analysis"),
    conclusion: t("pdf.conclusion"), reflection: t("pdf.reflection"),
  };
  const sm = p.scientific_method || {};
  const smEntries = Object.keys(smLabels).filter(k => {
    const v = sm[k];
    return v !== null && v !== undefined && v !== "" && !(typeof v === "object" && !Object.keys(v).length);
  });
  if (smEntries.length) {
    h(t("pdf.scientific-method"));
    smEntries.forEach(k => {
      const v = sm[k];
      const text = typeof v === "object" ? Object.entries(v).map(([kk, vv]) => `${kk}: ${vv}`).join("   |   ") : String(v);
      doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
      ensure(14); doc.text(smLabels[k], M, y); y += 12;
      para(text, 9.5, "normal", mut, 6);
    });
  }

  // Investigation record
  h(t("pdf.investigation-record"));
  drawTrials(doc, p, { M, RIGHT, CW, H, footer, get y(){return y;}, set y(v){y=v;} });
  y = tableCursor.y;

  // Auto-marked detail
  h(t("pdf.kc-auto"));
  p.auto_marked.forEach((a, i) => {
    ensure(34);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
    const q = doc.splitTextToSize(pdfSafe(`${i + 1}. ${a.question}`), CW - 40); doc.text(q, M, y); y += q.length * 12;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); setColor(mut);
    const ansLines = doc.splitTextToSize(pdfSafe(t("pdf.your-answer") + fmt(a.student_answer_text != null ? a.student_answer_text : a.student_answer)), CW - 40);
    doc.text(ansLines, M + 10, y); y += ansLines.length * 12;
    if (a.first_attempt_text != null) {
      const fl = doc.splitTextToSize(pdfSafe((getLang() === "es" ? "Primer intento (el que puntúa): " : "First attempt (this is the one marked): ") + fmt(a.first_attempt_text)), CW - 40);
      doc.text(fl, M + 10, y); y += fl.length * 12;
    }
    const ok = a.marks_awarded >= a.marks_available;
    setColor(ok ? accent : [163, 44, 30]);
    doc.setFont("helvetica", "bold");
    doc.text(pdfSafe(`${ok ? t("pdf.correct-tag") : t("pdf.review-tag")}  ${a.marks_awarded} / ${a.marks_available}`), M + 10, y); y += 16; setColor(ink);
  });

  // Constructed responses — student evidence, then a reproducible, point-by-point
  // marking scheme (max, assessable points, marks per point, accept/insufficient
  // wording, dependency between points) so a marker never has to invent the
  // mark scheme from the question's wording (CLAUDE.md §5).
  h(t("pdf.written-answers"));
  p.constructed_responses.forEach((c, i) => {
    ensure(48);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
    const qLines = doc.splitTextToSize(pdfSafe(`${i + 1}. ${c.question}`), CW);
    doc.text(qLines, M, y); y += qLines.length * 12 + 3;

    doc.setFont("helvetica", "bold"); doc.setFontSize(8); setColor(mut);
    ensure(11); doc.text(pdfSafe(t("pdf.student-evidence")), M, y); y += 11;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); setColor(ink);
    const ansLines = doc.splitTextToSize(pdfSafe(c.response ? c.response : t("pdf.blank")), CW - 10);
    doc.text(ansLines, M + 10, y); y += ansLines.length * 13 + 5;

    const mc = c.marking_context;
    ensure(13);
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); setColor(accent);
    doc.text(pdfSafe(t("pdf.marking-scheme", { max: mc.max_marks })), M, y); y += 12; setColor(ink);

    if (mc.marking_scheme && mc.marking_scheme.length) {
      mc.marking_scheme.forEach((pt, idx) => {
        ensure(24);
        doc.setFont("helvetica", "bold"); doc.setFontSize(9); setColor(ink);
        const unit = pt.marks === 1 ? t("mark-singular") : t("marks-col").toLowerCase();
        const critLines = doc.splitTextToSize(pdfSafe(`${t("pdf.award-point", { marks: pt.marks, unit })} ${pt.criterion}`), CW - 10);
        doc.text(critLines, M + 10, y); y += critLines.length * 11 + 2;
        doc.setFont("helvetica", "italic"); doc.setFontSize(7.8); setColor(mut);
        if (pt.accept) {
          const l = doc.splitTextToSize(pdfSafe(t("pdf.accept") + pt.accept), CW - 18);
          ensure(l.length * 10); doc.text(l, M + 18, y); y += l.length * 10;
        }
        if (pt.insufficient) {
          const l = doc.splitTextToSize(pdfSafe(t("pdf.insufficient") + pt.insufficient), CW - 18);
          ensure(l.length * 10); doc.text(l, M + 18, y); y += l.length * 10;
        }
        if (pt.dependsOn != null) {
          const l = doc.splitTextToSize(pdfSafe(t("pdf.depends-on", { n: pt.dependsOn + 1 })), CW - 18);
          ensure(l.length * 10); doc.text(l, M + 18, y); y += l.length * 10;
        }
        y += 3; setColor(ink);
      });
    } else if (mc.expected_points && mc.expected_points.length) {
      doc.setFont("helvetica", "italic"); doc.setFontSize(8.5); setColor(mut);
      mc.expected_points.forEach(pt => {
        const l = doc.splitTextToSize(pdfSafe("- " + pt), CW - 10);
        ensure(l.length * 10 + 1); doc.text(l, M + 10, y); y += l.length * 10 + 1;
      });
      setColor(ink);
    }
    ensure(16);
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); setColor(mut);
    doc.text(pdfSafe(t("pdf.marks-awarded-blank", { max: mc.max_marks })), M, y); y += 18; setColor(ink);
  });

  // Rubric
  h(t("pdf.rubric-title"));
  drawRubric(doc, p, { M, RIGHT, CW, H, footer, get y(){return y;}, set y(v){y=v;} });
  y = rubricCursor.y;

  // Integrity + link
  ensure(60);
  rule();
  // Clickable link to the live simulation, so staff or parents can open it directly.
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); setColor(mut);
  ensure(12); doc.text(t("pdf.sim-link"), M, y);
  doc.setFont("helvetica", "normal"); setColor(accent);
  const urlX = M + doc.getTextWidth(t("pdf.sim-link") + "  ");
  const urlLines = doc.splitTextToSize(pdfSafe(p.simulation_url), CW - (urlX - M));
  doc.textWithLink(urlLines[0], urlX, y, { url: p.simulation_url });
  for (let i = 1; i < urlLines.length; i++) { y += 11; doc.textWithLink(urlLines[i], M, y, { url: p.simulation_url }); }
  y += 15; setColor(ink);
  para(t("pdf.checksum", { checksum: p.integrity_checksum, note: p.integrity_note }), 8, "normal", mut, 0);

  { const closing = closingText({ student: pdfSafe(p.student), pct: p.auto_marked_percent });
    if (closing) { y += 6; para(closing, 10, "italic", accent, 0); } }

  footer();

  /* Page numbers — a plain formal-report cue (and useful once a report runs
     to several pages) — stamped in one final pass now that every page
     exists, centred on the footer rule so it never collides with the
     activity name/checksum (left) or "Discovery Lab" (right). */
  stampHeader(doc, { W, M, name: pdfSafe(p.student), title: pdfSafe(p.activity_name) });
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); setColor(mut);
    doc.text(pdfSafe(t("pdf.page", { n: i, total: totalPages })), W / 2, H - 28, { align: "center" });
  }

  return doc.output("blob");
}

/* Student submission receipt (Assessed Mode) — deliberately built from a
   payload that never had marking.json merged in (marking_scheme/levels/
   source are all null on every entry). Shows the student's own evidence and
   a submission confirmation, never the marking guidance. See CLAUDE.md §5's
   assessment-security amendment. */
function buildStudentPDF(jsPDF, p) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 54; const RIGHT = W - M; const CW = W - M * 2;
  let y = M;

  const ink = [29, 33, 28], mut = [110, 118, 112], accent = [22, 116, 79], line = [200, 205, 198];
  const setColor = c => doc.setTextColor(c[0], c[1], c[2]);

  function ensure(space) { if (y + space > H - M) { footer(); doc.addPage(); y = M; } }
  function rule(c = line) { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.75); doc.line(M, y, RIGHT, y); y += 12; }
  function h(text, size = 13) { ensure(size + 12); doc.setFont("helvetica", "bold"); doc.setFontSize(size); setColor(accent); doc.text(pdfSafe(text).toUpperCase(), M, y); y += size + 4; setColor(ink); }
  function para(text, size = 10, style = "normal", color = ink, gap = 5) {
    doc.setFont("helvetica", style); doc.setFontSize(size); setColor(color);
    const lines = doc.splitTextToSize(pdfSafe(text), CW);
    lines.forEach(ln => { ensure(size + 3); doc.text(ln, M, y); y += size + 3; });
    y += gap;
  }
  function kv(label, value) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); setColor(mut);
    ensure(14); doc.text(pdfSafe(label), M, y);
    doc.setFont("helvetica", "normal"); setColor(ink);
    const lines = doc.splitTextToSize(pdfSafe(value || "-"), CW - 130);
    doc.text(lines, M + 130, y); y += Math.max(14, lines.length * 13);
  }
  function footer() {
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); setColor(mut);
    doc.text(pdfSafe(p.activity_name + "  -  " + (p.integrity_checksum || "")), M, H - 28);
    doc.text("Discovery Lab", RIGHT, H - 28, { align: "right" });
    doc.setDrawColor(line[0], line[1], line[2]); doc.setLineWidth(0.5); doc.line(M, H - 40, RIGHT, H - 40);
  }

  // Masthead — deliberately NOT "Discovery Lab Report": this is a receipt, not the marked document.
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); setColor(accent);
  doc.text(t("pdf.receipt-masthead"), M, y); y += 6;
  rule(accent);
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); setColor(ink);
  doc.text(doc.splitTextToSize(pdfSafe(p.activity_name), CW), M, y + 8); y += 30;
  para(`${p.course}  -  ${p.module}`, 10, "normal", mut, 8);

  kv(t("pdf.student"), p.student);
  kv(t("pdf.course"), `${p.course}  (${p.pathway})`);
  kv(t("pdf.activityId"), `${p.activity_id}   v${p.activity_version}`);
  y += 2;

  // Submission confirmation banner
  ensure(46);
  doc.setFillColor(235, 245, 239); doc.setDrawColor(accent[0], accent[1], accent[2]);
  doc.roundedRect(M, y, CW, 40, 4, 4, "FD");
  doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); setColor(accent);
  doc.text(t("pdf.receipt-confirmed"), M + 12, y + 15);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); setColor(mut);
  doc.text(t("pdf.receipt-submitted-at", { date: p.submitted_at ? new Date(p.submitted_at).toLocaleString() : new Date(p.completed).toLocaleString() }), M + 12, y + 30);
  y += 52;

  const lf = p.learning_focus;
  if (lf && lf.summary) { h(t("pdf.about-activity")); para(lf.summary, 9.5, "normal", ink, 8); }
  { const intro = introText({ student: pdfSafe(p.student), activity: pdfSafe(p.activity_name), differentiated: !!p.differentiated });
    if (intro) para(intro, 9.5, "italic", mut, 8); }

  h(t("pdf.result"));
  para(t("pdf.auto-summary-receipt", { score: p.auto_marked_score, pct: p.auto_marked_percent }), 10);

  h(t("pdf.prediction"));
  para(p.prediction.question, 10, "italic", mut, 3);
  para(t("pdf.your-prediction") + fmt(p.prediction.student_prediction_text != null ? p.prediction.student_prediction_text : p.prediction.student_prediction), 10);

  const smLabels = {
    observation: t("pdf.observation"), question: t("pdf.question"), hypothesis: t("pdf.hypothesis"),
    variables: t("pdf.variables"), results: t("pdf.results"), analysis: t("pdf.analysis"),
    conclusion: t("pdf.conclusion"), reflection: t("pdf.reflection"),
  };
  const sm = p.scientific_method || {};
  const smEntries = Object.keys(smLabels).filter(k => {
    const v = sm[k];
    return v !== null && v !== undefined && v !== "" && !(typeof v === "object" && !Object.keys(v).length);
  });
  if (smEntries.length) {
    h(t("pdf.scientific-method"));
    smEntries.forEach(k => {
      const v = sm[k];
      const text = typeof v === "object" ? Object.entries(v).map(([kk, vv]) => `${kk}: ${vv}`).join("   |   ") : String(v);
      doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
      ensure(14); doc.text(smLabels[k], M, y); y += 12;
      para(text, 9.5, "normal", mut, 6);
    });
  }

  h(t("pdf.investigation-record"));
  drawTrials(doc, p, { M, RIGHT, CW, H, footer, get y(){return y;}, set y(v){y=v;} });
  y = tableCursor.y;

  h(t("pdf.kc-auto"));
  p.auto_marked.forEach((a, i) => {
    ensure(34);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
    const q = doc.splitTextToSize(pdfSafe(`${i + 1}. ${a.question}`), CW - 40); doc.text(q, M, y); y += q.length * 12;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); setColor(mut);
    const ansLines = doc.splitTextToSize(pdfSafe(t("pdf.your-answer") + fmt(a.student_answer_text != null ? a.student_answer_text : a.student_answer)), CW - 40);
    doc.text(ansLines, M + 10, y); y += ansLines.length * 12;
    if (a.first_attempt_text != null) {
      const fl = doc.splitTextToSize(pdfSafe((getLang() === "es" ? "Primer intento (el que puntúa): " : "First attempt (this is the one marked): ") + fmt(a.first_attempt_text)), CW - 40);
      doc.text(fl, M + 10, y); y += fl.length * 12;
    }
    const ok = a.marks_awarded >= a.marks_available;
    setColor(ok ? accent : [163, 44, 30]);
    doc.setFont("helvetica", "bold");
    doc.text(pdfSafe(`${ok ? t("pdf.correct-tag") : t("pdf.review-tag")}  ${a.marks_awarded} / ${a.marks_available}`), M + 10, y); y += 16; setColor(ink);
  });

  // Written answers — the student's own response ONLY. Deliberately no
  // marking scheme, no rubric, no mark-source mapping: this document is the
  // student's receipt, not the marking specification (that is the separate
  // teacher PDF, generated only via the teacher-only action).
  h(t("pdf.written-answers"));
  p.constructed_responses.forEach((c, i) => {
    ensure(40);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); setColor(ink);
    const qLines = doc.splitTextToSize(pdfSafe(`${i + 1}. ${c.question}`), CW);
    doc.text(qLines, M, y); y += qLines.length * 12 + 3;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); setColor(ink);
    const ansLines = doc.splitTextToSize(pdfSafe(c.response ? c.response : t("pdf.blank")), CW - 10);
    doc.text(ansLines, M + 10, y); y += ansLines.length * 13 + 6;
  });
  para(t("pdf.receipt-marking-note"), 8.5, "italic", mut, 4);

  ensure(40);
  rule();
  para(t("pdf.checksum", { checksum: p.integrity_checksum, note: p.integrity_note }), 8, "normal", mut, 0);

  { const closing = closingText({ student: pdfSafe(p.student), pct: p.auto_marked_percent });
    if (closing) { y += 6; para(closing, 10, "italic", accent, 0); } }
  footer();
  stampHeader(doc, { W, M, name: pdfSafe(p.student), title: pdfSafe(p.activity_name) });
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); setColor(mut);
    doc.text(pdfSafe(t("pdf.page", { n: i, total: totalPages })), W / 2, H - 28, { align: "center" });
  }

  return doc.output("blob");
}

const tableCursor = { y: 0 };
function drawTrials(doc, p, ctx) {
  const trials = p.simulation_results.trials || [];
  let y = ctx.y;
  if (!trials.length) { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(110,118,112); doc.text(t("pdf.no-trials"), ctx.M, y); tableCursor.y = y + 16; return; }
  const columns = (p.record_columns && p.record_columns.length)
    ? p.record_columns
    : Object.keys(trials[0]).map(k => ({ key: k, label: k }));
  const colW = ctx.CW / (columns.length + 0.6);
  const x0 = ctx.M + colW * 0.6;
  const cellW = colW - 4; // small gap so wrapped text never collides with the next column
  const LH = 9;

  // Every header and cell is wrapped, never truncated (CLAUDE.md §5 — assessment
  // evidence must never disappear because a table column was too narrow).
  function drawHeader() {
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold"); doc.setTextColor(110, 118, 112);
    doc.text("#", ctx.M, y);
    const headerLines = columns.map(c => doc.splitTextToSize(pdfSafe(c.unit ? `${c.label} (${c.unit})` : c.label), cellW));
    const maxLines = Math.max(1, ...headerLines.map(l => l.length));
    headerLines.forEach((lines, i) => doc.text(lines, x0 + colW * i, y));
    y += maxLines * LH + 4;
    doc.setDrawColor(200,205,198); doc.line(ctx.M, y, ctx.RIGHT, y); y += 11;
    doc.setFont("helvetica", "normal"); doc.setTextColor(29, 33, 28);
    doc.setFontSize(8);
  }
  drawHeader();

  trials.forEach((trial, r) => {
    const cellLines = columns.map(c => doc.splitTextToSize(pdfSafe(trial[c.key] == null ? "-" : String(trial[c.key])), cellW));
    const rowLines = Math.max(1, ...cellLines.map(l => l.length));
    const rowH = rowLines * LH + 4;
    if (y + rowH > ctx.H - 70) { ctx.footer(); doc.addPage(); y = 54; drawHeader(); }
    doc.text(String(r + 1), ctx.M, y);
    cellLines.forEach((lines, i) => doc.text(lines, x0 + colW * i, y));
    y += rowH;
  });
  tableCursor.y = y + 8;
}

const rubricCursor = { y: 0 };
function drawRubric(doc, p, ctx) {
  let y = ctx.y;
  const r = p.rubric;
  const keys = Object.keys(r).filter(k => typeof r[k] === "object" && r[k] && "max" in r[k]);
  const total = r.total_marks;
  doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(110,118,112);
  doc.text(t("pdf.rubric-criterion"), ctx.M, y); doc.text(t("pdf.rubric-marks"), ctx.RIGHT - 120, y); doc.text(t("pdf.rubric-awarded"), ctx.RIGHT - 50, y);
  y += 4; doc.setDrawColor(200,205,198); doc.line(ctx.M, y, ctx.RIGHT, y); y += 12;
  doc.setFont("helvetica", "normal"); doc.setTextColor(29,33,28);
  const labels = {
    knowledge_accuracy: t("pdf.knowledge-accuracy"), use_of_evidence: t("pdf.use-of-evidence"),
    reasoning: t("pdf.reasoning"), communication: t("pdf.communication"),
  };
  keys.forEach(k => {
    if (y > ctx.H - 90) { ctx.footer(); doc.addPage(); y = 54; }
    const c = r[k];
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(29,33,28);
    doc.text((labels[k] || k) + (c.auto ? t("auto") : ""), ctx.M, y);
    doc.text(`${c.max}  (${Math.round((c.max / total) * 100)}%)`, ctx.RIGHT - 120, y);
    doc.text(c.awarded != null ? String(c.awarded) : "____", ctx.RIGHT - 50, y);
    y += 12;
    if (c.source) {
      doc.setFont("helvetica", "italic"); doc.setFontSize(7.8); doc.setTextColor(22, 116, 79);
      const srcLines = doc.splitTextToSize(pdfSafe(t("pdf.marks-source", { source: c.source })), ctx.CW - 10);
      if (y + srcLines.length * 10 > ctx.H - 70) { ctx.footer(); doc.addPage(); y = 54; }
      doc.text(srcLines, ctx.M + 10, y); y += srcLines.length * 10 + 2;
      doc.setTextColor(29, 33, 28);
    }
    const levels = c.levels && c.levels.length ? [...c.levels].sort((a, b) => b.marks - a.marks) : (c.descriptor ? [{ marks: c.max, descriptor: c.descriptor }] : []);
    doc.setFont("helvetica", "italic"); doc.setFontSize(7.8); doc.setTextColor(110,118,112);
    levels.forEach(lv => {
      const label = `${lv.marks} ${lv.marks === 1 ? t("mark-singular") : t("marks-col").toLowerCase()} — ${lv.descriptor}`;
      const lines = doc.splitTextToSize(pdfSafe(label), ctx.CW - 14);
      if (y + lines.length * 10 > ctx.H - 70) { ctx.footer(); doc.addPage(); y = 54; doc.setFont("helvetica", "italic"); doc.setFontSize(7.8); doc.setTextColor(110,118,112); }
      doc.text(lines, ctx.M + 10, y);
      y += lines.length * 10;
    });
    y += 6;
  });
  doc.setDrawColor(200,205,198); doc.line(ctx.M, y, ctx.RIGHT, y); y += 12;
  doc.setFont("helvetica", "bold");
  doc.text(t("pdf.rubric-total"), ctx.M, y); doc.text(`${total}  (100%)`, ctx.RIGHT - 120, y);
  doc.text("____ %", ctx.RIGHT - 50, y);
  y += 16;
  doc.setFont("helvetica", "italic"); doc.setFontSize(8); doc.setTextColor(110,118,112);
  doc.text(t("pdf.rubric-pct", { total }), ctx.M, y);
  y += 14;
  rubricCursor.y = y;
}

function fmt(v) {
  if (v == null || v === "") return t("pdf.no-answer");
  if (Array.isArray(v)) return v.map(x => typeof x === "object" ? `${x.left} -> ${x.value || "-"}` : x).join(", ");
  return String(v);
}
function round1(n) { return Math.round(n * 10) / 10; }

/* jsPDF's core Helvetica is Latin-1 (WinAnsi) only. Keep printable Latin-1,
   swap the few glyphs we use that fall outside it, drop anything else. */
function pdfSafe(s) {
  return String(s == null ? "" : s)
    .replace(/[✓✔]/g, "[correct]")
    .replace(/[✗✘✕×]/g, "x")
    .replace(/[→➔➤]/g, "->")
    .replace(/[–—]/g, "-")
    .replace(/[‘’′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/[•]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.style.display = "none";
  document.body.append(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
}

/* ========================================================================
   Engine-owned styles (things the shared stylesheet does not carry)
   ======================================================================== */
function injectEngineStyles() {
  if (document.getElementById("engine-styles")) return;
  const css = `
  .stages{margin-top:var(--sp-5);}
  .evpanel{margin-bottom:var(--sp-5);border-left:3px solid var(--accent);}
  .evpanel__sum{cursor:pointer;font-weight:700;color:var(--ink);}
  .evpanel__hint{font-size:var(--step--1);color:var(--ink-2);margin:var(--sp-2) 0;}
  .evpanel__row--on td{background:var(--accent-wash);}
  .recfab{position:fixed;right:84px;bottom:16px;z-index:60;min-height:44px;padding:.65em 1.2em;border:0;border-radius:999px;background:var(--signal,#d9822b);color:#fff;font:inherit;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.28);cursor:pointer;touch-action:manipulation}
  .recfab[hidden],.recdrawer[hidden]{display:none}
  .recdrawer{position:fixed;top:0;right:0;bottom:0;z-index:70;width:min(420px,100vw);display:flex;flex-direction:column;background:var(--paper,#fff);border-left:3px solid var(--accent);box-shadow:-10px 0 28px rgba(0,0,0,.22)}
  .recdrawer__head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line,#ccd)}
  .recdrawer__notes{padding:12px 12px 0;overflow:auto;max-height:40vh}
  .recdrawer__notes .evpanel{margin-bottom:var(--sp-3)}
  .recdrawer__body{flex:1;overflow:auto;padding:12px}
  .recdrawer__body .evpanel{margin-bottom:0}
  @media(min-width:1100px){body.recdrawer-open #main{padding-right:440px}}
  .lab-nav{display:flex;align-items:center;gap:var(--sp-4);margin-top:var(--sp-7);
    padding-top:var(--sp-5);border-top:1px solid var(--line);}
  .orient-grid{display:grid;gap:var(--sp-5);grid-template-columns:1fr;}
  @media(min-width:52rem){.orient-grid{grid-template-columns:1.15fr .85fr;align-items:start;}}
  .orient-visual{min-height:18rem;display:flex;flex-direction:column;}
  .steps-list{display:flex;flex-direction:column;gap:var(--sp-3);counter-reset:s;margin-top:var(--sp-3);}
  .steps-list li{display:flex;gap:var(--sp-3);align-items:flex-start;}
  .steps-list__n{flex:none;width:1.7rem;height:1.7rem;border-radius:50%;display:grid;place-items:center;
    background:var(--accent);color:var(--accent-ink);font-family:var(--font-data);font-size:var(--step--1);font-weight:700;}
  .real-life{border-left:3px solid var(--signal);}
  .lesson-brief{border-left:3px solid var(--accent);margin-bottom:var(--sp-5);}
  .lesson-brief__obj{font-size:var(--step-1);color:var(--ink);max-width:var(--measure);margin-top:var(--sp-2);}
  .lesson-brief__course{font-size:var(--step--1);color:var(--ink-2);margin-top:var(--sp-3);}
  .lesson-brief__tag{display:inline-block;font-family:var(--font-data);font-size:0.68rem;letter-spacing:.1em;
    text-transform:uppercase;color:var(--accent);border:1px solid var(--accent);border-radius:999px;
    padding:.1em .55em;margin-right:var(--sp-2);}
  .success-list{display:flex;flex-direction:column;gap:var(--sp-2);margin-top:var(--sp-3);}
  .success-list li{display:flex;gap:var(--sp-3);align-items:flex-start;color:var(--ink);}
  .success-list__tick{flex:none;width:1.4rem;height:1.4rem;border-radius:50%;display:grid;place-items:center;
    background:var(--positive);color:#fff;font-size:.8rem;font-weight:700;margin-top:.1em;}
  .badge-shelf{display:flex;flex-wrap:wrap;gap:var(--sp-2);align-items:center;margin-bottom:var(--sp-4);}
  .sim-host{margin-top:var(--sp-2);}
  .dl-toast-host{position:fixed;left:50%;bottom:1.5rem;transform:translateX(-50%);z-index:300;
    display:flex;flex-direction:column;gap:var(--sp-2);width:min(28rem,calc(100vw - 2rem));}
  .dl-toast-host .toast{background:var(--surface);box-shadow:var(--shadow-2);transition:opacity .3s;}
  .confetti{position:fixed;inset:0;pointer-events:none;z-index:400;overflow:hidden;}
  .confetti i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;opacity:.9;
    animation:confetti-fall 1.9s var(--ease) forwards;}
  @keyframes confetti-fall{to{transform:translateY(104vh) rotate(540deg);opacity:0;}}
  .rail__step{cursor:pointer;background:none;}
  @media print{.lab-nav,.rail,.badge-shelf{display:none !important;}.stage[hidden]{display:block !important;}}`;
  const style = el("style"); style.id = "engine-styles"; style.textContent = css;
  document.head.appendChild(style);
}

/* Analytics: GoatCounter (no cookies, no personal data). Loads once per page. */
(function(){if(window.__dlGC||location.protocol==='file:')return;window.__dlGC=1;var s=document.createElement('script');s.async=true;s.setAttribute('data-goatcounter','https://morehumaned.goatcounter.com/count');s.src='https://gc.zgo.at/count.js';(document.head||document.documentElement).appendChild(s);})();
