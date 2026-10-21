# ALSOO.™

Brand and shop website for **ALSOO.™** — functional iced coffee, made for real
life.

Café-style iced coffee in a portable plastic flask, in two formats: a
**Pre-Mixed Frozen** flask you defrost, shake and drink, and a **Powder
Add-Water** flask that contains everything including the milk powder, so you
just add cold water and shake. The range pairs coffee with collagen, whey,
plant protein and a classic decaf, across Original Café Latte, Vanilla Latte
and Mocha Latte.

## What's in here

A twelve-page site built around the supplied brand photography:

- **Home** — hero, the two formats, a preview of the range, what's inside, the
  three-step "choose your function / flavour / format" band, hospitality, the
  mailing list and a contact form
- **Shop** — the full 30-SKU catalogue with a format toggle, function filters
  and five bundles, all buyable
- **Product pages** — one per function-and-format pairing, with a flavour
  switcher and an add-to-bag button per flavour
- **Checkout** — bag, delivery address, and payment via Payfast
- **Order confirmation** — polls the order until Payfast confirms it
- **Our Formats**, **Ingredients**, **Process** — the story pages
- **Hospitality & Events** — the trade offer, with its own enquiry form
- **FAQs** — grouped, with structured data for search engines
- **Contact** and **Policies** — shipping and returns, privacy, terms

Selling happens here, on this site. Card details never do: Payfast is off-site,
so the customer pays on Payfast's own page and comes back. Orders live in a
Netlify Database (Postgres, via Drizzle) and are only marked paid by a verified
server-to-server notification, never by the browser's redirect. A paid order is
then pushed to **Bob Go**, so it turns up under Orders in the Bob Go portal with
the delivery address already on it, ready to be fulfilled by hand.

## Tech

- [TanStack Start](https://tanstack.com/start) — React 19 SSR
- [TanStack Router](https://tanstack.com/router) — file-based, type-safe routing
- [Vite 7](https://vite.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [lucide-react](https://lucide.dev) for icons
- TypeScript, strict mode
- [Drizzle ORM](https://orm.drizzle.team) on
  [Netlify Database](https://docs.netlify.com/build/data-and-storage/netlify-db/)
  (managed Postgres) for orders
- [Payfast](https://developers.payfast.co.za) for payments
- [Bob Go](https://www.bobgo.co.za) for shipping and fulfilment
- Netlify — hosting, [Functions](https://docs.netlify.com/build/functions/overview/)
  for the shop API, [Forms](https://docs.netlify.com/forms/setup/) for the
  three enquiry forms and the
  [Image CDN](https://docs.netlify.com/image-cdn/overview/) for on-the-fly
  resizing

## Running locally

Requires Node 20+.

```bash
npm install
npm run dev
```

The site runs at http://localhost:3000.

To exercise the Netlify features — the shop API, the order database, form
submissions and the Image CDN — run it through the Netlify CLI instead, which
emulates them locally:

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
| Brand name, email, city | `src/config/site.ts` |
| The delivery fee | `src/config/site.ts` → `commerce.shipping` |
| Prices, the range, bundles, accent colours | `src/data/products.ts` |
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

## Payments

Payfast is the only gateway. Its credentials are read from environment
variables at request time, and if they are missing the checkout says so plainly
instead of dead-ending at the gateway — a missing variable degrades the site
rather than breaking it.

| Variable | |
|----------|--|
| `PAYFAST_MERCHANT_ID` | required |
| `PAYFAST_MERCHANT_KEY` | required |
| `PAYFAST_PASSPHRASE` | required — the salt passphrase from the Payfast dashboard |
| `PAYFAST_SANDBOX` | optional — `true` to point at Payfast's sandbox |

### Temporarily closing purchasing

Set `STOREFRONT_CLOSED` under *Project configuration → Environment variables*
in Netlify:

| Value | Result |
|-------|--------|
| `true` | Shows the temporary closure notice, disables add-to-bag and checkout controls, and rejects new checkout API requests. |
| `false` (or remove the variable) | Restores normal purchasing. |

The status endpoint reads the variable at request time, so a refresh picks up a
change without requiring source-code edits. Triggering a fresh deploy as well
ensures the very first rendered frame already matches the new state. Existing
paid orders, order confirmations, contact forms and general browsing are not
affected by this switch.

Set the Payfast variables under *Project configuration → Environment
variables* in Netlify. The functions read the credentials per request.

Then point the Payfast ITN URL at this site, under *Settings → Integration* in
the Payfast dashboard:

```
https://alsoo.co.za/api/payments/payfast/notify
```

Prices are edited in `src/data/products.ts`, in cents, and are re-read
server-side for every order. The browser only ever sends SKU codes and
quantities, so a tampered bag cannot change what someone is charged.

## Fulfilment

Orders are shipped by hand from the [Bob Go](https://www.bobgo.co.za) portal.
The site does not book couriers or quote live rates — delivery is the flat fee
in `src/config/site.ts`. What it does do is put the order in front of you: once
Payfast confirms payment, the order is created in Bob Go with the customer,
their address and the line items already filled in, so fulfilling it is picking
a courier and printing a label.

| Variable | |
|----------|--|
| `BOBGO_API_KEY` | required — *Settings → API keys* in the Bob Go portal |
| `BOBGO_CHANNEL_IDENTIFIER` | optional — defaults to `https://alsoo.co.za` |
| `BOBGO_SANDBOX` | optional — `true` to point at Bob Go's sandbox |

Without a key the push is skipped with a warning and **the payment still
completes**. Fulfilment never gets to fail a sale. If a push does fail, the
reason is written to `orders.bobgo_error` and a scheduled function
(`netlify/functions/bobgo-sync.mts`, every 15 minutes) retries every paid order
that has not reached Bob Go yet.

Suburb is a required field at checkout because Bob Go takes it as `local_area`,
and South African couriers rate and route on it.

## Orders

The `orders`, `order_items` and `payment_events` tables are defined in
`db/schema.ts`. After changing the schema:

```bash
npx drizzle-kit generate --name what_changed
```

That writes to `netlify/database/migrations/`, which Netlify applies on deploy.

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
