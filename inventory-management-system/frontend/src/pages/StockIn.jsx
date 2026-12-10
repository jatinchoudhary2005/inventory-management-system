import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useProductOptions from '../hooks/useProductOptions';
import { useRole } from '../context/RoleContext';
import { useNotifications } from '../context/NotificationContext';
import { formatDate, toInputDate } from '../utils/format';
import Modal from '../components/Modal';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import { Input, Select, Textarea } from '../components/FormFields';

const REASONS = ['New stock received', 'Found during audit', 'Transfer from another location', 'Supplier replacement', 'Stock correction', 'Other'];
const emptyForm = () => ({ product: '', quantity: '', date: toInputDate(), reference: '', reason: REASONS[0], notes: '' });

export default function StockIn() {
  const [params, setParams] = useSearchParams();
  const { canManage } = useRole();
  const { refreshCount } = useNotifications();
  const manage = canManage('stockIn');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => api.get('/stock-history', { params: { type: 'Stock In', page, limit: 10 } }), [page]);
  const { products, reloadProducts } = useProductOptions();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const openNew = () => { setForm(emptyForm()); setErrors({}); reloadProducts(true); setOpen(true); };
  useEffect(() => {
    if (params.get('new') === '1' && manage) {
      openNew();
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, manage]);

  const selected = products.find((p) => p._id === form.product);
  const set = (f) => (e) => { setForm((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  const save = async () => {
    const e = {};
    if (!form.product) e.product = 'Select a product';
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) <= 0) e.quantity = 'Quantity must be a whole number greater than zero';
    if (!form.date) e.date = 'Select a date';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.post('/stock/in', { ...form, quantity: Number(form.quantity) });
      toast.success(res.message);
      setOpen(false);
      setPage(1);
      reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'transactionId', header: 'Transaction', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.transactionId}</span> },
    { key: 'product', header: 'Product', render: (r) => <span className="font-medium text-slate-800">{r.product?.name || 'Deleted product'}</span> },
    { key: 'quantity', header: 'Quantity', render: (r) => <span className="font-bold text-emerald-600">+{r.quantity}</span> },
    { key: 'stock', header: 'Stock Change', render: (r) => <span className="whitespace-nowrap text-slate-500">{r.previousStock} &rarr; <b className="text-slate-800">{r.newStock}</b></span> },
    { key: 'reference', header: 'Reference' },
    { key: 'date', header: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.date)}</span> },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || r.notes || '-' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">Previous Stock In records. Stock added through purchases is shown in Inventory History.</p>
        {manage && <button className="btn-dark" onClick={openNew}><Plus size={17} /> New Stock In</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No Stock In records" emptyMessage="Record your first Stock In to see it here." />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>

      <Modal open={open} onClose={() => !saving && setOpen(false)} title="New Stock In" subtitle="Add quantity to an existing product" size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Add Stock'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select wrapperClass="sm:col-span-2" label="Product" required value={form.product} onChange={set('product')} error={errors.product}
            hint={selected ? `Current stock: ${selected.quantity} ${selected.unit}` : undefined}>
            <option value="">Select product</option>
            {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
          </Select>
          <Input label="Quantity" required type="number" min="1" step="1" value={form.quantity} onChange={set('quantity')} error={errors.quantity} />
          <Input label="Date" required type="date" max={toInputDate()} value={form.date} onChange={set('date')} error={errors.date} />
          <Input label="Reference Number" value={form.reference} onChange={set('reference')} placeholder="Auto-generated if empty" />
          <Select label="Reason" value={form.reason} onChange={set('reason')}>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </Select>
          <Textarea wrapperClass="sm:col-span-2" label="Notes" value={form.notes} onChange={set('notes')} placeholder="Optional notes" />
        </div>
      </Modal>
    </div>
  );
}
