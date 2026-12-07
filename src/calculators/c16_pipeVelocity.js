const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'pipevel', title: 'Pipe Flow Velocity', category: 'flow', icon: 'water',
  desc: 'Mean velocity from volumetric flow and pipe ID',
  formula: 'v = Q / A,   A = π D² / 4',
  notes: ['Mean (bulk) velocity for a full pipe; use actual (flowing) volumetric flow.'],
  fields: [
    { key: 'q', label: 'Volumetric flow', unitKey: 'qu', units: U.FLOW.options, unitDefault: 'm3h' },
    { key: 'D', label: 'Pipe internal diameter', unitKey: 'lu', units: [['mm', 'mm'], ['in', 'in'], ['m', 'm'], ['ft', 'ft']], unitDefault: 'mm' },
  ],
  compute(v) {
    const q = num(v, 'q', 'Flow', { gt: 0 }) * U.FLOW.f[v.qu], D = num(v, 'D', 'Diameter', { gt: 0 }) * U.LENGTH.f[v.lu];
    const a = K.circleArea(D), vel = q / a;
    return { results: [R('Velocity', vel, 'm/s', true), R('Velocity', vel / 0.3048, 'ft/s'), R('Flow area', a * 1e4, 'cm²')], steps: [`A = π × ${D.toFixed(5)}² / 4 = ${a.toExponential(5)} m²`, `v = ${q.toExponential(5)} / ${a.toExponential(5)} = ${vel.toFixed(4)} m/s`], warnings: [] };
  },
};
