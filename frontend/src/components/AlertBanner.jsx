export default function AlertBanner({ type = 'error', title, message, onClose }) {
  if (!message) return null

  const styles = {
    error: 'bg-rose-50 border-rose-200 text-rose-800',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    info: 'bg-indigo-50 border-indigo-200 text-indigo-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
  }

  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${styles[type] || styles.info}`}
    >
      <div>
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p>{message}</p>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className="text-current/70 hover:text-current font-medium text-xs px-1.5 py-0.5 rounded"
        >
          ✕
        </button>
      )}
    </div>
  )
}
