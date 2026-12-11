import { Star } from 'lucide-react'

export default function ProviderRating({ rating }) {
  if (!rating?.count) {
    return <p className="text-xs text-[var(--slate-600)]">No reviews yet</p>
  }

  return (
    <div aria-label={`${rating.average} out of 5 stars from ${rating.count} reviews`} className="inline-flex items-center gap-1.5 text-sm">
      <Star aria-hidden="true" className="fill-[#d4a638] text-[#d4a638]" size={15} />
      <span className="font-semibold text-[var(--royal-800)]">{Number(rating.average).toFixed(1)}</span>
      <span className="text-xs text-[var(--slate-600)]">({rating.count} {rating.count === 1 ? 'review' : 'reviews'})</span>
    </div>
  )
}
