const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'tconv', title: 'Temperature Converter', category: 'convert', icon: 'thermometer',
  desc: 'Celsius, Fahrenheit and Kelvin',
  formula: '°F = °C × 1.8 + 32;  K = °C + 273.15',
  notes: ['Values below absolute zero are rejected.'],
  fields: [{ key: 'x', label: 'Value', neg: true, unitKey: 'u', units: U.TEMP.options, unitDefault: 'C', default: '' }],
  compute(v) {
    const x = num(v, 'x', 'Value'), c = U.TEMP.toC(v.u, x);
    if (c < -273.15 - 1e-9) throw new InputError('Temperature is below absolute zero.');
    return { results: [R('Celsius', c, '°C', v.u === 'C'), R('Fahrenheit', c * 1.8 + 32, '°F', v.u === 'F'), R('Kelvin', c + 273.15, 'K', v.u === 'K')], steps: [`°C = ${fmt(c, 8)}`, `°F = ${fmt(c, 8)} × 1.8 + 32`, `K = ${fmt(c, 8)} + 273.15`], warnings: [] };
  },
};
