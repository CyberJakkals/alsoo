import { useState } from 'react'
import { Field, FormSuccess, Honeypot } from './Field'
import { isValidEmail, submitToNetlify, type FormState } from '@/lib/forms'

const FORM_NAME = 'hospitality'

const venueTypes = [
  'Hotel or lodge',
  'Guesthouse, Airbnb or self-catering',
  'Restaurant or café',
  'Gym, studio or wellness space',
  'Event, conference or activation',
  'Corporate office',
  'Retail or deli',
  'Something else',
]

interface Errors {
  name?: string
  business?: string
  email?: string
}

export function HospitalityForm() {
  const [state, setState] = useState<FormState>('idle')
  const [errors, setErrors] = useState<Errors>({})

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const next: Errors = {}

    if (String(data.get('name') ?? '').trim().length < 2) {
      next.name = 'Please add your name.'
    }
    if (String(data.get('business') ?? '').trim().length < 2) {
      next.business = 'Which business are you enquiring for?'
    }
    if (!isValidEmail(String(data.get('email') ?? ''))) {
      next.email = 'We need a working email to send you a quote.'
    }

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
      <FormSuccess title="Enquiry in. Thank you.">
        We will come back to you within one working day with formats, volumes
        and trade pricing for your space.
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

      <Field label="Your name" name="name" error={errors.name}>
        <input
          id="name"
          name="name"
          type="text"
          className="field"
          placeholder="Sipho Dlamini"
          autoComplete="name"
          aria-invalid={errors.name ? 'true' : undefined}
        />
      </Field>

      <Field label="Business or venue" name="business" error={errors.business}>
        <input
          id="business"
          name="business"
          type="text"
          className="field"
          placeholder="The Wildflower Guesthouse"
          autoComplete="organization"
          aria-invalid={errors.business ? 'true' : undefined}
        />
      </Field>

      <Field label="Email" name="email" error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          className="field"
          placeholder="you@yourvenue.co.za"
          autoComplete="email"
          aria-invalid={errors.email ? 'true' : undefined}
        />
      </Field>

      <Field label="City" name="city">
        <input
          id="city"
          name="city"
          type="text"
          className="field"
          placeholder="Cape Town"
          autoComplete="address-level2"
        />
      </Field>

      <Field label="Type of space" name="venue-type">
        <select id="venue-type" name="venue-type" className="field" defaultValue={venueTypes[0]}>
          {venueTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Roughly how many flasks a month" name="volume" optional>
        <input
          id="volume"
          name="volume"
          type="text"
          className="field"
          placeholder="Not sure yet"
        />
      </Field>

      <Field label="Anything else we should know" name="message" optional className="sm:col-span-2">
        <textarea
          id="message"
          name="message"
          className="field"
          placeholder="Guest numbers, which formats appeal, whether you want branded flasks — anything helps."
        />
      </Field>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn" disabled={state === 'submitting'}>
          {state === 'submitting' ? 'Sending' : 'Send enquiry'}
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
