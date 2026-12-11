export default function MetricCard({ label, value, detail, icon: Icon }) {
  return (
    <article className="rounded-2xl border border-[var(--slate-200)] surface-card p-5 shadow-[0_8px_24px_-22px_rgba(24,62,104,0.3)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">{value}</p>
        </div>
        <span className="grid size-10 place-items-center rounded-xl surface-soft text-[var(--royal-700)]">
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      {detail && <p className="mt-3 text-xs leading-5 text-[var(--slate-500)]">{detail}</p>}
    </article>
  )
}
