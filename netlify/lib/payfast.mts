/**
 * Legacy PayFast ITN validation for orders already started before migration.
 * New checkout and payment-link creation use Stitch Express.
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

/* ── Instant Transaction Notification ─────────────────────────────────────── */

/**
 * Signature check for an inbound ITN.
 *
 * Use the fields exactly as posted, in order, including empty ones.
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
