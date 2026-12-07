const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
const TC = require('../formulas/thermocouple');
module.exports = {
  id: 'wetdp', title: 'Closed Tank DP — Wet Leg', category: 'level', icon: 'cylinder',
  desc: 'Level from DP with a liquid-filled reference leg',
  formula: 'ΔP = P_HP − P_LP = ρ·g·h − ρw·g·H;   h = (ΔP + ρw·g·H) / (ρ·g)',
  notes: ['HP = process side (bottom tap), LP = wet leg. Level h is measured above the HP tap; H is the wet-leg height above the HP tap.', 'Measured ΔP is normally NEGATIVE (use the ± button).', 'Wet-leg fill is assumed constant and at the same temperature as the process (density difference neglected).', 'LRV/URV are shown when a span height is entered.'],
  fields: [
    { key: 'dp', label: 'Measured ΔP (HP − LP)', neg: true, unitKey: 'pu', units: U.PRESSURE.options, unitDefault: 'kPa' },
    { key: 'rhoW', label: 'Wet-leg fluid density', unitKey: 'ru', units: U.DENSITY.options, unitDefault: 'kgm3', default: '1000' },
    { key: 'rho', label: 'Process liquid density', unitKey: 'ru' },
    { key: 'H', label: 'Reference-leg height', unitKey: 'lu', units: [['m', 'm'], ['mm', 'mm'], ['ft', 'ft'], ['in', 'in']], unitDefault: 'm' },
    { key: 'g', label: 'Gravity (m/s²)', default: '9.80665' },
    { key: 'span', label: 'Measured span height (optional)', optional: true, unitKey: 'lu' },
  ],
  compute(v) {
    const pf = U.PRESSURE.f[v.pu], lf = U.LENGTH.f[v.lu], dp = num(v, 'dp', 'Measured ΔP') * pf;
    const rw = num(v, 'rhoW', 'Wet-leg density', { gt: 0 }) * U.DENSITY.f[v.ru], rho = num(v, 'rho', 'Process density', { gt: 0 }) * U.DENSITY.f[v.ru];
    const H = num(v, 'H', 'Reference-leg height', { gt: 0 }) * lf, g = num(v, 'g', 'Gravity', { gt: 0 }), sp = num(v, 'span', 'Span', { optional: true, gt: 0 });
    const legDp = rw * g * H, h = (dp + legDp) / (rho * g), warnings = [], u = U.PRESSURE.label[v.pu];
    if (h < 0) warnings.push('Calculated level is below the HP tap — check ΔP sign and densities.');
    const res = [R('Level above HP tap', h, 'm', true), R('Level', h / 0.3048, 'ft'), R('Wet-leg head', legDp / pf, u)];
    const steps = [`Wet-leg head = ${rw} × ${g} × ${H.toFixed(4)} = ${legDp.toFixed(2)} Pa`, `h = (${dp.toFixed(2)} + ${legDp.toFixed(2)}) / (${rho} × ${g}) = ${h.toFixed(5)} m`];
    if (sp !== null) { const S = sp * lf, lrv = -legDp, urv = rho * g * S - legDp; res.push(R('Level', (h / S) * 100, '% of span', true), R('LRV (0 %) ΔP', lrv / pf, u), R('URV (100 %) ΔP', urv / pf, u)); steps.push(`LRV = −ρw g H = ${(lrv / pf).toFixed(4)} ${u};  URV = ρ g S − ρw g H = ${(urv / pf).toFixed(4)} ${u}`); if (h > S) warnings.push('Level is above the measured span.'); }
    return { results: res, steps, warnings };
  },
};
