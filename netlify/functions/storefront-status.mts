/** Public boolean status for the storefront purchase controls. */

import type { Config } from '@netlify/functions'
import { storefrontClosed } from '../lib/env.mts'

export default async () =>
  Response.json(
    { closed: storefrontClosed() },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  )

export const config: Config = {
  path: '/api/storefront-status',
  method: ['GET'],
}
