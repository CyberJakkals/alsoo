/**
 * The page a customer lands on after paying.
 *
 * They almost always get here before the gateway's server-to-server
 * notification does, so this polls the order rather than trusting the redirect.
 * The bag is cleared only once the order is actually `paid` — if a payment
 * failed, everything they chose is still sitting in the bag to try again.
 */

import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Wordmark } from '@/components/Wordmark'
import { seo } from '@/lib/seo'
import { formatZar } from '@/lib/money'
import { useCart } from '@/lib/cart'
import { forgetStitchAttempt } from '@/lib/payment'
import { site } from '@/config/site'

interface OrderItem {
  sku: string
  name: string
  variant: string | null
  quantity: number
  unitPriceCents: number
  lineTotalCents: number
}

interface OrderView {
  reference: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | string
  gateway: string | null
  subtotalCents: number
  shippingCents: number
  totalCents: number
  customerName: string
  shipCity: string
  shipProvince: string
  items: Array<OrderItem>
}

/** Roughly a minute of polling — beyond that, a notification is not coming. */
const POLL_MS = 3000
const MAX_POLLS = 20

export const Route = createFileRoute('/order/$reference')({
  head: ({ params }) => ({
    meta: seo({
      title: `Order ${params.reference}`,
      description: 'Your ALSOO.™ order.',
      noindex: true,
    }),
  }),
  component: OrderPage,
})

function OrderPage() {
  const { reference } = Route.useParams()
  const { clear, pending, setPending, lines, ready } = useCart()

  const [order, setOrder] = useState<OrderView | null>(null)
  const [missing, setMissing] = useState(false)
  const [settled, setSettled] = useState(false)
  const cleared = useRef(false)

  useEffect(() => {
    let live = true
    let polls = 0
    let timer: ReturnType<typeof setTimeout> | null = null

    async function look() {
      polls += 1
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(reference)}`,
        )
        if (!live) return
        if (response.status === 404) {
          setMissing(true)
          return
        }
        if (response.ok) {
          const body = (await response.json()) as OrderView
          if (!live) return
          if (typeof body.status === 'string') {
            setOrder(body)
            if (body.status !== 'pending') {
              setSettled(true)
              return
            }
          }
        }
        // Anything else — a 503 while the database catches its breath — is not
        // an answer either. Fall through and ask again.

      } catch {
        // A dropped request is not an answer. Try again on the next tick.
      }
      if (live && polls < MAX_POLLS) timer = setTimeout(look, POLL_MS)
      else if (live) setSettled(true)
    }

    void look()
    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [reference])

  // Empty the bag exactly once, and only against a confirmed payment.
  useEffect(() => {
    if (!ready || order?.status !== 'paid' || cleared.current) return
    if (pending?.reference === order.reference) {
      cleared.current = true
      if (lines.length === order.items.length && order.items.every((item) =>
        lines.some((line) => line.sku === item.sku && line.qty === item.quantity),
      )) clear()
      setPending(null)
    }
    if (order.gateway === 'stitch' || order.gateway === 'stitch-test') {
      if (pending?.reference === order.reference) forgetStitchAttempt()
    }
  }, [order, clear, pending, setPending, lines, ready])

  if (missing) {
    return (
      <Shell
        icon={<XCircle size={22} strokeWidth={1.8} aria-hidden="true" />}
        kicker="Not found"
        title="We cannot find that order."
        lede={`Reference ${reference} is not one of ours. If you have just paid and are seeing this, email us and we will track it down straight away.`}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact" className="btn">
            Contact us
          </Link>
          <Link to="/shop" search={{ format: 'premixed' }} className="btn btn-ghost">
            Back to the shop
          </Link>
        </div>
      </Shell>
    )
  }

  const status = order?.status ?? 'loading'

  if (status === 'paid') {
    return (
      <Shell
        icon={<CheckCircle2 size={22} strokeWidth={1.8} aria-hidden="true" />}
        kicker={`Order ${reference} · Paid`}
        title="Thank you. That is your coffee sorted."
        lede={`We have confirmed your payment and saved your delivery details for ${order?.shipCity}. Keep reference ${reference} for your records.`}
      >
        {order ? <Lines order={order} /> : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/shop" search={{ format: 'premixed' }} className="btn">
            Keep browsing
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
          </Link>
          <Link to="/process" className="btn btn-ghost">
            How to make it
          </Link>
        </div>
      </Shell>
    )
  }

  if (status === 'failed' || status === 'cancelled') {
    return (
      <Shell
        icon={<XCircle size={22} strokeWidth={1.8} aria-hidden="true" />}
        kicker={`Order ${reference} · Not paid`}
        title={
          status === 'cancelled'
            ? 'That payment was cancelled.'
            : 'That payment did not go through.'
        }
        lede="Nothing was charged. Everything you chose is still in your bag, so you can try again with the same or a different payment method."
      >
        {order ? <Lines order={order} /> : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/checkout" className="btn">
            Try again
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
          </Link>
          <Link to="/contact" className="btn btn-ghost">
            Ask us for help
          </Link>
        </div>
      </Shell>
    )
  }

  if (status === 'refunded') {
    return (
      <Shell
        icon={<Clock size={22} strokeWidth={1.8} aria-hidden="true" />}
        kicker={`Order ${reference} · Refunded`}
        title="This order has been refunded."
        lede={`The money is on its way back to where it came from. Bank timings are not ours to control, but it is usually a few working days. Any questions, email ${site.email}.`}
      >
        {order ? <Lines order={order} /> : null}
      </Shell>
    )
  }

  // Still pending: either we are polling, or the gateway is taking its time.
  return (
    <Shell
      icon={<Clock size={22} strokeWidth={1.8} aria-hidden="true" />}
      kicker={`Order ${reference}`}
      title={settled ? 'Payment not confirmed yet.' : 'Confirming your payment…'}
      lede={
        settled
          ? `Some payments take a few minutes to confirm. If you have paid, check this page again or contact us with reference ${reference} before making another payment.`
          : 'We’re waiting for confirmation from the payment provider. You can return to this page later to check again.'
      }
    >
      {order ? <Lines order={order} /> : null}
      {settled ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => window.location.reload()} className="btn">
            Check again
          </button>
          <Link to="/contact" className="btn btn-ghost">
            Contact us
          </Link>
          <Link to="/checkout" className="btn btn-ghost">
            Back to checkout
          </Link>
        </div>
      ) : (
        <p className="u-label mt-8 text-ink-faint" aria-live="polite">
          Checking your payment status…
        </p>
      )}
    </Shell>
  )
}

function Lines({ order }: { order: OrderView }) {
  return (
    <div className="mt-9 w-full max-w-lg border border-line bg-paper">
      <h2 className="u-label border-b border-line px-5 py-3.5 text-ink">
        What you ordered
      </h2>
      <ul className="px-5">
        {order.items.map((item) => (
          <li
            key={item.sku}
            className="flex items-baseline justify-between gap-4 border-b border-line py-3.5 last:border-b-0"
          >
            <span className="min-w-0">
              <span className="u-label-tight block text-ink">{item.name}</span>
              <span className="mt-1 block text-[0.8125rem] text-ink-soft">
                {item.variant ? `${item.variant} · ` : ''}
                {item.sku} · × {item.quantity}
              </span>
            </span>
            <span className="u-label-tight shrink-0 text-ink">
              {formatZar(item.lineTotalCents)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-line px-5 py-4 text-sm">
        <div className="flex justify-between text-ink-soft">
          <dt>Subtotal</dt>
          <dd>{formatZar(order.subtotalCents)}</dd>
        </div>
        <div className="flex justify-between text-ink-soft">
          <dt>Delivery to {order.shipProvince}</dt>
          <dd>{formatZar(order.shippingCents)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <dt className="u-label text-ink">Total</dt>
          <dd className="u-display text-[1.125rem] leading-none">
            {formatZar(order.totalCents)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

function Shell({
  icon,
  kicker,
  title,
  lede,
  children,
}: {
  icon: React.ReactNode
  kicker: string
  title: string
  lede: string
  children?: React.ReactNode
}) {
  return (
    <section className="shell flex min-h-[70vh] flex-col items-start py-16 lg:py-24">
      <p className="u-label enter-fade flex items-center gap-2.5 text-ink-soft">
        {icon}
        {kicker}
      </p>
      <h1 className="u-display u-d1 enter mt-5 max-w-3xl">{title}</h1>
      <p className="u-lede enter mt-5 max-w-xl" style={{ animationDelay: '120ms' }}>
        {lede}
      </p>
      {children}
      <Wordmark className="pointer-events-none mt-16 select-none text-[13vw] leading-none text-ink/[0.05]" />
    </section>
  )
}
