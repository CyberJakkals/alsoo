import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
  useRouterState,
} from '@tanstack/react-router'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Wordmark } from '@/components/Wordmark'
import { CartDrawer } from '@/components/CartDrawer'
import { CartProvider } from '@/lib/cart'
import { StorefrontProvider } from '@/lib/storefront'
import { canonicalFor, seo } from '@/lib/seo'
import { site } from '@/config/site'
import '../styles.css'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..112,400..900&family=Karla:wght@300..700&display=swap'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#faf6f0' },
      ...seo({
        title: `${site.name}${site.trademark} — Functional Iced Coffee`,
        suffix: false,
      }),
    ],
    links: [
      // Declared explicitly rather than relying on the bare /favicon.ico
      // convention: the SVG is what modern browsers actually pick up, and the
      // .ico stays for the ones that only ask for the root path.
      { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      { rel: 'stylesheet', href: FONTS },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
  errorComponent: ErrorPage,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  // Emitted here rather than in each route's `head()` so every page — including
  // the dynamic ones — gets a canonical that matches the URL being served.
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <html lang="en-ZA">
      <head>
        <HeadContent />
        <link rel="canonical" href={canonicalFor(pathname)} />
      </head>
      <body>
        <a
          href="#main"
          className="u-label sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-3 focus:text-cream"
        >
          Skip to content
        </a>
        <StorefrontProvider>
          <CartProvider>
            <Header />
            <main id="main">{children}</main>
            <Footer />
            <CartDrawer />
          </CartProvider>
        </StorefrontProvider>
        <div className="grain" aria-hidden="true" />
        <Scripts />
      </body>
    </html>
  )
}

/** Shared shell for the two dead-end states, so they still feel like the brand. */
function DeadEnd({
  code,
  title,
  body,
}: {
  code: string
  title: string
  body: string
}) {
  return (
    <div className="shell flex min-h-[62vh] flex-col items-start justify-center py-24">
      <p className="u-label text-ink-faint">{code}</p>
      <h1 className="u-display u-d1 mt-4 max-w-3xl">{title}</h1>
      <p className="u-lede mt-5 max-w-lg">{body}</p>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link to="/" className="btn">
          Back to the front
        </Link>
        <Link to="/shop" search={{ format: 'premixed' }} className="btn btn-ghost">
          See the range
        </Link>
      </div>
      <Wordmark className="pointer-events-none mt-16 select-none text-[14vw] leading-none text-ink/[0.055]" />
    </div>
  )
}

function NotFound() {
  return (
    <DeadEnd
      code="404 · Nothing here"
      title="This page has been defrosted."
      body="The link you followed does not lead anywhere. The coffee, happily, is exactly where we left it."
    />
  )
}

function ErrorPage() {
  return (
    <DeadEnd
      code="500 · Our mistake"
      title="Something spilled."
      body="An error on our side stopped this page from loading. Try again, and if it keeps happening we would genuinely like to hear about it."
    />
  )
}
