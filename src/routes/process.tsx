import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/process')({
  head: () => ({
    meta: seo({
      title: 'Our Process',
      description:
        'From espresso extraction to the flask in your hand: how ALSOO.™ makes café-style functional iced coffee in two formats.',
    }),
  }),
  component: Process,
})

const stages = [
  {
    number: '01',
    title: 'We brew it properly',
    body: 'It starts as real espresso, extracted from an espresso-roast bean rather than reconstituted from a powder. That is the part most convenience coffee skips, and the part you can taste immediately.',
  },
  {
    number: '02',
    title: 'We add one thing that helps',
    body: 'Collagen peptides, whey, plant protein, type II collagen — or nothing, for the decaf. One functional ingredient per flask, at a dose that means something, blended until it disappears into the coffee.',
  },
  {
    number: '03',
    title: 'We balance it against the coffee',
    body: 'Function is easy. Function that still tastes like a café latte takes work. Every batch is tasted against a benchmark latte, and if it drinks like a supplement it does not leave the building.',
  },
  {
    number: '04',
    title: 'Then it splits into two formats',
    body: 'Half the batch is filled and frozen as the pre-mixed format. The other half is dried and portioned — coffee, milk powder and function together — as the powder format. Same recipe, two ways to reach you.',
  },
  {
    number: '05',
    title: 'It goes into a flask worth keeping',
    body: 'Food-grade plastic, light enough to carry all day and recyclable when you are done. An aluminium screw lid that seals well enough to shake hard. A paper label and band that peel off for recycling. The flask itself is yours to keep and reuse.',
  },
]

function Process() {
  return (
    <>
      <PageHeader
        kicker="How it is made"
        title="Coffee, function, convenience — in that order."
        lede="Most functional drinks start with the function and try to make it drinkable. We started with a café latte and worked out how to keep it that way."
        tone="mist"
      />

      <section className="section-tight">
        <Reveal variant="image" className="overflow-hidden">
          <img
            src={img('/images/process/add-water.webp', { width: 1900 })}
            srcSet={imgSet('/images/process/add-water.webp', { width: 1900 })}
            alt="Cold water being poured into an ALSOO powder flask, ready to shake"
            className="aspect-[16/10] w-full object-cover lg:aspect-[16/8]"
            decoding="async"
          />
        </Reveal>
      </section>

      {/* ── Stages ─────────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell">
          <div className="border-t border-line">
            {stages.map((stage, index) => (
              <Reveal
                key={stage.number}
                delay={index * 70}
                className="grid gap-4 border-b border-line py-9 lg:grid-cols-[7rem_minmax(0,20rem)_1fr] lg:gap-12 lg:py-11"
              >
                <p className="u-display text-3xl text-ink/20 lg:text-4xl">
                  {stage.number}
                </p>
                <h2 className="u-display u-d3">{stage.title}</h2>
                <p className="max-w-xl text-[0.9375rem] leading-relaxed text-ink-soft lg:pt-1.5">
                  {stage.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── The ritual ─────────────────────────────────────────────────── */}
      <section className="rule grid items-stretch lg:grid-cols-2">
        <Reveal className="flex flex-col justify-center bg-sand px-[var(--gutter)] py-14 lg:px-16 lg:py-20">
          <p className="u-label mb-4 text-ink-soft">Your part</p>
          <h2 className="u-display u-d2">
            Ten seconds
            <br />
            of effort.
          </h2>
          <p className="u-lede mt-5 max-w-md">
            Whichever format you choose, the work you do is measured in seconds.
            That is the whole promise: no machine, no measuring, no queue.
          </p>
          <ol className="mt-8 space-y-4">
            {[
              'Fill to the line with cold water, or take a frozen flask out of the freezer the night before.',
              'Screw the lid on properly and shake it like you mean it — about ten seconds.',
              'Drink it cold, straight from the flask or over ice.',
            ].map((line, index) => (
              <li key={line} className="flex gap-4">
                <span className="u-display mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ink/25 text-[0.6875rem]">
                  {index + 1}
                </span>
                <span className="text-[0.9375rem] leading-relaxed text-ink-soft">
                  {line}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/formats" className="btn">
              Compare the formats
            </Link>
            <Link to="/shop" search={{ format: 'premixed' }} className="btn btn-ghost">
              Shop the range
            </Link>
          </div>
        </Reveal>

        <Reveal variant="image" className="packshot-frame overflow-hidden">
          <img
            src={img('/images/lifestyle/workday-morning.webp', { width: 1100 })}
            srcSet={imgSet('/images/lifestyle/workday-morning.webp', { width: 1100 })}
            alt="An ALSOO flask ready to go on a kitchen counter during a weekday morning"
            loading="lazy"
            decoding="async"
            className="packshot aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full"
          />
        </Reveal>
      </section>

      {/* ── Flask ──────────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <Reveal variant="image" className="packshot-frame overflow-hidden bg-sand/60">
            <img
              src={img('/images/range/collagen-premixed-trio.webp', { width: 1100 })}
              srcSet={imgSet('/images/range/collagen-premixed-trio.webp', { width: 1100 })}
              alt="Three ALSOO flasks showing the plastic body, aluminium lid and paper label"
              loading="lazy"
              decoding="async"
              className="packshot aspect-[4/3] w-full object-cover"
            />
          </Reveal>

          <Reveal delay={120} className="lg:pt-4">
            <p className="u-label mb-4 text-ink-faint">The flask</p>
            <h2 className="u-display u-d2">Designed to be kept.</h2>
            <p className="u-lede mt-5">
              Single-use packaging that looks this good is a waste. The
              plastic flask and aluminium lid are made to be washed and reused —
              for water, a smoothie, salad dressing, whatever you like.
            </p>
            <ul className="mt-7 space-y-3">
              {[
                'Light, food-grade plastic body — shatterproof and recyclable',
                'Aluminium screw lid that seals for hard shaking',
                'Paper label and neck band that peel off cleanly',
                '350 ml, which is a standard café serving',
              ].map((line) => (
                <li key={line} className="flex gap-3 border-b border-line pb-3 text-[0.9375rem] text-ink-soft">
                  <span className="mt-[0.72em] h-px w-3.5 shrink-0 bg-ink-faint" />
                  {line}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>
    </>
  )
}
