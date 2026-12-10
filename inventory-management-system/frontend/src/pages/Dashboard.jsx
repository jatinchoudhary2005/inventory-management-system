import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowUpRight, IndianRupee, Layers, Package, PackageMinus,
  PackagePlus, Plus, RefreshCw, ShoppingCart, Truck, Undo2, XCircle, History, Eye,
} from 'lucide-react';
import {
  CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart,
} from 'recharts';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import { PageLoader } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { formatDate, formatNumber, timeAgo } from '../utils/format';

const PALETTE = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#64748b'];

const TYPE_ICON = {
  Purchase: { icon: ShoppingCart, cls: 'bg-blue-50 text-blue-600' },
  'Stock In': { icon: PackagePlus, cls: 'bg-emerald-50 text-emerald-600' },
  'Stock Out': { icon: PackageMinus, cls: 'bg-red-50 text-red-600' },
  Issue: { icon: ArrowUpRight, cls: 'bg-amber-50 text-amber-600' },
  Return: { icon: Undo2, cls: 'bg-violet-50 text-violet-600' },
};

function Section({ title, link, linkText = 'View All', children, className = '' }) {
  return (
    <div className={`card p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {link && <Link to={link} className="text-xs font-semibold text-blue-600 hover:text-blue-700">{linkText} &rarr;</Link>}
      </div>
      {children}
    </div>
  );
}

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-pop">
      {label && <p className="mb-1 font-semibold text-slate-800">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-slate-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          {p.name}: <b className="text-slate-900">{formatNumber(p.value)}</b>
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { can, canManage } = useRole();
  const { money } = useSettings();

  // All dashboard numbers come from the backend (MongoDB), nothing is hardcoded here.
  const { data, loading, error, reload } = useFetch(async () => {
    const [stats, charts, recent, alerts] = await Promise.all([
      api.get('/dashboard/stats'),
      api.get('/dashboard/charts'),
      api.get('/dashboard/recent-transactions'),
      api.get('/dashboard/alerts'),
    ]);
    return { stats: stats.data, charts: charts.data, recent: recent.data, alerts: alerts.data };
  }, []);

  if (loading && !data) return <PageLoader text="Loading dashboard..." />;
  if (error) return <div className="card"><ErrorState message={error} onRetry={reload} /></div>;

  const { stats, charts, recent, alerts } = data;
  const totalUnits = charts.categoryDistribution.reduce((s, c) => s + c.quantity, 0);
  const hasMovement = charts.monthlyMovement.some((m) => m.stockIn || m.stockOut);

  const allActions = [
    { label: 'Add Product', icon: Plus, to: '/products?new=1', module: 'products', manage: true },
    { label: 'New Purchase', icon: ShoppingCart, to: '/purchases?new=1', module: 'purchases', manage: true },
    { label: 'Stock In', icon: PackagePlus, to: '/stock-in?new=1', module: 'stockIn', manage: true },
    { label: 'Issue Items', icon: PackageMinus, to: '/stock-out?new=1', module: 'issues', manage: true },
    { label: 'Record Return', icon: Undo2, to: '/returns?new=1', module: 'returns', manage: true },
    // read-only shortcuts, mainly for the Staff role
    { label: 'View Products', icon: Eye, to: '/products', module: 'products', manage: false },
    { label: 'View Issued Assets', icon: PackageMinus, to: '/stock-out', module: 'issues', manage: false },
    { label: 'Inventory History', icon: History, to: '/history', module: 'history', manage: false },
  ];
  const actions = allActions.filter((a) => (a.manage ? canManage(a.module) : !canManage(a.module) && can(a.module, 'view')));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button className="btn-secondary btn-sm" onClick={() => reload(true)}><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh</button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Package} tone="blue" label="Total Products" value={formatNumber(stats.totalProducts)} onClick={() => navigate('/products')} />
        <StatCard icon={Layers} tone="green" label="Total Stock Quantity" value={formatNumber(stats.totalQuantity)} />
        <StatCard icon={IndianRupee} tone="purple" label="Total Inventory Value" value={money(stats.inventoryValue)} />
        <StatCard icon={AlertTriangle} tone="amber" label="Low Stock Items" value={formatNumber(stats.lowStockItems)} onClick={() => navigate('/products?stockStatus=Low Stock')} />
        <StatCard icon={XCircle} tone="red" label="Out of Stock Items" value={formatNumber(stats.outOfStockItems)} onClick={() => navigate('/products?stockStatus=Out of Stock')} />
        <StatCard icon={Truck} tone="teal" label="Total Vendors" value={formatNumber(stats.totalVendors)} onClick={can('vendors', 'view') ? () => navigate('/vendors') : undefined} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Section title="Monthly Stock Movement" className="xl:col-span-5">
          {hasMovement ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyMovement} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="stockIn" name="Stock In" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="stockOut" name="Stock Out" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No movement yet" message="Stock movements of the last 6 months will appear here." />
          )}
        </Section>

        <Section title="Category Distribution" className="xl:col-span-4">
          {charts.categoryDistribution.length ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
              <div className="relative h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.categoryDistribution} dataKey="quantity" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2} stroke="none">
                      {charts.categoryDistribution.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-slate-900">{formatNumber(stats.totalProducts)}</span>
                  <span className="text-xs text-slate-500">Products</span>
                </div>
              </div>
              <ul className="w-full space-y-2 text-sm">
                {charts.categoryDistribution.map((c, i) => (
                  <li key={c.name} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 text-slate-600">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-semibold text-slate-800">{totalUnits ? Math.round((c.quantity / totalUnits) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState title="No data" message="Add products to see the distribution." />
          )}
        </Section>

        <Section title="Top 5 Issued Products" className="xl:col-span-3">
          {charts.topIssued.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.topIssued} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => (v.length > 14 ? `${v.slice(0, 13)}...` : v)} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="issued" name="Units issued" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No issues yet" message="Issued items will be ranked here." />
          )}
        </Section>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <Section title="Recent Transactions" link={can('history', 'view') ? '/history' : undefined} className="xl:col-span-2">
          {recent.transactions.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.transactions.map((t) => {
                const meta = TYPE_ICON[t.type] || TYPE_ICON.Purchase;
                const diff = t.newStock - t.previousStock;
                return (
                  <li key={t._id} className="flex items-center gap-3 py-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}><meta.icon size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{t.type} <span className="text-slate-400">#{t.reference || t.transactionId}</span></p>
                      <p className="truncate text-xs text-slate-500">{t.product?.name || 'Deleted product'} &middot; {timeAgo(t.date)}</p>
                    </div>
                    <span className={`text-sm font-bold ${diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-500' : 'text-slate-400'}`}>
                      {diff > 0 ? `+${diff}` : diff < 0 ? diff : '0'}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No transactions" message="Stock movements will be listed here." />
          )}
        </Section>

        <Section title="Low Stock Alerts" link="/products?stockStatus=Low Stock">
          {alerts.lowStock.length ? (
            <ul className="space-y-1">
              {alerts.lowStock.map((p) => (
                <li key={p._id}>
                  <Link to={`/products?search=${encodeURIComponent(p.sku)}`} className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-amber-50/60">
                    <AlertTriangle size={17} className="shrink-0 text-amber-500" />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{p.name}</span>
                    <span className="whitespace-nowrap text-xs font-semibold text-amber-700">Qty: {p.quantity}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="All good" message="No products are running low." />
          )}
        </Section>

        <Section title="Out of Stock Alerts" link="/products?stockStatus=Out of Stock">
          {alerts.outOfStock.length ? (
            <ul className="space-y-1">
              {alerts.outOfStock.map((p) => (
                <li key={p._id}>
                  <Link to={`/products?search=${encodeURIComponent(p.sku)}`} className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-red-50/60">
                    <XCircle size={17} className="shrink-0 text-red-500" />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="All good" message="Nothing is out of stock." />
          )}
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {can('purchases', 'view') && (
          <Section title="Recent Purchases" link="/purchases" className="xl:col-span-2">
            {recent.purchases.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Purchase No</th><th>Vendor</th><th>Date</th><th>Amount</th><th>Payment</th></tr></thead>
                  <tbody>
                    {recent.purchases.map((p) => (
                      <tr key={p._id}>
                        <td className="font-semibold text-slate-800">{p.purchaseNumber}</td>
                        <td>{p.vendor?.name || '-'}</td>
                        <td className="whitespace-nowrap">{formatDate(p.purchaseDate)}</td>
                        <td className="font-medium">{money(p.totalAmount)}</td>
                        <td><Badge>{p.paymentStatus}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No purchases" message="Create a purchase to see it here." />
            )}
          </Section>
        )}

        <Section title="Quick Actions" className={can('purchases', 'view') ? '' : 'xl:col-span-3'}>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
            {actions.map((a) => (
              <Link key={a.label} to={a.to} className="group flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white"><a.icon size={16} /></span>
                {a.label}
              </Link>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
