const { num, R, InputError } = require('../utils/validate');
const U = require('../formulas/units');
const K = require('../formulas/core');
const { fmt, fmtSigned } = require('../utils/format');
module.exports = {
  id: 'tank', title: 'Vertical Cylindrical Tank', category: 'level', icon: 'cylinder',
  desc: 'Volume ⇄ liquid level for a flat-bottom vertical tank',
  formula: 'V = π D² / 4 × h',
  notes: ['Straight shell only: dished/conical heads, internals and deadspace are not modelled.', 'Level is measured from the flat tank floor.'],
  fields: [
    { key: 'dia', label: 'Tank diameter', unitKey: 'lu', units: U.LENGTH.options, unitDefault: 'm' },
    { key: 'ht', label: 'Tank straight height', unitKey: 'lu' },
    { key: 'mode', type: 'select', label: 'Direction', options: [['l2v', 'Level → Volume'], ['v2l', 'Volume → Level']], default: 'l2v' },
    { key: 'lvl', label: 'Liquid level', unitKey: 'lu', showIf: (v) => v.mode === 'l2v' },
    { key: 'vol', label: 'Liquid volume', unitKey: 'vu', units: U.VOLUME.options, unitDefault: 'm3', showIf: (v) => v.mode === 'v2l' },
  ],
  compute(v) {
    const lf = U.LENGTH.f[v.lu], D = num(v, 'dia', 'Diameter', { gt: 0 }) * lf, H = num(v, 'ht', 'Height', { gt: 0 }) * lf;
    const a = K.circleArea(D), cap = a * H; let h, vol;
    if (v.mode === 'l2v') { h = num(v, 'lvl', 'Level', { gte: 0 }) * lf; if (h > H) throw new InputError('Level cannot exceed the tank height.'); vol = a * h; }
    else { vol = num(v, 'vol', 'Volume', { gte: 0 }) * U.VOLUME.f[v.vu]; if (vol > cap * (1 + 1e-9)) throw new InputError('Volume exceeds the tank capacity (' + (cap * 1000).toFixed(1) + ' L).'); h = vol / a; }
    return {
      results: [v.mode === 'l2v' ? R('Volume', vol * 1000, 'L', true) : R('Level', h / lf, U.LENGTH.label[v.lu], true), R('Volume', vol, 'm³'), R('Volume', vol / U.GAL, 'US gal'), R('Volume', vol / U.VOLUME.f.bbl, 'bbl'), R('Level', h / lf, U.LENGTH.label[v.lu]), R('Fill', (h / H) * 100, '%'), R('Tank capacity', cap, 'm³')],
      steps: [`A = π × ${D.toFixed(4)}² / 4 = ${a.toFixed(5)} m²`, v.mode === 'l2v' ? `V = A × h = ${a.toFixed(5)} × ${h.toFixed(4)} = ${vol.toFixed(5)} m³` : `h = V / A = ${vol.toFixed(5)} / ${a.toFixed(5)} = ${h.toFixed(4)} m`], warnings: [],
    };
  },
};
