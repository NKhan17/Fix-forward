import { ArrowRight, MapPin } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RepairCard from '../components/RepairCard'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function ProviderOpenPage() {
  const { user } = useAuth()
  const [repairs, setRepairs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    if (user?.provider?.verificationStatus !== 'verified') {
      setRepairs([])
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/repairs/open')
      setRepairs(data.repairs)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [user?.provider?.verificationStatus])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-[var(--slate-600)]">Matched to your categories and service areas</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Open repair requests</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[var(--slate-600)]"><MapPin aria-hidden="true" size={15} /> Relevant local opportunities, not a public directory.</p>
      </div>
      {user?.provider?.verificationStatus !== 'verified' && (
        <p className="mb-5 rounded-xl border border-[#eadfbd] surface-accent px-4 py-3 text-sm text-[#78653a]">
          Your provider application is {user?.provider?.verificationStatus || 'not available'}. You must be verified to view open requests and submit quotations.
        </p>
      )}
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {loading ? <LoadingState label="Finding matching requests…" /> : repairs.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {repairs.map((repair) => <RepairCard key={repair._id} repair={repair} to={`/provider/requests/${repair._id}`} action="Review and quote" />)}
        </div>
      ) : (
        <EmptyState description="When customers report devices in your service categories and areas, matching requests will be listed here." title="No matching open requests" action={<Link className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[var(--royal-700)]" to="/provider">Back to overview <ArrowRight aria-hidden="true" size={15} /></Link>} />
      )}
    </div>
  )
}
