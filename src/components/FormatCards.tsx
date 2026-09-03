import { Link } from '@tanstack/react-router'
import { Droplets, Snowflake } from 'lucide-react'
import { Reveal } from './Reveal'
import { img, imgSet } from '@/lib/image'
import { formats } from '@/data/products'

const icons = {
  premixed: Snowflake,
  powder: Droplets,
} as const

/**
 * The "choose your format" pair. Deliberately not three-across: there are two
 * formats and the layout should say so.
 */
export function FormatCards() {
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
      {formats.map((format, index) => {
        const Icon = icons[format.id]
        return (
          <Reveal
            key={format.id}
            as="article"
            delay={index * 120}
            className="packshot-frame group relative overflow-hidden"
          >
            <Link
              to="/shop"
              search={{ format: format.id }}
              className="flex h-full flex-col items-center gap-6 p-7 sm:flex-row sm:gap-8 sm:p-9"
              style={{ backgroundColor: format.tint }}
            >
              <span className="absolute left-6 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-paper/85 text-ink">
                <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
              </span>

              <img
                src={img(format.image, { width: 420 })}
                srcSet={imgSet(format.image, { width: 420 })}
                alt={`${format.name} ALSOO flask`}
                width={420}
                height={420}
                loading="lazy"
                decoding="async"
                className="packshot w-40 shrink-0 mix-blend-multiply sm:w-48 lg:w-56"
              />

              <div className="flex-1 text-center sm:text-left">
                <h3 className="u-display u-d3">
                  {format.name.split(' ').slice(0, -1).join(' ')}
                  <span className="block opacity-45">
                    {format.name.split(' ').slice(-1)}
                  </span>
                </h3>

                <p className="u-label mt-5 text-ink-soft">
                  {format.steps.join(' · ')}
                </p>

                <div className="mx-auto my-4 h-px w-10 bg-ink/20 sm:mx-0" />

                <p className="max-w-[17rem] text-sm leading-relaxed text-ink-soft">
                  {format.keepIt}
                </p>
              </div>
            </Link>
          </Reveal>
        )
      })}
    </div>
  )
}
