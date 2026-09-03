/**
 * Order reads and writes, and the pricing that backs them.
 *
 * The browser only ever sends SKU codes and quantities. Everything with a
 * currency attached is worked out here from `src/data/products.ts`, so editing
 * a price in the DOM changes nothing about what gets charged.
 */

import { and, eq, isNull, lt } from 'drizzle-orm'
import { db } from '../../db/index'
import { orderItems, orders, paymentEvents } from '../../db/schema'
import { commerce } from '../../src/config/site'
import { PROVINCES } from '../../src/data/provinces'
import { resolveSku } from '../../src/data/products'
import { bobgoConfig, bobgoReady } from './env.mts'
import { createBobgoOrder } from './bobgo.mts'

export interface CartLineInput {
  sku: string
  qty: number
}

export interface PricedLine {
  sku: string
  kind: string
  name: string
  variant: string
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
}

export interface PricedCart {
  lines: Array<PricedLine>
  subtotalCents: number
  shippingCents: number
  totalCents: number
}

export class CheckoutError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

/** Recomputes a cart from the catalogue. Unknown SKUs are a hard error. */
export function priceCart(input: Array<CartLineInput>): PricedCart {
  if (!Array.isArray(input) || input.length === 0) {
    throw new CheckoutError('Your bag is empty.')
  }

  const merged = new Map<string, number>()
  for (const line of input) {
    const code = String(line?.sku ?? '').trim().toUpperCase()
    const qty = Math.floor(Number(line?.qty))
    if (!code) throw new CheckoutError('A bag line is missing its product.')
    if (!Number.isFinite(qty) || qty < 1) {
      throw new CheckoutError('A bag line has an invalid quantity.')
    }
    merged.set(code, Math.min(commerce.maxLineQuantity, (merged.get(code) ?? 0) + qty))
  }

  const lines: Array<PricedLine> = []
  for (const [code, quantity] of merged) {
    const sku = resolveSku(code)
    if (!sku) throw new CheckoutError(`We no longer stock ${code}.`)
    lines.push({
      sku: sku.code,
      kind: sku.kind,
      name: sku.name,
      variant: sku.variant,
      unitPriceCents: sku.price,
      quantity,
      lineTotalCents: sku.price * quantity,
    })
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0)
  const shippingCents = commerce.shipping
  return {
    lines,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  }
}

/* ── Customer details ─────────────────────────────────────────────────────── */

export interface CustomerInput {
  name: string
  email: string
  phone?: string
  line1: string
  line2?: string
  suburb: string
  city: string
  province: string
  postalCode: string
  notes?: string
}

function text(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

export function validateCustomer(input: Partial<CustomerInput>): CustomerInput {
  const customer: CustomerInput = {
    name: text(input.name, 120),
    email: text(input.email, 160).toLowerCase(),
    phone: text(input.phone, 40),
    line1: text(input.line1),
    line2: text(input.line2),
    suburb: text(input.suburb, 120),
    city: text(input.city, 120),
    province: text(input.province, 60),
    postalCode: text(input.postalCode, 12),
    notes: text(input.notes, 1000),
  }

  const missing: Array<string> = []
  if (customer.name.length < 2) missing.push('your name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) missing.push('a valid email address')
  if (customer.line1.length < 3) missing.push('a street address')
  // Couriers in South Africa rate and route on suburb, and Bob Go takes it as
  // `local_area`. An order without one stalls in the fulfilment portal.
  if (customer.suburb.length < 2) missing.push('a suburb')
  if (customer.city.length < 2) missing.push('a city or town')
  if (!PROVINCES.includes(customer.province as (typeof PROVINCES)[number])) {
    missing.push('a province')
  }
  if (!/^\d{4}$/.test(customer.postalCode)) missing.push('a four-digit postal code')

  if (missing.length > 0) {
    throw new CheckoutError(`Please add ${missing.join(', ')}.`)
  }
  return customer
}

/* ── References ───────────────────────────────────────────────────────────── */

// No I, O, 0 or 1 — these get read aloud over the phone.
const ALPHABET = 'ACDEFGHJKLMNPQRTUVWXY2346789'

export function generateReference(): string {
  let out = ''
  for (let i = 0; i < 6; i += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return `ALS-${out}`
}

/* ── Reads ────────────────────────────────────────────────────────────────── */

export async function findOrder(reference: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.reference, reference))
    .limit(1)
  return order
}

export async function findOrderItems(orderId: number) {
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId))
}

/* ── Writes ───────────────────────────────────────────────────────────────── */

/**
 * Creates a pending order, or refreshes the one already in flight.
 *
 * The second case is the whole point. Someone who reaches Payfast, changes
 * their mind and hits back arrives at a checkout that still holds their bag
 * and their address. Starting payment again reuses this row — same reference,
 * fresh amounts — instead of leaving a trail of half-finished orders that make
 * the takings impossible to reconcile.
 */
export async function upsertPendingOrder(options: {
  reference?: string | null
  customer: CustomerInput
  cart: PricedCart
}) {
  const { customer, cart } = options

  if (options.reference) {
    const existing = await findOrder(options.reference)
    if (existing && existing.status === 'pending') {
      const [updated] = await db
        .update(orders)
        .set({
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone || null,
          shipLine1: customer.line1,
          shipLine2: customer.line2 || null,
          shipSuburb: customer.suburb,
          shipCity: customer.city,
          shipProvince: customer.province,
          shipPostalCode: customer.postalCode,
          notes: customer.notes || null,
          subtotalCents: cart.subtotalCents,
          shippingCents: cart.shippingCents,
          totalCents: cart.totalCents,
          attempts: existing.attempts + 1,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id))
        .returning()

      // The bag may well have changed while they were away.
      await db.delete(orderItems).where(eq(orderItems.orderId, existing.id))
      await insertItems(existing.id, cart.lines)
      return updated!
    }

    if (existing && existing.status === 'paid') {
      throw new CheckoutError('This order has already been paid for.', 409)
    }
  }

  // Six random characters collide about never, but a retry is cheap insurance.
  let lastError: unknown
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const [created] = await db
        .insert(orders)
        .values({
          reference: generateReference(),
          status: 'pending',
          subtotalCents: cart.subtotalCents,
          shippingCents: cart.shippingCents,
          totalCents: cart.totalCents,
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone || null,
          shipLine1: customer.line1,
          shipLine2: customer.line2 || null,
          shipSuburb: customer.suburb,
          shipCity: customer.city,
          shipProvince: customer.province,
          shipPostalCode: customer.postalCode,
          notes: customer.notes || null,
          attempts: 1,
        })
        .returning()
      await insertItems(created!.id, cart.lines)
      return created!
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new CheckoutError('Could not start this order.', 500)
}

async function insertItems(orderId: number, lines: Array<PricedLine>) {
  await db.insert(orderItems).values(
    lines.map((line) => ({
      orderId,
      sku: line.sku,
      kind: line.kind,
      name: line.name,
      variant: line.variant,
      unitPriceCents: line.unitPriceCents,
      quantity: line.quantity,
      lineTotalCents: line.lineTotalCents,
    })),
  )
}

export async function setOrderGateway(orderId: number, gateway: string) {
  await db
    .update(orders)
    .set({ gateway, updatedAt: new Date() })
    .where(eq(orders.id, orderId))
}

/**
 * Applies a verified gateway result.
 *
 * A `paid` order is never walked back by a later notification: gateways send
 * cancellations and retries out of order, and once the money has landed the
 * only thing that should change an order is a person.
 */
export async function applyPaymentResult(options: {
  orderId: number
  status: 'paid' | 'failed' | 'cancelled' | 'refunded' | 'pending'
  gatewayReference?: string
}) {
  const { orderId, status, gatewayReference } = options
  if (status === 'pending') return

  const conditions =
    status === 'paid'
      ? eq(orders.id, orderId)
      : and(eq(orders.id, orderId), eq(orders.status, 'pending'))

  await db
    .update(orders)
    .set({
      status,
      gatewayReference: gatewayReference ?? null,
      paidAt: status === 'paid' ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(conditions)
}

/**
 * Records a callback and reports whether it is new.
 *
 * Payfast retries until it sees a 200, so duplicates are routine rather than
 * exceptional. The unique index on (gateway, event_id) is what makes this
 * safe under concurrent retries — two simultaneous deliveries cannot both win.
 */
export async function recordPaymentEvent(options: {
  orderId: number | null
  gateway: string
  eventId: string
  status: string
  amountCents?: number
  payload: unknown
}): Promise<boolean> {
  try {
    const inserted = await db
      .insert(paymentEvents)
      .values({
        orderId: options.orderId,
        gateway: options.gateway,
        eventId: options.eventId,
        status: options.status,
        amountCents: options.amountCents ?? null,
        payload: options.payload as never,
      })
      .onConflictDoNothing()
      .returning({ id: paymentEvents.id })
    return inserted.length > 0
  } catch {
    // A failed audit write must not cause the gateway to retry forever.
    return true
  }
}

/** One line of plain text describing the bag, for the gateway's own records. */
export function describeCart(cart: PricedCart): string {
  return cart.lines
    .map((line) => `${line.quantity} × ${line.name} (${line.variant})`)
    .join(', ')
}

/* ── Bob Go fulfilment ────────────────────────────────────────────────────── */

/**
 * Pushes a paid order to Bob Go, once.
 *
 * Deliberately swallows its own failure and reports it as a boolean. This is
 * called from the Payfast notification handler, where throwing would cost us
 * the 200 that Payfast needs and buy nothing: the payment is already good, the
 * customer is already paid up, and the only thing missing is a row in someone
 * else's dashboard. The failure is written to the order so the retry sweep can
 * pick it up and a human can see why.
 */
export async function syncOrderToBobgo(orderId: number): Promise<boolean> {
  const config = bobgoConfig()
  if (!bobgoReady(config)) {
    console.warn('Bob Go is not configured; order not pushed for fulfilment', { orderId })
    return false
  }

  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) return false
  if (order.status !== 'paid') return false
  // Already there. Pushing again would open a second order to fulfil.
  if (order.bobgoOrderId) return true

  const items = await findOrderItems(orderId)

  try {
    // Bob Go is not in the customer's path, so it gets a short leash: a slow
    // API must not hold a notification handler open.
    const bobgoId = await createBobgoOrder(
      { ...order, items },
      config,
      AbortSignal.timeout(12_000),
    )
    await db
      .update(orders)
      .set({
        bobgoOrderId: bobgoId,
        bobgoSyncedAt: new Date(),
        bobgoError: null,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId))
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Bob Go order push failed', { orderId, reference: order.reference, message })
    await db
      .update(orders)
      .set({ bobgoError: message.slice(0, 500), updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .catch(() => undefined)
    return false
  }
}

/**
 * Paid orders that never made it to Bob Go, oldest first.
 *
 * The one-minute floor keeps the sweep off an order the notification handler
 * is still working on, so the two cannot both push the same order and create
 * two things to fulfil.
 */
export async function findUnsyncedPaidOrders(limit = 20) {
  const cutoff = new Date(Date.now() - 60_000)
  return db
    .select({ id: orders.id, reference: orders.reference })
    .from(orders)
    .where(
      and(
        eq(orders.status, 'paid'),
        isNull(orders.bobgoOrderId),
        lt(orders.paidAt, cutoff),
      ),
    )
    .orderBy(orders.paidAt)
    .limit(limit)
}
