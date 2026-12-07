const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'prange', title: 'Pressure Range & 4–20 mA', category: 'signal', icon: 'speedometer',
  desc: 'Pressure ⇄ loop current for a ranged transmitter',
  formula: 'mA = 4 + (P − LRV) / (URV − LRV) × 16',
  notes: ['Linear transmitter assumed. Units are those chosen for the range; equivalents are shown in kPa, bar and psi.'],
  fields: [
    { key: 'mode', type: 'select', label: 'Direction', options: [['pv2ma', 'Pressure → mA'], ['ma2pv', 'mA → Pressure']], default: 'pv2ma' },
    { key: 'signal', type: 'select', label: 'Signal', options: [['4-20', '4–20 mA'], ['0-20', '0–20 mA']], default: '4-20' },
    { key: 'lrv', label: 'LRV (4 mA)', neg: true, unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'bar', default: '0' },
    { key: 'urv', label: 'URV (20 mA)', neg: true, unitKey: 'pu', default: '' },
    { key: 'p', label: 'Pressure', neg: true, unitKey: 'pu', showIf: (v) => v.mode === 'pv2ma' },
    { key: 'ma', label: 'Loop current (mA)', showIf: (v) => v.mode === 'ma2pv' },
  ],
  compute(v) {
    const lrv = num(v, 'lrv', 'LRV'), urv = num(v, 'urv', 'URV');
    if (lrv === urv) throw new InputError('URV must differ from LRV.');
    const base = v.signal === '0-20' ? 0 : 4, ul = U.PRESSURE.label[v.pu];
    const out = v.mode === 'pv2ma' ? K.loopCalc({ mode: 'pv2ma', base, lrv, urv, pv: num(v, 'p', 'Pressure') }) : K.loopCalc({ mode: 'ma2pv', base, lrv, urv, ma: num(v, 'ma', 'Loop current'), unit: ul, pvLabel: 'Pressure' });
    const pv = v.mode === 'pv2ma' ? num(v, 'p', 'Pressure') : out.results[0].value;
    const pa = pv * U.PRESSURE.f[v.pu];
    out.results.push(R('Pressure', pa / 1e3, 'kPa'), R('Pressure', pa / 1e5, 'bar'), R('Pressure', pa / U.PRESSURE.f.psi, 'psi'));
    return out;
  },
};
