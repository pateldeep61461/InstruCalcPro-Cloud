const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const RTD = require('../formulas/rtd');
module.exports = {
  id: 'pt100', title: 'PT100 Resistance', category: 'temperature', icon: 'thermometer-lines',
  desc: 'RTD temperature ⇄ resistance (IEC 60751)',
  formula: 'R = R0 (1 + A t + B t²)  [t ≥ 0];  R = R0 [1 + A t + B t² + C (t − 100) t³]  [t < 0]',
  notes: ['A = 3.9083e-3, B = −5.775e-7, C = −4.183e-12 (α = 0.00385 platinum).', 'Valid −200 to 850 °C. Tolerance classes (A, B…) are not applied.', 'Resistance → temperature is exact (quadratic) for t ≥ 0 and Newton-solved below 0 °C.'],
  fields: [
    { key: 'r0', type: 'select', label: 'Sensor', options: [['100', 'Pt100'], ['1000', 'Pt1000']], default: '100' },
    { key: 'mode', type: 'select', label: 'Direction', options: [['t2r', 'Temperature → Ω'], ['r2t', 'Ω → Temperature']], default: 't2r' },
    { key: 't', label: 'Temperature (°C)', neg: true, showIf: (v) => v.mode === 't2r' },
    { key: 'r', label: 'Resistance (Ω)', showIf: (v) => v.mode === 'r2t' },
  ],
  compute(v) {
    const r0 = Number(v.r0);
    if (v.mode === 't2r') {
      const t = num(v, 't', 'Temperature', { gte: RTD.T_MIN, lte: RTD.T_MAX });
      const r = RTD.rtdResistance(t, r0);
      return { results: [R('Resistance', r, 'Ω', true), R('Ratio R / R0', r / r0, '')], steps: [t >= 0 ? `R = ${r0} × (1 + 3.9083e-3 × ${t} − 5.775e-7 × ${t}²) = ${r.toFixed(4)} Ω` : `R = ${r0} × [1 + A t + B t² + C (t − 100) t³] = ${r.toFixed(4)} Ω`], warnings: [] };
    }
    const r = num(v, 'r', 'Resistance', { gt: 0 }); const t = RTD.rtdTemperature(r, r0);
    return { results: [R('Temperature', t, '°C', true), R('Temperature', t * 1.8 + 32, '°F')], steps: [t >= 0 ? `t = [−A + √(A² − 4B(1 − R/R0))] / 2B = ${t.toFixed(4)} °C` : `Newton iteration on the CVD polynomial → ${t.toFixed(4)} °C`], warnings: [] };
  },
};
