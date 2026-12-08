import React from 'react';
import { Pressable, Text, TextInput, View, ScrollView, StyleSheet, Platform, KeyboardAvoidingView } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, mono } from '../constants/theme';
import { useApp } from '../context/AppContext';

export const useTheme = () => useApp().theme;

/** Screen shell: handles status/navigation-bar insets and the soft keyboard. */
export function Screen({ children, scroll = true, header, footerInset = true, contentStyle }) {
  const t = useTheme(); const ins = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[{ padding: 16, paddingBottom: 32 + (footerInset ? ins.bottom : 0), gap: 14 }, contentStyle]}>{children}</ScrollView>
  ) : <View style={[{ flex: 1 }, contentStyle]}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top }}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>{body}</KeyboardAvoidingView>
    </View>
  );
}

export function Header({ title, onBack, right, subtitle }) {
  const t = useTheme();
  return (
    <View style={[s.header, { borderBottomColor: t.border }]}>
      {onBack ? <IconBtn name="arrow-left" label="Go back" onPress={onBack} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 19, fontWeight: '700' }} numberOfLines={1} accessibilityRole="header">{title}</Text>
        {subtitle ? <Text style={{ color: t.muted, fontSize: 12 }} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function IconBtn({ name, onPress, label, color, size = 24 }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [s.iconBtn, { backgroundColor: pressed ? t.surface2 : 'transparent' }]}>
      <Icon name={name} size={size} color={color || t.text} />
    </Pressable>
  );
}

export function Card({ children, style, glass }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: glass ? t.glass : t.surface, borderColor: glass ? t.glassBorder : t.border, borderWidth: 1, borderRadius: radius.lg, padding: 16, gap: 12 }, style]}>{children}</View>;
}

export function Btn({ title, icon, onPress, kind = 'primary', style, disabled }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.blue : kind === 'danger' ? t.dangerSoft : t.surface2;
  const fg = kind === 'primary' ? '#FFFFFF' : kind === 'danger' ? t.danger : t.text;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={[s.chip, { backgroundColor: active ? t.blueSoft : t.surface2, borderColor: active ? t.blue : 'transparent' }]}>
      {icon ? <Icon name={icon} size={16} color={active ? t.blue : t.muted} /> : null}
      <Text style={{ color: active ? t.blue : t.text, fontWeight: active ? '700' : '500', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children, action }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }} accessibilityRole="header">{children}</Text>{action}
    </View>
  );
}

/** One calculator input described by its field spec. */
export function Field({ spec, values, setValue, unitsFor, showChips }) {
  const t = useTheme();
  const label = <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>{spec.label}{spec.optional ? '  (optional)' : ''}</Text>;
  if (spec.type === 'select') {
    return (
      <View style={{ gap: 8 }}>{label}
        <View style={s.wrap}>{spec.options.map(([k, l]) => <Chip key={k} label={l} active={values[spec.key] === k} onPress={() => setValue(spec.key, k)} />)}</View>
      </View>
    );
  }
  const isText = spec.type === 'text';
  const unit = spec.unitKey ? unitsFor(spec.unitKey) : null;
  const toggleSign = () => { const cur = String(values[spec.key] ?? ''); setValue(spec.key, cur.startsWith('-') ? cur.slice(1) : '-' + cur); };
  return (
    <View style={{ gap: 8 }}>{label}
      <View style={[s.inputRow, { backgroundColor: t.bg, borderColor: t.border }]}>
        {spec.neg && !isText ? <Pressable onPress={toggleSign} accessibilityRole="button" accessibilityLabel={`Toggle sign for ${spec.label}`} style={[s.signBtn, { backgroundColor: t.surface2 }]}><Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>±</Text></Pressable> : null}
        <TextInput
          value={String(values[spec.key] ?? '')} onChangeText={(x) => setValue(spec.key, isText ? x : x.replace(/[^0-9.,\-+eE]/g, ''))}
          keyboardType={isText ? 'default' : 'decimal-pad'} inputMode={isText ? 'text' : 'decimal'} placeholder={spec.placeholder !== undefined ? spec.placeholder : isText ? 'e.g. bar' : '0'} placeholderTextColor={t.muted}
          multiline={!!spec.multiline} autoCapitalize={isText ? (spec.caps || 'none') : 'none'}
          accessibilityLabel={spec.label} selectTextOnFocus={!isText} style={[{ flex: 1, color: t.text, fontSize: isText ? 16 : 18, paddingVertical: 12, minHeight: spec.multiline ? 72 : undefined, textAlignVertical: spec.multiline ? 'top' : 'center' }, isText ? null : mono]}
        />
        {unit ? <Text style={{ color: t.muted, fontSize: 14, paddingRight: 12 }}>{unit.label}</Text> : null}
      </View>
      {unit && showChips ? (
        <View style={s.wrap}>{unit.options.map(([k, l]) => <Chip key={k} label={l} active={values[spec.unitKey] === k} onPress={() => setValue(spec.unitKey, k)} />)}</View>
      ) : null}
    </View>
  );
}

export const EmptyState = ({ icon, title, text }) => {
  const t = useTheme();
  return <View style={{ alignItems: 'center', padding: 28, gap: 8 }}><Icon name={icon} size={40} color={t.muted} /><Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>{title}</Text><Text style={{ color: t.muted, textAlign: 'center' }}>{text}</Text></View>;
};

export function CalcRow({ calc, onPress, trailing }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${calc.title}. ${calc.desc}`} style={({ pressed }) => [s.row, { backgroundColor: pressed ? t.surface2 : t.surface, borderColor: t.border }]}>
      <View style={[s.rowIcon, { backgroundColor: t.blueSoft }]}><Icon name={calc.icon} size={22} color={t.blue} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }} numberOfLines={1}>{calc.title}</Text>
        <Text style={{ color: t.muted, fontSize: 12.5 }} numberOfLines={2}>{calc.desc}</Text>
      </View>
      {trailing || <Icon name="chevron-right" size={22} color={t.muted} />}
    </Pressable>
  );
}

export function CalcChip({ calc, onPress }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={calc.title} style={({ pressed }) => [s.tile, { backgroundColor: pressed ? t.surface2 : t.surface, borderColor: t.border }]}>
      <Icon name={calc.icon} size={24} color={t.green} />
      <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }} numberOfLines={2}>{calc.title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, borderRadius: radius.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingLeft: 6, minHeight: 52 },
  signBtn: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  rowIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tile: { width: 132, minHeight: 92, padding: 12, borderRadius: radius.md, borderWidth: 1, justifyContent: 'space-between', gap: 8 },
});
