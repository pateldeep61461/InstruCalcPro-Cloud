const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
module.exports = {
  id: 'dpFlow', title: 'DP to Flow', category: 'flow', icon: 'waves',
  desc: 'Differential pressure to flow with square-root extraction',
  formula: 'Q = Qmax × √(ΔP / ΔPmax)',
  notes: ['Assumes constant density, Cd and expansibility across the range (flow ∝ √ΔP).', 'Square-root extraction is not applied when "Linear" is selected.'],
  fields: [
    { key: 'dp', label: 'Differential pressure', unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'dpMax', label: 'ΔP at maximum flow (URV)', unitKey: 'pu', default: '' },
    { key: 'qMax', label: 'Maximum flow', default: '' },
    { key: 'qUnit', type: 'text', label: 'Flow unit (label)', default: 'm³/h' },
    { key: 'ext', type: 'select', label: 'Signal characteristic', options: [['sqrt', 'Square-root (Q ∝ √ΔP)'], ['linear', 'Linear (Q ∝ ΔP)']], default: 'sqrt' },
  ],
  compute(v) {
    const dp = num(v, 'dp', 'Differential pressure', { gte: 0 }), dpMax = num(v, 'dpMax', 'ΔP at maximum flow', { gt: 0 });
    const qMax = num(v, 'qMax', 'Maximum flow', { gt: 0 });
    const frac = dp / dpMax, ff = v.ext === 'linear' ? frac : Math.sqrt(frac);
    const warnings = [];
    if (frac > 1) warnings.push('ΔP exceeds the range; flow is above Qmax (extrapolated).');
    if (v.ext !== 'linear' && ff < 0.1) warnings.push('Below 10 % flow, square-root signals are very sensitive to noise and offset.');
    return {
      results: [R('Flow', qMax * ff, v.qUnit || '', true), R('Flow', ff * 100, '% of Qmax'), R('ΔP', frac * 100, '% of ΔPmax'), R('Flow-scaled loop current', 4 + 16 * ff, 'mA')],
      steps: [`ΔP fraction = ${dp} / ${dpMax} = ${frac.toFixed(5)}`, v.ext === 'linear' ? `Flow fraction = ΔP fraction = ${ff.toFixed(5)}` : `Flow fraction = √${frac.toFixed(5)} = ${ff.toFixed(5)}`, `Q = ${qMax} × ${ff.toFixed(5)} = ${(qMax * ff).toFixed(4)}`, `mA = 4 + 16 × ${ff.toFixed(5)}`],
      warnings,
    };
  },
};
