import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { storefront } from '@/config/storefront'

interface StorefrontValue {
  closed: boolean
}

const StorefrontContext = createContext<StorefrontValue | null>(null)

/**
 * Keeps the browser in step with the current Netlify environment value.
 *
 * The API returns a boolean only; no environment details or credentials are
 * exposed. If the status request fails, the build-time state remains in place
 * and the checkout endpoint still enforces the closure server-side.
 */
export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [closed, setClosed] = useState(storefront.closedAtBuild)

  useEffect(() => {
    let live = true
    fetch('/api/storefront-status', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { closed?: boolean } | null) => {
        if (live && typeof body?.closed === 'boolean') setClosed(body.closed)
      })
      .catch(() => {
        // Keep the safe build-time state. The server still guards checkout.
      })
    return () => {
      live = false
    }
  }, [])

  const value = useMemo(() => ({ closed }), [closed])
  return <StorefrontContext value={value}>{children}</StorefrontContext>
}

export function useStorefront(): StorefrontValue {
  const value = useContext(StorefrontContext)
  if (!value) {
    throw new Error('useStorefront must be used inside a StorefrontProvider')
  }
  return value
}
