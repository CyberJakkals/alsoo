import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { img, imgSet } from '@/lib/image'
import { formatZar } from '@/lib/money'
import {
  flavours,
  getFormat,
  getFunction,
  packshot,
  unitPrice,
  type Product,
} from '@/data/products'

interface ProductCardProps {
  product: Product
  index?: number
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const fn = getFunction(product.functionId)
  const format = getFormat(product.formatId)
  const hero = packshot(fn.id, format.id, 'original')

  return (
    <Link
      to="/shop/$slug"
      params={{ slug: product.slug }}
      className="packshot-frame group flex flex-col border border-line bg-paper transition-colors hover:border-ink"
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <div
        className="relative overflow-hidden"
        style={{ backgroundColor: fn.wash }}
      >
        <img
          src={img(hero, { width: 560 })}
          srcSet={imgSet(hero, { width: 560 })}
          alt={`${fn.name}, ${format.name}, in the ALSOO flask`}
          width={560}
          height={560}
          loading={index < 3 ? 'eager' : 'lazy'}
          decoding="async"
          className="packshot aspect-square w-full object-cover"
        />
        <span
          className="u-label-tight absolute left-0 top-0 bg-paper/88 px-3 py-1.5 backdrop-blur-sm"
          style={{ color: fn.accent }}
        >
          {format.shortName}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 lg:p-6">
        <h3 className="u-display text-[1.0625rem] leading-tight" style={{ color: fn.accent }}>
          {fn.name}
        </h3>

        <p className="mt-2 text-[0.8125rem] text-ink-soft">
          {flavours.map((flavour) => flavour.shortName).join(' · ')}
        </p>

        <p className="u-label mt-3 text-ink-faint">{fn.claim}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <span className="u-display text-[1.0625rem] leading-none">
            {formatZar(unitPrice(fn.id, format.id))}
          </span>
          <span className="u-label-tight flex items-center gap-1.5 text-ink">
            View
            <ArrowUpRight
              size={13}
              strokeWidth={2.2}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </span>
        </div>
      </div>
    </Link>
  )
}
