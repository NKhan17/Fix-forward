import { CheckCircle2, LoaderCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import RepairTimeline from '../components/RepairTimeline'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function ProviderJobsPage() {
  const [repairs, setRepairs] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/repairs/assigned')
      setRepairs(data.repairs)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function advance(repair, status) {
    setUpdating(repair._id)
    setError('')
    try {
      await api.patch(`/repairs/${repair._id}/status`, {
        status,
        note: status === 'REPAIRING' ? 'Repair work started.' : 'Repair completed and ready for collection.',
      })
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUpdating('')
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-[#63806a]">Jobs selected by customers</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#24382c]">Assigned repairs</h1>
        <p className="mt-2 text-sm text-[#78857b]">Update progress as work moves through the repair lifecycle.</p>
      </div>
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? <LoadingState label="Loading assigned repairs…" /> : repairs.length ? (
        <div className="space-y-5">
          {repairs.map((repair) => (
            <article className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-6" key={repair._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#849087]">{repair.deviceCategory}</p>
                  <h2 className="mt-1 text-lg font-semibold text-[#2c4033]">{repair.title || `${repair.brand} ${repair.model}`}</h2>
                  <p className="mt-1 text-sm text-[#78857b]">{repair.brand} {repair.model} · {repair.location.city}, {repair.location.region}</p>
                </div>
                <StatusBadge status={repair.status} />
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
                <div className="rounded-xl bg-[#f7f9f6] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#758279]">Accepted quotation</h3>
                  <p className="mt-2 text-lg font-semibold text-[#2e6042]">{Number(repair.acceptedQuotation?.estimatedCost).toLocaleString()}</p>
                  <p className="mt-1 text-sm text-[#718076]">{repair.acceptedQuotation?.estimatedCompletionDays} days · {repair.acceptedQuotation?.warrantyDays} warranty days</p>
                  <p className="mt-3 text-sm leading-6 text-[#68766c]">{repair.acceptedQuotation?.proposedSolution}</p>
                  <p className="mt-3 text-xs leading-5 text-[#8a968c]">The current API does not associate an amount with a currency code.</p>
                </div>
                <div>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#758279]">Progress timeline</h3>
                  <RepairTimeline status={repair.status} updates={repair.updates} />
                  {repair.status === 'ACCEPTED' && (
                    <button className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#205b45] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={updating === repair._id} onClick={() => advance(repair, 'REPAIRING')} type="button">
                      {updating === repair._id ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <CheckCircle2 aria-hidden="true" size={16} />} Start repair
                    </button>
                  )}
                  {repair.status === 'REPAIRING' && (
                    <button className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#205b45] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={updating === repair._id} onClick={() => advance(repair, 'READY')} type="button">
                      {updating === repair._id ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <CheckCircle2 aria-hidden="true" size={16} />} Mark ready for collection
                    </button>
                  )}
                  {repair.status === 'READY' && <p className="mt-4 rounded-xl bg-[#f0f7ef] px-4 py-3 text-sm text-[#326343]">Waiting for the customer to confirm collection.</p>}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState description="Jobs appear here after a customer accepts one of your quotations." title="No assigned repairs" />
      )}
    </div>
  )
}
