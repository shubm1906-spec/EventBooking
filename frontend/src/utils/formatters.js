export function formatCurrency(amount) {
  const numeric = Number(amount)
  if (Number.isNaN(numeric)) return '₹0.00'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(numeric)
}

export function formatEventDate(dateStr) {
  if (!dateStr) return ''
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const dt = new Date(year, month - 1, day)
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatEventTime(timeStr) {
  if (!timeStr) return ''
  const parts = timeStr.split(':').map(Number)
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return timeStr
  }
  const dt = new Date(2000, 0, 1, parts[0], parts[1])
  return dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateTime(isoStr) {
  if (!isoStr) return ''
  const dt = new Date(isoStr)
  if (Number.isNaN(dt.getTime())) return isoStr
  return dt.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
