import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { flavours, productFunctions } from '@/data/products'

export const Route = createFileRoute('/ingredients')({
  head: () => ({
    meta: seo({
      title: 'Ingredients',
      description:
        'Coffee, milk and one functional ingredient doing a clear job. No proprietary blends, no wellness word-salad — here is exactly what goes into an ALSOO.™ flask.',
    }),
  }),
  component: Ingredients,
})

const principles = [
  {
    title: 'Coffee first',
    body: 'If it does not taste like a café latte, nothing else matters. We start with an espresso-roast coffee and build around it, rather than adding coffee flavour to a supplement.',
  },
  {
    title: 'One job each',
    body: 'Every flask carries one functional ingredient with a clear purpose. No fifteen-ingredient blends where you cannot tell what is doing the work — or whether there is enough of it to do anything.',
  },
  {
    title: 'Sweet enough, not sweet',
    body: 'A small amount of cane sugar to round out the coffee, the way a café would. Vanilla and Mocha read sweeter because of the flavour, not because we added more.',
  },
  {
    title: 'The label is the truth',
    body: 'Full ingredients, allergens and nutrition are printed on every flask. Nothing hidden behind a QR code or a phrase like "natural flavourings".',
  },
]

function Ingredients() {
  return (
    <>
      <PageHeader
        kicker="Nothing to decode"
        title="What's inside matters."
        lede="Real coffee, real milk, and one functional ingredient with a job to do. Here is the whole story, in words you do not need a nutrition degree to read."
      />

      <section className="section-tight">
        <Reveal variant="image" className="overflow-hidden">
          <img
            src={img('/images/process/ingredients-flatlay.webp', { width: 1900 })}
            srcSet={imgSet('/images/process/ingredients-flatlay.webp', { width: 1900 })}
            alt="Coffee beans, milk, collagen powder, cocoa, vanilla pods and salt laid out beside two ALSOO flasks"
            className="aspect-[16/10] w-full object-cover lg:aspect-[16/7]"
            decoding="async"
          />
        </Reveal>
      </section>

      {/* ── Principles ─────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <Reveal>
            <p className="u-label mb-4 text-ink-faint">How we decide</p>
            <h2 className="u-display u-d2">Four rules we do not break.</h2>
          </Reveal>

          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {principles.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 90}>
                <h3 className="u-display u-d4">{principle.title}</h3>
                <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-soft">
                  {principle.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Function by function ───────────────────────────────────────── */}
      <section className="section rule bg-paper/60">
        <div className="shell">
          <Reveal className="mb-11 max-w-2xl">
            <p className="u-label mb-4 text-ink-faint">Function by function</p>
            <h2 className="u-display u-d2">What each one actually does</h2>
            <p className="u-lede mt-5">
              Five options. Pick the one that matches what you care about, or the
              decaf if you simply like coffee.
            </p>
          </Reveal>

          <div className="border-t border-line">
            {productFunctions.map((fn, index) => (
              <Reveal
                key={fn.id}
                delay={index * 70}
                className="grid gap-5 border-b border-line py-8 lg:grid-cols-[minmax(0,15rem)_1fr_minmax(0,16rem)] lg:gap-10"
              >
                <div>
                  <span
                    className="mb-3 block h-1 w-9"
                    style={{ backgroundColor: fn.accent }}
                  />
                  <h3 className="u-display u-d4" style={{ color: fn.accent }}>
                    {fn.name}
                  </h3>
                  <p className="u-label mt-2 text-ink-faint">{fn.claim}</p>
                </div>

                <div>
                  <p className="text-[0.9375rem] leading-relaxed text-ink-soft">
                    {fn.blurb}
                  </p>
                  <p className="mt-3 text-[0.8125rem] text-ink-faint">
                    Best for: {fn.bestFor}
                  </p>
                </div>

                <ul className="space-y-1.5">
                  {fn.inThere.map((line) => (
                    <li key={line} className="flex gap-2.5 text-[0.8125rem] text-ink-soft">
                      <span
                        className="mt-[0.72em] h-px w-3 shrink-0"
                        style={{ backgroundColor: fn.accent }}
                      />
                      {line}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Flavours ───────────────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell">
          <Reveal className="mb-10 max-w-xl">
            <p className="u-label mb-4 text-ink-faint">Three flavours</p>
            <h2 className="u-display u-d2">All of them taste like a café.</h2>
          </Reveal>

          <div className="grid gap-8 sm:grid-cols-3">
            {flavours.map((flavour, index) => (
              <Reveal key={flavour.id} delay={index * 100}>
                <h3 className="u-display u-d4">{flavour.name}</h3>
                <div className="my-4 h-px w-10 bg-ink/20" />
                <p className="text-[0.9375rem] leading-relaxed text-ink-soft">
                  {flavour.note}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Honesty note ───────────────────────────────────────────────── */}
      <section className="rule bg-sand/55 py-14 lg:py-16">
        <div className="shell-narrow text-center">
          <Reveal>
            <h2 className="u-display u-d3">It is coffee, not medicine.</h2>
            <p className="u-lede mx-auto mt-4 max-w-xl">
              ALSOO.™ is a food product. It is not intended to diagnose, treat,
              cure or prevent anything, and it is not a meal replacement. If you
              are pregnant, breastfeeding, on medication or managing a health
              condition, have a quick word with your doctor first.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/process" className="btn">
                See how it is made
              </Link>
              <Link to="/faqs" className="btn btn-ghost">
                Allergens &amp; FAQs
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
