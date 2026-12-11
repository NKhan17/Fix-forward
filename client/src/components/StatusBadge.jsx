import { formatStatus } from '../utils/routes'

const statusStyles = {
  REPORTED: 'surface-raised text-[var(--slate-700)]',
  QUOTED: 'surface-accent text-[#8a5a08]',
  ACCEPTED: 'bg-[var(--sky-200)] text-[var(--royal-600)]',
  REPAIRING: 'bg-[var(--sky-200)] text-[var(--royal-600)]',
  READY: 'surface-soft text-[#237448]',
  COLLECTED: 'surface-soft text-[#21624a]',
  CANCELLED: 'surface-error text-[var(--slate-600)]',
  OPEN: 'surface-accent text-[#8a5a08]',
  CLOSED: 'surface-error text-[var(--slate-600)]',
  PENDING: 'surface-accent text-[#8a5a08]',
  VERIFIED: 'surface-soft text-[#237448]',
  REJECTED: 'surface-error text-[#9b3835]',
}

export default function StatusBadge({ status }) {
  const label = formatStatus(status || 'unknown')
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  )
}
