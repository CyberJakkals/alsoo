/**
 * GET /api/payments/config — whether payment is actually usable.
 *
 * The checkout asks this before it offers to take money, so a site whose
 * Payfast credentials are missing says so plainly instead of presenting a
 * button that dead-ends at the gateway. Nothing secret is returned: only
 * whether it is configured, and whether it is pointed at the sandbox.
 */

import type { Config } from '@netlify/functions'
import { payfastConfig, payfastReady, storefrontClosed } from '../lib/env.mts'
import { commerce } from '../../src/config/site'

export default async () => {
  const payfast = payfastConfig()
  const closed = storefrontClosed()

  return Response.json(
    {
      shippingCents: commerce.shipping,
      storefrontClosed: closed,
      gateways: [
        {
          id: 'payfast',
          name: 'Payfast',
          blurb: 'Card, Instant EFT, SnapScan, Mobicred and more.',
          available: !closed && payfastReady(payfast),
          sandbox: payfast.sandbox,
        },
      ],
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export const config: Config = {
  path: '/api/payments/config',
  method: ['GET'],
}
