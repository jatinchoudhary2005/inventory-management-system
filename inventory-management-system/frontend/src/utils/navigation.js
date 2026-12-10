import {
  LayoutDashboard, Package, Tags, Truck, ShoppingCart, PackagePlus, PackageMinus,
  Undo2, History, BarChart3, Bell, Users, Settings,
} from 'lucide-react';

// One list used by the sidebar, the page title in the navbar and the route table.
export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard', title: 'Dashboard', subtitle: 'Overview of your inventory and assets' },
  { path: '/products', label: 'Products', icon: Package, module: 'products', title: 'Products Management', subtitle: 'Manage your product inventory' },
  { path: '/categories', label: 'Categories', icon: Tags, module: 'categories', title: 'Categories', subtitle: 'Manage product categories' },
  { path: '/vendors', label: 'Vendors', icon: Truck, module: 'vendors', title: 'Vendors', subtitle: 'Manage supplier information' },
  { path: '/purchases', label: 'Purchases', icon: ShoppingCart, module: 'purchases', title: 'Purchase Management', subtitle: 'Manage purchase records' },
  { path: '/stock-in', label: 'Stock In', icon: PackagePlus, module: 'stockIn', title: 'Stock In', subtitle: 'Add stock to existing products' },
  { path: '/stock-out', label: 'Stock Out / Issue', icon: PackageMinus, module: 'issues', title: 'Stock Out / Issue', subtitle: 'Issue items to employees and departments' },
  { path: '/returns', label: 'Returns', icon: Undo2, module: 'returns', title: 'Returns', subtitle: 'Record and track returned items' },
  { path: '/history', label: 'Inventory History', icon: History, module: 'history', title: 'Inventory History', subtitle: 'Every stock movement in one place' },
  { path: '/reports', label: 'Reports', icon: BarChart3, module: 'reports', title: 'Reports', subtitle: 'Generate reports and export data' },
  { path: '/notifications', label: 'Notifications', icon: Bell, module: 'notifications', title: 'Notifications', subtitle: 'Your recent notifications', badge: true },
  { path: '/users', label: 'Users', icon: Users, module: 'users', title: 'Users', subtitle: 'Employee records (no login accounts)' },
  { path: '/settings', label: 'Settings', icon: Settings, module: 'settings', title: 'Settings', subtitle: 'Configure application settings' },
];

export const getNavItem = (pathname) => NAV_ITEMS.find((i) => pathname === i.path || pathname.startsWith(i.path + '/'));
