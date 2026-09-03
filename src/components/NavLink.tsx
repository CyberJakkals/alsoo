import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

interface NavLinkProps {
  to: string
  search?: Record<string, unknown>
  hash?: string
  className?: string
  children: ReactNode
  onClick?: () => void
  tabIndex?: number
  'aria-label'?: string
  'data-active'?: boolean
}

/**
 * A `Link` for navigation built from data arrays.
 *
 * TanStack Router types `to` against the generated route tree, which is
 * exactly what you want when you write a link by hand but fights you when the
 * destination comes out of a `.map()` over mixed routes. This keeps the single
 * cast in one place instead of scattering it through the nav components.
 */
export function NavLink({ to, search, hash, children, ...rest }: NavLinkProps) {
  const target = { to, search, hash } as unknown as { to: '/' }
  return (
    <Link {...target} {...rest}>
      {children}
    </Link>
  )
}
