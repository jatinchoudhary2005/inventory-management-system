import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import useProductOptions from '../hooks/useProductOptions';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import { useNotifications } from '../context/NotificationContext';
import { formatDate, toInputDate } from '../utils/format';
import Modal from '../components/Modal';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchBox from '../components/SearchBox';
import ActionMenu from '../components/ActionMenu';
import Badge from '../components/Badge';
import DetailGrid from '../components/DetailGrid';
import { PageLoader } from '../components/Loader';
import { Input, Select, Textarea } from '../components/FormFields';

const newItem = () => ({ product: '', quantity: '1', unitPrice: '' });

export default function Purchases() {
  const [params, setParams] = useSearchParams();
  const { canManage } = useRole();
  const { money } = useSettings();
  const { refreshCount } = useNotifications();
  const manage = canManage('purchases');

  const [search, setSearch] = useState('');
  const [vendor, setVendor] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced, vendor, from, to]);

  const { data, loading, error, reload } = useFetch(
    () => api.get('/purchases', { params: { search: debounced, vendor, from, to, page, limit: 10 } }),
    [debounced, vendor, from, to, page]
  );
  const { data: venData } = useFetch(() => api.get('/vendors'), []);
  const vendors = venData?.data || [];
  const { products, reloadProducts } = useProductOptions();

  // create form
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ vendor: '', purchaseDate: toInputDate(), paymentStatus: 'Pending', notes: '' });
  const [items, setItems] = useState([newItem()]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [viewId, setViewId] = useState(null);
  const { data: viewData, loading: viewLoading } = useFetch(() => (viewId ? api.get(`/purchases/${viewId}`) : Promise.resolve(null)), [viewId]);
  const purchase = viewData?.data;

  const openNew = () => {
    setForm({ vendor: '', purchaseDate: toInputDate(), paymentStatus: 'Pending', notes: '' });
    setItems([newItem()]);
    setErrors({});
    reloadProducts(true);
    setFormOpen(true);
  };

  useEffect(() => {
    if (params.get('new') === '1' && manage) {
      openNew();
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, manage]);

  const updateItem = (index, patch) => setItems((list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const pickProduct = (index, productId) => {
    const p = products.find((x) => x._id === productId);
    updateItem(index, { product: productId, unitPrice: p ? String(p.purchasePrice) : '' }); // price auto-filled, still editable
  };

  // totals are calculated automatically (the server recalculates them again for safety)
  const lineTotal = (it) => (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
  const subtotal = items.reduce((s, it) => s + lineTotal(it), 0);

  const save = async () => {
    const e = {};
    if (!form.vendor) e.vendor = 'Select a vendor';
    const itemErrors = items.map((it) => {
      const er = {};
      if (!it.product) er.product = 'Select a product';
      if (!Number.isInteger(Number(it.quantity)) || Number(it.quantity) <= 0) er.quantity = 'Whole number > 0';
      if (it.unitPrice === '' || Number(it.unitPrice) < 0) er.unitPrice = 'Enter price';
      return er;
    });
    if (itemErrors.some((er) => Object.keys(er).length)) e.items = itemErrors;
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.post('/purchases', {
        ...form,
        items: items.map((it) => ({ product: it.product, quantity: Number(it.quantity), unitPrice: Number(it.unitPrice) })),
      });
      toast.success(res.message);
      setFormOpen(false);
      reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'purchaseNumber', header: 'Purchase No', render: (p) => <span className="font-semibold text-slate-800">{p.purchaseNumber}</span> },
    { key: 'vendor', header: 'Vendor', render: (p) => p.vendor?.name || '-' },
    { key: 'purchaseDate', header: 'Date', render: (p) => <span className="whitespace-nowrap">{formatDate(p.purchaseDate)}</span> },
    { key: 'items', header: 'Items', render: (p) => p.items.length },
    { key: 'totalAmount', header: 'Total Amount', render: (p) => <span className="font-semibold">{money(p.totalAmount)}</span> },
    { key: 'paymentStatus', header: 'Status', render: (p) => <Badge>{p.paymentStatus}</Badge> },
    { key: 'actions', header: 'Actions', className: 'text-right', render: (p) => <ActionMenu items={[{ label: 'View details', icon: Eye, onClick: () => setViewId(p._id) }]} /> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
        <SearchBox value={search} onChange={setSearch} placeholder="Search purchase number..." className="xl:w-72" />
        <div className="flex flex-1 flex-wrap items-end gap-3">
          <select className="input w-auto min-w-[11rem]" value={vendor} onChange={(e) => setVendor(e.target.value)} aria-label="Filter by vendor">
            <option value="">All Vendors</option>
            {vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input type="date" className="input w-auto" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <span className="text-xs text-slate-400">to</span>
            <input type="date" className="input w-auto" value={to} min={from} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
          {(vendor || from || to || search) && (
            <button className="btn-secondary btn-sm" onClick={() => { setVendor(''); setFrom(''); setTo(''); setSearch(''); }}>Clear</button>
          )}
        </div>
        {manage && <button className="btn-dark" onClick={openNew}><Plus size={17} /> New Purchase</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No purchases found" emptyMessage="Create a purchase to add stock from a vendor." />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>

      {/* New purchase */}
      <Modal open={formOpen} onClose={() => !saving && setFormOpen(false)} title="New Purchase" subtitle="Stock increases automatically after saving" size="xl"
        footer={<>
          <button className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Purchase'}</button>
        </>}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Vendor" required value={form.vendor} error={errors.vendor} onChange={(e) => { setForm({ ...form, vendor: e.target.value }); setErrors({ ...errors, vendor: undefined }); }}>
              <option value="">Select vendor</option>
              {vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
            </Select>
            <Input label="Purchase Date" type="date" required value={form.purchaseDate} max={toInputDate()} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
            <Select label="Payment Status" value={form.paymentStatus} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}>
              <option>Pending</option>
              <option>Paid</option>
              <option>Partial</option>
            </Select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">Products</h4>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setItems([...items, newItem()])}><Plus size={14} /> Add Product</button>
            </div>
            <div className="space-y-3">
              {items.map((it, i) => {
                const er = errors.items?.[i] || {};
                const usedElsewhere = items.filter((_, idx) => idx !== i).map((x) => x.product);
                return (
                  <div key={i} className="grid grid-cols-12 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                    <div className="col-span-12 md:col-span-5">
                      <select className={`input ${er.product ? 'input-error' : ''}`} value={it.product} onChange={(e) => pickProduct(i, e.target.value)} aria-label="Product">
                        <option value="">Select product</option>
                        {products.filter((p) => !usedElsewhere.includes(p._id)).map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                      </select>
                      {er.product && <p className="mt-1 text-xs text-red-600">{er.product}</p>}
                    </div>
                    <div className="col-span-4 md:col-span-2">
                      <input type="number" min="1" step="1" className={`input ${er.quantity ? 'input-error' : ''}`} placeholder="Qty" value={it.quantity} onChange={(e) => updateItem(i, { quantity: e.target.value })} aria-label="Quantity" />
                      {er.quantity && <p className="mt-1 text-xs text-red-600">{er.quantity}</p>}
                    </div>
                    <div className="col-span-5 md:col-span-2">
                      <input type="number" min="0" step="0.01" className={`input ${er.unitPrice ? 'input-error' : ''}`} placeholder="Unit price" value={it.unitPrice} onChange={(e) => updateItem(i, { unitPrice: e.target.value })} aria-label="Unit price" />
                      {er.unitPrice && <p className="mt-1 text-xs text-red-600">{er.unitPrice}</p>}
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1 pt-2 md:col-span-3">
                      <span className="text-sm font-semibold text-slate-800">{money(lineTotal(it))}</span>
                      <button type="button" className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30" disabled={items.length === 1}
                        onClick={() => setItems(items.filter((_, idx) => idx !== i))} aria-label="Remove product"><Trash2 size={16} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex justify-between text-sm text-slate-600"><span>Subtotal</span><span className="font-medium">{money(subtotal)}</span></div>
              <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900"><span>Total Amount</span><span>{money(subtotal)}</span></div>
            </div>
          </div>
        </div>
      </Modal>

      {/* View purchase */}
      <Modal open={!!viewId} onClose={() => setViewId(null)} title={purchase?.purchaseNumber || 'Purchase details'} size="lg"
        footer={<button className="btn-primary" onClick={() => setViewId(null)}>Close</button>}>
        {viewLoading || !purchase ? <PageLoader /> : (
          <div className="space-y-6">
            <DetailGrid items={[
              { label: 'Vendor', value: purchase.vendor?.name },
              { label: 'Purchase Date', value: formatDate(purchase.purchaseDate) },
              { label: 'Payment Status', value: <Badge>{purchase.paymentStatus}</Badge> },
              { label: 'Total Amount', value: money(purchase.totalAmount) },
              { label: 'Notes', value: purchase.notes, full: true },
            ]} />
            <div className="table-wrap rounded-xl border border-slate-100">
              <table className="table">
                <thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Unit Price</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {purchase.items.map((it, i) => (
                    <tr key={i}>
                      <td className="font-medium">{it.product?.name || 'Deleted product'}</td>
                      <td className="font-mono text-xs">{it.product?.sku}</td>
                      <td>{it.quantity}</td>
                      <td>{money(it.unitPrice)}</td>
                      <td className="text-right font-semibold">{money(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
