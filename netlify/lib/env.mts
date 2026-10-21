/**
 * Third-party credentials: Payfast for taking the money, Bob Go for shipping
 * the parcel.
 *
 * Each secret is looked up under several plausible names rather than one
 * exact name. The brand set these variables up in the Netlify UI themselves,
 * and `PAYFAST_MERCHANT_ID` / `PAYFAST_MERCHANTID` / `PAYFAST_ID` are all
 * things a person reasonably types — resolving a short list of aliases costs
 * nothing and avoids a silent misconfiguration that only shows up as a
 * checkout that will not start.
 *
 * Missing credentials are reported rather than thrown. Payfast without
 * credentials means the checkout hides card payment instead of offering a
 * button that dead-ends; Bob Go without credentials means a paid order simply
 * is not pushed to the fulfilment portal, which is a job for a human, not a
 * reason to fail the customer's payment.
 */

function read(...names: Array<string>): string {
  for (const name of names) {
    const value = process.env[name]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  return ''
}

/** Treats `1`, `true`, `yes`, `on`, `sandbox` and `test` as "yes". */
function flag(...names: Array<string>): boolean {
  const value = read(...names).toLowerCase()
  return ['1', 'true', 'yes', 'on', 'sandbox', 'test'].includes(value)
}

/** Master commerce switch. Forms and browsing remain available. */
export function storefrontClosed(): boolean {
  return flag('STOREFRONT_CLOSED')
}

export interface PayfastConfig {
  merchantId: string
  merchantKey: string
  passphrase: string
  sandbox: boolean
  processUrl: string
  validateUrl: string
}

export function payfastConfig(): PayfastConfig {
  const sandbox = flag('PAYFAST_SANDBOX', 'PAYFAST_TEST_MODE', 'PAYFAST_MODE')
  const host = sandbox ? 'https://sandbox.payfast.co.za' : 'https://www.payfast.co.za'
  return {
    merchantId: read('PAYFAST_MERCHANT_ID', 'PAYFAST_MERCHANTID', 'PAYFAST_ID'),
    merchantKey: read('PAYFAST_MERCHANT_KEY', 'PAYFAST_MERCHANTKEY', 'PAYFAST_KEY'),
    passphrase: read('PAYFAST_PASSPHRASE', 'PAYFAST_SALT_PASSPHRASE', 'PAYFAST_SALT'),
    sandbox,
    processUrl: `${host}/eng/process`,
    validateUrl: `${host}/eng/query/validate`,
  }
}

export function payfastReady(config = payfastConfig()): boolean {
  return Boolean(config.merchantId && config.merchantKey)
}

/* ── Bob Go (shipping and fulfilment, not payments) ─────────────────────────
 *
 * Bob Go is the courier aggregator the brand fulfils through. A paid order is
 * pushed to it so it appears under Orders in the Bob Go portal, ready to have
 * a waybill bought against it by hand. It never touches a payment.
 *
 * `channelIdentifier` is sent as the `bobgo-channel-identifier` header, which
 * is how Bob Go attributes an inbound order to a sales channel. Bob Go's own
 * store plugins send the store URL, so that is the default here too.
 */

export interface BobgoConfig {
  apiKey: string
  channelIdentifier: string
  sandbox: boolean
  apiBase: string
}

export function bobgoConfig(): BobgoConfig {
  const sandbox = flag('BOBGO_SANDBOX', 'BOBGO_TEST_MODE', 'BOBGO_MODE')
  return {
    apiKey: read('BOBGO_API_KEY', 'BOBGO_API_TOKEN', 'BOBGO_TOKEN', 'BOB_GO_API_KEY'),
    channelIdentifier:
      read('BOBGO_CHANNEL_IDENTIFIER', 'BOBGO_CHANNEL', 'BOBGO_STORE_URL') ||
      'https://alsoo.co.za',
    sandbox,
    apiBase: sandbox ? 'https://api.sandbox.bobgo.co.za' : 'https://api.bobgo.co.za',
  }
}

export function bobgoReady(config = bobgoConfig()): boolean {
  return Boolean(config.apiKey)
}

/**
 * Absolute origin for building the gateway's return/notify URLs.
 *
 * Taken from the request rather than the environment so deploy previews call
 * back to themselves. Netlify's `URL` is the fallback for callbacks triggered
 * outside a browser request.
 */
export function siteOrigin(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-host')
  const proto = request.headers.get('x-forwarded-proto') ?? 'https'
  if (forwarded) return `${proto}://${forwarded}`
  try {
    return new URL(request.url).origin
  } catch {
    return read('URL', 'DEPLOY_PRIME_URL', 'SITE_URL') || 'https://alsoo.co.za'
  }
}
