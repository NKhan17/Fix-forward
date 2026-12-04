export default function SectionHeading({ title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-[#2b4033]">{title}</h2>
        {description && <p className="mt-1 text-sm text-[#7b887e]">{description}</p>}
      </div>
      {action}
    </div>
  )
}
