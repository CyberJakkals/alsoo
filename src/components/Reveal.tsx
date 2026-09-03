import type { ReactNode } from 'react'
import { useReveal } from '@/lib/reveal'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Stagger in milliseconds. */
  delay?: number
  /** Slightly slower, scale-down entrance for large imagery. */
  variant?: 'text' | 'image'
  as?: 'div' | 'section' | 'li' | 'article' | 'header' | 'nav'
  /** Anchor target, for sections linked from an on-page index. */
  id?: string
  'aria-label'?: string
}

export function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'text',
  as: Tag = 'div',
  id,
  'aria-label': ariaLabel,
}: RevealProps) {
  const { ref, shown } = useReveal<HTMLDivElement>()

  return (
    <Tag
      // `as` makes the ref type an intersection of every element it could be,
      // which nothing can satisfy. The runtime ref is correct either way.
      ref={ref as React.RefObject<never>}
      id={id}
      aria-label={ariaLabel}
      data-shown={shown}
      className={`reveal ${variant === 'image' ? 'reveal-img' : ''} ${className}`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
