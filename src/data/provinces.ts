/**
 * The nine provinces, as the delivery form offers them and the checkout
 * endpoint validates them.
 *
 * Import-free on purpose: the Netlify Functions in `netlify/` load this by
 * relative path, and they cannot resolve Vite's `@/` alias.
 */

export const PROVINCES = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
  'Western Cape',
] as const

export type Province = (typeof PROVINCES)[number]
