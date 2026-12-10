import { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, BellOff, Check, CheckCheck, PackageMinus, ShoppingCart, Undo2, XCircle } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { useNotifications } from '../context/NotificationContext';
import { timeAgo } from '../utils/format';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { PageLoader } from '../components/Loader';

const META = {
  low_stock: { icon: AlertTriangle, cls: 'bg-amber-50 text-amber-600' },
  out_of_stock: { icon: XCircle, cls: 'bg-red-50 text-red-600' },
  purchase: { icon: ShoppingCart, cls: 'bg-blue-50 text-blue-600' },
  issue: { icon: PackageMinus, cls: 'bg-orange-50 text-orange-600' },
  return: { icon: Undo2, cls: 'bg-violet-50 text-violet-600' },
};

export default function Notifications() {
  const { refreshCount } = useNotifications();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    () => api.get('/notifications', { params: { unread: filter === 'unread' ? 'true' : undefined, page, limit: 12 } }),
    [filter, page]
  );
  const items = data?.data || [];

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAll = async () => {
    try {
      const res = await api.put('/notifications/read-all');
      toast.success(res.message);
      reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tab = (id, label) => (
    <button onClick={() => { setFilter(id); setPage(1); }} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${filter === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>{label}</button>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-xl bg-slate-200/60 p-1">
          {tab('all', 'All')}
          {tab('unread', `Unread${data?.unreadCount ? ` (${data.unreadCount})` : ''}`)}
        </div>
        <button className="btn-secondary btn-sm" onClick={markAll} disabled={!data?.unreadCount}><CheckCheck size={15} /> Mark All Read</button>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
          <EmptyState icon={BellOff} title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'} message="Alerts for low stock, purchases, issues and returns will appear here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => {
              const meta = META[n.type] || META.purchase;
              return (
                <li key={n._id} className={`flex items-center gap-4 px-5 py-4 transition ${n.isRead ? 'bg-white' : 'bg-blue-50/40'}`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}><meta.icon size={19} /></span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${n.isRead ? 'text-slate-600' : 'font-semibold text-slate-900'}`}>{n.message}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.isRead ? (
                    <button className="btn-secondary btn-sm shrink-0" onClick={() => markRead(n._id)}><Check size={14} /> Mark read</button>
                  ) : (
                    <span className="shrink-0 text-xs text-slate-400">Read</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>
    </div>
  );
}
