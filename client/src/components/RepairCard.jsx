import { ArrowUpRight, Laptop, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import ProviderRating from './ProviderRating'

export default function RepairCard({ repair, to, action = 'View details' }) {
  const DeviceIcon = repair.deviceCategory === 'smartphones' ? Smartphone : Laptop
  const title = repair.title || `${repair.brand} ${repair.model}`

  return (
    <article className="rounded-2xl border border-[#e4eae2] bg-white p-5 transition hover:border-[#c5d8c8] hover:shadow-[0_12px_30px_-24px_rgba(27,73,50,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#eff5ed] text-[#477454]">
          <DeviceIcon aria-hidden="true" size={19} />
        </span>
        <StatusBadge status={repair.status} />
      </div>
      <h3 className="mt-4 font-semibold text-[#2c4033]">{title}</h3>
      <p className="mt-1 text-sm text-[#7b887e]">{repair.brand} {repair.model} · {repair.issueCategory?.replaceAll('_', ' ')}</p>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#68776d]">{repair.description}</p>
      {repair.selectedProvider?.rating && (
        <div className="mt-3"><ProviderRating rating={repair.selectedProvider.rating} /></div>
      )}
      <div className="mt-5 flex items-center justify-between border-t border-[#edf0eb] pt-4">
        <span className="text-xs text-[#8b978d]">{repair.location?.city}{repair.location?.region ? `, ${repair.location.region}` : ''}</span>
        {to && (
          <Link className="inline-flex items-center gap-1 text-sm font-semibold text-[#2d6847] hover:text-[#174b38]" to={to}>
            {action} <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        )}
      </div>
    </article>
  )
}
