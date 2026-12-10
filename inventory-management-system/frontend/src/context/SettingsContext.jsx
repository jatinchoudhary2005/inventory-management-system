import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { formatCurrency } from '../utils/format';

const SettingsContext = createContext(null);

const DEFAULTS = {
  companyName: 'Inventory Management',
  companyAddress: '',
  contactEmail: '',
  contactPhone: '',
  currency: 'INR',
  lowStockThreshold: 10,
  showEmail: true,
  compactTables: false,
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      setSettings({ ...DEFAULTS, ...res.data });
    } catch {
      /* the app still works with defaults if settings cannot be loaded */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // "compact tables" preference -> tiny CSS switch
  useEffect(() => {
    document.documentElement.dataset.density = settings.compactTables ? 'compact' : 'comfortable';
  }, [settings.compactTables]);

  const value = useMemo(
    () => ({
      settings,
      setSettings,
      refresh,
      money: (n) => formatCurrency(n, settings.currency), // use this everywhere prices are shown
    }),
    [settings, refresh]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
};
