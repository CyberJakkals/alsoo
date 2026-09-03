import { useState } from 'react'
import { Field, FormSuccess, Honeypot } from './Field'
import { isValidEmail, submitToNetlify, type FormState } from '@/lib/forms'

const FORM_NAME = 'contact'

const interests = [
  'Just saying hello',
  'A question about the range',
  'An order or delivery',
  'Stocking ALSOO. in my shop',
  'Hotels, venues and events',
  'Press or collaborations',
]

interface Errors {
  name?: string
  email?: string
  message?: string
}

export function ContactForm() {
  const [state, setState] = useState<FormState>('idle')
  const [errors, setErrors] = useState<Errors>({})

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const next: Errors = {}

    const name = String(data.get('name') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const message = String(data.get('message') ?? '').trim()

    if (name.length < 2) next.name = 'Please tell us what to call you.'
    if (!isValidEmail(email)) next.email = 'We need a working email to reply to.'
    if (message.length < 10) next.message = 'A sentence or two is plenty — just a little more.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setState('submitting')
    try {
      await submitToNetlify(FORM_NAME, form)
      setState('success')
    } catch {
      setState('error')
    }
  }

  if (state === 'success') {
    return (
      <FormSuccess title="Message received.">
        Thanks for getting in touch. A real person reads these and you will hear
        back within one working day.
      </FormSuccess>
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
      className="grid gap-5 sm:grid-cols-2"
    >
      <input type="hidden" name="form-name" value={FORM_NAME} />
      <Honeypot />

      <Field label="Name" name="name" error={errors.name}>
        <input
          id="name"
          name="name"
          type="text"
          className="field"
          placeholder="Thandi Mokoena"
          autoComplete="name"
          aria-invalid={errors.name ? 'true' : undefined}
        />
      </Field>

      <Field label="I'm interested in" name="interest">
        <select id="interest" name="interest" className="field" defaultValue={interests[1]}>
          {interests.map((interest) => (
            <option key={interest} value={interest}>
              {interest}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Email" name="email" error={errors.email} className="sm:col-span-2">
        <input
          id="email"
          name="email"
          type="email"
          className="field"
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={errors.email ? 'true' : undefined}
        />
      </Field>

      <Field label="Message" name="message" error={errors.message} className="sm:col-span-2">
        <textarea
          id="message"
          name="message"
          className="field"
          placeholder="Tell us what you need — the more detail, the better we can help."
          aria-invalid={errors.message ? 'true' : undefined}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn" disabled={state === 'submitting'}>
          {state === 'submitting' ? 'Sending' : 'Send message'}
        </button>
        {state === 'error' ? (
          <p className="field-error !mt-0" role="alert">
            That did not go through. Please try again, or email us directly.
          </p>
        ) : null}
      </div>
    </form>
  )
}
