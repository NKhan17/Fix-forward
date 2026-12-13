function safeValue(value) {
  if (typeof value !== 'string') return value
  return value.slice(0, 200)
}

export function logSecurityEvent(event, details = {}) {
  const entry = {
    event,
    timestamp: new Date().toISOString(),
    requestId: safeValue(details.requestId),
    method: safeValue(details.method),
    path: safeValue(details.path),
    role: safeValue(details.role),
    reason: safeValue(details.reason),
    code: safeValue(details.code),
  }

  console.warn(JSON.stringify(entry))
}
