import { createFileRoute } from '@tanstack/react-router'
import { Mail } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { NavLink } from '@/components/NavLink'
import { ContactForm } from '@/components/ContactForm'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { site } from '@/config/site'

export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: seo({
      title: 'Contact',
      description:
        'Questions about the range, an order, or stocking ALSOO. somewhere? Email us or send a message — a real person reads every one.',
      image: '/images/lifestyle/workday-morning.webp',
    }),
  }),
  component: Contact,
})

/** The handful of things people actually write in about, and where each goes. */
const routes = [
  {
    title: 'Orders & delivery',
    body: 'Where a parcel is, a change of address, or something that arrived less than perfect.',
    action: { label: 'Shipping & returns', to: '/policies/shipping-and-returns' },
  },
  {
    title: 'The range itself',
    body: 'Which format suits you, what is in the flask, how much caffeine, how to make it.',
    action: { label: 'Read the FAQs', to: '/faqs' },
  },
  {
    title: 'Trade & events',
    body: 'Hotels, guesthouses, gyms, offices and events. Trade pricing and branded flasks.',
    action: { label: 'Hospitality', to: '/hospitality' },
  },
]

function Contact() {
  return (
    <>
      <PageHeader
        kicker="Let's talk"
        title={
          <>
            Say hello.
            <br />
            We answer properly.
          </>
        }
        lede="No ticket numbers, no chatbot loop. Send us a message and a person who actually makes this stuff will get back to you within one working day."
        tone="cream"
      />

      {/* ── Form + direct details ──────────────────────────────────────── */}
      <section className="section">
        <div className="shell grid gap-10 lg:grid-cols-[0.68fr_1.32fr] lg:gap-16">
          <Reveal>
            <h2 className="u-display u-d3">Reach us directly</h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Prefer your own inbox? Write to us and we will pick it up from
              there.
            </p>

            <a
              href={`mailto:${site.email}`}
              className="mt-6 inline-flex items-center gap-2.5 text-ink"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="link-draw">{site.email}</span>
            </a>

            <p className="mt-3 text-sm text-ink-soft">{site.city}</p>

            <div className="mt-9 border-t border-line pt-7">
              <p className="u-label mb-3 text-ink-faint">When we reply</p>
              <p className="text-sm leading-relaxed text-ink-soft">
                Weekdays, within one working day. Messages that land over a
                weekend get answered on Monday — we would rather give you a
                real answer late than a useless one fast.
              </p>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <ContactForm />
          </Reveal>
        </div>
      </section>

      {/* ── Where to look first ────────────────────────────────────────── */}
      <section className="section-tight rule bg-sand">
        <div className="shell">
          <Reveal>
            <p className="u-label text-ink-faint">Might be quicker</p>
            <h2 className="u-display u-d3 mt-3 max-w-lg">
              Some answers are already written down.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
            {routes.map((item, index) => (
              <Reveal
                key={item.title}
                as="article"
                delay={index * 80}
                className="flex flex-col bg-cream p-7"
              >
                <h3 className="u-label-tight text-ink">{item.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">
                  {item.body}
                </p>
                <NavLink
                  to={item.action.to}
                  className="u-label-tight link-draw mt-5 self-start"
                >
                  {item.action.label}
                </NavLink>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing image ──────────────────────────────────────────────── */}
      <Reveal variant="image" className="rule">
        <figure className="relative">
          <img
            src={img('/images/lifestyle/workday-morning.webp', {
              width: 1400,
              height: 620,
              fit: 'cover',
            })}
            srcSet={imgSet('/images/lifestyle/workday-morning.webp', {
              width: 1400,
              height: 620,
              fit: 'cover',
            })}
            alt="An ALSOO. flask on a desk beside a notebook and a laptop, mid-morning light across the table."
            width={1400}
            height={620}
            loading="lazy"
            className="h-[46vh] min-h-[280px] w-full object-cover"
          />
        </figure>
      </Reveal>
    </>
  )
}
