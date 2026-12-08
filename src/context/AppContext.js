import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { load, save, wipe, DEFAULTS } from '../storage/storage';
import { dark, light } from '../constants/theme';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const MAX_HISTORY = 200, MAX_SAVED = 200, MAX_RECENTS = 8;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function AppProvider({ children }) {
  const [data, setData] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const ref = useRef(DEFAULTS); const system = useColorScheme();

  useEffect(() => {
    (async () => {
      const names = Object.keys(DEFAULTS); const out = {}; let err = false;
      for (const n of names) { const r = await load(n); out[n] = r.value; err = err || r.error; }
      ref.current = out; setData(out); setStorageError(err); setReady(true);
    })();
  }, []);

  const commit = useCallback((name, value) => {
    ref.current = { ...ref.current, [name]: value }; setData(ref.current);
    save(name, value).then((ok) => { if (!ok) setStorageError(true); });
  }, []);

  const api = useMemo(() => ({
    addHistory: (e) => {
      const h = ref.current.history;
      if (h[0] && h[0].calcId === e.calcId && h[0].text === e.text) return;
      commit('history', [{ id: uid(), ts: Date.now(), ...e }, ...h].slice(0, MAX_HISTORY));
    },
    deleteHistory: (id) => commit('history', ref.current.history.filter((x) => x.id !== id)),
    clearHistory: () => commit('history', []),
    saveEntry: (e) => commit('saved', [{ id: uid(), ts: Date.now(), ...e }, ...ref.current.saved].slice(0, MAX_SAVED)),
    deleteSaved: (id) => commit('saved', ref.current.saved.filter((x) => x.id !== id)),
    clearSaved: () => commit('saved', []),
    toggleFav: (id) => { const f = ref.current.favs; commit('favs', f.includes(id) ? f.filter((x) => x !== id) : [...f, id]); },
    touchRecent: (id) => commit('recents', [id, ...ref.current.recents.filter((x) => x !== id)].slice(0, MAX_RECENTS)),
    setReportDraft: (d) => commit('reportDraft', d),
    setSetting: (k, v) => commit('settings', { ...ref.current.settings, [k]: v }),
    resetAll: async () => { await wipe(['history', 'saved', 'favs', 'recents', 'settings', 'reportDraft']); ref.current = DEFAULTS; setData(DEFAULTS); },
    dismissStorageError: () => setStorageError(false),
  }), [commit]);

  const scheme = data.settings.theme === 'system' ? system || 'dark' : data.settings.theme;
  const theme = scheme === 'light' ? light : dark;
  const value = useMemo(() => ({ ...data, ready, storageError, theme, ...api }), [data, ready, storageError, theme, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
