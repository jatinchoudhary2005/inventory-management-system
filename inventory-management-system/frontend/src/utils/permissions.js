/**
 * ROLE SIMULATION (frontend only).
 *
 * There is no login in this project. The role is just a value chosen in the navbar and
 * stored in localStorage. These rules only decide what the UI shows or hides.
 * They do NOT protect the backend API - anyone can still call the API directly.
 * (See "Role simulation" in the README.)
 */
export const ROLES = ['Admin', 'Store Manager', 'Staff'];
export const DEFAULT_ROLE = 'Admin';

const ALL = ROLES;
const ADMIN = ['Admin'];
const MANAGERS = ['Admin', 'Store Manager'];

// For every module: who can "view" it and who can "manage" (create / edit / delete) it.
export const PERMISSIONS = {
  dashboard: { view: ALL, manage: [] },
  products: { view: ALL, manage: MANAGERS },
  categories: { view: MANAGERS, manage: MANAGERS },
  vendors: { view: MANAGERS, manage: MANAGERS },
  purchases: { view: MANAGERS, manage: MANAGERS },
  stockIn: { view: MANAGERS, manage: MANAGERS },
  issues: { view: ALL, manage: MANAGERS }, // Staff can view issued assets only
  returns: { view: MANAGERS, manage: MANAGERS },
  history: { view: ALL, manage: [] },
  reports: { view: MANAGERS, manage: MANAGERS },
  notifications: { view: ALL, manage: ALL }, // everyone can read / mark as read
  users: { view: ADMIN, manage: ADMIN },
  settings: { view: ALL, manage: ADMIN },
};

export const can = (role, module, action = 'view') => !!PERMISSIONS[module]?.[action]?.includes(role);
