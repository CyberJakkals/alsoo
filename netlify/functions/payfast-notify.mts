/**
 * POST /api/payments/payfast/notify — Payfast Instant Transaction Notification.
 *
 * This, not the customer's return trip through the browser, is what marks an
 * order paid. Four checks have to pass before we believe it, per Payfast's
 * integration guide:
 *
 *   1. the signature over the posted fields matches our salt passphrase
 *   2. the request came from one of Payfast's published hosts
 *   3. Payfast itself confirms the notification when we hand it back
 *   4. the amount Payfast collected matches what the order says it should be
 *
 * A 200 is returned for anything we have decided about, including rejections —
 * Payfast retries on any other status, and retrying a forged notification for
 * four days achieves nothing. Genuine faults on our side return 500 so that
 * the retry schedule can do its job.
 *
 * A paid order is also handed to Bob Go for fulfilment from here, on a strictly
 * best-effort basis. See the comment at that call.
 */

import type { Config, Context } from '@netlify/functions'
import { payfastConfig, payfastReady } from '../lib/env.mts'
import {
  isPayfastIp,
  mapPayfastStatus,
  validateWithPayfast,
  verifyItnSignature,
} from '../lib/payfast.mts'
import {
  applyPaymentResult,
  findOrder,
  recordPaymentEvent,
  syncOrderToBobgo,
} from '../lib/orders.mts'

export default async (request: Request, context: Context) => {
  const config = payfastConfig()
  if (!payfastReady(config)) {
    console.error('Payfast ITN arrived but Payfast is not configured')
    return new Response('OK', { status: 200 })
  }

  const rawBody = await request.text()
  const posted: Record<string, string> = {}
  for (const [key, value] of new URLSearchParams(rawBody)) posted[key] = value

  const reference = posted.m_payment_id ?? ''
  const eventId = posted.pf_payment_id || `${reference}:${posted.payment_status ?? 'unknown'}`

  if (!verifyItnSignature(posted, config.passphrase)) {
    console.warn('Payfast ITN rejected: signature mismatch', { reference })
    return new Response('OK', { status: 200 })
  }

  const ip =
    context.ip ??
    request.headers.get('x-nf-client-connection-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    null
  if (!(await isPayfastIp(ip))) {
    console.warn('Payfast ITN rejected: unrecognised source', { reference })
    return new Response('OK', { status: 200 })
  }

  if (!(await validateWithPayfast(rawBody, config))) {
    console.warn('Payfast ITN rejected: Payfast did not confirm it', { reference })
    return new Response('OK', { status: 200 })
  }

  try {
    const order = await findOrder(reference)
    if (!order || order.gateway !== 'payfast') {
      console.warn('Payfast ITN for an unknown order', { reference })
      return new Response('OK', { status: 200 })
    }

    const grossCents = Math.round(Number(posted.amount_gross ?? '0') * 100)
    const status = mapPayfastStatus(posted.payment_status ?? '')

    const isNew = await recordPaymentEvent({
      orderId: order.id,
      gateway: 'payfast',
      eventId,
      status,
      amountCents: grossCents,
      payload: posted,
    })
    // A repeat delivery of something already applied. Acknowledge and stop.
    if (!isNew) return new Response('OK', { status: 200 })

    if (status === 'paid' && Math.abs(grossCents - order.totalCents) > 1) {
      console.error('Payfast ITN rejected: amount mismatch', {
        reference,
        grossCents,
        expected: order.totalCents,
      })
      return new Response('OK', { status: 200 })
    }

    await applyPaymentResult({
      orderId: order.id,
      status,
      gatewayReference: posted.pf_payment_id,
    })

    // Money in, so the parcel becomes someone's job. Bob Go gets the order so
    // it appears in the fulfilment portal with the address already on it.
    //
    // This never affects the response. Payfast is owed a 200 for a
    // notification we have accepted, and re-delivering it would not help: the
    // event is already recorded, so the retry would short-circuit above and
    // never reach this line. A failure here is picked up by the sweep in
    // `bobgo-sync.mts` instead.
    if (status === 'paid') {
      await syncOrderToBobgo(order.id).catch((error: unknown) => {
        console.error('Bob Go push threw after a paid ITN', error)
      })
    }

    return new Response('OK', { status: 200 })
  } catch (error) {
    console.error('Payfast ITN could not be processed', error)
    // Ours to fix — let Payfast try again.
    return new Response('Error', { status: 500 })
  }
}

export const config: Config = {
  path: '/api/payments/payfast/notify',
  method: ['POST'],
}
