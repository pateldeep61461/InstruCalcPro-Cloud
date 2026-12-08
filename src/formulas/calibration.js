// Calibration-report maths: unit handling, % of span errors and error-pattern (zero / span / linearity) analysis.
const { InputError, num } = require('../utils/validate');
const U = require('./units');
const { fmt } = require('../utils/format');

const TX_PCTS = [0, 25, 50, 75, 100];
const PRESSURE_KEYS = ['bar', 'kPa', 'psi', 'mbar', 'MPa', 'kgcm2', 'mmWC'];
const RANGE_UNITS = [
  ...PRESSURE_KEYS.map((k) => [k, U.PRESSURE.label[k]]),
  ['degC', '°C'], ['degF', '°F'], ['m', 'm'], ['mm', 'mm'], ['pct', '%'], ['m3h', 'm³/h'], ['Lmin', 'L/min'], ['custom', 'Other…'],
];
const DEFAULT_TOL_FOR_PATTERNS = 0.25; // % of span, used only for error-pattern detection when no tolerance is entered

const P = (s) => {
  if (s === undefined || s === null) return null;
  const t = String(s).trim().replace(',', '.');
  if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return null;
  const x = Number(t);
  return Number.isFinite(x) ? x : null;
};
const isPressure = (k) => PRESSURE_KEYS.includes(k);
const rangeKey = (inp) => (isPressure(inp.ru) ? inp.ru : null);
const rangeLabel = (inp) => (inp.ru === 'custom' ? String(inp.ruCustom || '').trim() || 'units' : (RANGE_UNITS.find(([k]) => k === inp.ru) || ['', 'units'])[1]);

/** Unit choices for the Standard / Before / After columns. */
function columnUnits(inp) {
  const o = [['range', rangeLabel(inp)], ['mA420', 'mA (4–20)'], ['mA020', 'mA (0–20)'], ['V15', 'V (1–5)'], ['V010', 'V (0–10)'], ['pctspan', '% of span']];
  if (isPressure(inp.ru)) for (const [k, l] of U.PRESSURE.options) if (k !== inp.ru && PRESSURE_KEYS.includes(k)) o.push([k, l]);
  return o;
}
const normUnit = (u, inp) => (columnUnits(inp).some(([k]) => k === u) ? u : 'range');
const unitLabel = (u, inp) => (columnUnits(inp).find(([k]) => k === u) || ['', ''])[1];

/** Ideal signal value at fraction 0..1 of span, in the chosen unit. */
function idealValue(unit, frac, c) {
  switch (unit) {
    case 'range': return c.lrv + frac * (c.urv - c.lrv);
    case 'mA420': return 4 + 16 * frac;
    case 'mA020': return 20 * frac;
    case 'V15': return 1 + 4 * frac;
    case 'V010': return 10 * frac;
    case 'pctspan': return 100 * frac;
    default: return ((c.lrv + frac * (c.urv - c.lrv)) * U.PRESSURE.f[c.rk]) / U.PRESSURE.f[unit];
  }
}
/** Convert a reading in `unit` to % of calibrated span. */
function toPct(v, unit, c) {
  switch (unit) {
    case 'range': return ((v - c.lrv) / (c.urv - c.lrv)) * 100;
    case 'mA420': return ((v - 4) / 16) * 100;
    case 'mA020': return (v / 20) * 100;
    case 'V15': return ((v - 1) / 4) * 100;
    case 'V010': return (v / 10) * 100;
    case 'pctspan': return v;
    default: return ((((v * U.PRESSURE.f[unit]) / U.PRESSURE.f[c.rk]) - c.lrv) / (c.urv - c.lrv)) * 100;
  }
}

/** 0/25/50/75/100 % test values for a range (used for the on-screen preview). */
function testPoints(lrv, urv) {
  return TX_PCTS.map((p) => ({ pct: p, value: lrv + (p / 100) * (urv - lrv), mA420: 4 + 0.16 * p, mA020: 0.2 * p, V15: 1 + 0.04 * p }));
}
/** Lenient preview table for calculators (returns null until LRV/URV are valid and different). */
function previewFor(values, { signal } = {}) {
  const lrv = P(values.lrv), urv = P(values.urv);
  if (lrv === null || urv === null || lrv === urv) return null;
  const unit = values.unit ? ` (${values.unit})` : '';
  const withMa = signal === '4-20' || signal === '0-20';
  return {
    title: '5-point test values',
    head: ['% span', 'Apply' + unit, ...(withMa ? ['Output mA'] : [])],
    rows: testPoints(lrv, urv).map((r) => [r.pct + ' %', fmt(r.value, 6), ...(withMa ? [fmt(signal === '0-20' ? r.mA020 : r.mA420, 5)] : [])]),
  };
}

/** Error-pattern detection on (x = % span applied, e = % span error) points. */
function analyseErrors(points, tol) {
  const th = 0.5 * (tol != null ? tol : DEFAULT_TOL_FOR_PATTERNS);
  const p = [...points].sort((a, b) => a.x - b.x);
  const out = { threshold: th, thresholdFromTolerance: tol != null, maxAbs: Math.max(...p.map((q) => Math.abs(q.e))), zero: null, span: null, linearity: null, types: [], notes: [] };
  const sg = (x) => (x > 0 ? '+' : '') + x.toFixed(3);
  const first = p[0], last = p[p.length - 1];
  if (p.length < 2 || last.x - first.x < 1e-9) { out.notes.push('At least two different test points are needed to separate zero, span and linearity errors.'); return out; }
  const slope = (last.e - first.e) / (last.x - first.x), line = (x) => first.e + slope * (x - first.x);
  out.zero = line(0); out.span = line(100) - line(0);
  if (p.length >= 3) {
    let best = null;
    for (const q of p.slice(1, -1)) { const r = q.e - line(q.x); if (!best || Math.abs(r) > Math.abs(best.r)) best = { r, x: q.x }; }
    out.linearity = best;
  } else out.notes.push('Linearity needs at least 3 points.');
  if (first.x > 10 || last.x < 90) out.notes.push('Test points do not cover 0–100 % of span, so zero and span values are extrapolated.');
  if (out.maxAbs <= th) {
    out.types.push({ id: 'none', label: 'No significant error', text: `All errors are within ${th.toFixed(3)} % of span; no zero, span or linearity pattern is significant.`, hint: '' });
    return out;
  }
  if (Math.abs(out.zero) > th) out.types.push({ id: 'zero', label: 'Zero error', value: out.zero, text: `Zero error ${sg(out.zero)} % of span: the instrument reads ${out.zero > 0 ? 'high' : 'low'} across the range (parallel shift).`, hint: 'Correct with the zero (LRV) trim.' });
  if (Math.abs(out.span) > th) out.types.push({ id: 'span', label: 'Span error', value: out.span, text: `Span error ${sg(out.span)} % of span: error grows from 0 % to 100 % (${out.span > 0 ? 'gain too high' : 'gain too low'}).`, hint: 'Correct zero first, then the span (URV) trim.' });
  if (out.linearity && Math.abs(out.linearity.r) > th) out.types.push({ id: 'linearity', label: 'Linearity error', value: out.linearity.r, text: `Linearity error ${sg(out.linearity.r)} % of span at ${fmt(out.linearity.x, 4)} % (mid-range reads ${out.linearity.r > 0 ? 'high' : 'low'} against the end-point line).`, hint: 'Zero/span trim cannot remove this; check the sensor, characterisation or consider replacement.' });
  if (!out.types.length) out.types.push({ id: 'combined', label: 'Combined error', text: `No single component exceeds ${th.toFixed(3)} %, but the total error reaches ${out.maxAbs.toFixed(3)} %.`, hint: 'Re-check the standard, connections and repeat the test.' });
  return out;
}

function normalise(inp) {
  const lrv = num(inp, 'lrv', 'LRV'), urv = num(inp, 'urv', 'URV');
  if (lrv === urv) throw new InputError('URV must differ from LRV.');
  if (inp.ru === 'custom' && !String(inp.ruCustom || '').trim()) throw new InputError('Enter the range unit.');
  return { lrv, urv, rk: rangeKey(inp), su: normUnit(inp.stdU, inp), bu: normUnit(inp.befU, inp), au: normUnit(inp.aftU, inp) };
}

/** Strict readings maths. Throws InputError for anything missing or invalid. */
function computeReadings(inp) {
  const c = normalise(inp);
  const tol = num(inp, 'tol', 'Tolerance', { optional: true, gt: 0 });
  const tx = inp.type !== 'pg', rows = [];
  (inp.rows || []).forEach((r, i) => {
    const n = i + 1, pct = tx ? TX_PCTS[i] : null;
    if (tx && i >= TX_PCTS.length) return;
    let s = num(r, 's', `Point ${n} standard signal`, { optional: true });
    const b = num(r, 'b', `Point ${n} reading before adjustment`, { optional: true });
    const a = num(r, 'a', `Point ${n} reading after adjustment`, { optional: true });
    if (!tx && s === null && b === null && a === null) return;
    if (tx && s === null) s = idealValue(c.su, pct / 100, c);
    if (s === null) throw new InputError(`Point ${n}: enter the standard signal.`);
    if (b === null) throw new InputError(`Point ${n}${tx ? ` (${pct} %)` : ''}: enter the reading before adjustment.`);
    const sp = toPct(s, c.su, c), bp = toPct(b, c.bu, c), ap = a === null ? null : toPct(a, c.au, c);
    rows.push({ n, pct: tx ? pct : sp, std: s, stdPct: sp, bef: b, befPct: bp, befErr: bp - sp, aft: a, aftPct: ap, aftErr: ap === null ? null : ap - sp });
  });
  if (rows.length < 2) throw new InputError('Enter at least two calibration points.');
  const withAfter = rows.filter((r) => r.aft !== null).length;
  if (withAfter > 0 && withAfter < rows.length) throw new InputError('Enter the reading after adjustment for every point, or leave all of them empty if no adjustment was made.');
  const pass = (e) => (tol === null ? null : Math.abs(e) <= tol + 1e-9);
  rows.forEach((r) => { r.befPass = pass(r.befErr); r.aftPass = r.aftErr === null ? null : pass(r.aftErr); });
  const summary = (key) => {
    let worst = rows[0]; for (const r of rows) if (Math.abs(r[key]) > Math.abs(worst[key])) worst = r;
    return { maxErr: worst[key], atN: worst.n, pass: pass(worst[key]), analysis: analyseErrors(rows.map((r) => ({ x: r.stdPct, e: r[key] })), tol) };
  };
  return { c, tol, rows, before: summary('befErr'), after: withAfter ? summary('aftErr') : null };
}

const pad = (n) => String(n).padStart(2, '0');
function parseDate(s, label) {
  const m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(String(s || '').trim());
  if (!m) throw new InputError(`${label} must be in DD/MM/YYYY format.`);
  const d = +m[1], mo = +m[2], y = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw new InputError(`${label} is not a real calendar date.`);
  return { ms: dt.getTime(), text: `${pad(d)}/${pad(mo)}/${y}` };
}
const todayText = (now = new Date()) => `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
/** Add whole months to a DD/MM/YYYY string (clamps to month end); returns '' if the input is not a valid date. */
function addMonths(s, months) {
  let d; try { d = parseDate(s, 'Date'); } catch (e) { return ''; }
  const dt = new Date(d.ms), y = dt.getUTCFullYear(), m = dt.getUTCMonth(), day = dt.getUTCDate();
  const t = new Date(Date.UTC(y, m + months, 1)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${pad(Math.min(day, last))}/${pad(t.getUTCMonth() + 1)}/${t.getUTCFullYear()}`;
}

/** Full validation + report model used by the PDF and Excel builders. */
function computeReport(inp) {
  const txt = (key, label, optional) => { const s = String(inp[key] == null ? '' : inp[key]).trim(); if (!s && !optional) throw new InputError(`${label} is required.`); return s; };
  const meta = {
    tech: txt('tech', 'Technician name'), eng: txt('eng', 'Engineer in charge'),
    plant: txt('plant', 'Plant'), section: txt('section', 'Section', true), service: txt('service', 'Service', true), tag: txt('tag', 'Instrument tag no.'),
    model: txt('model', 'Model no. (enter N/A if not applicable)'), serial: txt('serial', 'Serial no. (enter N/A if not applicable)'),
    equipment: txt('equip', 'Equipment', true), testEq: txt('testEq', 'Test equipment'),
  };
  const cal = parseDate(inp.calDate, 'Calibration date'), due = parseDate(inp.dueDate, 'Calibration due date');
  if (due.ms < cal.ms) throw new InputError('Calibration due date must be on or after the calibration date.');
  const r = computeReadings(inp), unit = rangeLabel(inp);
  const warnings = [];
  if (r.before.analysis.notes.length) warnings.push(...r.before.analysis.notes);
  return {
    title: 'Calibration Report', meta: { ...meta, calDate: cal.text, dueDate: due.text, typeLabel: inp.type === 'pg' ? 'Pressure gauge / variable-point instrument' : 'Transmitter (5-point)' },
    range: { lrv: r.c.lrv, urv: r.c.urv, unit, text: `${fmt(r.c.lrv, 6)} to ${fmt(r.c.urv, 6)} ${unit}` },
    tol: r.tol, units: { std: unitLabel(r.c.su, inp), bef: unitLabel(r.c.bu, inp), aft: unitLabel(r.c.au, inp) },
    rows: r.rows, before: r.before, after: r.after, warnings,
  };
}

/** { lrv, urv, rk } when the range is valid, else null. */
function rangeContext(inp) {
  const lrv = P(inp.lrv), urv = P(inp.urv);
  return lrv === null || urv === null || lrv === urv ? null : { lrv, urv, rk: rangeKey(inp) };
}

/** Permissive per-row preview used while typing (never throws). */
function liveRows(inp) {
  const lrv = P(inp.lrv), urv = P(inp.urv);
  if (lrv === null || urv === null || lrv === urv) return null;
  const c = { lrv, urv, rk: rangeKey(inp) }, su = normUnit(inp.stdU, inp), bu = normUnit(inp.befU, inp), au = normUnit(inp.aftU, inp);
  return (inp.rows || []).map((r, i) => {
    const ideal = inp.type !== 'pg' ? idealValue(su, (TX_PCTS[i] || 0) / 100, c) : null;
    const s = P(r.s) !== null ? P(r.s) : ideal, b = P(r.b), a = P(r.a), sp = s === null ? null : toPct(s, su, c);
    return { ideal, befErr: b !== null && sp !== null ? toPct(b, bu, c) - sp : null, aftErr: a !== null && sp !== null ? toPct(a, au, c) - sp : null };
  });
}

module.exports = { rangeContext, TX_PCTS, RANGE_UNITS, rangeLabel, columnUnits, normUnit, unitLabel, idealValue, toPct, testPoints, previewFor, analyseErrors, computeReadings, computeReport, liveRows, parseDate, todayText, addMonths, P };
