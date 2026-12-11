import { ArrowRight, CheckCircle2, Clock3, FileText, Plus, Wrench } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MetricCard from '../components/MetricCard'
import RepairCard from '../components/RepairCard'
import SectionHeading from '../components/SectionHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'
import ProviderRating from '../components/ProviderRating'

const activeStatuses = new Set(['REPORTED', 'QUOTED', 'ACCEPTED', 'REPAIRING', 'READY'])

export default function CustomerDashboard() {
  const { user } = useAuth()
  const [repairs, setRepairs] = useState([])
  const [pendingQuotes, setPendingQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/repairs')
      const requests = data.repairs
      const quoteResults = await Promise.all(
        requests
          .filter((repair) => repair.status === 'QUOTED')
          .map(async (repair) => {
            const result = await api.get(`/repairs/${repair._id}/quotations`)
            return result.data.quotations
              .filter((quotation) => quotation.status === 'OPEN')
              .map((quotation) => ({ ...quotation, repair }))
          }),
      )
      setRepairs(requests)
      setPendingQuotes(quoteResults.flat())
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const activeRepairs = useMemo(() => repairs.filter((repair) => activeStatuses.has(repair.status)), [repairs])
  const completedRepairs = useMemo(() => repairs.filter((repair) => repair.status === 'COLLECTED'), [repairs])

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)]">Your repair space</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-2 text-sm text-[var(--slate-600)]">Your devices, updates, and repair choices in one place.</p>
        </div>
        <Link className="inline-flex items-center gap-2 rounded-xl bg-[var(--royal-800)] px-4 py-3 text-sm font-semibold text-on-brand transition hover:bg-[var(--navy-950)]" to="/customer/repairs/new">
          <Plus aria-hidden="true" size={17} /> Create repair request
        </Link>
      </div>

      {error && <div className="mb-6"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? (
        <LoadingState label="Loading your repairs…" />
      ) : (
        <>
          <section aria-label="Repair summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard detail="Requests in progress or awaiting a quote" icon={Wrench} label="Active repairs" value={activeRepairs.length} />
            <MetricCard detail="Quotes ready for your review" icon={FileText} label="Pending quotations" value={pendingQuotes.length} />
            <MetricCard detail="Repairs you've confirmed collecting" icon={CheckCircle2} label="Completed repairs" value={completedRepairs.length} />
            <MetricCard detail="All requests created from your account" icon={Clock3} label="Total requests" value={repairs.length} />
          </section>

          <section className="mt-10">
            <SectionHeading
              action={<Link className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-700)]" to="/customer/history">View history <ArrowRight aria-hidden="true" size={15} /></Link>}
              description="Follow each request from report to collection."
              title="Your repairs"
            />
            {activeRepairs.length ? (
              <div className="grid gap-4 xl:grid-cols-2">
                {activeRepairs.map((repair) => (
                  <RepairCard key={repair._id} repair={repair} to={`/customer/repairs/${repair._id}`} />
                ))}
              </div>
            ) : (
              <EmptyState
                action={<Link className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--royal-800)] px-4 py-2.5 text-sm font-semibold text-on-brand" to="/customer/repairs/new">Create a request <ArrowRight aria-hidden="true" size={15} /></Link>}
                description="When you report a device issue, its status and updates will appear here."
                title="No active repair requests yet"
              />
            )}
          </section>

          <section className="mt-10">
            <SectionHeading description="Review provider pricing, timing, and warranty details." title="Quotes to compare" />
            {pendingQuotes.length ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pendingQuotes.map((quotation) => (
                  <article className="rounded-2xl border border-[var(--slate-200)] surface-card p-5" key={quotation._id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-[var(--slate-500)]">{quotation.repair.title || `${quotation.repair.brand} ${quotation.repair.model}`}</p>
                        <h3 className="mt-1 font-semibold text-[var(--royal-800)]">{quotation.provider?.businessName || 'Local repair provider'}</h3>
                        <div className="mt-2"><ProviderRating rating={quotation.provider?.rating} /></div>
                      </div>
                      <span className="text-lg font-semibold text-[var(--royal-800)]">{Number(quotation.estimatedCost).toLocaleString()}</span>
                    </div>
                    <p className="mt-3 text-sm text-[var(--slate-600)]">{quotation.estimatedCompletionDays} days · {quotation.warrantyDays} warranty days</p>
                    <Link className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-700)]" to={`/customer/repairs/${quotation.repair._id}`}>
                      Compare quote <ArrowRight aria-hidden="true" size={15} />
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState description="Quotes will appear when verified local providers respond to your requests." title="No quotations waiting" />
            )}
          </section>

          {completedRepairs.length > 0 && (
            <section className="mt-10">
              <SectionHeading action={<Link className="text-sm font-semibold text-[var(--royal-700)]" to="/customer/history">All history <ArrowRight aria-hidden="true" className="inline" size={15} /></Link>} title="Recently completed" />
              <div className="grid gap-4 xl:grid-cols-2">
                {completedRepairs.slice(0, 2).map((repair) => (
                  <RepairCard key={repair._id} repair={repair} to={`/customer/repairs/${repair._id}`} action="View history" />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
