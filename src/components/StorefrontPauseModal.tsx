import { useEffect, useState } from 'react'
import { Coffee, X } from 'lucide-react'
import { storefront } from '@/config/storefront'
import { useStorefront } from '@/lib/storefront'

export function StorefrontPauseModal() {
  const { closed } = useStorefront()
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (closed) setDismissed(false)
  }, [closed])

  const visible = closed && !dismissed

  useEffect(() => {
    if (!visible) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="storefront-pause-title"
      aria-describedby="storefront-pause-description"
    >
      <div className="relative w-full max-w-xl border border-ink/15 bg-cream p-7 shadow-2xl sm:p-10">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center text-ink-soft transition-colors hover:text-ink"
          aria-label="Close store notice"
        >
          <X size={21} strokeWidth={1.7} aria-hidden="true" />
        </button>

        <Coffee size={28} strokeWidth={1.5} aria-hidden="true" />
        <p className="u-label mt-6 text-ink-faint">{storefront.noticeTitle}</p>
        <h2 id="storefront-pause-title" className="u-display u-d3 mt-3 max-w-md">
          {storefront.noticeHeading}
        </h2>
        <p
          id="storefront-pause-description"
          className="u-lede mt-5 max-w-lg text-ink-soft"
        >
          {storefront.noticeBody}
        </p>
        <button type="button" onClick={() => setDismissed(true)} className="btn mt-8">
          Continue browsing
        </button>
      </div>
    </div>
  )
}
