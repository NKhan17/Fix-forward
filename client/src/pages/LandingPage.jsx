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
      <span className="grid size-10 place-items-center rounded-xl bg-[#205b45] text-white">
        <Wrench aria-hidden="true" size={19} />
      </span>
      <span className="text-lg font-semibold tracking-tight text-[#23372e]">FixForward</span>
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
    <div className="landing-page overflow-hidden text-[#24352b]">
      <header className="border-b border-[#e8ece5]">
        <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex items-center justify-between gap-5 py-4">
            <Brand />
            <div className="hidden items-center gap-7 text-sm font-medium text-[#68756b] md:flex">
              <a className="hover:text-[#205b45]" href="#home">Home</a>
              <a className="hover:text-[#205b45]" href="#how-it-works">How it works</a>
              <a className="hover:text-[#205b45]" href="#about">About</a>
            </div>
            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <Link className="rounded-xl px-3 py-2 text-sm font-semibold text-[#315642] hover:bg-[#eff4ed]" to={dashboardPath(user.role)}>
                    Dashboard
                  </Link>
                  <button className="hidden rounded-xl border border-[#dce5dc] px-3 py-2 text-sm font-semibold text-[#526257] sm:inline-flex" onClick={logout} type="button">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-[#315642] hover:bg-[#eff4ed] sm:inline-flex" to="/login">
                    Log in
                  </Link>
                  <Link className="rounded-xl bg-[#205b45] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#174b38]" to="/register">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-6 border-t border-[#edf0eb] py-2 text-xs font-medium text-[#68756b] md:hidden">
            <a className="hover:text-[#205b45]" href="#home">Home</a>
            <a className="hover:text-[#205b45]" href="#how-it-works">How it works</a>
            <a className="hover:text-[#205b45]" href="#about">About</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="landing-hero relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:py-28" id="home">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#dce9dc] bg-[#f0f5ef] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#477153]">
              <Leaf aria-hidden="true" size={15} /> A repair-first community
            </p>
            <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.055em] text-[#20372b] sm:text-6xl lg:text-[4.5rem]">
              Make repair the <span className="text-[#4d8664]">first choice.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#68786c]">
              Find a trusted local repairer, compare clear quotes, and give your laptop or smartphone a longer life.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#205b45] px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#205b45]/10 transition hover:-translate-y-0.5 hover:bg-[#174b38]" to={primaryPath}>
                Find a repair <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d7e2d7] bg-white px-5 py-3.5 text-sm font-semibold text-[#345b43] transition hover:border-[#9db8a2]" to={partnerPath}>
                Become a repair partner <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <a className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-[#829086] hover:text-[#42684e]" href="#how-it-works">
              See how it works <ArrowDown aria-hidden="true" size={15} />
            </a>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -left-8 top-12 size-28 rounded-full bg-[#e8f0e5]" />
            <div className="absolute -right-7 bottom-4 size-36 rounded-full bg-[#e9f2ed]" />
            <div className="relative rounded-[2rem] border border-[#e1e9df] bg-[#f1f5ee] p-5 shadow-[0_26px_75px_-45px_rgba(27,73,50,0.42)] sm:p-8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7b8b7c]">A better kind of device care</span>
                <span className="grid size-9 place-items-center rounded-full bg-white text-[#4c7b5e]"><Leaf aria-hidden="true" size={17} /></span>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white p-5 shadow-sm">
                  <span className="grid size-11 place-items-center rounded-xl bg-[#eff5ed] text-[#477454]"><Laptop aria-hidden="true" size={23} /></span>
                  <p className="mt-7 text-sm font-semibold text-[#33483a]">Laptops</p>
                  <p className="mt-1 text-xs text-[#8a978c]">Keep work moving</p>
                </div>
                <div className="rounded-2xl bg-white p-5 shadow-sm">
                  <span className="grid size-11 place-items-center rounded-xl bg-[#f4f0e8] text-[#8d7443]"><Smartphone aria-hidden="true" size={22} /></span>
                  <p className="mt-7 text-sm font-semibold text-[#33483a]">Smartphones</p>
                  <p className="mt-1 text-xs text-[#8a978c]">Stay connected</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#205b45] p-5 text-white">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"><Recycle aria-hidden="true" size={20} /></span>
                <div>
                  <p className="text-sm font-semibold">Repair More. Waste Less.</p>
                  <p className="mt-1 text-xs text-[#c8ddce]">A practical step toward a longer-lasting tech life.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#dfeade] bg-[#f4f8f2]" id="how-it-works">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#548063]">Simple by design</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#23372e] sm:text-4xl">A clearer path from broken to better.</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article className="rounded-2xl border border-[#e7ece5] bg-[#fbfcf9] p-6 sm:p-7" key={step.number}>
                  <span className="text-xs font-semibold tracking-[0.14em] text-[#78a083]">{step.number}</span>
                  <h3 className="mt-6 text-lg font-semibold text-[#304638]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#768279]">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2" id="about">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#548063]">For people who need a fix</p>
            <h2 className="mt-3 max-w-lg text-3xl font-semibold tracking-tight text-[#23372e] sm:text-4xl">Confidence before you hand it over.</h2>
            <ul className="mt-8 space-y-4">
              {['Compare real provider quotes in one place', 'See estimated timing and warranty details up front', 'Follow progress all the way through collection'].map((benefit) => (
                <li className="flex items-start gap-3 text-sm leading-6 text-[#68776d]" key={benefit}>
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#e8f1e8] text-[#397050]"><Check aria-hidden="true" size={13} /></span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[1.75rem] bg-gradient-to-br from-[#e7f2e8] via-[#edf3eb] to-[#dcece0] p-7 shadow-[0_24px_70px_-52px_rgba(27,73,50,0.5)] sm:p-9">
            <span className="grid size-12 place-items-center rounded-2xl bg-white text-[#417353]"><Wrench aria-hidden="true" size={22} /></span>
            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.16em] text-[#548063]">For local repair businesses</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#2b4434]">Meet customers ready to repair.</h3>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[#6e7c71]">Build trust with a clear business profile, respond to relevant local requests, and keep customers informed as work progresses.</p>
            <Link className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#286344] hover:text-[#174b38]" to={partnerPath}>
              Join as a repair partner <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </section>

        <section className="bg-gradient-to-br from-[#e6f0e5] via-[#f2f6ef] to-[#edf4ee]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 sm:py-24 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#548063]">Good for your gear, gentler on the planet</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#23372e] sm:text-4xl">The most sustainable device can be the one you already own.</h2>
              <p className="mt-5 text-sm leading-7 text-[#6e7c71]">FixForward makes it easier to explore repair before replacement. Extend the useful life of your devices with local expertise and transparent choices.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e2e8de] bg-white p-6">
                <Laptop aria-hidden="true" className="text-[#477454]" size={23} />
                <h3 className="mt-5 font-semibold text-[#304638]">Laptops</h3>
                <p className="mt-2 text-sm leading-6 text-[#7a867d]">Get help with the everyday devices you rely on.</p>
              </div>
              <div className="rounded-2xl border border-[#e2e8de] bg-white p-6">
                <Smartphone aria-hidden="true" className="text-[#8d7443]" size={22} />
                <h3 className="mt-5 font-semibold text-[#304638]">Smartphones</h3>
                <p className="mt-2 text-sm leading-6 text-[#7a867d]">Find local support for the device in your pocket.</p>
              </div>
              <div className="rounded-2xl bg-[#205b45] p-6 text-white sm:col-span-2">
                <ShieldCheck aria-hidden="true" className="text-[#c5ddca]" size={22} />
                <p className="mt-4 text-sm font-semibold">Repair-first, people-focused.</p>
                <p className="mt-1 text-sm leading-6 text-[#c7d9cc]">A community built around useful devices, skilled local work, and informed decisions.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e7ece5] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Brand />
            <p className="mt-2 text-xs text-[#87938a]">Repair More. Waste Less.</p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#6d7a70]">
            <a className="hover:text-[#205b45]" href="#home">Home</a>
            <a className="hover:text-[#205b45]" href="#how-it-works">How it works</a>
            <a className="hover:text-[#205b45]" href="#about">About</a>
            <Link className="hover:text-[#205b45]" to="/login">Log in</Link>
            <Link className="hover:text-[#205b45]" to="/register">Create account</Link>
          </nav>
        </div>
        <p className="border-t border-[#eef1ec] py-4 text-center text-xs text-[#9aa39b]">© {currentYear} FixForward</p>
      </footer>
    </div>
  )
}
