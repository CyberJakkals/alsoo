import { createHash } from 'node:crypto'
import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { db } from '../../db/index'
import { orders } from '../../db/schema'
import { CheckoutError, findOrder, findOrderItems, generateReference, type CustomerInput, type PricedCart } from './orders.mts'
import { createStitchClient, type StitchLink } from './stitch.mts'

export type StitchGateway = 'stitch' | 'stitch-test'
type Order = typeof orders.$inferSelect

export async function findStitchOrder(gateway: StitchGateway, linkId: string) {
  const [order] = await db.select().from(orders).where(and(
    eq(orders.gateway, gateway), eq(orders.gatewayReference, linkId),
  )).limit(1)
  return order
}

/**
 * Both the order and its items are written in one statement. Only the request
 * that inserted the order may POST a payment link for this checkout key.
 */
export async function reserveStitchOrder(
  gateway: StitchGateway, attempt: string, customer: CustomerInput, cart: PricedCart,
) {
  const key = createHash('sha256').update(`${gateway}:${attempt}`).digest('hex')
  const lines = cart.lines.map((line) => ({
    sku: line.sku, kind: line.kind, name: line.name, variant: line.variant,
    unit_price_cents: line.unitPriceCents, quantity: line.quantity, line_total_cents: line.lineTotalCents,
  }))
  for (let i = 0; i < 5; i++) {
    const reference = generateReference()
    const result = await db.execute<{ id: number }>(sql`
      WITH reserved AS (
        INSERT INTO orders (reference, gateway, stitch_checkout_key, subtotal_cents, shipping_cents,
          total_cents, customer_name, customer_email, customer_phone, ship_line1, ship_line2,
          ship_suburb, ship_city, ship_province, ship_postal_code, notes, attempts)
        VALUES (${reference}, ${gateway}, ${key}, ${cart.subtotalCents}, ${cart.shippingCents},
          ${cart.totalCents}, ${customer.name}, ${customer.email}, ${customer.phone || null},
          ${customer.line1}, ${customer.line2 || null}, ${customer.suburb}, ${customer.city},
          ${customer.province}, ${customer.postalCode}, ${customer.notes || null}, 1)
        ON CONFLICT DO NOTHING
        RETURNING id
      ), written AS (
        INSERT INTO order_items (order_id, sku, kind, name, variant, unit_price_cents, quantity, line_total_cents)
        SELECT reserved.id, line.sku, line.kind, line.name, line.variant, line.unit_price_cents,
          line.quantity, line.line_total_cents
        FROM reserved CROSS JOIN jsonb_to_recordset(${JSON.stringify(lines)}::text::jsonb) AS line(
          sku text, kind text, name text, variant text, unit_price_cents integer, quantity integer, line_total_cents integer
        )
      )
      SELECT id FROM reserved
    `)
    const owner = result.rows.length === 1
    const [order] = await db.select().from(orders).where(eq(orders.stitchCheckoutKey, key)).limit(1)
    if (order) return { order, owner }
  }
  throw new CheckoutError('We could not save your order. Please try again.', 503)
}

export async function matchesStitchSnapshot(order: Order, customer: CustomerInput, cart: PricedCart) {
  if (order.totalCents !== cart.totalCents || order.shippingCents !== cart.shippingCents ||
    order.customerName !== customer.name || order.customerEmail !== customer.email ||
    (order.customerPhone ?? '') !== (customer.phone ?? '') ||
    order.shipLine1 !== customer.line1 || (order.shipLine2 ?? '') !== (customer.line2 ?? '') ||
    order.shipSuburb !== customer.suburb || order.shipCity !== customer.city ||
    order.shipProvince !== customer.province || order.shipPostalCode !== customer.postalCode ||
    (order.notes ?? '') !== (customer.notes ?? '')) return false
  const items = await findOrderItems(order.id)
  return items.length === cart.lines.length && cart.lines.every((line) => items.some((item) =>
    item.sku === line.sku && item.quantity === line.quantity && item.unitPriceCents === line.unitPriceCents &&
    item.name === line.name && item.variant === line.variant,
  ))
}

export function matchesStitchOrder(order: Order, gateway: StitchGateway, link: StitchLink) {
  return order.gateway === gateway && order.stitchCheckoutKey !== null && order.currency === 'ZAR' &&
    order.reference === link.merchantReference && order.totalCents === link.amount &&
    (order.gatewayReference === null || order.gatewayReference === link.id)
}

export async function rememberStitchLink(order: Order, link: StitchLink) {
  await db.update(orders).set({ gatewayReference: link.id, updatedAt: new Date() }).where(and(
    eq(orders.id, order.id), isNull(orders.gatewayReference),
  ))
}

export async function closeStitchOrder(order: Order) {
  await db.update(orders).set({ status: 'cancelled', updatedAt: new Date() }).where(and(
    eq(orders.id, order.id), eq(orders.status, 'pending'),
  ))
}

/** If the create call was interrupted, the link can still be recovered by its immutable merchant reference. */
export async function findOrderForStitchLink(gateway: StitchGateway, link: StitchLink) {
  const order = await findStitchOrder(gateway, link.id) ?? await findOrder(link.merchantReference)
  return order && matchesStitchOrder(order, gateway, link) ? order : undefined
}

/** Record the paid state and audit event atomically; only the winner pushes to Bob Go. */
export async function confirmStitchPayment(options: {
  order: Order
  gateway: StitchGateway
  link: StitchLink
  paymentId: string
  eventId: string
  client: ReturnType<typeof createStitchClient>
  onLivePaid?: (orderId: number) => void
}) {
  const { order, gateway, link, client, paymentId, eventId } = options
  if (!matchesStitchOrder(order, gateway, link) || link.status !== 'PAID' || link.paymentId !== paymentId) return false
  if (order.status === 'paid' || order.status === 'refunded') return true
  const payment = await client.getPayment(paymentId)
  if (payment.id !== paymentId || payment.amount !== order.totalCents ||
    (payment.merchantReference != null && payment.merchantReference !== order.reference)) return false

  const result = await db.execute<{ id: number }>(sql`
    WITH confirmed AS (
      UPDATE orders SET status = 'paid', gateway_reference = ${link.id}, paid_at = now(), updated_at = now()
      WHERE ${and(eq(orders.id, order.id), eq(orders.gateway, gateway), eq(orders.totalCents, link.amount),
        inArray(orders.status, ['pending', 'cancelled', 'failed']),
        or(eq(orders.gatewayReference, link.id), isNull(orders.gatewayReference)))}
      RETURNING id
    ), logged AS (
      INSERT INTO payment_events (order_id, gateway, event_id, status, amount_cents, payload)
      SELECT id, ${gateway}, ${eventId}, 'paid', ${link.amount},
        ${JSON.stringify({ linkId: link.id, paymentId, merchantReference: order.reference })}::text::jsonb
      FROM confirmed ON CONFLICT (gateway, event_id) DO NOTHING
    )
    SELECT id FROM confirmed
  `)
  if (result.rows.length && gateway === 'stitch') {
    options.onLivePaid?.(order.id)
  }
  return true
}
