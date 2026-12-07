// Dark navy engineering palette (default) with a light counterpart.
const dark = {
  mode: 'dark', bg: '#0A1628', surface: '#10233E', surface2: '#17305A', border: '#22406B', text: '#F3F7FF', muted: '#9AAECB',
  blue: '#4C97FF', blueSoft: 'rgba(76,151,255,0.16)', green: '#2EE6A6', greenSoft: 'rgba(46,230,166,0.14)',
  danger: '#FF7A7A', dangerSoft: 'rgba(255,122,122,0.14)', warn: '#FFC857', warnSoft: 'rgba(255,200,87,0.14)',
  glass: 'rgba(255,255,255,0.06)', glassBorder: 'rgba(255,255,255,0.12)', gradA: '#143B7A', gradB: '#0A1628', onAccent: '#04101F',
};
const light = {
  mode: 'light', bg: '#EDF2FA', surface: '#FFFFFF', surface2: '#E3EBF7', border: '#CBD8EA', text: '#0A1628', muted: '#526686',
  blue: '#1F6FEB', blueSoft: 'rgba(31,111,235,0.10)', green: '#0A8F63', greenSoft: 'rgba(10,143,99,0.10)',
  danger: '#C62828', dangerSoft: 'rgba(198,40,40,0.08)', warn: '#8A5A00', warnSoft: 'rgba(214,150,0,0.14)',
  glass: 'rgba(255,255,255,0.7)', glassBorder: 'rgba(10,22,40,0.08)', gradA: '#DCE9FF', gradB: '#EDF2FA', onAccent: '#FFFFFF',
};
const radius = { sm: 10, md: 16, lg: 22, pill: 999 };
const mono = { fontFamily: 'monospace', fontVariant: ['tabular-nums'] };
module.exports = { dark, light, radius, mono };
