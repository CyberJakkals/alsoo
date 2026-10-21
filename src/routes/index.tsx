import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/Reveal'
import { SectionHeading } from '@/components/SectionHeading'
import { Wordmark } from '@/components/Wordmark'
import { FormatCards } from '@/components/FormatCards'
import { FormatToggle } from '@/components/FormatToggle'
import { ProductCard } from '@/components/ProductCard'
import { NewsletterForm } from '@/components/NewsletterForm'
import { ContactForm } from '@/components/ContactForm'
import { ShippingNote } from '@/components/AddToBag'
import { StorefrontPauseModal } from '@/components/StorefrontPauseModal'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { site } from '@/config/site'
import { flavours, products, type FormatId } from '@/data/products'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: seo({
      title: `${site.name}${site.trademark} — Coffee That Does More`,
      description: site.description,
      suffix: false,
    }),
  }),
  component: Home,
})

const steps = [
  {
    number: '1',
    title: 'Choose your function',
    body: 'Collagen, whey, plant protein, Collagen II — or decaf, if you just want the coffee.',
  },
  {
    number: '2',
    title: 'Choose your flavour',
    body: 'Original Café Latte, Vanilla Latte or Mocha Latte. All three taste like a café made them.',
  },
  {
    number: '3',
    title: 'Choose your format',
    body: 'Pre-mixed and frozen for the fridge, or powder for the cupboard. Same drink either way.',
  },
]

const ingredientTiles = [
  {
    src: '/images/process/ingredients-flatlay.webp',
    alt: 'Coffee beans, milk, collagen powder, cocoa and vanilla laid out beside two ALSOO flasks',
    span: 'sm:col-span-2',
    ratio: 'aspect-[16/9]',
  },
  {
    src: '/images/range/collagen-premixed-trio.webp',
    alt: 'Three pre-mixed frozen Coffee + Collagen flasks in Original, Vanilla and Mocha',
    span: '',
    ratio: 'aspect-square',
  },
  {
    src: '/images/range/whey-powder-trio.webp',
    alt: 'Three Coffee + Whey powder flasks in Original, Vanilla and Mocha',
    span: '',
    ratio: 'aspect-square',
  },
]

function Home() {
  const [format, setFormat] = useState<FormatId>('premixed')
  const shown = products.filter((product) => product.formatId === format)

  return (
    <>
      <StorefrontPauseModal />

      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-sand">
        <div className="shell relative grid items-center gap-10 py-14 lg:min-h-[38rem] lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:py-4">
          <div className="relative z-10 max-w-xl">
            <p className="u-label enter-fade text-ink-soft">
              Functional iced coffee · Made for real life
            </p>
            <h1 className="u-display u-d1 enter mt-5" style={{ animationDelay: '80ms' }}>
              Coffee that
              <br />
              does more.
            </h1>
            <p
              className="u-lede enter mt-5 max-w-md text-ink-soft"
              style={{ animationDelay: '180ms' }}
            >
              Café-style iced latte in a flask you can carry. Choose it ready-made
              and frozen, or shake it up yourself with cold water.
            </p>
            <div
              className="enter mt-8 flex flex-wrap gap-3"
              style={{ animationDelay: '260ms' }}
            >
              <Link to="/shop" search={{ format: 'premixed' }} className="btn">
                Shop pre-mixed
              </Link>
              <Link to="/shop" search={{ format: 'powder' }} className="btn btn-ghost">
                Shop powder
              </Link>
            </div>
          </div>

          <div className="enter-fade relative lg:-mr-[var(--gutter)] lg:h-full">
            <img
              src={img('/images/range/format-comparison-hero.webp', { width: 1100 })}
              srcSet={imgSet('/images/range/format-comparison-hero.webp', { width: 1100 })}
              alt="A pre-mixed frozen ALSOO flask beside a powder add-water flask, both Coffee + Collagen Original Café Latte"
              width={1100}
              height={619}
              className="h-full w-full object-cover object-right"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </div>
      </section>

      {/* ── Formats ────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="shell">
          <SectionHeading
            kicker="Two ways to make it"
            title="Choose your format"
            lede="One is already made and waiting in the freezer. The other lives in the cupboard until you add cold water. Neither needs a barista."
            className="mb-12 lg:mb-14"
          />
          <FormatCards />
          <Reveal className="mt-8 text-center" delay={220}>
            <Link to="/formats" className="u-label-tight link-draw">
              Compare the two properly
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── The range ──────────────────────────────────────────────────── */}
      <section className="rule bg-paper/60 py-16 lg:py-24">
        <div className="shell">
          <SectionHeading
            kicker="Five functions · Three flavours"
            title="Shop the range"
            className="mb-9"
          />

          <Reveal className="mb-10 flex flex-col items-center gap-4">
            <FormatToggle value={format} onChange={setFormat} />
            <ShippingNote className="max-w-md text-center" />
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
            {shown.map((product, index) => (
              <Reveal key={product.slug} delay={index * 60}>
                <ProductCard product={product} index={index} />
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-10 flex flex-wrap justify-center gap-3" delay={180}>
            <Link
              to="/shop"
              search={{ format }}
              className="btn btn-ghost"
            >
              See everything, including bundles
              <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Ingredients ────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal>
            <p className="u-label mb-4 text-ink-faint">Nothing to decode</p>
            <h2 className="u-display u-d2">
              What&apos;s inside
              <br />
              matters.
            </h2>
            <p className="u-lede mt-5">
              Real coffee, real milk, and one functional ingredient doing a clear
              job. No proprietary blends, no adaptogen word-salad, no list you
              need a degree to read.
            </p>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">
              Every flask carries its full ingredients and allergens on the
              label, and we will happily send you the detail before you buy.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/ingredients" className="btn">
                Explore ingredients
              </Link>
              <Link to="/process" className="btn btn-ghost">
                See our process
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ingredientTiles.map((tile, index) => (
              <Reveal
                key={tile.src}
                variant="image"
                delay={index * 130}
                className={`overflow-hidden ${tile.span}`}
              >
                <img
                  src={img(tile.src, { width: 900 })}
                  srcSet={imgSet(tile.src, { width: 900 })}
                  alt={tile.alt}
                  loading="lazy"
                  decoding="async"
                  className={`w-full object-cover ${tile.ratio}`}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Three steps ────────────────────────────────────────────────── */}
      <section className="rule bg-sand/55">
        <div className="shell grid divide-y divide-ink/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {steps.map((step, index) => (
            <Reveal
              key={step.number}
              delay={index * 110}
              className="px-2 py-10 text-center sm:px-8 lg:py-14"
            >
              <span className="u-display mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-ink/25 text-sm">
                {step.number}
              </span>
              <h3 className="u-label-tight mt-5">{step.title}</h3>
              <p className="mx-auto mt-3 max-w-[16rem] text-sm leading-relaxed text-ink-soft">
                {step.body}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Made for real life ─────────────────────────────────────────── */}
      <section className="section">
        <div className="shell">
          <SectionHeading
            kicker="Made for real life"
            title="Built for the mornings you actually have"
            lede="Not the ones in the brochure with the linen and the forty spare minutes."
            className="mb-12"
          />

          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Reveal variant="image" className="packshot-frame relative overflow-hidden">
              <img
                src={img('/images/lifestyle/workday-morning.webp', { width: 1200 })}
                srcSet={imgSet('/images/lifestyle/workday-morning.webp', { width: 1200 })}
                alt="An ALSOO flask on a kitchen counter beside car keys and a laptop bag on a workday morning"
                loading="lazy"
                decoding="async"
                className="packshot aspect-[16/10] w-full object-cover lg:aspect-auto lg:h-full"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-6 pt-20 lg:p-8">
                <h3 className="u-display u-d4 text-cream">The 7 a.m. version</h3>
                <p className="mt-1.5 max-w-sm text-sm text-cream/80">
                  Out of the fridge, into your hand, drunk on the way. No kettle,
                  no queue, no five minutes you did not have.
                </p>
              </div>
            </Reveal>

            <Reveal variant="image" delay={140} className="packshot-frame relative overflow-hidden">
              <img
                src={img('/images/lifestyle/post-workout.webp', { width: 800 })}
                srcSet={imgSet('/images/lifestyle/post-workout.webp', { width: 800 })}
                alt="A Coffee + Whey flask resting on a gym bench after a workout"
                loading="lazy"
                decoding="async"
                className="packshot aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-6 pt-20 lg:p-8">
                <h3 className="u-display u-d4 text-cream">The post-gym version</h3>
                <p className="mt-1.5 text-sm text-cream/80">
                  Twenty grams of protein that tastes like a latte instead of a
                  chalk milkshake.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center" delay={200}>
            {flavours.map((flavour) => (
              <p key={flavour.id} className="u-label text-ink-faint">
                {flavour.name}
              </p>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ── Hospitality ────────────────────────────────────────────────── */}
      <section className="rule grid items-stretch lg:grid-cols-2">
        <Reveal variant="image" className="packshot-frame overflow-hidden">
          <img
            src={img('/images/lifestyle/event-cooler.webp', { width: 1100 })}
            srcSet={imgSet('/images/lifestyle/event-cooler.webp', { width: 1100 })}
            alt="ALSOO flasks chilling in an ice bucket beside pastries and juice at a hospitality event"
            loading="lazy"
            decoding="async"
            className="packshot aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full"
          />
        </Reveal>

        <Reveal className="flex flex-col justify-center bg-sand px-[var(--gutter)] py-14 lg:px-16 lg:py-20">
          <p className="u-label mb-4 text-ink-soft">For business</p>
          <h2 className="u-display u-d2">
            <Wordmark className="text-[1em]" /> for hospitality
            <br />
            &amp; events
          </h2>
          <p className="u-lede mt-5 max-w-md">
            Hotels, guesthouses, gyms, conferences and activations. A premium
            coffee moment your guests can help themselves to, with no machine to
            maintain and no barista on the payroll.
          </p>
          <ul className="mt-6 space-y-2.5">
            {[
              'Branded flasks for your rooms or welcome packs',
              'Trade pricing on volume orders',
              'Powder format needs no fridge or freezer space',
            ].map((line) => (
              <li key={line} className="flex gap-3 text-[0.9375rem] text-ink-soft">
                <span className="mt-[0.7em] h-px w-3.5 shrink-0 bg-ink-faint" />
                {line}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Link to="/hospitality" className="btn">
              Enquire about volume
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── Launch list ────────────────────────────────────────────────── */}
      <section id="launch-list" className="scroll-mt-24 bg-ink py-16 text-cream lg:py-20">
        <div className="shell grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <p className="u-label mb-4 text-cream/55">Stay in the loop</p>
            <h2 className="u-display u-d2 text-cream">
              First to know, first to try.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-cream/70">
              New flavours, new functions and the occasional early-access drop.
              Leave your email and we will only use it when there is something
              genuinely worth telling you.
            </p>
          </Reveal>
          <Reveal delay={140}>
            <NewsletterForm variant="panel" source="home-launch-band" />
            <p className="mt-4 text-xs text-cream/45">
              No weekly newsletter. Unsubscribe in a click. We never share your
              address.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Contact ────────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <Reveal>
            <h2 className="u-display u-d2">Let&apos;s talk</h2>
            <p className="u-lede mt-4">
              Questions about the range, an order, or stocking us somewhere? Ask
              away — a real person reads these.
            </p>
            <div className="mt-7 space-y-1.5 text-sm text-ink-soft">
              <a href={`mailto:${site.email}`} className="link-draw block hover:text-ink">
                {site.email}
              </a>
              <p>{site.city}</p>
            </div>
            <Link to="/faqs" className="u-label-tight link-draw mt-6 inline-block">
              Or read the FAQs first
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </>
  )
}
