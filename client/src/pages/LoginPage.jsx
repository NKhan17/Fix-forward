import { ArrowLeft, Leaf, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../utils/errors'
import { dashboardPath } from '../utils/routes'
import { LoadingState } from '../components/StateViews'
import PasswordField from '../components/PasswordField'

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
    <main className="grid min-h-screen surface-raised lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden flex-col justify-between bg-[var(--navy-900)] p-10 text-on-brand lg:flex xl:p-14">
        <Link className="flex items-center gap-3" to="/">
          <span className="grid size-10 place-items-center rounded-xl surface-glass"><Leaf aria-hidden="true" size={20} /></span>
          <span className="text-lg font-semibold">FixForward</span>
        </Link>
        <div className="max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--sky-300)]">Repair More. Waste Less.</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Good things are worth fixing.</h1>
          <p className="mt-5 leading-7 text-[var(--sky-300)]">Sign in to pick up where you left off, compare repair options, and follow your device through the repair journey.</p>
        </div>
        <p className="text-xs text-[var(--sky-500)]">A repair-first community for laptops and smartphones.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link className="inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-600)] hover:text-[var(--royal-800)]" to="/">
            <ArrowLeft aria-hidden="true" size={16} /> Back to home
          </Link>
          <div className="mt-10 rounded-3xl border border-[var(--slate-200)] surface-card p-6 shadow-[0_20px_60px_-45px_rgba(33,78,170,0.45)] sm:p-9">
            <span className="grid size-12 place-items-center rounded-2xl surface-soft text-[var(--royal-700)]"><LockKeyhole aria-hidden="true" size={21} /></span>
            <h2 className="mt-6 text-2xl font-semibold tracking-tight text-[var(--navy-950)]">Welcome back</h2>
            <p className="mt-2 text-sm text-[var(--slate-500)]">Sign in to your FixForward account.</p>

            {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

            <form className="mt-7 space-y-5" onSubmit={submit}>
              <label className="block text-sm font-medium text-[var(--slate-800)]">
                Email address
                <input autoComplete="email" className="mt-2 w-full rounded-xl border border-[var(--slate-200)] surface-card px-4 py-3 text-sm outline-none transition placeholder:text-[var(--slate-400)] focus:border-[var(--royal-600)] focus:ring-4 focus:ring-[var(--royal-600)]/10" onChange={(event) => setValues({ ...values, email: event.target.value })} required type="email" value={values.email} />
              </label>
              <PasswordField autoComplete="current-password" label="Password" onChange={(event) => setValues({ ...values, password: event.target.value })} required value={values.password} />
              <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--royal-800)] px-5 py-3.5 text-sm font-semibold text-on-brand transition hover:bg-[var(--navy-950)] disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting} type="submit">
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--slate-600)]">
              New to FixForward? <Link className="font-semibold text-[var(--royal-800)] hover:underline" to="/register">Create an account</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
