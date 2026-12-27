// Every simulation needs its own badge logo (CLAUDE.md 29). Run: node tools/check-logos.mjs
import fs from "node:fs";
const m = await import("data:text/javascript," + encodeURIComponent(fs.readFileSync("engine/logos.js", "utf8")));
const ids = new Set();
(function walk(o) {
  if (!o || typeof o !== "object") return;
  if (o.type === "simulation") ids.add(o.id);
  Object.values(o).forEach(walk);
})(JSON.parse(fs.readFileSync("data/subjects.json", "utf8")));
const missing = [...ids].filter((i) => !m.logoSvg(i));
const art = Object.values(m.LOGOS).map((e) => e[3]);
const copies = art.length - new Set(art).size;
const bad = [...ids].filter((i) => (m.logoSvg(i) || "").includes('"undefined"'));
if (bad.length) console.log("broken badge shape: " + bad.join(", "));
console.log(`${ids.size} simulations, ${missing.length} without a logo, ${copies} duplicated`);
if (missing.length) console.log(missing.join("\n"));
process.exit(missing.length || copies || bad.length ? 1 : 0);
