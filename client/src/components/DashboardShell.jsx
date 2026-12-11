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
        ]
      : [
          { label: 'Overview', to: '/customer', icon: Gauge },
          { label: 'New repair request', to: '/customer/repairs/new', icon: FilePlus2 },
          { label: 'Repair history', to: '/customer/history', icon: Clock3 },
          { label: 'Profile & address', to: '/customer/profile', icon: UserRound },
        ]

  return (
    <div className="dashboard-background min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#e4e9e1] bg-[#fbfcf9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-7">
          <Link className="flex items-center gap-2.5" to="/">
            <span className="grid size-9 place-items-center rounded-xl bg-[#205b45] text-white">
              <Leaf aria-hidden="true" size={18} />
            </span>
            <span className="font-semibold tracking-tight text-[#23372e]">FixForward</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold text-[#34483b]">{user?.name}</span>
              <span className="block text-xs capitalize text-[#839087]">{user?.role}</span>
            </span>
            <CircleUserRound aria-hidden="true" className="text-[#718176]" size={22} />
            <button
              aria-label="Log out"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dce5dc] bg-white px-3 py-2 text-sm font-medium text-[#526257] transition hover:border-[#9bb7a5] hover:text-[#205b45]"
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
                      ? 'bg-[#e6eee6] text-[#205b45]'
                      : 'text-[#68766d] hover:bg-white hover:text-[#294b39]'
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
          <div className="mt-7 hidden rounded-2xl bg-[#e8efe7] p-5 lg:block">
            <Leaf aria-hidden="true" className="text-[#3e7658]" size={20} />
            <p className="mt-3 text-sm font-semibold text-[#345541]">Repair more. Waste less.</p>
            <p className="mt-1 text-xs leading-5 text-[#6b7d70]">Keep good devices in use for longer.</p>
            <Link className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2b6949]" to="/">
              About FixForward <ArrowUpRight aria-hidden="true" size={14} />
            </Link>
          </div>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
