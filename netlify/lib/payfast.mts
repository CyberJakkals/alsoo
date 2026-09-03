/**
 * Payfast custom (redirect) integration.
 *
 * We build and sign the field set server-side and hand it back to the browser,
 * which POSTs it straight to Payfast. The browser never sees an amount it
 * could have influenced: everything here is derived from the order row.
 *
 * Signing rules, which are fussy and undocumented in places:
 *   · only non-blank fields take part, in Payfast's documented field order
 *   · values are encoded the way PHP's `urlencode()` does it — spaces as `+`,
 *     uppercase hex, and `!'()*~` escaped, which `encodeURIComponent` leaves alone
 *   · the salt passphrase is appended last, as `&passphrase=…`, then MD5'd
 */

import { createHash } from 'node:crypto'
import { promises as dns } from 'node:dns'
import type { PayfastConfig } from './env.mts'

/** PHP `urlencode()` semantics, which is what Payfast signs against. */
export function payfastEncode(value: string): string {
  return encodeURIComponent(value)
    .replace(/%20/g, '+')
    .replace(/[!'()*~]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

function md5(input: string): string {
  return createHash('md5').update(input).digest('hex')
}

/**
 * Order matters: Payfast rebuilds this string in the order the fields appear
 * in its own docs, so an object literal with the keys in that order is the
 * spec. `Object.keys` preserves insertion order for string keys.
 */
const FIELD_ORDER = [
  'merchant_id',
  'merchant_key',
  'return_url',
  'cancel_url',
  'notify_url',
  'name_first',
  'name_last',
  'email_address',
  'cell_number',
  'm_payment_id',
  'amount',
  'item_name',
  'item_description',
  'custom_int1',
  'custom_int2',
  'custom_int3',
  'custom_int4',
  'custom_int5',
  'custom_str1',
  'custom_str2',
  'custom_str3',
  'custom_str4',
  'custom_str5',
  'email_confirmation',
  'confirmation_address',
  'payment_method',
] as const

export function signPayfast(
  fields: Record<string, string>,
  passphrase: string,
): string {
  const parts = FIELD_ORDER.filter((key) => (fields[key] ?? '') !== '').map(
    (key) => `${key}=${payfastEncode(fields[key]!.trim())}`,
  )
  let payload = parts.join('&')
  if (passphrase) payload += `&passphrase=${payfastEncode(passphrase.trim())}`
  return md5(payload)
}

export interface PayfastRequest {
  reference: string
  amountCents: number
  itemName: string
  itemDescription: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  returnUrl: string
  cancelUrl: string
  notifyUrl: string
}

/** Builds the signed field set the browser POSTs to Payfast. */
export function buildPayfastFields(
  request: PayfastRequest,
  config: PayfastConfig,
): Record<string, string> {
  const fields: Record<string, string> = {
    merchant_id: config.merchantId,
    merchant_key: config.merchantKey,
    return_url: request.returnUrl,
    cancel_url: request.cancelUrl,
    notify_url: request.notifyUrl,
    name_first: request.firstName,
    name_last: request.lastName,
    email_address: request.email,
    // Payfast rejects anything it cannot read as a local number, and the field
    // is optional, so a malformed one is dropped rather than passed through.
    cell_number: /^0\d{9}$/.test((request.phone ?? '').replace(/\D/g, ''))
      ? (request.phone ?? '').replace(/\D/g, '')
      : '',
    m_payment_id: request.reference,
    amount: (request.amountCents / 100).toFixed(2),
    item_name: request.itemName.slice(0, 100),
    item_description: request.itemDescription.slice(0, 255),
  }

  for (const key of Object.keys(fields)) {
    if (fields[key] === '') delete fields[key]
  }

  fields.signature = signPayfast(fields, config.passphrase)
  return fields
}

/* ── Instant Transaction Notification ─────────────────────────────────────── */

/**
 * Signature check for an inbound ITN.
 *
 * Unlike the outbound direction this uses the fields exactly as posted, in the
 * order posted, including empty ones — Payfast signs what it sends.
 */
export function verifyItnSignature(
  posted: Record<string, string>,
  passphrase: string,
): boolean {
  const parts = Object.keys(posted)
    .filter((key) => key !== 'signature')
    .map((key) => `${key}=${payfastEncode((posted[key] ?? '').trim())}`)
  let payload = parts.join('&')
  if (passphrase) payload += `&passphrase=${payfastEncode(passphrase.trim())}`
  return md5(payload) === posted.signature
}

const ITN_HOSTS = [
  'www.payfast.co.za',
  'sandbox.payfast.co.za',
  'w1w.payfast.co.za',
  'w2w.payfast.co.za',
]

/**
 * Confirms the caller is Payfast by resolving their published hostnames.
 *
 * Returns `true` when the lookups themselves fail: DNS being unavailable is an
 * infrastructure problem, not evidence of fraud, and the server-side validate
 * call below is the authoritative check either way.
 */
export async function isPayfastIp(ip: string | null): Promise<boolean> {
  if (!ip) return true
  try {
    const resolved = await Promise.all(
      ITN_HOSTS.map((host) => dns.resolve4(host).catch(() => [] as Array<string>)),
    )
    const allowed = new Set(resolved.flat())
    if (allowed.size === 0) return true
    return allowed.has(ip)
  } catch {
    return true
  }
}

/**
 * Hands the notification back to Payfast to confirm they really sent it.
 * This is the check that makes a forged ITN useless.
 */
export async function validateWithPayfast(
  rawBody: string,
  config: PayfastConfig,
): Promise<boolean> {
  try {
    const response = await fetch(config.validateUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: rawBody,
    })
    const text = (await response.text()).trim()
    return text.startsWith('VALID')
  } catch {
    return false
  }
}

/** Payfast's `payment_status` mapped onto our order statuses. */
export function mapPayfastStatus(status: string): 'paid' | 'failed' | 'cancelled' | 'pending' {
  switch (status?.toUpperCase()) {
    case 'COMPLETE':
      return 'paid'
    case 'CANCELLED':
      return 'cancelled'
    case 'FAILED':
      return 'failed'
    default:
      return 'pending'
  }
}
