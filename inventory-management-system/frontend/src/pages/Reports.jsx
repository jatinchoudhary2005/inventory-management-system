import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FileSpreadsheet, FileText, Play } from 'lucide-react';
import api from '../services/api';
import useFetch from '../hooks/useFetch';
import { useSettings } from '../context/SettingsContext';
import { exportToExcel, exportToPdf } from '../utils/export';
import { formatNumber } from '../utils/format';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { PageLoader } from '../components/Loader';

// Each report: which backend endpoint it uses and which filters apply to it.
const REPORTS = [
  { id: 'stock', label: 'Stock', title: 'Stock Report', url: '/reports/stock', filters: ['category', 'vendor'] },
  { id: 'purchases', label: 'Purchase', title: 'Purchase Report', url: '/reports/purchases', filters: ['date', 'category', 'vendor'] },
  { id: 'stock-in', label: 'Stock In', title: 'Stock In Report', url: '/reports/stock-in', filters: ['date', 'category', 'vendor'] },
  { id: 'issues', label: 'Issue', title: 'Stock Out - Issue Report', url: '/reports/issues', filters: ['date', 'category', 'vendor'] },
  { id: 'returns', label: 'Return', title: 'Return Report', url: '/reports/returns', filters: ['date', 'category', 'vendor'] },
  { id: 'vendors', label: 'Vendor', title: 'Vendor Report', url: '/reports/vendors', filters: ['date', 'vendor'] },
  { id: 'low-stock', label: 'Low Stock', title: 'Low Stock Report', url: '/reports/low-stock', filters: ['category', 'vendor'] },
];

const MONEY_WORDS = ['Price', 'Value', 'Amount', 'Purchased', 'Unpaid'];
const BADGE_COLUMNS = ['Status', 'Condition', 'Type', 'Payment Status'];
const isMoney = (key) => MONEY_WORDS.some((w) => key.includes(w));
const PAGE_SIZE = 15;

export default function Reports() {
  const { money } = useSettings();
  const [type, setType] = useState('stock');
  const [draft, setDraft] = useState({ from: '', to: '', category: '', vendor: '' });
  const [applied, setApplied] = useState({ type: 'stock', from: '', to: '', category: '', vendor: '' });
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState('');

  const report = REPORTS.find((r) => r.id === type);
  const appliedReport = REPORTS.find((r) => r.id === applied.type);

  const { data: catData } = useFetch(() => api.get('/categories'), []);
  const { data: venData } = useFetch(() => api.get('/vendors'), []);
  const categories = catData?.data || [];
  const vendors = venData?.data || [];

  const { data, loading, error, reload } = useFetch(
    () => api.get(appliedReport.url, { params: { from: applied.from, to: applied.to, category: applied.category, vendor: applied.vendor } }),
    [applied]
  );
  const rows = data?.data?.rows || [];
  const summary = data?.data?.summary || {};

  const generate = (nextType = type) => {
    setPage(1);
    setApplied({ type: nextType, ...draft });
  };
  const selectType = (id) => {
    setType(id);
    setPage(1);
    setApplied({ type: id, ...draft });
  };

  const columns = rows.length ? Object.keys(rows[0]) : [];
  const fmtCell = (key, value) => {
    if (value === null || value === undefined || value === '') return '-';
    if (isMoney(key) && typeof value === 'number') return money(value);
    if (BADGE_COLUMNS.includes(key)) return <Badge>{value}</Badge>;
    return value;
  };
  const fmtSummary = (key, value) => (isMoney(key) ? money(value) : formatNumber(value));

  const pagination = useMemo(() => ({ page, limit: PAGE_SIZE, total: rows.length, pages: Math.max(Math.ceil(rows.length / PAGE_SIZE), 1) }), [page, rows.length]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Build the export data from what is on screen (the same backend data)
  const buildExport = () => ({
    title: appliedReport.title,
    summary: Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, fmtSummary(k, v)])),
    rows: rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, isMoney(k) && typeof v === 'number' ? money(v) : v]))),
    rawRows: rows,
    rawSummary: summary,
    filtersText: [applied.from && `From ${applied.from}`, applied.to && `To ${applied.to}`].filter(Boolean).join(' '),
  });

  const doExport = async (kind) => {
    if (!rows.length) return toast.error('There is no data to export');
    setExporting(kind);
    try {
      const e = buildExport();
      if (kind === 'excel') await exportToExcel({ title: e.title, summary: e.rawSummary, rows: e.rawRows }); // numbers stay numeric in Excel
      else await exportToPdf({ title: e.title, summary: e.summary, rows: e.rows, filtersText: e.filtersText });
      toast.success(`${kind === 'excel' ? 'Excel' : 'PDF'} file downloaded`);
    } catch (err) {
      toast.error('Export failed: ' + err.message);
    } finally {
      setExporting('');
    }
  };

  const has = (f) => report.filters.includes(f);

  return (
    <div className="space-y-5">
      {/* report type tabs */}
      <div className="card p-2">
        <div className="flex flex-wrap gap-1">
          {REPORTS.map((r) => (
            <button key={r.id} onClick={() => selectType(r.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${type === r.id ? 'bg-navy-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* filters */}
      <div className="card p-5">
        <div className="flex flex-wrap items-end gap-4">
          {has('date') && (
            <>
              <div>
                <label className="label">From Date</label>
                <input type="date" className="input" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
              </div>
              <div>
                <label className="label">To Date</label>
                <input type="date" className="input" min={draft.from} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
              </div>
            </>
          )}
          {has('category') && (
            <div>
              <label className="label">Category</label>
              <select className="input min-w-[11rem]" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          )}
          {has('vendor') && (
            <div>
              <label className="label">Vendor</label>
              <select className="input min-w-[11rem]" value={draft.vendor} onChange={(e) => setDraft({ ...draft, vendor: e.target.value })}>
                <option value="">All Vendors</option>
                {vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
              </select>
            </div>
          )}
          <button className="btn-dark" onClick={() => generate()}><Play size={16} /> Generate Report</button>
          <div className="flex gap-3 sm:ml-auto">
            <button className="btn-secondary border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" disabled={!!exporting || loading || !rows.length} onClick={() => doExport('excel')}>
              <FileSpreadsheet size={17} /> {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
            </button>
            <button className="btn-secondary border-red-200 bg-red-50 text-red-700 hover:bg-red-100" disabled={!!exporting || loading || !rows.length} onClick={() => doExport('pdf')}>
              <FileText size={17} /> {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* results */}
      {loading ? (
        <PageLoader text="Generating report..." />
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {Object.entries(summary).map(([key, value]) => (
              <div key={key} className="card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{key}</p>
                <p className="mt-1.5 text-xl font-bold text-slate-900">{fmtSummary(key, value)}</p>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">{appliedReport.title}</h3>
              <span className="text-xs text-slate-500">{rows.length} record(s)</span>
            </div>
            {rows.length ? (
              <>
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                    <tbody>
                      {pageRows.map((row, i) => (
                        <tr key={i}>{columns.map((c) => <td key={c} className="whitespace-nowrap">{fmtCell(c, row[c])}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination} onChange={setPage} />
              </>
            ) : (
              <EmptyState title="No data for this report" message="Try a wider date range or remove some filters." />
            )}
          </div>
        </>
      )}
    </div>
  );
}
