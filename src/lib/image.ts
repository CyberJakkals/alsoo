/**
 * Netlify Image CDN helpers.
 *
 * The supplied packshots are 1254 × 1254 and the banners 1672 × 941 — far
 * larger than most of the places they are rendered. Routing them through
 * `/.netlify/images` resizes and re-encodes at the edge so a phone downloads a
 * phone-sized image. In dev we hand back the raw path, because the transform
 * endpoint only exists on the Netlify platform.
 */

interface ImageOptions {
  /** Target display width in CSS pixels. */
  width: number
  height?: number
  fit?: 'cover' | 'contain' | 'fill'
  quality?: number
}

const useCdn = import.meta.env.PROD

export function img(src: string, options: ImageOptions): string {
  if (!useCdn) return src

  const params = new URLSearchParams({
    url: src,
    w: String(options.width),
    fm: 'webp',
    q: String(options.quality ?? 74),
  })
  if (options.height) params.set('h', String(options.height))
  if (options.fit) params.set('fit', options.fit)

  return `/.netlify/images?${params.toString()}`
}

/**
 * Builds a `srcSet` at 1× and 2× so retina screens stay sharp without every
 * screen paying for it.
 */
export function imgSet(src: string, options: ImageOptions): string {
  if (!useCdn) return ''
  const retina: ImageOptions = {
    ...options,
    width: options.width * 2,
    height: options.height ? options.height * 2 : undefined,
  }
  return `${img(src, options)} 1x, ${img(src, retina)} 2x`
}
