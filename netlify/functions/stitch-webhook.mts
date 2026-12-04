import type { Config, Context } from '@netlify/functions'
import { stitchConfig, stitchReady } from '../lib/env.mts'
import { confirmStitchPayment, findOrderForStitchLink, findStitchOrder } from '../lib/stitch-orders.mts'
import { createStitchClient, parseStitchPaidEvent, verifyStitchSignature } from '../lib/stitch.mts'
import { syncOrderToBobgo } from '../lib/orders.mts'

export default async (request: Request, context: Context) => {
  const settings = stitchConfig(context?.deploy?.context)
  if (!stitchReady(settings)) return new Response('Temporarily unavailable', { status: 503 })
  if (!request.headers.has('svix-signature')) return new Response('Unauthorized', { status: 401 })
  if (Number(request.headers.get('content-length')) > 32768) return new Response('Payload too large', { status: 413 })
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (bytes.length > 32768) return new Response('Payload too large', { status: 413 })
  const eventId = verifyStitchSignature(request.headers, bytes, settings.webhookSecret)
  if (!eventId) return new Response('Unauthorized', { status: 401 })

  let event: ReturnType<typeof parseStitchPaidEvent>
  try { event = parseStitchPaidEvent(bytes) } catch {
    return new Response('Invalid payment event', { status: 400 })
  }
  if (event.type !== 'LINK') return new Response(null, { status: 204 })
  if (!event.linkId || event.consentId || event.subscriptionId || event.terminalSessionId) {
    return new Response('Invalid payment link event', { status: 400 })
  }
  try {
    const saved = await findStitchOrder(settings.gateway, event.linkId)
    if (saved?.status === 'paid' || saved?.status === 'refunded') return new Response(null, { status: 204 })
    const client = createStitchClient(settings)
    const link = await client.getLink(event.linkId)
    const order = await findOrderForStitchLink(settings.gateway, link)
    if (!order) {
      // This endpoint may also receive other payment-link sales made with
      // the same Express merchant account. They're not ALSOO website orders.
      return new Response(null, { status: 204 })
    }
    if (link.id !== event.linkId || event.amount !== order.totalCents) {
      console.error('Stitch webhook reconciliation mismatch', { reference: order.reference, eventId })
      return new Response('Payment does not match this order', { status: 422 })
    }
    // Stitch can send the signed event before its read API has caught up.
    if (link.status !== 'PAID' || !link.paymentId) return new Response('Payment not yet visible', { status: 503 })
    const confirmed = await confirmStitchPayment({
      order, gateway: settings.gateway, link, paymentId: event.id, eventId, client,
      onLivePaid: (id) => context.waitUntil(syncOrderToBobgo(id).catch(() => false)),
    })
    if (!confirmed) {
      console.error('Stitch payment not confirmed', { reference: order.reference, eventId })
      return new Response('Payment could not be verified', { status: 503 })
    }
    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('Stitch webhook processing failed', { eventId, kind: error instanceof Error ? error.name : 'Unknown' })
    return new Response('Try again', { status: 503 })
  }
}

export const config: Config = { path: '/api/payments/stitch/webhook', method: ['POST'] }
