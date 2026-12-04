import { formatStatus } from '../utils/routes'

const statusStyles = {
  REPORTED: 'bg-[#eef2eb] text-[#52624f]',
  QUOTED: 'bg-[#fff2d6] text-[#8a5a08]',
  ACCEPTED: 'bg-[#e6f0ff] text-[#365f9a]',
  REPAIRING: 'bg-[#e8edff] text-[#4c5799]',
  READY: 'bg-[#e2f4e9] text-[#237448]',
  COLLECTED: 'bg-[#e5f3ee] text-[#21624a]',
  CANCELLED: 'bg-[#f1ece9] text-[#756158]',
  OPEN: 'bg-[#fff2d6] text-[#8a5a08]',
  CLOSED: 'bg-[#f1ece9] text-[#756158]',
  PENDING: 'bg-[#fff2d6] text-[#8a5a08]',
  VERIFIED: 'bg-[#e2f4e9] text-[#237448]',
  REJECTED: 'bg-[#fce8e7] text-[#9b3835]',
}

export default function StatusBadge({ status }) {
  const label = formatStatus(status || 'unknown')
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  )
}
