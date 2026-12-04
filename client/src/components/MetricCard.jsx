export default function MetricCard({ label, value, detail, icon: Icon }) {
  return (
    <article className="rounded-2xl border border-[#e4eae2] bg-white p-5 shadow-[0_8px_24px_-22px_rgba(27,73,50,0.3)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#748178]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#263b2e]">{value}</p>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-[#eff5ed] text-[#437252]">
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      {detail && <p className="mt-3 text-xs leading-5 text-[#8a968c]">{detail}</p>}
    </article>
  )
}
