import { useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import ActionMenu from '../components/ActionMenu';
import Badge from '../components/Badge';
import DetailGrid from '../components/DetailGrid';
import { PageLoader } from '../components/Loader';
import { Input, Textarea } from '../components/FormFields';

const emptyForm = { name: '', contactPerson: '', email: '', phone: '', address: '', companyName: '', gstNumber: '' };
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Vendors() {
  const { canManage } = useRole();
  const { money } = useSettings();
  const manage = canManage('vendors');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => api.get('/vendors', { params: { search: debounced } }), [debounced]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [viewId, setViewId] = useState(null);
  const { data: viewData, loading: viewLoading } = useFetch(() => (viewId ? api.get(`/vendors/${viewId}`) : Promise.resolve(null)), [viewId]);
  const vendor = viewData?.data;

  const openAdd = () => { setEditing(null); setForm(emptyForm); setErrors({}); setFormOpen(true); };
  const openEdit = (v) => {
    setEditing(v);
    setForm({ name: v.name, contactPerson: v.contactPerson, email: v.email, phone: v.phone, address: v.address || '', companyName: v.companyName || '', gstNumber: v.gstNumber || '' });
    setErrors({});
    setFormOpen(true);
  };
  const set = (f) => (e) => { setForm((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Vendor name is required';
    if (!form.contactPerson.trim()) e.contactPerson = 'Contact person is required';
    if (!EMAIL_RX.test(form.email)) e.email = 'Enter a valid email address';
    if (!/^[0-9+\-\s]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    if (form.gstNumber && !/^[0-9A-Za-z]{15}$/.test(form.gstNumber.trim())) e.gstNumber = 'GST number must be 15 characters (or leave empty)';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const res = editing ? await api.put(`/vendors/${editing._id}`, form) : await api.post('/vendors', form);
      toast.success(res.message);
      setFormOpen(false);
      reload(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      const res = await api.delete(`/vendors/${deleting._id}`);
      toast.success(res.message);
      setDeleting(null);
      reload(true);
    } catch (err) {
      toast.error(err.message); // e.g. "Cannot delete: this vendor has 3 purchase record(s)."
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const columns = [
    {
      key: 'name', header: 'Vendor Name',
      render: (v) => (
        <div>
          <p className="font-semibold text-slate-800">{v.name}</p>
          <p className="text-xs text-slate-400">{v.companyName || '-'}</p>
        </div>
      ),
    },
    { key: 'contactPerson', header: 'Contact Person' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'purchaseCount', header: 'Purchases', render: (v) => <span className="font-semibold">{v.purchaseCount}</span> },
    {
      key: 'actions', header: 'Actions', className: 'text-right',
      render: (v) => (
        <ActionMenu
          items={[
            { label: 'View details', icon: Eye, onClick: () => setViewId(v._id) },
            { label: 'Edit', icon: Pencil, onClick: () => openEdit(v), hidden: !manage },
            { label: 'Delete', icon: Trash2, onClick: () => setDeleting(v), danger: true, hidden: !manage },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox value={search} onChange={setSearch} placeholder="Search vendors..." className="sm:w-80" />
        {manage && <button className="btn-dark" onClick={openAdd}><Plus size={17} /> Add Vendor</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No vendors found" emptyMessage="Add a vendor to start recording purchases." />
      </div>

      <Modal open={formOpen} onClose={() => !saving && setFormOpen(false)} title={editing ? 'Edit Vendor' : 'Add Vendor'} size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Vendor'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Vendor Name" required value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Company Name" value={form.companyName} onChange={set('companyName')} />
          <Input label="Contact Person" required value={form.contactPerson} onChange={set('contactPerson')} error={errors.contactPerson} />
          <Input label="Phone" required value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="e.g. 9876543210" />
          <Input label="Email" required type="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Input label="GST Number (optional)" value={form.gstNumber} onChange={set('gstNumber')} error={errors.gstNumber} placeholder="15 character GSTIN" maxLength={15} />
          <Textarea wrapperClass="sm:col-span-2" label="Address" value={form.address} onChange={set('address')} />
        </div>
      </Modal>

      <Modal open={!!viewId} onClose={() => setViewId(null)} title={vendor?.name || 'Vendor details'} subtitle={vendor?.companyName} size="lg"
        footer={<button className="btn-primary" onClick={() => setViewId(null)}>Close</button>}>
        {viewLoading || !vendor ? <PageLoader /> : (
          <div className="space-y-6">
            <DetailGrid items={[
              { label: 'Contact Person', value: vendor.contactPerson },
              { label: 'Phone', value: vendor.phone },
              { label: 'Email', value: vendor.email },
              { label: 'GST Number', value: vendor.gstNumber },
              { label: 'Address', value: vendor.address, full: true },
            ]} />
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-900">Associated Purchases ({vendor.purchases.length})</h4>
              {vendor.purchases.length ? (
                <div className="table-wrap rounded-xl border border-slate-100">
                  <table className="table">
                    <thead><tr><th>Purchase No</th><th>Date</th><th>Amount</th><th>Payment</th></tr></thead>
                    <tbody>
                      {vendor.purchases.map((p) => (
                        <tr key={p._id}>
                          <td className="font-semibold">{p.purchaseNumber}</td>
                          <td>{formatDate(p.purchaseDate)}</td>
                          <td>{money(p.totalAmount)}</td>
                          <td><Badge>{p.paymentStatus}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No purchases from this vendor yet.</p>}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete vendor?" loading={deleteBusy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
        message={`"${deleting?.name}" will be permanently deleted. Vendors with purchase records cannot be deleted.`} />
    </div>
  );
}
