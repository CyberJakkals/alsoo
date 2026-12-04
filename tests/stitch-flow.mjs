// Local integration test: real embedded Postgres, mock Stitch and Bob Go.
// Run after pnpm install --frozen-lockfile. No credentials or network needed.
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const store = join(root, 'node_modules/.pnpm')
const packages = await readdir(store)
const fromStore = async (prefix, entry) => {
  const directory = packages.find((name) => name.startsWith(prefix))
  assert.ok(directory, `Missing local test dependency: ${prefix}`)
  return import(pathToFileURL(join(store, directory, 'node_modules', entry)).href)
}
const { build } = await fromStore('esbuild@', 'esbuild/lib/main.js')
const { PGlite } = await fromStore('@electric-sql+pglite@', '@electric-sql/pglite/dist/index.js')
const { drizzle } = await import('drizzle-orm/pglite')
const postgres = new PGlite()
globalThis.stitchTestDatabase = drizzle({ client: postgres })
const migrations = resolve(root, 'netlify/database/migrations')
for (const dir of (await readdir(migrations)).sort()) {
  await postgres.exec(await readFile(join(migrations, dir, 'migration.sql'), 'utf8'))
}
const bundle = await build({
  stdin: {
    contents: `
      export { default as checkout } from './netlify/functions/checkout.mts';
      export { default as webhook } from './netlify/functions/stitch-webhook.mts';
      export { default as config } from './netlify/functions/payment-config.mts';
      export { default as status } from './netlify/functions/order-status.mts';
      export { findUnsyncedPaidOrders } from './netlify/lib/orders.mts';
      export { stitchHostedUrl, verifyStitchSignature } from './netlify/lib/stitch.mts';
      export { parseHandoff } from './src/lib/payment.ts';
      export { catalogue } from './src/data/products.ts';
    `,
    resolveDir: root, sourcefile: 'payment-test-entry.mts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
  plugins: [{
    name: 'local-postgres',
    setup(plugin) {
      plugin.onResolve({ filter: /\/db\/index$/ }, () => ({ path: 'db', namespace: 'test' }))
      plugin.onLoad({ filter: /.*/, namespace: 'test' }, () => ({ contents: 'export const db = globalThis.stitchTestDatabase' }))
    },
  }],
})
const { checkout, webhook, config, status, findUnsyncedPaidOrders, stitchHostedUrl, verifyStitchSignature, parseHandoff, catalogue } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const key = Buffer.from('local-only-mock-signing-key')
Object.assign(process.env, {
  STITCH_SITE_URL: 'https://shop.example',
  STITCH_MODE: 'test',
  STITCH_CHECKOUT_ORIGIN: '',
  STITCH_CLIENT_ID: 'test-fixture',
  STITCH_CLIENT_SECRET: 'fixture-not-a-secret',
  STITCH_WEBHOOK_SECRET: 'whsec_' + key.toString('base64'),
  STOREFRONT_CLOSED: 'false',
  BOBGO_API_KEY: 'fixture-only',
})

const links = new Map()
let tokenCalls = 0
let bobgoCalls = 0
let dropNextResponse = false
globalThis.fetch = async (input, init) => {
  const url = new URL(input)
  if (url.origin === 'https://api.bobgo.co.za') {
    assert.equal(init.method, 'POST')
    assert.equal(JSON.parse(init.body).payment_status, 'paid')
    bobgoCalls++
    return Response.json({ id: 101 })
  }
  assert.equal(url.origin, 'https://express.stitch.money')
  const path = url.pathname
  if (path === '/api/v1/token') {
    tokenCalls++
    assert.equal(JSON.parse(init.body).scope, 'client_paymentrequest')
    return Response.json({ success: true, data: { accessToken: 'signed.token.' + 'x'.repeat(800) } })
  }
  assert.match(new Headers(init.headers).get('Authorization') ?? '', /^Bearer signed\.token\./)
  if (path === '/api/v1/payment-links' && init.method === 'POST') {
    const body = JSON.parse(init.body)
    assert.equal(body.collectDeliveryDetails, false)
    assert.equal(body.skipCheckoutPage, true)
    assert.ok(Number.isInteger(body.amount) && body.amount > 100)
    assert.ok(Date.parse(body.expiresAt) > Date.now())
    const id = 'link' + (links.size + 1)
    const route = process.env.STITCH_MODE === 'test' ? '/test/payment/' + id : '/' + id
    const link = { id, amount: body.amount, merchantReference: body.merchantReference,
      status: 'PENDING', paymentId: null, link: 'https://express.stitch.money' + route }
    links.set(id, link)
    if (dropNextResponse) { dropNextResponse = false; throw new Error('fixture connection lost') }
    return Response.json({ success: true, data: { payment: link } })
  }
  if (path === '/api/v1/payment-links') {
    const payments = [...links.values()].filter((link) => link.merchantReference === url.searchParams.get('merchantReference'))
    return Response.json({ success: true, data: { payments } })
  }
  if (path.startsWith('/api/v1/payment-links/')) {
    return Response.json({ success: true, data: { payment: links.get(path.split('/').pop()) } })
  }
  if (path.startsWith('/api/v1/payment/')) {
    const link = [...links.values()].find((link) => link.paymentId === path.split('/').pop())
    return Response.json({ success: true, data: { payment: {
      id: link.paymentId, amount: link.amount, merchantReference: link.merchantReference, status: 'SETTLED', type: 'LINK',
    } } })
  }
  throw new Error('Unexpected mock request ' + path)
}

const jobs = []
const context = { deploy: { context: 'deploy-preview' }, waitUntil: (job) => jobs.push(job) }
const ctxFor = (reference) => ({ ...context, params: { reference } })
const host = 'https://shop.example'
const customer = { name: 'Test Person', email: 'fixture@example.invalid', phone: '0120000000', line1: '1 Test Street',
  suburb: 'Hatfield', city: 'Pretoria', province: 'Gauteng', postalCode: '0083' }
const sku = Object.keys(catalogue)[0]
const pay = (attempt, quantity = 1) => checkout(new Request(host + '/api/checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ attempt, items: [{ sku, qty: quantity }], customer, totalCents: 100 }),
}), context)
async function order(reference) {
  return (await status(new Request(host + '/api/orders/' + reference), ctxFor(reference))).json()
}
function deliver(link, messageId, overrides = {}, signed = true) {
  const body = JSON.stringify({ id: link.paymentId, status: 'PAID', type: 'LINK', amount: link.amount,
    linkId: link.id, consentId: null, subscriptionId: null, terminalSessionId: null, ...overrides })
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signature = createHmac('sha256', key).update(`${messageId}.${timestamp}.${body}`).digest('base64')
  return webhook(new Request(host + '/api/payments/stitch/webhook', {
    method: 'POST', body, headers: { 'svix-id': messageId, 'svix-timestamp': timestamp,
      'svix-signature': signed ? 'v1,' + signature : 'v1,AAAA' },
  }), context)
}

const now = 1614265330 * 1000
const known = new Headers({ 'svix-id': 'msg_p5jXN8AQM9LWM0D4loKWxJek', 'svix-timestamp': '1614265330',
  'svix-signature': 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=' })
const knownSecret = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw'
assert.equal(verifyStitchSignature(known, Buffer.from('{"test": 2432232314}'), knownSecret, now), known.get('svix-id'))
assert.equal(verifyStitchSignature(known, Buffer.from('{"test": 2432232314}'), knownSecret, now + 301000), null)
assert.equal(verifyStitchSignature(known, Buffer.from('{"test":2432232314}'), knownSecret, now), null)

const attempt = randomUUID()
const responses = await Promise.all([pay(attempt), pay(attempt)])
const handoff = await responses.find((response) => response.ok).json()
assert.equal(links.size, 1)
assert.equal(handoff.totalCents, catalogue[sku].price + 12000)
assert.equal(new URL(handoff.action).searchParams.get('redirect_url'), host + '/payment-return')
assert.equal(new URL(parseHandoff(handoff).action).pathname, '/test/payment/link1')
assert.equal(handoff.checkoutOrigin, 'https://express.stitch.money')
assert.equal((await order(handoff.reference)).status, 'pending')
assert.equal((await (await pay(attempt)).json()).action, handoff.action)
assert.equal((await pay(attempt, 2)).status, 409)
assert.equal(links.size, 1)

const sandbox = links.get('link1')
sandbox.status = 'PAID'
sandbox.paymentId = 'pay1'
assert.equal((await deliver(sandbox, 'msg_tampered', {}, false)).status, 401)
assert.equal((await deliver(sandbox, 'msg_amount', { amount: 100 })).status, 422)
assert.equal((await order(handoff.reference)).status, 'pending')
const duplicate = await Promise.all([deliver(sandbox, 'msg_test'), deliver(sandbox, 'msg_test')])
assert.deepEqual(duplicate.map((result) => result.status), [204, 204])
assert.equal((await order(handoff.reference)).status, 'paid')
assert.equal((await postgres.query('select * from payment_events')).rows.length, 1)
assert.equal((await (await pay(attempt)).json()).status, 'paid')
assert.equal(links.size, 1)
assert.equal(bobgoCalls, 0)
await postgres.exec("update orders set paid_at = now() - interval '2 minutes'")
assert.equal((await findUnsyncedPaidOrders()).length, 0)
assert.equal(tokenCalls, 1)

const expired = randomUUID()
assert.equal((await pay(expired)).status, 200)
links.get('link2').status = 'EXPIRED'
assert.equal((await pay(expired)).status, 410)
const lost = randomUUID()
dropNextResponse = true
assert.equal((await pay(lost)).status, 503)
assert.equal((await pay(lost)).status, 200)
assert.equal(links.size, 3)

process.env.STITCH_MODE = 'live'
process.env.STITCH_CLIENT_ID = 'fixture-live'
assert.equal((await (await config(new Request(host), context)).json()).gateways[0].available, false)
context.deploy.context = 'production'
assert.equal((await (await config(new Request(host), context)).json()).gateways[0].available, true)
const live = await (await pay(randomUUID())).json()
assert.equal(new URL(parseHandoff(live).action).pathname, '/link4')
const completed = links.get('link4')
completed.status = 'PAID'
completed.paymentId = 'livepay'
const liveEvents = await Promise.all([deliver(completed, 'msg_live'), deliver(completed, 'msg_live')])
assert.deepEqual(liveEvents.map((result) => result.status), [204, 204])
await Promise.all(jobs)
assert.equal((await order(live.reference)).status, 'paid')
assert.equal(bobgoCalls, 1)

const extraOrigin = 'https://test-checkout.stitch.money' // mocked alternate provider origin
const alternate = extraOrigin + '/pay/fixture'
assert.throws(() => stitchHostedUrl(alternate, host + '/payment-return'), { reason: 'unapproved-origin' })
assert.equal(stitchHostedUrl(alternate, host + '/payment-return', extraOrigin).origin, extraOrigin)
assert.equal(parseHandoff({ ...handoff, action: alternate, checkoutOrigin: extraOrigin }).action, alternate)
for (const url of [
  'http://express.stitch.money/pay/fixture',
  'https://express.stitch.money.evil.invalid/pay/fixture',
  'https://express.stitch.money:8443/pay/fixture',
  'https://customer@express.stitch.money/pay/fixture',
  'https://express.stitch.money/api/payment/fixture',
  'https://express.stitch.money/login',
]) {
  assert.throws(() => stitchHostedUrl(url, host + '/payment-return'))
  assert.throws(() => parseHandoff({ ...handoff, action: url }))
}
assert.throws(() => stitchHostedUrl('https://outside.invalid/pay/fixture', '', 'https://outside.invalid'),
  { reason: 'invalid-configured-origin' })

// A successful payment link creation can still be rejected by ALSOO's handoff.
// Verify the resulting safe diagnostic without dumping a provider response.
const originalFetch = globalThis.fetch
const originalErrorLogger = console.error
const diagnosticLines = []
console.error = (...args) => diagnosticLines.push(args.join(' '))
try {
  for (const failure of ['schema', 'hosted-url']) {
    globalThis.fetch = async (input, init) => {
      const response = await originalFetch(input, init)
      if (new URL(input).pathname !== '/api/v1/payment-links' || init?.method !== 'POST') return response
      const data = await response.json()
      if (failure === 'schema') data.data.payment.amount = 'case-sensitive-fixture-do-not-log'
      else data.data.payment.link = 'https://invalid.example.invalid/private-checkout-link'
      return Response.json(data)
    }
    const failed = await pay(randomUUID())
    assert.equal(failed.status, 503)
    assert.match((await failed.json()).error, /could not open secure payment/i)
    const last = diagnosticLines.at(-1)
    assert.match(last, failure === 'schema' ? /"kind":"stitch-response-schema".*"fields":\["data.payment.amount"\]/ : /"operation":"hosted-url-validation"/)
    assert.doesNotMatch(last, /fixture-do-not-log|private-checkout-link|example.invalid/)
  }
} finally {
  globalThis.fetch = originalFetch
  console.error = originalErrorLogger
}

await postgres.close()
console.log('Stitch integration passed: migrations, checkout retry and recovery, Svix signature, amount validation, and test/live Bob Go isolation.')
