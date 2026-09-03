import { site } from '@/config/site'

interface SeoInput {
  title: string
  description?: string
  image?: string
  /** Pass `false` on the home page, which already carries the brand name. */
  suffix?: boolean
  /** For the checkout and order pages, which have nothing to offer a crawler. */
  noindex?: boolean
}

export function seo({
  title,
  description,
  image,
  suffix = true,
  noindex = false,
}: SeoInput) {
  const fullTitle = suffix ? `${title} · ${site.name}${site.trademark}` : title
  const desc = description ?? site.description
  const ogImage = image ?? '/images/range/format-comparison-hero.webp'

  return [
    { title: fullTitle },
    ...(noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
    { name: 'description', content: desc },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: desc },
    { property: 'og:image', content: ogImage },
    { property: 'og:site_name', content: `${site.name}${site.trademark}` },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: desc },
    { name: 'twitter:image', content: ogImage },
  ]
}
