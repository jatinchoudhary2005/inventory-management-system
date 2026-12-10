import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

// "Are you sure?" popup used before every delete.
export default function ConfirmDialog({ open, title = 'Are you sure?', message, confirmText = 'Delete', loading, onConfirm, onCancel, children }) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>{loading ? 'Please wait...' : confirmText}</button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle size={22} />
        </div>
        <div className="min-w-0 flex-1 text-sm text-slate-600">
          <p>{message}</p>
          {children}
        </div>
      </div>
    </Modal>
  );
}
