import { ArrowLeft, ImagePlus, LoaderCircle, Trash2, UploadCloud } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorState } from '../components/StateViews'
import api from '../services/api'
import { getErrorMessage } from '../utils/errors'

const issueCategories = [
  ['screen', 'Screen'],
  ['battery', 'Battery'],
  ['charging', 'Charging'],
  ['keyboard', 'Keyboard'],
  ['camera', 'Camera'],
  ['software', 'Software'],
  ['performance', 'Performance'],
  ['water_damage', 'Water damage'],
  ['other', 'Other'],
]

const emptyValues = {
  deviceCategory: 'laptops',
  title: '',
  brand: '',
  model: '',
  issueCategory: 'other',
  description: '',
  city: '',
  region: '',
  country: '',
  postalCode: '',
  houseBuilding: '',
  streetArea: '',
  landmark: '',
}

export default function NewRepairPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(emptyValues)
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [profileWarning, setProfileWarning] = useState('')
  const [profileLoading, setProfileLoading] = useState(true)
  const [savedAddress, setSavedAddress] = useState(null)
  const [addressChoice, setAddressChoice] = useState('custom')

  useEffect(() => {
    let active = true
    api.get('/profile')
      .then(({ data }) => {
        if (!active) return
        const address = data.user.savedAddress
        setSavedAddress(address)
        if (address) {
          setAddressChoice('saved')
          setValues((current) => ({
            ...current,
            houseBuilding: address.houseBuilding,
            streetArea: address.streetArea,
            city: address.city,
            region: address.state,
            country: address.country,
            postalCode: address.pinCode,
            landmark: address.landmark || '',
          }))
        }
      })
      .catch((requestError) => {
        if (active) setProfileWarning(`Could not load your saved address. You can still enter a repair-specific address. ${getErrorMessage(requestError)}`)
      })
      .finally(() => {
        if (active) setProfileLoading(false)
      })
    return () => { active = false }
  }, [])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function chooseSavedAddress() {
    if (!savedAddress) return
    setAddressChoice('saved')
    setValues((current) => ({
      ...current,
      houseBuilding: savedAddress.houseBuilding,
      streetArea: savedAddress.streetArea,
      city: savedAddress.city,
      region: savedAddress.state,
      country: savedAddress.country,
      postalCode: savedAddress.pinCode,
      landmark: savedAddress.landmark || '',
    }))
  }

  function chooseCustomAddress() {
    if (addressChoice === 'saved') {
      setValues((current) => ({
        ...current,
        houseBuilding: '',
        streetArea: '',
        city: '',
        region: '',
        country: '',
        postalCode: '',
        landmark: '',
      }))
    }
    setAddressChoice('custom')
  }

  async function uploadSelectedFiles(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    const availableSlots = 5 - images.length
    if (files.length > availableSlots) {
      setError('You can attach up to five images. Remove an image before adding more.')
      return
    }

    setError('')
    setUploading(true)
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setError(`${file.name}: choose a JPEG, PNG, or WebP image.`)
        continue
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name}: images must be 5 MB or smaller.`)
        continue
      }

      const body = new FormData()
      body.append('image', file)
      try {
        const { data } = await api.post('/uploads/images', body)
        setImages((current) => [...current, { ...data.image, name: file.name }])
      } catch (uploadError) {
        setError(`${file.name}: ${getErrorMessage(uploadError)} Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server if uploads are unavailable.`)
        break
      }
    }
    setUploading(false)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const body = {
      deviceCategory: values.deviceCategory,
      title: values.title,
      brand: values.brand,
      model: values.model,
      issueCategory: values.issueCategory,
      description: values.description,
      images: images.map((image) => image.url),
      location: {
        city: values.city,
        region: values.region,
        country: values.country,
        postalCode: values.postalCode,
        houseBuilding: values.houseBuilding,
        streetArea: values.streetArea,
        ...(values.landmark ? { landmark: values.landmark } : {}),
      },
    }

    try {
      const { data } = await api.post('/repairs', body)
      navigate(`/customer/repairs/${data.repair._id}`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#68786c] hover:text-[#205b45]" to="/customer">
        <ArrowLeft aria-hidden="true" size={16} /> Back to overview
      </Link>
      <div className="mt-5">
        <p className="text-sm font-medium text-[#63806a]">Start with the details</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#24382c]">Create a repair request</h1>
        <p className="mt-2 text-sm leading-6 text-[#78857b]">Share enough for local repair providers to understand the issue and prepare a useful quote.</p>
      </div>

      <form className="mt-7 space-y-7 rounded-3xl border border-[#e4eae2] bg-white p-5 shadow-sm sm:p-8" onSubmit={submit}>
        {error && <ErrorState message={error} />}

        <fieldset>
          <legend className="text-sm font-semibold text-[#3d5143]">Device category</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              ['laptops', 'Laptop'],
              ['smartphones', 'Smartphone'],
            ].map(([value, label]) => (
              <button className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${values.deviceCategory === value ? 'border-[#4f8663] bg-[#eff5ee] text-[#2c6243]' : 'border-[#e1e8e0] text-[#6d7a70] hover:bg-[#fafbf9]'}`} key={value} onClick={() => update('deviceCategory', value)} type="button">
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
            Issue title
            <input className="form-input" maxLength={120} onChange={(event) => update('title', event.target.value)} placeholder="e.g. Battery drains very quickly" required value={values.title} />
          </label>
          <label className="block text-sm font-medium text-[#405247]">
            Brand
            <input className="form-input" maxLength={80} onChange={(event) => update('brand', event.target.value)} required value={values.brand} />
          </label>
          <label className="block text-sm font-medium text-[#405247]">
            Model
            <input className="form-input" maxLength={120} onChange={(event) => update('model', event.target.value)} required value={values.model} />
          </label>
          <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
            Issue category
            <select className="form-input" onChange={(event) => update('issueCategory', event.target.value)} value={values.issueCategory}>
              {issueCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
            Detailed description
            <textarea className="form-input min-h-32 resize-y" maxLength={2000} minLength={10} onChange={(event) => update('description', event.target.value)} placeholder="When did the problem start? What have you noticed?" required value={values.description} />
          </label>
        </div>

        <section>
          <div className="flex items-start gap-3">
            <ImagePlus aria-hidden="true" className="mt-0.5 text-[#568061]" size={19} />
            <div>
              <h2 className="text-sm font-semibold text-[#3d5143]">Device photos <span className="font-normal text-[#89958b]">(optional)</span></h2>
              <p className="mt-1 text-xs leading-5 text-[#859187]">Up to five JPEG, PNG, or WebP images, 5 MB each. Uploads use your authenticated account.</p>
            </div>
          </div>
          <label className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbdacb] bg-[#fafcf9] px-5 py-7 text-center transition hover:border-[#79a283] ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
            {uploading ? <LoaderCircle aria-hidden="true" className="animate-spin text-[#3f7654]" size={23} /> : <UploadCloud aria-hidden="true" className="text-[#4d7b5b]" size={23} />}
            <span className="mt-2 text-sm font-semibold text-[#42614a]">{uploading ? 'Uploading image…' : 'Choose device images'}</span>
            <span className="mt-1 text-xs text-[#8b978d]">Images are uploaded securely before the request is submitted.</span>
            <input accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading || images.length >= 5} multiple onChange={uploadSelectedFiles} type="file" />
          </label>
          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((image) => (
                <figure className="relative overflow-hidden rounded-xl border border-[#e1e8e0]" key={image.url}>
                  <img alt={image.name} className="h-28 w-full object-cover" src={image.url} />
                  <figcaption className="truncate px-3 py-2 text-xs text-[#67766b]">{image.name}</figcaption>
                  <button aria-label={`Remove ${image.name}`} className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-white/95 text-[#8c4b43] shadow-sm" onClick={() => setImages((current) => current.filter((entry) => entry.url !== image.url))} type="button">
                    <Trash2 aria-hidden="true" size={15} />
                  </button>
                </figure>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-[#f2f7f1] p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-[#3d5143]">Where should the repair happen?</h2>
          <p className="mt-1 text-xs leading-5 text-[#718076]">Choose your saved address or enter a different location for this repair. Your full address is hidden from providers browsing open requests and shared only with the selected provider.</p>
          {profileWarning && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs leading-5 text-[#78653a]" role="status">{profileWarning}</p>}
          {profileLoading && <p className="mt-3 text-xs text-[#728177]">Checking for a saved address…</p>}
          <fieldset className="mt-4 grid gap-3 sm:grid-cols-2" disabled={profileLoading}>
            {savedAddress && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${addressChoice === 'saved' ? 'border-[#6c9b76] bg-white text-[#315b3d]' : 'border-[#dce7dc] bg-white/70 text-[#647368]'}`}>
                <input checked={addressChoice === 'saved'} className="mt-0.5 accent-[#286344]" onChange={chooseSavedAddress} type="radio" />
                <span><span className="block font-semibold">Use my saved address</span><span className="mt-1 block text-xs leading-5">{savedAddress.houseBuilding}, {savedAddress.streetArea}, {savedAddress.city}</span></span>
              </label>
            )}
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${addressChoice === 'custom' ? 'border-[#6c9b76] bg-white text-[#315b3d]' : 'border-[#dce7dc] bg-white/70 text-[#647368]'}`}>
              <input checked={addressChoice === 'custom'} className="mt-0.5 accent-[#286344]" onChange={chooseCustomAddress} type="radio" />
              <span><span className="block font-semibold">Enter a different address</span><span className="mt-1 block text-xs leading-5">Use a repair-specific location without changing your profile.</span></span>
            </label>
          </fieldset>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#405247] sm:col-span-2">House / building<input className="form-input" disabled={addressChoice === 'saved'} maxLength={120} onChange={(event) => update('houseBuilding', event.target.value)} required value={values.houseBuilding} /></label>
            <label className="block text-sm font-medium text-[#405247] sm:col-span-2">Street / area<input className="form-input" disabled={addressChoice === 'saved'} maxLength={160} minLength={2} onChange={(event) => update('streetArea', event.target.value)} required value={values.streetArea} /></label>
            <label className="block text-sm font-medium text-[#405247]">City<input className="form-input" disabled={addressChoice === 'saved'} maxLength={100} onChange={(event) => update('city', event.target.value)} required value={values.city} /></label>
            <label className="block text-sm font-medium text-[#405247]">State / region<input className="form-input" disabled={addressChoice === 'saved'} maxLength={100} onChange={(event) => update('region', event.target.value)} required value={values.region} /></label>
            <label className="block text-sm font-medium text-[#405247]">Country<input className="form-input" disabled={addressChoice === 'saved'} maxLength={100} onChange={(event) => update('country', event.target.value)} required value={values.country} /></label>
            <label className="block text-sm font-medium text-[#405247]">PIN / postal code<input className="form-input" disabled={addressChoice === 'saved'} maxLength={20} minLength={3} onChange={(event) => update('postalCode', event.target.value)} required value={values.postalCode} /></label>
            <label className="block text-sm font-medium text-[#405247] sm:col-span-2">Landmark <span className="font-normal text-[#89958b]">(optional)</span><input className="form-input" disabled={addressChoice === 'saved'} maxLength={120} onChange={(event) => update('landmark', event.target.value)} value={values.landmark} /></label>
          </div>
          <p className="mt-3 rounded-lg bg-white/75 px-3 py-2 text-xs leading-5 text-[#647368]">Before submitting: {values.houseBuilding || 'Your address'} · {values.city || 'City'}, {values.region || 'State/region'} will be saved specifically to this request. Providers see only the general service area until you accept a quote.</p>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-[#edf0eb] pt-5 sm:flex-row sm:justify-end">
          <Link className="rounded-xl border border-[#dce5dc] px-5 py-3 text-center text-sm font-semibold text-[#5e6e62] hover:bg-[#f7f9f6]" to="/customer">Cancel</Link>
          <button className="rounded-xl bg-[#205b45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174b38] disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting || uploading || profileLoading} type="submit">
            {submitting ? 'Submitting request…' : 'Submit repair request'}
          </button>
        </div>
      </form>
    </div>
  )
}
