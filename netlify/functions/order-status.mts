/**
 * GET /api/orders/:reference — the status of one order.
 *
 * The confirmation page polls this while a payment settles, because the
 * customer usually gets back to us before the gateway's notification does.
 * Only what someone already holding the reference should see is returned —
 * no address, no contact details.
 */

import type { Config } from '@netlify/functions'
import type { Context } from '@netlify/functions'
import { findOrder, findOrderItems } from '../lib/orders.mts'

export default async (_request: Request, context: Context) => {
  const reference = String(context.params.reference ?? '').toUpperCase()
  if (!/^ALS-[A-Z0-9]{6}$/.test(reference)) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  let order: Awaited<ReturnType<typeof findOrder>>
  let items: Awaited<ReturnType<typeof findOrderItems>>
  try {
    order = await findOrder(reference)
    if (!order) return Response.json({ error: 'Not found' }, { status: 404 })
    items = await findOrderItems(order.id)
  } catch (error) {
    // The confirmation page polls this, so a database hiccup must not put a
    // stack trace on screen. It will simply try again.
    console.error('Order lookup failed', error)
    return Response.json(
      { error: 'We could not read that order just now. Please try again.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return Response.json(
    {
      reference: order.reference,
      status: order.status,
      gateway: order.gateway,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      totalCents: order.totalCents,
      customerName: order.customerName,
      shipCity: order.shipCity,
      shipProvince: order.shipProvince,
      paidAt: order.paidAt,
      createdAt: order.createdAt,
      items: items.map((item) => ({
        sku: item.sku,
        name: item.name,
        variant: item.variant,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        lineTotalCents: item.lineTotalCents,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export const config: Config = {
  path: '/api/orders/:reference',
  method: ['GET'],
}
