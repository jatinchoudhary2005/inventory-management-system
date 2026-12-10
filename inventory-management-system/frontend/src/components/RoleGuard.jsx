import { ShieldAlert } from 'lucide-react';
import { useRole } from '../context/RoleContext';

// Shows a friendly "no access" message when the selected role may not open this module.
// This is UI-level only (a demo of role-based screens) - it is NOT security.
export default function RoleGuard({ module, children }) {
  const { can, role } = useRole();
  if (can(module, 'view')) return children;
  return (
    <div className="card mx-auto mt-10 max-w-md p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><ShieldAlert size={28} /></div>
      <h2 className="text-lg font-semibold text-slate-900">No access for this role</h2>
      <p className="mt-2 text-sm text-slate-500">The <b>{role}</b> role cannot open this page. Use the role selector in the top bar to switch to a role with access.</p>
    </div>
  );
}
