const test = require('node:test'); const assert = require('node:assert/strict');
const { fmt } = require('../src/utils/format'); const { num } = require('../src/utils/validate'); const U = require('../src/formulas/units');
test('fmt', () => { assert.equal(fmt(0.1 + 0.2, 6), '0.3'); assert.equal(fmt(12345.6789, 6), '12345.7'); assert.equal(fmt(NaN), '—'); assert.equal(fmt(1.5e-6, 3), '1.5e-6'); });
test('num accepts decimal comma, rejects garbage', () => { assert.equal(num({ a: '1,5' }, 'a', 'A'), 1.5); assert.throws(() => num({ a: '1e' }, 'a', 'A')); assert.throws(() => num({ a: '5' }, 'a', 'A', { lt: 5 })); assert.equal(num({}, 'a', 'A', { optional: true }), null); });
test('unit factors', () => { assert.equal(U.PRESSURE.f.bar / U.PRESSURE.f.kPa, 100); assert.ok(Math.abs(U.PRESSURE.f.psi - 6894.757) < 1e-3); assert.ok(Math.abs(U.GAL - 0.003785411784) < 1e-12); });
