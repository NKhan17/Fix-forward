import { ArrowRight, BadgeCheck, BriefcaseBusiness, ClipboardList, Clock3, FileText } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import MetricCard from '../components/MetricCard'
import RepairCard from '../components/RepairCard'
import SectionHeading from '../components/SectionHeading'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function ProviderDashboard() {
  const { user } = useAuth()
  const provider = user?.provider
  const [openRepairs, setOpenRepairs] = useState([])
  const [assigned, setAssigned] = useState([])
  const [quotations, setQuotations] = useState([])
  const [completed, setCompleted] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [assignedResult, quoteResult, historyResult, openResult] = await Promise.all([
        api.get('/repairs/assigned'),
        api.get('/repairs/my-quotations'),
        api.get('/repairs/history'),
        provider?.verificationStatus === 'verified' ? api.get('/repairs/open') : Promise.resolve({ data: { repairs: [] } }),
      ])
      setAssigned(assignedResult.data.repairs)
      setQuotations(quoteResult.data.quotations)
      setCompleted(historyResult.data.repairs)
      setOpenRepairs(openResult.data.repairs)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [provider])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)]">Repair partner workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-2 text-sm text-[var(--slate-600)]">Requests and repair work matched to your business.</p>
        </div>
        {provider && <StatusBadge status={provider.verificationStatus.toUpperCase()} />}
      </div>

      {provider && (
        <section className="mb-7 rounded-2xl border border-[var(--sky-300)] surface-card p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl surface-soft text-[var(--royal-700)]"><BriefcaseBusiness aria-hidden="true" size={22} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-[var(--royal-800)]">{provider.businessName}</h2>
              <p className="mt-1 text-sm text-[var(--slate-600)]">{provider.description || 'Business profile'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {provider.serviceCategories?.map((category) => <span className="rounded-full surface-soft px-3 py-1 text-xs font-medium capitalize text-[var(--slate-700)]" key={category}>{category}</span>)}
                {provider.serviceAreas?.map((area) => <span className="rounded-full surface-soft px-3 py-1 text-xs font-medium text-[var(--royal-800)]" key={area}>{area}</span>)}
              </div>
            </div>
            {provider.verificationStatus === 'verified' && <BadgeCheck aria-label="Verified provider" className="shrink-0 text-[#3d8055]" size={22} />}
          </div>
          {provider.verificationStatus === 'pending' && (
            <p className="mt-5 rounded-xl border border-[#eadfbd] surface-accent px-4 py-3 text-sm leading-6 text-[#78653a]">
              Your business is awaiting administrator verification. You can review your profile, but open requests and quotations become available after approval.
            </p>
          )}
          {provider.verificationStatus === 'rejected' && (
            <p className="mt-5 rounded-xl border border-[var(--sky-300)] surface-error px-4 py-3 text-sm leading-6 text-[#914f48]">
              This provider application was not approved. Contact platform support if you believe this is an error.
              {provider.verificationReason && <span className="mt-1 block">Reason: {provider.verificationReason}</span>}
            </p>
          )}
        </section>
      )}

      {error && <div className="mb-6"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? <LoadingState label="Loading your repair workspace…" /> : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard detail="Requests in your categories and areas" icon={ClipboardList} label="Open requests" value={openRepairs.length} />
            <MetricCard detail="Quotes you've submitted" icon={FileText} label="Submitted quotations" value={quotations.length} />
            <MetricCard detail="Accepted, repairing, or ready for collection" icon={BriefcaseBusiness} label="Active jobs" value={assigned.length} />
            <MetricCard detail="Collected jobs assigned to your business" icon={Clock3} label="Completed jobs" value={completed.length} />
          </section>

          <section className="mt-10">
            <SectionHeading action={<Link className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-700)]" to="/provider/open">Browse requests <ArrowRight aria-hidden="true" size={15} /></Link>} description="Recent requests matched to your service profile." title="Open repair requests" />
            {openRepairs.length ? (
              <div className="grid gap-4 xl:grid-cols-2">{openRepairs.slice(0, 4).map((repair) => <RepairCard key={repair._id} repair={repair} to={`/provider/requests/${repair._id}`} action="Review request" />)}</div>
            ) : (
              <EmptyState description={provider?.verificationStatus === 'verified' ? 'Matching requests will appear when customers in your service areas need help.' : 'Your request feed will be available after provider verification.'} title="No open requests to show" />
            )}
          </section>

          <section className="mt-10">
            <SectionHeading action={<Link className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-700)]" to="/provider/jobs">View assigned jobs <ArrowRight aria-hidden="true" size={15} /></Link>} title="Active repairs" />
            {assigned.length ? <div className="grid gap-4 xl:grid-cols-2">{assigned.slice(0, 4).map((repair) => <RepairCard key={repair._id} repair={repair} to="/provider/jobs" action="Manage repair" />)}</div> : <EmptyState description="Accepted jobs and their progress will appear here." title="No active jobs" />}
          </section>

          <section className="mt-10">
            <SectionHeading description="Keep track of your submitted quotes and their current status." title="Your submitted quotations" />
            {quotations.length ? (
              <div className="grid gap-4 xl:grid-cols-2">
                {quotations.slice(0, 6).map((quotation) => (
                  <article className="rounded-2xl border border-[var(--slate-200)] surface-card p-5" key={quotation._id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium capitalize text-[var(--slate-500)]">{quotation.repairRequest?.deviceCategory}</p>
                        <h3 className="mt-1 font-semibold text-[var(--royal-800)]">{quotation.repairRequest?.title || `${quotation.repairRequest?.brand || ''} ${quotation.repairRequest?.model || ''}`}</h3>
                        <p className="mt-1 text-sm text-[var(--slate-500)]">{quotation.repairRequest?.location?.city}</p>
                      </div>
                      <StatusBadge status={quotation.status} />
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--slate-200)] pt-4 text-sm">
                      <span className="font-semibold text-[var(--royal-800)]">{Number(quotation.estimatedCost).toLocaleString()}</span>
                      <span className="text-[var(--slate-600)]">{quotation.estimatedCompletionDays} days · {quotation.warrantyDays} warranty days</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : <EmptyState description="Quotes you submit will be listed here with their current status." title="No quotations submitted" />}
          </section>
        </>
      )}
    </div>
  )
}
