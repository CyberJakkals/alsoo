/**
 * GET /api/payments/config — whether payment is actually usable.
 *
 * The checkout asks this before it offers to take money, so a site whose
 * Stitch credentials are missing says so plainly instead of presenting a
 * button that dead-ends at the gateway. Only public availability is returned.
 */

import type { Config, Context } from '@netlify/functions'
import { stitchConfig, stitchReady, storefrontClosed } from '../lib/env.mts'
import { commerce } from '../../src/config/site'

export default async (_request: Request, context: Context) => {
  const stitch = stitchConfig(context?.deploy?.context)
  const closed = storefrontClosed()

  return Response.json(
    {
      shippingCents: commerce.shipping,
      storefrontClosed: closed,
      gateways: [
        {
          id: 'stitch',
          name: 'Stitch Express',
          blurb: 'Choose from the payment methods available on Stitch’s secure checkout.',
          available: !closed && stitchReady(stitch) && Boolean(stitch.returnUrl),
          sandbox: stitch.sandbox,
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
