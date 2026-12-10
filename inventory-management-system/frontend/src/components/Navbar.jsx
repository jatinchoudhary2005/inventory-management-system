import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Menu, Search } from 'lucide-react';
import { getNavItem } from '../utils/navigation';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import { useNotifications } from '../context/NotificationContext';

export default function Navbar({ onOpenMobile }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { role, setRole, roles, can } = useRole();
  const { settings } = useSettings();
  const { unreadCount } = useNotifications();
  const [query, setQuery] = useState('');

  const current = getNavItem(pathname);

  // Global search sends you to the Products page with the search text filled in.
  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/products?search=${encodeURIComponent(q)}`);
    setQuery('');
  };

  const initials = role.split(' ').map((w) => w[0]).join('').slice(0, 2);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur sm:px-6">
      <button onClick={onOpenMobile} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
        <Menu size={20} />
      </button>

      <div className="min-w-0 flex-1 sm:flex-none sm:basis-72">
        <h1 className="truncate text-base font-bold leading-tight text-slate-900 sm:text-lg">{current?.title || 'Inventory'}</h1>
        <p className="hidden truncate text-xs text-slate-500 sm:block">{current?.subtitle}</p>
      </div>

      <form onSubmit={onSearch} className="relative mx-auto hidden max-w-md flex-1 md:block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products by name, SKU or brand..."
          className="w-full rounded-xl border border-transparent bg-slate-100 py-2.5 pl-10 pr-4 text-sm placeholder-slate-400 transition focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
        />
      </form>

      <div className="ml-auto flex items-center gap-1 sm:gap-3">
        <Link to="/notifications" className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" aria-label="Notifications">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        {/* Role selector (demo only - see README) */}
        <div className="relative">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Select role"
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-2.5 pr-7 text-xs font-semibold sm:pl-3 sm:pr-8 sm:text-sm text-slate-700 transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
          >
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        <Link to="/settings" className="hidden items-center gap-2.5 rounded-xl p-1 transition hover:bg-slate-100 sm:flex" title="Profile & settings">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">{initials}</span>
          {settings.showEmail && settings.contactEmail && (
            <span className="hidden pr-2 text-left xl:block">
              <span className="block text-xs font-semibold leading-tight text-slate-800">{role}</span>
              <span className="block max-w-[150px] truncate text-[11px] leading-tight text-slate-500">{settings.contactEmail}</span>
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
