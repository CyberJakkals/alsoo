/**
 * Handing the customer over to hosted checkout, and getting them back.
 *
 * Paying always means leaving alsoo.co.za. That makes
 * the return trip a first-class part of the flow rather than an edge case, and
 * it is where naive checkouts break: the customer taps back out of Stitch,
 * the browser restores the page from its back/forward cache exactly as it was
 * — mid-redirect, spinner still turning, button still disabled — and they are
 * stuck on a dead screen with no way to try again.
 *
 * Three things prevent that here:
 *
 *   · every route back into the page resets the button. A bfcache restore
 *     fires `pageshow` with `persisted`, a tab switch fires `visibilitychange`,
 *     and the back button fires `popstate`. All three unstick it.
 *   · a timeout unsticks it anyway, in case a redirect was blocked outright,
 *     and offers a link the customer can click themselves.
 *   · the bag and the delivery address live in localStorage, and the server
 *     receives the private attempt key so it can decide whether to resume.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { parseStitchHostedUrl } from './stitch-url'

export interface Handoff {
  reference: string
  totalCents: number
  gateway: 'stitch'
  method: 'GET'
  action: string
}

/** Validate the off-site destination before saving the order or navigating. */
export function parseHandoff(body: unknown): Handoff {
  if (!body || typeof body !== 'object') throw new Error('Missing payment instructions')
  const { reference, totalCents, gateway, method, action, checkoutOrigin } = body as Record<string, unknown>
  if (
    typeof reference !== 'string' || !/^ALS-[A-Z0-9]{6}$/.test(reference) ||
    typeof totalCents !== 'number' || !Number.isSafeInteger(totalCents) || totalCents <= 0 ||
    typeof action !== 'string'
  ) throw new Error('Invalid payment instructions')

  if (gateway === 'stitch' && method === 'GET') {
    const url = parseStitchHostedUrl(action, typeof checkoutOrigin === 'string' ? checkoutOrigin : '')
    if (checkoutOrigin !== undefined && checkoutOrigin !== url.origin) throw new Error('Unexpected checkout origin')
    return { reference, totalCents, gateway, method, action: url.href }
  }
  throw new Error('Unknown payment destination')
}

export interface CheckoutRequest {
  items: Array<{ sku: string; qty: number }>
  customer: Record<string, string>
}

const ATTEMPT_KEY = 'alsoo.stitch-attempt.v1'
let currentAttempt: string | null = null

function getAttempt(): string {
  try {
    const saved = window.localStorage.getItem(ATTEMPT_KEY)
    if (saved && /^[a-f0-9-]{36}$/i.test(saved)) {
      currentAttempt = saved
      return saved
    }
  } catch { /* storage may be unavailable */ }
  currentAttempt ??= crypto.randomUUID()
  try { window.localStorage.setItem(ATTEMPT_KEY, currentAttempt) } catch { /* same-tab fallback */ }
  return currentAttempt
}

export function forgetStitchAttempt() {
  currentAttempt = null
  try { window.localStorage.removeItem(ATTEMPT_KEY) } catch { /* storage may be unavailable */ }
}

export type HandoffState = 'idle' | 'starting' | 'leaving' | 'error'

/** How long to wait for the browser to actually leave before offering a link. */
const LEAVE_TIMEOUT_MS = 9000

function leaveFor(handoff: Handoff) {
  window.location.assign(handoff.action)
}

export function usePaymentHandoff() {
  const [state, setState] = useState<HandoffState>('idle')
  const [error, setError] = useState<string | null>(null)
  /** Set when the redirect did not take. Renders a link the customer can use. */
  const [stalled, setStalled] = useState<Handoff | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requesting = useRef(false)

  const unstick = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    setState((current) => (current === 'idle' || current === 'error' ? current : 'idle'))
  }, [])

  const open = useCallback((handoff: Handoff) => {
    if (timer.current) clearTimeout(timer.current)
    setStalled(null)
    setState('leaving')
    timer.current = setTimeout(() => {
      timer.current = null
      setStalled(handoff)
      setState('idle')
    }, LEAVE_TIMEOUT_MS)

    try {
      leaveFor(handoff)
    } catch {
      clearTimeout(timer.current)
      timer.current = null
      setStalled(handoff)
      setState('idle')
    }
  }, [])

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      // Restored from the back/forward cache — the page is frozen mid-redirect.
      if (event.persisted) unstick()
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') unstick()
    }
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('popstate', unstick)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('popstate', unstick)
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [unstick])

  const start = useCallback(
    async (
      request: CheckoutRequest,
      onHandoff?: (handoff: Handoff) => void,
      onPaid?: (reference: string) => void,
    ): Promise<Handoff | null> => {
      if (requesting.current) return null
      requesting.current = true
      setError(null)
      setStalled(null)
      setState('starting')

      let handoff: Handoff
      try {
        const attempt = getAttempt()
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...request, attempt }),
        })
        const body: unknown = await response.json().catch(() => null)

        if (!response.ok) {
          if (response.status === 410 && body && typeof body === 'object' &&
            'status' in body && body.status === 'closed' && getAttempt() === attempt) forgetStitchAttempt()
          const message =
            body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
              ? body.error
              : 'We could not start your payment. Please try again.'
          setError(message)
          setState('error')
          return null
        }
        if (body && typeof body === 'object' && 'status' in body && body.status === 'paid' &&
          'reference' in body && typeof body.reference === 'string' && /^ALS-[A-Z0-9]{6}$/.test(body.reference)) {
          if (getAttempt() === attempt) forgetStitchAttempt()
          setState('idle')
          onPaid?.(body.reference)
          return null
        }
        handoff = parseHandoff(body)
      } catch {
        setError('We could not open secure payment. Please try again.')
        setState('error')
        return null
      } finally {
        requesting.current = false
      }

      // Recorded before leaving, so we can look up the order on return.
      onHandoff?.(handoff)

      open(handoff)
      return handoff
    },
    [open],
  )

  return { state, error, stalled, start, retry: open, reset: unstick, setError }
}

/**
 * Form values that outlive a trip to a payment gateway.
 *
 * Typing out a delivery address is the most effortful thing anyone does on
 * this site. Losing it because a payment was abandoned is the fastest way to
 * lose the sale as well.
 */
export function useStickyForm<T extends Record<string, string>>(
  key: string,
  initial: T,
): [T, (patch: Partial<T>) => void, boolean] {
  const [values, setValues] = useState<T>(initial)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw) {
        const saved = JSON.parse(raw) as Partial<T>
        setValues((current) => ({ ...current, ...saved }))
      }
    } catch {
      // Nothing worth recovering; carry on with an empty form.
    }
    setReady(true)
  }, [key])

  const update = useCallback(
    (patch: Partial<T>) => {
      setValues((current) => {
        const next = { ...current, ...patch }
        try {
          window.localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // Ignore — an unsaved form is better than a broken keystroke.
        }
        return next
      })
    },
    [key],
  )

  return [values, update, ready]
}
