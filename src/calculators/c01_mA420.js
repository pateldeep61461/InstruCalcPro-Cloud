const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const SIGNAL = [['4-20', '4–20 mA'], ['0-20', '0–20 mA']];
module.exports = {
  id: 'mA420', title: '4–20 mA Signal', category: 'signal', icon: 'current-dc',
  desc: 'Process value ⇄ loop current with configurable LRV / URV',
  formula: 'mA = base + (PV − LRV) / (URV − LRV) × (20 − base)',
  notes: ['Linear scaling only; no square-root or characterised outputs.', 'Base is 4 mA (4–20) or 0 mA (0–20).'],
  fields: [
    { key: 'mode', type: 'select', label: 'Direction', options: [['pv2ma', 'Process → mA'], ['ma2pv', 'mA → Process']], default: 'pv2ma' },
    { key: 'signal', type: 'select', label: 'Signal', options: SIGNAL, default: '4-20' },
    { key: 'lrv', label: 'LRV (0 %)', neg: true, default: '0' },
    { key: 'urv', label: 'URV (100 %)', neg: true, default: '100' },
    { key: 'unit', type: 'text', label: 'Engineering unit (label)', default: '' },
    { key: 'pv', label: 'Process value', neg: true, showIf: (v) => v.mode === 'pv2ma' },
    { key: 'ma', label: 'Loop current (mA)', showIf: (v) => v.mode === 'ma2pv' },
  ],
  compute(v) {
    const lrv = num(v, 'lrv', 'LRV'), urv = num(v, 'urv', 'URV');
    if (lrv === urv) throw new InputError('URV must differ from LRV.');
    const base = v.signal === '0-20' ? 0 : 4;
    return v.mode === 'pv2ma'
      ? K.loopCalc({ mode: 'pv2ma', base, lrv, urv, pv: num(v, 'pv', 'Process value') })
      : K.loopCalc({ mode: 'ma2pv', base, lrv, urv, ma: num(v, 'ma', 'Loop current'), unit: v.unit });
  },
};
