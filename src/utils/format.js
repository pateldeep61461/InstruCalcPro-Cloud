/** Format a number with `sig` significant digits; strings pass through unchanged. */
function fmt(x, sig = 6) {
  if (typeof x === 'string') return x;
  if (typeof x !== 'number' || !Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e9 || a < 1e-4) return x.toExponential(Math.max(sig - 1, 1)).replace(/\.?0+e/, 'e');
  return String(Number(x.toPrecision(sig)));
}
const fmtSigned = (x, sig = 4) => (typeof x === 'number' && x > 0 ? '+' : '') + fmt(x, sig);

/** Plain-text rendering of a calculation (used for copy / share / history). */
function resultText(title, outcome, sig = 6) {
  const lines = [`InstruCalc Pro — ${title}`];
  for (const r of outcome.results) lines.push(`${r.label}: ${fmt(r.value, sig)}${r.unit ? ' ' + r.unit : ''}`);
  if (outcome.warnings && outcome.warnings.length) lines.push('', ...outcome.warnings.map((w) => `Note: ${w}`));
  return lines.join('\n');
}
module.exports = { fmt, fmtSigned, resultText };
