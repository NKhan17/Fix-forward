import { Activity, BadgeCheck, Building2, Check, Clock3, RefreshCw, Users, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import MetricCard from '../components/MetricCard'
import SectionHeading from '../components/SectionHeading'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function AdminDashboard() {
  const [statistics, setStatistics] = useState(null)
  const [providers, setProviders] = useState([])
  const [reasons, setReasons] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyProvider, setBusyProvider] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [overviewResponse, pendingResponse] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/providers/pending'),
      ])
      setStatistics(overviewResponse.data.statistics)
      setProviders(pendingResponse.data.providers)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function review(provider, decision) {
    setBusyProvider(provider._id)
    setError('')
    setNotice('')
    try {
      await api.patch(`/admin/providers/${provider._id}/verification`, {
        decision,
        ...(decision === 'reject' && reasons[provider._id] ? { reason: reasons[provider._id] } : {}),
      })
      setNotice(`${provider.businessName} was ${decision === 'approve' ? 'approved' : 'rejected'}.`)
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusyProvider('')
    }
  }

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)]">Platform administration</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Platform overview</h1>
          <p className="mt-2 text-sm text-[var(--slate-600)]">Live counts and provider applications requiring review.</p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-xl border border-[var(--slate-200)] surface-card px-4 py-2.5 text-sm font-semibold text-[var(--slate-700)] hover:border-[var(--sky-600)]" onClick={load} type="button"><RefreshCw aria-hidden="true" size={15} /> Refresh</button>
      </div>

      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {notice && <p className="mb-5 rounded-xl border border-[var(--success-300)] bg-[var(--surface-success)] px-4 py-3 text-sm text-[var(--success-700)]" role="status">{notice}</p>}
      {loading ? <LoadingState label="Loading live platform data…" /> : statistics && (
        <>
          <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard detail="Customer, provider, and admin accounts" icon={Users} label="Total users" value={statistics.totalUsers} />
            <MetricCard detail="Repair businesses registered" icon={Building2} label="Providers" value={statistics.totalProviders} />
            <MetricCard detail="Requests not yet collected or cancelled" icon={Activity} label="Active repairs" value={statistics.activeRepairs} />
            <MetricCard detail="Quotes currently open for comparison" icon={Clock3} label="Open quotations" value={statistics.openQuotations} />
          </section>

          <section className="mt-8 rounded-2xl border border-[var(--slate-200)] surface-card p-5 sm:p-6">
            <SectionHeading description={`${statistics.completedRepairs} collected · ${statistics.pendingProviders} provider applications pending`} title="Repair activity by status" />
            {Object.keys(statistics.repairsByStatus).length ? (
              <div className="flex flex-wrap gap-3">
                {Object.entries(statistics.repairsByStatus).map(([status, count]) => (
                  <div className="flex items-center gap-3 rounded-xl surface-raised px-4 py-3" key={status}>
                    <StatusBadge status={status} />
                    <span className="text-sm font-semibold text-[var(--slate-800)]">{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState description="Repair counts will be shown after customers submit requests." title="No repair activity recorded" />
            )}
          </section>

          <section className="mt-10">
            <SectionHeading description="Review new provider accounts before they can submit quotations." title="Provider verification" />
            {providers.length ? (
              <div className="space-y-4">
                {providers.map((provider) => (
                  <article className="rounded-2xl border border-[var(--slate-200)] surface-card p-5 sm:p-6" key={provider._id}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-4">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl surface-soft text-[var(--royal-700)]"><Building2 aria-hidden="true" size={20} /></span>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[var(--royal-800)]">{provider.businessName}</h3>
                          <p className="mt-1 text-sm text-[var(--slate-600)]">{provider.owner?.name} · {provider.owner?.email}</p>
                          <p className="mt-3 text-sm leading-6 text-[var(--slate-600)]">{provider.description || 'No business description provided.'}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {provider.serviceCategories?.map((category) => <span className="rounded-full surface-soft px-3 py-1 text-xs capitalize text-[var(--slate-700)]" key={category}>{category}</span>)}
                            {provider.serviceAreas?.map((area) => <span className="rounded-full surface-soft px-3 py-1 text-xs text-[var(--royal-800)]" key={area}>{area}</span>)}
                          </div>
                          <p className="mt-3 text-xs text-[var(--slate-500)]">Registered {new Date(provider.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <StatusBadge status={provider.verificationStatus.toUpperCase()} />
                    </div>
                    <div className="mt-5 border-t border-[var(--slate-200)] pt-4 sm:flex sm:items-end sm:justify-between sm:gap-4">
                      <label className="block flex-1 text-xs font-medium text-[var(--slate-600)]">
                        Rejection note <span className="font-normal text-[var(--slate-500)]">(optional)</span>
                        <textarea className="form-input mt-2 min-h-20 resize-y" maxLength={500} onChange={(event) => setReasons((current) => ({ ...current, [provider._id]: event.target.value }))} placeholder="Share a reason with the applicant" value={reasons[provider._id] || ''} />
                      </label>
                      <div className="mt-4 flex shrink-0 gap-2 sm:mt-0">
                        <button className="inline-flex items-center gap-2 rounded-xl border border-[var(--sky-300)] px-4 py-2.5 text-sm font-semibold text-[#945349] hover:bg-[var(--surface-error)] disabled:opacity-50" disabled={busyProvider === provider._id} onClick={() => review(provider, 'reject')} type="button"><X aria-hidden="true" size={15} /> Reject</button>
                        <button className="inline-flex items-center gap-2 rounded-xl bg-[var(--royal-800)] px-4 py-2.5 text-sm font-semibold text-on-brand hover:bg-[var(--navy-950)] disabled:opacity-50" disabled={busyProvider === provider._id} onClick={() => review(provider, 'approve')} type="button"><Check aria-hidden="true" size={15} /> Approve</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState description="New provider applications will appear here for review." title="No pending provider applications" action={<span className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--slate-500)]"><BadgeCheck aria-hidden="true" size={14} /> Verified providers can submit quotations.</span>} />
            )}
          </section>
          <p className="mt-6 text-xs text-[var(--slate-400)]">All figures shown are current database counts. No sample activity is included.</p>
        </>
      )}
    </div>
  )
}
