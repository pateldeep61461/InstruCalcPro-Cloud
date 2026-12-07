// Unit tables. Factors convert TO the SI base unit shown in each comment.
const unitSet = (def) => ({
  f: Object.fromEntries(Object.entries(def).map(([k, [, f]]) => [k, f])),
  label: Object.fromEntries(Object.entries(def).map(([k, [l]]) => [k, l])),
  options: Object.entries(def).map(([k, [l]]) => [k, l]),
});
const GAL = 3.785411784e-3; // US gallon, m³ (exact)
const FT3 = 0.028316846592; // ft³, m³ (exact)

// → Pa. mmWC / inH2O use the conventional 9.80665 Pa per mm H2O (4 °C water).
const PRESSURE = unitSet({
  Pa: ['Pa', 1], kPa: ['kPa', 1e3], MPa: ['MPa', 1e6], bar: ['bar', 1e5], mbar: ['mbar', 100],
  psi: ['psi', 6894.757293168], kgcm2: ['kg/cm²', 98066.5], mmWC: ['mmWC', 9.80665],
  mmHg: ['mmHg', 133.322387415], inH2O: ['inH₂O', 249.0889],
});
const LENGTH = unitSet({ m: ['m', 1], mm: ['mm', 1e-3], cm: ['cm', 1e-2], in: ['in', 0.0254], ft: ['ft', 0.3048] });
const VOLUME = unitSet({ m3: ['m³', 1], L: ['L', 1e-3], gal: ['US gal', GAL], bbl: ['bbl (oil)', 0.158987294928], ft3: ['ft³', FT3] });
const FLOW = unitSet({ m3h: ['m³/h', 1 / 3600], Ls: ['L/s', 1e-3], Lmin: ['L/min', 1e-3 / 60], gpm: ['US gpm', GAL / 60], m3s: ['m³/s', 1], cfm: ['ft³/min', FT3 / 60] });
const DENSITY = unitSet({ kgm3: ['kg/m³', 1], gcm3: ['g/cm³', 1000], lbft3: ['lb/ft³', 16.01846337], sg: ['SG (water = 1)', 1000] });
const VELOCITY = unitSet({ ms: ['m/s', 1], fts: ['ft/s', 0.3048] });
const VISCOSITY = unitSet({ cP: ['cP (mPa·s)', 1e-3], Pas: ['Pa·s', 1] });
const AREA_MM2 = 1;

const toBase = (set, unit, x) => x * set.f[unit];
const fromBase = (set, unit, x) => x / set.f[unit];

const TEMP = {
  options: [['C', '°C'], ['F', '°F'], ['K', 'K']],
  toC: (u, x) => (u === 'C' ? x : u === 'F' ? (x - 32) / 1.8 : x - 273.15),
  fromC: (u, c) => (u === 'C' ? c : u === 'F' ? c * 1.8 + 32 : c + 273.15),
};

module.exports = { PRESSURE, LENGTH, VOLUME, FLOW, DENSITY, VELOCITY, VISCOSITY, TEMP, toBase, fromBase, GAL, FT3, AREA_MM2 };
