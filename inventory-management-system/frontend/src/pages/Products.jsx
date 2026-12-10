import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import { formatDate, formatNumber } from '../utils/format';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchBox from '../components/SearchBox';
import ActionMenu from '../components/ActionMenu';
import Badge from '../components/Badge';
import DetailGrid from '../components/DetailGrid';
import { Input, Select, Textarea } from '../components/FormFields';

const UNITS = ['Piece', 'Box', 'Ream', 'Set', 'Pack', 'Kg', 'Litre', 'Meter'];
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'name:asc', label: 'Name (A-Z)' },
  { value: 'name:desc', label: 'Name (Z-A)' },
  { value: 'sellingPrice:asc', label: 'Price (low to high)' },
  { value: 'sellingPrice:desc', label: 'Price (high to low)' },
  { value: 'quantity:asc', label: 'Quantity (low to high)' },
  { value: 'quantity:desc', label: 'Quantity (high to low)' },
];

const emptyForm = (minStock) => ({
  name: '', sku: '', category: '', description: '', brand: '', unit: 'Piece',
  purchasePrice: '', sellingPrice: '', quantity: '0', minStock: String(minStock ?? 10),
  vendor: '', location: '', status: 'Active',
});

export default function Products() {
  const [params, setParams] = useSearchParams();
  const { canManage } = useRole();
  const { settings, money } = useSettings();
  const manage = canManage('products');

  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState(params.get('stockStatus') || '');
  const [sort, setSort] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  // react to links like /products?search=... coming from the navbar search or the dashboard
  useEffect(() => {
    setSearch(params.get('search') || '');
    setStockStatus(params.get('stockStatus') || '');
  }, [params]);
  useEffect(() => setPage(1), [debouncedSearch, category, stockStatus, sort]);

  const [sortBy, order] = sort.split(':');
  const { data, loading, error, reload } = useFetch(
    () => api.get('/products', { params: { search: debouncedSearch, category, stockStatus, sortBy, order, page, limit: 10 } }),
    [debouncedSearch, category, stockStatus, sort, page]
  );
  const { data: catData } = useFetch(() => api.get('/categories'), []);
  const { data: venData } = useFetch(() => api.get('/vendors'), []);
  const categories = catData?.data || [];
  const vendors = venData?.data || [];

  // modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(settings.lowStockThreshold));
    setErrors({});
    setFormOpen(true);
  };

  // dashboard "Add Product" shortcut -> /products?new=1
  useEffect(() => {
    if (params.get('new') === '1' && manage) {
      openAdd();
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, manage]);

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, sku: p.sku, category: p.category?._id || '', description: p.description || '', brand: p.brand || '',
      unit: p.unit || 'Piece', purchasePrice: String(p.purchasePrice), sellingPrice: String(p.sellingPrice),
      quantity: String(p.quantity), minStock: String(p.minStock), vendor: p.vendor?._id || '', location: p.location || '', status: p.status,
    });
    setErrors({});
    setFormOpen(true);
  };

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Product name is required';
    if (!form.sku.trim()) e.sku = 'SKU is required';
    if (!form.category) e.category = 'Select a category';
    if (form.purchasePrice === '' || Number(form.purchasePrice) < 0) e.purchasePrice = 'Enter a valid price (0 or more)';
    if (form.sellingPrice === '' || Number(form.sellingPrice) < 0) e.sellingPrice = 'Enter a valid price (0 or more)';
    if (!editing && (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0)) e.quantity = 'Enter a whole number (0 or more)';
    if (!Number.isInteger(Number(form.minStock)) || Number(form.minStock) < 0) e.minStock = 'Enter a whole number (0 or more)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        quantity: Number(form.quantity),
        minStock: Number(form.minStock),
        vendor: form.vendor || null,
      };
      if (editing) {
        delete body.quantity; // stock changes only through Stock In / Out so history stays correct
        const res = await api.put(`/products/${editing._id}`, body);
        toast.success(res.message);
      } else {
        const res = await api.post('/products', body);
        toast.success(res.message);
      }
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
      const res = await api.delete(`/products/${deleting._id}`);
      toast.success(res.message);
      setDeleting(null);
      if (data?.data?.length === 1 && page > 1) setPage(page - 1);
      else reload(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const columns = [
    {
      key: 'name', header: 'Product',
      render: (p) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-600">{p.name[0]}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{p.name}</p>
            <p className="truncate text-xs text-slate-400">{p.brand || 'No brand'}</p>
          </div>
        </div>
      ),
    },
    { key: 'sku', header: 'SKU', render: (p) => <span className="font-mono text-xs text-slate-600">{p.sku}</span> },
    { key: 'category', header: 'Category', render: (p) => p.category?.name || '-' },
    { key: 'price', header: 'Price', render: (p) => <span className="font-medium">{money(p.sellingPrice)}</span> },
    { key: 'quantity', header: 'Stock', render: (p) => <span className="font-semibold">{formatNumber(p.quantity)} <span className="text-xs font-normal text-slate-400">{p.unit}</span></span> },
    { key: 'status', header: 'Status', render: (p) => <Badge>{p.stockStatus}</Badge> },
    {
      key: 'actions', header: 'Actions', className: 'text-right',
      render: (p) => (
        <ActionMenu
          items={[
            { label: 'View details', icon: Eye, onClick: () => setViewing(p) },
            { label: 'Edit', icon: Pencil, onClick: () => openEdit(p), hidden: !manage },
            { label: 'Delete', icon: Trash2, onClick: () => setDeleting(p), danger: true, hidden: !manage },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by name, SKU or brand..." className="lg:w-80" />
        <div className="flex flex-1 flex-wrap gap-3">
          <select className="input w-auto min-w-[10rem]" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <select className="input w-auto min-w-[9rem]" value={stockStatus} onChange={(e) => setStockStatus(e.target.value)} aria-label="Filter by stock status">
            <option value="">All Stock Status</option>
            <option>In Stock</option>
            <option>Low Stock</option>
            <option>Out of Stock</option>
          </select>
          <select className="input w-auto min-w-[10rem]" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        {manage && <button className="btn-dark" onClick={openAdd}><Plus size={17} /> Add Product</button>}
      </div>

      <div className="card overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.data}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No products found"
          emptyMessage="Try a different search or filter, or add a new product."
          emptyAction={manage ? <button className="btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add Product</button> : null}
        />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </div>

      {/* Add / Edit */}
      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? 'Edit Product' : 'Add Product'}
        subtitle={editing ? `Update details for ${editing.name}` : 'Add a new product to your inventory'}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Product' : 'Save Product'}</button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Product Name" required value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Dell Inspiron 15 Laptop" />
          <Input label="SKU / Product Code" required value={form.sku} onChange={set('sku')} error={errors.sku} placeholder="e.g. LAP-DEL-001" hint="Must be unique" />
          <Select label="Category" required value={form.category} onChange={set('category')} error={errors.category}>
            <option value="">Select category</option>
            {categories.filter((c) => c.status === 'Active' || c._id === form.category).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Input label="Brand" value={form.brand} onChange={set('brand')} placeholder="e.g. Dell" />
          <Input label="Purchase Price" required type="number" min="0" step="0.01" value={form.purchasePrice} onChange={set('purchasePrice')} error={errors.purchasePrice} />
          <Input label="Selling Price" required type="number" min="0" step="0.01" value={form.sellingPrice} onChange={set('sellingPrice')} error={errors.sellingPrice} />
          <Select label="Unit" value={form.unit} onChange={set('unit')}>
            {UNITS.map((u) => <option key={u}>{u}</option>)}
          </Select>
          <Select label="Vendor" value={form.vendor} onChange={set('vendor')}>
            <option value="">No vendor</option>
            {vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
          </Select>
          <Input
            label={editing ? 'Available Quantity' : 'Opening Quantity'} type="number" min="0" step="1"
            value={form.quantity} onChange={set('quantity')} error={errors.quantity} disabled={!!editing}
            hint={editing ? 'Change stock using Stock In / Stock Out so history stays accurate' : 'Stock you already have today'}
          />
          <Input label="Minimum Stock Level" required type="number" min="0" step="1" value={form.minStock} onChange={set('minStock')} error={errors.minStock} hint="Low stock alert starts at this level" />
          <Input label="Location" value={form.location} onChange={set('location')} placeholder="e.g. Rack A1" />
          <Select label="Status" value={form.status} onChange={set('status')}>
            <option>Active</option>
            <option>Inactive</option>
          </Select>
          <Textarea wrapperClass="sm:col-span-2" label="Description" value={form.description} onChange={set('description')} placeholder="Short description (optional)" />
        </div>
      </Modal>

      {/* View */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name} subtitle={viewing?.sku} size="lg"
        footer={<>
          {manage && <button className="btn-secondary" onClick={() => { const p = viewing; setViewing(null); openEdit(p); }}><Pencil size={15} /> Edit</button>}
          <button className="btn-primary" onClick={() => setViewing(null)}>Close</button>
        </>}>
        {viewing && (
          <DetailGrid
            items={[
              { label: 'Category', value: viewing.category?.name },
              { label: 'Brand', value: viewing.brand },
              { label: 'Stock Status', value: <Badge>{viewing.stockStatus}</Badge> },
              { label: 'Status', value: <Badge>{viewing.status}</Badge> },
              { label: 'Available Quantity', value: `${formatNumber(viewing.quantity)} ${viewing.unit}` },
              { label: 'Minimum Stock Level', value: viewing.minStock },
              { label: 'Purchase Price', value: money(viewing.purchasePrice) },
              { label: 'Selling Price', value: money(viewing.sellingPrice) },
              { label: 'Stock Value (at cost)', value: money(viewing.quantity * viewing.purchasePrice) },
              { label: 'Unit', value: viewing.unit },
              { label: 'Vendor', value: viewing.vendor?.name },
              { label: 'Location', value: viewing.location },
              { label: 'Created Date', value: formatDate(viewing.createdAt) },
              { label: 'Description', value: viewing.description, full: true },
            ]}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete product?"
        message={`"${deleting?.name}" and its stock history will be permanently removed. This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
