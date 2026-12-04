import { ArrowLeft, Leaf, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../utils/errors'
import { dashboardPath } from '../utils/routes'
import { LoadingState } from '../components/StateViews'

export default function LoginPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <LoadingState label="Checking your session…" />
  if (user) return <Navigate replace to={dashboardPath(user.role)} />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const signedInUser = await login(values)
      navigate(dashboardPath(signedInUser.role), { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f4f6f1] lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden flex-col justify-between bg-[#205b45] p-10 text-white lg:flex xl:p-14">
        <Link className="flex items-center gap-3" to="/">
          <span className="grid size-10 place-items-center rounded-xl bg-white/10"><Leaf aria-hidden="true" size={20} /></span>
          <span className="text-lg font-semibold">FixForward</span>
        </Link>
        <div className="max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c4ddcb]">Repair More. Waste Less.</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Good things are worth fixing.</h1>
          <p className="mt-5 leading-7 text-[#d0e0d4]">Sign in to pick up where you left off, compare repair options, and follow your device through the repair journey.</p>
        </div>
        <p className="text-xs text-[#bfd5c5]">A repair-first community for laptops and smartphones.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#68786c] hover:text-[#205b45]" to="/">
            <ArrowLeft aria-hidden="true" size={16} /> Back to home
          </Link>
          <div className="mt-10 rounded-3xl border border-[#e3e9e1] bg-white p-6 shadow-[0_20px_60px_-45px_rgba(32,91,69,0.45)] sm:p-9">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#edf4eb] text-[#36704e]"><LockKeyhole aria-hidden="true" size={21} /></span>
            <h2 className="mt-6 text-2xl font-semibold tracking-tight text-[#263b2e]">Welcome back</h2>
            <p className="mt-2 text-sm text-[#7b887e]">Sign in to your FixForward account.</p>

            {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

            <form className="mt-7 space-y-5" onSubmit={submit}>
              <label className="block text-sm font-medium text-[#405247]">
                Email address
                <input autoComplete="email" className="mt-2 w-full rounded-xl border border-[#dce5dc] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#a3ada4] focus:border-[#4e8764] focus:ring-4 focus:ring-[#4e8764]/10" onChange={(event) => setValues({ ...values, email: event.target.value })} required type="email" value={values.email} />
              </label>
              <label className="block text-sm font-medium text-[#405247]">
                Password
                <input autoComplete="current-password" className="mt-2 w-full rounded-xl border border-[#dce5dc] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#a3ada4] focus:border-[#4e8764] focus:ring-4 focus:ring-[#4e8764]/10" onChange={(event) => setValues({ ...values, password: event.target.value })} required type="password" value={values.password} />
              </label>
              <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#205b45] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#174b38] disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting} type="submit">
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#718076]">
              New to FixForward? <Link className="font-semibold text-[#286344] hover:underline" to="/register">Create an account</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
