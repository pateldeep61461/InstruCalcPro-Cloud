import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Screen, Header, Card, Chip, Field, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import * as U from '../formulas/units';
import { fmt } from '../utils/format';
import { mono } from '../constants/theme';

const SETS = { pressure: ['Pressure', U.PRESSURE, 'bar'], length: ['Length', U.LENGTH, 'm'], volume: ['Volume', U.VOLUME, 'L'], flow: ['Flow', U.FLOW, 'm3h'], density: ['Density', U.DENSITY, 'kgm3'], velocity: ['Velocity', U.VELOCITY, 'ms'], viscosity: ['Viscosity', U.VISCOSITY, 'cP'], temperature: ['Temperature', null, 'C'] };

export default function ConverterScreen() {
  const t = useTheme(); const { settings } = useApp();
  const [cat, setCat] = useState('pressure'); const [units, setUnits] = useState(() => Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, v[2]]))); const [x, setX] = useState('1');
  const [name, set] = SETS[cat]; const from = units[cat];
  const options = set ? set.options : U.TEMP.options;
  const n = Number(String(x).replace(',', '.')); const valid = String(x).trim() !== '' && Number.isFinite(n);
  const out = !valid ? [] : set ? options.map(([k, l]) => [l, (n * set.f[from]) / set.f[k], k]) : options.map(([k, l]) => [l, U.TEMP.fromC(k, U.TEMP.toC(from, n)), k]);
  const belowZero = !set && valid && U.TEMP.toC(from, n) < -273.15 - 1e-9;
  return (
    <Screen footerInset={false} header={<Header title="Unit Converter" subtitle="Offline · all units at once" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(SETS).map(([k, v]) => <Chip key={k} label={v[0]} active={cat === k} onPress={() => setCat(k)} />)}</View>
      <Card>
        <Field spec={{ key: 'x', label: `${name} value`, neg: true, unitKey: 'u' }} values={{ x, u: from }} setValue={(k, v) => (k === 'x' ? setX(v) : setUnits((p) => ({ ...p, [cat]: v })))} unitsFor={() => ({ label: (options.find(([k]) => k === from) || [])[1], options })} showChips />
      </Card>
      <Card>
        {!valid ? <Text style={{ color: t.muted }}>Enter a number to convert.</Text> : belowZero ? <Text style={{ color: t.danger }}>Temperature is below absolute zero.</Text> : out.map(([l, v, k]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
            <Text style={{ color: k === from ? t.green : t.muted, fontSize: 14 }}>{l}</Text>
            <Text selectable style={[{ color: k === from ? t.green : t.text, fontSize: 16, fontWeight: '600' }, mono]}>{fmt(v, settings.sig)}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
