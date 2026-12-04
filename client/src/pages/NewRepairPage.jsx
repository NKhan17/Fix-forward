import { ArrowLeft, ImagePlus, LoaderCircle, Trash2, UploadCloud } from 'lucide-react'
import { useState } from 'react'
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
}

export default function NewRepairPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(emptyValues)
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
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
        ...(values.postalCode ? { postalCode: values.postalCode } : {}),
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

        <section>
          <h2 className="text-sm font-semibold text-[#3d5143]">Where is the device?</h2>
          <p className="mt-1 text-xs text-[#859187]">Your city and region help match the request to nearby service areas.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#405247]">
              City
              <input className="form-input" maxLength={100} onChange={(event) => update('city', event.target.value)} required value={values.city} />
            </label>
            <label className="block text-sm font-medium text-[#405247]">
              Region / area
              <input className="form-input" maxLength={100} onChange={(event) => update('region', event.target.value)} required value={values.region} />
            </label>
            <label className="block text-sm font-medium text-[#405247]">
              Country
              <input className="form-input" maxLength={100} onChange={(event) => update('country', event.target.value)} required value={values.country} />
            </label>
            <label className="block text-sm font-medium text-[#405247]">
              Postal code <span className="font-normal text-[#89958b]">(optional)</span>
              <input className="form-input" maxLength={20} onChange={(event) => update('postalCode', event.target.value)} value={values.postalCode} />
            </label>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-[#edf0eb] pt-5 sm:flex-row sm:justify-end">
          <Link className="rounded-xl border border-[#dce5dc] px-5 py-3 text-center text-sm font-semibold text-[#5e6e62] hover:bg-[#f7f9f6]" to="/customer">Cancel</Link>
          <button className="rounded-xl bg-[#205b45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#174b38] disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting || uploading} type="submit">
            {submitting ? 'Submitting request…' : 'Submit repair request'}
          </button>
        </div>
      </form>
    </div>
  )
}
