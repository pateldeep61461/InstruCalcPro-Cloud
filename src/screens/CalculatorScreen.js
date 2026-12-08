import React, { useMemo, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Screen, Header, IconBtn, Card, Btn, Field, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { byId, defaultsFor } from '../calculators';
import { InputError } from '../utils/validate';
import { fmt, resultText } from '../utils/format';
import { mono } from '../constants/theme';

export default function CalculatorScreen({ id, inputs, nav }) {
  const t = useTheme(); const app = useApp(); const calc = byId[id];
  const [values, setValues] = useState({ ...defaultsFor(calc), ...(inputs || {}) });
  const [outcome, setOutcome] = useState(null); const [error, setError] = useState(null);
  const [showSteps, setShowSteps] = useState(false); const [showNotes, setShowNotes] = useState(false); const [toast, setToast] = useState('');
  const sig = app.settings.sig; const fav = app.favs.includes(id);

  React.useEffect(() => { app.touchRecent(id); /* eslint-disable-next-line */ }, [id]);

  // Which field shows the unit chips for each unitKey, and the labels for suffixes.
  const unitInfo = useMemo(() => {
    const info = {}; for (const f of calc.fields) if (f.unitKey && f.units && !info[f.unitKey]) info[f.unitKey] = { first: f.key, options: f.units };
    return info;
  }, [calc]);
  const unitsFor = (uk) => { const i = unitInfo[uk]; const cur = values[uk]; const hit = i.options.find(([k]) => k === cur); return { label: hit ? hit[1] : '', options: i.options }; };

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 1800); };
  const setValue = (k, v) => { setValues((p) => ({ ...p, [k]: v })); setError(null); };
  const visible = calc.fields.filter((f) => !f.showIf || f.showIf(values));

  const run = () => {
    try {
      const out = calc.compute(values);
      setOutcome(out); setError(null);
      app.addHistory({ calcId: id, title: calc.title, inputs: values, text: resultText(calc.title, out, sig) });
    } catch (e) {
      setOutcome(null);
      setError(e instanceof InputError ? e.message : 'Unexpected error: ' + (e && e.message ? e.message : 'calculation failed.'));
    }
  };
  const preview = calc.preview ? calc.preview(values) : null;
  const reset = () => { setValues(defaultsFor(calc)); setOutcome(null); setError(null); };
  const text = outcome ? resultText(calc.title, outcome, sig) : '';
  const copy = async () => { try { await Clipboard.setStringAsync(text); flash('Copied to clipboard'); } catch (e) { flash('Copy failed'); } };
  const share = async () => { try { await Share.share({ message: text, title: calc.title }); } catch (e) { flash('Share failed'); } };
  const saveIt = () => { app.saveEntry({ calcId: id, title: calc.title, inputs: values, text }); flash('Saved to history → Saved'); };

  return (
    <Screen
      header={<Header title={calc.title} subtitle={`Calculator ${calc.no} of 21`} onBack={nav.pop}
        right={<IconBtn name={fav ? 'star' : 'star-outline'} label={fav ? 'Remove from favourites' : 'Add to favourites'} color={fav ? t.warn : t.text} onPress={() => app.toggleFav(id)} />} />}
    >
      <Card>
        <Text style={{ color: t.muted, fontSize: 12.5, fontWeight: '600' }}>Formula</Text>
        <Text selectable style={[{ color: t.green, fontSize: 14, lineHeight: 21 }, mono]}>{calc.formula}</Text>
      </Card>

      <Card>
        {visible.map((f) => (
          <Field key={f.key} spec={f} values={values} setValue={setValue} unitsFor={unitsFor}
            showChips={!!f.unitKey && unitInfo[f.unitKey] && unitInfo[f.unitKey].first === f.key} />
        ))}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <Btn title="Reset" icon="restore" kind="ghost" onPress={reset} style={{ flex: 1 }} />
          <Btn title="Calculate" icon="calculator-variant" onPress={run} style={{ flex: 2 }} />
        </View>
      </Card>

      {preview ? (
        <Card>
          <Text style={{ color: t.muted, fontSize: 12.5, fontWeight: '600' }}>{preview.title}</Text>
          <View style={{ flexDirection: 'row' }}>{preview.head.map((h, i) => <Text key={i} style={{ flex: 1, color: t.muted, fontSize: 12, fontWeight: '700' }}>{h}</Text>)}</View>
          {preview.rows.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>{r.map((c, j) => <Text key={j} selectable style={[{ flex: 1, color: j === 0 ? t.muted : t.text, fontSize: 15, fontWeight: j === 1 ? '700' : '500' }, mono]}>{c}</Text>)}</View>
          ))}
        </Card>
      ) : null}

      {error ? (
        <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ backgroundColor: t.dangerSoft, borderRadius: 16, padding: 14, flexDirection: 'row', gap: 10 }}>
          <Icon name="alert-circle-outline" size={22} color={t.danger} /><Text style={{ color: t.danger, flex: 1, fontSize: 14.5 }}>{error}</Text>
        </View>
      ) : null}

      {outcome ? (
        <Card style={{ borderColor: t.green }} >
          <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
            <Text style={{ color: t.muted, fontSize: 12.5, fontWeight: '600' }}>Result</Text>
            {outcome.results.map((r, i) => (
              <View key={i} style={{ flexDirection: r.primary && typeof r.value === 'number' ? 'column' : 'row', justifyContent: 'space-between', gap: 2, paddingVertical: 2 }}>
                <Text style={{ color: t.muted, fontSize: 13 }}>{r.label}</Text>
                <Text selectable style={[{ color: r.primary ? t.green : t.text, fontSize: r.primary && typeof r.value === 'number' ? 28 : 15, fontWeight: r.primary ? '800' : '600', flexShrink: 1, textAlign: typeof r.value === 'string' ? 'right' : 'left' }, mono]}>
                  {fmt(r.value, sig)}{r.unit ? <Text style={{ fontSize: 14, color: t.muted, fontWeight: '500' }}>{' ' + r.unit}</Text> : null}
                </Text>
              </View>
            ))}
          </View>
          {outcome.warnings.map((w, i) => (
            <View key={i} style={{ backgroundColor: t.warnSoft, borderRadius: 12, padding: 10, flexDirection: 'row', gap: 8 }}>
              <Icon name="alert-outline" size={18} color={t.warn} /><Text style={{ color: t.warn, flex: 1, fontSize: 13 }}>{w}</Text>
            </View>
          ))}
          <Pressable onPress={() => setShowSteps(!showSteps)} accessibilityRole="button" accessibilityState={{ expanded: showSteps }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={showSteps ? 'chevron-down' : 'chevron-right'} size={20} color={t.blue} /><Text style={{ color: t.blue, fontWeight: '700' }}>Calculation steps</Text>
          </Pressable>
          {showSteps ? outcome.steps.map((st, i) => <Text key={i} selectable style={[{ color: t.text, fontSize: 13, lineHeight: 19 }, mono]}>{i + 1}. {st}</Text>) : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title="Copy" icon="content-copy" kind="ghost" onPress={copy} style={{ flex: 1, paddingHorizontal: 8 }} />
            <Btn title="Share" icon="share-variant" kind="ghost" onPress={share} style={{ flex: 1, paddingHorizontal: 8 }} />
            <Btn title="Save" icon="content-save-outline" kind="ghost" onPress={saveIt} style={{ flex: 1, paddingHorizontal: 8 }} />
          </View>
          {toast ? <Text accessibilityLiveRegion="polite" style={{ color: t.green, textAlign: 'center', fontWeight: '600' }}>{toast}</Text> : null}
        </Card>
      ) : null}

      <Card>
        <Pressable onPress={() => setShowNotes(!showNotes)} accessibilityRole="button" accessibilityState={{ expanded: showNotes }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={showNotes ? 'chevron-down' : 'chevron-right'} size={20} color={t.blue} /><Text style={{ color: t.blue, fontWeight: '700' }}>Assumptions & limitations</Text>
        </Pressable>
        {showNotes ? calc.notes.map((n, i) => <Text key={i} style={{ color: t.muted, fontSize: 13.5, lineHeight: 20 }}>•  {n}</Text>) : null}
      </Card>
    </Screen>
  );
}
