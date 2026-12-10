import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Info, Plus } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { useRole } from '../context/RoleContext';
import { useNotifications } from '../context/NotificationContext';
import { formatDate, toInputDate } from '../utils/format';
import Modal from '../components/Modal';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchBox from '../components/SearchBox';
import Badge from '../components/Badge';
import { Input, Select, Textarea } from '../components/FormFields';

const emptyForm = () => ({ issue: '', quantity: '', condition: 'Good', returnedBy: '', returnDate: toInputDate(), notes: '' });

export default function Returns() {
  const [params, setParams] = useSearchParams();
  const { canManage } = useRole();
  const { refreshCount } = useNotifications();
  const manage = canManage('returns');

  const [search, setSearch] = useState('');
  const [condition, setCondition] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced, condition]);
  const { data, loading, error, reload } = useFetch(() => api.get('/returns', { params: { search: debounced, condition, page, limit: 10 } }), [debounced, condition, page]);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState([]); // issues that still have items outstanding

  const openNew = async () => {
    setForm(emptyForm());
    setErrors({});
    setOpen(true);
    try {
      const res = await api.get('/issues', { params: { status: 'Pending', limit: 1000 } });
      setPending(res.data);
    } catch (err) {
      toast.error(err.message);
    }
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

  const selected = pending.find((i) => i._id === form.issue);
  const outstanding = selected ? selected.quantity - selected.returnedQuantity : 0;

  const onPickIssue = (e) => {
    const issue = pending.find((i) => i._id === e.target.value);
    setForm((f) => ({ ...f, issue: e.target.value, returnedBy: issue?.issuedTo || '', quantity: issue ? String(issue.quantity - issue.returnedQuantity) : '' }));
    setErrors((er) => ({ ...er, issue: undefined }));
  };
  const set = (f) => (e) => { setForm((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  const save = async () => {
    const e = {};
    const qty = Number(form.quantity);
    if (!form.issue) e.issue = 'Select the issue being returned';
    if (!Number.isInteger(qty) || qty <= 0) e.quantity = 'Quantity must be a whole number greater than zero';
    else if (selected && qty > outstanding) e.quantity = `Only ${outstanding} item(s) are outstanding`;
    if (!form.returnedBy.trim()) e.returnedBy = 'Enter who returned the items';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.post('/returns', { ...form, quantity: qty });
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
    { key: 'returnId', header: 'Return ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.returnId}</span> },
    { key: 'product', header: 'Product', render: (r) => <span className="font-medium text-slate-800">{r.product?.name || 'Deleted product'}</span> },
    { key: 'issue', header: 'Related Issue', render: (r) => <span className="font-mono text-xs">{r.issue?.issueId || '-'}</span> },
    { key: 'returnedBy', header: 'Returned By' },
    { key: 'returnDate', header: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.returnDate)}</span> },
    { key: 'quantity', header: 'Qty', render: (r) => <span className="font-semibold">{r.quantity}</span> },
    { key: 'condition', header: 'Condition', render: (r) => <Badge>{r.condition}</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBox value={search} onChange={setSearch} placeholder="Search return ID or person..." className="lg:w-80" />
        <select className="input w-auto min-w-[10rem]" value={condition} onChange={(e) => setCondition(e.target.value)} aria-label="Filter by condition">
          <option value="">All Conditions</option>
          <option>Good</option>
          <option>Damaged</option>
          <option>Needs Repair</option>
        </select>
        {manage && <button className="btn-dark lg:ml-auto" onClick={openNew}><Plus size={17} /> Record Return</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No returns recorded" emptyMessage="Returned items will be listed here." />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>

      <Modal open={open} onClose={() => !saving && setOpen(false)} title="Record Return" subtitle="Log items coming back from an issue" size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Return'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select wrapperClass="sm:col-span-2" label="Related Issue" required value={form.issue} onChange={onPickIssue} error={errors.issue}
            hint={pending.length === 0 ? 'There are no pending issues to return.' : undefined}>
            <option value="">Select issue</option>
            {pending.map((i) => (
              <option key={i._id} value={i._id}>{i.issueId} - {i.product?.name} - {i.issuedTo} (outstanding {i.quantity - i.returnedQuantity})</option>
            ))}
          </Select>
          <Input label="Product" disabled value={selected?.product?.name || ''} placeholder="Filled automatically" />
          <Input label="Quantity" required type="number" min="1" step="1" max={outstanding || undefined} value={form.quantity} onChange={set('quantity')} error={errors.quantity}
            hint={selected ? `Outstanding: ${outstanding}` : undefined} />
          <Input label="Returned By" required value={form.returnedBy} onChange={set('returnedBy')} error={errors.returnedBy} />
          <Input label="Return Date" type="date" max={toInputDate()} value={form.returnDate} onChange={set('returnDate')} />
          <Select wrapperClass="sm:col-span-2" label="Condition" value={form.condition} onChange={set('condition')}>
            <option>Good</option>
            <option>Damaged</option>
            <option>Needs Repair</option>
          </Select>
          <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-800 sm:col-span-2">
            <Info size={15} className="mt-0.5 shrink-0" />
            <p>Only items returned in <b>Good</b> condition are added back to usable stock. Damaged and Needs Repair items are recorded but do not increase stock.</p>
          </div>
          <Textarea wrapperClass="sm:col-span-2" label="Notes" value={form.notes} onChange={set('notes')} placeholder="Optional notes" />
        </div>
      </Modal>
    </div>
  );
}
