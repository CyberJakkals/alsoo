import { useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { NavLink } from './NavLink'
import { useCart } from '@/lib/cart'
import { formatZar } from '@/lib/money'
import { img } from '@/lib/image'
import { useStorefront } from '@/lib/storefront'
import { storefront } from '@/config/storefront'

/**
 * The bag, as a slide-over.
 *
 * Deliberately not a page: the shop is a browsing experience and sending
 * someone to a separate cart route every time they add a flask breaks the
 * rhythm of picking flavours. Checkout is the only full page in the purchase.
 */
export function CartDrawer() {
  const { open, setOpen, lines, subtotal, shipping, total, setQty, remove, ready } =
    useCart()
  const { closed } = useStorefront()

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  const empty = ready && lines.length === 0

  return (
    <div
      className={`fixed inset-0 z-[80] ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        aria-label="Close your bag"
        className={`absolute inset-0 bg-ink/35 transition-opacity duration-400 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-label="Your bag"
        className={`absolute inset-y-0 right-0 flex w-[min(27rem,92vw)] flex-col bg-cream transition-transform duration-400 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ transitionTimingFunction: 'var(--ease-out-soft)' }}
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="u-label flex items-center gap-2.5 text-ink">
            <ShoppingBag size={16} strokeWidth={1.8} aria-hidden="true" />
            Your bag
          </h2>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
            className="flex h-10 w-10 items-center justify-center"
            aria-label="Close your bag"
          >
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </header>

        {empty ? (
          <div className="flex flex-1 flex-col items-start justify-center px-6">
            <h3 className="u-display u-d4">Nothing in here yet.</h3>
            <p className="u-lede mt-3">
              Five functions, three flavours, two formats. Somewhere in there is
              your morning.
            </p>
            <Link
              to="/shop"
              search={{ format: 'premixed' }}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="btn btn-ghost mt-7"
            >
              Shop the range
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-6 py-5">
              {lines.map((line) => (
                <li
                  key={line.sku}
                  className="flex gap-4 border-b border-line py-4 first:pt-0"
                >
                  <NavLink
                    to={line.product.href}
                    onClick={() => setOpen(false)}
                    tabIndex={open ? 0 : -1}
                    className="h-20 w-20 shrink-0 overflow-hidden bg-sand/60"
                  >
                    <img
                      src={img(line.product.image, { width: 160 })}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </NavLink>

                  <div className="min-w-0 flex-1">
                    <p className="u-label-tight text-ink">{line.product.name}</p>
                    <p className="mt-1 text-[0.8125rem] text-ink-soft">
                      {line.product.variant}
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-ink-faint">{line.sku}</p>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center border border-line bg-paper">
                        <button
                          type="button"
                          tabIndex={open ? 0 : -1}
                          onClick={() => setQty(line.sku, line.qty - 1)}
                          className="flex h-8 w-8 items-center justify-center text-ink-soft hover:text-ink"
                          aria-label={`One fewer ${line.product.name}`}
                        >
                          <Minus size={13} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                        <span
                          className="u-label-tight w-7 text-center"
                          aria-live="polite"
                          aria-label={`Quantity ${line.qty}`}
                        >
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          tabIndex={open ? 0 : -1}
                          onClick={() => setQty(line.sku, line.qty + 1)}
                          className="flex h-8 w-8 items-center justify-center text-ink-soft hover:text-ink"
                          aria-label={`One more ${line.product.name}`}
                        >
                          <Plus size={13} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="u-label-tight text-ink">
                          {formatZar(line.lineTotal)}
                        </span>
                        <button
                          type="button"
                          tabIndex={open ? 0 : -1}
                          onClick={() => remove(line.sku)}
                          className="text-ink-faint transition-colors hover:text-ink"
                          aria-label={`Remove ${line.product.name}`}
                        >
                          <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="border-t border-line bg-paper px-6 py-5">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between text-ink-soft">
                  <dt>Subtotal</dt>
                  <dd>{formatZar(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <dt>Delivery</dt>
                  <dd>{formatZar(shipping)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2.5">
                  <dt className="u-label-tight text-ink">Total</dt>
                  <dd className="u-label-tight text-ink">{formatZar(total)}</dd>
                </div>
              </dl>

              {closed ? (
                <div className="mt-5 border border-ink/20 bg-cream p-4 text-center">
                  <p className="u-label-tight text-ink">Store temporarily paused</p>
                  <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-soft">
                    {storefront.shortNotice} Your bag will remain saved for when
                    purchasing resumes.
                  </p>
                </div>
              ) : (
                <Link
                  to="/checkout"
                  onClick={() => setOpen(false)}
                  tabIndex={open ? 0 : -1}
                  className="btn mt-5 w-full"
                >
                  Checkout
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </Link>
              )}
              <p className="mt-3 text-center text-[0.75rem] text-ink-faint">
                Flat R120.00 delivery anywhere in South Africa
              </p>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
