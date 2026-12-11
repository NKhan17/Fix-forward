import { Check, LoaderCircle, MapPin, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorState, LoadingState } from '../components/StateViews'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

const emptyAddress = {
  houseBuilding: '',
  streetArea: '',
  city: '',
  state: '',
  country: '',
  pinCode: '',
  landmark: '',
}

export default function CustomerProfilePage() {
  const { refreshUser } = useAuth()
  const [values, setValues] = useState({ name: '', email: '', savedAddress: null })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [locationStatus, setLocationStatus] = useState('idle')
  const [locationMessage, setLocationMessage] = useState('')
  const [locationAttribution, setLocationAttribution] = useState(null)
  const hasSavedAddress = Boolean(values.savedAddress)

  useEffect(() => {
    let active = true
    api.get('/profile')
      .then(({ data }) => {
        if (active) setValues({
          name: data.user.name,
          email: data.user.email,
          savedAddress: data.user.savedAddress || null,
        })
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
      savedAddress: { ...(current.savedAddress || emptyAddress), [field]: value },
    }))
  }

  async function useCurrentLocation() {
    setLocationStatus('loading')
    setLocationMessage('')
    setLocationAttribution(null)
    setNotice('')
    if (!window.isSecureContext) {
      setLocationStatus('error')
      setLocationMessage('Current location requires HTTPS or localhost. You can enter your address manually.')
      return
    }
    if (!navigator.geolocation) {
      setLocationStatus('error')
      setLocationMessage('This browser does not support location access. You can enter your address manually.')
      return
    }

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          maximumAge: 0,
          timeout: 12000,
        })
      })
      const { data } = await api.post('/profile/reverse-geocode', {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      })
      setValues((current) => ({
        ...current,
        savedAddress: {
          houseBuilding: data.address.houseBuilding || '',
          streetArea: data.address.streetArea || '',
          city: data.address.city || '',
          state: data.address.state || '',
          country: data.address.country || '',
          pinCode: data.address.pinCode || '',
          landmark: data.address.landmark || '',
        },
      }))
      setLocationAttribution(data.attribution)
      setLocationStatus('success')
      setLocationMessage('Location found. Review and edit the address, then select Save profile to confirm it.')
    } catch (locationError) {
      const geolocationMessages = {
        1: 'Location permission was denied. Allow access in your browser settings or enter the address manually.',
        2: 'Your current location could not be determined. Try again or enter the address manually.',
        3: 'Finding your location timed out. Try again or enter the address manually.',
      }
      const message = typeof locationError?.code === 'number'
        ? geolocationMessages[locationError.code] || 'Location could not be determined. Enter the address manually.'
        : `We could not look up an address for that location. ${getErrorMessage(locationError)} You can enter it manually.`
      setLocationStatus('error')
      setLocationMessage(message)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const { data } = await api.patch('/profile', values)
      setValues({
        name: data.user.name,
        email: data.user.email,
        savedAddress: data.user.savedAddress || null,
      })
      await refreshUser()
      setNotice('Your profile and saved address are up to date.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading your profile…" />

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7">
        <p className="text-sm font-medium text-[var(--slate-600)]">Your FixForward account</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Profile & saved address</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">Keep your details current. Your saved address is private and used only when you choose it for a repair request.</p>
      </div>

      {error && <div className="mb-5"><ErrorState message={error} /></div>}
      {notice && <p className="mb-5 flex items-center gap-2 rounded-xl border border-[var(--success-300)] bg-[var(--surface-success)] px-4 py-3 text-sm text-[var(--success-700)]" role="status"><Check aria-hidden="true" size={16} />{notice}</p>}

      <form className="space-y-7 rounded-3xl border border-[var(--sky-300)] surface-card p-5 shadow-[0_24px_70px_-52px_rgba(24,62,104,0.5)] sm:p-8" onSubmit={submit}>
        <section>
          <h2 className="font-semibold text-[var(--royal-800)]">Account details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[var(--slate-800)]">Name<input autoComplete="name" className="form-input" maxLength={80} minLength={2} onChange={(event) => update('name', event.target.value)} required value={values.name} /></label>
            <label className="block text-sm font-medium text-[var(--slate-800)]">Email address<input autoComplete="email" className="form-input" onChange={(event) => update('email', event.target.value)} required type="email" value={values.email} /></label>
          </div>
        </section>

        <section className="rounded-2xl surface-soft p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl surface-card text-[var(--royal-700)]"><MapPin aria-hidden="true" size={19} /></span>
            <div className="min-w-[12rem] flex-1">
              <h2 className="font-semibold text-[var(--royal-800)]">Saved repair address</h2>
              <p className="mt-1 text-xs leading-5 text-[var(--slate-600)]">This address is never shown to providers browsing open requests. You choose whether to use it for each repair.</p>
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--sky-500)] surface-card px-3 py-2.5 text-sm font-semibold text-[var(--royal-800)] transition hover:border-[var(--blue-700)] hover:bg-[var(--surface-raised)] disabled:cursor-not-allowed disabled:opacity-60"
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
          <p className="mt-3 text-xs leading-5 text-[var(--slate-600)]">After you click, one location reading is sent to FixForward and OpenStreetMap to find an address. It is not saved to your profile or repair request. You can edit the result and must select Save profile to keep it.</p>
          {hasSavedAddress ? (
            <>
              <fieldset className="mt-5 grid gap-4 sm:grid-cols-2" disabled={saving || locationStatus === 'loading'}>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">House / building<input autoComplete="address-line1" className="form-input" maxLength={120} onChange={(event) => updateAddress('houseBuilding', event.target.value)} required value={values.savedAddress.houseBuilding} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Street / area<input autoComplete="address-line2" className="form-input" maxLength={160} minLength={2} onChange={(event) => updateAddress('streetArea', event.target.value)} required value={values.savedAddress.streetArea} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">City<input autoComplete="address-level2" className="form-input" maxLength={100} minLength={2} onChange={(event) => updateAddress('city', event.target.value)} required value={values.savedAddress.city} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">State / region<input autoComplete="address-level1" className="form-input" maxLength={100} minLength={2} onChange={(event) => updateAddress('state', event.target.value)} required value={values.savedAddress.state} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">Country<input autoComplete="country-name" className="form-input" maxLength={100} minLength={2} onChange={(event) => updateAddress('country', event.target.value)} required value={values.savedAddress.country} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)]">PIN / postal code<input autoComplete="postal-code" className="form-input" maxLength={20} minLength={3} onChange={(event) => updateAddress('pinCode', event.target.value)} required value={values.savedAddress.pinCode} /></label>
                <label className="block text-sm font-medium text-[var(--slate-800)] sm:col-span-2">Landmark <span className="font-normal text-[var(--slate-500)]">(optional)</span><input className="form-input" maxLength={120} onChange={(event) => updateAddress('landmark', event.target.value)} value={values.savedAddress.landmark} /></label>
              </fieldset>
              <button className="mt-4 text-sm font-semibold text-[#8a5148] hover:text-[#713b34] disabled:opacity-60" disabled={locationStatus === 'loading' || saving} onClick={() => update('savedAddress', null)} type="button">Remove saved address</button>
            </>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-[var(--sky-300)] surface-raised p-4">
              <p className="text-sm text-[var(--slate-600)]">You haven’t saved an address yet.</p>
              <button className="mt-3 text-sm font-semibold text-[var(--royal-800)] hover:underline" onClick={() => update('savedAddress', { ...emptyAddress })} type="button">Add a saved address</button>
            </div>
          )}
        </section>

        <div className="flex justify-end border-t border-[var(--slate-200)] pt-5">
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--royal-800)] px-5 py-3 text-sm font-semibold text-on-brand transition hover:bg-[var(--navy-950)] disabled:cursor-not-allowed disabled:opacity-60" disabled={saving || locationStatus === 'loading'} type="submit">
            <Save aria-hidden="true" size={16} /> {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
