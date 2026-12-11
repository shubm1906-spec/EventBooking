const STATUS_STYLES = {
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  Concert: 'bg-violet-50 text-violet-700 border-violet-200',
  Conference: 'bg-sky-50 text-sky-700 border-sky-200',
  Sports: 'bg-amber-50 text-amber-700 border-amber-200',
  Theatre: 'bg-rose-50 text-rose-700 border-rose-200',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
}

export default function StatusBadge({ label, variant }) {
  const key = variant || label
  const classes = STATUS_STYLES[key] || 'bg-indigo-50 text-indigo-700 border-indigo-200'

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${classes}`}
    >
      {label}
    </span>
  )
}
