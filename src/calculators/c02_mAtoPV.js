const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
module.exports = {
  id: 'mAtoPV', title: 'mA to Process Value', category: 'signal', icon: 'gauge',
  desc: 'Convert loop current to engineering units and percent',
  formula: 'PV = LRV + (mA − base) / (20 − base) × (URV − LRV)',
  notes: ['Currents outside the nominal range are reported with a warning; readings above 24 mA or below 0 mA are rejected.'],
  fields: [
    { key: 'signal', type: 'select', label: 'Signal', options: [['4-20', '4–20 mA'], ['0-20', '0–20 mA']], default: '4-20' },
    { key: 'lrv', label: 'LRV (0 %)', neg: true, default: '0' },
    { key: 'urv', label: 'URV (100 %)', neg: true, default: '100' },
    { key: 'unit', type: 'text', label: 'Engineering unit (label)', default: '' },
    { key: 'ma', label: 'Loop current (mA)' },
  ],
  compute(v) {
    const lrv = num(v, 'lrv', 'LRV'), urv = num(v, 'urv', 'URV');
    if (lrv === urv) throw new InputError('URV must differ from LRV.');
    return K.loopCalc({ mode: 'ma2pv', base: v.signal === '0-20' ? 0 : 4, lrv, urv, ma: num(v, 'ma', 'Loop current'), unit: v.unit });
  },
};
