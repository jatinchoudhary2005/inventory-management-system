import { Inbox, WifiOff } from 'lucide-react';

export function EmptyState({ title = 'No records found', message = 'Try changing your search or filters.', icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><Icon size={26} /></div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-slate-500">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500"><WifiOff size={26} /></div>
      <h3 className="text-sm font-semibold text-slate-800">Could not load data</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>
      {onRetry && <button className="btn-secondary btn-sm mt-4" onClick={() => onRetry()}>Try again</button>}
    </div>
  );
}
