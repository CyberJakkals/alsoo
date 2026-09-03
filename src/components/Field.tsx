import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  name: string
  children: ReactNode
  error?: string
  className?: string
  optional?: boolean
}

export function Field({
  label,
  name,
  children,
  error,
  className = '',
  optional = false,
}: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={name} className="u-label mb-2 block text-ink-soft">
        {label}
        {optional ? <span className="ml-1.5 normal-case tracking-normal opacity-55">(optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function Honeypot() {
  return (
    <p className="hidden">
      <label>
        Leave this empty
        <input name="bot-field" tabIndex={-1} autoComplete="off" />
      </label>
    </p>
  )
}

interface SuccessProps {
  title: string
  children: ReactNode
}

export function FormSuccess({ title, children }: SuccessProps) {
  return (
    <div className="border border-ink bg-paper p-8 lg:p-10" role="status">
      <h3 className="u-display u-d3">{title}</h3>
      <p className="u-lede mt-3">{children}</p>
    </div>
  )
}
