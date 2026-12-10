// Label / value pairs used in "View details" popups.
export default function DetailGrid({ items }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map(({ label, value, full }) => (
        <div key={label} className={full ? 'sm:col-span-2' : ''}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-slate-800">{value === undefined || value === null || value === '' ? '-' : value}</dd>
        </div>
      ))}
    </dl>
  );
}
