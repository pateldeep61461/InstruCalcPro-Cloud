const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
const TC = require('../formulas/thermocouple');
module.exports = {
  id: 'opendp', title: 'Open Tank DP Level', category: 'level', icon: 'water-percent',
  desc: 'Level from DP in a vented (atmospheric) tank',
  formula: 'h = ΔP / (ρ · g)',
  notes: ['HP side at the tank bottom tap, LP side vented to atmosphere. Transmitter elevation offsets must be removed or entered through zero calibration.', 'Uniform density assumed.'],
  fields: [
    { key: 'dp', label: 'Differential pressure', unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'rho', label: 'Liquid density', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'g', label: 'Gravity (m/s²)', default: '9.80665' },
    { key: 'span', label: 'Measured span height (optional)', optional: true, unitKey: 'lu', units: [['m', 'm'], ['mm', 'mm'], ['ft', 'ft'], ['in', 'in']], unitDefault: 'm' },
  ],
  compute(v) {
    const dp = num(v, 'dp', 'Differential pressure', { gte: 0 }) * U.PRESSURE.f[v.pu], rho = num(v, 'rho', 'Density', { gt: 0 }) * U.DENSITY.f[v.ru], g = num(v, 'g', 'Gravity', { gt: 0 });
    const h = K.head(dp, rho, g), sp = num(v, 'span', 'Span', { optional: true, gt: 0 }), res = [R('Level', h, 'm', true), R('Level', h / 0.3048, 'ft'), R('Level', h * 1000, 'mm')];
    if (sp !== null) res.push(R('Level', (h / (sp * U.LENGTH.f[v.lu])) * 100, '% of span', true));
    return { results: res, steps: [`h = ${dp.toFixed(3)} / (${rho} × ${g}) = ${h.toFixed(5)} m`], warnings: [] };
  },
};
