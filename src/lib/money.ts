/**
 * Money is handled in whole cents everywhere — in the catalogue, in the cart,
 * in the database and on the wire. Rands only ever appear at the last moment,
 * when something is rendered or handed to a payment gateway.
 */

/** `4999` → `'R49.99'` */
export function formatZar(cents: number): string {
  const rands = cents / 100
  return `R${rands.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/** `4999` → `'49.99'`, the decimal string both gateways expect. */
export function toAmountString(cents: number): string {
  return (cents / 100).toFixed(2)
}
