// Classroom ocean model for the Whale Lab drive. Pure functions, no libraries.
// Simplified profiles shaped like real open-ocean data: a warm mixed layer, a thermocline,
// cold deep water, light that fades with depth, an oxygen minimum, and sound speed from
// the Mackenzie (1981) equation. Numbers are classroom approximations, not survey data.
const sat = x => Math.max(0, Math.min(1, x));
const sig = x => 1 / (1 + Math.exp(-x));
const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2));

export const REGIONS = {
  tropical: { id: "tropical", Ts: 28, Td: 4, zc: 110, w: 40, S0: 35.6, K: 0.045, Os: 4.6, Omin: 1.4, zO: 750, chl: 0.25, zChl: 110, wChl: 35 },
  temperate: { id: "temperate", Ts: 15, Td: 4, zc: 230, w: 75, S0: 34.9, K: 0.07, Os: 6.0, Omin: 2.2, zO: 750, chl: 1.6, zChl: 45, wChl: 30 },
  polar: { id: "polar", Ts: -1, Td: 1, zc: 160, w: 70, S0: 33.8, K: 0.1, Os: 8.2, Omin: 4.2, zO: 650, chl: 3.2, zChl: 25, wChl: 22 }
};

export const tempC = (r, z) => r.Td + (r.Ts - r.Td) * sig((r.zc - z) / r.w) / sig(r.zc / r.w);
export const salinity = (r, z) => r.S0 + (34.9 - r.S0) * (1 - Math.exp(-z / 220));
export const pressureAtm = z => 1 + z / 10;
export const lightPct = (r, z) => 100 * Math.exp(-r.K * z);
export const oxygen = (r, z) => r.Os - (r.Os - r.Omin) * bump(z, r.zO, 320) + 0.0007 * Math.max(0, z - 1300);
export const chlorophyll = (r, z) => 0.05 + r.chl * bump(z, r.zChl, r.wChl);
export function soundSpeed(T, S, D) {       // Mackenzie (1981)
  return 1448.96 + 4.591 * T - 5.304e-2 * T * T + 2.374e-4 * T ** 3 + 1.340 * (S - 35) + 1.630e-2 * D + 1.675e-7 * D * D - 1.025e-2 * T * (S - 35) - 7.139e-13 * T * D ** 3;
}
export function readings(r, z) {
  z = Math.max(0, z);
  const T = tempC(r, z), S = salinity(r, z);
  return { depth: z, pressure: pressureAtm(z), temp: T, salinity: S, oxygen: oxygen(r, z), light: lightPct(r, z), sound: soundSpeed(T, S, z), chl: chlorophyll(r, z) };
}
// the thermocline is where temperature falls fastest with depth
export const gradient = (r, z) => (tempC(r, z + 5) - tempC(r, Math.max(0, z - 5))) / 10;   // deg C per m (negative = cooling)
export const thermoclineDepth = r => r.zc;
export const inThermocline = (r, z) => Math.abs(z - r.zc) <= r.w * 0.9;
export const photicDepth = r => Math.log(100) / r.K;           // 1 % light
export const layerName = (r, z) => z < Math.min(photicDepth(r), 200) ? "sunlit" : z < 1000 ? "twilight" : "midnight";

// what each whale hunts, and where (depth range in metres) in each region
export const WHALES = {
  blue: { id: "blue", len: 24, max: 300, prey: "krill", rng: { tropical: [60, 160], temperate: [30, 120], polar: [15, 70] }, richness: { tropical: .25, temperate: .8, polar: 1 } },
  humpback: { id: "humpback", len: 15, max: 250, prey: "herring", rng: { tropical: [15, 70], temperate: [10, 70], polar: [10, 60] }, richness: { tropical: .3, temperate: .9, polar: .9 } },
  sperm: { id: "sperm", len: 16, max: 1400, prey: "squid", rng: { tropical: [500, 1000], temperate: [450, 900], polar: [400, 800] }, richness: { tropical: .9, temperate: .8, polar: .5 } },
  orca: { id: "orca", len: 8, max: 300, prey: "salmon", rng: { tropical: [10, 60], temperate: [10, 90], polar: [10, 80] }, richness: { tropical: .2, temperate: 1, polar: .6 } }
};
export const preyLayer = (whale, region) => WHALES[whale].rng[region];
export const echoMs = (rangeM, T, S, D) => 2000 * rangeM / soundSpeed(T, S, D);
export const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
