// A4 HTML for expo-print → PDF.
const { fmt } = require('../utils/format');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n4 = (x) => (x === null || x === undefined ? '—' : String(Number(x.toFixed(4))));
const e3 = (x) => (x === null || x === undefined ? '—' : (x > 0 ? '+' : '') + x.toFixed(3));

function buildHtml(rep) {
  const m = rep.meta, th = rep.before.analysis;
  const kv = (k, v) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
  const cls = (p) => (p === null || p === undefined ? '' : p ? 'ok' : 'bad');
  const verdict = (p) => (p === null ? 'Tolerance not entered' : p ? 'PASS' : 'FAIL');
  const analysis = (title, s) => `<div class="an"><h3>${title}</h3><p class="${cls(s.pass)}"><b>Max error ${e3(s.maxErr)} % of span</b> (point ${s.atN}) — ${verdict(s.pass)}</p><ul>${s.analysis.types.map((t) => `<li><b>${esc(t.label)}.</b> ${esc(t.text)}${t.hint ? ` <i>${esc(t.hint)}</i>` : ''}</li>`).join('')}</ul></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Helvetica, Arial, sans-serif; color: #0a1628; font-size: 11px; margin: 0; }
  .band { background: #0a1628; color: #fff; padding: 14px 16px; border-radius: 6px; }
  .band h1 { margin: 0; font-size: 20px; letter-spacing: 1px; } .band p { margin: 3px 0 0; color: #9aaecb; font-size: 11px; }
  h2 { font-size: 12px; background: #e8eef7; padding: 5px 8px; margin: 14px 0 6px; border-left: 4px solid #1f6feb; }
  table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #9fb0c8; padding: 5px 7px; text-align: left; vertical-align: top; }
  .kv th { width: 30%; background: #f2f6fb; } .grid th { background: #1f3a63; color: #fff; text-align: center; font-size: 10px; } .grid td { text-align: center; }
  td.ok { background: #d5f5e3; font-weight: bold; } td.bad { background: #fadbd8; font-weight: bold; } p.ok { color: #0a7a52; } p.bad { color: #b3261e; }
  .an { margin-top: 6px; } .an h3 { font-size: 11px; margin: 6px 0 2px; } .an ul { margin: 2px 0 0 16px; padding: 0; } .an p { margin: 2px 0; }
  .note { font-size: 9px; color: #55657f; margin-top: 8px; } .sign { margin-top: 26px; display: flex; gap: 24px; } .sign div { flex: 1; border-top: 1px solid #0a1628; padding-top: 4px; font-size: 10px; }
  </style></head><body>
  <div class="band"><h1>CALIBRATION REPORT</h1><p>${esc(m.plant)} · Tag ${esc(m.tag)} · ${esc(m.calDate)}</p></div>
  <h2>Instrument data</h2>
  <table class="kv">${kv('Plant', m.plant)}${kv('Section', m.section || '—')}${kv('Service', m.service || '—')}${kv('Instrument tag no.', m.tag)}${kv('Instrument type', m.typeLabel)}${kv('Range (LRV to URV)', rep.range.text)}${kv('Model no. / Serial no.', `${m.model} / ${m.serial}`)}${kv('Equipment', m.equipment || '—')}${kv('Tolerance', rep.tol === null ? '—' : `± ${fmt(rep.tol, 5)} % of span`)}${kv('Calibration date', m.calDate)}${kv('Calibration due date', m.dueDate)}${kv('Test equipment', m.testEq)}</table>
  <h2>Calibrating person</h2><table class="kv">${kv('Technician', m.tech)}${kv('Engineer in charge', m.eng)}</table>
  <h2>Calibration readings</h2>
  <table class="grid"><tr><th>Point</th><th>% of span</th><th>Standard signal<br>(${esc(rep.units.std)})</th><th>Inst. reading<br>BEFORE adjustment<br>(${esc(rep.units.bef)})</th><th>Inst. reading<br>AFTER adjustment<br>(${esc(rep.units.aft)})</th><th>Error BEFORE<br>(% of span)</th><th>Error AFTER<br>(% of span)</th></tr>
  ${rep.rows.map((x) => `<tr><td>${x.n}</td><td>${n4(x.stdPct)}</td><td>${n4(x.std)}</td><td>${n4(x.bef)}</td><td>${x.aft === null ? '—' : n4(x.aft)}</td><td class="${cls(x.befPass)}">${e3(x.befErr)}</td><td class="${cls(x.aftPass)}">${e3(x.aftErr)}</td></tr>`).join('')}</table>
  <h2>Result &amp; error analysis</h2>${analysis('Before adjustment', rep.before)}${rep.after ? analysis('After adjustment', rep.after) : '<p class="note">No adjustment readings entered.</p>'}
  <p class="note">Error % = (instrument reading − standard) ÷ span × 100, with every value converted to % of span. Error-type detection uses the end-point zero and span and the largest mid-range deviation; threshold ${th.threshold.toFixed(3)} % of span (${th.thresholdFromTolerance ? '50 % of the tolerance' : 'default, since no tolerance was entered'}). Hysteresis is not assessed.</p>
  <div class="sign"><div>Calibrated by (sign &amp; date)<br>${esc(m.tech)}</div><div>Checked / approved by (sign &amp; date)<br>${esc(m.eng)}</div></div>
  </body></html>`;
}
module.exports = { buildHtml };
