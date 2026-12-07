// Run: npm test   (node --test, no extra dependencies)
const test = require('node:test');
const assert = require('node:assert/strict');
const { byId, defaultsFor, CALCULATORS } = require('../src/calculators');
const tc = require('../src/formulas/thermocouple');
const { rtdResistance, rtdTemperature } = require('../src/formulas/rtd');
const { InputError } = require('../src/utils/validate');

const run = (id, over = {}) => { const c = byId[id]; return c.compute({ ...defaultsFor(c), ...over }); };
const val = (o, label, i = 0) => o.results.filter((r) => r.label === label)[i].value;
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} !≈ ${b} (±${tol})`);
const bad = (id, over, re) => assert.throws(() => run(id, over), (e) => e instanceof InputError && (!re || re.test(e.message)));

test('registry has 21 unique calculators', () => {
  assert.equal(CALCULATORS.length, 21);
  assert.equal(new Set(CALCULATORS.map((c) => c.id)).size, 21);
});
test('every calculator rejects empty required inputs with InputError (never returns 0 silently)', () => {
  for (const c of CALCULATORS) {
    const d = defaultsFor(c);
    for (const k of Object.keys(d)) if (!c.fields.find((f) => f.key === k)?.default && d[k] === '') d[k] = '';
    try { c.compute({ ...d, lrv: '', urv: '', x: '', p: '', dp: '', q: '', i: '' }); } catch (e) { assert.ok(e instanceof InputError, `${c.id}: ${e.message}`); continue; }
  }
});

test('1 · 4–20 mA', () => {
  near(val(run('mA420', { pv: '50' }), 'Loop current'), 12);
  near(val(run('mA420', { pv: '0' }), 'Loop current'), 4);
  near(val(run('mA420', { signal: '0-20', pv: '25' }), 'Loop current'), 5);
  near(val(run('mA420', { mode: 'ma2pv', ma: '8', lrv: '0', urv: '200' }), 'Process value'), 50);
  bad('mA420', { pv: '5', lrv: '10', urv: '10' }, /differ/); bad('mA420', { pv: '' }, /required/); bad('mA420', { pv: 'abc' }, /valid number/);
  bad('mA420', { mode: 'ma2pv', ma: '30' }, /0 and 24/);
  assert.ok(run('mA420', { pv: '120' }).warnings.length > 0);
});
test('2 · mA → PV', () => { const o = run('mAtoPV', { ma: '12', lrv: '0', urv: '10' }); near(val(o, 'Process value'), 5); near(val(o, 'Percent of span'), 50); });
test('3 · DP → flow', () => {
  near(val(run('dpFlow', { dp: '25', dpMax: '100', qMax: '200' }), 'Flow'), 100);
  near(val(run('dpFlow', { dp: '25', dpMax: '100', qMax: '200', ext: 'linear' }), 'Flow'), 50);
  near(val(run('dpFlow', { dp: '25', dpMax: '100', qMax: '200' }), 'Flow-scaled loop current'), 12);
  bad('dpFlow', { dp: '-1', dpMax: '100', qMax: '200' }); bad('dpFlow', { dp: '1', dpMax: '0', qMax: '200' });
});
test('4 · hydrostatic level', () => {
  near(val(run('hydro', { p: '9.80665', pu: 'kPa' }), 'Level'), 1);
  near(val(run('hydro', { p: '1', pu: 'bar', rho: '1', ru: 'sg' }), 'Level'), 10.1971621, 1e-6);
  bad('hydro', { p: '1', rho: '0' });
});
test('5 · PT100 (IEC 60751)', () => {
  near(rtdResistance(0), 100, 1e-9); near(rtdResistance(100), 138.5055, 1e-3); near(rtdResistance(-200), 18.52, 1e-2); near(rtdResistance(850), 390.481, 1e-3);
  near(rtdResistance(100, 1000), 1385.055, 1e-2);
  near(val(run('pt100', { mode: 'r2t', r: '138.5055' }), 'Temperature'), 100, 1e-3);
  near(val(run('pt100', { mode: 'r2t', r: '60.26' }), 'Temperature'), -100, 0.02);
  for (let t = -200; t <= 850; t += 25) near(rtdTemperature(rtdResistance(t)), t, 1e-6);
  bad('pt100', { mode: 't2r', t: '900' }); bad('pt100', { mode: 'r2t', r: '10' });
});
test('6 · 5-point calibration', () => {
  const o = run('fivePoint', { a0: '4', a1: '8', a2: '12.02', a3: '16', a4: '20' });
  near(val(o, 'Maximum error'), 0.125); assert.equal(val(o, 'Overall'), 'PASS');
  assert.equal(val(run('fivePoint', { a2: '12.1' }), 'Overall'), 'FAIL'); bad('fivePoint', {}, /at least one/);
});
test("7 · Ohm's law", () => {
  const o = run('ohm', { V: '24', Rr: '1', RrU: 'kohm' }); near(val(o, 'Current'), 0.024); near(val(o, 'Power'), 0.576);
  near(val(run('ohm', { I: '20', IU: 'mA', Rr: '250' }), 'Voltage'), 5);
  near(val(run('ohm', { P: '4', Rr: '100' }), 'Voltage'), 20);
  bad('ohm', { V: '1' }, /exactly two/); bad('ohm', { V: '1', I: '1', Rr: '1' }, /exactly two/); bad('ohm', { V: '1', Rr: '0' });
});
test('8 · DC voltage drop', () => {
  const o = run('vdrop', { i: '0.02', len: '100', size: '1.5' });
  near(val(o, 'Voltage drop'), 0.02 * 0.017241 * 200 / 1.5, 1e-9); near(val(o, 'Conductor area'), 1.5);
  near(val(run('vdrop', { i: '1', len: '1', size: '10', su: 'awg' }), 'Conductor area'), 5.2612, 1e-3); // AWG 10 ≈ 5.26 mm²
  near(val(run('vdrop', { i: '10', len: '100', size: '4', temp: '70' }), 'Conductor resistance'), 0.017241 * (1 + 0.00393 * 50) * 200 / 4, 1e-9);
  bad('vdrop', { i: '100', len: '1000', size: '1' }, /exceeds/); bad('vdrop', { i: '1', len: '1', size: '10.5', su: 'awg' });
});
test('9 · vertical tank', () => {
  const o = run('tank', { dia: '2', ht: '4', lvl: '1' }); near(val(o, 'Volume', 0), Math.PI * 1000, 1e-6); near(val(o, 'Fill'), 25);
  near(val(run('tank', { dia: '2', ht: '4', mode: 'v2l', vol: '3.14159265358979', vu: 'm3' }), 'Level'), 1, 1e-9);
  bad('tank', { dia: '2', ht: '4', lvl: '5' }, /exceed/); bad('tank', { dia: '2', ht: '4', mode: 'v2l', vol: '100' }, /capacity/);
});
test('10 · Cv', () => {
  near(val(run('cv', { q: '100', qu: 'gpm', dp: '1', pu: 'psi', sg: '1' }), 'Required Cv'), 100, 1e-9);
  near(val(run('cv', { q: '22.7125, '.slice(0, 7), qu: 'm3h', dp: '0.0689476', pu: 'bar', sg: '1' }), 'Required Cv'), 100, 0.01);
  near(val(run('cv', { q: '100', qu: 'gpm', dp: '1', pu: 'psi', sg: '1' }), 'Equivalent Kv'), 86.496, 0.01);
  bad('cv', { q: '1', dp: '0', sg: '1' });
});
test('11 · pressure converter', () => {
  const o = run('pconv', { x: '1', u: 'bar' });
  near(val(o, 'kPa'), 100); near(val(o, 'psi'), 14.5037738, 1e-6); near(val(o, 'mmHg'), 750.0617, 1e-3); near(val(o, 'kg/cm²'), 1.0197162, 1e-6);
  near(val(o, 'mmWC'), 10197.162, 1e-2); near(val(o, 'inH₂O'), 401.4631, 1e-3); near(val(o, 'mbar'), 1000);
  assert.equal(o.results.length, 10);
});
test('12 · temperature converter', () => {
  const o = run('tconv', { x: '100', u: 'C' }); near(val(o, 'Fahrenheit'), 212); near(val(o, 'Kelvin'), 373.15);
  near(val(run('tconv', { x: '-40', u: 'F' }), 'Celsius'), -40); near(val(run('tconv', { x: '0', u: 'K' }), 'Celsius'), -273.15);
  bad('tconv', { x: '-1', u: 'K' }, /absolute zero/); bad('tconv', { x: '-300', u: 'C' });
});
test('13 · pressure range & mA', () => {
  near(val(run('prange', { lrv: '0', urv: '10', p: '5', pu: 'bar' }), 'Loop current'), 12);
  const o = run('prange', { mode: 'ma2pv', lrv: '0', urv: '10', ma: '20', pu: 'bar' }); near(val(o, 'Pressure', 0), 10); near(o.results.find((r) => r.unit === 'psi').value, 145.037738, 1e-4);
});
test('14 · orifice estimate', () => {
  const o = run('orifice', { D: '100', d: '50', dp: '25', pu: 'kPa', rho: '1000' });
  const beta = 0.5, E = 1 / Math.sqrt(1 - beta ** 4), exp = 0.61 * E * (Math.PI / 4) * 0.05 ** 2 * Math.sqrt(2 * 25000 * 1000);
  near(val(o, 'Mass flow', 1), exp, 1e-9); near(val(o, 'Diameter ratio β'), 0.5); assert.ok(o.warnings[0].includes('not a complete ISO 5167'));
  bad('orifice', { D: '100', d: '100', dp: '1', rho: '1000' }, /smaller/); bad('orifice', { D: '100', d: '50', dp: '1', rho: '1000', cd: '2' });
  assert.ok(run('orifice', { D: '100', d: '90', dp: '25', pu: 'kPa' }).warnings.length > 1);
});
test('15 · Reynolds', () => {
  const o = run('reynolds', { vel: '1', D: '100', mu: '1' }); near(val(o, 'Reynolds number'), 1e5, 1e-6); assert.equal(val(o, 'Flow regime'), 'Turbulent');
  assert.equal(val(run('reynolds', { vel: '0.01', D: '50', mu: '1' }), 'Flow regime'), 'Laminar');
  assert.equal(val(run('reynolds', { vel: '0.03', D: '100', mu: '1' }), 'Flow regime'), 'Transitional'); // Re = 3000
  bad('reynolds', { vel: '1', D: '100', mu: '0' });
});
test('16 · pipe velocity', () => {
  near(val(run('pipevel', { q: '3600', qu: 'm3h', D: '1000' }), 'Velocity', 0), 4 / Math.PI, 1e-9);
  near(val(run('pipevel', { q: '100', qu: 'gpm', D: '4', lu: 'in' }), 'Velocity', 0), 0.0063090196 / (Math.PI * 0.1016 ** 2 / 4), 1e-6);
});
test('17 · open tank DP', () => { near(val(run('opendp', { dp: '19.6133', span: '4' }), 'Level', 0), 2, 1e-4); near(val(run('opendp', { dp: '19.6133', span: '4' }), 'Level', 3), 50, 1e-3); });
test('18 · closed tank dry leg', () => {
  near(val(run('drydp', { ph: '150', pl: '130.3867' }), 'Level'), 2, 1e-4); bad('drydp', { ph: '100', pl: '120' }, /High-side/);
});
test('19 · closed tank wet leg', () => {
  // zero level: ΔP = −ρw g H = −9.80665 kPa·(H=1 m, ρ=1000) → level 0
  near(val(run('wetdp', { dp: '-9.80665', H: '1', rho: '800', rhoW: '1000' }), 'Level above HP tap'), 0, 1e-9);
  // full level h=2 m, ρ=800: ΔP = 800·g·2 − 1000·g·1 = 5.883990 kPa
  near(val(run('wetdp', { dp: '5.88399', H: '1', rho: '800', rhoW: '1000' }), 'Level above HP tap'), 2, 1e-5);
  const o = run('wetdp', { dp: '0', H: '1', rho: '800', rhoW: '1000', span: '2' }); near(val(o, 'LRV (0 %) ΔP'), -9.80665, 1e-9); near(val(o, 'URV (100 %) ΔP'), 5.88399, 1e-5);
  assert.ok(run('wetdp', { dp: '-12', H: '1', rho: '800', rhoW: '1000' }).warnings.length > 0);
});
test('20 · as-found / as-left', () => {
  const o = run('asfound', { f0: '0.1', f1: '25', f2: '50.5', f3: '75', f4: '100', l0: '0', l1: '25', l2: '50', l3: '75', l4: '100' });
  near(val(o, 'As-found max deviation'), 0.5); assert.equal(val(o, 'As-found result'), 'FAIL'); assert.equal(val(o, 'As-left result'), 'PASS');
  near(val(run('asfound', { lrv: '4', urv: '20', unit: 'mA', f2: '12.04', r2: '12' }), 'As-found max deviation'), 0.25); bad('asfound', {}, /As-found/);
});
test('21 · thermocouple (NIST ITS-90)', () => {
  const t = [['K', 100, 4.096], ['K', 1000, 41.276], ['K', -200, -5.891], ['J', 500, 27.393], ['J', 1000, 57.953], ['T', 100, 4.279], ['T', -200, -5.603], ['T', 400, 20.872], ['R', 1000, 10.506], ['S', 1000, 9.587], ['B', 1000, 4.834], ['B', 1800, 13.591]];
  for (const [ty, tt, e] of t) near(tc.emf(ty, tt), e, 1.5e-3);
  for (const ty of Object.keys(tc.TYPES)) { const r = tc.range(ty); for (let x = Math.max(r.min, r.invMin); x <= r.max; x += 11.3) near(tc.temperature(ty, tc.emf(ty, x)), x, 1e-6); }
  near(val(run('tc', { type: 'K', t: '100', cjc: '25' }), 'Terminal emf (with CJC)'), 4.096 - 1.000, 2e-3); // E_K(25 °C) = 1.000 mV
  near(val(run('tc', { type: 'K', mode: 'mv2t', mv: '3.096', cjc: '25' }), 'Hot-junction temperature'), 100, 0.05);
  near(val(run('tc', { type: 'K', mode: 'mv2t', mv: '4.096', cjcMode: 'ice' }), 'Hot-junction temperature'), 100, 0.05);
  bad('tc', { type: 'T', t: '500', cjcMode: 'ice' }, /between -270 and 400/); bad('tc', { type: 'B', mode: 'mv2t', mv: '0.1', cjcMode: 'ice' }, /emf must be between/);
  bad('tc', { type: 'J', t: '1300', cjcMode: 'ice' });
});
