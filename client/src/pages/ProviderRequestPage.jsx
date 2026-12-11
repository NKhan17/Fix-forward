import { ArrowLeft, MapPin } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorState, LoadingState } from '../components/StateViews'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function ProviderRequestPage() {
  const { repairRequestId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [repair, setRepair] = useState(null)
  const [values, setValues] = useState({ estimatedCost: '', estimatedCompletionDays: '', diagnosis: '', proposedSolution: '', warrantyDays: '0' })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    if (user?.provider?.verificationStatus !== 'verified') {
      setRepair(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/repairs/open')
      setRepair(data.repairs.find((item) => item._id === repairRequestId) || null)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [repairRequestId, user?.provider?.verificationStatus])

  useEffect(() => { load() }, [load])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await api.post(`/repairs/${repairRequestId}/quotations`, {
        estimatedCost: Number(values.estimatedCost),
        estimatedCompletionDays: Number(values.estimatedCompletionDays),
        diagnosis: values.diagnosis,
        proposedSolution: values.proposedSolution,
        warrantyDays: Number(values.warrantyDays),
      })
      navigate('/provider')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading repair request…" />
  if (error && !repair) return <ErrorState message={error} onRetry={load} />
  if (!repair) return (
    <div>
      <Link className="inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-600)]" to="/provider/open"><ArrowLeft aria-hidden="true" size={16} /> Back to open requests</Link>
      <div className="mt-6 rounded-2xl border border-[#eadfbd] surface-accent p-5 text-sm leading-6 text-[#78653a]">This request is no longer open or is outside your verified service profile.</div>
    </div>
  )

  const canQuote = user?.provider?.verificationStatus === 'verified'

  return (
    <div className="mx-auto max-w-5xl">
      <Link className="inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-600)] hover:text-[var(--royal-800)]" to="/provider/open"><ArrowLeft aria-hidden="true" size={16} /> Back to open requests</Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)] capitalize">{repair.deviceCategory}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">{repair.title || `${repair.brand} ${repair.model}`}</h1>
          <p className="mt-2 text-sm text-[var(--slate-600)]">{repair.brand} {repair.model} · {repair.issueCategory.replaceAll('_', ' ')}</p>
        </div>
        <StatusBadge status={repair.status} />
      </div>

      {error && <div className="mt-5"><ErrorState message={error} /></div>}
      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <section className="rounded-2xl border border-[var(--slate-200)] surface-card p-5 sm:p-6">
          <h2 className="font-semibold text-[var(--royal-800)]">Customer’s repair request</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[var(--slate-600)]">{repair.description}</p>
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--slate-600)]"><MapPin aria-hidden="true" size={16} />{repair.location.city}, {repair.location.region}, {repair.location.country}</p>
          {repair.images?.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {repair.images.map((image) => <a className="overflow-hidden rounded-xl border border-[var(--slate-200)]" href={image} key={image} rel="noreferrer" target="_blank"><img alt={`${repair.brand} ${repair.model}`} className="h-32 w-full object-cover" src={image} /></a>)}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--slate-200)] surface-card p-5 sm:p-6">
          <h2 className="font-semibold text-[var(--royal-800)]">Prepare a quotation</h2>
          {!canQuote ? (
            <p className="mt-4 rounded-xl border border-[#eadfbd] surface-accent p-4 text-sm leading-6 text-[#78653a]">Your provider profile is pending verification. Quotations are available after administrator approval.</p>
          ) : (
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block text-sm font-medium text-[var(--slate-800)]">Estimated cost
                <input className="form-input" min="0.01" onChange={(event) => update('estimatedCost', event.target.value)} required step="0.01" type="number" value={values.estimatedCost} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-[var(--slate-800)]">Completion days
                  <input className="form-input" max="365" min="1" onChange={(event) => update('estimatedCompletionDays', event.target.value)} required type="number" value={values.estimatedCompletionDays} />
                </label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">Warranty days
                  <input className="form-input" max="3650" min="0" onChange={(event) => update('warrantyDays', event.target.value)} type="number" value={values.warrantyDays} />
                </label>
              </div>
              <label className="block text-sm font-medium text-[var(--slate-800)]">Diagnosis
                <textarea className="form-input min-h-24 resize-y" maxLength={1000} minLength={5} onChange={(event) => update('diagnosis', event.target.value)} required value={values.diagnosis} />
              </label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">Proposed solution
                <textarea className="form-input min-h-24 resize-y" maxLength={2000} minLength={5} onChange={(event) => update('proposedSolution', event.target.value)} required value={values.proposedSolution} />
              </label>
              <p className="text-xs leading-5 text-[var(--slate-500)]">The API currently stores a numeric amount without a currency code. Confirm the currency with the customer before quoting.</p>
              <button className="w-full rounded-xl bg-[var(--royal-800)] px-4 py-3 text-sm font-semibold text-on-brand transition hover:bg-[var(--navy-950)] disabled:opacity-60" disabled={submitting} type="submit">{submitting ? 'Submitting quotation…' : 'Submit quotation'}</button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
