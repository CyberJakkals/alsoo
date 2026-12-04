/**
 * Order storage.
 *
 * An order row is created the moment someone starts a payment, before they
 * ever reach the gateway, and it is the thing the ITN/webhook handlers look up
 * when the gateway calls back. Amounts are stored in cents, recalculated
 * server-side from the catalogue, and never taken from the browser.
 */

import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

export const orders = pgTable(
  'orders',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),

    /** Customer-facing reference, e.g. `ALS-7QK3F2`. Unique, used everywhere. */
    reference: text().notNull().unique(),

    /** `pending` → `paid` | `failed` | `cancelled`. */
    status: text().notNull().default('pending'),

    /** stitch, stitch-test, or the legacy payfast gateway. */
    gateway: text(),

    currency: text().notNull().default('ZAR'),
    subtotalCents: integer('subtotal_cents').notNull(),
    shippingCents: integer('shipping_cents').notNull(),
    totalCents: integer('total_cents').notNull(),

    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone'),

    shipLine1: text('ship_line1').notNull(),
    shipLine2: text('ship_line2'),
    /** Suburb. Couriers rate on this in South Africa, and Bob Go wants it as
     *  `local_area`, so it is required rather than optional. */
    shipSuburb: text('ship_suburb'),
    shipCity: text('ship_city').notNull(),
    shipProvince: text('ship_province').notNull(),
    shipPostalCode: text('ship_postal_code').notNull(),
    notes: text(),

    /** The gateway's own identifier, once it tells us one. */
    gatewayReference: text('gateway_reference'),
    /** Private browser attempt key; at most one hosted link is created for it. */
    stitchCheckoutKey: text('stitch_checkout_key').unique(),
    /** How many times a payment was started for this order. A back-button
     *  round trip bumps this instead of creating a second order. */
    attempts: integer().notNull().default(0),

    paidAt: timestamp('paid_at', { withTimezone: true }),

    /** Bob Go's own numeric order id, once the paid order has been pushed to
     *  the fulfilment portal. Null means it still needs pushing, which is
     *  exactly what the retry sweep looks for. */
    bobgoOrderId: text('bobgo_order_id'),
    bobgoSyncedAt: timestamp('bobgo_synced_at', { withTimezone: true }),
    /** Why the last push failed, kept so a stuck order can be diagnosed from
     *  the row rather than from a function log that has since rolled off. */
    bobgoError: text('bobgo_error'),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_gateway_reference_idx').on(table.gateway, table.gatewayReference),
    // The retry sweep asks for paid orders that have not reached Bob Go.
    index('orders_bobgo_pending_idx').on(table.status, table.bobgoSyncedAt),
  ],
)

export const orderItems = pgTable(
  'order_items',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),

    /** Printed SKU code, e.g. `PM-COL-ORI`. */
    sku: text().notNull(),
    /** `flask` | `bundle`. */
    kind: text().notNull(),
    name: text().notNull(),
    variant: text(),

    unitPriceCents: integer('unit_price_cents').notNull(),
    quantity: integer().notNull(),
    lineTotalCents: integer('line_total_cents').notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)],
)

/**
 * Every gateway callback we accept, kept for reconciliation and — more
 * importantly — for idempotency. Payfast retries until it gets a 200, so the
 * same notification arrives more than once as a matter of course.
 */
export const paymentEvents = pgTable(
  'payment_events',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer('order_id').references(() => orders.id, {
      onDelete: 'set null',
    }),

    gateway: text().notNull(),
    /** The gateway's unique id for this notification. */
    eventId: text('event_id').notNull(),
    status: text().notNull(),
    amountCents: integer('amount_cents'),
    payload: jsonb(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [unique('payment_events_gateway_event_key').on(table.gateway, table.eventId)],
)
