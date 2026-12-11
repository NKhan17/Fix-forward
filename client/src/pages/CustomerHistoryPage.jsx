import { ArrowUpRight, History, Star } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RepairCard from '../components/RepairCard'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function CustomerHistoryPage() {
  const [repairs, setRepairs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/repairs/history')
      setRepairs(data.repairs)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-[var(--slate-600)]">Your repair journey</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Repair history</h1>
        <p className="mt-2 text-sm text-[var(--slate-600)]">A record of requests and their progress.</p>
      </div>
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? <LoadingState label="Loading your repair history…" /> : repairs.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {repairs.map((repair) => (
            <div key={repair._id}>
              <RepairCard repair={repair} to={`/customer/repairs/${repair._id}`} action="View timeline" />
              {repair.status === 'COLLECTED' && repair.selectedProvider && (
                <Link className="mx-2 mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--royal-700)]" to={`/customer/repairs/${repair._id}`}>
                  {repair.review ? (
                    <>
                      <Star aria-hidden="true" className="fill-[#d4a638] text-[#d4a638]" size={15} />
                      You rated {repair.review.rating}/5 · view your review
                    </>
                  ) : (
                    <>
                      <Star aria-hidden="true" size={15} />
                      Rate your provider
                    </>
                  )}
                </Link>
              )}
              {repair.updates?.length > 0 && (
                <p className="mx-2 mt-2 inline-flex items-center gap-1 text-xs text-[var(--slate-500)]">
                  <History aria-hidden="true" size={13} /> {repair.updates.length} status updates · last {new Date(repair.updates[repair.updates.length - 1].createdAt).toLocaleDateString()}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          action={<Link className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--royal-700)]" to="/customer/repairs/new">Create your first request <ArrowUpRight aria-hidden="true" size={15} /></Link>}
          description="Requests and their status history will stay available here."
          title="Your history is waiting"
        />
      )}
    </div>
  )
}
