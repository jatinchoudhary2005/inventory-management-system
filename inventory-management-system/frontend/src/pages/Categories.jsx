import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { useRole } from '../context/RoleContext';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import ActionMenu from '../components/ActionMenu';
import Badge from '../components/Badge';
import { Input, Select, Textarea } from '../components/FormFields';

const emptyForm = { name: '', description: '', status: 'Active' };

export default function Categories() {
  const { canManage } = useRole();
  const manage = canManage('categories');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => api.get('/categories', { params: { search: debounced } }), [debounced]);
  const categories = data?.data || [];

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setErrors({}); setFormOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ name: c.name, description: c.description || '', status: c.status }); setErrors({}); setFormOpen(true); };

  const save = async () => {
    if (!form.name.trim()) return setErrors({ name: 'Category name is required' });
    setSaving(true);
    try {
      const res = editing ? await api.put(`/categories/${editing._id}`, form) : await api.post('/categories', form);
      toast.success(res.message);
      setFormOpen(false);
      reload(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startDelete = (c) => { setDeleting(c); setReassignTo(''); };

  const confirmDelete = async () => {
    // A category that still has products can only be deleted after choosing where those products go.
    if (deleting.productCount > 0 && !reassignTo) return toast.error('Choose a category to move the products to');
    setDeleteBusy(true);
    try {
      const res = await api.delete(`/categories/${deleting._id}`, { params: reassignTo ? { reassignTo } : {} });
      toast.success(res.message);
      setDeleting(null);
      reload(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const columns = [
    {
      key: 'name', header: 'Category',
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-800">{c.name}</p>
          <p className="max-w-xs truncate text-xs text-slate-400">{c.description || 'No description'}</p>
        </div>
      ),
    },
    { key: 'productCount', header: 'Total Products', render: (c) => <span className="font-semibold">{c.productCount}</span> },
    { key: 'status', header: 'Status', render: (c) => <Badge>{c.status}</Badge> },
    { key: 'createdAt', header: 'Created', render: (c) => formatDate(c.createdAt) },
    {
      key: 'actions', header: 'Actions', className: 'text-right',
      render: (c) => (
        <ActionMenu
          items={[
            { label: 'Edit', icon: Pencil, onClick: () => openEdit(c), hidden: !manage },
            { label: 'Delete', icon: Trash2, onClick: () => startDelete(c), danger: true, hidden: !manage },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox value={search} onChange={setSearch} placeholder="Search categories..." className="sm:w-80" />
        {manage && <button className="btn-dark" onClick={openAdd}><Plus size={17} /> Add Category</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={categories} loading={loading} error={error} onRetry={reload}
          emptyTitle="No categories found" emptyMessage="Add a category to group your products." />
      </div>

      <Modal open={formOpen} onClose={() => !saving && setFormOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}
        footer={<>
          <button className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Category'}</button>
        </>}>
        <div className="space-y-4">
          <Input label="Category Name" required value={form.name} error={errors.name} placeholder="e.g. Networking Equipment"
            onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({}); }} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description (optional)" />
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option>Active</option>
            <option>Inactive</option>
          </Select>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete category?"
        message={deleting?.productCount > 0
          ? `"${deleting?.name}" has ${deleting?.productCount} product(s). Move them to another category to continue.`
          : `"${deleting?.name}" will be permanently deleted.`}
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.productCount > 0 && (
          <div className="mt-3">
            <label className="label">Move products to</label>
            <select className="input" value={reassignTo} onChange={(e) => setReassignTo(e.target.value)}>
              <option value="">Select category</option>
              {categories.filter((c) => c._id !== deleting._id).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
