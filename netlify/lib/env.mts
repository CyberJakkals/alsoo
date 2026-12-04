/**
 * Third-party credentials: Stitch Express for checkout, PayFast for historical
 * callbacks, and Bob Go for shipping the parcel.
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
    validateUrl: `${host}/eng/query/validate`,
  }
}

export function payfastReady(config = payfastConfig()): boolean {
  return Boolean(config.merchantId && config.merchantKey)
}

export const STITCH_RETURN_PATH = '/payment-return'

export function stitchConfig(deployContext?: string) {
  const clientId = read('STITCH_CLIENT_ID')
  const sandbox = clientId.startsWith('test-')
  const requestedMode = read('STITCH_MODE').toLowerCase() || 'test'
  let origin = ''
  const site = read('STITCH_SITE_URL') || (sandbox ? read('DEPLOY_PRIME_URL', 'URL') : read('URL'))
  try {
    const url = new URL(site)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      url.pathname === '/' && !url.search && !url.hash) origin = url.origin
  } catch {
    // An invalid or missing origin leaves checkout disabled.
  }

  return {
    clientId,
    clientSecret: read('STITCH_CLIENT_SECRET'),
    webhookSecret: read('STITCH_WEBHOOK_SECRET'),
    checkoutOrigin: read('STITCH_CHECKOUT_ORIGIN'),
    sandbox,
    modeAllowed: sandbox ? requestedMode === 'test' :
      requestedMode === 'live' && deployContext === 'production',
    returnUrl: origin ? origin + STITCH_RETURN_PATH : '',
    gateway: sandbox ? 'stitch-test' as const : 'stitch' as const,
  }
}

export function stitchReady(config = stitchConfig()) {
  return Boolean(config.modeAllowed && config.clientId && config.clientSecret &&
    /^whsec_[A-Za-z0-9+/_-]+={0,2}$/.test(config.webhookSecret))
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

