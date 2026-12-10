import { useState } from 'react';
import toast from 'react-hot-toast';
import { Info, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { useRole } from '../context/RoleContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import ActionMenu from '../components/ActionMenu';
import Badge from '../components/Badge';
import { Input, Select } from '../components/FormFields';

const emptyForm = { name: '', employeeId: '', email: '', department: '', designation: '', role: 'Staff', phone: '', status: 'Active' };
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Users() {
  const { roles } = useRole();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => api.get('/employees', { params: { search: debounced, role: roleFilter } }), [debounced, roleFilter]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setErrors({}); setFormOpen(true); };
  const openEdit = (u) => {
    setEditing(u);
    setForm({ name: u.name, employeeId: u.employeeId, email: u.email, department: u.department || '', designation: u.designation || '', role: u.role, phone: u.phone || '', status: u.status });
    setErrors({});
    setFormOpen(true);
  };
  const set = (f) => (e) => { setForm((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  const save = async () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Employee name is required';
    if (!form.employeeId.trim()) e.employeeId = 'Employee ID is required';
    if (!EMAIL_RX.test(form.email)) e.email = 'Enter a valid email address';
    if (form.phone && !/^[0-9+\-\s]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = editing ? await api.put(`/employees/${editing._id}`, form) : await api.post('/employees', form);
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
      const res = await api.delete(`/employees/${deleting._id}`);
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
      key: 'name', header: 'Employee',
      render: (u) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
            {u.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
          </span>
          <div>
            <p className="font-semibold text-slate-800">{u.name}</p>
            <p className="text-xs text-slate-400">{u.employeeId}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'designation', header: 'Designation' },
    { key: 'role', header: 'Role', render: (u) => <Badge>{u.role}</Badge> },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (u) => <Badge>{u.status}</Badge> },
    {
      key: 'actions', header: 'Actions', className: 'text-right',
      render: (u) => (
        <ActionMenu items={[
          { label: 'Edit', icon: Pencil, onClick: () => openEdit(u) },
          { label: 'Delete', icon: Trash2, onClick: () => setDeleting(u), danger: true },
        ]} />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-blue-800">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>These are <b>employee records</b> for demonstration. They are not login accounts - this app has no passwords or sign-in.</p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, ID, email or department..." className="lg:w-80" />
        <select className="input w-auto min-w-[10rem]" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
          <option value="">All Roles</option>
          {roles.map((r) => <option key={r}>{r}</option>)}
        </select>
        <button className="btn-dark lg:ml-auto" onClick={openAdd}><Plus size={17} /> Add Employee</button>
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload}
          emptyTitle="No employees found" emptyMessage="Add an employee record to get started." />
      </div>

      <Modal open={formOpen} onClose={() => !saving && setFormOpen(false)} title={editing ? 'Edit Employee' : 'Add Employee'} size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Employee'}</button>
        </>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Employee Name" required value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Employee ID" required value={form.employeeId} onChange={set('employeeId')} error={errors.employeeId} placeholder="e.g. EMP011" />
          <Input label="Email" required type="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Input label="Phone" value={form.phone} onChange={set('phone')} error={errors.phone} />
          <Input label="Department" value={form.department} onChange={set('department')} />
          <Input label="Designation" value={form.designation} onChange={set('designation')} />
          <Select label="Role" value={form.role} onChange={set('role')}>
            {roles.map((r) => <option key={r}>{r}</option>)}
          </Select>
          <Select label="Status" value={form.status} onChange={set('status')}>
            <option>Active</option>
            <option>Inactive</option>
          </Select>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete employee?" loading={deleteBusy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
        message={`${deleting?.name} (${deleting?.employeeId}) will be permanently deleted.`} />
    </div>
  );
}
