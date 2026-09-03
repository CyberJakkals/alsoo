import { useEffect } from 'react'
import { store } from '@/config/site'

/**
 * Mounts the Ecwid storefront inside the page.
 *
 * Ecwid ships a script that hydrates a `#my-store-<id>` container, so all this
 * has to do is inject the tag once and give it somewhere to render. Renders
 * nothing until `ecwidStoreId` is set in `src/config/site.ts`.
 */
export function EcwidStore() {
  const storeId = store.ecwidStoreId

  useEffect(() => {
    if (!storeId) return
    const existing = document.getElementById('ecwid-script')
    if (existing) return

    const script = document.createElement('script')
    script.id = 'ecwid-script'
    script.src = `https://app.ecwid.com/script.js?${storeId}&data_platform=code&data_date=2026-09-03`
    script.async = true
    script.charset = 'utf-8'
    document.body.appendChild(script)
  }, [storeId])

  if (!storeId) return null

  return (
    <div className="shell section">
      <div id={`my-store-${storeId}`} />
    </div>
  )
}

export const hasEcwidStore = Boolean(store.ecwidStoreId)
