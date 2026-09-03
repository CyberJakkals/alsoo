# ALSOO.™

Brand and catalogue website for **ALSOO.™** — functional iced coffee, made for
real life.

Café-style iced coffee in a portable glass flask, in two formats: a
**Pre-Mixed Frozen** flask you defrost, shake and drink, and a **Powder
Add-Water** flask that contains everything including the milk powder, so you
just add cold water and shake. The range pairs coffee with collagen, whey,
plant protein and a classic decaf, across Original Café Latte, Vanilla Latte
and Mocha Latte.

## What's in here

A ten-page site built around the supplied brand photography:

- **Home** — hero, the two formats, a preview of the range, what's inside, the
  three-step "choose your function / flavour / format" band, hospitality, the
  launch list and a contact form
- **Shop** — the full 30-SKU catalogue with a format toggle, function filters
  and four bundles
- **Product pages** — one per function-and-format pairing, with a flavour
  switcher
- **Our Formats**, **Ingredients**, **Process** — the story pages
- **Hospitality & Events** — the trade offer, with its own enquiry form
- **FAQs** — grouped, with structured data for search engines
- **Contact** and **Policies** — shipping and returns, privacy, terms

No prices and no checkout: selling runs through an Ecwid store, and the site is
wired to link to or embed it with a one-line config change. Until then it runs
in pre-launch mode and collects launch-list signups.

## Tech

- [TanStack Start](https://tanstack.com/start) — React 19 SSR
- [TanStack Router](https://tanstack.com/router) — file-based, type-safe routing
- [Vite 7](https://vite.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [lucide-react](https://lucide.dev) for icons
- TypeScript, strict mode
- Netlify — hosting, [Forms](https://docs.netlify.com/forms/setup/) for the
  three forms and the [Image CDN](https://docs.netlify.com/image-cdn/overview/)
  for on-the-fly resizing

## Running locally

Requires Node 20+.

```bash
npm install
npm run dev
```

The site runs at http://localhost:3000.

To exercise the Netlify features — form submissions and the Image CDN — run it
through the Netlify CLI instead, which emulates them locally:

```bash
netlify dev
```

### Other commands

```bash
npm run build    # production build to dist/
```

## Making changes

Most content edits do not need you to touch a component:

| To change | Edit |
|-----------|------|
| Brand name, email, city, social links | `src/config/site.ts` |
| Connect the Ecwid store | `src/config/site.ts` → `store` |
| The range, bundles, accent colours | `src/data/products.ts` |
| FAQs | `src/data/faqs.ts` |
| Shipping, privacy, terms | `src/data/policies.ts` |
| Colours, type scale, buttons | `src/styles.css` |

Adding a page means adding a file to `src/routes/` — the route tree regenerates
itself.

If you add or rename a form field, mirror it in `public/__forms.html`.
Netlify detects forms by scanning static HTML at deploy time and never sees
React output, so a field that is missing from that file is dropped from
submissions.

See [AGENTS.md](./AGENTS.md) for architecture notes and conventions.

## Connecting the store

When the Ecwid store is ready, open `src/config/site.ts`:

```ts
export const store = {
  enabled: true,                      // turns on shop buttons site-wide
  url: 'https://store.alsoo.co.za',   // your public storefront
  ecwidStoreId: '',                   // optional: embeds the catalogue in /shop
}
```

Setting `enabled` and `url` points every shop button at Ecwid. Additionally
setting `ecwidStoreId` renders the live Ecwid catalogue inside `/shop`.

## Form submissions

The three forms — contact, hospitality and launch list — post to Netlify Forms.
Submissions appear under **Forms** in the Netlify dashboard. To get emailed
about them, set up a notification under *Project configuration → Notifications
→ Form submission notifications*.

## A known gap

`decaf-vanilla` packshots are missing: `14_decaf_vanilla.webp` arrived as a
zero-byte file in both format folders of the supplied image archive, so Decaf
Vanilla currently shows the Decaf Original flask. To fix, add the two files at
`public/images/packshots/premixed/decaf-vanilla.webp` and
`public/images/packshots/powder/decaf-vanilla.webp`, then remove
`decaf-vanilla` from the `MISSING_PACKSHOTS` set in `src/data/products.ts`.
