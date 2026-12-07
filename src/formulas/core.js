// Pure engineering formulas (no UI, no validation).
const { R, InputError, num } = require('../utils/validate');
const G = 9.80665; // standard gravity, m/s²

const pvToPct = (pv, lrv, urv) => ((pv - lrv) / (urv - lrv)) * 100;
const pctToPv = (pct, lrv, urv) => lrv + (pct / 100) * (urv - lrv);
const loopMa = (pct, base) => base + (pct / 100) * (20 - base);
const loopPct = (mA, base) => ((mA - base) / (20 - base)) * 100;
const head = (dpPa, rho, g = G) => dpPa / (rho * g); // h = ΔP / (ρ g)
const cvLiquid = (qGpm, sg, dpPsi) => qGpm * Math.sqrt(sg / dpPsi);
const KV_PER_CV = 1 / 1.1561; // Kv (m³/h, bar) = Cv / 1.1561
const circleArea = (d) => (Math.PI * d * d) / 4;
const reynolds = (rho, v, d, mu) => (rho * v * d) / mu;
const orificeMassFlow = ({ D, d, dp, rho, Cd, eps }) => {
  const beta = d / D;
  const E = 1 / Math.sqrt(1 - Math.pow(beta, 4));
  return { beta, E, qm: Cd * E * eps * circleArea(d) * Math.sqrt(2 * dp * rho) };
};
const AWG_MM2 = (n) => circleArea(0.127 * Math.pow(92, (36 - n) / 39));
const MATERIAL = { Cu: { name: 'Copper', rho20: 0.017241, alpha: 0.00393 }, Al: { name: 'Aluminium', rho20: 0.028264, alpha: 0.00403 } }; // Ω·mm²/m at 20 °C

/** Shared 4–20 / 0–20 mA scaling used by calculators 1, 2 and 13. */
function loopCalc({ mode, base, lrv, urv, pv, ma, unit, pvLabel }) {
  const steps = []; const warnings = []; const results = [];
  const span = urv - lrv;
  const sig = base === 0 ? '0–20' : '4–20';
  if (mode === 'pv2ma') {
    const pct = pvToPct(pv, lrv, urv); const out = loopMa(pct, base);
    steps.push(`% = (PV − LRV) / (URV − LRV) × 100 = (${pv} − ${lrv}) / ${span} × 100 = ${pct.toFixed(4)} %`);
    steps.push(`mA = ${base} + % / 100 × (20 − ${base}) = ${out.toFixed(4)} mA`);
    if (pct < 0 || pct > 100) warnings.push('Process value is outside the calibrated range (extrapolated).');
    if (out < 0 || out > 24) warnings.push('Result is outside 0–24 mA; a real transmitter would saturate.');
    results.push(R('Loop current', out, 'mA', true), R('Percent of span', pct, '%'));
  } else {
    if (ma < 0 || ma > 24) throw new InputError('Current must be between 0 and 24 mA.');
    const pct = loopPct(ma, base); const out = pctToPv(pct, lrv, urv);
    steps.push(`% = (mA − ${base}) / (20 − ${base}) × 100 = ${pct.toFixed(4)} %`);
    steps.push(`${pvLabel || 'PV'} = LRV + % / 100 × (URV − LRV) = ${lrv} + ${(pct / 100).toFixed(6)} × ${span} = ${out.toFixed(4)}`);
    if (ma < base || ma > 20) warnings.push(`Current is outside the nominal ${sig} mA range.`);
    results.push(R(pvLabel || 'Process value', out, unit || '', true), R('Percent of span', pct, '%'));
  }
  return { results, steps, warnings };
}

module.exports = { G, pvToPct, pctToPv, loopMa, loopPct, head, cvLiquid, KV_PER_CV, circleArea, reynolds, orificeMassFlow, AWG_MM2, MATERIAL, loopCalc };
