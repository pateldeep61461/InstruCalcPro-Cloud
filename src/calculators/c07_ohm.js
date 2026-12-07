const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
const f = (key, label, units, def) => ({ key, label, optional: true, unitKey: key + 'U', units, unitDefault: def });
module.exports = {
  id: 'ohm', title: "Ohm's Law", category: 'electrical', icon: 'omega',
  desc: 'Solve V, I, R and P from any two known values',
  formula: 'V = I·R;  P = V·I = I²R = V²/R',
  notes: ['Enter exactly two values; the other two are calculated. DC / resistive loads only.'],
  fields: [
    f('V', 'Voltage', [['V', 'V'], ['mV', 'mV']], 'V'), f('I', 'Current', [['A', 'A'], ['mA', 'mA']], 'A'),
    f('Rr', 'Resistance', [['ohm', 'Ω'], ['kohm', 'kΩ']], 'ohm'), f('P', 'Power', [['W', 'W'], ['mW', 'mW']], 'W'),
  ],
  compute(v) {
    const sc = { V: 1, mV: 1e-3, A: 1, mA: 1e-3, ohm: 1, kohm: 1e3, W: 1, mW: 1e-3 };
    const get = (k, l, uk) => { const x = num(v, k, l, { optional: true, gt: 0 }); return x === null ? null : x * sc[v[uk]]; };
    let V = get('V', 'Voltage', 'VU'), I = get('I', 'Current', 'IU'), Rr = get('Rr', 'Resistance', 'RrU'), P = get('P', 'Power', 'PU');
    const given = [V, I, Rr, P].filter((x) => x !== null).length;
    if (given !== 2) throw new InputError('Enter exactly two known values (leave the others empty).');
    let step;
    if (V !== null && I !== null) { Rr = V / I; P = V * I; step = 'R = V / I;  P = V × I'; }
    else if (V !== null && Rr !== null) { I = V / Rr; P = (V * V) / Rr; step = 'I = V / R;  P = V² / R'; }
    else if (V !== null && P !== null) { I = P / V; Rr = (V * V) / P; step = 'I = P / V;  R = V² / P'; }
    else if (I !== null && Rr !== null) { V = I * Rr; P = I * I * Rr; step = 'V = I × R;  P = I² × R'; }
    else if (I !== null && P !== null) { V = P / I; Rr = P / (I * I); step = 'V = P / I;  R = P / I²'; }
    else { V = Math.sqrt(P * Rr); I = Math.sqrt(P / Rr); step = 'V = √(P × R);  I = √(P / R)'; }
    return { results: [R('Voltage', V, 'V', true), R('Current', I, 'A', true), R('Current', I * 1000, 'mA'), R('Resistance', Rr, 'Ω', true), R('Power', P, 'W', true)], steps: [step], warnings: [] };
  },
};
