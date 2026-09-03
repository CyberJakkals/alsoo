/**
 * Single source of truth for brand details, contact info and shop settings.
 */

export const site = {
  name: 'ALSOO.',
  trademark: '™',
  tagline: 'Functional iced coffee · Made for real life',
  description:
    'Café-style functional iced coffee in a portable flask. Pre-mixed frozen, or powder you top up with cold water. Coffee with collagen, whey, plant protein and decaf in Original, Vanilla and Mocha Latte.',
  url: 'https://alsoo.co.za',
  email: 'hello@alsoo.co.za',
  city: 'Johannesburg, South Africa',
} as const

export const commerce = {
  currency: 'ZAR',
  currencyLabel: 'R',

  /**
   * Flat-rate delivery anywhere in South Africa, in cents. One number, no
   * zone tables: the courier rate is averaged into it deliberately so the
   * total someone sees on the product page is the total they pay.
   */
  shipping: 12000,

  /** Nobody can order more than this many of one line, to blunt silly orders. */
  maxLineQuantity: 24,

  /**
   * Shipped weight of one flask, in kilograms, used only to give Bob Go a
   * usable parcel weight when an order is pushed for fulfilment. It is an
   * estimate — 350 ml plus the flask — and the courier rate is booked by hand
   * in the Bob Go portal anyway, so nudging it does not change what anyone is
   * charged here. Bundles are this times their flask count.
   */
  flaskWeightKg: 0.45,
} as const

/** Everything on the site is priced in ZAR, inclusive of VAT. */
export const VAT_RATE = 0.15
