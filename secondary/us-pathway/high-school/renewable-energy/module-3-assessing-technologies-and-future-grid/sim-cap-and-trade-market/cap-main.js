/* Cap & Trade Market: UI and game flow. State persists in api.state (cap, price, years, xp, explored) per CLAUDE.md 12.16. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { FIRMS, TOTAL0, K0, noTrade, allowances, imbalance, clearingPrice, market, runYear, greenLevel } from "./cap-model.js?v=1";
import { initScene } from "./cap-scene.js?v=2";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const $ = h => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f1 = x => (Math.round(x * 10) / 10).toFixed(1), f0 = x => String(Math.round(x));
const usd = x => "$" + f0(x) + "M";

const NAME = { power: () => L("Power Co", "Eléctrica"), paper: () => L("Paper Mill", "Papelera"), steel: () => L("Steelworks", "Siderúrgica"), cement: () => L("Cement Works", "Cementera") };
const HINT = { power: () => L("Easy to swap to wind: cheap to clean", "Fácil pasar al viento: barata de limpiar"), paper: () => L("Fairly cheap to clean", "Bastante barata de limpiar"), steel: () => L("Hard to clean", "Difícil de limpiar"), cement: () => L("Hardest to clean: very costly", "La más difícil: muy costosa") };
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [40, () => L("Market Analyst", "Analista de mercado")], [110, () => L("Policy Designer", "Diseñador de políticas")], [190, () => L("Carbon Market Chief", "Jefe del mercado de carbono")]];
const MISSIONS = [
  ["cap", () => L("Set a cap", "Fija un tope")], ["price", () => L("Clear the market", "Equilibra el mercado")], ["savings", () => L("See the savings", "Mira el ahorro")],
  ["loose", () => L("Test a loose cap", "Prueba un tope flojo")], ["years", () => L("Run 5 years", "Haz 5 años")], ["target", () => L("Reach 70 Mt", "Llega a 70 Mt")],
];

const CSS = `
.ct{--bg:#0a1220;--glass:#101b30;--line:#22345a;--ink:#e8f0ff;--mut:#9fb2d8;--ok:#2bf0a0;--pink:#ff5da2;--blue:#7b8cff;--gold:#ffd54a;color:var(--ink);background:var(--bg);border-radius:22px;border:1px solid var(--line);overflow:hidden;box-shadow:0 20px 60px -20px rgba(10,30,90,.6)}
.ct *{box-sizing:border-box}.ct button{font:inherit;cursor:pointer}
.ct-top{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:12px 16px;background:#0e1830;border-bottom:1px solid var(--line)}
.ct-rank b{display:block;font-size:.78rem;letter-spacing:.05em;text-transform:uppercase;color:var(--mut)}.ct-xp{height:8px;width:11rem;background:#18233d;border-radius:8px;overflow:hidden;margin-top:5px}.ct-xp i{display:block;height:100%;background:linear-gradient(90deg,#7b8cff,#2bf0a0);transition:width .5s}
.ct-miss{display:flex;gap:7px;flex-wrap:wrap}.ct-m{padding:.35em .8em;border-radius:999px;font-size:.76rem;font-weight:800;background:#16233f;border:1px solid var(--line);color:var(--mut)}.ct-m[data-d="1"]{background:#0f3a2c;border-color:#1f7a58;color:#9ff5cf}
.ct-stage{position:relative;aspect-ratio:16/9;background:#0b1424}.ct-stage canvas{width:100%;height:100%;display:block;cursor:grab}
.ct-hud{position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:space-between;gap:10px;pointer-events:none;flex-wrap:wrap}
.ct-box{background:rgba(8,14,28,.78);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:.8rem;font-weight:700;min-width:11rem}
.ct-box big{display:block;font-size:1.25rem;font-weight:900}.ct-bar{height:9px;background:#18233d;border-radius:9px;overflow:hidden;margin:4px 0 2px;position:relative}.ct-bar i{display:block;height:100%;transition:width .45s}
.ct-capmark{position:absolute;top:-2px;bottom:-2px;width:3px;background:var(--gold);transition:left .45s}
.ct-note{position:absolute;left:12px;right:12px;bottom:10px;background:rgba(8,14,28,.84);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:.88rem;min-height:2.6rem}
.ct-sec{padding:16px;border-top:1px solid var(--line)}.ct-sec h3{margin:0 0 4px;font-size:1.05rem}.ct-sec p.s{margin:0 0 12px;color:var(--mut);font-size:.86rem}
.ct-slide{display:grid;grid-template-columns:9rem 1fr 6rem;gap:10px;align-items:center;margin:8px 0}.ct-slide label{font-weight:800;font-size:.9rem}.ct-slide input[type=range]{width:100%;accent-color:#7b8cff;min-height:30px}
.ct-slide output{font-weight:900;font-size:1.05rem;text-align:right}
.ct-pm{display:flex;gap:6px}.ct-pm button{width:40px;height:40px;border-radius:10px;border:1px solid var(--line);background:#16233f;color:var(--ink);font-weight:900}
.ct-tab{width:100%;border-collapse:collapse;font-size:.84rem;margin-top:8px}.ct-tab th{font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);text-align:right;padding:4px 6px;border-bottom:1px solid var(--line)}.ct-tab th:first-child,.ct-tab td:first-child{text-align:left}
.ct-tab td{padding:6px;text-align:right;border-bottom:1px solid #18284a}.ct-tab .tot td{font-weight:900;border-top:2px solid var(--line)}
.ct-dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;vertical-align:-1px}
.ct-buy{color:var(--pink);font-weight:800}.ct-sell{color:#a7b1ff;font-weight:800}
.ct-seesaw{display:block;align-items:center;gap:12px;margin:8px 0 4px;flex-wrap:wrap}.ct-beam{width:100%;max-width:22rem;margin:0 auto;height:64px;position:relative;overflow:hidden}
.ct-beam i{position:absolute;left:50%;top:30px;width:80%;height:8px;margin-left:-40%;background:linear-gradient(90deg,#7b8cff,#ff5da2);border-radius:6px;transition:transform .4s}
.ct-beam b{position:absolute;left:calc(50% - 10px);top:38px;width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:18px solid #ffd54a}
.ct-beam span{position:absolute;top:2px;font-size:.74rem;font-weight:800}.ct-beam .l{left:2%;color:#a7b1ff}.ct-beam .r{right:2%;color:var(--pink)}
.ct-go{padding:.7em 1.3em;border-radius:14px;border:0;background:linear-gradient(135deg,#7b8cff,#2bf0a0);color:#06121f;font-weight:900;min-height:46px}.ct-go[disabled]{opacity:.5}.ct-go.alt{background:#16233f;color:var(--ink);border:1px solid var(--line)}
.ct-cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:10px;margin-top:12px}.ct-c{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:#0f1a31}.ct-c small{color:var(--mut);display:block;font-size:.74rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}.ct-c big{font-size:1.4rem;font-weight:900}.ct-c.win{border-color:#1f7a58;background:#0f3a2c}
.ct-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ct-row select{background:#16233f;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:.55em .8em;font:inherit;min-height:44px}
.ct-chart{width:100%;height:190px;margin-top:12px;background:#0d1730;border:1px solid var(--line);border-radius:14px}
.ct-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:.78rem;margin-top:8px;color:var(--mut)}
.ct-log{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}.ct-log li{background:#101b30;border-left:4px solid #7b8cff;padding:7px 10px;border-radius:8px;font-size:.84rem}
.ct-fin{margin:12px 0 0;padding:12px;border-radius:12px;background:#0f3a2c;border:1px solid #1f7a58}
.nt,.mk{overflow-x:auto}.ct-rw{margin:0 0 10px;color:var(--mut);font-size:.86rem}.ct-rw summary{cursor:pointer;font-weight:800}.ct-nogl{padding:14px;color:var(--mut);font-size:.9rem}
@media(max-width:640px){.ct-slide{grid-template-columns:1fr 6rem}.ct-slide input{grid-column:1/-1}.ct-stage{aspect-ratio:4/3}.ct-note{font-size:.8rem}.ct-box{min-width:9rem}}
`;

export function mkSim(host, api) {
  const st = api.state;
  st.cap ??= 100; st.price ??= 0; st.xp ??= 0; st.explored ??= {}; st.ks ??= [...K0]; st.hist ??= []; st.found ??= false; st.cut ??= 8; st.capY ??= 100;
  let scene = null; const rt = { reduced };

  host.append($(`<style>${CSS}</style>`));
  const root = $(`<div class="ct"></div>`);
  root.innerHTML = `
  <div class="ct-top"><div class="ct-rank"><b></b><div class="ct-xp"><i></i></div></div><div class="ct-miss"></div></div>
  <div class="ct-stage"><canvas aria-label="${esc(L("3D valley with four factories. Glass towers show emissions, gold rings show permits. Drag to turn the view.", "Valle 3D con cuatro fábricas. Las torres de cristal muestran emisiones y los anillos dorados, permisos. Arrastra para girar la vista."))}"></canvas>
    <div class="ct-hud">
      <div class="ct-box"><span>${L("Emissions vs the cap", "Emisiones frente al tope")}</span><big class="em"></big><div class="ct-bar"><i class="emb"></i><span class="ct-capmark"></span></div><span class="cs"></span></div>
      <div class="ct-box"><span>${L("Permit price", "Precio del permiso")}</span><big class="pr"></big><span class="ps"></span></div>
    </div>
    <div class="ct-note" role="status" aria-live="polite"></div></div>

  <div class="ct-sec"><h3>1 · ${L("Be the regulator: set the cap", "Sé el regulador: fija el tope")}</h3>
    <p class="s">${L("The cap is the total amount the four factories may emit. Each gets permits for its share. First, no trading: every firm must cut its own emissions.", "El tope es la cantidad total que pueden emitir las cuatro fábricas. Cada una recibe permisos por su parte. Primero, sin comercio: cada empresa debe reducir sola sus emisiones.")}</p>
    <details class="ct-rw"><summary>${L("Real world: Kyoto and the EU", "En el mundo real: Kioto y la UE")}</summary><p class="s">    ${L("The Kyoto Protocol (1997) is a legally binding agreement in which industrialised countries promised to cut greenhouse gas emissions. Its market ideas inspired the EU Emissions Trading System, which works just like this valley.", "El Protocolo de Kioto (1997) es un acuerdo jurídicamente vinculante en el que los países industrializados prometieron reducir los gases de efecto invernadero. Sus ideas de mercado inspiraron el Sistema de Comercio de Emisiones de la UE, que funciona igual que este valle.")}</p></details>
    <div class="ct-slide"><label for="ct-cap">${L("Cap (Mt CO₂)", "Tope (Mt CO₂)")}</label><input id="ct-cap" type="range" min="50" max="110" step="1"><div class="ct-row"><div class="ct-pm"><button type="button" class="cm" aria-label="${L("Lower the cap", "Bajar el tope")}">−</button><button type="button" class="cp" aria-label="${L("Raise the cap", "Subir el tope")}">+</button></div><output class="capo"></output></div></div>
    <div class="nt"></div></div>

  <div class="ct-sec"><h3>2 · ${L("Open the permit market: find the price", "Abre el mercado de permisos: encuentra el precio")}</h3>
    <p class="s">${L("Now firms may trade. Slide the permit price. At a low price buyers want more permits than sellers offer; at a high price sellers have too many. Find the price where the see-saw balances.", "Ahora las empresas pueden comerciar. Mueve el precio del permiso. Con un precio bajo los compradores quieren más permisos de los que se ofrecen; con uno alto sobran vendedores. Encuentra el precio donde la balanza se equilibra.")}</p>
    <div class="ct-slide"><label for="ct-pr">${L("Price ($ per tonne)", "Precio ($ por tonelada)")}</label><input id="ct-pr" type="range" min="0" max="120" step="1"><div class="ct-row"><div class="ct-pm"><button type="button" class="pm" aria-label="${L("Lower the price", "Bajar el precio")}">−</button><button type="button" class="pp" aria-label="${L("Raise the price", "Subir el precio")}">+</button></div><output class="pro"></output></div></div>
    <div class="ct-seesaw"><div class="ct-beam" role="img"><span class="l">${L("SELLERS offer", "VENDEN")}</span><span class="r">${L("BUYERS want", "COMPRAN")}</span><i></i><b></b></div></div>
    <div class="mk"></div>
    <div class="ct-row" style="margin-top:10px"><button class="ct-go auto" type="button">${L("Find the price for me", "Encuéntralo por mí")}</button></div>
    <div class="cmp"></div></div>

  <div class="ct-sec"><h3>3 · ${L("Run the years: tighten the cap", "Pasa los años: aprieta el tope")}</h3>
    <p class="s">${L("Each year the cap shrinks. The market finds a price, and a price on carbon makes clean technology cheaper. Watch wind turbines grow on the hills. Aim for 70 Mt or less.", "Cada año el tope se reduce. El mercado encuentra un precio y un precio al carbono abarata la tecnología limpia. Mira crecer aerogeneradores en las colinas. Apunta a 70 Mt o menos.")}</p>
    <div class="ct-row"><label for="ct-cut">${L("Cut the cap each year by", "Reduce el tope cada año en")}</label>
      <select id="ct-cut">${[0, 3, 5, 8, 12].map(v => `<option value="${v}">${v}%</option>`).join("")}</select>
      <button class="ct-go yr" type="button">${L("Run next year", "Pasar al año siguiente")}</button><button class="ct-go alt rs" type="button">${L("Start the years again", "Empezar de nuevo los años")}</button></div>
    <svg class="ct-chart" viewBox="0 0 600 190" role="img" aria-label="${esc(L("Chart of the cap, emissions and price by year", "Gráfico del tope, las emisiones y el precio por año"))}"></svg>
    <div class="ct-leg"><span><span class="ct-dot" style="background:#ffd54a"></span>${L("Cap", "Tope")}</span><span><span class="ct-dot" style="background:#2bf0a0"></span>${L("Emissions", "Emisiones")}</span><span><span class="ct-dot" style="background:#ff5da2"></span>${L("Permit price ($/t)", "Precio del permiso ($/t)")}</span></div>
    <ul class="ct-log" hidden></ul><div class="fin"></div></div>`;
  host.append(root);
  const q = s => root.querySelector(s);
  const note = (t, bad) => { const n = q(".ct-note"); n.textContent = t; n.style.borderColor = bad ? "#ff5da2" : "#22345a"; };
  let viewKs = null; const ks = () => viewKs || st.ks;
  const unlock = k => { if (!st.explored[k]) { st.explored[k] = true; gain(25); scene && scene.celebrate(); return true; } return false; };

  /* ---------- HUD ---------- */
  const rank = () => { let r = RANKS[0]; RANKS.forEach(x => { if (st.xp >= x[0]) r = x; }); const nx = RANKS.find(x => x[0] > st.xp); return { name: r[1](), pct: nx ? (st.xp - r[0]) / (nx[0] - r[0]) * 100 : 100 }; };
  function renderTop() {
    const r = rank(); q(".ct-rank b").textContent = `${r.name} · ${st.xp} XP`; q(".ct-xp i").style.width = r.pct + "%";
    q(".ct-miss").innerHTML = MISSIONS.map(m => `<span class="ct-m" data-d="${st.explored[m[0]] ? 1 : 0}">${st.explored[m[0]] ? "✓ " : ""}${esc(m[1]())}</span>`).join("");
  }
  function gain(n) { st.xp += n; renderTop(); api.save(); }
  const names = () => FIRMS.map(f => NAME[f.id]());

  /* ---------- 1. the cap (no trading) ---------- */
  function drawCap() {
    const nt = noTrade(st.cap, ks()), al = allowances(st.cap);
    q("#ct-cap").value = st.cap; q(".capo").textContent = f0(st.cap) + " Mt";
    const rows = FIRMS.map((f, i) => { const r = nt.rows[i]; return `<tr><td><span class="ct-dot" style="background:${f.color}"></span>${esc(NAME[f.id]())}</td><td>${f0(f.E0)}</td><td>${f1(al[i])}</td><td>${f1(r.a)}</td><td>$${f0(r.mac)}</td><td>${usd(r.cost)}</td></tr>`; }).join("");
    q(".nt").innerHTML = `<table class="ct-tab"><thead><tr><th>${L("Firm", "Empresa")}</th><th>${L("Must cut (Mt)", "Debe reducir (Mt)")}</th><th>${L("Cost alone", "Coste sola")}</th></tr></thead><tbody>${FIRMS.map((f, i) => `<tr><td><span class="ct-dot" style="background:${f.color}"></span>${esc(NAME[f.id]())}</td><td>${f1(nt.rows[i].a)}</td><td>${usd(nt.rows[i].cost)}</td></tr>`).join("")}<tr class="tot"><td>${L("All four", "Las cuatro")}</td><td>${f1(Math.max(0, TOTAL0 - st.cap))}</td><td>${usd(nt.cost)}</td></tr></tbody></table>`;
    showScene(market(st.cap, 0, ks()), false, true);
  }
  function setCap(v) {
    viewKs = null;
    st.cap = Math.max(50, Math.min(110, v)); let msg = null;
    if (st.cap > TOTAL0 && unlock("loose")) msg = L("A cap above today's emissions never binds. Nobody needs permits, so the price is $0 and nothing changes. A cap only works if it is tight.", "Un tope por encima de las emisiones de hoy no obliga. Nadie necesita permisos, el precio es $0 y no cambia nada. Un tope solo funciona si es estricto.");
    if (st.cap < TOTAL0 && unlock("cap")) msg = L("Cap set! Each firm must cut by itself, so the costs are very uneven. Trading should fix that.", "¡Tope fijado! Cada empresa debe reducir sola, así que los costes son muy desiguales. El comercio debería arreglarlo.");
    drawCap(); drawMarket(); if (msg) note(msg); api.save();
  }

  /* ---------- 2. the market ---------- */
  function showScene(m, trading, nt) {
    const rows = nt ? noTrade(st.cap, ks()).rows.map((r, i) => ({ em: r.em, allow: r.allow, net: 0 })) : m.rows;
    scene && scene.setMarket(rows, trading);
    q(".em").textContent = f1(nt ? noTrade(st.cap, ks()).em : m.emissions) + " Mt";
    const e = nt ? noTrade(st.cap, ks()).em : m.emissions;
    q(".emb").style.width = Math.min(100, e / 110 * 100) + "%"; q(".emb").style.background = e > st.cap + 0.4 ? "#ff5da2" : "#2bf0a0"; q(".ct-capmark").style.left = (st.cap / 110 * 100) + "%";
    q(".cs").textContent = L(`Cap ${f0(st.cap)} Mt (gold line)`, `Tope ${f0(st.cap)} Mt (línea dorada)`);
    q(".pr").textContent = trading ? "$" + f1(m.p) : "—"; q(".ps").textContent = trading ? (Math.abs(m.imb) < 0.6 ? L("market clears", "mercado equilibrado") : m.imb > 0 ? L("buyers want more", "los compradores quieren más") : L("too many sellers", "sobran vendedores")) : L("no trading yet", "sin comercio aún");
  }
  function drawMarket() {
    const p = st.price, m = market(st.cap, p, ks()), imb = m.imb;
    q("#ct-pr").value = p; q(".pro").textContent = "$" + f0(p);
    q(".ct-beam i").style.transform = `rotate(${Math.max(-9, Math.min(9, imb * 0.9))}deg)`;
    const rows = FIRMS.map((f, i) => { const r = m.rows[i]; const act = r.net > 0.05 ? `<span class="ct-buy">${L("buys", "compra")} ${f1(r.net)}</span>` : r.net < -0.05 ? `<span class="ct-sell">${L("sells", "vende")} ${f1(-r.net)}</span>` : "—";
      return `<tr><td><span class="ct-dot" style="background:${f.color}"></span>${esc(NAME[f.id]())}</td><td>${f1(r.a)}</td><td>${f1(r.em)}</td><td>${f1(r.allow)}</td><td>${act}</td></tr>`; }).join("");
    q(".mk").innerHTML = `<table class="ct-tab"><thead><tr><th>${L("Firm", "Empresa")}</th><th>${L("Permit trade (Mt)", "Comercio de permisos (Mt)")}</th></tr></thead><tbody>${FIRMS.map((f, i) => { const r = m.rows[i]; const act = r.net > 0.05 ? `<span class="ct-buy">${L("buys", "compra")} ${f1(r.net)}</span>` : r.net < -0.05 ? `<span class="ct-sell">${L("sells", "vende")} ${f1(-r.net)}</span>` : "—"; return `<tr><td><span class="ct-dot" style="background:${f.color}"></span>${esc(NAME[f.id]())}</td><td>${act}</td></tr>`; }).join("")}</tbody></table>`;
    const cleared = Math.abs(imb) < 0.6 && m.buy + m.sell > 0.2;
    showScene(m, true, false);
    if (cleared) { st.found = true; if (unlock("price")) note(L(`Market clears at $${f0(p)} per tonne! Total emissions equal the cap. The gold orbs are permits moving from sellers to buyers.`, `¡El mercado se equilibra a $${f0(p)} por tonelada! Las emisiones totales igualan el tope. Las esferas doradas son permisos que van de vendedores a compradores.`)); drawCompare(m); }
    else { st.found = false; q(".cmp").innerHTML = ""; if (m.buy + m.sell < 0.2) note(L("Nobody needs to trade yet. Lower the cap below 100 Mt, then look for the price.", "Nadie necesita comerciar aún. Baja el tope por debajo de 100 Mt y busca el precio.")); else note(imb > 0 ? L("Price too low: buyers want more permits than sellers offer. Raise it.", "Precio demasiado bajo: los compradores quieren más permisos de los que se ofrecen. Súbelo.") : L("Price too high: sellers have more permits than buyers want. Lower it.", "Precio demasiado alto: los vendedores tienen más permisos de los que se quieren. Bájalo."), false); }
  }
  function drawCompare(m) {
    const nt = noTrade(st.cap, ks()); if (nt.cost <= 0.5) { q(".cmp").innerHTML = ""; return; }
    const save = nt.cost - m.cost, pc = save / nt.cost * 100; unlock("savings");
    q(".cmp").innerHTML = `<div class="ct-cmp"><div class="ct-c"><small>${L("Cost with NO trading", "Coste SIN comercio")}</small><big>${usd(nt.cost)}</big><span>${L(`Emissions ${f1(nt.em)} Mt`, `Emisiones ${f1(nt.em)} Mt`)}</span></div>
      <div class="ct-c win"><small>${L("Cost WITH trading", "Coste CON comercio")}</small><big>${usd(m.cost)}</big><span>${L(`Emissions ${f1(m.emissions)} Mt: the same`, `Emisiones ${f1(m.emissions)} Mt: las mismas`)}</span></div>
      <div class="ct-c"><small>${L("You saved", "Ahorraste")}</small><big>${usd(save)} (${f0(pc)}%)</big><span>${L("Cheap-to-clean firms cut more and sell permits", "Las empresas baratas de limpiar reducen más y venden permisos")}</span></div></div>`;
  }
  function autoPrice() { viewKs = null; const p = clearingPrice(st.cap, ks()); if (!Number.isFinite(p)) { note(L("That cap is too tight to reach even with every firm cutting 90%.", "Ese tope es demasiado estricto incluso si todas reducen un 90%."), true); return; }
    const tgt = Math.round(Math.min(120, p)), t0 = st.price, steps = reduced() ? 1 : 24; let i = 0; const tick = () => { i++; st.price = Math.round(t0 + (tgt - t0) * i / steps); drawMarket(); if (i < steps) setTimeout(tick, 22); else api.save(); }; tick(); }

  /* ---------- 3. the years ---------- */
  function chart() {
    const H = st.hist, svg = q(".ct-chart"); const W = 600, Ht = 190, px = 44, py = 14, n = Math.max(6, H.length);
    const x = i => px + (W - px - 14) * i / (n - 1 || 1), yE = v => Ht - 26 - (Ht - 26 - py) * (v - 30) / 80, yP = v => Ht - 26 - (Ht - 26 - py) * Math.min(v, 120) / 120;
    let s = [30, 50, 70, 90, 110].map(v => `<line x1="${px}" x2="${W - 10}" y1="${yE(v)}" y2="${yE(v)}" stroke="#1b2c52"/><text x="${px - 6}" y="${yE(v) + 4}" fill="#9fb2d8" font-size="11" text-anchor="end">${v}</text>`).join("");
    s += `<line x1="${px}" x2="${W - 10}" y1="${yE(70)}" y2="${yE(70)}" stroke="#2bf0a0" stroke-dasharray="4 4" opacity=".6"/><text x="${W - 12}" y="${yE(70) - 4}" fill="#2bf0a0" font-size="11" text-anchor="end">${L("goal 70 Mt", "meta 70 Mt")}</text>`;
    for (let i = 0; i < n; i++) s += `<text x="${x(i)}" y="${Ht - 8}" fill="#9fb2d8" font-size="11" text-anchor="middle">${L("Y", "A")}${i}</text>`;
    const pts = [{ year: 0, cap: 100, emissions: TOTAL0, price: 0 }, ...H], line = (k, f, c, d) => `<polyline fill="none" stroke="${c}" stroke-width="3" ${d || ""} points="${pts.map((r, i) => `${x(i)},${f(r[k])}`).join(" ")}"/>` + pts.map((r, i) => `<circle cx="${x(i)}" cy="${f(r[k])}" r="4" fill="${c}"/>`).join("");
    s += line("cap", yE, "#ffd54a", 'stroke-dasharray="7 4"') + line("emissions", yE, "#2bf0a0") + line("price", yP, "#ff5da2");
    svg.innerHTML = s;
    if (0) q(".ct-log").innerHTML = H.slice(-4).reverse().map(r => `<li>${L("Year", "Año")} ${r.year}: ${L(`cap ${f1(r.cap)} Mt, price $${f0(r.price)}/t, emissions ${f1(r.emissions)} Mt, cost ${usd(r.cost)}.`, `tope ${f1(r.cap)} Mt, precio $${f0(r.price)}/t, emisiones ${f1(r.emissions)} Mt, coste ${usd(r.cost)}.`)}</li>`).join("");
    const done = Object.keys(st.explored).length >= MISSIONS.length;
    q(".fin").innerHTML = done ? `<div class="ct-fin"><b>${L("Market complete!", "¡Mercado completado!")}</b> ${esc(rank().name)} · ${st.xp} XP. ${L("You set a cap, found the price, saw trading save money, saw a loose cap fail and cut emissions over the years. Keep experimenting: try 12% cuts, or 0%.", "Fijaste un tope, encontraste el precio, viste que comerciar ahorra dinero, que un tope flojo falla y redujiste emisiones con los años. Sigue probando: prueba recortes del 12%, o del 0%.")}</div>` : "";
    scene && scene.setTurbines(greenLevel(st.ks));
  }
  function nextYear() {
    const cut = +q("#ct-cut").value, year = st.hist.length + 1; if (year > 10) { note(L("That is ten years. Press 'Start the years again' to try a different path.", "Son diez años. Pulsa 'Empezar de nuevo los años' para probar otro camino."), true); return; }
    st.capY = st.hist.length ? st.capY * (1 - cut / 100) : st.cap * (1 - cut / 100);
    const kPre = [...st.ks], r = runYear(year, st.capY, st.ks); st.ks = r.ks; viewKs = kPre; st.hist.push(r.rec);
    const m = market(st.capY, Math.min(r.rec.price, 600), [...st.ks]);   /* picture shows this year's price on last year's costs */
    st.cap = st.capY; drawCap(); st.price = Math.min(120, Math.round(r.rec.price)); drawMarket();
    note(r.rec.price === 0 ? L(`Year ${year}: the cap is loose, the price stays $0 and nobody invests in clean technology.`, `Año ${year}: el tope es flojo, el precio sigue en $0 y nadie invierte en tecnología limpia.`)
      : L(`Year ${year}: cap ${f1(r.rec.cap)} Mt, price $${f0(r.rec.price)}/t. Firms cut to ${f1(r.rec.emissions)} Mt and clean technology got cheaper.`, `Año ${year}: tope ${f1(r.rec.cap)} Mt, precio $${f0(r.rec.price)}/t. Las empresas bajaron a ${f1(r.rec.emissions)} Mt y la tecnología limpia se abarató.`));
    if (st.hist.length >= 5 && st.hist[st.hist.length - 1].cap < st.hist[0].cap - 0.5) unlock("years");
    if (r.rec.emissions <= 70.2 && r.rec.price > 0) unlock("target");
    chart(); renderTop(); api.save(); void m;
  }
  function resetYears() { viewKs = null; st.hist = []; st.ks = [...K0]; st.cap = 100; st.capY = 100; st.price = 0; drawCap(); drawMarket(); chart(); note(L("Years reset. The cap is back at 100 Mt, today's emissions.", "Años reiniciados. El tope vuelve a 100 Mt, las emisiones de hoy.")); api.save(); }

  /* ---------- wiring ---------- */
  const cap = q("#ct-cap"); cap.addEventListener("input", () => setCap(+cap.value));
  q(".cm").addEventListener("click", () => setCap(st.cap - 2)); q(".cp").addEventListener("click", () => setCap(st.cap + 2));
  const pr = q("#ct-pr"); const setP = v => { viewKs = null; st.price = Math.max(0, Math.min(120, v)); drawMarket(); api.save(); };
  pr.addEventListener("input", () => setP(+pr.value)); q(".pm").addEventListener("click", () => setP(st.price - 1)); q(".pp").addEventListener("click", () => setP(st.price + 1));
  q(".auto").addEventListener("click", autoPrice); q(".yr").addEventListener("click", nextYear); q(".rs").addEventListener("click", resetYears);
  q("#ct-cut").value = String(st.cut); q("#ct-cut").addEventListener("change", e => { st.cut = +e.target.value; api.save(); });

  renderTop(); drawCap(); drawMarket(); chart(); note(L("Drag the valley to look around. Start by setting a cap below 100 Mt.", "Arrastra el valle para mirar alrededor. Empieza fijando un tope por debajo de 100 Mt."));
  initScene(q("canvas"), rt).then(s => {
    if (!s) { q(".ct-stage").insertAdjacentHTML("afterbegin", `<div class="ct-nogl">${L("3D is not available on this device. Everything still works with the controls below.", "El 3D no está disponible en este dispositivo. Todo funciona con los controles de abajo.")}</div>`); q("canvas").style.display = "none"; return; }
    scene = s; scene.setNames(names()); scene.setTurbines(greenLevel(st.ks)); drawCap(); drawMarket(); });
}
