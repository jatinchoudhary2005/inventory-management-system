import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import useProductOptions from '../hooks/useProductOptions';
import { useRole } from '../context/RoleContext';
import { useNotifications } from '../context/NotificationContext';
import { formatDate, toInputDate } from '../utils/format';
import Modal from '../components/Modal';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchBox from '../components/SearchBox';
import Badge from '../components/Badge';
import { Input, Select, Textarea } from '../components/FormFields';

const DEPARTMENTS = ['IT Department', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations', 'Administration', 'Stores'];
const PURPOSES = ['Work Purpose', 'New joinee setup', 'Project work', 'Replacement of old item', 'Client meeting', 'Training session', 'Work from home', 'Other'];
const emptyIssue = () => ({ product: '', quantity: '', issuedTo: '', department: '', issueDate: toInputDate(), expectedReturnDate: '', purpose: PURPOSES[0], notes: '' });
const emptyOut = () => ({ product: '', quantity: '', date: toInputDate(), reason: 'Damaged / written off', notes: '' });

export default function StockOut() {
  const [params, setParams] = useSearchParams();
  const { canManage } = useRole();
  const { refreshCount } = useNotifications();
  const manage = canManage('issues');
  const [tab, setTab] = useState('issues');

  // ----- Issued items list -----
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced, status]);
  const issues = useFetch(() => api.get('/issues', { params: { search: debounced, status, page, limit: 10 } }), [debounced, status, page]);

  // ----- Other stock-out list -----
  const [outPage, setOutPage] = useState(1);
  const outs = useFetch(() => api.get('/stock-history', { params: { type: 'Stock Out', page: outPage, limit: 10 } }), [outPage]);

  const { products, reloadProducts } = useProductOptions();
  const { data: empData } = useFetch(() => api.get('/employees', { params: { status: 'Active' } }), []);
  const employees = empData?.data || [];

  // ----- Issue form -----
  const [issueOpen, setIssueOpen] = useState(false);
  const [issue, setIssue] = useState(emptyIssue());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const openIssue = () => { setIssue(emptyIssue()); setErrors({}); reloadProducts(true); setIssueOpen(true); };
  useEffect(() => {
    if (params.get('new') === '1' && manage) {
      openIssue();
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, manage]);

  const selected = products.find((p) => p._id === issue.product);
  const setI = (f) => (e) => { setIssue((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  // choosing an existing employee name also fills their department
  const onIssuedTo = (e) => {
    const value = e.target.value;
    const emp = employees.find((x) => x.name === value);
    setIssue((x) => ({ ...x, issuedTo: value, department: emp?.department && !x.department ? emp.department : x.department }));
    setErrors((er) => ({ ...er, issuedTo: undefined }));
  };

  const saveIssue = async () => {
    const e = {};
    const qty = Number(issue.quantity);
    if (!issue.product) e.product = 'Select a product';
    if (!Number.isInteger(qty) || qty <= 0) e.quantity = 'Quantity must be a whole number greater than zero';
    else if (selected && qty > selected.quantity) e.quantity = `Only ${selected.quantity} available in stock`;
    if (!issue.issuedTo.trim()) e.issuedTo = 'Enter who the items are issued to';
    if (!issue.issueDate) e.issueDate = 'Select a date';
    if (issue.expectedReturnDate && issue.expectedReturnDate < issue.issueDate) e.expectedReturnDate = 'Cannot be before the issue date';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.post('/issues', { ...issue, quantity: qty });
      toast.success(res.message);
      setIssueOpen(false);
      setPage(1);
      issues.reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ----- Plain stock-out form (damaged, consumed, written off...) -----
  const [outOpen, setOutOpen] = useState(false);
  const [out, setOut] = useState(emptyOut());
  const [outErrors, setOutErrors] = useState({});
  const outSelected = products.find((p) => p._id === out.product);
  const setO = (f) => (e) => { setOut((x) => ({ ...x, [f]: e.target.value })); setOutErrors((er) => ({ ...er, [f]: undefined })); };

  const saveOut = async () => {
    const e = {};
    const qty = Number(out.quantity);
    if (!out.product) e.product = 'Select a product';
    if (!Number.isInteger(qty) || qty <= 0) e.quantity = 'Quantity must be a whole number greater than zero';
    else if (outSelected && qty > outSelected.quantity) e.quantity = `Only ${outSelected.quantity} available in stock`;
    setOutErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.post('/stock/out', { ...out, quantity: qty });
      toast.success(res.message);
      setOutOpen(false);
      setOutPage(1);
      outs.reload(true);
      refreshCount();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const today = toInputDate();
  const issueColumns = [
    { key: 'issueId', header: 'Issue ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.issueId}</span> },
    { key: 'product', header: 'Product', render: (r) => <span className="font-medium text-slate-800">{r.product?.name || 'Deleted product'}</span> },
    { key: 'quantity', header: 'Qty', render: (r) => <span className="font-semibold">{r.quantity}</span> },
    {
      key: 'issuedTo', header: 'Issued To',
      render: (r) => (<div><p className="font-medium text-slate-800">{r.issuedTo}</p><p className="text-xs text-slate-400">{r.department || '-'}</p></div>),
    },
    { key: 'issueDate', header: 'Issue Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.issueDate)}</span> },
    {
      key: 'expected', header: 'Expected Return',
      render: (r) => {
        const overdue = r.expectedReturnDate && r.status !== 'Returned' && toInputDate(r.expectedReturnDate) < today;
        return (
          <span className="whitespace-nowrap">
            {formatDate(r.expectedReturnDate)}
            {overdue && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-600">Overdue</span>}
          </span>
        );
      },
    },
    { key: 'returned', header: 'Returned', render: (r) => <span className="whitespace-nowrap">{r.returnedQuantity} / {r.quantity}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  const outColumns = [
    { key: 'transactionId', header: 'Transaction', render: (r) => <span className="font-mono text-xs font-semibold text-slate-700">{r.transactionId}</span> },
    { key: 'product', header: 'Product', render: (r) => <span className="font-medium text-slate-800">{r.product?.name || 'Deleted product'}</span> },
    { key: 'quantity', header: 'Quantity', render: (r) => <span className="font-bold text-red-500">-{r.quantity}</span> },
    { key: 'stock', header: 'Stock Change', render: (r) => <span className="whitespace-nowrap text-slate-500">{r.previousStock} &rarr; <b className="text-slate-800">{r.newStock}</b></span> },
    { key: 'reference', header: 'Reference' },
    { key: 'date', header: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.date)}</span> },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || r.notes || '-' },
  ];

  const tabBtn = (id, label) => (
    <button onClick={() => setTab(id)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>{label}</button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-xl bg-slate-200/60 p-1">
          {tabBtn('issues', 'Issued Items')}
          {tabBtn('out', 'Other Stock Out')}
        </div>
        {manage && tab === 'issues' && <button className="btn-dark" onClick={openIssue}><Plus size={17} /> Issue Items</button>}
        {manage && tab === 'out' && <button className="btn-dark" onClick={() => { setOut(emptyOut()); setOutErrors({}); reloadProducts(true); setOutOpen(true); }}><Plus size={17} /> Record Stock Out</button>}
      </div>

      {tab === 'issues' ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchBox value={search} onChange={setSearch} placeholder="Search issue ID, person or department..." className="sm:w-80" />
            <select className="input w-auto min-w-[10rem]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="">All Issues</option>
              <option value="Pending">Pending (not fully returned)</option>
              <option value="Returned">Returned</option>
            </select>
          </div>
          <div className="card overflow-hidden">
            <DataTable columns={issueColumns} rows={issues.data?.data} loading={issues.loading} error={issues.error} onRetry={issues.reload}
              emptyTitle="No issued items" emptyMessage="Issue a product to an employee or department to see it here." />
            <Pagination pagination={issues.data?.pagination} onChange={setPage} />
          </div>
        </>
      ) : (
        <div className="card overflow-hidden">
          <DataTable columns={outColumns} rows={outs.data?.data} loading={outs.loading} error={outs.error} onRetry={outs.reload}
            emptyTitle="No stock out records" emptyMessage="Use this for damaged, consumed or written-off stock that is not issued to anyone." />
          <Pagination pagination={outs.data?.pagination} onChange={setOutPage} />
        </div>
      )}

      {/* Issue form */}
      <Modal open={issueOpen} onClose={() => !saving && setIssueOpen(false)} title="Stock Out / Issue" subtitle="Issue items to employees or departments" size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setIssueOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={saveIssue} disabled={saving}>{saving ? 'Issuing...' : 'Issue Items'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Product" required value={issue.product} onChange={setI('product')} error={errors.product}
            hint={selected ? `Available: ${selected.quantity} ${selected.unit}` : undefined}>
            <option value="">Select product</option>
            {products.map((p) => <option key={p._id} value={p._id} disabled={p.quantity <= 0}>{p.name} ({p.quantity} in stock)</option>)}
          </Select>
          <Input label="Quantity" required type="number" min="1" step="1" max={selected?.quantity} value={issue.quantity} onChange={setI('quantity')} error={errors.quantity} />
          <div>
            <Input label="Issued To" required list="employee-names" value={issue.issuedTo} onChange={onIssuedTo} error={errors.issuedTo} placeholder="Type or pick an employee" />
            <datalist id="employee-names">{employees.map((e) => <option key={e._id} value={e.name}>{e.department}</option>)}</datalist>
          </div>
          <Select label="Department" value={issue.department} onChange={setI('department')}>
            <option value="">Select department</option>
            {[...new Set([...DEPARTMENTS, issue.department].filter(Boolean))].map((d) => <option key={d}>{d}</option>)}
          </Select>
          <Input label="Issue Date" required type="date" value={issue.issueDate} onChange={setI('issueDate')} error={errors.issueDate} max={today} />
          <Input label="Expected Return Date" type="date" value={issue.expectedReturnDate} min={issue.issueDate} onChange={setI('expectedReturnDate')} error={errors.expectedReturnDate} hint="Leave empty if the item is not returnable" />
          <Select label="Purpose" value={issue.purpose} onChange={setI('purpose')}>
            {PURPOSES.map((p) => <option key={p}>{p}</option>)}
          </Select>
          <Textarea wrapperClass="sm:col-span-2" label="Notes" value={issue.notes} onChange={setI('notes')} placeholder="Optional notes" />
        </div>
      </Modal>

      {/* Plain stock out form */}
      <Modal open={outOpen} onClose={() => !saving && setOutOpen(false)} title="Record Stock Out" subtitle="Remove stock that is not issued to anyone" size="md"
        footer={<>
          <button className="btn-secondary" onClick={() => setOutOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-danger" onClick={saveOut} disabled={saving}>{saving ? 'Saving...' : 'Remove Stock'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select wrapperClass="sm:col-span-2" label="Product" required value={out.product} onChange={setO('product')} error={outErrors.product}
            hint={outSelected ? `Available: ${outSelected.quantity} ${outSelected.unit}` : undefined}>
            <option value="">Select product</option>
            {products.map((p) => <option key={p._id} value={p._id} disabled={p.quantity <= 0}>{p.name} ({p.quantity} in stock)</option>)}
          </Select>
          <Input label="Quantity" required type="number" min="1" step="1" value={out.quantity} onChange={setO('quantity')} error={outErrors.quantity} />
          <Input label="Date" type="date" max={today} value={out.date} onChange={setO('date')} />
          <Select wrapperClass="sm:col-span-2" label="Reason" value={out.reason} onChange={setO('reason')}>
            {['Damaged / written off', 'Lost item', 'Consumed in daily use', 'Expired / obsolete', 'Other'].map((r) => <option key={r}>{r}</option>)}
          </Select>
          <Textarea wrapperClass="sm:col-span-2" label="Notes" value={out.notes} onChange={setO('notes')} placeholder="Optional notes" />
        </div>
      </Modal>
    </div>
  );
}
