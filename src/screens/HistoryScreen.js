import React, { useState } from 'react';
import { Alert, Share, Text, View } from 'react-native';
import { Screen, Header, Card, Chip, Btn, IconBtn, EmptyState, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { mono } from '../constants/theme';

const when = (ts) => { const d = new Date(ts); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };

export default function HistoryScreen({ nav }) {
  const t = useTheme(); const app = useApp(); const [tab, setTab] = useState('history');
  const list = tab === 'history' ? app.history : app.saved;
  const del = tab === 'history' ? app.deleteHistory : app.deleteSaved;
  const clear = () => Alert.alert(tab === 'history' ? 'Clear all history?' : 'Delete all saved calculations?', 'This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete all', style: 'destructive', onPress: tab === 'history' ? app.clearHistory : app.clearSaved }]);
  return (
    <Screen footerInset={false} header={<Header title="History" right={list.length ? <IconBtn name="delete-sweep-outline" label="Clear all" onPress={clear} /> : null} />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label={`History (${app.history.length})`} active={tab === 'history'} onPress={() => setTab('history')} />
        <Chip label={`Saved (${app.saved.length})`} active={tab === 'saved'} onPress={() => setTab('saved')} />
      </View>
      {list.length === 0 ? <EmptyState icon={tab === 'history' ? 'history' : 'content-save-outline'} title={tab === 'history' ? 'No calculations yet' : 'Nothing saved'} text={tab === 'history' ? 'Every successful calculation is logged here automatically.' : 'Tap Save on a result to keep it here.'} /> : null}
      {list.map((e) => (
        <Card key={e.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 15, flex: 1 }}>{e.title}</Text>
            <Text style={{ color: t.muted, fontSize: 12 }}>{when(e.ts)}</Text>
          </View>
          <Text selectable numberOfLines={6} style={[{ color: t.text, fontSize: 13, lineHeight: 19 }, mono]}>{e.text.split('\n').slice(1).join('\n')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title="Open" icon="open-in-new" kind="ghost" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => nav.push('Calculator', { id: e.calcId, inputs: e.inputs })} />
            <Btn title="Share" icon="share-variant" kind="ghost" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => Share.share({ message: e.text }).catch(() => {})} />
            <Btn title="Delete" icon="trash-can-outline" kind="danger" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => del(e.id)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
