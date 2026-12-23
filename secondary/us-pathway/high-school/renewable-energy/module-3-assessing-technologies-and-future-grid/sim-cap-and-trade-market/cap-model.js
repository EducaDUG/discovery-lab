/* Cap & Trade Market: pure rules (no DOM, no 3D). Units: emissions in Mt CO2, price in $/t, money in $ million.
   Each firm has a linear marginal abatement cost (MAC): the t-th Mt it removes costs k * (Mt already removed) $/t.
   Cutting a Mt in total costs 0.5 * k * a^2 ($M). Cheap-to-clean firms have a small k. */
export const FIRMS = [
  { id: "power", E0: 40, k: 4,    color: "#ffb454" },
  { id: "paper", E0: 15, k: 7.5,  color: "#7be0a0" },
  { id: "steel", E0: 25, k: 15,   color: "#9fb2d8" },
  { id: "cement", E0: 20, k: 25,  color: "#e58a6f" },
];
export const TOTAL0 = FIRMS.reduce((s, f) => s + f.E0, 0);        // 100 Mt, business as usual
export const MAXCUT = 0.9;                                         // a firm can never remove more than 90% of its emissions
export const K0 = FIRMS.map(f => f.k);
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* abatement a firm chooses at carbon price p */
export const abateAt = (f, k, p) => Math.min(p / k, MAXCUT * f.E0);
/* free allocation: every firm gets the same % of its baseline emissions as permits */
export const allowances = cap => FIRMS.map(f => f.E0 * cap / TOTAL0);

/* NO trading: each firm must cut the gap between its baseline and its own allowance by itself */
export function noTrade(cap, ks = K0) {
  const al = allowances(cap);
  const rows = FIRMS.map((f, i) => { const need = Math.max(0, f.E0 - al[i]); const a = Math.min(need, MAXCUT * f.E0); return { id: f.id, allow: al[i], a, mac: ks[i] * a, cost: 0.5 * ks[i] * a * a, em: f.E0 - a }; });
  return { rows, cost: rows.reduce((s, r) => s + r.cost, 0), em: rows.reduce((s, r) => s + r.em, 0), maxMac: Math.max(...rows.map(r => r.mac)) };
}

/* demand minus supply of permits at price p, in Mt: positive = more wanted than offered (price too low) */
export function imbalance(cap, p, ks = K0) {
  let em = 0; FIRMS.forEach((f, i) => { em += f.E0 - abateAt(f, ks[i], p); });
  return em - cap;
}

/* the price where the market clears (bisection); 0 when the cap does not bind */
export function clearingPrice(cap, ks = K0) {
  if (imbalance(cap, 0, ks) <= 0) return 0;
  const reach = FIRMS.reduce((s, f) => s + MAXCUT * f.E0, 0);
  if (cap < TOTAL0 - reach) return Infinity;
  let lo = 0, hi = 2000;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (imbalance(cap, mid, ks) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/* full picture of the market at price p */
export function market(cap, p, ks = K0) {
  const al = allowances(cap);
  const rows = FIRMS.map((f, i) => {
    const a = abateAt(f, ks[i], p), em = f.E0 - a, net = em - al[i];          // net > 0: buys permits, net < 0: sells
    const abate$ = 0.5 * ks[i] * a * a;
    return { id: f.id, color: f.color, base: f.E0, allow: al[i], a, em, net, abate$, pay$: p * net, cost: abate$ + p * net, mac: ks[i] * a };
  });
  const emissions = rows.reduce((s, r) => s + r.em, 0), cost = rows.reduce((s, r) => s + r.abate$, 0);
  const buy = rows.reduce((s, r) => s + Math.max(0, r.net), 0), sell = rows.reduce((s, r) => s - Math.min(0, r.net), 0);
  return { rows, emissions, cost, buy, sell, imb: buy - sell, p };
}

/* innovation: a carbon price makes clean technology cheaper (learning by doing). No price, no change. */
export function innovate(ks, p) {
  const rate = 0.07 * Math.min(p / 40, 1.5);
  return ks.map((k, i) => Math.max(K0[i] * 0.3, k * (1 - rate)));
}
/* how many wind turbines "grew" on the hills: 0..6 from how much cheaper cleaning has become */
export const greenLevel = ks => Math.round(ks.reduce((s, k, i) => s + (1 - k / K0[i]), 0) / ks.length * 10);

/* one year of the market: returns the record and the new cost curve */
export function runYear(year, cap, ks) {
  const p = clearingPrice(cap, ks);
  const price = Number.isFinite(p) ? p : 999;
  const m = market(cap, Number.isFinite(p) ? p : 2000, ks);
  return { rec: { year, cap, price, emissions: m.emissions, cost: m.cost, unused: Math.max(0, cap - m.emissions) }, ks: innovate(ks, price) };
}
