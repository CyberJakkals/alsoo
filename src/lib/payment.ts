/**
 * Handing the customer over to Payfast, and getting them back.
 *
 * Payfast is off-site, so paying always means leaving alsoo.co.za. That makes
 * the return trip a first-class part of the flow rather than an edge case, and
 * it is where naive checkouts break: the customer taps back out of Payfast,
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
 *   · the bag and the delivery address live in localStorage, and the order
 *     keeps its reference, so trying again resumes rather than restarts.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

export interface Handoff {
  reference: string
  gateway: string
  action: string
  fields?: Record<string, string>
  totalCents: number
}

export interface CheckoutRequest {
  reference?: string | null
  items: Array<{ sku: string; qty: number }>
  customer: Record<string, string>
}

export type HandoffState = 'idle' | 'starting' | 'leaving' | 'error'

/** How long to wait for the browser to actually leave before offering a link. */
const LEAVE_TIMEOUT_MS = 9000

/**
 * Sends the customer to Payfast.
 *
 * A real form POST rather than a query string: the browser records it as an
 * ordinary navigation, so pressing back returns to the checkout as a plain GET
 * with no "confirm resubmission" dialog in the way.
 */
function leaveFor(handoff: Handoff) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = handoff.action
  form.hidden = true
  for (const [name, value] of Object.entries(handoff.fields ?? {})) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = value
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
}

export function usePaymentHandoff() {
  const [state, setState] = useState<HandoffState>('idle')
  const [error, setError] = useState<string | null>(null)
  /** Set when the redirect did not take. Renders a link the customer can use. */
  const [stalled, setStalled] = useState<Handoff | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const unstick = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    setState((current) => (current === 'idle' || current === 'error' ? current : 'idle'))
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
    ): Promise<Handoff | null> => {
      setError(null)
      setStalled(null)
      setState('starting')

      let handoff: Handoff
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        })
        const body = (await response.json().catch(() => ({}))) as
          | Handoff
          | { error?: string }

        if (!response.ok) {
          const message =
            ('error' in body && body.error) ||
            'We could not start your payment. Please try again.'
          setError(message)
          setState('error')
          return null
        }
        handoff = body as Handoff
      } catch {
        setError('We could not reach the payment service. Check your connection and try again.')
        setState('error')
        return null
      }

      // Recorded before leaving, so a customer who comes back is resuming this
      // order rather than opening a second one.
      onHandoff?.(handoff)

      setState('leaving')
      timer.current = setTimeout(() => {
        setStalled(handoff)
        setState('idle')
      }, LEAVE_TIMEOUT_MS)

      leaveFor(handoff)
      return handoff
    },
    [],
  )

  const retry = useCallback((handoff: Handoff) => {
    setStalled(null)
    setState('leaving')
    leaveFor(handoff)
  }, [])

  return { state, error, stalled, start, retry, reset: unstick, setError }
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
