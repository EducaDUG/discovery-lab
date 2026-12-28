/* Honey Valley: pure business + ecology rules (model values, not real measurements). */
export const FRAMES = [96, 90, 58, 86, 34, 93, 72, 82]; // % of cells capped on each frame
export const moisture = capped => Math.round((16.8 + (100 - capped) * 0.07) * 10) / 10; // % water
export const GEAR = [
  { id: "veil", ok: true }, { id: "gloves", ok: true }, { id: "smoker", ok: true }, { id: "tool", ok: true },
  { id: "course", ok: true }, { id: "register", ok: true },
  { id: "perfume", ok: false }, { id: "fleece", ok: false }, { id: "radio", ok: false }
];
/* One season in the valley: a fixed amount of flower food is shared by all bees. */
export function season(hives, plots, nests) {
  const food = 150 + 60 * plots;                 // flower food units
  const hiveNeed = 20 * hives;
  const wildHome = 30 + 15 * nests;              // wild bees that could live here
  const share = Math.min(1, food / (hiveNeed + wildHome));
  const perHive = Math.round(40 * Math.pow(share, 1.6));
  const honey = perHive * hives;                 // spare kg after the bees keep their winter stores
  const wild = Math.round(wildHome * share * share);
  const pollination = Math.min(100, Math.round((hives * 9 + wild * 0.6) * Math.min(1, share + 0.25)));
  return { hives, plots, nests, perHive, honey, wild, wildHome, share, pollination, jars: honey * 2 };
}
export const wildHealthy = s => s.share > 0.92 && s.plots >= 2;
export function quality(x) { // 0..100 from how the honey was harvested and processed
  let q = 100;
  q -= Math.max(0, (x.water || 18) - 18) * 14;   // watery honey can ferment
  q -= x.cracked ? 14 : 0;
  q -= x.strained ? 0 : 18;
  q -= Math.min(16, (x.fillError || 0) * 0.8);
  return Math.max(30, Math.round(q));
}
export function stall(s, q, price) {
  const appetite = Math.max(0, Math.min(1.2, (22 - price) / 12));
  const nature = wildHealthy(s) ? 1.15 : 1;
  const wanted = Math.round(900 * Math.pow(q / 85, 3) * appetite * nature);
  const sold = Math.min(s.jars, wanted);
  return { wanted, sold, revenue: sold * price, left: s.jars - sold, nature: nature > 1 };
}
export function costs(s) {
  const list = { hives: 150 * s.hives, plots: 200 * s.plots, nests: 40 * s.nests, jars: s.jars, setup: 600 };
  list.total = list.hives + list.plots + list.nests + list.jars + list.setup;
  return list;
}
export const FAMILY_NEED = 3000, WAGE = 1500;
export const helperNeeded = s => s.hives > 6;
