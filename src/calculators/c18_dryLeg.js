const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
const TC = require('../formulas/thermocouple');
module.exports = {
  id: 'drydp', title: 'Closed Tank DP — Dry Leg', category: 'level', icon: 'cylinder',
  desc: 'Level from HP and LP pressures with an empty reference leg',
  formula: 'ΔP = P_HP − P_LP;   h = ΔP / (ρ · g)',
  notes: ['Dry leg assumed completely empty (no condensate); its gas head is neglected.', 'Both pressures must be the same type (both gauge or both absolute).'],
  fields: [
    { key: 'ph', label: 'High-side pressure', unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'pl', label: 'Low-side pressure', unitKey: 'pu' },
    { key: 'rho', label: 'Liquid density', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'g', label: 'Gravity (m/s²)', default: '9.80665' },
    { key: 'span', label: 'Measured span height (optional)', optional: true, unitKey: 'lu', units: [['m', 'm'], ['mm', 'mm'], ['ft', 'ft'], ['in', 'in']], unitDefault: 'm' },
  ],
  compute(v) {
    const f = U.PRESSURE.f[v.pu], ph = num(v, 'ph', 'High-side pressure', { gte: 0 }) * f, pl = num(v, 'pl', 'Low-side pressure', { gte: 0 }) * f;
    if (ph < pl) throw new InputError('High-side pressure must be equal to or greater than low-side pressure.');
    const rho = num(v, 'rho', 'Density', { gt: 0 }) * U.DENSITY.f[v.ru], g = num(v, 'g', 'Gravity', { gt: 0 }), dp = ph - pl, h = K.head(dp, rho, g);
    const sp = num(v, 'span', 'Span', { optional: true, gt: 0 }), res = [R('Level', h, 'm', true), R('Level', h / 0.3048, 'ft'), R('ΔP', dp / f, U.PRESSURE.label[v.pu])];
    if (sp !== null) res.push(R('Level', (h / (sp * U.LENGTH.f[v.lu])) * 100, '% of span', true));
    return { results: res, steps: [`ΔP = ${(ph / 1000).toFixed(4)} − ${(pl / 1000).toFixed(4)} = ${(dp / 1000).toFixed(4)} kPa`, `h = ${dp.toFixed(3)} / (${rho} × ${g}) = ${h.toFixed(5)} m`], warnings: [] };
  },
};
