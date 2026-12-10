// Small form building blocks so every form looks the same.

export function Field({ label, required, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, required, error, hint, className, wrapperClass, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={wrapperClass}>
      <input className={`input ${error ? 'input-error' : ''} ${className || ''}`} {...props} />
    </Field>
  );
}

export function Select({ label, required, error, hint, wrapperClass, children, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={wrapperClass}>
      <select className={`input ${error ? 'input-error' : ''}`} {...props}>{children}</select>
    </Field>
  );
}

export function Textarea({ label, required, error, hint, wrapperClass, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={wrapperClass}>
      <textarea rows={3} className={`input resize-none ${error ? 'input-error' : ''}`} {...props} />
    </Field>
  );
}
