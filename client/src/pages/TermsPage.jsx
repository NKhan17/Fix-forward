import { ArrowLeft, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'

const terms = [
  ['Account responsibilities', 'Users must provide accurate account information, protect their credentials and use FixForward only for lawful repair activity.'],
  ['Customer responsibilities', 'Customers must describe device issues accurately, provide usable repair information and confirm collection only after receiving the device.'],
  ['Provider responsibilities', 'Providers must provide accurate business details, quotations and repair updates. Verification indicates a platform review status, not a guarantee of service quality or legal compliance.'],
  ['Quotations and repair agreements', 'A quotation is an estimate. The actual repair agreement is between the customer and selected provider. FixForward does not automatically guarantee pricing, repair outcomes, warranties or refund commitments.'],
  ['Cancellation and collection', 'Repair cancellation and collection follow the application lifecycle. A customer should review the current status before accepting a quotation or confirming collection.'],
  ['Reviews', 'Reviews must describe a genuine service experience. Abusive, fraudulent or misleading reviews may be restricted or removed after review.'],
  ['Prohibited conduct', 'Do not use FixForward for impersonation, fraud, unauthorized access, harmful uploads, abusive automation, data scraping, service interference or attempts to bypass role restrictions.'],
  ['Platform limitations', 'FixForward provides a connection and workflow platform. It does not replace professional repair advice, contractual terms between users or applicable consumer protections.'],
  ['Third-party services', 'The platform relies on hosting, database, upload and geocoding providers. Their availability and processing terms may affect the service.'],
  ['Suspension and termination', 'Accounts or access may be restricted to protect users, investigate misuse or comply with legitimate operational or legal requirements.'],
  ['Complaints and disputes', 'Users should report complaints through the configured support process. Complaint handling, governing law and dispute resolution require owner/legal review before launch.'],
]

export default function TermsPage() {
  return (
    <main className="min-h-screen surface-raised px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link className="inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-600)] hover:text-[var(--royal-800)]" to="/">
          <ArrowLeft aria-hidden="true" size={16} /> Back to home
        </Link>
        <article className="mt-7 rounded-3xl border border-[var(--slate-200)] surface-card p-6 sm:p-9">
          <span className="grid size-12 place-items-center rounded-2xl surface-soft text-[var(--royal-700)]"><Scale aria-hidden="true" size={22} /></span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">Version 1.0 · Owner/legal review required</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Terms of Service</h1>
          <p className="mt-3 text-sm leading-7 text-[var(--slate-600)]">These terms describe the current application behavior. They are not approved legal guarantees or a complete legal agreement. The owner should review governing law, dispute handling, warranties, liability and consumer protections before launch.</p>
          <div className="mt-8 space-y-6">
            {terms.map(([title, text]) => (
              <section key={title}>
                <h2 className="font-semibold text-[var(--royal-800)]">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">{text}</p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  )
}
