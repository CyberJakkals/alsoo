/**
 * POST /api/checkout — start a payment.
 *
 * Takes a bag of SKU codes and a delivery address, prices it from the
 * catalogue, writes a pending order, and returns the form Payfast needs the
 * browser to post.
 *
 * It is deliberately idempotent on `reference`: calling it twice for an order
 * that is still pending refreshes that order rather than creating another. That
 * is what makes the back button harmless — a customer who bails out of Payfast
 * and comes back can start again, or edit their bag, and there is still
 * exactly one order behind it all.
 */

import type { Config } from '@netlify/functions'
import {
  payfastConfig,
  payfastReady,
  siteOrigin,
  storefrontClosed,
} from '../lib/env.mts'
import { buildPayfastFields } from '../lib/payfast.mts'
import {
  CheckoutError,
  describeCart,
  priceCart,
  setOrderGateway,
  upsertPendingOrder,
  validateCustomer,
} from '../lib/orders.mts'

interface CheckoutBody {
  reference?: string | null
  items?: Array<{ sku: string; qty: number }>
  customer?: Record<string, string>
}

export default async (request: Request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    if (storefrontClosed()) {
      throw new CheckoutError(
        'The ALSOO. online store is temporarily paused from 16 to 26 October. Purchasing will resume thereafter.',
        503,
      )
    }

    const body = (await request.json().catch(() => ({}))) as CheckoutBody

    const payfast = payfastConfig()
    if (!payfastReady(payfast)) {
      throw new CheckoutError(
        'Card payments are temporarily unavailable. Please try again shortly.',
        503,
      )
    }

    const cart = priceCart(body.items ?? [])
    const customer = validateCustomer(body.customer ?? {})
    const order = await upsertPendingOrder({
      reference: body.reference ?? null,
      customer,
      cart,
    })
    await setOrderGateway(order.id, 'payfast')

    const origin = siteOrigin(request)
    const itemName = `ALSOO. order ${order.reference}`
    const itemDescription = describeCart(cart)
    const [firstName, ...rest] = customer.name.split(/\s+/)

    const fields = buildPayfastFields(
      {
        reference: order.reference,
        amountCents: cart.totalCents,
        itemName,
        itemDescription,
        firstName: firstName ?? customer.name,
        lastName: rest.join(' '),
        email: customer.email,
        phone: customer.phone,
        returnUrl: `${origin}/order/${order.reference}?from=payfast`,
        cancelUrl: `${origin}/checkout?cancelled=${order.reference}`,
        notifyUrl: `${origin}/api/payments/payfast/notify`,
      },
      payfast,
    )

    return Response.json({
      reference: order.reference,
      gateway: 'payfast',
      // A real form POST, so the browser records a normal history entry and
      // the back button lands on the checkout instead of a resubmission.
      action: payfast.processUrl,
      fields,
      totalCents: cart.totalCents,
    })
  } catch (error) {
    if (error instanceof CheckoutError) {
      return Response.json({ error: error.message }, { status: error.status })
    }
    console.error('Checkout failed', error)
    return Response.json(
      { error: 'We could not start your payment. Please try again.' },
      { status: 500 },
    )
  }
}

export const config: Config = {
  path: '/api/checkout',
  method: ['POST'],
}
