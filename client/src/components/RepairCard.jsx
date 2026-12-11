import { ArrowUpRight, Laptop, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import ProviderRating from './ProviderRating'

export default function RepairCard({ repair, to, action = 'View details' }) {
  const DeviceIcon = repair.deviceCategory === 'smartphones' ? Smartphone : Laptop
  const title = repair.title || `${repair.brand} ${repair.model}`

  return (
    <article className="rounded-2xl border border-[var(--slate-200)] surface-card p-5 transition hover:border-[var(--sky-300)] hover:shadow-[0_12px_30px_-24px_rgba(24,62,104,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-xl surface-soft text-[var(--royal-700)]">
          <DeviceIcon aria-hidden="true" size={19} />
        </span>
        <StatusBadge status={repair.status} />
      </div>
      <h3 className="mt-4 font-semibold text-[var(--royal-800)]">{title}</h3>
      <p className="mt-1 text-sm text-[var(--slate-500)]">{repair.brand} {repair.model} · {repair.issueCategory?.replaceAll('_', ' ')}</p>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--slate-600)]">{repair.description}</p>
      {repair.selectedProvider?.rating && (
        <div className="mt-3"><ProviderRating rating={repair.selectedProvider.rating} /></div>
      )}
      <div className="mt-5 flex items-center justify-between border-t border-[var(--slate-200)] pt-4">
        <span className="text-xs text-[var(--slate-500)]">{repair.location?.city}{repair.location?.region ? `, ${repair.location.region}` : ''}</span>
        {to && (
          <Link className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-800)] hover:text-[var(--navy-950)]" to={to}>
            {action} <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        )}
      </div>
    </article>
  )
}
