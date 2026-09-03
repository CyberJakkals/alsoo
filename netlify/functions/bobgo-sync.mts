/**
 * Scheduled retry for orders that were paid but never reached Bob Go.
 *
 * The push normally happens the moment Payfast confirms a payment. When that
 * one attempt fails — Bob Go down, a network blip, an API key rotated at the
 * wrong moment — the customer is still correctly paid up and nothing on the
 * site looks broken, but the parcel silently never gets fulfilled. That is the
 * worst failure this integration has, so it gets a sweep of its own rather
 * than a log line and some hope.
 *
 * Only orders paid more than a minute ago are considered, so this cannot race
 * the notification handler and open the same order twice.
 */

import type { Config } from '@netlify/functions'
import { bobgoConfig, bobgoReady } from '../lib/env.mts'
import { findUnsyncedPaidOrders, syncOrderToBobgo } from '../lib/orders.mts'

export default async () => {
  if (!bobgoReady(bobgoConfig())) {
    console.warn('Bob Go sync skipped: no API key configured')
    return new Response('Skipped', { status: 200 })
  }

  let pending: Awaited<ReturnType<typeof findUnsyncedPaidOrders>>
  try {
    pending = await findUnsyncedPaidOrders()
  } catch (error) {
    console.error('Bob Go sync could not read pending orders', error)
    return new Response('Error', { status: 500 })
  }

  if (pending.length === 0) return new Response('Nothing to sync', { status: 200 })

  let synced = 0
  // Sequential on purpose: a handful of orders at a time, and hammering a
  // partner API that is already unhappy is how a blip becomes a rate limit.
  for (const order of pending) {
    const ok = await syncOrderToBobgo(order.id).catch(() => false)
    if (ok) synced += 1
  }

  console.log(`Bob Go sync: ${synced}/${pending.length} order(s) pushed`)
  return new Response(`Synced ${synced} of ${pending.length}`, { status: 200 })
}

export const config: Config = {
  schedule: '*/15 * * * *',
}
