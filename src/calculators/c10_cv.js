const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'cv', title: 'Control Valve Cv', category: 'flow', icon: 'cog-outline',
  desc: 'Required Cv / Kv for liquid flow (non-choked, turbulent)',
  formula: 'Cv = Q × √(SG / ΔP)   (Q in US gpm, ΔP in psi);  Kv = Cv / 1.1561',
  notes: ['Assumes incompressible, turbulent, non-flashing, non-cavitating liquid flow.', 'No piping-geometry factor (Fp), choked-flow limit (FL) or viscosity correction (Fr) is applied; full sizing needs IEC 60534-2-1 / ISA-75.01.', 'ΔP is the pressure drop across the valve at the specified flow.'],
  fields: [
    { key: 'q', label: 'Liquid flow', unitKey: 'qu', units: [['gpm', 'US gpm'], ['m3h', 'm³/h'], ['Lmin', 'L/min']], unitDefault: 'm3h' },
    { key: 'dp', label: 'Pressure drop across valve', unitKey: 'pu', units: [['psi', 'psi'], ['bar', 'bar'], ['kPa', 'kPa']], unitDefault: 'bar' },
    { key: 'sg', label: 'Specific gravity (water = 1)', default: '1' },
  ],
  compute(v) {
    const qG = num(v, 'q', 'Flow', { gt: 0 }) * U.FLOW.f[v.qu] / U.FLOW.f.gpm, dpP = num(v, 'dp', 'Pressure drop', { gt: 0 }) * U.PRESSURE.f[v.pu] / U.PRESSURE.f.psi;
    const sg = num(v, 'sg', 'Specific gravity', { gt: 0 }), cv = K.cvLiquid(qG, sg, dpP);
    return { results: [R('Required Cv', cv, '', true), R('Equivalent Kv', cv * K.KV_PER_CV, 'm³/h·bar⁻⁰·⁵')], steps: [`Q = ${qG.toFixed(4)} US gpm, ΔP = ${dpP.toFixed(4)} psi`, `Cv = ${qG.toFixed(4)} × √(${sg} / ${dpP.toFixed(4)}) = ${cv.toFixed(4)}`], warnings: ['Valid only for non-choked liquid flow; confirm cavitation/flashing limits with the valve vendor.'] };
  },
};
