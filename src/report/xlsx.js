// Builds a formatted .xlsx (SpreadsheetML) for the calibration report, with no third-party libraries.
const { zipStore, utf8 } = require('./zip');
const { fmt } = require('../utils/format');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const col = (n) => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
// cell styles (cellXfs index)
const S = { def: 0, title: 1, label: 2, value: 3, head: 4, cell: 5, pass: 6, fail: 7, note: 8, section: 9, big: 10, sign: 11 };

class Sheet {
  constructor() { this.rows = {}; this.merges = []; this.heights = {}; }
  set(r, c, v, s = S.def) { (this.rows[r] = this.rows[r] || {})[c] = { v, s }; }
  merge(r, c1, c2, v, s) { this.set(r, c1, v, s); for (let c = c1 + 1; c <= c2; c++) this.set(r, c, null, s); this.merges.push(`${col(c1)}${r}:${col(c2)}${r}`); }
  xml(widths) {
    const rowNums = Object.keys(this.rows).map(Number).sort((a, b) => a - b);
    const sd = rowNums.map((r) => {
      const cells = Object.keys(this.rows[r]).map(Number).sort((a, b) => a - b).map((c) => {
        const { v, s } = this.rows[r][c], ref = col(c) + r;
        if (v === null || v === undefined || v === '') return `<c r="${ref}" s="${s}"/>`;
        if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
        return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
      }).join('');
      const h = this.heights[r];
      return `<row r="${r}"${h ? ` ht="${h}" customHeight="1"` : ''}>${cells}</row>`;
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      `<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="18"/>` +
      `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` +
      `<sheetData>${sd}</sheetData><mergeCells count="${this.merges.length}">${this.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>';
  }
}

const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF55657F"/><name val="Calibri"/></font><font><b/><sz val="13"/><color rgb="FF0A1628"/><name val="Calibri"/></font></fonts>' +
  '<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF1F3A63"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFD5F5E3"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFADBD8"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF0A1628"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9FB0C8"/></left><right style="thin"><color rgb="FF9FB0C8"/></right><top style="thin"><color rgb="FF9FB0C8"/></top><bottom style="thin"><color rgb="FF9FB0C8"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="3" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="5" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="bottom"/></xf></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

const n4 = (x) => (x === null || x === undefined ? '' : Number(x.toFixed(4)));
const e3 = (x) => (x === null || x === undefined ? '' : Number(x.toFixed(3)));

function buildXlsx(rep) {
  const sh = new Sheet(); let r = 1;
  const COLS = 7;
  sh.merge(r, 0, COLS - 1, 'CALIBRATION REPORT', S.title); sh.heights[r] = 34; r += 2;
  const info = (label, value) => { sh.merge(r, 0, 1, label, S.label); sh.merge(r, 2, COLS - 1, value, S.value); r++; };
  const m = rep.meta;
  sh.merge(r, 0, COLS - 1, 'Instrument data', S.section); r++;
  info('Plant', m.plant); info('Section', m.section || '—'); info('Service', m.service || '—'); info('Instrument tag no.', m.tag);
  info('Instrument type', m.typeLabel); info('Range (LRV to URV)', rep.range.text); info('Model no.', m.model); info('Serial no.', m.serial);
  info('Equipment', m.equipment || '—'); info('Tolerance', rep.tol === null ? '—' : `± ${fmt(rep.tol, 5)} % of span`);
  info('Calibration date', m.calDate); info('Calibration due date', m.dueDate); info('Test equipment', m.testEq);
  r++; sh.merge(r, 0, COLS - 1, 'Calibrating person', S.section); r++;
  info('Technician', m.tech); info('Engineer in charge', m.eng);
  r++; sh.merge(r, 0, COLS - 1, 'Calibration readings', S.section); r++;
  ['Point', '% of span', `Standard signal (${rep.units.std})`, `Inst. reading BEFORE adjustment (${rep.units.bef})`, `Inst. reading AFTER adjustment (${rep.units.aft})`, 'Error BEFORE (% of span)', 'Error AFTER (% of span)']
    .forEach((h, c) => sh.set(r, c, h, S.head));
  sh.heights[r] = 48; r++;
  for (const x of rep.rows) {
    sh.set(r, 0, x.n, S.cell); sh.set(r, 1, n4(x.stdPct), S.cell); sh.set(r, 2, n4(x.std), S.cell); sh.set(r, 3, n4(x.bef), S.cell);
    sh.set(r, 4, x.aft === null ? '—' : n4(x.aft), S.cell);
    sh.set(r, 5, e3(x.befErr), x.befPass === null ? S.cell : x.befPass ? S.pass : S.fail);
    sh.set(r, 6, x.aftErr === null ? '—' : e3(x.aftErr), x.aftPass === null || x.aftPass === undefined ? S.cell : x.aftPass ? S.pass : S.fail);
    r++;
  }
  r++; sh.merge(r, 0, COLS - 1, 'Result summary', S.section); r++;
  const verdict = (p) => (p === null ? 'Tolerance not entered' : p ? 'PASS' : 'FAIL');
  info('Max error before adjustment', `${e3(rep.before.maxErr)} % of span (point ${rep.before.atN}) — ${verdict(rep.before.pass)}`);
  if (rep.after) info('Max error after adjustment', `${e3(rep.after.maxErr)} % of span (point ${rep.after.atN}) — ${verdict(rep.after.pass)}`);
  const typeLines = (a) => a.analysis.types.map((t) => t.text + (t.hint ? ' ' + t.hint : '')).join('  |  ');
  info('Error type (before adjustment)', typeLines(rep.before)); sh.heights[r - 1] = 20 + 15 * Math.floor(typeLines(rep.before).length / 70);
  if (rep.after) { info('Error type (after adjustment)', typeLines(rep.after)); sh.heights[r - 1] = 20 + 15 * Math.floor(typeLines(rep.after).length / 70); }
  const th = rep.before.analysis;
  sh.merge(r, 0, COLS - 1, `Error % = (instrument reading − standard) / span × 100, both converted to % of span. Error-type detection uses end-point zero/span and mid-range deviation; threshold ${th.threshold.toFixed(3)} % of span (${th.thresholdFromTolerance ? '50 % of tolerance' : 'default, as no tolerance was entered'}). Hysteresis is not assessed.`, S.note); sh.heights[r] = 44; r += 2;
  sh.merge(r, 0, 2, 'Calibrated by (sign & date):', S.label); sh.merge(r, 3, COLS - 1, '', S.value); sh.heights[r] = 34; r++;
  sh.merge(r, 0, 2, 'Checked / approved by (sign & date):', S.label); sh.merge(r, 3, COLS - 1, '', S.value); sh.heights[r] = 34;

  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Calibration Report" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', sh.xml([9, 11, 20, 24, 24, 18, 18])],
  ];
  return zipStore(files.map(([name, xml]) => ({ name, data: utf8(xml) })));
}
module.exports = { buildXlsx };
