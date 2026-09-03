import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/Reveal'
import { ProductCard } from '@/components/ProductCard'
import { AddToBag, ShippingNote } from '@/components/AddToBag'
import { img, imgSet } from '@/lib/image'
import { seo } from '@/lib/seo'
import { formatZar } from '@/lib/money'
import {
  flavours,
  getFormat,
  getFunction,
  getProduct,
  packshot,
  products,
  skuCode,
  unitPrice,
  type FlavourId,
} from '@/data/products'

export const Route = createFileRoute('/shop/$slug')({
  loader: ({ params }) => {
    const product = getProduct(params.slug)
    if (!product) throw notFound()
    return {
      product,
      fn: getFunction(product.functionId),
      format: getFormat(product.formatId),
    }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { fn, format } = loaderData
    return {
      meta: seo({
        title: `${fn.name} · ${format.name}`,
        description: `${fn.blurb} Available in Original Café Latte, Vanilla Latte and Mocha Latte.`,
        image: packshot(fn.id, format.id, 'original'),
      }),
    }
  },
  component: ProductDetail,
})

function ProductDetail() {
  const { product, fn, format } = Route.useLoaderData()
  const [flavourId, setFlavourId] = useState<FlavourId>('original')

  const flavour = flavours.find((item) => item.id === flavourId) ?? flavours[0]
  const image = packshot(fn.id, format.id, flavourId)
  const sku = skuCode(fn.id, format.id, flavour.id)
  const price = unitPrice(fn.id, format.id)
  const otherFormat = getFormat(format.id === 'premixed' ? 'powder' : 'premixed')
  const alsoIn = products.filter(
    (item) => item.formatId === product.formatId && item.functionId !== fn.id,
  )

  return (
    <>
      <div className="shell pt-6">
        <Link
          to="/shop"
          search={{ format: format.id }}
          className="u-label-tight link-draw inline-flex items-center gap-2 text-ink-soft"
        >
          <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
          All {format.shortName.toLowerCase()} flasks
        </Link>
      </div>

      <section className="section-tight">
        <div className="shell grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Packshot, swapping with the selected flavour */}
          <div>
            <div
              className="packshot-frame overflow-hidden"
              style={{ backgroundColor: fn.wash }}
            >
              <img
                key={image}
                src={img(image, { width: 1000 })}
                srcSet={imgSet(image, { width: 1000 })}
                alt={`${fn.name} ${flavour.name}, ${format.name}`}
                width={1000}
                height={1000}
                className="enter-fade packshot aspect-square w-full object-cover"
                fetchPriority="high"
                decoding="async"
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
              {flavours.map((item) => {
                const active = item.id === flavourId
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFlavourId(item.id)}
                    aria-pressed={active}
                    aria-label={`Show ${item.name}`}
                    className="overflow-hidden border transition-colors"
                    style={{
                      borderColor: active ? fn.accent : 'var(--color-line)',
                      backgroundColor: fn.wash,
                    }}
                  >
                    <img
                      src={img(packshot(fn.id, format.id, item.id), { width: 260 })}
                      srcSet={imgSet(packshot(fn.id, format.id, item.id), { width: 260 })}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-square w-full object-cover"
                    />
                    <span
                      className="u-label-tight block bg-paper py-2 text-center"
                      style={{ color: active ? fn.accent : 'var(--color-ink-faint)' }}
                    >
                      {item.shortName}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Detail */}
          <div className="lg:pt-4">
            <p className="u-label mb-3" style={{ color: fn.accent }}>
              {format.name} · {fn.claim}
            </p>
            <h1 className="u-display u-d2">{fn.name}</h1>
            <p className="u-display u-d4 mt-4 max-w-md opacity-45">{fn.headline}</p>

            <p className="u-lede mt-6 max-w-md">{fn.blurb}</p>

            <div className="mt-7 border-t border-line pt-6">
              <h2 className="u-label mb-3 text-ink-faint">
                {flavour.name}
              </h2>
              <p className="max-w-md text-[0.9375rem] leading-relaxed text-ink-soft">
                {flavour.note}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <p className="u-display u-d3 leading-none">{formatZar(price)}</p>
              <p className="u-label text-ink-faint">Makes 350 ml</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <AddToBag
                sku={sku}
                label={`Add ${flavour.shortName.toLowerCase()}`}
                reveal
              />
              <p className="u-label-tight text-ink-faint">SKU {sku}</p>
            </div>
            <ShippingNote className="mt-4 max-w-sm" />

            {/* How to make it */}
            <div className="mt-10 border border-line bg-paper p-6 lg:p-7">
              <h2 className="u-label mb-5 text-ink-faint">
                How you make it · {format.steps.join(' · ')}
              </h2>
              <p className="text-[0.9375rem] leading-relaxed text-ink-soft">
                {format.detail}
              </p>
              <p className="u-label-tight mt-5 text-ink">{format.keepIt}</p>
            </div>

            {/* What's in it */}
            <div className="mt-7">
              <h2 className="u-label mb-4 text-ink-faint">What&apos;s in the flask</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {fn.inThere.map((line) => (
                  <li
                    key={line}
                    className="flex gap-2.5 border-b border-line pb-2 text-[0.875rem] text-ink-soft"
                  >
                    <span className="mt-[0.72em] h-px w-3 shrink-0" style={{ backgroundColor: fn.accent }} />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[0.8125rem] leading-relaxed text-ink-faint">
                Best for: {fn.bestFor} Full ingredients and allergens are printed
                on every label — ask us and we will send them over before you buy.
              </p>
            </div>

            {/* Cross-sell the same function in the other format */}
            <Link
              to="/shop/$slug"
              params={{ slug: `${fn.id}-${otherFormat.id}` }}
              className="group mt-8 flex items-center justify-between gap-4 border border-line bg-paper p-5 transition-colors hover:border-ink"
            >
              <span>
                <span className="u-label block text-ink-faint">
                  Prefer the other way?
                </span>
                <span className="u-label-tight mt-1.5 block">
                  {fn.name} · {otherFormat.name}
                </span>
              </span>
              <ArrowRight
                size={17}
                strokeWidth={2}
                aria-hidden="true"
                className="shrink-0 transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Also in this format ────────────────────────────────────────── */}
      <section className="section rule">
        <div className="shell">
          <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="u-display u-d3">
              Also in {format.shortName.toLowerCase()}
            </h2>
            <Link to="/shop" search={{ format: format.id }} className="u-label-tight link-draw">
              See the whole range
            </Link>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {alsoIn.map((item, index) => (
              <Reveal key={item.slug} delay={index * 60}>
                <ProductCard product={item} index={index} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
