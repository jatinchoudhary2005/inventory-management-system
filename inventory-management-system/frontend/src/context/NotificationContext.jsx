import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const NotificationContext = createContext(null);

// Keeps the unread count for the navbar badge / sidebar badge up to date.
export function NotificationProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCount = useCallback(async () => {
    try {
      const res = await api.get('/notifications', { params: { limit: 1 } });
      setUnreadCount(res.unreadCount || 0);
    } catch {
      /* ignore - badge just keeps the old number */
    }
  }, []);

  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, 30000); // check again every 30 seconds
    return () => clearInterval(timer);
  }, [refreshCount]);

  const value = useMemo(() => ({ unreadCount, setUnreadCount, refreshCount }), [unreadCount, refreshCount]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
};
