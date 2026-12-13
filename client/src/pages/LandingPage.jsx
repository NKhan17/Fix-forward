import { ArrowDown, ArrowRight, ArrowUpRight, Check, Laptop, Leaf, Recycle, ShieldCheck, Smartphone, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { dashboardPath } from '../utils/routes'

const currentYear = new Date().getFullYear()

const steps = [
  { number: '01', title: 'Tell us what needs fixing', text: 'Share your device, the issue, and where you are.' },
  { number: '02', title: 'Compare local quotes', text: 'Review clear pricing, repair time, and warranty details.' },
  { number: '03', title: 'Get back to good', text: 'Choose a provider and follow the repair through collection.' },
]

function Brand() {
  return (
    <Link aria-label="FixForward home" className="flex items-center gap-2.5" to="/">
      <span className="grid size-10 place-items-center rounded-xl bg-[var(--royal-800)] text-on-brand">
        <Wrench aria-hidden="true" size={19} />
      </span>
      <span className="text-lg font-semibold tracking-tight text-[var(--navy-950)]">FixForward</span>
    </Link>
  )
}

export default function LandingPage() {
  const { user, logout } = useAuth()
  const primaryPath = user
    ? user.role === 'customer'
      ? '/customer/repairs/new'
      : dashboardPath(user.role)
    : '/register'
  const partnerPath = user ? dashboardPath(user.role) : '/register?role=provider'

  return (
    <div className="landing-page overflow-hidden text-[var(--navy-950)]">
      <header className="border-b border-[var(--slate-200)]">
        <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex items-center justify-between gap-5 py-4">
            <Brand />
            <div className="hidden items-center gap-7 text-sm font-medium text-[var(--slate-600)] md:flex">
              <a className="hover:text-[var(--royal-800)]" href="#home">Home</a>
              <a className="hover:text-[var(--royal-800)]" href="#how-it-works">How it works</a>
              <a className="hover:text-[var(--royal-800)]" href="#about">About</a>
            </div>
            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <Link className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--royal-800)] hover:bg-[var(--surface-soft)]" to={dashboardPath(user.role)}>
                    Dashboard
                  </Link>
                  <button className="hidden rounded-xl border border-[var(--slate-200)] px-3 py-2 text-sm font-semibold text-[var(--slate-700)] sm:inline-flex" onClick={logout} type="button">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-[var(--royal-800)] hover:bg-[var(--surface-soft)] sm:inline-flex" to="/login">
                    Log in
                  </Link>
                  <Link className="rounded-xl bg-[var(--royal-800)] px-4 py-2.5 text-sm font-semibold text-on-brand shadow-sm transition hover:bg-[var(--navy-950)]" to="/register">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-6 border-t border-[var(--slate-200)] py-2 text-xs font-medium text-[var(--slate-600)] md:hidden">
            <a className="hover:text-[var(--royal-800)]" href="#home">Home</a>
            <a className="hover:text-[var(--royal-800)]" href="#how-it-works">How it works</a>
            <a className="hover:text-[var(--royal-800)]" href="#about">About</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="landing-hero relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:py-28" id="home">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--sky-300)] surface-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-700)]">
              <Leaf aria-hidden="true" size={15} /> A repair-first community
            </p>
            <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.055em] text-[var(--navy-950)] sm:text-6xl lg:text-[4.5rem]">
              Make repair the <span className="text-[var(--royal-600)]">first choice.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--slate-600)]">
              Find a trusted local repairer, compare clear quotes, and give your laptop or smartphone a longer life.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--royal-800)] px-5 py-3.5 text-sm font-semibold text-on-brand shadow-md shadow-[var(--royal-800)]/10 transition hover:-translate-y-0.5 hover:bg-[var(--navy-950)]" to={primaryPath}>
                Find a repair <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--slate-200)] surface-card px-5 py-3.5 text-sm font-semibold text-[var(--royal-800)] transition hover:border-[var(--slate-400)]" to={partnerPath}>
                Become a repair partner <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <a className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-500)] hover:text-[var(--royal-700)]" href="#how-it-works">
              See how it works <ArrowDown aria-hidden="true" size={15} />
            </a>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -left-8 top-12 size-28 rounded-full surface-raised" />
            <div className="absolute -right-7 bottom-4 size-36 rounded-full surface-soft" />
            <div className="relative rounded-[2rem] border border-[var(--sky-300)] surface-soft p-5 shadow-[0_26px_75px_-45px_rgba(24,62,104,0.42)] sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--slate-500)]">A better kind of device care</span>
                <span className="grid size-9 place-items-center rounded-full surface-card text-[var(--royal-700)]"><Leaf aria-hidden="true" size={17} /></span>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4">
                <div className="rounded-2xl surface-card p-5 shadow-sm">
                  <span className="grid size-11 place-items-center rounded-xl surface-soft text-[var(--royal-700)]"><Laptop aria-hidden="true" size={23} /></span>
                  <p className="mt-7 text-sm font-semibold text-[var(--royal-800)]">Laptops</p>
                  <p className="mt-1 text-xs text-[var(--slate-500)]">Keep work moving</p>
                </div>
                <div className="rounded-2xl surface-card p-5 shadow-sm">
                  <span className="grid size-11 place-items-center rounded-xl surface-soft text-[var(--sky-600)]"><Smartphone aria-hidden="true" size={22} /></span>
                  <p className="mt-7 text-sm font-semibold text-[var(--royal-800)]">Smartphones</p>
                  <p className="mt-1 text-xs text-[var(--slate-500)]">Stay connected</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--royal-800)] p-5 text-on-brand">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl surface-glass"><Recycle aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-sm font-semibold">Repair More. Waste Less.</p>
                  <p className="mt-1 text-xs text-[var(--sky-300)]">A practical step toward a longer-lasting tech life.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[var(--sky-300)] surface-raised" id="how-it-works">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">Simple by design</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--navy-950)] sm:text-4xl">A clearer path from broken to better.</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article className="rounded-2xl border border-[var(--slate-200)] surface-raised p-6 sm:p-7" key={step.number}>
                  <span className="text-xs font-semibold tracking-[0.14em] text-[var(--blue-700)]">{step.number}</span>
                  <h3 className="mt-6 text-lg font-semibold text-[var(--royal-800)]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2" id="about">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">For people who need a fix</p>
            <h2 className="mt-3 max-w-lg text-3xl font-semibold tracking-tight text-[var(--navy-950)] sm:text-4xl">Confidence before you hand it over.</h2>
            <ul className="mt-8 space-y-4">
              {['Compare real provider quotes in one place', 'See estimated timing and warranty details up front', 'Follow progress all the way through collection'].map((benefit) => (
                <li className="flex items-start gap-3 text-sm leading-6 text-[var(--slate-600)]" key={benefit}>
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full surface-soft text-[var(--royal-700)]"><Check aria-hidden="true" size={13} /></span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[1.75rem] bg-gradient-to-br from-[var(--sky-200)] via-[var(--ice-100)] to-[var(--sky-300)] p-7 shadow-[0_24px_70px_-52px_rgba(24,62,104,0.5)] sm:p-9">
            <span className="grid size-12 place-items-center rounded-2xl surface-card text-[var(--royal-700)]"><Wrench aria-hidden="true" size={22} /></span>
            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">For local repair businesses</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--royal-800)]">Meet customers ready to repair.</h3>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--slate-600)]">Build trust with a clear business profile, respond to relevant local requests, and keep customers informed as work progresses.</p>
            <Link className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--royal-800)] hover:text-[var(--navy-950)]" to={partnerPath}>
              Join as a repair partner <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </section>

        <section className="landing-sustainability">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 sm:py-24 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">Good for your gear, gentler on the planet</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--navy-950)] sm:text-4xl">The most sustainable device can be the one you already own.</h2>
              <p className="mt-5 text-sm leading-7 text-[var(--slate-600)]">FixForward makes it easier to explore repair before replacement. Extend the useful life of your devices with local expertise and transparent choices.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--sky-300)] surface-card p-6">
                <Laptop aria-hidden="true" className="text-[var(--royal-700)]" size={23} />
                <h3 className="mt-5 font-semibold text-[var(--royal-800)]">Laptops</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--slate-500)]">Get help with the everyday devices you rely on.</p>
              </div>
              <div className="rounded-2xl border border-[var(--sky-300)] surface-card p-6">
                <Smartphone aria-hidden="true" className="text-[var(--sky-600)]" size={22} />
                <h3 className="mt-5 font-semibold text-[var(--royal-800)]">Smartphones</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--slate-500)]">Find local support for the device in your pocket.</p>
              </div>
              <div className="rounded-2xl bg-[var(--navy-900)] p-6 text-on-brand sm:col-span-2">
                <ShieldCheck aria-hidden="true" className="text-[var(--sky-300)]" size={22} />
                <p className="mt-4 text-sm font-semibold">Repair-first, people-focused.</p>
                <p className="mt-1 text-sm leading-6 text-[var(--sky-300)]">A community built around useful devices, skilled local work, and informed decisions.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--slate-200)] surface-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Brand />
            <p className="mt-2 text-xs text-[var(--slate-500)]">Repair More. Waste Less.</p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[var(--slate-600)]">
            <a className="hover:text-[var(--royal-800)]" href="#home">Home</a>
            <a className="hover:text-[var(--royal-800)]" href="#how-it-works">How it works</a>
            <a className="hover:text-[var(--royal-800)]" href="#about">About</a>
            <Link className="hover:text-[var(--royal-800)]" to="/login">Log in</Link>
            <Link className="hover:text-[var(--royal-800)]" to="/register">Create account</Link>
            <Link className="hover:text-[var(--royal-800)]" to="/privacy">Privacy Policy</Link>
            <Link className="hover:text-[var(--royal-800)]" to="/terms">Terms of Service</Link>
          </nav>
        </div>
        <p className="border-t border-[var(--slate-200)] py-4 text-center text-xs text-[var(--slate-400)]">© {currentYear} FixForward</p>
      </footer>
    </div>
  )
}
