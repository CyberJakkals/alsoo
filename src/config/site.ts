/**
 * Single source of truth for brand details, contact info and the online store.
 *
 * When the Ecwid store is live, fill in `store` below — every "Shop" button on
 * the site reads from here, so one edit switches the whole site from
 * pre-launch mode to selling mode. Nothing else needs to change.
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
  social: {
    instagram: 'https://instagram.com/alsoo',
    facebook: 'https://facebook.com/alsoo',
  },
} as const

export const store = {
  /**
   * Flip to `true` once the Ecwid store is set up and `url` is filled in.
   * While this is `false` the site runs in pre-launch mode: product pages
   * invite people onto the launch list instead of linking to a checkout.
   */
  enabled: false,

  /** Your public Ecwid storefront, e.g. 'https://store.alsoo.co.za' */
  url: '',

  /**
   * Ecwid store ID (the number in your Ecwid dashboard URL). Setting this
   * renders the live Ecwid catalogue inside /shop instead of the built-in
   * pre-launch catalogue. Leave blank to keep the built-in one.
   */
  ecwidStoreId: '',
} as const

/** Deep link to a product in the Ecwid store, or `null` before launch. */
export function storeLink(handle?: string): string | null {
  if (!store.enabled || !store.url) return null
  const base = store.url.replace(/\/$/, '')
  return handle ? `${base}/#!/~/search/keyword=${encodeURIComponent(handle)}` : base
}
