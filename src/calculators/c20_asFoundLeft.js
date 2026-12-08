const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { previewFor } = require('../formulas/calibration');
const { fmt, fmtSigned } = require('../utils/format');
const TC = require('../formulas/thermocouple');
const PCTS = [0, 25, 50, 75, 100];
module.exports = {
  id: 'asfound', title: 'As-Found / As-Left Calibration', category: 'calibration', icon: 'clipboard-check-outline',
  desc: 'Errors and % deviation before and after adjustment',
  formula: 'Error = Reading − Reference;   Deviation % = Error / (URV − LRV) × 100',
  notes: ['Reference defaults to 0/25/50/75/100 % of the range; type a value in a Reference field to override it.', 'Leave As-Left blank if no adjustment was made.', 'PASS/FAIL uses the tolerance entered, not a vendor specification.'],
  fields: [
    { key: 'lrv', label: 'LRV (0 %)', neg: true, default: '0' }, { key: 'urv', label: 'URV (100 %)', neg: true, default: '100' },
    { key: 'unit', type: 'text', label: 'Unit (label)', default: '' }, { key: 'tol', label: 'Tolerance (± % of span)', default: '0.25' },
    ...PCTS.flatMap((p, i) => [
      { key: 'r' + i, label: `Reference at ${p} %`, neg: true, optional: true },
      { key: 'f' + i, label: `As-found at ${p} %`, neg: true, optional: true },
      { key: 'l' + i, label: `As-left at ${p} %`, neg: true, optional: true },
    ]),
  ],
  preview: (v) => previewFor(v, {}),
  compute(v) {
    const lrv = num(v, 'lrv', 'LRV'), urv = num(v, 'urv', 'URV'), tol = num(v, 'tol', 'Tolerance', { gt: 0 });
    if (lrv === urv) throw new InputError('URV must differ from LRV.');
    const span = Math.abs(urv - lrv), rows = [], steps = []; let wf = 0, wl = 0, nf = 0, nl = 0;
    PCTS.forEach((p, i) => {
      const ref = num(v, 'r' + i, `Reference ${p} %`, { optional: true, neg: true }) ?? lrv + (p / 100) * (urv - lrv);
      const f = num(v, 'f' + i, `As-found ${p} %`, { optional: true }), l = num(v, 'l' + i, `As-left ${p} %`, { optional: true });
      const part = [`ref ${fmt(ref, 5)}`];
      if (f !== null) { const e = f - ref, d = (e / span) * 100; nf++; wf = Math.max(wf, Math.abs(d)); part.push(`AF ${fmt(f, 5)} (${fmtSigned(e, 3)} / ${fmtSigned(d, 3)} %)`); steps.push(`${p} % AF: ${f} − ${fmt(ref, 5)} = ${e.toFixed(4)} → ${d.toFixed(4)} %`); }
      if (l !== null) { const e = l - ref, d = (e / span) * 100; nl++; wl = Math.max(wl, Math.abs(d)); part.push(`AL ${fmt(l, 5)} (${fmtSigned(e, 3)} / ${fmtSigned(d, 3)} %)`); steps.push(`${p} % AL: ${l} − ${fmt(ref, 5)} = ${e.toFixed(4)} → ${d.toFixed(4)} %`); }
      rows.push(R(`${p} %`, part.join(' | '), v.unit || ''));
    });
    if (nf === 0) throw new InputError('Enter at least one As-found reading.');
    const out = [R('As-found max deviation', wf, '% of span', true), R('As-found result', wf <= tol ? 'PASS' : 'FAIL', '', true)];
    if (nl > 0) out.push(R('As-left max deviation', wl, '% of span', true), R('As-left result', wl <= tol ? 'PASS' : 'FAIL', '', true));
    return { results: [...out, ...rows], steps, warnings: wf > tol && nl === 0 ? ['As-found is out of tolerance and no as-left data was entered.'] : [] };
  },
};
