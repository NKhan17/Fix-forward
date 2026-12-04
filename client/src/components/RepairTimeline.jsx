import { Check, Circle } from 'lucide-react'
import { formatStatus } from '../utils/routes'

const lifecycle = ['REPORTED', 'QUOTED', 'ACCEPTED', 'REPAIRING', 'READY', 'COLLECTED']

export default function RepairTimeline({ status, updates = [] }) {
  const activeStatus = status === 'CANCELLED'
    ? updates.filter((update) => update.toStatus !== 'CANCELLED').at(-1)?.toStatus || 'REPORTED'
    : status
  const currentIndex = lifecycle.indexOf(activeStatus)

  return (
    <ol className="space-y-0">
      {lifecycle.map((step, index) => {
        const update = updates.find((item) => item.toStatus === step)
        const isComplete = currentIndex >= index
        return (
          <li className="relative flex gap-4 pb-6 last:pb-0" key={step}>
            {index < lifecycle.length - 1 && (
              <span className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px ${isComplete ? 'bg-[#7baa8d]' : 'bg-[#dce4dc]'}`} />
            )}
            <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full ${isComplete ? 'bg-[#28664c] text-white' : 'border border-[#cbd6cb] bg-white text-[#9aa69c]'}`}>
              {isComplete ? <Check aria-hidden="true" size={14} /> : <Circle aria-hidden="true" size={8} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-sm font-semibold ${isComplete ? 'text-[#293a30]' : 'text-[#8b978d]'}`}>
                  {formatStatus(step)}
                </p>
                {update && (
                  <time className="text-xs text-[#87938a]" dateTime={update.createdAt}>
                    {new Date(update.createdAt).toLocaleString()}
                  </time>
                )}
              </div>
              {update?.note && <p className="mt-1 text-sm leading-6 text-[#68776d]">{update.note}</p>}
              {update?.actor?.name && <p className="mt-1 text-xs text-[#8a968c]">Updated by {update.actor.name}</p>}
            </div>
          </li>
        )
      })}
      {status === 'CANCELLED' && (
        <li className="mt-2 rounded-xl bg-[#f3efec] px-4 py-3 text-sm font-semibold text-[#756158]">
          Request cancelled
        </li>
      )}
    </ol>
  )
}
