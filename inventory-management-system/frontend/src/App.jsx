import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import RoleGuard from './components/RoleGuard';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Vendors from './pages/Vendors';
import Purchases from './pages/Purchases';
import StockIn from './pages/StockIn';
import StockOut from './pages/StockOut';
import Returns from './pages/Returns';
import InventoryHistory from './pages/InventoryHistory';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Users from './pages/Users';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

// No login page: the app opens straight on the Dashboard.
// RoleGuard only hides pages for roles that should not see them (UI-level demo).
const page = (module, element) => <RoleGuard module={module}>{element}</RoleGuard>;

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={page('dashboard', <Dashboard />)} />
        <Route path="/products" element={page('products', <Products />)} />
        <Route path="/categories" element={page('categories', <Categories />)} />
        <Route path="/vendors" element={page('vendors', <Vendors />)} />
        <Route path="/purchases" element={page('purchases', <Purchases />)} />
        <Route path="/stock-in" element={page('stockIn', <StockIn />)} />
        <Route path="/stock-out" element={page('issues', <StockOut />)} />
        <Route path="/returns" element={page('returns', <Returns />)} />
        <Route path="/history" element={page('history', <InventoryHistory />)} />
        <Route path="/reports" element={page('reports', <Reports />)} />
        <Route path="/notifications" element={page('notifications', <Notifications />)} />
        <Route path="/users" element={page('users', <Users />)} />
        <Route path="/settings" element={page('settings', <Settings />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
