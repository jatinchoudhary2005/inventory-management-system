import { Loader2 } from 'lucide-react';

export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`animate-spin text-blue-600 ${className}`} />;
}

export function PageLoader({ text = 'Loading...' }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner size={28} />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function SkeletonRows({ rows = 6, cols = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r}>
      {Array.from({ length: cols }).map((__, c) => (
        <td key={c}><div className="h-4 animate-pulse rounded bg-slate-100" style={{ width: `${55 + ((r + c) % 4) * 12}%` }} /></td>
      ))}
    </tr>
  ));
}
