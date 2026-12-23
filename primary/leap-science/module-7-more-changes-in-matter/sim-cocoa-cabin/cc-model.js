/* Cocoa Cabin Lab - pure rules. Temperatures in C, time in sim-minutes (1 s of play = 1 min at 1x). */
export const AMB = 10;
export const WRAP = [
  { id: "bare", k: .036 },   /* plain ceramic mug */
  { id: "paper", k: .026 },  /* paper sleeve */
  { id: "wool", k: .014 },   /* knitted wool cosy */
  { id: "foam", k: .0065 },  /* foil + foam jacket */
];
export const tempAfter = (T0, k, t) => AMB + (T0 - AMB) * Math.exp(-k * t);
/* outside surface of a mug: well insulated mugs stay cool on the outside (the heat is trapped inside) */
export const surfaceT = (T, k) => AMB + (T - AMB) * Math.max(.1, Math.min(1, k / .036)) ** 1.15;
/* an ice cube (about 33 g) soaks up ~11 kJ of heat; 4.186 kJ per kg per degree for water */
export const cubeDrop = massKg => 11 / (massKg * 4.186);
export const addCube = (T, massKg) => Math.max(1.5, T - cubeDrop(massKg));
/* mixing two amounts of water: temperature is the mass-weighted average */
export const mixT = (m1, T1, m2, T2) => (m1 * T1 + m2 * T2) / (m1 + m2);
/* the four mixing trials: what the student sees happen */
export const MIX = [
  { id: "salt", a: "water", b: "salt", out: "dissolves" },
  { id: "soda", a: "vinegar", b: "soda", out: "fizzes" },
  { id: "oil", a: "water", b: "oil", out: "floats" },
  { id: "sand", a: "water", b: "sand", out: "sinks" },
];
/* spoon heating (deg per sim-minute) */
export const SRC = { candle: 14, rub: 7, sun: 4 };
export const spoonStep = (T, src, dt) => { const gain = src ? SRC[src] : 0; return Math.max(AMB, T + gain * dt - (T - AMB) * .05 * dt); };
