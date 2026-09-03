# AGENTS.md

Project notes for developers and AI agents working on the ALSOO.™ website.

## Project Overview

Brand and catalogue site for **ALSOO.™**, a South African functional iced coffee
brand. Café-style iced coffee in a portable glass flask, sold in two formats:

- **Pre-Mixed Frozen** — defrost, shake, drink.
- **Powder Add-Water** — includes the milk powder, so you add cold water and shake.

Five functions (Coffee + Collagen, Coffee + Whey, Coffee + Collagen II, Coffee +
Plant Protein, Decaf Iced Coffee) × three flavours (Original Café Latte, Vanilla
Latte, Mocha Latte) × two formats = 30 SKUs.

The site is a marketing and catalogue site, **not** a checkout. Selling happens
through an Ecwid store the brand owner is setting up separately; the site is
built to adopt it with a single config change (see [Store modes](#store-modes)).

### Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | TanStack Start (SSR) |
| Routing | TanStack Router v1, file-based |
| Frontend | React 19 |
| Build | Vite 7 |
| Styling | Tailwind CSS 4 (CSS-first `@theme`) + hand-rolled utilities in `styles.css` |
| Icons | lucide-react |
| Forms | Netlify Forms |
| Images | Netlify Image CDN |
| Language | TypeScript 5.9 (strict) |
| Deployment | Netlify |

## Directory Structure

```
├── public
│   ├── __forms.html          # Netlify Forms registry — see "Forms" below. Do not delete.
│   ├── favicon.ico
│   └── images                # 44 supplied brand photographs, WebP
│       ├── packshots/{premixed,powder}/<function>-<flavour>.webp
│       ├── range/            # group + banner shots
│       ├── bundles/          # four bundle shots
│       ├── lifestyle/        # workday, post-workout, hotel, event cooler
│       └── process/          # ingredients flatlay, add-water sequence
├── src
│   ├── components            # Presentational + form components (see below)
│   ├── config
│   │   └── site.ts           # Brand details, contact info, Ecwid store switch
│   ├── data
│   │   ├── products.ts       # Functions, formats, flavours, SKU derivation, bundles
│   │   ├── faqs.ts           # Grouped FAQ content
│   │   └── policies.ts       # Shipping & returns, privacy, terms
│   ├── lib
│   │   ├── forms.ts          # Netlify Forms submit helper + email validation
│   │   ├── image.ts          # Netlify Image CDN url/srcSet builders
│   │   ├── reveal.ts         # IntersectionObserver hook for scroll reveals
│   │   └── seo.ts            # Meta tag builder
│   ├── routes                # File-based routes
│   ├── router.tsx
│   └── styles.css            # Theme tokens + utility layer
├── netlify.toml
└── vite.config.ts
```

### Routes

| Path | File | Purpose |
|------|------|---------|
| `/` | `routes/index.tsx` | Home: hero, formats, range preview, ingredients, 3-step, hospitality, launch list, contact |
| `/shop` | `routes/shop/index.tsx` | Full catalogue. `?format=premixed\|powder` toggle, function filter, bundles |
| `/shop/$slug` | `routes/shop/$slug.tsx` | Product detail, slug is `<function>-<format>`, flavour switcher |
| `/formats` | `routes/formats.tsx` | The two formats compared |
| `/ingredients` | `routes/ingredients.tsx` | What is inside and why |
| `/process` | `routes/process.tsx` | How it is made and how to make it |
| `/hospitality` | `routes/hospitality.tsx` | Trade offer + enquiry form |
| `/faqs` | `routes/faqs.tsx` | Grouped FAQs + `FAQPage` JSON-LD |
| `/contact` | `routes/contact.tsx` | Contact form + direct details |
| `/policies/$slug` | `routes/policies/$slug.tsx` | `shipping-and-returns`, `privacy`, `terms` |

`src/routeTree.gen.ts` is **generated** by the TanStack Start Vite plugin from
`src/routes/` and is git-ignored. Never hand-edit it — add or remove a file in
`src/routes/` and it regenerates. A stale route file left behind will break the
build even if nothing links to it.

## Key Concepts

### Products are derived, not enumerated

`src/data/products.ts` holds five `productFunctions` and two `formats`. The 30
SKUs are produced by `productFunctions.flatMap(...)` over formats, so a new
function or flavour is a single edit. Slugs are `<functionId>-<formatId>`.

Each function carries an `accent` token that drives its colour across the site
(collagen = peach, whey = navy, collagen II = teal, plant protein = olive,
decaf = lavender), matching the neck tab on the physical flask.

`packshot(functionId, formatId, flavourId)` resolves an image path. **Note:**
`decaf-vanilla` fell back to the decaf original packshot because
`14_decaf_vanilla.webp` arrived as a zero-byte file in both format folders of
the supplied archive. Drop the two real files in at
`public/images/packshots/{premixed,powder}/decaf-vanilla.webp` and remove
`decaf-vanilla` from the `MISSING_PACKSHOTS` set to resolve it.

### Store modes

`src/config/site.ts` exports a `store` object that puts the site in one of three
states without touching any component:

1. **Pre-launch (current)** — `enabled: false`. Product pages invite visitors
   onto the launch list instead of linking to a checkout.
2. **Linked store** — set `enabled: true` and `url` to the public Ecwid
   storefront. Every shop button on the site deep-links there via `storeLink()`.
3. **Embedded store** — additionally set `ecwidStoreId`. `/shop` then mounts the
   live Ecwid catalogue (`components/EcwidStore.tsx`) above the built-in one.

No prices are published anywhere on the site — the brand has not set them yet,
and Ecwid will be the source of truth for pricing when it goes live. Do not
invent prices.

### Forms

Three Netlify Forms: `contact`, `hospitality`, `launch-list`.

Netlify registers forms by scanning **static** HTML at deploy time and never
sees React output, so every form is mirrored field-for-field in
`public/__forms.html`. Two rules follow from this:

1. Adding a field to a form component means adding it to `public/__forms.html`
   too, or Netlify silently drops it from submissions.
2. Submissions POST to `/__forms.html` (see `lib/forms.ts`), **not** `/`. A POST
   to `/` is swallowed by the TanStack Start SSR handler, which returns a
   cheerful 200 while the submission goes nowhere.

The Netlify Forms feature was activated for this site via the
`netlify-forms` skill's `scripts/enable.cjs`.

### Images

All 44 supplied photographs are used. They are large (packshots 1254², banners
1672×941), so `lib/image.ts` routes them through `/.netlify/images` to resize
and re-encode at the edge, with `imgSet()` emitting 1×/2× `srcSet`. The helper
returns raw paths in dev, because the transform endpoint only exists on
Netlify.

## Conventions

### Styling

Tailwind 4 with tokens declared in `@theme` at the top of `styles.css`. Prefer
the project's own utility classes over rebuilding them inline:

- `u-display`, `u-d1`–`u-d4` — the Archivo display scale
- `u-label`, `u-label-tight` — letterspaced uppercase micro-labels
- `u-lede`, `u-wordmark`
- `shell`, `shell-narrow` — page gutters; `section`, `section-tight`, `rule`
- `btn`, `btn-ghost`, `btn-light`, `btn-sm`
- `link-draw` — the underline-on-hover link treatment
- `field`, `field-error` — form inputs
- `enter`, `enter-fade` — above-the-fold entrance (no observer)

Colour tokens: `cream`, `paper`, `sand`, `sand-deep`, `mist`, `ink`, `ink-soft`,
`ink-faint`, `line`, plus the five accents.

Type: **Archivo** (variable width + weight) for display, matching the flask
logotype; **Karla** for body copy.

### Motion

`Reveal` wraps content that should animate in on scroll (`variant="image"` for
a slower, scale-down entrance on large imagery). Above-the-fold content uses
the `enter` / `enter-fade` classes instead so nothing waits on an observer.
All motion is behind `prefers-reduced-motion`.

### Links

TanStack Router types `to` against the generated route tree. That is what you
want for hand-written links. For links built by mapping over a data array of
mixed destinations, use `components/NavLink.tsx`, which keeps the single
necessary cast in one place. For a dynamic route prefer the typed form:
`<Link to="/policies/$slug" params={{ slug }} />`.

### Copy tone

Warm, premium, modern, lightly playful. Plain language, short sentences, no
clinical wellness jargon and no unsupported health claims. Policies and FAQs
are written to be understood on one read. The footer carries
"Not intended to diagnose, treat or cure anything. It is coffee." — keep that
spirit.

### TypeScript

Strict mode, `@/*` aliases `src/*`, type-only imports use the `type` keyword.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

For Netlify feature emulation (Image CDN, Forms) use `netlify dev` instead of
`npm run dev`.

## Non-obvious decisions

- **No cart or checkout.** Deliberate — Ecwid handles selling. Adding a cart
  here would create two competing sources of truth for stock and pricing.
- **No prices in the repo.** Also deliberate; see [Store modes](#store-modes).
- **Public phone number omitted.** The brand asked to publish the email and
  city only, so `config/site.ts` has no phone field.
- **`policies.ts` is data, not markdown.** Only three documents, all needing the
  same layout, so a typed structure beat pulling in a content pipeline.
- **`public/__forms.html` looks redundant but is load-bearing.** See
  [Forms](#forms).
