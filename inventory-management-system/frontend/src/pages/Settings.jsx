import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Lock } from 'lucide-react';
import api from '../services/api';
import { useRole } from '../context/RoleContext';
import { useSettings } from '../context/SettingsContext';
import { Input, Select, Textarea } from '../components/FormFields';

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Toggle({ label, description, checked, onChange, disabled }) {
  return (
    <label className={`flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 ${disabled ? 'opacity-60' : 'cursor-pointer hover:bg-slate-50'}`}>
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
      <span className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-blue-600 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-500/20 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

export default function Settings() {
  const { canManage, role } = useRole();
  const { settings, setSettings, refresh } = useSettings();
  const editable = canManage('settings');
  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(settings); }, [settings]);
  const set = (f) => (e) => { setForm((x) => ({ ...x, [f]: e.target.value })); setErrors((er) => ({ ...er, [f]: undefined })); };

  const save = async () => {
    const e = {};
    if (!form.companyName.trim()) e.companyName = 'Company name is required';
    if (form.contactEmail && !EMAIL_RX.test(form.contactEmail)) e.contactEmail = 'Enter a valid email address';
    if (form.lowStockThreshold === '' || Number(form.lowStockThreshold) < 0) e.lowStockThreshold = 'Enter 0 or more';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api.put('/settings', { ...form, lowStockThreshold: Number(form.lowStockThreshold) });
      setSettings(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {!editable && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Lock size={17} /> The <b>{role}</b> role can view settings but not change them. Switch to Admin to edit.
        </div>
      )}

      <div className="card p-6">
        <h3 className="mb-5 text-base font-semibold text-slate-900">Company Details</h3>
        <fieldset disabled={!editable} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Company Name" required value={form.companyName} onChange={set('companyName')} error={errors.companyName} />
          <Input label="Contact Email" type="email" value={form.contactEmail} onChange={set('contactEmail')} error={errors.contactEmail} />
          <Input label="Contact Phone" value={form.contactPhone} onChange={set('contactPhone')} />
          <Textarea wrapperClass="sm:col-span-2" label="Company Address" value={form.companyAddress} onChange={set('companyAddress')} />
        </fieldset>
      </div>

      <div className="card p-6">
        <h3 className="mb-5 text-base font-semibold text-slate-900">Preferences</h3>
        <fieldset disabled={!editable} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Currency" value={form.currency} onChange={set('currency')} hint="Used to display prices across the app">
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
          </Select>
          <Input label="Low Stock Threshold" type="number" min="0" step="1" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} error={errors.lowStockThreshold}
            hint="Default minimum stock level suggested for new products" />
        </fieldset>
      </div>

      <div className="card p-6">
        <h3 className="mb-5 text-base font-semibold text-slate-900">Profile Display</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Toggle label="Show email in top bar" description="Shows the contact email next to the profile icon" checked={!!form.showEmail} disabled={!editable} onChange={(v) => setForm({ ...form, showEmail: v })} />
          <Toggle label="Compact tables" description="Tighter row spacing so more records fit on screen" checked={!!form.compactTables} disabled={!editable} onChange={(v) => setForm({ ...form, compactTables: v })} />
        </div>
      </div>

      {editable && (
        <div className="flex justify-end gap-3">
          <button className="btn-secondary" onClick={() => { setForm(settings); setErrors({}); refresh(); }} disabled={saving}>Reset</button>
          <button className="btn-dark" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
        </div>
      )}
    </div>
  );
}
