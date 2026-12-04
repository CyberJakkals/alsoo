/** Start or resume an immutable order and its hosted Stitch Express checkout. */
import type { Config, Context } from '@netlify/functions'
import { ZodError } from 'zod'
import { StitchHostedUrlError } from '../../src/lib/stitch-url.ts'
import { stitchConfig, stitchReady, storefrontClosed } from '../lib/env.mts'
import { CheckoutError, priceCart, syncOrderToBobgo, validateCustomer } from '../lib/orders.mts'
import { createStitchClient, LINK_LIFETIME_MS, StitchError, stitchHostedUrl, type StitchLink } from '../lib/stitch.mts'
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

type CheckoutStage = 'configuration' | 'validate-checkout' | 'reserve-order' |
  'create-link' | 'load-link' | 'search-link' | 'save-link' | 'verify-payment' |
  'close-order' | 'compare-order' | 'hosted-url'

// Path segments are logged only when they are known schema field names.
const STITCH_FIELDS = new Set(['success', 'data', 'accessToken', 'payment', 'payments',
  'id', 'paymentId', 'merchantReference', 'amount', 'status', 'link', 'paidAt', 'type'])

function diagnoseCheckoutFailure(error: unknown, stage: CheckoutStage) {
  if (error instanceof StitchHostedUrlError) {
    return {
      stage, kind: 'stitch', operation: 'hosted-url-validation',
      reason: error.reason, stitchHost: error.stitchHost, pathDepth: error.pathDepth,
    }
  }
  if (error instanceof StitchError) {
    const path = error.operation
    const operation = path === '/api/v1/token' ? 'token' :
      path === '/api/v1/payment-links' ? 'payment-links' :
      path.startsWith('/api/v1/payment-links/') ? 'payment-link-details' :
      path.startsWith('/api/v1/payment/') ? 'payment-details' :
      path === 'response format' ? 'invalid-json' :
      path === 'more than one link matched the order' ? 'multiple-links' : 'unknown'
    return { stage, kind: 'stitch', operation, upstreamStatus: error.status || null }
  }
  if (error instanceof ZodError) {
    const fields = [...new Set(error.issues.map(({ path }) =>
      path.map((part) => typeof part === 'number' ? '[]' :
        typeof part === 'string' && STITCH_FIELDS.has(part) ? part : '?').join('.') || '(root)',
    ))].slice(0, 10)
    return { stage, kind: 'stitch-response-schema', fields }
  }
  if (stage === 'hosted-url') return { stage, kind: 'invalid-hosted-url' }
  const dbStage = ['reserve-order', 'save-link', 'close-order', 'compare-order', 'verify-payment'].includes(stage)
  if (dbStage) {
    // Drizzle wraps the database exception. Only collect a SQLSTATE code,
    // never query text, parameters, connection details or the error message.
    let current = error
    for (let level = 0; current && typeof current === 'object' && level < 4; level++) {
      if ('code' in current && typeof current.code === 'string' && /^[A-Z0-9]{5}$/.test(current.code)) {
        return { stage, kind: 'database', sqlState: current.code }
      }
      current = 'cause' in current ? current.cause : undefined
    }
  }
  return { stage, kind: dbStage ? 'database-or-runtime' : 'unexpected' }
}

export default async (request: Request, context: Context) => {
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') ||
    request.headers.get('sec-fetch-site') === 'cross-site') return reply({ error: 'Invalid checkout request.' }, 400)

  let stage: CheckoutStage = 'configuration'
  try {
    if (storefrontClosed()) throw new CheckoutError('Online ordering is temporarily paused.', 503)
    const config = stitchConfig(context?.deploy?.context)
    if (!stitchReady(config) || !config.returnUrl) {
      throw new CheckoutError('Online payments are temporarily unavailable. Please try again shortly.', 503)
    }

    stage = 'validate-checkout'
    const body: CheckoutBody | null = await request.json().catch(() => null)
    if (!body || typeof body.attempt !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.attempt)) {
      throw new CheckoutError('Refresh your checkout page before trying again.')
    }
    const cart = priceCart(body.items ?? [])
    const customer = validateCustomer(body.customer ?? {})
    stage = 'reserve-order'
    const { order, owner } = await reserveStitchOrder(config.gateway, body.attempt.toLowerCase(), customer, cart)
    const paid = () => reply({ status: 'paid', reference: order.reference })
    if (order.status === 'paid' || order.status === 'refunded') return paid()

    const expires = new Date((order.createdAt?.getTime() ?? Date.now()) + LINK_LIFETIME_MS)
    const client = createStitchClient(config)
    let link: StitchLink | undefined
    if (owner) {
      stage = 'create-link'
      link = await client.createLink({
        amount: order.totalCents,
        name: customer.name,
        email: customer.email,
        merchantReference: order.reference,
        expiresAt: expires,
      })
    } else if (order.gatewayReference) {
      stage = 'load-link'
      link = await client.getLink(order.gatewayReference)
    } else {
      // Do not POST again if the first attempt did not return a URL. The
      // payment link could exist even if the connection to Stitch dropped.
      stage = 'search-link'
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
      stage = 'save-link'
      await rememberStitchLink(order, link)
      if (link.status === 'PAID') {
        stage = 'verify-payment'
        if (link.paymentId && await confirmStitchPayment({
          order, gateway: config.gateway, link, paymentId: link.paymentId,
          client, eventId: `verify:${link.paymentId}`,
          onLivePaid: (id) => context.waitUntil(syncOrderToBobgo(id).catch(() => false)),
        })) return paid()
        return reply({ error: 'Stitch is still confirming this payment. Please don’t pay again.', reference: order.reference }, 503)
      }
    }
    if (!link || link.status === 'EXPIRED' || link.status === 'CANCELLED') {
      stage = 'close-order'
      await closeStitchOrder(order)
      return reply({ status: 'closed', error: 'Your previous payment link has closed. Select Pay again to start a new one.' }, 410)
    }
    stage = 'compare-order'
    if (!(await matchesStitchSnapshot(order, customer, cart))) {
      return reply({
        error: 'Your bag or delivery details changed. An earlier payment link is still open. Restore those details to resume it, or wait until it expires (30 minutes from checkout) before paying for the updated bag.',
        reference: order.reference,
      }, 409)
    }
    stage = 'hosted-url'
    const checkoutUrl = stitchHostedUrl(link.link, config.returnUrl, config.checkoutOrigin)
    return reply({
      reference: order.reference, gateway: 'stitch', method: 'GET',
      action: checkoutUrl.href, checkoutOrigin: checkoutUrl.origin, totalCents: order.totalCents,
    })
  } catch (error) {
    if (error instanceof CheckoutError) return reply({ error: error.message }, error.status)
    console.error('Stitch checkout could not start', JSON.stringify(diagnoseCheckoutFailure(error, stage)))
    return reply({ error: 'We could not open secure payment. Please wait a moment and try again.' }, 503)
  }
}

export const config: Config = { path: '/api/checkout', method: ['POST'] }
