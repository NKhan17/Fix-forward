export function dashboardPath(role) {
  if (role === 'admin') return '/admin'
  if (role === 'provider') return '/provider'
  return '/customer'
}

export function formatStatus(status) {
  return status
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
