const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const C = require('../src/formulas/calibration');
const { InputError } = require('../src/utils/validate');
const { buildXlsx } = require('../src/report/xlsx');
const { buildHtml } = require('../src/report/html');
const { crc32, toBase64 } = require('../src/report/zip');

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} !≈ ${b}`);
const base = () => ({ type: 'tx', tech: 'A B', eng: 'C D', plant: 'P1', section: '', service: '', tag: 'PT-1', lrv: '0', urv: '100', ru: 'bar', ruCustom: '', model: 'M1', serial: 'S1', equip: '', tol: '0.5',
  calDate: '05/12/2026', dueDate: '05/12/2027', testEq: 'DPI620', stdU: 'range', befU: 'range', aftU: 'range', rows: Array.from({ length: 5 }, () => ({ s: '', b: '', a: '' })) });
const withB = (bs, over = {}) => ({ ...base(), ...over, rows: bs.map((b) => ({ s: '', b: String(b), a: '' })) });
const ids = (r) => r.before.analysis.types.map((t) => t.id).join('+');

test('5-point test values', () => {
  const p = C.testPoints(0, 10); assert.deepEqual(p.map((x) => x.pct), [0, 25, 50, 75, 100]); near(p[2].value, 5); near(p[1].mA420, 8); near(p[3].V15, 4);
  near(C.testPoints(-50, 150)[1].value, 0);
  assert.equal(C.previewFor({ lrv: '', urv: '10' }), null); assert.equal(C.previewFor({ lrv: '5', urv: '5' }), null);
  const pv = C.previewFor({ lrv: '0', urv: '10', unit: 'bar' }, { signal: '4-20' }); assert.equal(pv.rows.length, 5); assert.deepEqual(pv.rows[2], ['50 %', '5', '12']);
  assert.equal(C.previewFor({ lrv: '0', urv: '10' }, { signal: '0-20' }).rows[1][2], '5');
});
test('errors in % of span with unit conversion', () => {
  const r = C.computeReadings(withB([0.5, 25.5, 50.5, 75.5, 100.5])); r.rows.forEach((x) => near(x.befErr, 0.5));
  const m = C.computeReadings(withB([4.08, 8, 12, 16, 20], { befU: 'mA420', urv: '100' })); near(m.rows[0].befErr, 0.5); near(m.rows[1].befErr, 0);
  const k = C.computeReadings({ ...base(), stdU: 'kPa', rows: [0, 25, 50, 75, 100].map((p) => ({ s: String(p * 100), b: String(p), a: '' })) }); // 0–100 bar range: 2500 kPa = 25 bar = 25 %
  near(k.rows[1].stdPct, 25, 1e-9); near(k.rows[4].befErr, 0, 1e-9);
});
test('error types: zero, span, linearity, none, combined', () => {
  assert.equal(ids(C.computeReadings(withB([0.8, 25.8, 50.8, 75.8, 100.8]))), 'zero');
  assert.equal(ids(C.computeReadings(withB([0, 25.75, 51.5, 77.25, 103]))), 'span');
  assert.equal(ids(C.computeReadings(withB([0, 25.8, 50.9, 75.8, 100]))), 'linearity');
  assert.equal(ids(C.computeReadings(withB([1, 26.5, 52, 77.5, 103]))), 'zero+span');
  assert.equal(ids(C.computeReadings(withB([0.05, 25.02, 49.98, 75, 100.04]))), 'none');
  const z = C.computeReadings(withB([-0.8, 24.2, 49.2, 74.2, 99.2])).before.analysis; assert.ok(z.zero < -0.7); assert.ok(/reads low/.test(z.types[0].text));
  const l = C.computeReadings(withB([0, 24.5, 49.2, 74.5, 100])).before.analysis; assert.ok(l.linearity.r < 0); assert.ok(/reads low/.test(l.types[0].text));
  const cmb = C.analyseErrors([{ x: 0, e: 0.1 }, { x: 50, e: 0.1 }, { x: 100, e: 0.1 }, { x: 25, e: 0.1 }], null); assert.equal(cmb.types[0].id, 'none'); // below default threshold
});
test('tolerance pass/fail and before/after', () => {
  const inp = withB([0.8, 25.8, 50.8, 75.8, 100.8]); inp.rows.forEach((r, i) => { r.a = String([0, 25, 50, 75, 100][i] + 0.1); });
  const r = C.computeReadings(inp); assert.equal(r.before.pass, false); assert.equal(r.after.pass, true); near(r.after.maxErr, 0.1, 1e-9);
  assert.equal(C.computeReadings(withB([0, 25, 50, 75, 100], { tol: '' })).before.pass, null);
  inp.rows[2].a = ''; assert.throws(() => C.computeReadings(inp), (e) => e instanceof InputError && /every point/.test(e.message));
});
test('variable-point gauge', () => {
  const inp = { ...base(), type: 'pg', urv: '10', ru: 'kgcm2', rows: [{ s: '0', b: '0.05', a: '' }, { s: '2', b: '2.05', a: '' }, { s: '4', b: '4.1', a: '' }, { s: '', b: '', a: '' }, { s: '6', b: '6.1', a: '' }, { s: '10', b: '10.2', a: '' }] };
  const r = C.computeReadings(inp); assert.equal(r.rows.length, 5); near(r.rows[1].stdPct, 20); near(r.rows[1].befErr, 0.5, 1e-9); near(r.rows[4].befErr, 2, 1e-9);
  assert.throws(() => C.computeReadings({ ...inp, rows: [{ s: '1', b: '', a: '' }, { s: '2', b: '2', a: '' }] }), /before adjustment/);
  assert.throws(() => C.computeReadings({ ...inp, rows: [{ s: '1', b: '1', a: '' }] }), /at least two/);
  assert.throws(() => C.computeReadings({ ...inp, rows: [{ s: '', b: '1', a: '' }, { s: '2', b: '2', a: '' }] }), /standard signal/);
});
test('validation', () => {
  const ok = withB([0, 25, 50, 75, 100]); assert.doesNotThrow(() => C.computeReport(ok));
  for (const [k, re] of [['tech', /Technician/], ['eng', /Engineer/], ['plant', /Plant/], ['tag', /tag/], ['model', /Model/], ['serial', /Serial/], ['testEq', /Test equipment/]]) assert.throws(() => C.computeReport({ ...ok, [k]: '  ' }), re);
  assert.throws(() => C.computeReport({ ...ok, dueDate: '04/12/2026' }), /on or after/); assert.throws(() => C.computeReport({ ...ok, calDate: '31/02/2026' }), /real calendar/); assert.throws(() => C.computeReport({ ...ok, calDate: '2026-12-05' }), /DD\/MM\/YYYY/);
  assert.throws(() => C.computeReport({ ...ok, lrv: '5', urv: '5' }), /differ/); assert.throws(() => C.computeReport({ ...ok, lrv: '' }), /LRV/); assert.throws(() => C.computeReport({ ...ok, tol: '-1' }), /greater than 0/);
  assert.throws(() => C.computeReport({ ...ok, ru: 'custom', ruCustom: ' ' }), /range unit/);
  assert.doesNotThrow(() => C.computeReport({ ...ok, section: '', service: '', equip: '', tol: '' }));
});
test('dates', () => {
  assert.equal(C.addMonths('31/08/2026', 6), '28/02/2027'); assert.equal(C.addMonths('05/12/2026', 12), '05/12/2027'); assert.equal(C.addMonths('xx', 6), '');
  assert.equal(C.todayText(new Date(2026, 11, 8)), '08/12/2026');
});
test('unit lists adapt to the range unit', () => {
  assert.ok(C.columnUnits({ ru: 'bar' }).some(([k]) => k === 'psi')); assert.ok(!C.columnUnits({ ru: 'degC' }).some(([k]) => k === 'psi'));
  assert.equal(C.normUnit('psi', { ru: 'degC' }), 'range'); assert.equal(C.rangeLabel({ ru: 'custom', ruCustom: 'mm/s' }), 'mm/s');
});
test('xlsx is a valid zip with correct CRCs and escaped content', () => {
  const inp = withB([0, 25, 50, 75, 100], { service: 'A & <B> "q"' }); const rep = C.computeReport(inp); const z = Buffer.from(buildXlsx(rep));
  assert.equal(z.readUInt32LE(0), 0x04034b50); const eocd = z.length - 22; assert.equal(z.readUInt32LE(eocd), 0x06054b50);
  const n = z.readUInt16LE(eocd + 10), cd = z.readUInt32LE(eocd + 16); assert.equal(n, 6); let p = cd; const names = [];
  for (let i = 0; i < n; i++) {
    const crc = z.readUInt32LE(p + 16), size = z.readUInt32LE(p + 20), nl = z.readUInt16LE(p + 28), off = z.readUInt32LE(p + 42), name = z.slice(p + 46, p + 46 + nl).toString(); names.push(name);
    const ln = z.readUInt16LE(off + 26), data = z.slice(off + 30 + ln + 0, off + 30 + nl + size); assert.equal(zlib.crc32 ? zlib.crc32(data) : crc32(data), crc, name); assert.equal(crc32(data), crc);
    if (name === 'xl/worksheets/sheet1.xml') { const x = data.toString(); assert.ok(x.includes('A &amp; &lt;B&gt; &quot;q&quot;')); assert.ok(x.includes('PT-1')); }
    p += 46 + nl;
  }
  assert.ok(names.includes('xl/workbook.xml') && names.includes('[Content_Types].xml'));
});
test('html + base64 helpers', () => {
  const rep = C.computeReport(withB([0, 25, 50, 75, 100], { plant: '<script>x</script>' })); const h = buildHtml(rep);
  assert.ok(!h.includes('<script>x') && h.includes('&lt;script&gt;')); assert.ok(h.includes('CALIBRATION REPORT'));
  for (const s of ['', 'a', 'ab', 'abc', 'abcd', 'héllo ✓']) assert.equal(toBase64(Buffer.from(s)), Buffer.from(s).toString('base64'));
});
