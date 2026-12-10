const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  purple: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  orange: 'bg-orange-50 text-orange-700 ring-orange-600/15',
};

// Which colour each status word gets.
const STATUS_TONE = {
  'In Stock': 'green',
  'Low Stock': 'amber',
  'Out of Stock': 'red',
  Active: 'green',
  Inactive: 'slate',
  Paid: 'green',
  Pending: 'amber',
  Partial: 'orange',
  Issued: 'blue',
  'Partially Returned': 'amber',
  Returned: 'green',
  Good: 'green',
  Damaged: 'red',
  'Needs Repair': 'orange',
  Restocked: 'green',
  'Not Restocked': 'red',
  Purchase: 'blue',
  'Stock In': 'green',
  'Stock Out': 'red',
  Issue: 'amber',
  Return: 'purple',
  Admin: 'purple',
  'Store Manager': 'blue',
  Staff: 'slate',
};

export default function Badge({ children, tone }) {
  const t = tone || STATUS_TONE[children] || 'slate';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[t]}`}>
      {children}
    </span>
  );
}
