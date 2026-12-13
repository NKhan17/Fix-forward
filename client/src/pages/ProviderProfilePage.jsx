import { Building2, Check, LoaderCircle, MapPin, Plus, Save, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import ProviderRating from '../components/ProviderRating'
import StatusBadge from '../components/StatusBadge'
import { ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'
import { getCurrentAddress, getLocationErrorMessage } from '../utils/location'

const emptyAddress = {
  houseBuilding: '',
  streetArea: '',
  locality: '',
  city: '',
  state: '',
  pinCode: '',
  landmark: '',
}

const categories = [
  ['laptops', 'Laptops'],
  ['smartphones', 'Smartphones'],
]

export default function ProviderProfilePage() {
  const { refreshUser } = useAuth()
  const [values, setValues] = useState({
    ownerName: '',
    businessName: '',
    description: '',
    contactNumber: '',
    shopAddress: null,
    profileImage: '',
    serviceCategories: [],
    serviceAreas: [],
    cityWideCoverage: false,
    coverageCity: '',
    coveredPinCodes: [],
    verificationStatus: 'pending',
    rating: { average: null, count: 0 },
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [areaInput, setAreaInput] = useState('')
  const [pinInput, setPinInput] = useState('')
  const [locationStatus, setLocationStatus] = useState('idle')
  const [locationMessage, setLocationMessage] = useState('')
  const [locationAttribution, setLocationAttribution] = useState(null)
  const [pendingAddress, setPendingAddress] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/providers/profile')
      .then(({ data }) => {
        if (active) setValues(data.provider)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function updateAddress(field, value) {
    setValues((current) => ({
      ...current,
      shopAddress: { ...(current.shopAddress || emptyAddress), [field]: value },
    }))
  }

  function updatePendingAddress(field, value) {
    setPendingAddress((current) => ({ ...current, [field]: value }))
  }

  async function useCurrentLocation() {
    setLocationStatus('loading')
    setLocationMessage('')
    setLocationAttribution(null)
    setPendingAddress(null)
    setNotice('')
    try {
      const data = await getCurrentAddress(async (coordinates) => {
        const response = await api.post('/profile/reverse-geocode', coordinates)
        return response.data
      })
      setPendingAddress({
        houseBuilding: data.address.houseBuilding || '',
        streetArea: data.address.streetArea || '',
        locality: data.address.locality || '',
        city: data.address.city || '',
        state: data.address.state || '',
        pinCode: data.address.pinCode || '',
        landmark: data.address.landmark || '',
      })
      setLocationAttribution(data.attribution)
      setLocationStatus('success')
      setLocationMessage('Location found. Review and edit the detected address, then confirm it before it replaces your shop address.')
    } catch (locationError) {
      setLocationStatus('error')
      setLocationMessage(getLocationErrorMessage(locationError))
    }
  }

  function confirmDetectedAddress() {
    if (!pendingAddress) return
    setValues((current) => ({ ...current, shopAddress: { ...pendingAddress } }))
    setPendingAddress(null)
    setLocationStatus('success')
    setLocationMessage('Detected address copied to the shop address form. Review it and select Save provider profile to confirm.')
  }

  function toggleCategory(category) {
    setValues((current) => ({
      ...current,
      serviceCategories: current.serviceCategories.includes(category)
        ? current.serviceCategories.filter((item) => item !== category)
        : [...current.serviceCategories, category],
    }))
  }

  function addArea() {
    const value = areaInput.trim()
    if (!value || values.serviceAreas.includes(value)) return
    setValues((current) => ({ ...current, serviceAreas: [...current.serviceAreas, value] }))
    setAreaInput('')
  }

  function addPinCode() {
    const value = pinInput.trim()
    if (!value || values.coveredPinCodes.includes(value)) return
    setValues((current) => ({ ...current, coveredPinCodes: [...current.coveredPinCodes, value] }))
    setPinInput('')
  }

  async function uploadLogo(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setError('')
    setNotice('')
    const body = new FormData()
    body.append('image', file)
    try {
      const { data } = await api.post('/uploads/provider-logo', body)
      setValues((current) => ({ ...current, profileImage: data.image.url }))
      setNotice('Shop logo uploaded.')
      await refreshUser()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUploading(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { data } = await api.patch('/providers/profile', {
        ownerName: values.ownerName,
        businessName: values.businessName,
        description: values.description,
        contactNumber: values.contactNumber,
        shopAddress: values.shopAddress,
        serviceCategories: values.serviceCategories,
        serviceAreas: values.serviceAreas,
        cityWideCoverage: values.cityWideCoverage,
        coverageCity: values.coverageCity,
        coveredPinCodes: values.coveredPinCodes,
      })
      setValues(data.provider)
      await refreshUser()
      setNotice('Provider profile saved.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading provider profile…" />

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--slate-600)]">Business information</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Vendor profile</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">Manage the details customers see and the areas your business serves.</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={values.verificationStatus.toUpperCase()} />
          <ProviderRating rating={values.rating} />
        </div>
      </div>

      {error && <div className="mb-5"><ErrorState message={error} /></div>}
      {notice && <p className="mb-5 flex items-center gap-2 rounded-xl border border-[var(--success-300)] bg-[var(--surface-success)] px-4 py-3 text-sm text-[var(--success-700)]" role="status"><Check aria-hidden="true" size={16} />{notice}</p>}

      <form className="space-y-7 rounded-3xl border border-[var(--slate-200)] surface-card p-5 shadow-sm sm:p-8" onSubmit={submit}>
        <section>
          <h2 className="font-semibold text-[var(--royal-800)]">Business identity</h2>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl surface-soft text-[var(--royal-700)]">
              {values.profileImage
                ? <img alt={`${values.businessName || 'Provider'} logo`} className="size-full object-cover" src={values.profileImage} />
                : <Building2 aria-hidden="true" size={30} />}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--slate-200)] px-4 py-3 text-sm font-semibold text-[var(--royal-800)] hover:border-[var(--sky-600)]">
              {uploading ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Upload aria-hidden="true" size={16} />}
              {uploading ? 'Uploading…' : 'Upload shop logo'}
              <input accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={uploadLogo} type="file" />
            </label>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[var(--slate-800)]">Owner / contact person<input className="form-input" maxLength={80} minLength={2} onChange={(event) => update('ownerName', event.target.value)} required value={values.ownerName} /></label>
            <label className="block text-sm font-medium text-[var(--slate-800)]">Business / shop name<input className="form-input" maxLength={120} minLength={2} onChange={(event) => update('businessName', event.target.value)} required value={values.businessName} /></label>
            <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Business description<textarea className="form-input min-h-28 resize-y" maxLength={1000} onChange={(event) => update('description', event.target.value)} value={values.description} /></label>
            <label className="block text-sm font-medium text-[var(--slate-800)]">Business contact number<input className="form-input" maxLength={20} onChange={(event) => update('contactNumber', event.target.value)} placeholder="+91 ..." value={values.contactNumber} /></label>
          </div>
        </section>

        <section className="rounded-2xl surface-soft p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <MapPin aria-hidden="true" className="mt-0.5 text-[var(--royal-700)]" size={19} />
            <div className="min-w-[12rem] flex-1">
              <h2 className="font-semibold text-[var(--royal-800)]">Shop address</h2>
              <p className="mt-1 text-xs leading-5 text-[var(--slate-600)]">This is your business address. It is not used as a customer saved address.</p>
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--sky-500)] surface-card px-3 py-2.5 text-sm font-semibold text-[var(--royal-800)] hover:border-[var(--blue-700)] disabled:opacity-60"
              disabled={locationStatus === 'loading' || saving}
              onClick={useCurrentLocation}
              type="button"
            >
              {locationStatus === 'loading'
                ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                : <MapPin aria-hidden="true" size={16} />}
              {locationStatus === 'loading' ? 'Finding location…' : 'Use my current location'}
            </button>
          </div>
          {locationMessage && (
            <p
              className={`mt-4 rounded-xl px-4 py-3 text-sm leading-6 ${locationStatus === 'error' ? 'border border-[#ecd4ce] surface-error text-[#8a5148]' : 'border border-[var(--success-300)] bg-[var(--surface-success)] text-[var(--success-700)]'}`}
              role={locationStatus === 'error' ? 'alert' : 'status'}
            >
              {locationMessage}
              {locationAttribution && (
                <span className="mt-1 block text-xs text-[var(--slate-600)]">
                  Address data: <a className="font-medium underline" href={locationAttribution.url} rel="noreferrer" target="_blank">{locationAttribution.label}</a>
                </span>
              )}
            </p>
          )}
          <p className="mt-3 text-xs leading-5 text-[var(--slate-600)]">Location access happens only after you click. Coordinates are used for a one-time address lookup and are not stored. You must confirm the detected address before it replaces your shop address.</p>
          {pendingAddress && (
            <div className="mt-5 rounded-xl border border-[var(--sky-300)] surface-raised p-4">
              <h3 className="text-sm font-semibold text-[var(--royal-800)]">Detected shop address</h3>
              <p className="mt-1 text-xs leading-5 text-[var(--slate-600)]">Edit every field as needed. This draft does not change your saved shop address yet.</p>
              <fieldset className="mt-4 grid gap-4 sm:grid-cols-2" disabled={saving}>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">House / building<input className="form-input" maxLength={120} onChange={(event) => updatePendingAddress('houseBuilding', event.target.value)} required value={pendingAddress.houseBuilding} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Street / area<input className="form-input" maxLength={160} onChange={(event) => updatePendingAddress('streetArea', event.target.value)} required value={pendingAddress.streetArea} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">Locality<input className="form-input" maxLength={100} onChange={(event) => updatePendingAddress('locality', event.target.value)} value={pendingAddress.locality} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">City<input className="form-input" maxLength={100} onChange={(event) => updatePendingAddress('city', event.target.value)} required value={pendingAddress.city} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">State<input className="form-input" maxLength={100} onChange={(event) => updatePendingAddress('state', event.target.value)} required value={pendingAddress.state} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">PIN code<input className="form-input" maxLength={20} onChange={(event) => updatePendingAddress('pinCode', event.target.value)} required value={pendingAddress.pinCode} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Landmark<input className="form-input" maxLength={120} onChange={(event) => updatePendingAddress('landmark', event.target.value)} value={pendingAddress.landmark} /></label>
              </fieldset>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="rounded-xl bg-[var(--royal-800)] px-4 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
                  disabled={!pendingAddress.houseBuilding || !pendingAddress.streetArea || !pendingAddress.city || !pendingAddress.state || !pendingAddress.pinCode}
                  onClick={confirmDetectedAddress}
                  type="button"
                >
                  Use detected address
                </button>
                <button className="rounded-xl border border-[var(--slate-200)] px-4 py-2.5 text-sm font-semibold text-[var(--slate-700)]" onClick={() => setPendingAddress(null)} type="button">Keep existing address</button>
              </div>
            </div>
          )}
          {values.shopAddress ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">House / building<input className="form-input" maxLength={120} onChange={(event) => updateAddress('houseBuilding', event.target.value)} required value={values.shopAddress.houseBuilding} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Street / area<input className="form-input" maxLength={160} onChange={(event) => updateAddress('streetArea', event.target.value)} required value={values.shopAddress.streetArea} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">Locality<input className="form-input" maxLength={100} onChange={(event) => updateAddress('locality', event.target.value)} value={values.shopAddress.locality || ''} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">City<input className="form-input" maxLength={100} onChange={(event) => updateAddress('city', event.target.value)} required value={values.shopAddress.city} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">State<input className="form-input" maxLength={100} onChange={(event) => updateAddress('state', event.target.value)} required value={values.shopAddress.state} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">PIN code<input className="form-input" maxLength={20} onChange={(event) => updateAddress('pinCode', event.target.value)} required value={values.shopAddress.pinCode} /></label>
              <label className="block text-sm font-medium text-[var(--slate-800)]">Landmark<input className="form-input" maxLength={120} onChange={(event) => updateAddress('landmark', event.target.value)} value={values.shopAddress.landmark || ''} /></label>
            </div>
          ) : (
            <button className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--royal-800)]" onClick={() => update('shopAddress', { ...emptyAddress })} type="button"><Plus aria-hidden="true" size={15} /> Add shop address</button>
          )}
          {values.shopAddress && <button className="mt-4 text-sm font-semibold text-[#8a5148]" onClick={() => update('shopAddress', null)} type="button">Remove shop address</button>}
        </section>

        <section>
          <h2 className="font-semibold text-[var(--royal-800)]">Repair categories</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {categories.map(([value, label]) => (
              <label className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${values.serviceCategories.includes(value) ? 'border-[var(--royal-600)] bg-[var(--surface-soft)] text-[var(--royal-800)]' : 'border-[var(--slate-200)] text-[var(--slate-600)]'}`} key={value}>
                <input checked={values.serviceCategories.includes(value)} onChange={() => toggleCategory(value)} type="checkbox" />
                {label}
              </label>
            ))}
          </div>
          {values.serviceCategories.length === 0 && <p className="mt-2 text-xs text-red-700">Choose at least one repair category.</p>}
        </section>

        <section>
          <h2 className="font-semibold text-[var(--royal-800)]">Service areas</h2>
          <p className="mt-1 text-xs leading-5 text-[var(--slate-600)]">Add individual localities. A request matches when one of these exact localities appears in the customer address.</p>
          <div className="mt-4 flex gap-2">
            <input className="form-input mt-0" maxLength={100} onChange={(event) => setAreaInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addArea() } }} placeholder="e.g. Anandnagar" value={areaInput} />
            <button className="rounded-xl bg-[var(--royal-800)] px-4 text-sm font-semibold text-on-brand" onClick={addArea} type="button"><Plus aria-hidden="true" size={17} /></button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {values.serviceAreas.map((area) => (
              <span className="inline-flex items-center gap-2 rounded-full surface-soft px-3 py-2 text-xs font-medium text-[var(--royal-800)]" key={area}>
                {area}
                <button aria-label={`Remove ${area}`} onClick={() => update('serviceAreas', values.serviceAreas.filter((item) => item !== area))} type="button"><Trash2 aria-hidden="true" size={13} /></button>
              </span>
            ))}
          </div>
        </section>

        <section className="grid gap-5 rounded-2xl surface-soft p-4 sm:p-5 sm:grid-cols-2">
          <label className="flex items-start gap-3 text-sm font-medium text-[var(--slate-800)]">
            <input checked={values.cityWideCoverage} className="mt-0.5" onChange={(event) => update('cityWideCoverage', event.target.checked)} type="checkbox" />
            <span>Serve the entire city<span className="mt-1 block text-xs font-normal leading-5 text-[var(--slate-600)]">Use only if you genuinely cover every locality in this city.</span></span>
          </label>
          {values.cityWideCoverage && (
            <label className="block text-sm font-medium text-[var(--slate-800)]">Coverage city<input className="form-input" maxLength={100} onChange={(event) => update('coverageCity', event.target.value)} required value={values.coverageCity} /></label>
          )}
          <div className="sm:col-span-2">
            <h2 className="text-sm font-semibold text-[var(--royal-800)]">PIN code coverage</h2>
            <p className="mt-1 text-xs text-[var(--slate-600)]">Register PIN codes only when you explicitly cover them.</p>
            <div className="mt-3 flex gap-2">
              <input className="form-input mt-0" maxLength={20} onChange={(event) => setPinInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addPinCode() } }} placeholder="e.g. 560024" value={pinInput} />
              <button className="rounded-xl bg-[var(--royal-800)] px-4 text-sm font-semibold text-on-brand" onClick={addPinCode} type="button"><Plus aria-hidden="true" size={17} /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {values.coveredPinCodes.map((pinCode) => (
                <span className="inline-flex items-center gap-2 rounded-full surface-card px-3 py-2 text-xs font-medium text-[var(--royal-800)]" key={pinCode}>
                  {pinCode}
                  <button aria-label={`Remove PIN ${pinCode}`} onClick={() => update('coveredPinCodes', values.coveredPinCodes.filter((item) => item !== pinCode))} type="button"><Trash2 aria-hidden="true" size={13} /></button>
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="flex justify-end border-t border-[var(--slate-200)] pt-5">
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--royal-800)] px-5 py-3 text-sm font-semibold text-on-brand hover:bg-[var(--navy-950)] disabled:opacity-60" disabled={saving || uploading || values.serviceCategories.length === 0 || values.serviceAreas.length === 0} type="submit">
            <Save aria-hidden="true" size={16} /> {saving ? 'Saving…' : 'Save provider profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
