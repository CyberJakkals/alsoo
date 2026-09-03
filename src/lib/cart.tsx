/**
 * The bag.
 *
 * Two rules shape this file.
 *
 * The bag holds SKU codes and quantities and nothing else. Names, prices and
 * images are looked up from the catalogue on every render, so a bag saved last
 * month cannot resurrect last month's prices, and a SKU we have withdrawn
 * simply drops out.
 *
 * The bag survives leaving the site. Paying happens on Payfast's own domain,
 * which means every single customer leaves mid-purchase, and some of
 * them come back with the browser's back button. Persisting to localStorage —
 * and clearing it only once an order is confirmed paid — is what makes that a
 * non-event instead of a lost sale.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { commerce } from '@/config/site'
import { resolveSku, type Sku } from '@/data/products'

const BAG_KEY = 'alsoo.bag.v1'
const PENDING_KEY = 'alsoo.pending-order.v1'

export interface BagLine {
  sku: string
  qty: number
}

export interface ResolvedLine extends BagLine {
  product: Sku
  lineTotal: number
}

/** The order that is mid-payment, if there is one. */
export interface PendingOrder {
  reference: string
  totalCents: number
  gateway: string
  startedAt: number
}

interface CartValue {
  /** False until localStorage has been read, so SSR and first paint agree. */
  ready: boolean
  lines: Array<ResolvedLine>
  count: number
  subtotal: number
  shipping: number
  total: number
  open: boolean
  setOpen: (open: boolean) => void
  add: (sku: string, qty?: number) => void
  setQty: (sku: string, qty: number) => void
  remove: (sku: string) => void
  clear: () => void
  pending: PendingOrder | null
  setPending: (pending: PendingOrder | null) => void
  /** Bumped every time something is added, so buttons can flash confirmation. */
  lastAdded: string | null
}

const CartContext = createContext<CartValue | null>(null)

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private browsing, or a full quota. Losing the bag is survivable; throwing
    // in the middle of an "add to bag" click is not.
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Array<BagLine>>([])
  const [pending, setPendingState] = useState<PendingOrder | null>(null)
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  // Hydrate after mount. Reading localStorage during render would make the
  // server and client disagree and blow up hydration.
  useEffect(() => {
    const saved = readJson<Array<BagLine>>(BAG_KEY)
    if (Array.isArray(saved)) {
      setLines(
        saved
          .filter((line) => line && typeof line.sku === 'string' && resolveSku(line.sku))
          .map((line) => ({
            sku: line.sku,
            qty: Math.min(commerce.maxLineQuantity, Math.max(1, Math.floor(line.qty) || 1)),
          })),
      )
    }
    setPendingState(readJson<PendingOrder>(PENDING_KEY))
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) writeJson(BAG_KEY, lines)
  }, [lines, ready])

  // Another tab of the same shop should not be able to overwrite this one's
  // bag on the next write.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === BAG_KEY) {
        const saved = readJson<Array<BagLine>>(BAG_KEY)
        if (Array.isArray(saved)) setLines(saved)
      }
      if (event.key === PENDING_KEY) setPendingState(readJson<PendingOrder>(PENDING_KEY))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setPending = useCallback((next: PendingOrder | null) => {
    setPendingState(next)
    writeJson(PENDING_KEY, next)
  }, [])

  const add = useCallback((sku: string, qty = 1) => {
    if (!resolveSku(sku)) return
    setLines((current) => {
      const existing = current.find((line) => line.sku === sku)
      if (!existing) {
        return [...current, { sku, qty: Math.min(commerce.maxLineQuantity, qty) }]
      }
      return current.map((line) =>
        line.sku === sku
          ? { ...line, qty: Math.min(commerce.maxLineQuantity, line.qty + qty) }
          : line,
      )
    })
    setLastAdded(sku)
  }, [])

  const setQty = useCallback((sku: string, qty: number) => {
    setLines((current) =>
      qty < 1
        ? current.filter((line) => line.sku !== sku)
        : current.map((line) =>
            line.sku === sku
              ? { ...line, qty: Math.min(commerce.maxLineQuantity, qty) }
              : line,
          ),
    )
  }, [])

  const remove = useCallback((sku: string) => {
    setLines((current) => current.filter((line) => line.sku !== sku))
  }, [])

  const clear = useCallback(() => setLines([]), [])

  const value = useMemo<CartValue>(() => {
    const resolved: Array<ResolvedLine> = lines.flatMap((line) => {
      const product = resolveSku(line.sku)
      if (!product) return []
      return [{ ...line, product, lineTotal: product.price * line.qty }]
    })
    const subtotal = resolved.reduce((sum, line) => sum + line.lineTotal, 0)
    const shipping = resolved.length > 0 ? commerce.shipping : 0

    return {
      ready,
      lines: resolved,
      count: resolved.reduce((sum, line) => sum + line.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      pending,
      setPending,
      lastAdded,
    }
  }, [lines, ready, open, add, setQty, remove, clear, pending, setPending, lastAdded])

  return <CartContext value={value}>{children}</CartContext>
}

export function useCart(): CartValue {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used inside a CartProvider')
  return value
}
