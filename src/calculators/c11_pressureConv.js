const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'pconv', title: 'Pressure Unit Converter', category: 'convert', icon: 'swap-horizontal',
  desc: 'Pa, kPa, MPa, bar, mbar, psi, kg/cm², mmWC, mmHg, inH₂O',
  formula: 'P(target) = P(source) × factor(source→Pa) / factor(target→Pa)',
  notes: ['Pressure types (gauge vs absolute) are not converted; add or subtract atmospheric pressure yourself.', 'mmWC and inH₂O use water at 4 °C (9.80665 Pa per mm); mmHg uses 133.322387 Pa.'],
  fields: [{ key: 'x', label: 'Value', neg: true, unitKey: 'u', units: U.PRESSURE.options, unitDefault: 'bar', default: '1' }],
  compute(v) {
    const x = num(v, 'x', 'Value'), pa = x * U.PRESSURE.f[v.u];
    return { results: U.PRESSURE.options.map(([k, l]) => R(l, pa / U.PRESSURE.f[k], '', k === v.u)), steps: [`${x} ${U.PRESSURE.label[v.u]} = ${fmt(pa, 8)} Pa`], warnings: [] };
  },
};
