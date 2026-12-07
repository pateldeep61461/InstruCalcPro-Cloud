const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'vdrop', title: 'DC Cable Voltage Drop', category: 'electrical', icon: 'ethernet-cable',
  desc: 'Voltage drop and % of supply for copper / aluminium cable',
  formula: 'R = ρ(T) · L_total / A;  ΔV = I · R;  ρ(T) = ρ20 [1 + α (T − 20)]',
  notes: ['ρ20: copper 0.017241, aluminium 0.028264 Ω·mm²/m. α: 0.00393 / 0.00403 per °C.', 'Resistive drop only; ignores inductance, connector resistance and cable construction (stranding).', 'AWG area uses d = 0.127 mm × 92^((36 − n)/39).'],
  fields: [
    { key: 'i', label: 'Load current', unitKey: 'iu', units: [['A', 'A'], ['mA', 'mA']], unitDefault: 'A' },
    { key: 'len', label: 'Cable length (one way)', unitKey: 'lu', units: [['m', 'm'], ['ft', 'ft']], unitDefault: 'm' },
    { key: 'runs', type: 'select', label: 'Conductor path', options: [['2', 'Out and back (2 × length)'], ['1', 'Single conductor (1 × length)']], default: '2' },
    { key: 'size', label: 'Conductor size', unitKey: 'su', units: [['mm2', 'mm²'], ['awg', 'AWG']], unitDefault: 'mm2' },
    { key: 'mat', type: 'select', label: 'Material', options: [['Cu', 'Copper'], ['Al', 'Aluminium']], default: 'Cu' },
    { key: 'temp', label: 'Conductor temperature (°C)', neg: true, default: '20' },
    { key: 'vs', label: 'Supply voltage (V)', default: '24' },
  ],
  compute(v) {
    const I = num(v, 'i', 'Current', { gt: 0 }) * (v.iu === 'mA' ? 1e-3 : 1);
    const L = num(v, 'len', 'Length', { gt: 0 }) * (v.lu === 'ft' ? 0.3048 : 1) * Number(v.runs);
    const sz = num(v, 'size', 'Conductor size', { gt: 0, ...(v.su === 'awg' ? { int: true, gte: 0, lte: 40 } : {}) });
    const A = v.su === 'awg' ? K.AWG_MM2(sz) : sz;
    const T = num(v, 'temp', 'Temperature', { gte: -60, lte: 250 }), Vs = num(v, 'vs', 'Supply voltage', { gt: 0 });
    const m = K.MATERIAL[v.mat], rho = m.rho20 * (1 + m.alpha * (T - 20)), Rw = (rho * L) / A, Vd = I * Rw;
    const warnings = [];
    if (Vd >= Vs) throw new InputError('Voltage drop exceeds the supply voltage; reduce current/length or increase conductor size.');
    if ((Vd / Vs) * 100 > 5) warnings.push('Drop exceeds 5 % of supply; check against your project specification.');
    return {
      results: [R('Voltage drop', Vd, 'V', true), R('Drop', (Vd / Vs) * 100, '% of supply', true), R('Voltage at load', Vs - Vd, 'V'), R('Conductor resistance', Rw, 'Ω'), R('Conductor area', A, 'mm²')],
      steps: [`ρ(${T} °C) = ${m.rho20} × (1 + ${m.alpha} × (${T} − 20)) = ${rho.toFixed(6)} Ω·mm²/m`, `R = ${rho.toFixed(6)} × ${L.toFixed(3)} m / ${A.toFixed(4)} mm² = ${Rw.toFixed(5)} Ω`, `ΔV = ${I} × ${Rw.toFixed(5)} = ${Vd.toFixed(5)} V`], warnings,
    };
  },
};
