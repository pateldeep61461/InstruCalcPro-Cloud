const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { previewFor } = require('../formulas/calibration');
const { fmt, fmtSigned } = require('../utils/format');
const PCTS = [0, 25, 50, 75, 100];
const fields = [
  { key: 'signal', type: 'select', label: 'Output signal', options: [['4-20', '4–20 mA'], ['0-20', '0–20 mA']], default: '4-20' },
  { key: 'lrv', label: 'LRV (0 %)', neg: true, default: '0' },
  { key: 'urv', label: 'URV (100 %)', neg: true, default: '100' },
  { key: 'unit', type: 'text', label: 'Input unit (label)', default: '' },
  { key: 'tol', label: 'Tolerance (± % of span)', default: '0.25' },
  ...PCTS.map((p, i) => ({ key: 'a' + i, label: `Actual mA at ${p} %`, optional: true })),
];
module.exports = {
  id: 'fivePoint', title: '5-Point Calibration', category: 'calibration', icon: 'tune-vertical',
  desc: 'Expected mA, error and deviation at 0/25/50/75/100 %',
  formula: 'Expected mA = base + % × (20 − base);  Error = Actual − Expected;  % span = Error / (20 − base) × 100',
  notes: ['Linear transmitters only. Enter the readings you measured; blank points are skipped.', 'PASS/FAIL uses the tolerance you enter, not a manufacturer specification.'],
  fields,
  preview: (v) => previewFor(v, { signal: v.signal }),
  compute(v) {
    const base = v.signal === '0-20' ? 0 : 4, span = 20 - base;
    const lrv = num(v, 'lrv', 'LRV'), urv = num(v, 'urv', 'URV'), tol = num(v, 'tol', 'Tolerance', { gt: 0 });
    if (lrv === urv) throw new InputError('URV must differ from LRV.');
    const results = []; const steps = []; let worst = 0, n = 0;
    PCTS.forEach((p, i) => {
      const exp = base + (p / 100) * span, applied = lrv + (p / 100) * (urv - lrv);
      const a = num(v, 'a' + i, `Actual mA at ${p} %`, { optional: true, gte: 0, lte: 24 });
      if (a === null) { results.push(R(`${p} %  (apply ${fmt(applied, 5)} ${v.unit || ''})`, `expected ${exp.toFixed(3)} mA — not entered`)); return; }
      const err = a - exp, pct = (err / span) * 100, ok = Math.abs(pct) <= tol; n++; worst = Math.max(worst, Math.abs(pct));
      results.push(R(`${p} %  (apply ${fmt(applied, 5)} ${v.unit || ''})`, `exp ${exp.toFixed(3)} | act ${a.toFixed(3)} | err ${fmtSigned(err, 3)} mA (${fmtSigned(pct, 3)} %) ${ok ? 'PASS' : 'FAIL'}`));
      steps.push(`${p} %: ${a} − ${exp.toFixed(3)} = ${err.toFixed(4)} mA → ${pct.toFixed(4)} % of span`);
    });
    if (n === 0) throw new InputError('Enter at least one actual mA reading.');
    return { results: [R('Maximum error', worst, '% of span', true), R('Overall', worst <= tol ? 'PASS' : 'FAIL', `(tolerance ±${tol} %)`, true), ...results], steps, warnings: [] };
  },
};
