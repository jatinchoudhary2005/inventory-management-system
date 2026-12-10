import { useEffect, useState } from 'react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import useProductOptions from '../hooks/useProductOptions';
import { formatDateTime } from '../utils/format';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchBox from '../components/SearchBox';
import Badge from '../components/Badge';

const TYPES = ['Purchase', 'Stock In', 'Stock Out', 'Issue', 'Return'];

export default function InventoryHistory() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [product, setProduct] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced, type, product, from, to]);

  const { products } = useProductOptions();
  const { data, loading, error, reload } = useFetch(
    () => api.get('/stock-history', { params: { search: debounced, type, product, from, to, page, limit: 15 } }),
    [debounced, type, product, from, to, page]
  );

  const columns = [
    { key: 'transactionId', header: 'Transaction ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.transactionId}</span> },
    {
      key: 'product', header: 'Product',
      render: (r) => (<div><p className="font-medium text-slate-800">{r.product?.name || 'Deleted product'}</p><p className="font-mono text-[11px] text-slate-400">{r.product?.sku}</p></div>),
    },
    { key: 'type', header: 'Type', render: (r) => <Badge>{r.type}</Badge> },
    {
      key: 'quantity', header: 'Quantity',
      render: (r) => {
        const diff = r.newStock - r.previousStock;
        return <span className={`font-bold ${diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-500' : 'text-slate-400'}`}>{diff > 0 ? '+' : diff < 0 ? '-' : ''}{r.quantity}</span>;
      },
    },
    { key: 'previousStock', header: 'Previous Stock' },
    { key: 'newStock', header: 'New Stock', render: (r) => <span className="font-semibold">{r.newStock}</span> },
    { key: 'reference', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference || '-'}</span> },
    { key: 'date', header: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.date)}</span> },
    { key: 'notes', header: 'Notes', render: (r) => <span className="block max-w-[260px] truncate text-slate-500" title={r.notes || r.reason}>{r.notes || r.reason || '-'}</span> },
  ];

  const hasFilters = search || type || product || from || to;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchBox value={search} onChange={setSearch} placeholder="Search ID, product, reference..." className="xl:w-72" />
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <select className="input w-auto min-w-[9rem]" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
            <option value="">All Types</option>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className="input w-auto min-w-[11rem] max-w-[16rem]" value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Filter by product">
            <option value="">All Products</option>
            {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input type="date" className="input w-auto" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <span className="text-xs text-slate-400">to</span>
            <input type="date" className="input w-auto" value={to} min={from} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
          {hasFilters && <button className="btn-secondary btn-sm" onClick={() => { setSearch(''); setType(''); setProduct(''); setFrom(''); setTo(''); }}>Clear filters</button>}
        </div>
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No history found" emptyMessage="Stock movements will appear here as soon as stock changes." />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>
    </div>
  );
}
