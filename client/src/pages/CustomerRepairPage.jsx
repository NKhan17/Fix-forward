import { ArrowLeft, Check, ChevronDown, Image as ImageIcon, Pencil, ShieldCheck, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RepairTimeline from '../components/RepairTimeline'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

const issueCategories = ['screen', 'battery', 'charging', 'keyboard', 'camera', 'software', 'performance', 'water_damage', 'other']

function EditRequest({ repair, onSave, onCancel, saving }) {
  const [values, setValues] = useState({
    title: repair.title || '',
    brand: repair.brand,
    model: repair.model,
    issueCategory: repair.issueCategory,
    description: repair.description,
  })

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  return (
    <form className="mt-4 space-y-4 rounded-2xl bg-[#f7f9f6] p-4" onSubmit={(event) => { event.preventDefault(); onSave(values) }}>
      <label className="block text-sm font-medium text-[#405247]">Issue title<input className="form-input" maxLength={120} onChange={(event) => update('title', event.target.value)} required value={values.title} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-[#405247]">Brand<input className="form-input" onChange={(event) => update('brand', event.target.value)} required value={values.brand} /></label>
        <label className="block text-sm font-medium text-[#405247]">Model<input className="form-input" onChange={(event) => update('model', event.target.value)} required value={values.model} /></label>
      </div>
      <label className="block text-sm font-medium text-[#405247]">Issue category<select className="form-input" onChange={(event) => update('issueCategory', event.target.value)} value={values.issueCategory}>{issueCategories.map((category) => <option key={category} value={category}>{category.replaceAll('_', ' ')}</option>)}</select></label>
      <label className="block text-sm font-medium text-[#405247]">Description<textarea className="form-input min-h-28 resize-y" maxLength={2000} minLength={10} onChange={(event) => update('description', event.target.value)} required value={values.description} /></label>
      <div className="flex justify-end gap-2">
        <button className="rounded-lg px-4 py-2 text-sm font-semibold text-[#69776d]" onClick={onCancel} type="button">Cancel</button>
        <button className="rounded-lg bg-[#205b45] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  )
}

export default function CustomerRepairPage() {
  const { repairRequestId } = useParams()
  const [repair, setRepair] = useState(null)
  const [updates, setUpdates] = useState([])
  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [detailResponse, quotationResponse] = await Promise.all([
        api.get(`/repairs/${repairRequestId}`),
        api.get(`/repairs/${repairRequestId}/quotations`),
      ])
      setRepair(detailResponse.data.repair)
      setUpdates(detailResponse.data.updates)
      setQuotations(quotationResponse.data.quotations)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [repairRequestId])

  useEffect(() => {
    load()
  }, [load])

  async function saveChanges(values) {
    setSaving(true)
    setError('')
    try {
      await api.patch(`/repairs/${repairRequestId}`, values)
      setEditing(false)
      setNotice('Repair request updated.')
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function performAction(action, successMessage) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(successMessage)
      await load()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading repair details…" />
  if (error && !repair) return <ErrorState message={error} onRetry={load} />
  if (!repair) return null

  const canCancel = ['REPORTED', 'QUOTED'].includes(repair.status)
  const canAccept = repair.status === 'QUOTED'

  return (
    <div className="mx-auto max-w-5xl">
      <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#68786c] hover:text-[#205b45]" to="/customer">
        <ArrowLeft aria-hidden="true" size={16} /> Back to repairs
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium capitalize text-[#63806a]">{repair.deviceCategory}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#24382c]">{repair.title || `${repair.brand} ${repair.model}`}</h1>
          <p className="mt-2 text-sm text-[#78857b]">{repair.brand} {repair.model} · {repair.issueCategory.replaceAll('_', ' ')} · {repair.location.city}, {repair.location.region}</p>
        </div>
        <StatusBadge status={repair.status} />
      </div>

      {error && <div className="mt-5"><ErrorState message={error} /></div>}
      {notice && <p className="mt-5 rounded-xl border border-[#cfe2d1] bg-[#f0f7ef] px-4 py-3 text-sm text-[#326343]" role="status">{notice}</p>}

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-[#304638]">Issue details</h2>
              {repair.status === 'REPORTED' && (
                <button className="inline-flex items-center gap-2 text-sm font-semibold text-[#2f6b49]" onClick={() => setEditing((current) => !current)} type="button">
                  {editing ? <X aria-hidden="true" size={16} /> : <Pencil aria-hidden="true" size={15} />}
                  {editing ? 'Close editor' : 'Edit'}
                </button>
              )}
            </div>
            {editing ? (
              <EditRequest repair={repair} onCancel={() => setEditing(false)} onSave={saveChanges} saving={saving} />
            ) : (
              <>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#657369]">{repair.description}</p>
                <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                  <p><span className="text-[#87938a]">Location</span><br /><span className="font-medium text-[#405247]">{repair.location.city}, {repair.location.region}, {repair.location.country}</span></p>
                  <p><span className="text-[#87938a]">Submitted</span><br /><span className="font-medium text-[#405247]">{new Date(repair.createdAt).toLocaleDateString()}</span></p>
                </div>
              </>
            )}
            {repair.images?.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#405247]"><ImageIcon aria-hidden="true" size={16} /> Device photos</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {repair.images.map((image) => <a className="overflow-hidden rounded-xl border border-[#e4eae2]" href={image} key={image} rel="noreferrer" target="_blank"><img alt={`${repair.brand} ${repair.model}`} className="h-32 w-full object-cover transition hover:scale-[1.03]" src={image} /></a>)}
                </div>
              </div>
            )}
            {(canCancel || repair.status === 'READY') && (
              <div className="mt-6 flex flex-wrap gap-3 border-t border-[#edf0eb] pt-5">
                {repair.status === 'READY' && (
                  <button className="inline-flex items-center gap-2 rounded-xl bg-[#205b45] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} onClick={() => performAction(() => api.post(`/repairs/${repairRequestId}/collection`, {}), 'Collection confirmed. Thank you for repairing with FixForward.')} type="button">
                    <Check aria-hidden="true" size={16} /> {saving ? 'Confirming…' : 'Confirm collection'}
                  </button>
                )}
                {canCancel && (
                  <button className="rounded-xl border border-[#eadbd7] px-4 py-2.5 text-sm font-semibold text-[#9a574c] hover:bg-[#fff8f6] disabled:opacity-60" disabled={saving} onClick={() => { if (window.confirm('Cancel this repair request? Open quotations will be closed.')) performAction(() => api.post(`/repairs/${repairRequestId}/cancel`, {}), 'Repair request cancelled.') }} type="button">
                    Cancel request
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#304638]">Provider quotations</h2>
                <p className="mt-1 text-sm text-[#7b887e]">Compare price, time, diagnosis, and warranty.</p>
              </div>
              <ChevronDown aria-hidden="true" className="text-[#849087]" size={18} />
            </div>
            {quotations.length ? (
              <div className="mt-5 space-y-4">
                {quotations.map((quotation) => (
                  <article className={`rounded-2xl border p-4 sm:p-5 ${quotation.status === 'ACCEPTED' ? 'border-[#a8c9ae] bg-[#f4faf3]' : 'border-[#e7ece5] bg-[#fdfefd]'}`} key={quotation._id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#304638]">{quotation.provider?.businessName || 'Repair provider'}</h3>
                        {quotation.provider?.description && <p className="mt-1 text-sm text-[#78857b]">{quotation.provider.description}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {quotation.status !== 'OPEN' && <StatusBadge status={quotation.status} />}
                        {quotation.status === 'ACCEPTED' && <ShieldCheck aria-label="Accepted quotation" className="text-[#398052]" size={18} />}
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-white px-3 py-3"><p className="text-xs text-[#87938a]">Quoted price</p><p className="mt-1 font-semibold text-[#2c6041]">{Number(quotation.estimatedCost).toLocaleString()}</p></div>
                      <div className="rounded-xl bg-white px-3 py-3"><p className="text-xs text-[#87938a]">Estimated time</p><p className="mt-1 font-semibold text-[#405247]">{quotation.estimatedCompletionDays} days</p></div>
                      <div className="rounded-xl bg-white px-3 py-3"><p className="text-xs text-[#87938a]">Warranty</p><p className="mt-1 font-semibold text-[#405247]">{quotation.warrantyDays} days</p></div>
                    </div>
                    <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                      <p className="leading-6 text-[#68766c]"><span className="font-semibold text-[#405247]">Diagnosis</span><br />{quotation.diagnosis}</p>
                      <p className="leading-6 text-[#68766c]"><span className="font-semibold text-[#405247]">Proposed solution</span><br />{quotation.proposedSolution}</p>
                    </div>
                    {canAccept && quotation.status === 'OPEN' && (
                      <button className="mt-5 rounded-xl bg-[#205b45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174b38] disabled:opacity-60" disabled={saving} onClick={() => { if (window.confirm(`Accept the quotation from ${quotation.provider?.businessName || 'this provider'}? Other quotations will close.`)) performAction(() => api.post(`/repairs/${repairRequestId}/quotations/${quotation._id}/accept`), 'Quotation accepted. Your repair is ready to track.') }} type="button">
                        {saving ? 'Processing…' : 'Accept this quotation'}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-5"><EmptyState description="Quotes from verified providers will appear here when available." title="No quotations yet" /></div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-[#304638]">Repair progress</h2>
            <p className="mt-1 text-sm text-[#7b887e]">Updates from your repair journey.</p>
            <div className="mt-6"><RepairTimeline status={repair.status} updates={updates} /></div>
          </section>
          {repair.selectedProvider && (
            <section className="rounded-2xl border border-[#dce9dc] bg-[#f0f6ee] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#60806a]">Selected repair partner</p>
              <h2 className="mt-2 font-semibold text-[#304638]">{repair.selectedProvider.businessName}</h2>
              {repair.selectedProvider.description && <p className="mt-2 text-sm leading-6 text-[#718076]">{repair.selectedProvider.description}</p>}
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
