import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Card, SectionTitle, useTheme } from '../components/ui';
import app from '../../app.json';

const SOURCES = [
  'RTD: Callendar–Van Dusen equation and constants per IEC 60751 (α = 0.00385).',
  'Thermocouples: NIST ITS-90 reference functions (J, K, T, R, S, B), checked against published NIST table values.',
  'Hydrostatics, Reynolds number, velocity, voltage drop, Ohm’s law: standard textbook formulas.',
  'Cv/Kv: Cv = Q√(SG/ΔP) with Kv = Cv/1.1561, non-choked liquid flow only.',
  'Orifice: simplified incompressible/expansible mass-flow equation. Not an ISO 5167 calculation.',
];
export default function AboutScreen({ nav }) {
  const t = useTheme(); const v = app.expo.version;
  const P = ({ children }) => <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21 }}>{children}</Text>;
  return (
    <Screen header={<Header title="About" onBack={nav.pop} />}>
      <Card>
        <Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>InstruCalc Pro</Text>
        <Text style={{ color: t.green, fontWeight: '700' }}>Version {v} · {app.expo.android.package}</Text>
        <P>Offline calculators for instrumentation, automation and calibration engineers: 21 calculators, history, favourites and a unit converter. No account, no ads, no internet permission.</P>
      </Card>
      <Card><SectionTitle>Formula sources</SectionTitle>{SOURCES.map((s, i) => <P key={i}>•  {s}</P>)}</Card>
      <Card><SectionTitle>Important</SectionTitle>
        <P>Results are engineering aids. Verify safety-critical, custody-transfer or regulatory calculations against the applicable standard and manufacturer data. The app does not claim compliance with ISO 5167, IEC 60534 or any other standard.</P>
      </Card>
    </Screen>
  );
}
