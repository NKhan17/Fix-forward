import { ArrowLeft, BriefcaseBusiness, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../utils/errors'
import { dashboardPath } from '../utils/routes'
import { LoadingState } from '../components/StateViews'

const categories = [
  { value: 'laptops', label: 'Laptops' },
  { value: 'smartphones', label: 'Smartphones' },
]

export default function RegisterPage() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [role, setRole] = useState(searchParams.get('role') === 'provider' ? 'provider' : 'customer')
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    description: '',
    serviceCategories: ['laptops'],
    serviceAreas: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <LoadingState label="Checking your session…" />
  if (user) return <Navigate replace to={dashboardPath(user.role)} />

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function toggleCategory(category) {
    setValues((current) => ({
      ...current,
      serviceCategories: current.serviceCategories.includes(category)
        ? current.serviceCategories.filter((item) => item !== category)
        : [...current.serviceCategories, category],
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const details = {
      name: values.name,
      email: values.email,
      password: values.password,
      role,
    }
    if (role === 'provider') {
      details.businessName = values.businessName
      details.description = values.description
      details.serviceCategories = values.serviceCategories
      details.serviceAreas = values.serviceAreas.split(',').map((area) => area.trim()).filter(Boolean)
    }

    try {
      const signedInUser = await register(details)
      navigate(dashboardPath(signedInUser.role), { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6f1] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#68786c] hover:text-[#205b45]" to="/">
          <ArrowLeft aria-hidden="true" size={16} /> Back to home
        </Link>
        <section className="mt-7 rounded-3xl border border-[#e3e9e1] bg-white p-6 shadow-[0_20px_60px_-45px_rgba(32,91,69,0.4)] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#548063]">Get started</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#263b2e]">Join the repair-first community.</h1>
          <p className="mt-2 text-sm leading-6 text-[#7b887e]">Create a customer account or apply as a local repair provider.</p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <button className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${role === 'customer' ? 'border-[#4f8663] bg-[#eff5ee] text-[#2c6243]' : 'border-[#e1e8e0] text-[#6d7a70] hover:bg-[#fafbf9]'}`} onClick={() => setRole('customer')} type="button">
              <UserRound aria-hidden="true" size={17} /> Customer
            </button>
            <button className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${role === 'provider' ? 'border-[#4f8663] bg-[#eff5ee] text-[#2c6243]' : 'border-[#e1e8e0] text-[#6d7a70] hover:bg-[#fafbf9]'}`} onClick={() => setRole('provider')} type="button">
              <BriefcaseBusiness aria-hidden="true" size={17} /> Repair provider
            </button>
          </div>

          {role === 'provider' && (
            <div className="mt-4 rounded-xl border border-[#eadfbd] bg-[#fbf7eb] px-4 py-3 text-sm leading-6 text-[#78653a]">
              Provider accounts begin pending. You can complete your profile now; quotations are enabled after verification.
            </div>
          )}
          {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

          <form className="mt-6 grid gap-5 sm:grid-cols-2" onSubmit={submit}>
            <label className="block text-sm font-medium text-[#405247]">
              Your name
              <input autoComplete="name" className="form-input" onChange={(event) => update('name', event.target.value)} required value={values.name} />
            </label>
            <label className="block text-sm font-medium text-[#405247]">
              Email address
              <input autoComplete="email" className="form-input" onChange={(event) => update('email', event.target.value)} required type="email" value={values.email} />
            </label>
            <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
              Password <span className="font-normal text-[#8a968c]">(at least 8 characters)</span>
              <input autoComplete="new-password" className="form-input" minLength={8} onChange={(event) => update('password', event.target.value)} required type="password" value={values.password} />
            </label>

            {role === 'provider' && (
              <>
                <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
                  Business name
                  <input className="form-input" onChange={(event) => update('businessName', event.target.value)} required value={values.businessName} />
                </label>
                <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
                  Business description <span className="font-normal text-[#8a968c]">(optional)</span>
                  <textarea className="form-input min-h-24 resize-y" maxLength={1000} onChange={(event) => update('description', event.target.value)} value={values.description} />
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-medium text-[#405247]">Repair categories</legend>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {categories.map((category) => (
                      <label className="inline-flex items-center gap-2 rounded-xl border border-[#e1e8e0] px-3 py-2.5 text-sm text-[#526257]" key={category.value}>
                        <input checked={values.serviceCategories.includes(category.value)} onChange={() => toggleCategory(category.value)} type="checkbox" />
                        {category.label}
                      </label>
                    ))}
                  </div>
                  {values.serviceCategories.length === 0 && <p className="mt-2 text-xs text-red-700">Choose at least one category.</p>}
                </fieldset>
                <label className="block text-sm font-medium text-[#405247] sm:col-span-2">
                  Service areas <span className="font-normal text-[#8a968c]">(comma-separated cities or regions)</span>
                  <input className="form-input" onChange={(event) => update('serviceAreas', event.target.value)} placeholder="e.g. Northside, Springfield" required value={values.serviceAreas} />
                </label>
              </>
            )}
            <button className="mt-1 rounded-xl bg-[#205b45] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#174b38] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2" disabled={submitting || (role === 'provider' && values.serviceCategories.length === 0)} type="submit">
              {submitting ? 'Creating account…' : role === 'provider' ? 'Apply as a repair provider' : 'Create customer account'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-[#718076]">
            Already have an account? <Link className="font-semibold text-[#286344] hover:underline" to="/login">Log in</Link>
          </p>
        </section>
      </div>
    </main>
  )
}
