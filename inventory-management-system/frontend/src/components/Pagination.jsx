import { ChevronLeft, ChevronRight } from 'lucide-react';

// Builds [1, '...', 4, 5, 6, '...', 10]
const pageList = (page, pages) => {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const list = [1];
  if (page > 3) list.push('...');
  for (let p = Math.max(2, page - 1); p <= Math.min(pages - 1, page + 1); p++) list.push(p);
  if (page < pages - 2) list.push('...');
  list.push(pages);
  return list;
};

export default function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.total === 0) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const btn = 'flex h-9 min-w-[2.25rem] items-center justify-center rounded-lg border px-2 text-sm font-medium transition';

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-700">{from}-{to}</span> of <span className="font-semibold text-slate-700">{total}</span>
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1.5">
          <button className={`${btn} border-transparent text-slate-500 hover:bg-slate-100 disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
            <ChevronLeft size={16} />
          </button>
          {pageList(page, pages).map((p, i) =>
            p === '...' ? (
              <span key={`dots-${i}`} className="px-1 text-slate-400">...</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p)}
                className={`${btn} ${p === page ? 'border-navy-900 bg-navy-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {p}
              </button>
            )
          )}
          <button className={`${btn} border-transparent text-slate-500 hover:bg-slate-100 disabled:opacity-40`} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
