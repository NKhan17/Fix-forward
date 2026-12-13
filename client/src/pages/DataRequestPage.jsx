import { Check, FileQuestion } from 'lucide-react'
import { useState } from 'react'
import { ErrorState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

export default function DataRequestPage() {
  const [requestType, setRequestType] = useState('access')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await api.post('/data-requests', { requestType, details })
      setNotice('Your request was submitted for owner/admin review.')
      setDetails('')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7">
        <p className="text-sm font-medium text-[var(--slate-600)]">Privacy and account requests</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Data request</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">Request access to, correction of, or deletion of your personal data. Deletion is reviewed because repair history and security records may require legitimate retention.</p>
      </div>
      {error && <div className="mb-5"><ErrorState message={error} /></div>}
      {notice && <p className="mb-5 flex items-center gap-2 rounded-xl border border-[var(--success-300)] bg-[var(--surface-success)] px-4 py-3 text-sm text-[var(--success-700)]" role="status"><Check aria-hidden="true" size={16} />{notice}</p>}
      <form className="rounded-3xl border border-[var(--slate-200)] surface-card p-5 sm:p-8" onSubmit={submit}>
        <span className="grid size-12 place-items-center rounded-2xl surface-soft text-[var(--royal-700)]"><FileQuestion aria-hidden="true" size={22} /></span>
        <label className="mt-6 block text-sm font-medium text-[var(--slate-800)]">Request type
          <select className="form-input" onChange={(event) => setRequestType(event.target.value)} value={requestType}>
            <option value="access">Access my personal information</option>
            <option value="correction">Correct my personal information</option>
            <option value="deletion">Delete or anonymize my personal information</option>
          </select>
        </label>
        <label className="mt-5 block text-sm font-medium text-[var(--slate-800)]">Details <span className="font-normal text-[var(--slate-500)]">(optional)</span>
          <textarea className="form-input min-h-32 resize-y" maxLength={2000} onChange={(event) => setDetails(event.target.value)} placeholder="Describe the information or correction requested." value={details} />
        </label>
        <button className="mt-5 rounded-xl bg-[var(--royal-800)] px-5 py-3 text-sm font-semibold text-on-brand hover:bg-[var(--navy-950)] disabled:opacity-60" disabled={submitting} type="submit">{submitting ? 'Submitting…' : 'Submit data request'}</button>
      </form>
    </div>
  )
}
