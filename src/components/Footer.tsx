import { Facebook, Instagram, Mail } from 'lucide-react'
import { NavLink } from './NavLink'
import { Wordmark } from './Wordmark'
import { NewsletterForm } from './NewsletterForm'
import { site } from '@/config/site'

const columns = [
  {
    heading: 'Shop',
    links: [
      { label: 'The full range', to: '/shop' },
      { label: 'Pre-mixed frozen', to: '/shop', search: { format: 'premixed' } },
      { label: 'Powder add-water', to: '/shop', search: { format: 'powder' } },
      { label: 'Bundles', to: '/shop', hash: 'bundles' },
    ],
  },
  {
    heading: 'Information',
    links: [
      { label: 'Our formats', to: '/formats' },
      { label: 'Ingredients', to: '/ingredients' },
      { label: 'Process', to: '/process' },
      { label: 'Hospitality', to: '/hospitality' },
      { label: 'FAQs', to: '/faqs' },
    ],
  },
  {
    heading: 'Policies',
    links: [
      { label: 'Shipping & returns', to: '/policies/shipping-and-returns' },
      { label: 'Privacy', to: '/policies/privacy' },
      { label: 'Terms', to: '/policies/terms' },
      { label: 'Contact us', to: '/contact' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="border-t border-line bg-sand/45">
      <div className="shell py-14 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_repeat(3,1fr)_1.3fr] lg:gap-10">
          <div>
            <Wordmark className="text-3xl" />
            <p className="mt-4 max-w-[15rem] text-sm leading-relaxed text-ink-soft">
              Functional iced coffee.
              <br />
              Made for real life.
            </p>
            <div className="mt-6 flex gap-2">
              <a
                href={site.social.instagram}
                aria-label="ALSOO on Instagram"
                className="flex h-10 w-10 items-center justify-center border border-line bg-paper transition-colors hover:bg-ink hover:text-cream"
              >
                <Instagram size={17} strokeWidth={1.7} aria-hidden="true" />
              </a>
              <a
                href={site.social.facebook}
                aria-label="ALSOO on Facebook"
                className="flex h-10 w-10 items-center justify-center border border-line bg-paper transition-colors hover:bg-ink hover:text-cream"
              >
                <Facebook size={17} strokeWidth={1.7} aria-hidden="true" />
              </a>
              <a
                href={`mailto:${site.email}`}
                aria-label={`Email ${site.email}`}
                className="flex h-10 w-10 items-center justify-center border border-line bg-paper transition-colors hover:bg-ink hover:text-cream"
              >
                <Mail size={17} strokeWidth={1.7} aria-hidden="true" />
              </a>
            </div>
          </div>

          {columns.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2 className="u-label mb-4 text-ink-faint">{column.heading}</h2>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <NavLink
                      to={link.to}
                      search={'search' in link ? link.search : undefined}
                      hash={'hash' in link ? link.hash : undefined}
                      className="link-draw text-sm text-ink-soft hover:text-ink"
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="u-label mb-4 text-ink-faint">Stay in the loop</h2>
            <p className="mb-4 text-sm leading-relaxed text-ink-soft">
              Launch dates, new flavours and the occasional early-access drop.
            </p>
            <NewsletterForm source="footer" />
            <address className="mt-7 space-y-1.5 text-sm not-italic text-ink-soft">
              <a href={`mailto:${site.email}`} className="link-draw block hover:text-ink">
                {site.email}
              </a>
              <span className="block">{site.city}</span>
            </address>
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-5 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name}
            {site.trademark} All rights reserved.
          </p>
          <p>Not intended to diagnose, treat or cure anything. It is coffee.</p>
        </div>
      </div>
    </footer>
  )
}
