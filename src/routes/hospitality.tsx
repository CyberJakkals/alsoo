import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { HospitalityForm } from '@/components/HospitalityForm'
import { Wordmark } from '@/components/Wordmark'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { site } from '@/config/site'

export const Route = createFileRoute('/hospitality')({
  head: () => ({
    meta: seo({
      title: 'Hospitality & Events',
      description:
        'Premium functional iced coffee for hotels, guesthouses, gyms, offices and events. Trade pricing, branded flasks and no machine to maintain.',
      image: '/images/lifestyle/hotel-coffee-station.webp',
    }),
  }),
  component: Hospitality,
})

const settings = [
  {
    title: 'Hotels & lodges',
    body: 'A coffee moment in the room that is not a sachet of instant. Powder flasks need no minibar space and no housekeeping training.',
  },
  {
    title: 'Guesthouses & Airbnbs',
    body: 'Two flasks on the counter and a jug of water says more about your standards than a long welcome note ever will.',
  },
  {
    title: 'Gyms & studios',
    body: 'Coffee + Whey at reception, ready to grab on the way out. Twenty grams of protein without a blender behind the desk.',
  },
  {
    title: 'Conferences & activations',
    body: 'Ice buckets of pre-mixed flasks that stay cold through a morning session, with your branding on the neck band.',
  },
  {
    title: 'Corporate offices',
    body: 'A better answer than the third-floor coffee machine, and one that keeps working when the machine is out of order.',
  },
  {
    title: 'Retail & delis',
    body: 'A premium chilled coffee that holds its own on the shelf and does not need a barista behind it.',
  },
]

const reasons = [
  {
    title: 'No machine, no barista',
    body: 'Nothing to plumb in, service or train anyone on. Guests defrost, or add water and shake.',
  },
  {
    title: 'Branded to your venue',
    body: 'Custom neck bands and labels on volume orders, so it reads as your welcome, not just our product.',
  },
  {
    title: 'Two formats, two problems solved',
    body: 'Powder for spaces with no cold storage. Pre-mixed frozen where you have freezer room and want it truly café-cold.',
  },
  {
    title: 'Trade pricing',
    body: 'Volume pricing from the first pallet, with flexible mixes of function and flavour across an order.',
  },
]

function Hospitality() {
  return (
    <>
      <PageHeader
        kicker="For business"
        title={
          <>
            <Wordmark className="text-[1em]" /> for hospitality &amp; events
          </>
        }
        lede="A premium coffee moment your guests can help themselves to — in hotels, guesthouses, gyms, offices, conferences and activations across South Africa."
      />

      <section className="section-tight">
        <Reveal variant="image" className="overflow-hidden">
          <img
            src={img('/images/lifestyle/hotel-coffee-station.webp', { width: 1900 })}
            srcSet={imgSet('/images/lifestyle/hotel-coffee-station.webp', { width: 1900 })}
            alt="Two ALSOO powder flasks on a stone counter beside a water carafe and glasses in a hotel room"
            className="aspect-[16/10] w-full object-cover lg:aspect-[16/7]"
            decoding="async"
          />
        </Reveal>
      </section>

      {/* ── Why ────────────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <Reveal>
            <p className="u-label mb-4 text-ink-faint">Why venues choose it</p>
            <h2 className="u-display u-d2">Premium, without the plumbing.</h2>
            <p className="u-lede mt-5">
              Good coffee is one of the few things guests notice every single
              morning. This gets you there without a machine, a maintenance
              contract or someone on the payroll who knows how to use it.
            </p>
          </Reveal>

          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {reasons.map((reason, index) => (
              <Reveal key={reason.title} delay={index * 90}>
                <h3 className="u-display u-d4">{reason.title}</h3>
                <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-soft">
                  {reason.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Settings ───────────────────────────────────────────────────── */}
      <section className="section rule bg-paper/60">
        <div className="shell">
          <Reveal className="mb-10 max-w-xl">
            <p className="u-label mb-4 text-ink-faint">Where it works</p>
            <h2 className="u-display u-d2">Six kinds of room.</h2>
          </Reveal>

          <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {settings.map((setting, index) => (
              <Reveal
                key={setting.title}
                delay={index * 60}
                className="bg-cream p-7 lg:p-8"
              >
                <h3 className="u-label-tight">{setting.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-soft">
                  {setting.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Events image band ──────────────────────────────────────────── */}
      <section className="rule grid items-stretch lg:grid-cols-2">
        <Reveal variant="image" className="packshot-frame overflow-hidden">
          <img
            src={img('/images/lifestyle/event-cooler.webp', { width: 1100 })}
            srcSet={imgSet('/images/lifestyle/event-cooler.webp', { width: 1100 })}
            alt="ALSOO flasks on ice in a metal cooler beside pastries, fruit and juice at a breakfast event"
            loading="lazy"
            decoding="async"
            className="packshot aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full"
          />
        </Reveal>

        <Reveal className="flex flex-col justify-center bg-sand px-[var(--gutter)] py-14 lg:px-16 lg:py-20">
          <p className="u-label mb-4 text-ink-soft">Events &amp; activations</p>
          <h2 className="u-display u-d2">
            Cold, on ice,
            <br />
            all morning.
          </h2>
          <p className="u-lede mt-5 max-w-md">
            Pre-mixed frozen flasks come out of the freezer into an ice bucket
            and stay properly cold through a breakfast session or a launch — no
            barista queue forming at the back of the room.
          </p>
          <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-ink-soft">
            For outdoor and multi-day events, the powder format is usually the
            smarter call: no cold chain, no melt, and guests get the theatre of
            shaking it themselves.
          </p>
        </Reveal>
      </section>

      {/* ── Enquiry ────────────────────────────────────────────────────── */}
      <section id="enquire" className="section rule scroll-mt-24">
        <div className="shell grid gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
          <Reveal>
            <h2 className="u-display u-d2">Tell us about your space.</h2>
            <p className="u-lede mt-4">
              Send us the basics and we will come back within one working day
              with formats, volumes and trade pricing that fit.
            </p>
            <div className="mt-7 space-y-1.5 text-sm text-ink-soft">
              <a href={`mailto:${site.email}`} className="link-draw block hover:text-ink">
                {site.email}
              </a>
              <p>{site.city}</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <HospitalityForm />
          </Reveal>
        </div>
      </section>
    </>
  )
}
