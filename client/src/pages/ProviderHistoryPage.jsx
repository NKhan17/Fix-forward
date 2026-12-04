import { CheckCircle2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import RepairCard from '../components/RepairCard'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function ProviderHistoryPage() {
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
        <p className="text-sm font-medium text-[#63806a]">Completed work</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#24382c]">Repair history</h1>
        <p className="mt-2 text-sm text-[#78857b]">Jobs collected by customers from your business.</p>
      </div>
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? <LoadingState label="Loading completed repairs…" /> : repairs.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {repairs.map((repair) => (
            <div key={repair._id}>
              <RepairCard repair={repair} />
              <p className="mx-2 mt-2 inline-flex items-center gap-1.5 text-xs text-[#728076]"><CheckCircle2 aria-hidden="true" className="text-[#4d835d]" size={14} /> Collected · {new Date(repair.updatedAt).toLocaleDateString()}</p>
              {repair.customer?.name && <p className="mx-2 mt-1 text-xs text-[#849087]">Customer: {repair.customer.name}</p>}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState description="Repairs you manage will be recorded here after customers confirm collection." title="No completed jobs yet" />
      )}
    </div>
  )
}
