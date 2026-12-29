// Headless balance test for Nature Positive: reckless, conservation-only and balanced strategies on the same seed.
// usage: node tools/test-nature-positive.mjs [-v]
import fs from "fs"; import os from "os"; import path from "path"; import { pathToFileURL } from "url";
const dir = "secondary/us-pathway/high-school/environmental-science/sim-nature-positive";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "np-"));
for (const f of ["np-data.js", "np-sim.js"]) fs.writeFileSync(path.join(tmp, f.replace(".js", ".mjs")), fs.readFileSync(path.join(dir, f), "utf8").replace(/np-data\.js\?v=\d+/g, "np-data.mjs"));
const S = await import(pathToFileURL(path.join(tmp, "np-sim.mjs")));
const { T, N, SPECIES } = await import(pathToFileURL(path.join(tmp, "np-data.mjs")));
const verbose = process.argv.includes("-v");
const only = process.argv.slice(2).find((a) => a !== "-v");   // run one strategy, so the three can run in parallel

const spots = (s, type, score) => s.tiles.map((k, i) => i).filter((i) => S.preview(s, type, i).ok).sort((a, b) => score(s, b) - score(s, a));
const distHall = (s, i) => Math.hypot(i % N - s.hall % N, Math.floor(i / N) - Math.floor(s.hall / N));
const clean = (s, i) => -distHall(s, i) - S.habitatValue(s.tiles[i]) * 12 - (S.around(i, 2).some((j) => s.tiles[j].t === T.RIVER) ? 4 : 0);
function put(s, type, score = clean) { if (!S.canPay(s, S.costOf(type))) return false; const l = spots(s, type, score); return l.length ? S.build(s, type, l[0]).ok : false; }
const count = (s, t) => s.tiles.filter((k) => k.b === t).length;
function zoneSome(s, kind, n, score) { const l = s.tiles.map((k, i) => i).filter((i) => S.zoneCheck(s, kind, i).ok && !S.zoneCheck(s, kind, i).warn).sort((a, b) => score(s, b) - score(s, a)); let d = 0; for (const i of l) { if (d >= n || s.cash < 260) break; if (S.zone(s, kind, i).ok) d++; } }

function balanced(s) {
  const y = s.year, cap = S.capacity(s), farms = count(s, "farm");
  if (farms * 15 < s.pop + 12) put(s, "farm");
  if (cap - s.pop < 4 && s.pop < 56) put(s, "house", (s, i) => clean(s, i));
  const need = [["forester", 1, 1], ["sawmill", 1, 2], ["market", 1, 3], ["nursery", 1, 6], ["quarry", 2, 1], ["forester", 2, 8], ["sawmill", 2, 10], ["store", 1, 9], ["school", 1, 11], ["claypit", 1, 12], ["brick", 1, 13], ["lodge", 1, 16], ["school", 2, 26], ["lodge", 2, 30]];
  for (const [t, n, from] of need) if (y >= from && count(s, t) < n && s.cash > 180) { put(s, t, t === "forester" ? (s, i) => S.around(i, 5).filter((j) => s.tiles[j].t === T.MANAGED || s.tiles[j].t === T.PLANT).length * 2 + clean(s, i) : clean); break; }
  if (y >= 1) zoneSome(s, "protect", y < 3 ? 14 : 2, (s, i) => (s.tiles[i].t === T.ANCIENT ? 5 : S.habitatValue(s.tiles[i])));
  if (y >= 3 && y % 2) zoneSome(s, "buffer", 4, (s, i) => -Math.floor(i / N));
  if (y >= 5) zoneSome(s, "meadow", 1, (s, i) => (s.tiles[i].t === T.BARE ? 9 : 0) - distHall(s, i) * 0.01);
  if (y >= 7) zoneSome(s, "woodland", s.cash > 500 ? 4 : 1, (s, i) => (s.tiles[i].t === T.BARE ? 9 : s.tiles[i].t === T.QUARRY ? 8 : -9) + S.nb4(i).filter((j) => s.tiles[j].t === T.NATIVE || s.tiles[j].t === T.ANCIENT).length);
  if (y >= 8 && s.cash > 400) zoneSome(s, "wetland", 1, (s, i) => (s.tiles[i].t === T.BARE ? 9 : s.tiles[i].t === T.QUARRY ? 8 : -5));
  if (y === 4 || y === 14) zoneSome(s, "plant", 3, (s, i) => (s.tiles[i].t === T.BARE ? -9 : 0) - distHall(s, i));
}
function reckless(s) {
  if (count(s, "farm") * 14 < s.pop + 20) put(s, "farm", (s, i) => S.habitatValue(s.tiles[i]) * 3 - distHall(s, i) * 0.1);
  if (S.capacity(s) - s.pop < 8) put(s, "house", (s, i) => S.habitatValue(s.tiles[i]) * 3 - distHall(s, i) * 0.1);
  for (const t of ["sawmill", "market", "quarry", "claypit", "mine", "brick", "forester", "farm", "farm"]) if (count(s, t) < 3) put(s, t, (s, i) => S.habitatValue(s.tiles[i]) * 3);
  s.tiles.forEach((k, i) => { if (s.cash > 100 && S.zoneCheck(s, "managed", i).ok && k.t === T.NATIVE) S.zone(s, "managed", i); });
}
function greenOnly(s) { zoneSome(s, "protect", 40, (s, i) => S.habitatValue(s.tiles[i])); zoneSome(s, "woodland", 10, (s, i) => (s.tiles[i].t === T.BARE ? 9 : 0)); zoneSome(s, "buffer", 6, () => 0); }

let fail = 0;
for (const [name, bot, mustWin] of [["balanced", balanced, true], ["reckless", reckless, false], ["conservation-only", greenOnly, false]].filter((r) => !only || r[0] === only)) {
  const s = S.newGame();
  while (!s.finished) { bot(s); S.tick(s); if (verbose && name === "balanced" && s.year % 5 === 0) console.log(s.year, "cash", s.cash, "pop", s.pop, "wb", s.wellbeing, "flow", s.last.flow, "rev", s.last.rev, "nat", s.ix.nature, "hab", Math.round(s.ix.habPct), "spec", Math.round(s.ix.spec), "func", Math.round(s.ix.func), "w", Math.round(s.ix.water), "con", Math.round(s.ix.connectivity), SPECIES.map((p) => s.sp[p.id].n).join("/")); }
  const g = s.gates, won = S.won(s);
  console.log(`${name}: ${won ? "WIN" : "LOSE"} cash ${s.cash} pop ${s.pop} nature ${s.ix.nature} species ${SPECIES.map((p) => `${p.id} ${s.sp[p.id].n}/${s.sp[p.id].n0}`).join(", ")}`);
  for (const k of ["economy", "community", "nature"]) { const bad = g[k].list.filter((x) => !x[0]).map((x) => x[1][0]); if (bad.length) console.log(`   ${k} fails: ${bad.join("; ")}`); }
  const rt = S.deserialize(JSON.parse(JSON.stringify(S.serialize(s))));
  if (rt.ix.nature !== s.ix.nature || rt.history.length !== s.history.length) { console.log("SAVE/LOAD MISMATCH"); fail++; }
  if (won !== mustWin) fail++;
}
console.log(fail ? `FAILED (${fail})` : "ALL OK");
process.exit(fail ? 1 : 0);
