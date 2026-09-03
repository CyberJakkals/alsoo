import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCart, type ResolvedLine } from '@/lib/cart'
import { formatZar } from '@/lib/money'
import { img } from '@/lib/image'
import { commerce } from '@/config/site'

interface OrderSummaryProps {
  lines: Array<ResolvedLine>
  subtotal: number
  shipping: number
  total: number
}

/**
 * The bag, restated on the checkout page — still editable, because being sent
 * back to the shop to change a quantity is how people abandon a checkout.
 */
export function OrderSummary({ lines, subtotal, shipping, total }: OrderSummaryProps) {
  const { setQty, remove } = useCart()

  return (
    <div className="border border-line bg-paper">
      <h2 className="u-label border-b border-line px-6 py-4 text-ink">
        Your order
      </h2>

      <ul className="px-6">
        {lines.map((line) => (
          <li key={line.sku} className="flex gap-4 border-b border-line py-5">
            <div className="h-16 w-16 shrink-0 overflow-hidden bg-sand/60">
              <img
                src={img(line.product.image, { width: 128 })}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="u-label-tight text-ink">{line.product.name}</p>
              <p className="mt-1 text-[0.8125rem] text-ink-soft">
                {line.product.variant}
              </p>
              <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                {line.sku} · {formatZar(line.product.price)} each
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center border border-line">
                  <button
                    type="button"
                    onClick={() => setQty(line.sku, line.qty - 1)}
                    className="flex h-7 w-7 items-center justify-center text-ink-soft hover:text-ink"
                    aria-label={`One fewer ${line.product.name}`}
                  >
                    <Minus size={12} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  <span
                    className="u-label-tight w-6 text-center"
                    aria-label={`Quantity ${line.qty}`}
                  >
                    {line.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty(line.sku, line.qty + 1)}
                    className="flex h-7 w-7 items-center justify-center text-ink-soft hover:text-ink"
                    aria-label={`One more ${line.product.name}`}
                  >
                    <Plus size={12} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="u-label-tight text-ink">
                    {formatZar(line.lineTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(line.sku)}
                    className="text-ink-faint transition-colors hover:text-ink"
                    aria-label={`Remove ${line.product.name}`}
                  >
                    <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <dl className="space-y-2.5 px-6 py-5 text-sm">
        <div className="flex justify-between text-ink-soft">
          <dt>Subtotal</dt>
          <dd>{formatZar(subtotal)}</dd>
        </div>
        <div className="flex justify-between text-ink-soft">
          <dt>Delivery · flat rate</dt>
          <dd>{formatZar(shipping)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="u-label text-ink">Total</dt>
          <dd className="u-display text-[1.25rem] leading-none">{formatZar(total)}</dd>
        </div>
      </dl>

      <p className="border-t border-line bg-sand/40 px-6 py-4 text-[0.8125rem] leading-relaxed text-ink-soft">
        All prices include VAT. Delivery is a flat{' '}
        {formatZar(commerce.shipping)} anywhere in South Africa, however much
        you order.
      </p>
    </div>
  )
}
