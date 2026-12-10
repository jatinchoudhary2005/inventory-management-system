import { EmptyState, ErrorState } from './EmptyState';
import { SkeletonRows } from './Loader';

/**
 * Generic table.
 * columns = [{ key, header, render?: (row) => node, className? }]
 * Shows skeleton rows while loading, an error box when the API failed, and an empty state when there is no data.
 */
export default function DataTable({ columns, rows, loading, error, onRetry, emptyTitle, emptyMessage, emptyAction, rowKey = '_id' }) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!loading && (!rows || rows.length === 0)) return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />;

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.className}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonRows cols={columns.length} />
          ) : (
            rows.map((row, i) => (
              <tr key={row[rowKey] || i}>
                {columns.map((c) => (
                  <td key={c.key} className={c.className}>{c.render ? c.render(row, i) : row[c.key] ?? '-'}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
