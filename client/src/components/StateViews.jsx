import { AlertCircle, LoaderCircle } from 'lucide-react'

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm font-medium text-[var(--slate-600)]">
      <LoaderCircle aria-hidden="true" className="animate-spin text-[var(--royal-800)]" size={20} />
      {label}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
        <div className="flex-1">
          <p>{message}</p>
          {onRetry && (
            <button className="mt-3 font-semibold underline underline-offset-2" onClick={onRetry} type="button">
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--slate-200)] surface-raised px-6 py-10 text-center">
      <h3 className="font-semibold text-[var(--slate-800)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--slate-600)]">{description}</p>
      {action}
    </div>
  )
}
