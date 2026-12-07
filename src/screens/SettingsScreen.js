import React from 'react';
import { Alert, Text } from 'react-native';
import { Screen, Header, Card, Chip, Btn, SectionTitle, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { View } from 'react-native';

export default function SettingsScreen({ nav }) {
  const t = useTheme(); const app = useApp();
  const confirm = (title, fn) => Alert.alert(title, 'This cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: fn }]);
  return (
    <Screen footerInset={false} header={<Header title="Settings" />}>
      <Card>
        <SectionTitle>Appearance</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {[['dark', 'Dark', 'weather-night'], ['light', 'Light', 'white-balance-sunny'], ['system', 'System', 'cellphone']].map(([k, l, i]) => <Chip key={k} label={l} icon={i} active={app.settings.theme === k} onPress={() => app.setSetting('theme', k)} />)}
        </View>
      </Card>
      <Card>
        <SectionTitle>Result precision</SectionTitle>
        <Text style={{ color: t.muted, fontSize: 13 }}>Significant digits shown in results. Calculations always use full precision.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>{[4, 6, 8].map((n) => <Chip key={n} label={`${n} digits`} active={app.settings.sig === n} onPress={() => app.setSetting('sig', n)} />)}</View>
      </Card>
      <Card>
        <SectionTitle>Data</SectionTitle>
        <Text style={{ color: t.muted, fontSize: 13 }}>Everything is stored on this device only. No account, no network.</Text>
        <Btn title="Clear history" icon="history" kind="ghost" onPress={() => confirm('Clear all history?', app.clearHistory)} />
        <Btn title="Delete saved calculations" icon="content-save-off-outline" kind="ghost" onPress={() => confirm('Delete all saved calculations?', app.clearSaved)} />
        <Btn title="Reset app (all data & settings)" icon="delete-forever-outline" kind="danger" onPress={() => confirm('Reset InstruCalc Pro?', app.resetAll)} />
      </Card>
      <Btn title="About InstruCalc Pro" icon="information-outline" kind="ghost" onPress={() => nav.push('About')} />
    </Screen>
  );
}
