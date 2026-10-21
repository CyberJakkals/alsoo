import { useEffect, useRef, useState } from 'react'
import { Check, Clock3, ShoppingBag } from 'lucide-react'
import { useCart } from '@/lib/cart'
import { useStorefront } from '@/lib/storefront'

interface AddToBagProps {
  /** Printed SKU code — a flask like `PM-COL-ORI`, or a bundle like `BN-DUO`. */
  sku: string
  label?: string
  className?: string
  /** Slide the bag open on add. Off inside grids, where it would be jarring. */
  reveal?: boolean
}

/**
 * The one buy button on the site.
 *
 * Adding is confirmed in place for a moment rather than by a toast, so the
 * page never jumps and someone adding three flavours in a row is not fighting
 * a drawer that keeps reopening.
 */
export function AddToBag({
  sku,
  label = 'Add to bag',
  className = '',
  reveal = false,
}: AddToBagProps) {
  const { add, setOpen } = useCart()
  const { closed } = useStorefront()
  const [added, setAdded] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  // A different flavour is a different button, so drop the confirmation.
  useEffect(() => {
    setAdded(false)
  }, [sku])

  function onClick() {
    if (closed) return
    add(sku)
    setAdded(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setAdded(false), 2200)
    if (reveal) setOpen(true)
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={closed}
      className={`btn ${closed ? 'cursor-not-allowed opacity-55' : ''} ${className}`}
      data-sku={sku}
    >
      {closed ? (
        <>
          <Clock3 size={15} strokeWidth={2} aria-hidden="true" />
          Store temporarily paused
        </>
      ) : added ? (
        <>
          <Check size={15} strokeWidth={2.4} aria-hidden="true" />
          In your bag
        </>
      ) : (
        <>
          <ShoppingBag size={15} strokeWidth={2} aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  )
}

/** Delivery small print, shown next to the price wherever one appears. */
export function ShippingNote({ className = '' }: { className?: string }) {
  return (
    <p className={`text-[0.8125rem] leading-relaxed text-ink-faint ${className}`}>
      Prices include VAT. Flat-rate delivery of R120.00 anywhere in South
      Africa, however much you order.
    </p>
  )
}
