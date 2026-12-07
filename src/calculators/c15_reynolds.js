const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'reynolds', title: 'Reynolds Number', category: 'flow', icon: 'sine-wave',
  desc: 'Re and flow regime for full circular pipes',
  formula: 'Re = ρ · v · D / μ',
  notes: ['Regime criteria used (full circular pipe): Re < 2300 laminar, 2300–4000 transitional, > 4000 turbulent.', 'Transition limits vary with pipe roughness and disturbances.'],
  fields: [
    { key: 'rho', label: 'Density', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'vel', label: 'Velocity', unitKey: 'vu', units: U.VELOCITY.options, unitDefault: 'ms' },
    { key: 'D', label: 'Pipe internal diameter', unitKey: 'lu', units: [['mm', 'mm'], ['in', 'in'], ['m', 'm'], ['ft', 'ft']], unitDefault: 'mm' },
    { key: 'mu', label: 'Dynamic viscosity', unitKey: 'muU', units: U.VISCOSITY.options, unitDefault: 'cP', default: '1' },
  ],
  compute(v) {
    const rho = num(v, 'rho', 'Density', { gt: 0 }) * U.DENSITY.f[v.ru], vel = num(v, 'vel', 'Velocity', { gt: 0 }) * U.VELOCITY.f[v.vu];
    const D = num(v, 'D', 'Diameter', { gt: 0 }) * U.LENGTH.f[v.lu], mu = num(v, 'mu', 'Viscosity', { gt: 0 }) * U.VISCOSITY.f[v.muU];
    const re = K.reynolds(rho, vel, D, mu), regime = re < 2300 ? 'Laminar' : re <= 4000 ? 'Transitional' : 'Turbulent';
    return { results: [R('Reynolds number', re, '', true), R('Flow regime', regime, '', true)], steps: [`Re = ${rho} × ${vel.toFixed(4)} × ${D.toFixed(5)} / ${mu}`, `Re = ${fmt(re, 6)} → ${regime}`], warnings: regime === 'Transitional' ? ['Flow is in the transitional band; behaviour is unstable and unpredictable.'] : [] };
  },
};
