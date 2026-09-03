import { Link, createFileRoute } from '@tanstack/react-router'
import { Droplets, Snowflake } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { formats } from '@/data/products'

export const Route = createFileRoute('/formats')({
  head: () => ({
    meta: seo({
      title: 'Our Formats',
      description:
        'Pre-mixed frozen or powder add-water: two ways to make the same café-style iced latte. Here is how each one works and which suits your morning.',
    }),
  }),
  component: Formats,
})

const icons = { premixed: Snowflake, powder: Droplets } as const

const comparison = [
  { label: 'What you do', premixed: 'Defrost, shake, enjoy', powder: 'Fill, shake, go' },
  { label: 'Where it lives', premixed: 'Freezer', powder: 'Cupboard' },
  { label: 'Time to ready', premixed: 'Overnight in the fridge', powder: 'About ten seconds' },
  { label: 'What you add', premixed: 'Nothing at all', powder: 'Cold water to the line' },
  { label: 'Milk', premixed: 'Already mixed in', powder: 'Milk powder already inside' },
  { label: 'Travels well', premixed: 'Locally, in a cooler bag', powder: 'Anywhere, in a handbag' },
  { label: 'Once made', premixed: 'Enjoy within 24 hours', powder: 'Drink straight away' },
  { label: 'Makes', premixed: '350 ml', powder: '350 ml' },
]

function Formats() {
  return (
    <>
      <PageHeader
        kicker="Two ways to make it"
        title="Same coffee. Two kinds of convenience."
        lede="The drink in the glass is the same either way. The difference is whether you would rather plan ahead or add water."
      />

      <section className="section-tight">
        <Reveal variant="image" className="overflow-hidden">
          <img
            src={img('/images/range/format-comparison-hero.webp', { width: 1900 })}
            srcSet={imgSet('/images/range/format-comparison-hero.webp', { width: 1900 })}
            alt="A pre-mixed frozen flask beside a powder add-water flask, side by side"
            className="aspect-[16/9] w-full object-cover lg:aspect-[16/7]"
            decoding="async"
          />
        </Reveal>
      </section>

      {formats.map((format, index) => {
        const Icon = icons[format.id]
        const reversed = index % 2 === 1
        return (
          <section key={format.id} className="section rule">
            <div
              className={`shell grid items-center gap-10 lg:gap-16 ${
                reversed ? 'lg:grid-cols-[1.1fr_0.9fr]' : 'lg:grid-cols-[0.9fr_1.1fr]'
              }`}
            >
              <Reveal className={reversed ? 'lg:order-2' : ''}>
                <span
                  className="mb-6 flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: format.tint }}
                >
                  <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <p className="u-label mb-3 text-ink-faint">
                  Format {index + 1} of 2
                </p>
                <h2 className="u-display u-d2">{format.name}</h2>
                <p className="u-lede mt-5">{format.summary}</p>
                <p className="mt-4 max-w-lg text-[0.9375rem] leading-relaxed text-ink-soft">
                  {format.detail}
                </p>

                <ol className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
                  {format.steps.map((step, stepIndex) => (
                    <li key={step} className="flex items-center gap-3">
                      <span className="u-display flex h-8 w-8 items-center justify-center rounded-full border border-ink/25 text-xs">
                        {stepIndex + 1}
                      </span>
                      <span className="u-label-tight">{step}</span>
                    </li>
                  ))}
                </ol>

                <p className="u-label mt-8 border-t border-line pt-5 text-ink-soft">
                  {format.keepIt}
                </p>

                <div className="mt-7">
                  <Link to="/shop" search={{ format: format.id }} className="btn">
                    Shop {format.shortName.toLowerCase()}
                  </Link>
                </div>
              </Reveal>

              <Reveal
                variant="image"
                delay={120}
                className={`packshot-frame overflow-hidden ${reversed ? 'lg:order-1' : ''}`}
              >
                <img
                  src={img(format.rangeImage, { width: 1300 })}
                  srcSet={imgSet(format.rangeImage, { width: 1300 })}
                  alt={`The full ALSOO ${format.name} range`}
                  loading="lazy"
                  decoding="async"
                  className="packshot aspect-[16/10] w-full object-cover"
                />
              </Reveal>
            </div>
          </section>
        )
      })}

      {/* ── Comparison table ───────────────────────────────────────────── */}
      <section className="section rule bg-paper/60">
        <div className="shell">
          <Reveal className="mb-10 max-w-xl">
            <p className="u-label mb-4 text-ink-faint">Side by side</p>
            <h2 className="u-display u-d2">Which one is you?</h2>
          </Reveal>

          <Reveal className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink">
                  <th className="u-label py-4 pr-4 text-ink-faint">&nbsp;</th>
                  {formats.map((format) => (
                    <th key={format.id} className="u-label-tight py-4 pr-4 align-bottom">
                      {format.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.label} className="border-b border-line">
                    <th scope="row" className="u-label py-4 pr-4 align-top text-ink-faint">
                      {row.label}
                    </th>
                    <td className="py-4 pr-4 align-top text-[0.9375rem] text-ink-soft">
                      {row.premixed}
                    </td>
                    <td className="py-4 pr-4 align-top text-[0.9375rem] text-ink-soft">
                      {row.powder}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>

          <Reveal className="mt-10 flex flex-wrap gap-3" delay={140}>
            <Link to="/shop" search={{ format: 'premixed' }} className="btn">
              See the whole range
            </Link>
            <Link to="/faqs" className="btn btn-ghost">
              Read the FAQs
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  )
}
