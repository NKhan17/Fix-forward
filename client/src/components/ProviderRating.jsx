import { Star } from 'lucide-react'

export default function ProviderRating({ rating }) {
  if (!rating?.count) {
    return <p className="text-xs text-[#728177]">No reviews yet</p>
  }

  return (
    <div aria-label={`${rating.average} out of 5 stars from ${rating.count} reviews`} className="inline-flex items-center gap-1.5 text-sm">
      <Star aria-hidden="true" className="fill-[#d4a638] text-[#d4a638]" size={15} />
      <span className="font-semibold text-[#33483a]">{Number(rating.average).toFixed(1)}</span>
      <span className="text-xs text-[#728177]">({rating.count} {rating.count === 1 ? 'review' : 'reviews'})</span>
    </div>
  )
}
