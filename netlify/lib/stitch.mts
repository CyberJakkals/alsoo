import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { stitchConfig } from './env.mts'

type Credentials = Pick<ReturnType<typeof stitchConfig>, 'clientId' | 'clientSecret'>
const EXPRESS = 'https://express.stitch.money'
export const LINK_LIFETIME_MS = 30 * 60 * 1000
const id = z.string().min(1).max(200)
const cents = z.number().int().min(100)
const linkSchema = z.object({
  id,
  paymentId: id.nullish(),
  merchantReference: z.string(),
  amount: cents,
  status: z.enum(['PENDING', 'EXPIRED', 'PAID', 'CANCELLED']),
  link: z.string(),
})
const eventSchema = z.object({
  id,
  status: z.literal('PAID'),
  amount: cents,
  type: z.enum(['LINK', 'CONSENT', 'SUBSCRIPTION', 'TERMINAL']),
  linkId: id.nullable(),
  consentId: id.nullable(),
  subscriptionId: id.nullable(),
  terminalSessionId: id.nullable(),
})
const paymentSchema = z.object({
  id,
  amount: cents,
  status: z.enum(['PAID', 'SETTLED']),
  type: z.literal('LINK'),
  merchantReference: z.string().nullish(),
  paidAt: z.string().nullish(),
})
const tokenResponse = z.object({ success: z.literal(true), data: z.object({ accessToken: z.string().min(1).max(8192) }) })
const linkResponse = z.object({ success: z.literal(true), data: z.object({ payment: linkSchema }) })
const searchResponse = z.object({ success: z.literal(true), data: z.object({ payments: z.array(linkSchema) }) })
const paymentResponse = z.object({ success: z.literal(true), data: z.object({ payment: paymentSchema }) })

export type StitchLink = z.infer<typeof linkSchema>
export type StitchPaidEvent = z.infer<typeof eventSchema>

export class StitchError extends Error {
  constructor(readonly operation: string, readonly status: number = 0) {
    super(`Stitch Express ${operation} failed${status ? ` (HTTP ${status})` : ''}`)
  }
}

/** The only URLs we send shoppers to are URLs returned by Express itself. */
export function stitchHostedUrl(link: string, returnUrl: string): string {
  const url = new URL(link)
  if (url.origin !== EXPRESS || url.username || url.password ||
    !/^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
    throw new StitchError('checkout URL validation')
  }
  url.hash = ''
  if (returnUrl) url.searchParams.set('redirect_url', returnUrl)
  return url.href
}

export interface StitchCreateInput {
  amount: number
  name: string
  email: string
  merchantReference: string
  expiresAt: Date
}

// Reuse the same short-lived token and coalesce concurrent token refreshes
// within a warm Netlify function instance. Never persist/log credentials.
let memo: {
  clientId: string
  clientSecret: string
  refreshAt: number
  token: Promise<string>
} | undefined

export function createStitchClient(config: Credentials, transport: typeof fetch = fetch) {
  async function request(path: string, init: RequestInit = {}) {
    let response: Response
    try {
      response = await transport(EXPRESS + path, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.timeout(6_500),
      })
    } catch {
      throw new StitchError(path.split('?')[0]!)
    }
    if (!response.ok) throw new StitchError(path.split('?')[0]!, response.status)
    return response.json().catch(() => { throw new StitchError('response format') }) as Promise<unknown>
  }

  async function token() {
    if (memo?.clientId === config.clientId && memo.clientSecret === config.clientSecret &&
      Date.now() < memo.refreshAt) return memo.token
    const minted = request('/api/v1/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        scope: 'client_paymentrequest',
      }),
    }).then((body) => tokenResponse.parse(body).data.accessToken)
    memo = { clientId: config.clientId, clientSecret: config.clientSecret, refreshAt: Date.now() + 14 * 60 * 1000, token: minted }
    try { return await minted } catch (error) {
      if (memo?.token === minted) memo = undefined
      throw error
    }
  }

  async function authenticated(path: string, body?: object) {
    async function call(bearer: string) {
      return request(path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${bearer}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
    }
    const bearer = await token()
    try { return await call(bearer) } catch (error) {
      // A rejected authentication did not create a link; other failed POSTs
      // are deliberately never retried (the link API has no idempotency key).
      if (!(error instanceof StitchError) || error.status !== 401) throw error
      if (memo?.token && await memo.token.catch(() => '') === bearer) memo = undefined
      return call(await token())
    }
  }

  return {
    async createLink(input: StitchCreateInput): Promise<StitchLink> {
      const name = Array.from(input.name.replace(/\s+/gu, ' ').trim())
      return linkResponse.parse(await authenticated('/api/v1/payment-links', {
        amount: input.amount,
        payerName: name.length >= 3 ? name.slice(0, 40).join('') : `${input.name} (ALSOO customer)`,
        merchantReference: input.merchantReference,
        payerEmailAddress: input.email,
        expiresAt: input.expiresAt.toISOString(),
        collectDeliveryDetails: false,
        skipCheckoutPage: true,
      })).data.payment
    },
    async getLink(linkId: string) {
      return linkResponse.parse(await authenticated(`/api/v1/payment-links/${encodeURIComponent(linkId)}`)).data.payment
    },
    async findLink(merchantReference: string) {
      const params = new URLSearchParams({ merchantReference, limit: '20' })
      const result = searchResponse.parse(await authenticated(`/api/v1/payment-links?${params}`))
      const links = result.data.payments.filter((link) => link.merchantReference === merchantReference)
      if (links.length > 1) throw new StitchError('more than one link matched the order')
      return links[0]
    },
    async getPayment(paymentId: string) {
      return paymentResponse.parse(await authenticated(`/api/v1/payment/${encodeURIComponent(paymentId)}`)).data.payment
    },
  }
}

/** Svix v1 HMAC over exact bytes: message id, delivery timestamp, raw body. */
export function verifyStitchSignature(headers: Headers, raw: Uint8Array, secret: string, now = Date.now()): string | null {
  const messageId = headers.get('svix-id')
  const timestamp = headers.get('svix-timestamp')
  const signatures = headers.get('svix-signature')
  if (!messageId || !/^[a-zA-Z0-9_-]{1,200}$/.test(messageId) ||
    !timestamp || !/^\d{1,12}$/.test(timestamp) || !signatures ||
    !/^whsec_[A-Za-z0-9+/_-]+={0,2}$/.test(secret) ||
    Math.abs(Math.floor(now / 1000) - Number(timestamp)) > 300) return null
  const key = Buffer.from(secret.slice(6), 'base64')
  if (!key.length) return null
  const digest = createHmac('sha256', key).update(`${messageId}.${timestamp}.`).update(raw).digest()
  for (const entry of signatures.split(/\s+/u)) {
    const [version, signature, extra] = entry.split(',')
    if (version !== 'v1' || !signature || extra || !/^[A-Za-z0-9+/]+={0,2}$/.test(signature)) continue
    const received = Buffer.from(signature, 'base64')
    if (received.length === digest.length && timingSafeEqual(received, digest)) return messageId
  }
  return null
}

export function parseStitchPaidEvent(raw: Uint8Array) {
  return eventSchema.parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)))
}
