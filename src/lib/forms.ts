/**
 * Netlify Forms submission.
 *
 * Netlify detects forms by scanning static HTML at build time, which never
 * sees React output — so every form here is also declared in
 * `public/__forms.html`. Submissions must be POSTed to that file's path:
 * posting to `/` gets swallowed by the TanStack Start SSR handler and the
 * submission is silently lost.
 */

export const FORMS_ENDPOINT = '/__forms.html'

export type FormState = 'idle' | 'submitting' | 'success' | 'error'

export async function submitToNetlify(
  formName: string,
  form: HTMLFormElement,
): Promise<void> {
  const data = new FormData(form)
  data.set('form-name', formName)

  const response = await fetch(FORMS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data as unknown as Record<string, string>).toString(),
  })

  if (!response.ok) {
    throw new Error(`Form submission failed with status ${response.status}`)
  }
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}
