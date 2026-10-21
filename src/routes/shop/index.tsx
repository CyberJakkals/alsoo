import { useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Reveal } from '@/components/Reveal'
import { FormatToggle } from '@/components/FormatToggle'
import { ProductCard } from '@/components/ProductCard'
import { AddToBag, ShippingNote } from '@/components/AddToBag'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { formatZar } from '@/lib/money'
import { commerce } from '@/config/site'
import { storefront } from '@/config/storefront'
import { useStorefront } from '@/lib/storefront'
import {
  bundles,
  getFormat,
  productFunctions,
  products,
  type FormatId,
  type FunctionId,
} from '@/data/products'

interface ShopSearch {
  format: FormatId
}

export const Route = createFileRoute('/shop/')({
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    format: search.format === 'powder' ? 'powder' : 'premixed',
  }),
  head: () => ({
    meta: seo({
      title: 'Shop the Range',
      description:
        'Five functions, three café-latte flavours, two formats. Browse the full ALSOO.™ range of functional iced coffee flasks.',
    }),
  }),
  component: Shop,
})

function Shop() {
  const { format } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [activeFunction, setActiveFunction] = useState<FunctionId | 'all'>('all')
  const { closed } = useStorefront()

  const currentFormat = getFormat(format)
  const shown = products.filter(
    (product) =>
      product.formatId === format &&
      (activeFunction === 'all' || product.functionId === activeFunction),
  )

  return (
    <>
      <header className="border-b border-line bg-sand">
        <div className="shell py-12 lg:py-16">
          <p className="u-label enter-fade text-ink-soft">
            Five functions · Three flavours · Two formats
          </p>
          <h1 className="u-display u-d1 enter mt-4 max-w-3xl">Shop the range</h1>
          <p className="u-lede enter mt-5 max-w-xl" style={{ animationDelay: '120ms' }}>
            Pick what you want it to do, pick how it should taste, then pick how
            you would rather make it. Thirty combinations, one flask.
          </p>
        </div>
      </header>

      <section className="section">
        <div className="shell">
          <div className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="u-label mb-3 text-ink-faint">Format</h2>
              <FormatToggle
                value={format}
                onChange={(next) => navigate({ search: { format: next } })}
              />
              <p className="mt-3 max-w-sm text-[0.8125rem] leading-relaxed text-ink-soft">
                {currentFormat.summary} {currentFormat.steps.join(' · ')}.
              </p>
            </div>

            <div className="lg:text-right">
              <h2 className="u-label mb-3 text-ink-faint">Function</h2>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setActiveFunction('all')}
                  aria-pressed={activeFunction === 'all'}
                  className={`u-label-tight border px-3.5 py-2 transition-colors ${
                    activeFunction === 'all'
                      ? 'border-ink bg-ink text-cream'
                      : 'border-line bg-paper text-ink-soft hover:border-ink hover:text-ink'
                  }`}
                >
                  Everything
                </button>
                {productFunctions.map((fn) => {
                  const active = activeFunction === fn.id
                  return (
                    <button
                      key={fn.id}
                      type="button"
                      onClick={() => setActiveFunction(fn.id)}
                      aria-pressed={active}
                      className="u-label-tight border px-3.5 py-2 transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: fn.accent,
                              borderColor: fn.accent,
                              color: '#faf6f0',
                            }
                          : { borderColor: 'var(--color-line)', color: fn.accent }
                      }
                    >
                      {fn.shortName}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
            {shown.map((product, index) => (
              <Reveal key={product.slug} delay={index * 55}>
                <ProductCard product={product} index={index} />
              </Reveal>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className="mt-10 border border-line bg-paper p-10 text-center">
              <h3 className="u-display u-d4">Not in this format yet.</h3>
              <p className="u-lede mx-auto mt-3 max-w-sm">
                That combination is not made up. Switch format, or clear the
                function filter to see the lot.
              </p>
              <button
                type="button"
                onClick={() => setActiveFunction('all')}
                className="btn btn-ghost mt-6"
              >
                Show everything
              </button>
            </div>
          ) : null}

          <ShippingNote className="mt-8 max-w-lg" />
        </div>
      </section>

      {/* Full-range banner, swapping with the format toggle above. */}
      <section className="rule">
        <Reveal variant="image" className="overflow-hidden">
          <img
            key={currentFormat.id}
            src={img(currentFormat.rangeImage, { width: 1900 })}
            srcSet={imgSet(currentFormat.rangeImage, { width: 1900 })}
            alt={`The full ALSOO ${currentFormat.name} range lined up together`}
            loading="lazy"
            decoding="async"
            className="enter-fade aspect-[16/10] w-full object-cover sm:aspect-[16/8] lg:aspect-[16/6]"
          />
        </Reveal>
      </section>

      {/* ── Bundles ────────────────────────────────────────────────────── */}
      <section id="bundles" className="section rule scroll-mt-24">
        <div className="shell">
          <Reveal className="mb-11 max-w-2xl">
            <p className="u-label mb-4 text-ink-faint">
              <span className="mr-2.5 inline-block h-px w-6 translate-y-[-0.2em] bg-ink-faint align-middle" />
              Better together
            </p>
            <h2 className="u-display u-d2">Bundles</h2>
            <p className="u-lede mt-5">
              Choosing between five functions and three flavours is a lot to ask
              of someone before their first coffee. These do the deciding for you.
            </p>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {bundles.map((bundle, index) => (
              <Reveal
                key={bundle.slug}
                as="article"
                delay={index * 90}
                className="packshot-frame group flex flex-col border border-line bg-paper transition-colors hover:border-ink"
              >
                <div className="overflow-hidden bg-sand/60">
                  <img
                    src={img(bundle.image, { width: 780 })}
                    srcSet={imgSet(bundle.image, { width: 780 })}
                    alt={`${bundle.name} — ${bundle.description}`}
                    loading="lazy"
                    decoding="async"
                    className="packshot aspect-[5/4] w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6 lg:p-8">
                  <p className="u-label text-ink-faint">{bundle.kicker}</p>
                  <h3 className="u-display u-d4 mt-2.5">{bundle.name}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-soft">
                    {bundle.description}
                  </p>
                  <ul className="mt-5 space-y-1.5">
                    {bundle.contents.map((line) => (
                      <li key={line} className="flex gap-2.5 text-[0.8125rem] text-ink-soft">
                        <span className="mt-[0.72em] h-px w-3 shrink-0 bg-ink-faint" />
                        {line}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap items-center gap-4 pt-1">
                    <AddToBag sku={bundle.sku} className="btn-sm" reveal />
                    <span className="u-display text-[1.0625rem] leading-none">
                      {formatZar(bundle.price)}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ink py-14 text-cream lg:py-16">
        <div className="shell flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="u-display u-d3 text-cream">
              One delivery fee, however much you order.
            </h2>
            <p className="mt-2.5 max-w-lg leading-relaxed text-cream/70">
              {formatZar(commerce.shipping)} flat to any address in South
              Africa. Prices include VAT. Fill the bag up — it costs the same to
              get it to you.
            </p>
          </div>
          {closed ? (
            <div className="max-w-sm border border-cream/25 px-5 py-4 text-left lg:text-right">
              <p className="u-label-tight text-cream">Store temporarily paused</p>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/70">
                {storefront.shortNotice} Normal purchasing will resume thereafter.
              </p>
            </div>
          ) : (
            <Link to="/checkout" className="btn btn-light shrink-0">
              Go to checkout
            </Link>
          )}
        </div>
      </section>
    </>
  )
}
