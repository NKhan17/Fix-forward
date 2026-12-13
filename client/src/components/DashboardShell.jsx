import { ArrowUpRight, ClipboardList, Clock3, CircleUserRound, FilePlus2, Gauge, Leaf, LogOut, UserRound, Wrench } from 'lucide-react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function DashboardShell() {
  const { user, logout } = useAuth()
  const navigation = user?.role === 'admin'
    ? [{ label: 'Platform overview', to: '/admin', icon: Gauge }]
    : user?.role === 'provider'
      ? [
          { label: 'Overview', to: '/provider', icon: Gauge },
          { label: 'Open requests', to: '/provider/open', icon: ClipboardList },
          { label: 'Assigned jobs', to: '/provider/jobs', icon: Wrench },
          { label: 'Completed work', to: '/provider/history', icon: Clock3 },
          { label: 'Vendor profile', to: '/provider/profile', icon: UserRound },
          { label: 'Privacy request', to: '/provider/data-request', icon: UserRound },
        ]
      : [
          { label: 'Overview', to: '/customer', icon: Gauge },
          { label: 'New repair request', to: '/customer/repairs/new', icon: FilePlus2 },
          { label: 'Repair history', to: '/customer/history', icon: Clock3 },
          { label: 'Profile & address', to: '/customer/profile', icon: UserRound },
          { label: 'Privacy request', to: '/customer/data-request', icon: UserRound },
        ]

  return (
    <div className="dashboard-background min-h-screen">
      <header className="dashboard-header sticky top-0 z-30 border-b border-[var(--sky-500)] backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-7">
          <Link className="flex items-center gap-2.5" to="/">
            <span className="grid size-9 place-items-center rounded-xl bg-[var(--royal-800)] text-on-brand">
              <Leaf aria-hidden="true" size={18} />
            </span>
            <span className="font-semibold tracking-tight text-[var(--navy-950)]">FixForward</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold text-[var(--royal-800)]">{user?.name}</span>
              <span className="block text-xs capitalize text-[var(--slate-500)]">{user?.role}</span>
            </span>
            <CircleUserRound aria-hidden="true" className="text-[var(--slate-600)]" size={22} />
            <button
              aria-label="Log out"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--slate-200)] surface-card px-3 py-2 text-sm font-medium text-[var(--slate-700)] transition hover:border-[var(--sky-600)] hover:text-[var(--royal-800)]"
              onClick={logout}
              type="button"
            >
              <LogOut aria-hidden="true" size={16} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-7 px-4 py-6 sm:px-7 lg:grid-cols-[230px_minmax(0,1fr)] lg:py-9">
        <aside className="lg:sticky lg:top-[88px] lg:h-[calc(100vh-112px)]">
          <nav aria-label="Dashboard" className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
            {navigation.map(({ label, to, icon: Icon }) => (
              <NavLink
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'surface-raised text-[var(--royal-800)]'
                      : 'text-[var(--slate-600)] hover:bg-[var(--surface-card)] hover:text-[var(--royal-800)]'
                  }`
                }
                key={to}
                to={to}
                end
              >
                <Icon aria-hidden="true" size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-7 hidden rounded-2xl surface-soft p-5 lg:block">
            <Leaf aria-hidden="true" className="text-[var(--royal-700)]" size={20} />
            <p className="mt-3 text-sm font-semibold text-[var(--royal-800)]">Repair more. Waste less.</p>
            <p className="mt-1 text-xs leading-5 text-[var(--slate-600)]">Keep good devices in use for longer.</p>
            <Link className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--royal-800)]" to="/">
              About FixForward <ArrowUpRight aria-hidden="true" size={14} />
            </Link>
            <div className="mt-3 flex gap-3 text-xs">
              <Link className="font-semibold text-[var(--royal-800)]" to="/privacy">Privacy</Link>
              <Link className="font-semibold text-[var(--royal-800)]" to="/terms">Terms</Link>
            </div>
          </div>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
