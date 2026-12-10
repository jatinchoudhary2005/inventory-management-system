import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

const readCollapsed = () => {
  try {
    return localStorage.getItem('ims_sidebar_collapsed') === 'true';
  } catch {
    return false;
  }
};

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('ims_sidebar_collapsed', String(!c));
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  // close the phone menu after navigating, and scroll to top
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex h-full overflow-hidden bg-slate-50">
      <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
