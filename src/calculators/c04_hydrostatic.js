const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
module.exports = {
  id: 'hydro', title: 'Hydrostatic Level', category: 'level', icon: 'water-percent',
  desc: 'Liquid level from gauge pressure at the tank bottom',
  formula: 'h = P / (ρ · g)',
  notes: ['Gauge pressure of the liquid column only; vapour-space pressure must be zero or cancelled.', 'Uniform density assumed (no temperature stratification).'],
  fields: [
    { key: 'p', label: 'Pressure', unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'rho', label: 'Liquid density', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'g', label: 'Gravity (m/s²)', default: '9.80665' },
  ],
  compute(v) {
    const p = num(v, 'p', 'Pressure', { gte: 0 }) * U.PRESSURE.f[v.pu];
    const rho = num(v, 'rho', 'Density', { gt: 0 }) * U.DENSITY.f[v.ru], g = num(v, 'g', 'Gravity', { gt: 0 });
    const h = K.head(p, rho, g);
    return {
      results: [R('Level', h, 'm', true), R('Level', h * 1000, 'mm'), R('Level', h / 0.3048, 'ft'), R('Level', h / 0.0254, 'in')],
      steps: [`P = ${p.toFixed(3)} Pa, ρ = ${rho} kg/m³, g = ${g} m/s²`, `h = ${p.toFixed(3)} / (${rho} × ${g}) = ${h.toFixed(5)} m`], warnings: [],
    };
  },
};
