/** Start or resume an immutable order and its hosted Stitch Express checkout. */
import type { Config, Context } from '@netlify/functions'
import { stitchConfig, stitchReady, storefrontClosed } from '../lib/env.mts'
import { CheckoutError, priceCart, syncOrderToBobgo, validateCustomer } from '../lib/orders.mts'
import { createStitchClient, LINK_LIFETIME_MS, stitchHostedUrl, type StitchLink } from '../lib/stitch.mts'
import {
  closeStitchOrder, confirmStitchPayment, matchesStitchOrder, matchesStitchSnapshot,
  rememberStitchLink, reserveStitchOrder,
} from '../lib/stitch-orders.mts'

interface CheckoutBody {
  attempt?: string
  items?: Array<{ sku: string; qty: number }>
  customer?: Record<string, string>
}

const noCache = { 'Cache-Control': 'no-store' }
function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: noCache })
}

export default async (request: Request, context: Context) => {
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') ||
    request.headers.get('sec-fetch-site') === 'cross-site') return reply({ error: 'Invalid checkout request.' }, 400)

  try {
    if (storefrontClosed()) throw new CheckoutError('Online ordering is temporarily paused.', 503)
    const config = stitchConfig(context?.deploy?.context)
    if (!stitchReady(config) || !config.returnUrl) {
      throw new CheckoutError('Online payments are temporarily unavailable. Please try again shortly.', 503)
    }

    const body: CheckoutBody | null = await request.json().catch(() => null)
    if (!body || typeof body.attempt !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.attempt)) {
      throw new CheckoutError('Refresh your checkout page before trying again.')
    }
    const cart = priceCart(body.items ?? [])
    const customer = validateCustomer(body.customer ?? {})
    const { order, owner } = await reserveStitchOrder(config.gateway, body.attempt.toLowerCase(), customer, cart)
    const paid = () => reply({ status: 'paid', reference: order.reference })
    if (order.status === 'paid' || order.status === 'refunded') return paid()

    const expires = new Date((order.createdAt?.getTime() ?? Date.now()) + LINK_LIFETIME_MS)
    const client = createStitchClient(config)
    let link: StitchLink | undefined
    if (owner) {
      link = await client.createLink({
        amount: order.totalCents,
        name: customer.name,
        email: customer.email,
        merchantReference: order.reference,
        expiresAt: expires,
      })
    } else if (order.gatewayReference) {
      link = await client.getLink(order.gatewayReference)
    } else {
      // Do not POST again if the first attempt did not return a URL. The
      // payment link could exist even if the connection to Stitch dropped.
      link = await client.findLink(order.reference)
    }

    if (!link && Date.now() < expires.getTime() + 60_000) {
      return reply({
        error: 'We couldn’t retrieve your payment link yet. Please wait a moment and try again.',
        reference: order.reference,
      }, 503)
    }
    if (link) {
      if (!matchesStitchOrder(order, config.gateway, link)) {
        throw new CheckoutError('The payment link does not match your order. Please contact us.', 409)
      }
      await rememberStitchLink(order, link)
      if (link.status === 'PAID') {
        if (link.paymentId && await confirmStitchPayment({
          order, gateway: config.gateway, link, paymentId: link.paymentId,
          client, eventId: `verify:${link.paymentId}`,
          onLivePaid: (id) => context.waitUntil(syncOrderToBobgo(id).catch(() => false)),
        })) return paid()
        return reply({ error: 'Stitch is still confirming this payment. Please don’t pay again.', reference: order.reference }, 503)
      }
    }
    if (!link || link.status === 'EXPIRED' || link.status === 'CANCELLED') {
      await closeStitchOrder(order)
      return reply({ status: 'closed', error: 'Your previous payment link has closed. Select Pay again to start a new one.' }, 410)
    }
    if (!(await matchesStitchSnapshot(order, customer, cart))) {
      return reply({
        error: 'Your bag or delivery details changed. An earlier payment link is still open. Restore those details to resume it, or wait until it expires (30 minutes from checkout) before paying for the updated bag.',
        reference: order.reference,
      }, 409)
    }
    return reply({
      reference: order.reference, gateway: 'stitch', method: 'GET',
      action: stitchHostedUrl(link.link, config.returnUrl), totalCents: order.totalCents,
    })
  } catch (error) {
    if (error instanceof CheckoutError) return reply({ error: error.message }, error.status)
    // Schema errors or provider responses can contain customer details —
    // never log their bodies, tokens or checkout URLs.
    console.error('Stitch checkout could not start', {
      kind: error instanceof Error ? error.name : 'Unknown',
    })
    return reply({ error: 'We could not open secure payment. Please wait a moment and try again.' }, 503)
  }
}

export const config: Config = { path: '/api/checkout', method: ['POST'] }
