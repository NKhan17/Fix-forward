import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { dashboardPath } from '../utils/routes'
import { LoadingState } from './StateViews'

export default function ProtectedRoute({ roles }) {
  const { user, loading, authError, refreshUser } = useAuth()

  if (loading) return <LoadingState label="Checking your session…" />
  if (authError) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="max-w-md rounded-3xl border border-[var(--sky-300)] surface-card p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-[var(--navy-950)]">We couldn’t verify your session</h1>
          <p className="mt-2 text-sm text-[var(--slate-600)]">{authError}</p>
          <button
            className="mt-6 rounded-xl bg-[var(--royal-800)] px-5 py-3 text-sm font-semibold text-on-brand"
            onClick={() => refreshUser().catch(() => {})}
            type="button"
          >
            Try again
          </button>
        </div>
      </main>
    )
  }
  if (!user) return <Navigate replace to="/login" />
  if (!roles.includes(user.role)) return <Navigate replace to={dashboardPath(user.role)} />

  return <Outlet />
}
