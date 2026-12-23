/* Bone Budget: UI and game flow. State is persisted in api.state (round, design, herd) per CLAUDE.md 12.16. */
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";
import { CAP, MIN, MAX, REGIONS, COLORS, DEFAULT, sum, stats, runDay, HABITATS, EVENTS, nextGeneration, meanOf, mutate, mulberry } from "./bone-model.js?v=1";
import { initScene } from "./bone-scene.js?v=3";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const sleep = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 250) : ms));
const $ = h => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const RNAME = { skull: () => L("Skull", "Cráneo"), ribs: () => L("Rib cage", "Caja torácica"), spine: () => L("Spine & pelvis", "Columna y pelvis"), legs: () => L("Leg bones", "Huesos de las patas"), joints: () => L("Joints & ligaments", "Articulaciones y ligamentos") };
const RJOB = {
  skull: () => L("Protects the brain from falling things.", "Protege el cerebro de lo que cae."),
  ribs: () => L("Protects the heart and lungs from bites.", "Protege el corazón y los pulmones de las mordidas."),
  spine: () => L("Holds the body up. Part of the load path.", "Sostiene el cuerpo. Parte del camino de la carga."),
  legs: () => L("Carry the weight and set stride length.", "Cargan el peso y marcan la longitud del paso."),
  joints: () => L("Bend the body. More bend = more agility.", "Doblan el cuerpo. Más flexión = más agilidad."),
};
const HNAME = { cliffs: () => L("Rocky cliffs", "Acantilados rocosos"), plains: () => L("Open plains", "Llanuras abiertas"), tundra: () => L("Frozen tundra", "Tundra helada"), forest: () => L("Dense forest", "Bosque denso") };
const HINFO = {
  cliffs: () => L("Falling rocks, high ledges, loose stones.", "Rocas que caen, repisas altas, piedras sueltas."),
  plains: () => L("Fast hunters, a heavy load to haul, one ambush.", "Cazadores veloces, una carga pesada y una emboscada."),
  tundra: () => L("Freezing nights, hauling food, one slow wolf.", "Noches heladas, acarrear comida, un lobo lento."),
  forest: () => L("Ambush bites, falling branches, tangled roots.", "Emboscadas, ramas que caen, raíces enredadas."),
};
const RANKS = [[0, () => L("Apprentice", "Aprendiz")], [40, () => L("Bone Builder", "Constructor de huesos")], [110, () => L("Skeleton Architect", "Arquitecto del esqueleto")], [200, () => L("Master of Evolution", "Maestro de la evolución")]];
const POP = 16;

function describe(r) {
  const p = x => Math.round(x * 100), d = x => Math.round(x);
  switch (r.kind) {
    case "rock": return L(`Rockfall! A boulder struck the head. Skull armour absorbed ${p(r.absorb)}%. Damage: ${d(r.hp)}.`, `¡Caída de rocas! Una roca golpeó la cabeza. El cráneo absorbió el ${p(r.absorb)}%. Daño: ${d(r.hp)}.`);
    case "bite": return L(`Ambush! Teeth struck the chest. The rib cage absorbed ${p(r.absorb)}%. Damage: ${d(r.hp)}.`, `¡Emboscada! Los dientes golpearon el pecho. La caja torácica absorbió el ${p(r.absorb)}%. Daño: ${d(r.hp)}.`);
    case "stumble": return L(`Loose stones! Agility ${r.s.agility.toFixed(2)}: ${r.hp < 1 ? "flexible joints kept you steady" : "stiff joints made you wobble"}. Damage: ${d(r.hp)}.`, `¡Piedras sueltas! Agilidad ${r.s.agility.toFixed(2)}: ${r.hp < 1 ? "las articulaciones flexibles te mantuvieron firme" : "las articulaciones rígidas te hicieron tambalear"}. Daño: ${d(r.hp)}.`);
    case "ledge": return r.ok ? L(`Ledge ${r.ev.v} m high: your jump reach was ${r.s.jump.toFixed(2)} m. Cleared it!`, `Repisa de ${r.ev.v} m: tu salto llegó a ${r.s.jump.toFixed(2)} m. ¡Superada!`)
      : L(`Ledge ${r.ev.v} m high: your jump reach was only ${r.s.jump.toFixed(2)} m, so you took the long way round. Energy -25.`, `Repisa de ${r.ev.v} m: tu salto solo llegó a ${r.s.jump.toFixed(2)} m, así que diste la vuelta larga. Energía -25.`);
    case "chase": return r.caught ? L(`Chase! You ran at ${r.s.speed.toFixed(1)}, the hunter at ${r.ev.v}. Caught: a bite to the chest. Damage: ${d(r.hp)}.`, `¡Persecución! Corriste a ${r.s.speed.toFixed(1)}, el cazador a ${r.ev.v}. Te alcanzó: mordida en el pecho. Daño: ${d(r.hp)}.`)
      : L(`Chase! You ran at ${r.s.speed.toFixed(1)}, the hunter at ${r.ev.v}. You escaped!`, `¡Persecución! Corriste a ${r.s.speed.toFixed(1)}, el cazador a ${r.ev.v}. ¡Escapaste!`);
    case "haul": return L(`Hauling food: body + load = ${Math.round(r.s.mass + r.ev.v)}, the load path can carry ${Math.round(r.s.support)} (weak link: ${r.s.weak === "spine" ? "spine and pelvis" : r.s.weak === "legs" ? "leg bones" : "none, balanced"}). Damage: ${d(r.hp)}.`, `Acarrear comida: cuerpo + carga = ${Math.round(r.s.mass + r.ev.v)}, el camino de la carga aguanta ${Math.round(r.s.support)} (eslabón débil: ${r.s.weak === "spine" ? "columna y pelvis" : r.s.weak === "legs" ? "huesos de las patas" : "ninguno, equilibrado"}). Daño: ${d(r.hp)}.`);
    case "winter": return L(`Freezing night: every bit of body weight costs energy. Energy -${d(r.en)}.`, `Noche helada: cada gramo de cuerpo cuesta energía. Energía -${d(r.en)}.`);
  }
  return "";
}
const BANNER = { rock: () => L("ROCKFALL", "CAÍDA DE ROCAS"), bite: () => L("AMBUSH", "EMBOSCADA"), stumble: () => L("LOOSE STONES", "PIEDRAS SUELTAS"), ledge: () => L("HIGH LEDGE", "REPISA ALTA"), chase: () => L("CHASE", "PERSECUCIÓN"), haul: () => L("HAUL THE FOOD", "ACARREA LA COMIDA"), winter: () => L("FREEZING NIGHT", "NOCHE HELADA") };

const CSS = `
.bb{--bg:#0a1220;--glass:#101b30;--line:#22345a;--ink:#e8f0ff;--mut:#9fb2d8;--ok:#2bf0a0;--bad:#ff6b6b;color:var(--ink);background:var(--bg);border-radius:22px;border:1px solid var(--line);overflow:hidden;box-shadow:0 20px 60px -20px rgba(10,30,90,.6)}
.bb *{box-sizing:border-box}.bb button{font:inherit;cursor:pointer}
.bb-top{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:12px 16px;background:#0e1830;border-bottom:1px solid var(--line)}
.bb-rank b{display:block;font-size:.78rem;letter-spacing:.05em;text-transform:uppercase;color:var(--mut)}.bb-xp{height:8px;width:11rem;background:#18233d;border-radius:8px;overflow:hidden;margin-top:5px}.bb-xp i{display:block;height:100%;background:linear-gradient(90deg,#ffb454,#2bf0a0);transition:width .5s}
.bb-miss{display:flex;gap:7px;flex-wrap:wrap}.bb-m{padding:.35em .8em;border-radius:999px;font-size:.76rem;font-weight:800;background:#16233f;border:1px solid var(--line);color:var(--mut)}.bb-m[data-d="1"]{background:#0f3a2c;border-color:#1f7a58;color:#9ff5cf}
.bb-stage{position:relative;aspect-ratio:16/9;background:#0b1424}.bb-stage canvas{width:100%;height:100%;display:block;cursor:grab}
.bb-hud{position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:space-between;gap:10px;pointer-events:none;flex-wrap:wrap}
.bb-bars{background:rgba(8,14,28,.72);border:1px solid var(--line);border-radius:12px;padding:8px 12px;min-width:12rem;font-size:.78rem;font-weight:700}
.bb-bar{height:9px;background:#18233d;border-radius:9px;overflow:hidden;margin:3px 0 6px}.bb-bar i{display:block;height:100%;transition:width .45s}
.bb-ban{align-self:flex-start;background:rgba(8,14,28,.72);border:1px solid var(--line);border-radius:12px;padding:8px 14px;font-weight:900;letter-spacing:.06em}
.bb-note{position:absolute;left:12px;right:12px;bottom:10px;background:rgba(8,14,28,.82);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:.88rem;min-height:2.6rem}
.bb-sec{padding:16px;border-top:1px solid var(--line)}.bb-sec h3{margin:0 0 4px;font-size:1.05rem}.bb-sec p.s{margin:0 0 12px;color:var(--mut);font-size:.86rem}
.bb-row{display:grid;grid-template-columns:10.5rem 1fr 3.6rem;gap:10px;align-items:center;margin:8px 0}.bb-row label{font-weight:800;font-size:.9rem;display:flex;gap:8px;align-items:center}.bb-dot{width:12px;height:12px;border-radius:50%}
.bb-row small{grid-column:1/-1;margin:-4px 0 0 20px;color:var(--mut);font-size:.78rem}.bb-row input[type=range]{width:100%;accent-color:#ffb454;min-height:28px}
.bb-pm{display:flex;gap:4px;justify-content:flex-end}.bb-pm button{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:#16233f;color:var(--ink);font-weight:900}
.bb-left{font-weight:900;font-size:1.05rem;margin:6px 0 10px}.bb-left span{color:#ffb454}
.bb-chips{display:flex;flex-wrap:wrap;gap:8px}.bb-chip{background:#16233f;border:1px solid var(--line);border-radius:12px;padding:6px 10px;font-size:.8rem;color:var(--mut)}.bb-chip b{display:block;color:var(--ink);font-size:1rem}.bb-chip[data-w="1"]{border-color:#ff9f43}
.bb-hab{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.bb-hab button{padding:.55em 1em;border-radius:12px;border:1px solid var(--line);background:#16233f;color:var(--ink);font-weight:800;min-height:44px}.bb-hab button[aria-pressed="true"]{background:#ffb454;color:#2a1a05;border-color:#ffb454}
.bb-go{padding:.7em 1.3em;border-radius:14px;border:0;background:linear-gradient(135deg,#ffb454,#ff7a45);color:#2a1205;font-weight:900;min-height:46px}.bb-go[disabled]{opacity:.5}.bb-sec .bb-go.alt{background:#16233f;color:var(--ink);border:1px solid var(--line)}
.bb-log{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:6px}.bb-log li{background:#101b30;border-left:4px solid var(--ok);padding:7px 10px;border-radius:8px;font-size:.84rem}.bb-log li[data-b="1"]{border-color:var(--bad)}
.bb-chart{display:flex;gap:6px;align-items:flex-end;margin-top:12px;overflow-x:auto;padding-bottom:4px}.bb-col{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.7rem;color:var(--mut)}.bb-stk{display:flex;flex-direction:column-reverse;width:30px;height:120px;border-radius:6px;overflow:hidden;background:#18233d}.bb-stk i{display:block}
.bb-leg{display:flex;flex-wrap:wrap;gap:10px;font-size:.78rem;margin-top:8px}.bb-leg span{display:flex;gap:5px;align-items:center}
.bb-fin{margin:12px 0 0;padding:12px;border-radius:12px;background:#0f3a2c;border:1px solid #1f7a58}
.bb-nogl{padding:14px;color:var(--mut);font-size:.9rem}
@media(max-width:640px){.bb-row{grid-template-columns:1fr 3.2rem}.bb-row input{grid-column:1/-1}.bb-stage{aspect-ratio:4/3}.bb-note{font-size:.8rem}}
`;

export function mkSim(host, api) {
  const st = api.state;
  st.alloc ??= { ...DEFAULT }; st.habitat ??= "cliffs"; st.xp ??= 0; st.done ??= {}; st.explored ??= {}; st.tested ??= {};
  st.herd ??= null; st.hist ??= []; st.herdHab ??= null; st.log ??= []; st.hp ??= 100; st.en ??= 100;
  const rt = { reduced };
  let scene = null, busy = false;

  host.append($(`<style>${CSS}</style>`));
  const root = $(`<div class="bb"></div>`);
  root.innerHTML = `
  <div class="bb-top"><div class="bb-rank"><b></b><div class="bb-xp"><i></i></div></div><div class="bb-miss"></div></div>
  <div class="bb-stage"><canvas aria-label="${esc(L("3D cutaway of your creature. Drag to turn it.", "Corte 3D de tu criatura. Arrastra para girarla."))}"></canvas>
    <div class="bb-hud"><div class="bb-bars"><div>${L("Health", "Salud")} <span class="v1"></span></div><div class="bb-bar"><i class="b1" style="background:#2bf0a0"></i></div><div>${L("Energy", "Energía")} <span class="v2"></span></div><div class="bb-bar"><i class="b2" style="background:#4cc3ff"></i></div></div><div class="bb-ban"></div></div>
    <div class="bb-note" role="status" aria-live="polite"></div></div>
  <div class="bb-sec" id="bb-design"><h3>1 · ${L("Spend your bone budget", "Gasta tu presupuesto de hueso")}</h3>
    <p class="s">${L(`You have ${CAP} bone points. Every region needs at least ${MIN}. Bone is heavy, so more is not always better.`, `Tienes ${CAP} puntos de hueso. Cada región necesita al menos ${MIN}. El hueso pesa, así que más no siempre es mejor.`)}</p>
    <div class="bb-left"></div><div class="bb-rows"></div><div class="bb-chips"></div></div>
  <div class="bb-sec"><h3>2 · ${L("Test day in a habitat", "Día de prueba en un hábitat")}</h3>
    <p class="s">${L("Pick where your creature lives, then watch one hard day unfold.", "Elige dónde vive tu criatura y mira cómo transcurre un día difícil.")}</p>
    <div class="bb-hab"></div><p class="s hinfo"></p><button class="bb-go run">${L("Run test day", "Empezar el día de prueba")}</button><ul class="bb-log" aria-live="polite"></ul></div>
  <div class="bb-sec"><h3>3 · ${L("Release a herd and watch it evolve", "Suelta una manada y mira cómo evoluciona")}</h3>
    <p class="s">${L("16 creatures start with your design plus tiny random changes. Each generation the stronger half breeds. You decide the habitat, even mid-way.", "16 criaturas empiezan con tu diseño más pequeños cambios al azar. En cada generación se reproduce la mitad más fuerte. Tú decides el hábitat, incluso a mitad de camino.")}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bb-go rel">${L("Release the herd", "Soltar la manada")}</button><button class="bb-go alt gen" disabled>${L("Next generation", "Siguiente generación")}</button><button class="bb-go alt gen5" disabled>${L("Run 5 generations", "5 generaciones")}</button></div>
    <div class="bb-chart" role="img"></div><div class="bb-leg"></div><p class="s hsum" style="margin-top:8px"></p></div>`;
  host.append(root);
  const q = s => root.querySelector(s);
  const note = (t, bad) => { const n = q(".bb-note"); n.textContent = t; n.style.borderColor = bad ? "#ff6b6b" : "#22345a"; };

  /* ---------- HUD ---------- */
  const rank = () => { let r = RANKS[0]; RANKS.forEach(x => { if (st.xp >= x[0]) r = x; }); const nx = RANKS.find(x => x[0] > st.xp); return { name: r[1](), pct: nx ? (st.xp - r[0]) / (nx[0] - r[0]) * 100 : 100 }; };
  function renderTop() {
    const r = rank(); q(".bb-rank b").textContent = `${r.name} · ${st.xp} XP`; q(".bb-xp i").style.width = r.pct + "%";
    const ms = [...Object.keys(HABITATS).map(h => [h, st.done[h], L(`Survive: ${HNAME[h]()}`, `Sobrevive: ${HNAME[h]()}`)]), ["herd", st.explored.herd, L("Evolve 5 generations", "Evoluciona 5 generaciones")]];
    q(".bb-miss").innerHTML = ms.map(m => `<span class="bb-m" data-d="${m[1] ? 1 : 0}">${m[1] ? "✓ " : ""}${esc(m[2])}</span>`).join("");
  }
  function bars() { q(".v1").textContent = Math.round(st.hp); q(".b1").style.width = st.hp + "%"; q(".v2").textContent = Math.round(st.en); q(".b2").style.width = st.en + "%"; }
  function gain(n) { st.xp += n; renderTop(); api.save(); }

  /* ---------- design ---------- */
  const rows = q(".bb-rows"), chips = q(".bb-chips");
  REGIONS.forEach(k => {
    const row = $(`<div class="bb-row"><label for="bb-${k}"><i class="bb-dot" style="background:${COLORS[k]}"></i>${esc(RNAME[k]())}</label><input id="bb-${k}" type="range" min="${MIN}" max="${MAX}" step="1" aria-label="${esc(RNAME[k]())}">
      <div class="bb-pm"><output class="o" style="min-width:1.6rem;text-align:right;font-weight:900"></output></div><small>${esc(RJOB[k]())}</small></div>`);
    const inp = row.querySelector("input");
    const set = v => { const others = sum(st.alloc) - st.alloc[k]; st.alloc[k] = Math.max(MIN, Math.min(MAX, v, CAP - others)); refresh(); api.save(); };
    inp.addEventListener("input", () => set(+inp.value));
    const pm = row.querySelector(".bb-pm"); [["−", -1], ["+", 1]].forEach(([s, d]) => { const b = $(`<button type="button" aria-label="${esc(RNAME[k]())} ${d > 0 ? "+1" : "−1"}">${s}</button>`); b.addEventListener("click", () => set(st.alloc[k] + d)); d < 0 ? pm.prepend(b) : pm.append(b); });
    rows.append(row);
  });
  function refresh() {
    const a = st.alloc, s = stats(a), left = CAP - sum(a);
    q(".bb-left").innerHTML = `${L("Bone budget left:", "Presupuesto de hueso restante:")} <span>${left}</span> / ${CAP}`;
    REGIONS.forEach(k => { const i = q(`#bb-${k}`); i.value = a[k]; i.closest(".bb-row").querySelector("output").textContent = a[k]; });
    const wk = s.weak === "both" ? L("balanced", "equilibrado") : s.weak === "spine" ? L("spine", "columna") : L("legs", "patas");
    const C = [[L("Body weight", "Peso del cuerpo"), s.mass.toFixed(0)], [L("Load path can carry", "El camino de carga aguanta"), `${s.support.toFixed(0)} · ${L("weak link", "eslabón débil")}: ${wk}`, s.burden > 1], [L("Top speed", "Velocidad máxima"), s.speed.toFixed(1)],
      [L("Head armour", "Blindaje de cabeza"), Math.round(s.headArm * 100) + "%"], [L("Chest armour", "Blindaje de pecho"), Math.round(s.chestArm * 100) + "%"], [L("Agility", "Agilidad"), s.agility.toFixed(2)], [L("Jump reach", "Alcance de salto"), s.jump.toFixed(2) + " m"]];
    chips.innerHTML = C.map(c => `<div class="bb-chip" ${c[2] ? 'data-w="1"' : ""}>${esc(c[0])}<b>${esc(c[1])}</b></div>`).join("");
    if (scene) scene.setCreature(a);
  }

  /* ---------- test day ---------- */
  const habBox = q(".bb-hab");
  Object.keys(HABITATS).forEach(h => { const b = $(`<button type="button" aria-pressed="false" data-h="${h}">${esc(HNAME[h]())}</button>`); b.addEventListener("click", () => { if (busy) return; st.habitat = h; selHab(); api.save(); if (st.herd && st.herdHab !== h && st.hist.length > 1) { st.herdHab = h; st.explored.shiftArm = true; note(L("The habitat changed! The next generation will face new dangers.", "¡El hábitat cambió! La próxima generación enfrentará nuevos peligros.")); } }); habBox.append(b); });
  function selHab() { habBox.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.h === st.habitat))); q(".hinfo").textContent = HINFO[st.habitat](); if (scene) scene.setHabitat(st.habitat); }

  async function runTest() {
    if (busy) return; busy = true; q(".run").disabled = true; scene && (scene.stop(), scene.setMode("design"));
    st.hp = 100; st.en = 100; bars(); const ul = q(".bb-log"); ul.innerHTML = ""; st.log = [];
    const day = runDay(st.alloc, st.habitat); let bad = 0, overloaded = false;
    for (const r of day.log) {
      q(".bb-ban").textContent = BANNER[r.kind]();
      note(L("Here it comes...", "Ahí viene...")); if (scene) scene.play(r.ev, r, reduced() ? 400 : 3000); await sleep(3100);
      st.hp = Math.max(0, r.hpAfter); st.en = Math.max(0, r.enAfter); bars();
      const t = describe(r); note(t, r.hp > 0 || !r.ok); const li = $(`<li data-b="${r.ok ? 0 : 1}">${esc(t)}</li>`); ul.append(li); st.log.push(t); if (!r.ok) bad++; if (r.kind === "haul" && r.burden2 > 1) overloaded = true;
      await sleep(900);
    }
    q(".bb-ban").textContent = ""; st.hp = day.hp; bars();
    const fin = day.alive ? L(`Your creature survived the ${HNAME[st.habitat]()} with ${Math.round(day.hp)} health and ${Math.round(day.en)} energy.`, `Tu criatura sobrevivió en ${HNAME[st.habitat]().toLowerCase()} con ${Math.round(day.hp)} de salud y ${Math.round(day.en)} de energía.`)
      : L("Your creature did not make it this time. Look at which events hurt most, then change your budget and try again.", "Tu criatura no lo logró esta vez. Mira qué eventos dolieron más, cambia tu presupuesto e inténtalo de nuevo.");
    note(fin, !day.alive); ul.append($(`<li data-b="${day.alive ? 0 : 1}"><b>${esc(fin)}</b></li>`));
    st.tested[st.habitat] = true; st.explored.design = true; if (Object.keys(st.tested).length >= 2) st.explored.habitats = true; if (overloaded) st.explored.weak = true;
    if (day.alive) { gain(10 + Math.round(day.hp / 10) + (st.done[st.habitat] ? 0 : 25)); st.done[st.habitat] = true; } else gain(4);
    busy = false; q(".run").disabled = false; scene && scene.stop(); renderTop(); api.save();
  }

  /* ---------- herd ---------- */
  function chart() {
    const ch = q(".bb-chart"); ch.innerHTML = "";
    st.hist.forEach((m, i) => { const col = $(`<div class="bb-col"><div class="bb-stk">${REGIONS.map(k => `<i style="height:${m[k]}%;background:${COLORS[k]}"></i>`).join("")}</div><span>${i === 0 ? L("Start", "Inicio") : "G" + i}</span></div>`); ch.append(col); });
    ch.setAttribute("aria-label", st.hist.length ? REGIONS.map(k => `${RNAME[k]()}: ${st.hist[0][k].toFixed(0)} → ${st.hist.at(-1)[k].toFixed(0)}`).join("; ") : "");
    q(".bb-leg").innerHTML = REGIONS.map(k => `<span><i class="bb-dot" style="background:${COLORS[k]}"></i>${esc(RNAME[k]())}</span>`).join("");
    if (st.hist.length > 1) { const a = st.hist[0], b = st.hist.at(-1); let best = REGIONS[0]; REGIONS.forEach(k => { if (Math.abs(b[k] - a[k]) > Math.abs(b[best] - a[best])) best = k; });
      q(".hsum").textContent = L(`After ${st.hist.length - 1} generations in the ${HNAME[st.herdHab || st.habitat]().toLowerCase()}, the average ${RNAME[best]().toLowerCase()} went from ${a[best].toFixed(0)} to ${b[best].toFixed(0)} points.`, `Tras ${st.hist.length - 1} generaciones en ${HNAME[st.herdHab || st.habitat]().toLowerCase()}, el promedio de ${RNAME[best]().toLowerCase()} pasó de ${a[best].toFixed(0)} a ${b[best].toFixed(0)} puntos.`); }
    else q(".hsum").textContent = "";
  }
  function release() { if (busy) return; const rng = mulberry(777); st.herd = Array.from({ length: POP }, () => mutate(st.alloc, rng, 2)); st.hist = [meanOf(st.herd)]; st.herdHab = st.habitat; scene && (scene.setMode("herd"), scene.setHerd(st.herd)); q(".gen").disabled = q(".gen5").disabled = false; chart(); note(L("The herd is released! Press Next generation.", "¡La manada está suelta! Pulsa Siguiente generación.")); api.save(); }
  async function gen() {
    if (!st.herd || busy) return; busy = true;
    const g = st.hist.length; const res = nextGeneration(st.herd, st.habitat, g); const dead = res.scored.map(x => !x.day.alive); const deadByIdx = []; res.scored.forEach(x => deadByIdx[x.i] = !x.day.alive);
    scene && (scene.setMode("herd"), scene.setHerd(st.herd, deadByIdx));
    const n = res.scored.filter(x => x.day.alive).length;
    note(L(`Generation ${g}: ${n} of ${POP} survived the ${HNAME[st.habitat]().toLowerCase()}.${res.lucky ? " Only a lucky few clung on." : ""}`, `Generación ${g}: sobrevivieron ${n} de ${POP} en ${HNAME[st.habitat]().toLowerCase()}.${res.lucky ? " Solo unos pocos se aferraron." : ""}`), n < POP / 2);
    scene && scene.cheer(); await sleep(1400);
    st.herd = res.next; st.hist.push(meanOf(st.herd)); st.herdHab = st.habitat; scene && scene.setHerd(st.herd); chart(); gain(5);
    if (st.hist.length - 1 >= 5) { if (!st.explored.herd) { st.explored.herd = true; gain(30); note(L("Five generations! Compare the first bar with the last: the herd has evolved.", "¡Cinco generaciones! Compara la primera barra con la última: la manada ha evolucionado.")); } }
    if (st.hist.length - 1 >= 1 && st.explored.shiftArm) st.explored.shift = true;
    api.save(); busy = false;
  }
  q(".run").addEventListener("click", runTest); q(".rel").addEventListener("click", release);
  q(".gen").addEventListener("click", gen); q(".gen5").addEventListener("click", async () => { for (let i = 0; i < 5; i++) await gen(); });

  selHab(); refresh(); renderTop(); bars(); chart();
  if (st.herd) { q(".gen").disabled = q(".gen5").disabled = false; }
  note(L("Spend your bone budget below, then run a test day. Drag the picture to turn your creature.", "Gasta tu presupuesto de hueso abajo y empieza un día de prueba. Arrastra la imagen para girar a tu criatura."));
  initScene(q("canvas"), rt).then(s => { scene = s; if (!s) { q(".bb-stage").prepend($(`<div class="bb-nogl">${L("3D view is not available on this device, but every control below still works.", "La vista 3D no está disponible en este dispositivo, pero todos los controles funcionan.")}</div>`)); return; }
    s.setHabitat(st.habitat); s.setCreature(st.alloc); if (st.herd && st.hist.length > 1) { /* resume in design view */ } })
    .catch(e => console.error("3D scene failed", e));
}
