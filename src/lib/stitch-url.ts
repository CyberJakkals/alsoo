/** Shared rules for the API-to-server and server-to-browser handoffs. */
export const STITCH_EXPRESS_ORIGIN = 'https://express.stitch.money'

type Failure = 'invalid-url' | 'invalid-configured-origin' | 'unsafe-authority' |
  'unapproved-origin' | 'not-checkout-path'

export class StitchHostedUrlError extends Error {
  constructor(
    readonly reason: Failure,
    readonly stitchHost: string | null = null,
    readonly pathDepth: number | null = null,
  ) {
    super('Stitch hosted checkout URL was not accepted')
  }
}

function isStitchHost(host: string) {
  return /^(?:[a-z0-9-]+\.)+stitch\.money$/.test(host)
}

function approvedOrigin(input: string) {
  let url: URL
  try { url = new URL(input || STITCH_EXPRESS_ORIGIN) } catch {
    throw new StitchHostedUrlError('invalid-configured-origin')
  }
  if (url.protocol !== 'https:' || !isStitchHost(url.hostname) || url.username ||
    url.password || url.port || url.pathname !== '/' || url.search || url.hash) {
    throw new StitchHostedUrlError('invalid-configured-origin')
  }
  return url.origin
}

/**
 * Accept the standard Express origin, or a second exact Stitch-owned origin
 * explicitly approved by the operator. The path comes from Stitch's own
 * payment-link response; it is not necessarily a single slug at the root.
 */
export function parseStitchHostedUrl(input: string, additionalOrigin = '') {
  const approved = approvedOrigin(additionalOrigin)
  let url: URL
  try { url = new URL(input) } catch {
    throw new StitchHostedUrlError('invalid-url')
  }
  const stitchHost = isStitchHost(url.hostname) ? url.hostname : null
  const segments = url.pathname.split('/').filter(Boolean)
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new StitchHostedUrlError('unsafe-authority', stitchHost, segments.length)
  }
  if (url.origin !== STITCH_EXPRESS_ORIGIN && url.origin !== approved) {
    throw new StitchHostedUrlError('unapproved-origin', stitchHost, segments.length)
  }
  // The API and dashboard aren't hosted checkout. Permit provider-controlled
  // nested checkout routes without opening this guard to back-office routes.
  let section: string
  try { section = decodeURIComponent(segments[0] ?? '').toLowerCase() } catch {
    throw new StitchHostedUrlError('not-checkout-path', stitchHost, segments.length)
  }
  if (!section || /[\\/]/.test(section) ||
    /^(?:api(?:-docs)?|dashboard|developer(?:s)?|settings|login|logout|sign-?in|sign-?up|_next)(?:$|[.;])/.test(section)) {
    throw new StitchHostedUrlError('not-checkout-path', stitchHost, segments.length)
  }
  return url
}
