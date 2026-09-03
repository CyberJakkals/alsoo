import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

interface SectionHeadingProps {
  kicker?: string
  title: ReactNode
  lede?: ReactNode
  align?: 'left' | 'center'
  className?: string
}

export function SectionHeading({
  kicker,
  title,
  lede,
  align = 'center',
  className = '',
}: SectionHeadingProps) {
  const centered = align === 'center'

  return (
    <Reveal
      className={`${centered ? 'mx-auto text-center' : ''} ${centered ? 'max-w-2xl' : 'max-w-xl'} ${className}`}
    >
      {kicker ? (
        <p className="u-label mb-4 text-ink-faint">
          <span className="mr-2.5 inline-block h-px w-6 translate-y-[-0.2em] bg-ink-faint align-middle" />
          {kicker}
        </p>
      ) : null}
      <h2 className="u-display u-d2">{title}</h2>
      {lede ? <p className="u-lede mt-5">{lede}</p> : null}
    </Reveal>
  )
}
