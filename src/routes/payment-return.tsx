import { useEffect } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useCart } from '@/lib/cart'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/payment-return')({
  head: () => ({ meta: seo({ title: 'Payment return', description: 'Check your ALSOO. order.', noindex: true }) }),
  component: PaymentReturn,
})

function PaymentReturn() {
  const { pending, ready } = useCart()
  const navigate = useNavigate()
  const reference = pending && /^ALS-[A-Z0-9]{6}$/.test(pending.reference) ? pending.reference : null
  useEffect(() => {
    // Never use any status, reference or URL supplied in the return query.
    // The status page reads the site's own verified order record.
    if (ready && reference) void navigate({ to: '/order/$reference', params: { reference }, replace: true })
  }, [ready, reference, navigate])
  return (
    <section className="section shell">
      <h1 className="u-display u-d2">Back from payment</h1>
      <p className="u-lede mt-4 max-w-xl" role="status">
        {!ready || reference
          ? 'Finding your order so you can check its payment status…'
          : 'We couldn’t find the order reference in this browser. If you already paid, contact us before trying again.'}
      </p>
      {ready && reference
        ? <Link className="btn mt-6" to="/order/$reference" params={{ reference }}>Check order status</Link>
        : <Link className="btn mt-6" to="/contact">Contact us</Link>}
    </section>
  )
}
