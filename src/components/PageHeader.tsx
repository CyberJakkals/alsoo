import type { ReactNode } from 'react'

interface PageHeaderProps {
  kicker: string
  title: ReactNode
  lede?: ReactNode
  tone?: 'sand' | 'mist' | 'cream'
}

export function PageHeader({ kicker, title, lede, tone = 'sand' }: PageHeaderProps) {
  const background = {
    sand: 'bg-sand',
    mist: 'bg-mist',
    cream: 'bg-cream',
  }[tone]

  return (
    <header className={`border-b border-line ${background}`}>
      <div className="shell py-12 lg:py-16">
        <p className="u-label enter-fade text-ink-soft">{kicker}</p>
        <h1 className="u-display u-d1 enter mt-4 max-w-3xl">{title}</h1>
        {lede ? (
          <p className="u-lede enter mt-5 max-w-xl" style={{ animationDelay: '120ms' }}>
            {lede}
          </p>
        ) : null}
      </div>
    </header>
  )
}
