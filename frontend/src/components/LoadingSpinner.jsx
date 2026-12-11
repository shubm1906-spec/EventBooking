export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-indigo-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  )
}
