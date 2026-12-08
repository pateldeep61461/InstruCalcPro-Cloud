import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = { history: 'icp:history:v1', saved: 'icp:saved:v1', favs: 'icp:favs:v1', recents: 'icp:recents:v1', settings: 'icp:settings:v1', reportDraft: 'icp:reportDraft:v1' };
export const DEFAULTS = { history: [], saved: [], favs: [], recents: [], settings: { theme: 'dark', sig: 6 }, reportDraft: null };

/** Load one key; never throws. Returns { value, error }. */
export async function load(name) {
  try {
    const raw = await AsyncStorage.getItem(KEYS[name]);
    if (raw == null) return { value: DEFAULTS[name], error: false };
    const parsed = JSON.parse(raw);
    return { value: Array.isArray(DEFAULTS[name]) ? (Array.isArray(parsed) ? parsed : DEFAULTS[name]) : { ...DEFAULTS[name], ...parsed }, error: false };
  } catch (e) {
    return { value: DEFAULTS[name], error: true };
  }
}
/** Persist one key; returns true on success. */
export async function save(name, value) {
  try { await AsyncStorage.setItem(KEYS[name], JSON.stringify(value)); return true; } catch (e) { return false; }
}
export async function wipe(names) {
  try { await AsyncStorage.multiRemove(names.map((n) => KEYS[n])); return true; } catch (e) { return false; }
}
