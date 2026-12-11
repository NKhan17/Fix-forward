import { Eye, EyeOff } from 'lucide-react'
import { useId, useState } from 'react'

export default function PasswordField({ label = 'Password', ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const inputId = useId()

  return (
    <div className="block text-sm font-medium text-[var(--slate-800)]">
      <label htmlFor={inputId}>{label}</label>
      <span className="relative mt-2 block">
        <input
          {...inputProps}
          className="form-input mt-0 pr-12"
          id={inputId}
          type={visible ? 'text' : 'password'}
        />
        <button
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-[var(--slate-600)] transition hover:text-[var(--royal-800)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--royal-600)]"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
        </button>
      </span>
    </div>
  )
}
