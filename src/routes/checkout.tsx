/**
 * Checkout.
 *
 * The one page on the site that has to survive being left and returned to.
 * Everything here is written around that: the bag and the address are in
 * localStorage, the order keeps its reference across attempts, and every way
 * a browser can come back into this page resets the pay button.
 */

import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Lock, RotateCcw, ShieldCheck } from 'lucide-react'
import { Field } from '@/components/Field'
import { OrderSummary } from '@/components/OrderSummary'
import { seo } from '@/lib/seo'
import { formatZar } from '@/lib/money'
import { useCart } from '@/lib/cart'
import { usePaymentHandoff, useStickyForm, type Handoff } from '@/lib/payment'
import { PROVINCES } from '@/data/provinces'
import { storefront } from '@/config/storefront'
import { useStorefront } from '@/lib/storefront'

interface CheckoutSearch {
  /** Set by Payfast's cancel URL, so we can say what happened. */
  cancelled?: string
}

/** What `/api/payments/config` reports back about Payfast. */
interface GatewayOption {
  id: string
  name: string
  blurb: string
  available: boolean
  sandbox: boolean
}

const FORM_KEY = 'alsoo.delivery.v1'

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  line1: '',
  line2: '',
  suburb: '',
  city: '',
  province: '',
  postalCode: '',
  notes: '',
}

export const Route = createFileRoute('/checkout')({
  validateSearch: (search: Record<string, unknown>): CheckoutSearch => ({
    cancelled: typeof search.cancelled === 'string' ? search.cancelled : undefined,
  }),
  head: () => ({
    meta: seo({
      title: 'Checkout',
      description: 'Delivery details and payment for your ALSOO.™ order.',
      noindex: true,
    }),
  }),
  component: Checkout,
})

function Checkout() {
  const { cancelled } = Route.useSearch()
  const { lines, subtotal, shipping, total, ready, pending, setPending } = useCart()
  const { closed } = useStorefront()
  const [values, update, formReady] = useStickyForm(FORM_KEY, EMPTY)
  const { state, error, stalled, start, retry, setError } = usePaymentHandoff()

  /** `null` while we are still asking. */
  const [payfast, setPayfast] = useState<GatewayOption | null>(null)
  const [asked, setAsked] = useState(false)

  // Whether Payfast has working credentials is a server-side fact, so ask
  // rather than assume, and say so plainly if the answer is no.
  useEffect(() => {
    if (closed) {
      setAsked(true)
      return
    }

    let live = true
    fetch('/api/payments/config')
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { gateways?: Array<GatewayOption> } | null) => {
        if (!live) return
        setPayfast(body?.gateways?.find((option) => option.id === 'payfast') ?? null)
        setAsked(true)
      })
      .catch(() => {
        // Leave it unknown. The checkout endpoint will say so if it cannot.
        if (live) setAsked(true)
      })
    return () => {
      live = false
    }
  }, [closed])

  const nothingAvailable = asked && !payfast?.available
  const busy = state === 'starting' || state === 'leaving'
  const empty = ready && lines.length === 0

  /**
   * A pending order is only worth resuming while the bag still matches it.
   * If someone edited the bag after bailing out, the reference is reused but
   * the order is repriced server-side, so this is a message, not a lock.
   */
  const resumable = pending && !empty ? pending : null

  async function pay() {
    setError(null)
    if (closed) {
      setError(
        'The online store is temporarily paused from 16 to 26 October. Purchasing will resume thereafter.',
      )
      return
    }
    await start(
      {
        reference: pending?.reference ?? null,
        items: lines.map((line) => ({ sku: line.sku, qty: line.qty })),
        customer: values,
      },
      (handoff: Handoff) =>
        setPending({
          reference: handoff.reference,
          totalCents: handoff.totalCents,
          gateway: handoff.gateway,
          startedAt: Date.now(),
        }),
    )
  }

  return (
    <>
      <header className="border-b border-line bg-sand">
        <div className="shell py-12 lg:py-14">
          <p className="u-label enter-fade text-ink-soft">Almost there</p>
          <h1 className="u-display u-d1 enter mt-4">Checkout</h1>
          <p className="u-lede enter mt-5 max-w-xl" style={{ animationDelay: '120ms' }}>
            Tell us where it is going, then pay securely through Payfast.
            Nothing about your card ever touches our servers.
          </p>
        </div>
      </header>

      <section className="section-tight">
        <div className="shell">
          {closed ? (
            <div className="border border-ink/20 bg-paper p-8 text-center sm:p-10 lg:p-14">
              <p className="u-label text-ink-faint">{storefront.noticeTitle}</p>
              <h2 className="u-display u-d3 mx-auto mt-3 max-w-2xl">
                {storefront.noticeHeading}
              </h2>
              <p className="u-lede mx-auto mt-5 max-w-xl text-ink-soft">
                {storefront.noticeBody}
              </p>
              <p className="mx-auto mt-4 max-w-xl text-[0.875rem] leading-relaxed text-ink-faint">
                Any items already in your bag will stay saved in this browser.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/shop" search={{ format: 'premixed' }} className="btn">
                  Browse the range
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Link to="/contact" className="btn btn-ghost">
                  Contact us
                </Link>
              </div>
            </div>
          ) : !ready ? (
            <p className="u-label text-ink-faint">Loading your bag…</p>
          ) : empty ? (
            <div className="border border-line bg-paper p-10 text-center lg:p-14">
              <h2 className="u-display u-d3">Your bag is empty.</h2>
              <p className="u-lede mx-auto mt-3 max-w-md">
                {cancelled
                  ? 'That payment was cancelled and nothing was charged. Add something back in whenever you are ready.'
                  : 'Pick a function, pick a flavour, pick a format. We will keep it here while you decide.'}
              </p>
              <Link to="/shop" search={{ format: 'premixed' }} className="btn mt-8">
                Shop the range
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-[1.25fr_0.85fr] lg:gap-14">
              {/* ── Delivery details ─────────────────────────────────── */}
              <div>
                {cancelled ? (
                  <Notice tone="quiet" title="That payment was cancelled.">
                    Nothing was charged and nothing was lost. Your bag and your
                    details are exactly as you left them — pay again below when
                    you are ready.
                  </Notice>
                ) : null}

                {resumable && !cancelled ? (
                  <Notice
                    tone="quiet"
                    title={`Order ${resumable.reference} is waiting on payment.`}
                  >
                    We kept it open for you. Paying below finishes that same
                    order rather than starting a second one.{' '}
                    <Link
                      to="/order/$reference"
                      params={{ reference: resumable.reference }}
                      className="link-draw"
                    >
                      Check its status
                    </Link>
                    .
                  </Notice>
                ) : null}

                <h2 className="u-display u-d3">Delivery details</h2>

                <form
                  className="mt-7 grid gap-5 sm:grid-cols-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void pay()
                  }}
                >
                  <Field label="Full name" name="name" className="sm:col-span-2">
                    <input
                      id="name"
                      name="name"
                      className="field"
                      autoComplete="name"
                      required
                      value={values.name}
                      onChange={(event) => update({ name: event.target.value })}
                    />
                  </Field>

                  <Field label="Email" name="email">
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className="field"
                      autoComplete="email"
                      required
                      value={values.email}
                      onChange={(event) => update({ email: event.target.value })}
                    />
                  </Field>

                  <Field label="Mobile number" name="phone" optional>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className="field"
                      autoComplete="tel"
                      inputMode="tel"
                      value={values.phone}
                      onChange={(event) => update({ phone: event.target.value })}
                    />
                  </Field>

                  <Field label="Street address" name="line1" className="sm:col-span-2">
                    <input
                      id="line1"
                      name="line1"
                      className="field"
                      autoComplete="address-line1"
                      required
                      value={values.line1}
                      onChange={(event) => update({ line1: event.target.value })}
                    />
                  </Field>

                  <Field
                    label="Complex, unit or building"
                    name="line2"
                    className="sm:col-span-2"
                    optional
                  >
                    <input
                      id="line2"
                      name="line2"
                      className="field"
                      autoComplete="address-line2"
                      value={values.line2}
                      onChange={(event) => update({ line2: event.target.value })}
                    />
                  </Field>

                  {/*
                    Its own field rather than part of line 2: South African
                    couriers rate and route on the suburb, and Bob Go takes it
                    as `local_area`. Buried in a free-text line it is unusable.
                  */}
                  <Field label="Suburb" name="suburb">
                    <input
                      id="suburb"
                      name="suburb"
                      className="field"
                      autoComplete="address-level3"
                      required
                      value={values.suburb}
                      onChange={(event) => update({ suburb: event.target.value })}
                    />
                  </Field>

                  <Field label="City or town" name="city">
                    <input
                      id="city"
                      name="city"
                      className="field"
                      autoComplete="address-level2"
                      required
                      value={values.city}
                      onChange={(event) => update({ city: event.target.value })}
                    />
                  </Field>

                  <Field label="Postal code" name="postalCode">
                    <input
                      id="postalCode"
                      name="postalCode"
                      className="field"
                      autoComplete="postal-code"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      required
                      value={values.postalCode}
                      onChange={(event) =>
                        update({ postalCode: event.target.value.replace(/\D/g, '') })
                      }
                    />
                  </Field>

                  <Field label="Province" name="province">
                    <select
                      id="province"
                      name="province"
                      className="field"
                      autoComplete="address-level1"
                      required
                      value={values.province}
                      onChange={(event) => update({ province: event.target.value })}
                    >
                      <option value="">Choose a province</option>
                      {PROVINCES.map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field
                    label="Delivery notes"
                    name="notes"
                    className="sm:col-span-2"
                    optional
                  >
                    <textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      className="field"
                      placeholder="Gate code, a safe place to leave it, best time of day."
                      value={values.notes}
                      onChange={(event) => update({ notes: event.target.value })}
                    />
                  </Field>

                  {/* ── Payment ────────────────────────────────────── */}
                  <div className="sm:col-span-2">
                    <h2 className="u-display u-d3 mt-4">Payment</h2>

                    {!asked ? (
                      <p className="u-label mt-5 text-ink-faint">
                        Checking that payment is up…
                      </p>
                    ) : nothingAvailable ? (
                      <Notice tone="loud" title="Online payment is offline right now.">
                        We cannot take a card payment this minute. Email us at{' '}
                        <a href="mailto:hello@alsoo.co.za" className="link-draw">
                          hello@alsoo.co.za
                        </a>{' '}
                        and we will invoice you directly — your bag is saved here
                        in the meantime.
                      </Notice>
                    ) : (
                      <div className="mt-5 border border-line bg-paper p-4">
                        <p className="u-label-tight text-ink">
                          {payfast?.name ?? 'Payfast'}
                          {payfast?.sandbox ? (
                            <span className="ml-2 normal-case tracking-normal text-ink-faint">
                              (test mode)
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-soft">
                          {payfast?.blurb ??
                            'Card, Instant EFT, SnapScan, Mobicred and more.'}{' '}
                          You will finish paying on Payfast and come straight
                          back here.
                        </p>
                      </div>
                    )}

                    {error ? (
                      <p className="field-error mt-4" role="alert">
                        {error}
                      </p>
                    ) : null}

                    {/*
                      The redirect did not take — a blocked pop-up, a slow
                      network, an extension. Rather than leave a dead spinner,
                      hand over a link they can click themselves.
                    */}
                    {stalled ? (
                      <Notice tone="loud" title="Payment did not open.">
                        Your order is saved as {stalled.reference}. Try again and
                        it will pick up exactly where it left off.
                        <button
                          type="button"
                          onClick={() => retry(stalled)}
                          className="btn btn-sm mt-4"
                        >
                          <RotateCcw size={14} strokeWidth={2.2} aria-hidden="true" />
                          Open payment again
                        </button>
                      </Notice>
                    ) : null}

                    <button
                      type="submit"
                      className="btn mt-6 w-full"
                      disabled={busy || nothingAvailable || !formReady}
                    >
                      <Lock size={14} strokeWidth={2.2} aria-hidden="true" />
                      {busy
                        ? 'Opening secure payment…'
                        : `Pay ${formatZar(total)}`}
                    </button>

                    <p className="mt-3.5 flex items-start gap-2 text-[0.8125rem] leading-relaxed text-ink-faint">
                      <ShieldCheck
                        size={15}
                        strokeWidth={1.9}
                        aria-hidden="true"
                        className="mt-[0.15em] shrink-0"
                      />
                      Your card details are entered on Payfast's own secure
                      page and never touch our servers. If you change your mind
                      and press back, nothing is charged and nothing is lost.
                    </p>
                  </div>
                </form>
              </div>

              {/* ── Summary ──────────────────────────────────────────── */}
              <div className="lg:sticky lg:top-28 lg:self-start">
                <OrderSummary
                  lines={lines}
                  subtotal={subtotal}
                  shipping={shipping}
                  total={total}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function Notice({
  tone,
  title,
  children,
}: {
  tone: 'quiet' | 'loud'
  title: string
  children: React.ReactNode
}) {
  return (
    <div
      role="status"
      className={`mb-8 border p-5 ${
        tone === 'loud' ? 'border-ink bg-paper' : 'border-line bg-paper/70'
      }`}
    >
      <p className="u-label-tight text-ink">{title}</p>
      <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-soft">{children}</p>
    </div>
  )
}
