import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Screen, Header, Card, Btn, Chip, Field, SectionTitle, IconBtn, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import * as C from '../formulas/calibration';
import { buildHtml } from '../report/html';
import { buildXlsx } from '../report/xlsx';
import { toBase64 } from '../report/zip';
import { InputError } from '../utils/validate';
import { fmt } from '../utils/format';
import { mono, radius } from '../constants/theme';

const emptyRows = (n) => Array.from({ length: n }, () => ({ s: '', b: '', a: '' }));
const blank = () => ({
  type: 'tx', tech: '', eng: '', plant: '', section: '', service: '', tag: '', lrv: '', urv: '', ru: 'bar', ruCustom: '', model: '', serial: '', equip: '', tol: '',
  calDate: C.todayText(), dueDate: '', testEq: '', stdU: 'range', befU: 'range', aftU: 'range', rows: emptyRows(5),
});
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const safe = (s) => String(s).replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'instrument';
const sg = (x) => (x === null || x === undefined ? '—' : (x > 0 ? '+' : '') + x.toFixed(3) + ' %');

function Cell({ label, value, onChange, placeholder }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: t.muted, fontSize: 11.5, fontWeight: '600' }} numberOfLines={1}>{label}</Text>
      <TextInput value={value} onChangeText={(x) => onChange(x.replace(/[^0-9.,\-+eE]/g, ''))} keyboardType="decimal-pad" inputMode="decimal" placeholder={placeholder || '—'} placeholderTextColor={t.muted}
        accessibilityLabel={label} style={[{ backgroundColor: t.bg, borderColor: t.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, color: t.text, fontSize: 16 }, mono]} />
    </View>
  );
}
const UnitRow = ({ title, value, options, onPick }) => (
  <View style={{ gap: 6 }}><Text style={{ fontSize: 13, fontWeight: '600', color: useTheme().muted }}>{title}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{options.map(([k, l]) => <Chip key={k} label={l} active={value === k} onPress={() => onPick(k)} />)}</View></View>
);

export default function ReportScreen({ nav }) {
  const t = useTheme(); const app = useApp();
  const [f, setF] = useState(() => ({ ...blank(), ...(app.reportDraft || {}) }));
  const [error, setError] = useState(null); const [busy, setBusy] = useState(false); const [files, setFiles] = useState(null); const [msg, setMsg] = useState('');

  useEffect(() => { const id = setTimeout(() => app.setReportDraft(f), 700); return () => clearTimeout(id); /* eslint-disable-next-line */ }, [f]);

  const set = (k, v) => {
    setError(null); setFiles(null);
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === 'ru' || k === 'ruCustom') for (const u of ['stdU', 'befU', 'aftU']) n[u] = C.normUnit(n[u], n);
      if (k === 'type') n.rows = v === 'tx' ? [...p.rows, ...emptyRows(5)].slice(0, 5) : p.rows;
      return n;
    });
  };
  const setRow = (i, k, v) => { setError(null); setFiles(null); setF((p) => ({ ...p, rows: p.rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)) })); };
  const unitOpts = C.columnUnits(f);
  const live = useMemo(() => C.liveRows(f), [f]);
  const readings = useMemo(() => { try { return C.computeReadings(f); } catch (e) { return null; } }, [f]);
  const points = useMemo(() => { const a = C.P(f.lrv), b = C.P(f.urv); return a !== null && b !== null && a !== b ? C.testPoints(a, b) : null; }, [f.lrv, f.urv]);
  const unitName = C.rangeLabel(f);

  const genPoints = (n) => {
    const c = C.rangeContext(f);
    const su = C.normUnit(f.stdU, f);
    setF((p) => ({ ...p, rows: Array.from({ length: n }, (_, i) => ({ s: c ? String(Number(C.idealValue(su, i / (n - 1), c).toFixed(4))) : '', b: '', a: '' })) }));
  };
  const field = (key, label, extra = {}) => <Field spec={{ key, label, type: 'text', caps: 'words', ...extra }} values={f} setValue={set} unitsFor={() => ({})} />;

  const create = async () => {
    setError(null); setFiles(null); setMsg('');
    let rep; try { rep = C.computeReport(f); } catch (e) { setError(e instanceof InputError ? e.message : 'Could not build the report: ' + e.message); return; }
    setBusy(true);
    try {
      const base = `Cal_Report_${safe(rep.meta.tag)}_${safe(rep.meta.calDate)}`;
      const pdf = await Print.printToFileAsync({ html: buildHtml(rep), base64: true, width: 595, height: 842 });
      const xlsxB64 = toBase64(buildXlsx(rep));
      const pdfPath = FileSystem.cacheDirectory + base + '.pdf', xlsxPath = FileSystem.cacheDirectory + base + '.xlsx';
      await FileSystem.writeAsStringAsync(pdfPath, pdf.base64, { encoding: FileSystem.EncodingType.Base64 });
      await FileSystem.writeAsStringAsync(xlsxPath, xlsxB64, { encoding: FileSystem.EncodingType.Base64 });
      setFiles({ base, pdfPath, xlsxPath, pdfB64: pdf.base64, xlsxB64 });
    } catch (e) { setError('Could not create the files: ' + (e && e.message ? e.message : 'unknown error')); }
    setBusy(false);
  };
  const share = async (path, mime) => {
    try { if (!(await Sharing.isAvailableAsync())) { setError('Sharing is not available on this device. Use “Save both to a folder”.'); return; } await Sharing.shareAsync(path, { mimeType: mime, dialogTitle: 'Calibration report' }); }
    catch (e) { setError('Share failed: ' + e.message); }
  };
  const saveFolder = async () => {
    try {
      const SAF = FileSystem.StorageAccessFramework, perm = await SAF.requestDirectoryPermissionsAsync();
      if (!perm.granted) return;
      const a = await SAF.createFileAsync(perm.directoryUri, files.base, 'application/pdf'); await FileSystem.writeAsStringAsync(a, files.pdfB64, { encoding: FileSystem.EncodingType.Base64 });
      const b = await SAF.createFileAsync(perm.directoryUri, files.base, XLSX_MIME); await FileSystem.writeAsStringAsync(b, files.xlsxB64, { encoding: FileSystem.EncodingType.Base64 });
      setMsg('Saved PDF and Excel to the folder you chose.'); setError(null);
    } catch (e) { setError('Could not save to the folder: ' + e.message); }
  };
  const newReport = () => Alert.alert('Start a new report?', 'Technician, engineer, plant and test equipment are kept; everything else is cleared.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'New report', onPress: () => { const k = blank(); setF({ ...k, tech: f.tech, eng: f.eng, plant: f.plant, testEq: f.testEq }); setFiles(null); setError(null); } }]);

  const tx = f.type !== 'pg';
  const errText = (e) => (e === null || e === undefined ? null : sg(e));
  const tolN = C.P(f.tol);
  const colour = (e) => (e === null || e === undefined ? t.muted : tolN === null ? t.text : Math.abs(e) <= tolN + 1e-9 ? t.green : t.danger);

  return (
    <Screen header={<Header title="Calibration Report" subtitle="Draft saves automatically" onBack={nav.pop} right={<IconBtn name="file-plus-outline" label="New report" onPress={newReport} />} />}>
      <Card>
        <SectionTitle>Calibrating person</SectionTitle>
        {field('tech', 'Technician name', { placeholder: 'Full name' })}
        {field('eng', 'Engineer in charge', { placeholder: 'Full name' })}
      </Card>

      <Card>
        <SectionTitle>Instrument data</SectionTitle>
        <View style={{ gap: 8 }}><Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>Instrument type</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Transmitter (5-point)" active={tx} onPress={() => set('type', 'tx')} /><Chip label="Pressure gauge (variable points)" active={!tx} onPress={() => set('type', 'pg')} /></View></View>
        {field('plant', 'Plant')}{field('section', 'Section (optional)')}{field('service', 'Service (optional)')}
        {field('tag', 'Inst. tag no.', { caps: 'characters', placeholder: 'e.g. PT-2041' })}
        <Field spec={{ key: 'lrv', label: 'LRV (0 %)', neg: true, unitKey: 'ru' }} values={f} setValue={set} unitsFor={() => ({ label: unitName, options: C.RANGE_UNITS })} showChips />
        {f.ru === 'custom' ? field('ruCustom', 'Range unit (type it)', { placeholder: 'e.g. mm/s' }) : null}
        <Field spec={{ key: 'urv', label: 'URV (100 %)', neg: true, unitKey: 'ru' }} values={f} setValue={set} unitsFor={() => ({ label: unitName, options: C.RANGE_UNITS })} />
        {field('model', 'Model no.', { caps: 'characters' })}{field('serial', 'Serial no.', { caps: 'characters' })}
        {field('equip', 'Equipment (optional)')}
        <Field spec={{ key: 'tol', label: 'Tolerance (optional, ± % of span)', placeholder: 'e.g. 0.25' }} values={f} setValue={set} unitsFor={() => ({})} />
        <DateField label="Calibration date" value={f.calDate} onChange={(v) => set('calDate', v)} chips={[['Today', () => C.todayText()]]} />
        <DateField label="Calibration due date" value={f.dueDate} onChange={(v) => set('dueDate', v)} chips={[['+6 months', () => C.addMonths(f.calDate, 6)], ['+1 year', () => C.addMonths(f.calDate, 12)], ['+2 years', () => C.addMonths(f.calDate, 24)]]} />
        {field('testEq', 'Test equipment', { multiline: true, placeholder: 'Make / model / serial / certificate no.' })}
      </Card>

      {points ? (
        <Card>
          <SectionTitle>5-point test values</SectionTitle>
          <View style={{ flexDirection: 'row' }}>{['% span', `Apply (${unitName})`, 'mA (4–20)', 'V (1–5)'].map((h) => <Text key={h} style={{ flex: 1, color: t.muted, fontSize: 12, fontWeight: '700' }}>{h}</Text>)}</View>
          {points.map((p) => <View key={p.pct} style={{ flexDirection: 'row' }}>
            <Text style={[{ flex: 1, color: t.muted }, mono]}>{p.pct} %</Text><Text style={[{ flex: 1, color: t.text, fontWeight: '700' }, mono]}>{fmt(p.value, 6)}</Text>
            <Text style={[{ flex: 1, color: t.text }, mono]}>{fmt(p.mA420, 5)}</Text><Text style={[{ flex: 1, color: t.text }, mono]}>{fmt(p.V15, 5)}</Text></View>)}
        </Card>
      ) : null}

      <Card>
        <SectionTitle>Calibration readings</SectionTitle>
        <UnitRow title="Standard signal unit" value={C.normUnit(f.stdU, f)} options={unitOpts} onPick={(k) => set('stdU', k)} />
        <UnitRow title="Instrument reading BEFORE adjustment — unit" value={C.normUnit(f.befU, f)} options={unitOpts} onPick={(k) => set('befU', k)} />
        <UnitRow title="Instrument reading AFTER adjustment — unit" value={C.normUnit(f.aftU, f)} options={unitOpts} onPick={(k) => set('aftU', k)} />
        <Text style={{ color: t.muted, fontSize: 12.5 }}>{tx ? 'Standard values are pre-filled at 0/25/50/75/100 % (type over them if your applied value differs). Leave “After” empty if no adjustment was made.' : 'Enter each applied point. Use the buttons to create evenly spaced points, then fill the readings.'}</Text>
        {!tx ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[5, 6, 11].map((n) => <Chip key={n} label={`${n} points`} onPress={() => genPoints(n)} />)}
          <Chip label="+ Add point" icon="plus" onPress={() => setF((p) => ({ ...p, rows: [...p.rows, { s: '', b: '', a: '' }] }))} /></View> : null}
        {f.rows.map((r, i) => {
          const L = live && live[i], pct = tx ? C.TX_PCTS[i] : null;
          return (
            <View key={i} style={{ borderWidth: 1, borderColor: t.border, borderRadius: radius.md, padding: 10, gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: t.text, fontWeight: '700' }}>{tx ? `Point ${i + 1} · ${pct} %` : `Point ${i + 1}`}</Text>
                {!tx && f.rows.length > 2 ? <IconBtn name="close" size={20} label={`Remove point ${i + 1}`} onPress={() => setF((p) => ({ ...p, rows: p.rows.filter((_, j) => j !== i) }))} /> : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Cell label="Standard" value={r.s} onChange={(v) => setRow(i, 's', v)} placeholder={L && L.ideal !== null ? String(Number(L.ideal.toFixed(4))) : undefined} />
                <Cell label="Before" value={r.b} onChange={(v) => setRow(i, 'b', v)} />
                <Cell label="After" value={r.a} onChange={(v) => setRow(i, 'a', v)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <Text style={[{ color: colour(L && L.befErr), fontSize: 13, fontWeight: '600' }, mono]}>Err before: {(L && errText(L.befErr)) || '—'}</Text>
                <Text style={[{ color: colour(L && L.aftErr), fontSize: 13, fontWeight: '600' }, mono]}>Err after: {(L && errText(L.aftErr)) || '—'}</Text>
              </View>
            </View>
          );
        })}
      </Card>

      {readings ? (
        <Card style={{ borderColor: t.green }}>
          <SectionTitle>Error analysis</SectionTitle>
          {[['Before adjustment', readings.before], ['After adjustment', readings.after]].map(([title, s]) => s ? (
            <View key={title} style={{ gap: 6 }}>
              <Text style={{ color: t.muted, fontWeight: '700', fontSize: 13 }}>{title}</Text>
              <Text style={{ color: s.pass === null ? t.text : s.pass ? t.green : t.danger, fontWeight: '800', fontSize: 15 }}>Max error {sg(s.maxErr)} (point {s.atN}){s.pass === null ? '' : s.pass ? ' — PASS' : ' — FAIL'}</Text>
              {s.analysis.types.map((ty, i) => <Text key={i} style={{ color: t.text, fontSize: 13.5, lineHeight: 20 }}>• <Text style={{ fontWeight: '700' }}>{ty.label}.</Text> {ty.text}{ty.hint ? ' ' + ty.hint : ''}</Text>)}
            </View>) : null)}
          {readings.before.analysis.notes.map((n, i) => <Text key={i} style={{ color: t.warn, fontSize: 12.5 }}>{n}</Text>)}
          <Text style={{ color: t.muted, fontSize: 12 }}>Pattern threshold: {readings.before.analysis.threshold.toFixed(3)} % of span ({readings.before.analysis.thresholdFromTolerance ? '50 % of tolerance' : 'default — enter a tolerance to change it'}). Hysteresis is not assessed.</Text>
        </Card>
      ) : null}

      {error ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: t.dangerSoft, borderRadius: 16, padding: 14, flexDirection: 'row', gap: 10 }}><Icon name="alert-circle-outline" size={22} color={t.danger} /><Text style={{ color: t.danger, flex: 1 }}>{error}</Text></View> : null}

      <Btn title={busy ? 'Creating…' : 'Create PDF + Excel report'} icon="file-export-outline" onPress={create} disabled={busy} />

      {files ? (
        <Card style={{ borderColor: t.green }}>
          <Text style={{ color: t.green, fontWeight: '800' }}>Report ready</Text>
          <Text selectable style={[{ color: t.muted, fontSize: 12.5 }, mono]}>{files.base}.pdf{'\n'}{files.base}.xlsx</Text>
          <Btn title="Save both to a folder" icon="folder-download-outline" onPress={saveFolder} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title="Share PDF" icon="file-pdf-box" kind="ghost" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => share(files.pdfPath, 'application/pdf')} />
            <Btn title="Share Excel" icon="file-excel-outline" kind="ghost" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => share(files.xlsxPath, XLSX_MIME)} />
          </View>
          {msg ? <Text accessibilityLiveRegion="polite" style={{ color: t.green, fontWeight: '600' }}>{msg}</Text> : null}
        </Card>
      ) : null}
    </Screen>
  );
}

function DateField({ label, value, onChange, chips }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text>
      <TextInput value={value} onChangeText={(x) => onChange(x.replace(/[^0-9/.\-]/g, ''))} keyboardType="numbers-and-punctuation" placeholder="DD/MM/YYYY" placeholderTextColor={t.muted} accessibilityLabel={label}
        style={[{ backgroundColor: t.bg, borderColor: t.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, color: t.text, fontSize: 18 }, mono]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chips.map(([l, fn]) => <Chip key={l} label={l} onPress={() => { const v = fn(); if (v) onChange(v); }} />)}</View>
    </View>
  );
}
