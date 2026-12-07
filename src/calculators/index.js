// Calculator registry. Each calculator is an independent module: { id, title, category, icon, desc, formula, notes, fields, compute }.
const list = [
  require('./c01_mA420'), require('./c02_mAtoPV'), require('./c03_dpFlow'), require('./c04_hydrostatic'), require('./c05_pt100'),
  require('./c06_fivePoint'), require('./c07_ohm'), require('./c08_voltageDrop'), require('./c09_tank'), require('./c10_cv'),
  require('./c11_pressureConv'), require('./c12_tempConv'), require('./c13_pressureRange'), require('./c14_orifice'), require('./c15_reynolds'),
  require('./c16_pipeVelocity'), require('./c17_openTankDp'), require('./c18_dryLeg'), require('./c19_wetLeg'), require('./c20_asFoundLeft'), require('./c21_thermocouple'),
];
const CATEGORIES = [
  { id: 'signal', title: 'Signal & Scaling', icon: 'current-dc' },
  { id: 'flow', title: 'Flow', icon: 'waves' },
  { id: 'level', title: 'Level', icon: 'cylinder' },
  { id: 'temperature', title: 'Temperature', icon: 'thermometer' },
  { id: 'calibration', title: 'Calibration', icon: 'clipboard-check-outline' },
  { id: 'electrical', title: 'Electrical', icon: 'flash' },
  { id: 'convert', title: 'Converters', icon: 'swap-horizontal' },
];
const byId = Object.fromEntries(list.map((c, i) => [c.id, { ...c, no: i + 1 }]));
const all = list.map((c) => byId[c.id]);

/** Default value map for a calculator (including unit-chip defaults). */
function defaultsFor(calc) {
  const d = {};
  for (const f of calc.fields) {
    if (f.default !== undefined) d[f.key] = f.default; else if (f.type !== 'select' && f.type !== 'text') d[f.key] = '';
    if (f.unitKey && f.unitDefault !== undefined) d[f.unitKey] = f.unitDefault;
  }
  return d;
}
function search(q) {
  const s = q.trim().toLowerCase(); if (!s) return all;
  return all.filter((c) => (c.title + ' ' + c.desc + ' ' + c.category + ' ' + c.formula).toLowerCase().includes(s));
}
module.exports = { CALCULATORS: all, CATEGORIES, byId, defaultsFor, search };
