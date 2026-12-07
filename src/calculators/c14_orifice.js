const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'orifice', title: 'Orifice Plate Flow Estimator', category: 'flow', icon: 'pipe',
  desc: 'Simplified orifice mass / volume flow estimate',
  formula: 'qm = Cd · E · ε · (π/4) d² · √(2 ΔP ρ),   E = 1 / √(1 − β⁴),   β = d / D',
  notes: ['This is a simplified ESTIMATE, not an ISO 5167 calculation.', 'Cd and ε are user-supplied constants. ISO 5167-2 derives Cd iteratively (Reader-Harris/Gallagher) from β and Reynolds number, and ε from ΔP/P1, β and isentropic exponent.', 'Use ε = 1 for liquids. For gases, take ε from a verified source.', 'Do not use for custody transfer or safety-critical sizing.'],
  fields: [
    { key: 'D', label: 'Pipe internal diameter', unitKey: 'lu', units: [['mm', 'mm'], ['in', 'in'], ['m', 'm']], unitDefault: 'mm' },
    { key: 'd', label: 'Orifice bore diameter', unitKey: 'lu' },
    { key: 'dp', label: 'Differential pressure', unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'rho', label: 'Fluid density (at flowing conditions)', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'cd', label: 'Discharge coefficient Cd', default: '0.61' },
    { key: 'eps', label: 'Expansibility factor ε', default: '1' },
  ],
  compute(v) {
    const lf = U.LENGTH.f[v.lu], D = num(v, 'D', 'Pipe diameter', { gt: 0 }) * lf, d = num(v, 'd', 'Orifice diameter', { gt: 0 }) * lf;
    if (d >= D) throw new InputError('Orifice bore must be smaller than the pipe diameter.');
    const dp = num(v, 'dp', 'Differential pressure', { gt: 0 }) * U.PRESSURE.f[v.pu], rho = num(v, 'rho', 'Density', { gt: 0 }) * U.DENSITY.f[v.ru];
    const Cd = num(v, 'cd', 'Cd', { gt: 0, lte: 1 }), eps = num(v, 'eps', 'ε', { gt: 0, lte: 1 });
    const o = K.orificeMassFlow({ D, d, dp, rho, Cd, eps }), warnings = ['Simplified estimate only — not a complete ISO 5167 calculation.'];
    if (o.beta < 0.1 || o.beta > 0.75) warnings.push(`β = ${o.beta.toFixed(3)} is outside the typical ISO 5167-2 range (0.1–0.75).`);
    if (D < 0.05 || D > 1) warnings.push('Pipe diameter is outside the ISO 5167-2 range (50–1000 mm).');
    if (d < 0.0125) warnings.push('Bore is below the ISO 5167-2 minimum of 12.5 mm.');
    return { results: [R('Mass flow', o.qm * 3600, 'kg/h', true), R('Volume flow', (o.qm / rho) * 3600, 'm³/h', true), R('Mass flow', o.qm, 'kg/s'), R('Diameter ratio β', o.beta, ''), R('Velocity-of-approach factor E', o.E, '')],
      steps: [`β = ${(d * 1000).toFixed(3)} / ${(D * 1000).toFixed(3)} = ${o.beta.toFixed(5)}`, `E = 1 / √(1 − β⁴) = ${o.E.toFixed(5)}`, `qm = ${Cd} × ${o.E.toFixed(5)} × ${eps} × ${K.circleArea(d).toExponential(4)} × √(2 × ${dp.toFixed(1)} × ${rho}) = ${o.qm.toFixed(5)} kg/s`], warnings };
  },
};
