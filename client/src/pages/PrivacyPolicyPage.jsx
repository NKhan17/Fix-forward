import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

const sections = [
  {
    title: 'Data we collect',
    items: [
      'Account information: name, email address, password hash, role and policy acceptance timestamps.',
      'Customer profile data: saved address and optional account corrections.',
      'Repair data: device details, descriptions, repair-specific addresses, uploaded images, quotations, progress updates and reviews.',
      'Vendor data: business details, contact number, shop address, service categories, service areas, logo, verification status and review summary.',
      'Security and troubleshooting data: request IDs, request paths, status codes, rate-limit events and other operational logs.',
      'Location lookup data: coordinates are sent only after an explicit location button click. Coordinates are rounded before public Nominatim requests and are not stored in profile records.',
    ],
  },
  {
    title: 'How we use data',
    items: [
      'Create and maintain accounts and role permissions.',
      'Connect customers with appropriate repair providers and match repair addresses to service coverage.',
      'Process quotations, repair status updates, collection confirmation and provider reviews.',
      'Provide address lookup, fraud prevention, abuse controls, support and troubleshooting.',
      'Display public vendor business information and aggregated rating summaries.',
    ],
  },
  {
    title: 'Third-party processing',
    items: [
      'Vercel serves the frontend application.',
      'Render hosts the backend API.',
      'MongoDB Atlas stores application records.',
      'Cloudinary stores uploaded repair images and provider logos.',
      'OpenStreetMap Nominatim or the configured compatible geocoder receives rounded coordinates for a user-requested reverse-geocode lookup.',
    ],
  },
  {
    title: 'Sharing and visibility',
    items: [
      'Unrelated providers browsing open requests cannot see the customer’s full repair address.',
      'The selected or assigned provider receives the repair-specific address when needed to fulfil the repair.',
      'Public vendor profiles can display business information, service categories, service areas and aggregated ratings.',
      'Private customer profile addresses are not displayed publicly or made searchable.',
    ],
  },
  {
    title: 'Location permission',
    items: [
      'Location access is optional and is requested only after the user clicks “Use my current location”.',
      'Manual address entry remains available, and location permission can be declined.',
      'The detected address remains editable and is not saved until the user confirms and saves it.',
      'The application does not continuously track location or request background location access.',
    ],
  },
  {
    title: 'Retention, access and deletion',
    items: [
      'Information is retained while needed for account operation, repair history, security, dispute handling and legitimate legal or operational requirements.',
      'No fixed retention period is currently approved. The owner must define a documented retention schedule after legal review.',
      'Users can submit access, correction or deletion requests from their account. Deletion requests are reviewed because repairs, quotations, reviews and security records may have legitimate retention needs.',
      'Full deletion is not automatically performed by the current workflow; requests are recorded for owner/admin review.',
    ],
  },
]

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen surface-raised px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link className="inline-flex items-center gap-2 text-sm font-medium text-[var(--slate-600)] hover:text-[var(--royal-800)]" to="/">
          <ArrowLeft aria-hidden="true" size={16} /> Back to home
        </Link>
        <article className="mt-7 rounded-3xl border border-[var(--slate-200)] surface-card p-6 sm:p-9">
          <span className="grid size-12 place-items-center rounded-2xl surface-soft text-[var(--royal-700)]"><ShieldCheck aria-hidden="true" size={22} /></span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--royal-600)]">Version 1.0 · Owner/legal review required</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--navy-950)]">Privacy Policy</h1>
          <p className="mt-3 text-sm leading-7 text-[var(--slate-600)]">This policy describes the current FixForward implementation. It is an operational disclosure, not a legal compliance certification. The owner should review it under India’s Digital Personal Data Protection Act, 2023 and the phased Digital Personal Data Protection Rules, 2025 before public launch.</p>

          <div className="mt-8 space-y-8">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold text-[var(--royal-800)]">{section.title}</h2>
                <ul className="mt-3 space-y-2">
                  {section.items.map((item) => (
                    <li className="text-sm leading-6 text-[var(--slate-600)]" key={item}>• {item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="mt-8 rounded-2xl surface-soft p-5">
            <h2 className="font-semibold text-[var(--royal-800)]">Data requests and contact</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--slate-600)]">Authenticated customers and providers can submit access, correction or deletion requests from their account. A confirmed owner/legal contact address has not been configured in this repository. The owner must configure and verify that contact detail before launch.</p>
          </section>
        </article>
      </div>
    </main>
  )
}
