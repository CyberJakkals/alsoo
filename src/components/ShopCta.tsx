import { Link } from '@tanstack/react-router'
import { ArrowRight, Bell } from 'lucide-react'
import { store, storeLink } from '@/config/site'

interface ShopCtaProps {
  /** Product handle to deep-link into the Ecwid catalogue once it is live. */
  handle?: string
  label?: string
  className?: string
}

/**
 * The single buy button used across the site.
 *
 * Before the Ecwid store goes live this points at the launch list, so nobody
 * lands on a dead checkout. Filling in `store` in `src/config/site.ts` turns
 * every one of these into a real link to the shop.
 */
export function ShopCta({ handle, label, className = '' }: ShopCtaProps) {
  const href = storeLink(handle)

  if (href) {
    return (
      <a href={href} className={`btn ${className}`} target="_blank" rel="noreferrer">
        {label ?? 'Add to bag'}
        <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
      </a>
    )
  }

  return (
    <Link to="/" hash="launch-list" className={`btn ${className}`}>
      <Bell size={14} strokeWidth={2} aria-hidden="true" />
      Notify me at launch
    </Link>
  )
}

/** Small print that explains why there is no price on the page yet. */
export function PreLaunchNote({ className = '' }: { className?: string }) {
  if (store.enabled) return null
  return (
    <p className={`text-[0.8125rem] leading-relaxed text-ink-faint ${className}`}>
      Pricing goes live with our online store. Join the launch list and you will
      be the first to know when you can order.
    </p>
  )
}
