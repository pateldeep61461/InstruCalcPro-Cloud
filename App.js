import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, Text, View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import HomeScreen from './src/screens/HomeScreen';
import CategoryScreen from './src/screens/CategoryScreen';
import CalculatorScreen from './src/screens/CalculatorScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ConverterScreen from './src/screens/ConverterScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AboutScreen from './src/screens/AboutScreen';
import ReportScreen from './src/screens/ReportScreen';

const TABS = [['Home', 'view-dashboard-outline', 'Home'], ['Converter', 'swap-horizontal', 'Convert'], ['History', 'history', 'History'], ['Settings', 'cog-outline', 'Settings']];
const TAB_SCREENS = { Home: HomeScreen, Converter: ConverterScreen, History: HistoryScreen, Settings: SettingsScreen };
const PUSHED = { Calculator: CalculatorScreen, Category: CategoryScreen, About: AboutScreen, Report: ReportScreen };

function Shell() {
  const { theme: t, ready, storageError, dismissStorageError } = useApp(); const ins = useSafeAreaInsets();
  const [tab, setTab] = useState('Home'); const [stack, setStack] = useState([]);
  const push = useCallback((name, params) => setStack((s) => [...s, { name, params }]), []);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const nav = { push, pop };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { pop(); return true; }
      if (tab !== 'Home') { setTab('Home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, tab, pop]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={t.blue} /></View>;
  const top = stack[stack.length - 1];
  const Pushed = top && PUSHED[top.name]; const Tab = TAB_SCREENS[tab];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      {storageError ? (
        <Pressable onPress={dismissStorageError} accessibilityRole="button" style={{ backgroundColor: t.warnSoft, paddingTop: ins.top + 6, paddingBottom: 8, paddingHorizontal: 14 }}>
          <Text style={{ color: t.warn, fontSize: 13 }}>Storage problem: history or settings may not be saved. Tap to dismiss.</Text>
        </Pressable>
      ) : null}
      {Pushed ? <Pushed key={stack.length + top.name + (top.params?.id || '')} {...top.params} nav={nav} /> : (
        <>
          <View style={{ flex: 1 }}><Tab nav={nav} /></View>
          <View style={{ flexDirection: 'row', backgroundColor: t.surface, borderTopColor: t.border, borderTopWidth: 1, paddingBottom: ins.bottom }}>
            {TABS.map(([k, icon, label]) => {
              const on = tab === k;
              return (
                <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2, minHeight: 56 }}>
                  <View style={{ backgroundColor: on ? t.blueSoft : 'transparent', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 3 }}><Icon name={icon} size={24} color={on ? t.blue : t.muted} /></View>
                  <Text style={{ color: on ? t.blue : t.muted, fontSize: 11.5, fontWeight: on ? '700' : '500' }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider><AppProvider><Shell /></AppProvider></SafeAreaProvider>;
}
