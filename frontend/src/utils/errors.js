export function extractApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) {
    return error?.message || fallback
  }
  if (typeof data === 'string') {
    return data
  }
  if (typeof data.detail === 'string') {
    return data.detail
  }
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
    return data.non_field_errors[0]
  }
  const messages = []
  for (const [field, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.length > 0) {
      messages.push(`${field.replace(/_/g, ' ')}: ${value[0]}`)
    } else if (typeof value === 'string') {
      messages.push(`${field.replace(/_/g, ' ')}: ${value}`)
    }
  }
  return messages.length > 0 ? messages.join(' ') : fallback
}
