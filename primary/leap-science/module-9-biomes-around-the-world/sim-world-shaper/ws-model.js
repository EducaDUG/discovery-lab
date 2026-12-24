/* World Shaper rules: warmth + rain + sea level make a biome; animals are happy only in the right one. */
export function biomeOf(w, r, s) {
  if (s > 60) return "aquatic";
  if (w < 34) return r > 66 ? "forest" : "tundra";
  if (w < 67) return r > 55 ? "forest" : "grassland";
  return r < 34 ? "desert" : r < 67 ? "grassland" : "forest";
}
export const forestKind = w => w < 34 ? "pine" : w < 67 ? "leafy" : "rain";
/* need: biome, optional warmth band [min,max] */
export const ANIMALS = {
  camel: { b: "desert" }, lizard: { b: "desert" },
  bear: { b: "tundra" }, fox: { b: "tundra" },
  deer: { b: "forest", w: [0, 66] }, monkey: { b: "forest", w: [67, 100] },
  zebra: { b: "grassland" }, lion: { b: "grassland", w: [50, 100] },
  fish: { b: "aquatic" }, turtle: { b: "aquatic", w: [50, 100] },
};
export function feel(id, w, r, s) {
  const a = ANIMALS[id], b = biomeOf(w, r, s);
  if (a.b === "aquatic" && b !== "aquatic") return "nowater";
  if (a.b !== "aquatic" && b === "aquatic") return "flood";
  if (a.w && w < a.w[0]) return "cold";
  if (b === a.b) return a.w && w > a.w[1] ? "hot" : "happy";
  if (a.b === "desert") return w < 67 ? "cold" : "wet";
  if (a.b === "tundra") return w >= 34 ? "hot" : "wet";
  if (a.b === "forest") return a.w[0] > w ? "cold" : "dry";
  return w < 34 ? "cold" : r >= 55 ? "wet" : "dry";
}
