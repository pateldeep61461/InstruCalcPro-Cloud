import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ScrollView, Text, TextInput, View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Screen, Card, SectionTitle, CalcRow, CalcChip, EmptyState, useTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { CALCULATORS, CATEGORIES, byId, search } from '../calculators';
import { mono, radius } from '../constants/theme';

/** The one animated moment: a 4–20 mA scale whose pointer sweeps to mid-scale once on launch. */
function LoopStrip() {
  const t = useTheme(); const x = useRef(new Animated.Value(0)).current; const [pct, setPct] = useState(0); const [w, setW] = useState(0);
  useEffect(() => {
    const id = x.addListener(({ value }) => setPct(Math.round(value)));
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((rm) => {
      if (cancelled) return;
      if (rm) { x.setValue(50); return; }
      Animated.timing(x, { toValue: 50, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    });
    return () => { cancelled = true; x.removeListener(id); };
  }, [x]);
  const ma = 4 + (pct / 100) * 16;
  return (
    <LinearGradient colors={[t.gradA, t.gradB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: t.glassBorder }}>
      <Text style={{ color: t.muted, fontSize: 12.5, fontWeight: '600' }}>Loop signal</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 }} accessible accessibilityLabel="Example loop signal: 12 milliamps equals 50 percent">
        <Text style={[{ color: t.green, fontSize: 38, fontWeight: '800' }, mono]}>{ma.toFixed(2)}</Text>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>mA</Text>
        <Text style={[{ color: t.muted, fontSize: 16 }, mono]}>= {pct} %</Text>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: 16, height: 26, justifyContent: 'center' }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: t.glassBorder }} />
        <Animated.View style={{ position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: t.blue, width: x.interpolate({ inputRange: [0, 100], outputRange: [0, w] }) }} />
        <Animated.View style={{ position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: t.green, borderWidth: 3, borderColor: t.bg, transform: [{ translateX: x.interpolate({ inputRange: [0, 100], outputRange: [0, Math.max(w - 18, 0)] }) }] }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        {['4', '8', '12', '16', '20'].map((n) => <Text key={n} style={[{ color: t.muted, fontSize: 11 }, mono]}>{n}</Text>)}
      </View>
    </LinearGradient>
  );
}

export default function HomeScreen({ nav }) {
  const t = useTheme(); const app = useApp(); const [q, setQ] = useState('');
  const open = (id) => nav.push('Calculator', { id });
  const favs = app.favs.map((i) => byId[i]).filter(Boolean), recents = app.recents.map((i) => byId[i]).filter(Boolean);
  const results = q.trim() ? search(q) : null;

  return (
    <Screen footerInset={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <LinearGradient colors={[t.blue, t.green]} style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="current-dc" size={26} color="#04101F" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }} accessibilityRole="header">InstruCalc Pro</Text>
          <Text style={{ color: t.muted, fontSize: 12.5 }}>Instrumentation engineering calculators · offline</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, minHeight: 50 }}>
        <Icon name="magnify" size={22} color={t.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search 21 calculators" placeholderTextColor={t.muted} accessibilityLabel="Search calculators" style={{ flex: 1, color: t.text, fontSize: 16, paddingHorizontal: 8 }} returnKeyType="search" />
        {q ? <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}><Icon name="close-circle" size={20} color={t.muted} /></Pressable> : null}
      </View>

      {results ? (
        <View style={{ gap: 10 }}>
          {results.length === 0 ? <EmptyState icon="magnify-close" title="No calculators found" text="Try “flow”, “level”, “RTD” or “mA”." /> : results.map((c) => <CalcRow key={c.id} calc={c} onPress={() => open(c.id)} />)}
        </View>
      ) : (
        <>
          <LoopStrip />
          <Pressable onPress={() => nav.push('Report')} accessibilityRole="button" accessibilityLabel="Create calibration report, PDF and Excel"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? t.surface2 : t.blueSoft, borderColor: t.blue, borderWidth: 1, borderRadius: radius.lg, padding: 14 })}>
            <Icon name="file-document-edit-outline" size={28} color={t.blue} />
            <View style={{ flex: 1 }}><Text style={{ color: t.text, fontWeight: '800', fontSize: 15.5 }}>Calibration Report</Text>
              <Text style={{ color: t.muted, fontSize: 12.5 }}>Record readings, see error type, export PDF + Excel</Text></View>
            <Icon name="chevron-right" size={22} color={t.blue} />
          </Pressable>
          {favs.length ? (<View style={{ gap: 10 }}><SectionTitle>Favourites</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{favs.map((c) => <CalcChip key={c.id} calc={c} onPress={() => open(c.id)} />)}</ScrollView></View>) : null}
          {recents.length ? (<View style={{ gap: 10 }}><SectionTitle>Recently used</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{recents.map((c) => <CalcChip key={c.id} calc={c} onPress={() => open(c.id)} />)}</ScrollView></View>) : null}
          <View style={{ gap: 10 }}>
            <SectionTitle>Categories</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {CATEGORIES.map((c) => (
                <Pressable key={c.id} onPress={() => nav.push('Category', { id: c.id })} accessibilityRole="button" accessibilityLabel={`${c.title}, ${CALCULATORS.filter((x) => x.category === c.id).length} calculators`}
                  style={({ pressed }) => ({ width: '48%', flexGrow: 1, backgroundColor: pressed ? t.surface2 : t.surface, borderColor: t.border, borderWidth: 1, borderRadius: radius.md, padding: 14, gap: 10 })}>
                  <Icon name={c.icon} size={26} color={t.blue} />
                  <View><Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{c.title}</Text>
                    <Text style={{ color: t.muted, fontSize: 12.5 }}>{CALCULATORS.filter((x) => x.category === c.id).length} calculators</Text></View>
                </Pressable>
              ))}
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}
