/**
 * Pushing a paid order into Bob Go for fulfilment.
 *
 * Bob Go is a courier aggregator, not a payment gateway. It takes no money and
 * is never in the customer's path: the only thing it does here is receive an
 * order once Payfast has confirmed the money, so the order turns up under
 * Orders in the Bob Go portal with the delivery address already filled in and
 * a human can buy a waybill against it.
 *
 * The request shape below is the one Bob Go's own WooCommerce plugin sends to
 * `POST /v2/orders` — same headers, same field names, same units. Two of those
 * units are worth stating plainly, because the rest of this codebase does the
 * opposite:
 *
 *   · money is **rands**, as a decimal number, not cents
 *   · weight is **kilograms**, dimensions centimetres
 *
 * `channel_ref_id` is our reference. Bob Go treats it as the channel's own
 * identifier for the order, which is what makes a duplicate push detectable on
 * their side as well as ours.
 */

import type { BobgoConfig } from './env.mts'
import { commerce } from '../../src/config/site'
import { unitsFor } from '../../src/data/products'

/** Cents → rands, at two decimals. Bob Go rejects long floats. */
function rands(cents: number): number {
  return Math.round(cents) / 100
}

export interface BobgoOrderInput {
  reference: string
  customerName: string
  customerEmail: string
  customerPhone?: string | null
  shipLine1: string
  shipLine2?: string | null
  shipSuburb?: string | null
  shipCity: string
  shipProvince: string
  shipPostalCode: string
  notes?: string | null
  subtotalCents: number
  shippingCents: number
  paidAt?: Date | string | null
  createdAt?: Date | string | null
  items: Array<{
    sku: string
    name: string
    variant?: string | null
    quantity: number
    unitPriceCents: number
  }>
}

/**
 * Splits a single name field into the first/last pair Bob Go wants.
 *
 * The checkout asks for one "Full name" because two boxes for a name is a
 * needless obstacle, so the split happens here rather than being pushed onto
 * the customer.
 */
function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/)
  if (parts.length < 2) return { first: full.trim(), last: '' }
  return { first: parts[0]!, last: parts.slice(1).join(' ') }
}

function isoOrUndefined(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export function buildBobgoOrder(order: BobgoOrderInput) {
  const { first, last } = splitName(order.customerName)

  const payload: Record<string, unknown> = {
    channel_ref_id: order.reference,
    channel_order_number: order.reference,

    customer_name: first,
    customer_surname: last,
    customer_email: order.customerEmail,
    customer_phone: order.customerPhone ?? '',

    currency: commerce.currency,
    buyer_selected_shipping_cost: rands(order.shippingCents),
    buyer_selected_shipping_method: 'Flat-rate delivery',

    delivery_address: {
      company: '',
      street_address: [order.shipLine1, order.shipLine2].filter(Boolean).join(', '),
      local_area: order.shipSuburb ?? '',
      city: order.shipCity,
      zone: order.shipProvince,
      country: 'ZA',
      code: order.shipPostalCode,
    },

    order_items: order.items.map((item, position) => ({
      channel_ref_id: position + 1,
      description: item.variant ? `${item.name} — ${item.variant}` : item.name,
      sku: item.sku,
      unit_price: rands(item.unitPriceCents),
      qty: item.quantity,
      // One bundle is several flasks, so weight follows the flask count rather
      // than the line count. Rounded to match how Bob Go stores it.
      unit_weight_kg:
        Math.round(unitsFor(item.sku) * commerce.flaskWeightKg * 10) / 10,
    })),

    // Only ever pushed after a verified Payfast notification, so this is not a
    // guess — see `netlify/functions/payfast-notify.mts`.
    payment_status: 'paid',
  }

  if (order.notes) payload.note = order.notes

  const placed = isoOrUndefined(order.paidAt) ?? isoOrUndefined(order.createdAt)
  if (placed) payload.date_placed_on_channel = placed

  return payload
}

export class BobgoError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.status = status
  }
}

/**
 * Creates the order in Bob Go and returns its numeric id.
 *
 * A 2xx that comes back without an id is treated as a failure on purpose: the
 * id is the only handle we have on the order afterwards, and recording a
 * successful sync without one would stop the retry sweep from ever looking at
 * it again.
 */
export async function createBobgoOrder(
  order: BobgoOrderInput,
  config: BobgoConfig,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${config.apiBase}/v2/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      Accept: 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
      'bobgo-channel-identifier': config.channelIdentifier,
    },
    body: JSON.stringify(buildBobgoOrder(order)),
    signal,
  })

  const raw = await response.text()
  let body: Record<string, unknown> = {}
  try {
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
  } catch {
    // Leave it empty; the status and the raw text below say enough.
  }

  if (!response.ok) {
    const message =
      (typeof body.message === 'string' && body.message) ||
      (typeof body.error === 'string' && body.error) ||
      raw.slice(0, 200) ||
      'no response body'
    throw new BobgoError(`Bob Go rejected the order: ${message}`, response.status)
  }

  const id = body.id
  if (typeof id !== 'number' && typeof id !== 'string') {
    throw new BobgoError('Bob Go accepted the order but returned no id', response.status)
  }
  const asString = String(id)
  if (!asString || asString === '0') {
    throw new BobgoError('Bob Go returned an empty order id', response.status)
  }
  return asString
}
