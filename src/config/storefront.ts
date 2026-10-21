/**
 * Public storefront state and closure copy.
 *
 * `closedAtBuild` avoids a flash of open purchase controls on a deploy built
 * with the store closed. The runtime source of truth remains the Netlify
 * environment variable, exposed only as a boolean by `/api/storefront-status`.
 */
export const storefront = {
  closedAtBuild: __STOREFRONT_CLOSED__,
  noticeTitle: 'A short coffee break.',
  noticeHeading: 'Our online store is temporarily paused.',
  noticeBody:
    'Purchasing is paused from 16 to 26 October. You are welcome to browse the full range in the meantime, and normal purchasing will resume thereafter.',
  shortNotice: 'Purchasing is paused from 16 to 26 October.',
} as const
