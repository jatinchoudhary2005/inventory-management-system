import { NavLink } from 'react-router-dom';
import { Boxes, ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { NAV_ITEMS } from '../utils/navigation';
import { useRole } from '../context/RoleContext';
import { useNotifications } from '../context/NotificationContext';

export default function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }) {
  const { can } = useRole();
  const { unreadCount } = useNotifications();
  const items = NAV_ITEMS.filter((item) => can(item.module, 'view')); // hide pages the role cannot open

  return (
    <>
      {/* dark backdrop on phones */}
      {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onCloseMobile} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-navy-900 text-slate-300 transition-all duration-300 lg:static
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'} w-64`}
      >
        {/* Logo */}
        <div className={`flex h-16 shrink-0 items-center border-b border-white/5 px-4 ${collapsed ? 'lg:justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
              <Boxes size={20} />
            </div>
            <div className={`leading-tight ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="text-sm font-semibold text-white">Inventory</p>
              <p className="text-sm font-semibold text-white">Management</p>
            </div>
          </div>
          <button onClick={onCloseMobile} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close menu"><X size={18} /></button>
        </div>

        {/* Menu */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map(({ path, label, icon: Icon, badge }) => (
            <NavLink
              key={path}
              to={path}
              title={collapsed ? label : undefined}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150
                ${isActive ? 'bg-white/10 text-white shadow-inner' : 'hover:bg-white/5 hover:text-white'}
                ${collapsed ? 'lg:justify-center' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-blue-500" />}
                  <Icon size={19} className={`shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                  <span className={`flex-1 truncate ${collapsed ? 'lg:hidden' : ''}`}>{label}</span>
                  {badge && unreadCount > 0 && (
                    <span className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white ${collapsed ? 'lg:absolute lg:right-2 lg:top-1.5 lg:h-4 lg:min-w-[1rem] lg:text-[9px]' : ''}`}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/5 px-4 py-3">
          <span className={`text-xs text-slate-500 ${collapsed ? 'lg:hidden' : ''}`}>Version 1.0.0</span>
          <button
            onClick={onToggle}
            className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:block"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>
        </div>
      </aside>
    </>
  );
}
