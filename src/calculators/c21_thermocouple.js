const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
const TC = require('../formulas/thermocouple');
module.exports = {
  id: 'tc', title: 'Thermocouple', category: 'temperature', icon: 'fire',
  desc: 'Types J K T R S B — temperature ⇄ mV with cold-junction compensation',
  formula: 'E(t90) = Σ cᵢ t^i  (NIST ITS-90);   E_hot = E_measured + E(T_cold)',
  notes: ['NIST ITS-90 reference functions (mV vs 0 °C reference). Ranges: J −210…1200, K −270…1372, T −270…400, R/S −50…1768.1, B 0…1820 °C.', 'Inverse (mV → °C) is solved numerically; Type B inverse is supported from 250 °C because its emf is not monotonic below that.', 'Out-of-range inputs are rejected. Tolerance classes, cable and extension-wire errors are not modelled.'],
  fields: [
    { key: 'type', type: 'select', label: 'Type', options: TC.TYPE_OPTIONS, default: 'K' },
    { key: 'mode', type: 'select', label: 'Direction', options: [['t2mv', 'Temperature → mV'], ['mv2t', 'mV → Temperature']], default: 't2mv' },
    { key: 'cjcMode', type: 'select', label: 'Cold junction', options: [['comp', 'Compensate at temperature'], ['ice', 'Reference at 0 °C (no CJC)']], default: 'comp' },
    { key: 'cjc', label: 'Cold-junction temperature (°C)', neg: true, default: '25', showIf: (v) => v.cjcMode === 'comp' },
    { key: 't', label: 'Hot-junction temperature (°C)', neg: true, showIf: (v) => v.mode === 't2mv' },
    { key: 'mv', label: 'Measured emf at instrument (mV)', neg: true, showIf: (v) => v.mode === 'mv2t' },
  ],
  compute(v) {
    const tc = v.type, cj = v.cjcMode === 'comp' ? num(v, 'cjc', 'Cold-junction temperature') : 0, ecj = TC.emf(tc, cj);
    const r = TC.range(tc), steps = [`E(cold junction ${cj} °C) = ${ecj.toFixed(4)} mV`];
    if (v.mode === 't2mv') {
      const t = num(v, 't', 'Hot-junction temperature'), eh = TC.emf(tc, t), em = eh - ecj;
      steps.unshift(`E(${t} °C) = ${eh.toFixed(4)} mV`); steps.push(`Terminal emf = ${eh.toFixed(4)} − ${ecj.toFixed(4)} = ${em.toFixed(4)} mV`);
      return { results: [R('Terminal emf (with CJC)', em, 'mV', true), R('Hot-junction emf vs 0 °C', eh, 'mV'), R('Cold-junction emf', ecj, 'mV')], steps, warnings: [] };
    }
    const em = num(v, 'mv', 'Measured emf'), eh = em + ecj, t = TC.temperature(tc, eh);
    steps.unshift(`E_hot = ${em} + ${ecj.toFixed(4)} = ${eh.toFixed(4)} mV`); steps.push(`t = E⁻¹(${eh.toFixed(4)} mV) = ${t.toFixed(3)} °C`);
    return { results: [R('Hot-junction temperature', t, '°C', true), R('Temperature', t * 1.8 + 32, '°F'), R('Hot-junction emf vs 0 °C', eh, 'mV')], steps, warnings: [] };
  },
};
