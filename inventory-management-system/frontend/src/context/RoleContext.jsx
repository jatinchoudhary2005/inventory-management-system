import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_ROLE, ROLES, can as canDo } from '../utils/permissions';

const RoleContext = createContext(null);
const STORAGE_KEY = 'ims_role';

const readStoredRole = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return ROLES.includes(saved) ? saved : DEFAULT_ROLE;
  } catch {
    return DEFAULT_ROLE;
  }
};

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(readStoredRole);

  const setRole = useCallback((next) => {
    if (!ROLES.includes(next)) return;
    setRoleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next); // remembered after refresh
    } catch {
      /* localStorage may be blocked - the role then simply resets on refresh */
    }
  }, []);

  const value = useMemo(
    () => ({
      role,
      setRole,
      roles: ROLES,
      can: (module, action = 'view') => canDo(role, module, action),
      canManage: (module) => canDo(role, module, 'manage'),
    }),
    [role, setRole]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export const useRole = () => {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
};
