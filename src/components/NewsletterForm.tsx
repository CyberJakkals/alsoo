import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { isValidEmail, submitToNetlify, type FormState } from '@/lib/forms'

const FORM_NAME = 'launch-list'

interface NewsletterFormProps {
  /** `bar` is the compact footer field; `panel` is the full-width band. */
  variant?: 'bar' | 'panel'
  source?: string
}

export function NewsletterForm({
  variant = 'bar',
  source = 'footer',
}: NewsletterFormProps) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<FormState>('idle')
  const [error, setError] = useState<string | null>(null)
  const onDark = variant === 'panel'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isValidEmail(email)) {
      setError('That email address does not look quite right.')
      return
    }
    setError(null)
    setState('submitting')
    try {
      await submitToNetlify(FORM_NAME, event.currentTarget)
      setState('success')
      setEmail('')
    } catch {
      setState('error')
      setError('Something went wrong on our side. Try again in a moment?')
    }
  }

  if (state === 'success') {
    return (
      <p
        className={`flex items-start gap-2.5 text-sm ${onDark ? 'text-cream' : 'text-ink-soft'}`}
        role="status"
      >
        <Check size={18} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
        You are on the list. We will only email when there is something worth
        saying — no drip campaign, promise.
      </p>
    )
  }

  return (
    <form
      name={FORM_NAME}
      method="POST"
      data-netlify="true"
      netlify-honeypot="bot-field"
      onSubmit={handleSubmit}
      noValidate
    >
      <input type="hidden" name="form-name" value={FORM_NAME} />
      <input type="hidden" name="source" value={source} />
      <p className="hidden">
        <label>
          Leave this empty
          <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      <div className={onDark ? 'flex flex-col gap-3 sm:flex-row' : 'flex gap-2'}>
        <label className="sr-only" htmlFor={`newsletter-${source}`}>
          Email address
        </label>
        <input
          id={`newsletter-${source}`}
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={error ? 'true' : undefined}
          className={`field flex-1 ${
            onDark
              ? 'border-cream/25 bg-transparent text-cream placeholder:text-cream/45 focus:border-cream focus:shadow-none'
              : ''
          }`}
          required
        />
        <button
          type="submit"
          className={`btn ${onDark ? 'btn-light' : ''} ${variant === 'bar' ? 'btn-sm px-4' : ''}`}
          disabled={state === 'submitting'}
        >
          {state === 'submitting' ? (
            'Sending'
          ) : variant === 'bar' ? (
            <ArrowRight size={16} strokeWidth={2} aria-label="Subscribe" />
          ) : (
            'Join the list'
          )}
        </button>
      </div>

      {error ? (
        <p className={`field-error ${onDark ? 'text-cream/85' : ''}`} role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
