import { useEffect, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { NavLink } from './NavLink'
import { Wordmark } from './Wordmark'
import { useCart } from '@/lib/cart'
import { site } from '@/config/site'

const nav = [
  { label: 'Shop', to: '/shop' },
  { label: 'Our Formats', to: '/formats' },
  { label: 'Ingredients', to: '/ingredients' },
  { label: 'Process', to: '/process' },
  { label: 'Hospitality', to: '/hospitality' },
  { label: 'Contact', to: '/contact' },
] as const

function AnnouncementBar() {
  const items = [
    site.tagline,
    'Two formats · Three flavours · One flask',
    'Shipping across South Africa',
    'Coffee, function and convenience',
  ]

  return (
    <div className="marquee overflow-hidden border-b border-line bg-cream py-2.5">
      <div className="marquee-track">
        {[0, 1].map((pass) => (
          <div key={pass} className="flex shrink-0" aria-hidden={pass === 1}>
            {items.map((item) => (
              <span
                key={item}
                className="u-label flex items-center whitespace-nowrap px-6 text-ink-soft"
              >
                {item}
                <span className="ml-6 h-1 w-1 rounded-full bg-ink-faint" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Header() {
  const [open, setOpen] = useState(false)
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { count, setOpen: setBagOpen } = useCart()

  // Close the drawer on navigation and lock the page behind it while open.
  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <AnnouncementBar />

      <header className="sticky top-0 z-50 border-b border-line bg-paper/92 backdrop-blur-md">
        <div className="shell flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
          <Link to="/" aria-label={`${site.name}${site.trademark} home`} className="shrink-0">
            <Wordmark className="text-2xl lg:text-[1.75rem]" />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="u-label link-draw text-ink transition-opacity hover:opacity-100"
                data-active={pathname.startsWith(item.to)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              to="/shop"
              search={{ format: 'premixed' }}
              className="hidden h-11 items-center gap-2 border border-ink px-4 lg:flex"
            >
              <span className="u-label-tight">Shop</span>
            </Link>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="relative flex h-11 w-11 items-center justify-center transition-transform hover:-translate-y-0.5"
              aria-label={
                count === 1 ? 'Your bag, 1 item' : `Your bag, ${count} items`
              }
            >
              <ShoppingBag size={20} strokeWidth={1.6} aria-hidden="true" />
              {count > 0 ? (
                <span className="absolute right-1 top-1.5 flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded-full bg-ink px-1 font-[Archivo] text-[0.6rem] font-bold leading-none text-cream">
                  {count > 99 ? '99+' : count}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-11 w-11 items-center justify-center lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
            >
              <Menu size={22} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-[70] lg:hidden ${open ? '' : 'pointer-events-none'}`}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className={`absolute inset-0 bg-ink/35 transition-opacity duration-400 ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`absolute inset-y-0 right-0 flex w-[min(21rem,88vw)] flex-col bg-cream transition-transform duration-400 ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
          style={{ transitionTimingFunction: 'var(--ease-out-soft)' }}
        >
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <Wordmark className="text-xl" />
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center"
              aria-label="Close menu"
            >
              <X size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile">
            {[{ label: 'Home', to: '/' }, ...nav, { label: 'FAQs', to: '/faqs' }].map(
              (item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  tabIndex={open ? 0 : -1}
                  className="u-display block border-b border-line py-4 text-2xl"
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="border-t border-line px-6 py-5">
            <p className="u-label mb-1 text-ink-faint">Get in touch</p>
            <a href={`mailto:${site.email}`} className="text-sm text-ink-soft" tabIndex={open ? 0 : -1}>
              {site.email}
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
