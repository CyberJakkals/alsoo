# ALSOO. — Stitch Express setup for Netlify

Use this source with the existing Netlify Git build and Netlify Database.
This release adds one forward-only migration for checkout attempts. Keep both
existing migrations unchanged. No Netlify Forms or form notification changes are needed.

## 1. Register the two URLs in Stitch Express

Verify your Netlify site's primary URL first. For the apex domain, use these
exact paths (no trailing slash). If the primary is `www.alsoo.co.za`, use that
origin consistently instead. On a test site use that site's own origin.

| Purpose | Production URL |
| --- | --- |
| Return URL | `https://alsoo.co.za/payment-return` |
| Webhook for `payment.paid` | `https://alsoo.co.za/api/payments/stitch/webhook` |

In Stitch Express → **Settings → Developers**, use the controls or Express API
documentation for redirect URLs and webhooks. To register by API, mint a
short-lived token at `POST https://express.stitch.money/api/v1/token` with the
Express client ID and secret (scope `client_paymentrequest`). Using the bearer
token, send `{"redirectUrl":"<return URL>"}` to `POST /api/v1/redirect-urls` and
`{"url":"<webhook URL>"}` to `POST /api/v1/webhook`. Store the webhook response's
`data.secret` value securely; Express only shows it at registration. Do not put
credentials or registration responses in the repository.

The hosted handoff passes the registered callback in `redirect_url`. Verify
on a real Express **test-mode** checkout that successful payment and closing the
checkout return as expected for your account. Even if the customer closes the
tab or the redirect is missed, the webhook can still confirm the order.

## 2. Add the Function environment variables

In **Netlify → Project configuration → Environment variables**, use the
**Functions** scope where available. Scope live values to **Production**;
use separate test values for a test site or preview. Redeploy after setting
or changing variables. Keep live secrets out of previews and local tooling.

| Variable | What to set |
| --- | --- |
| `STITCH_MODE` | `test` for testing. Set `live` explicitly when ready; live checkout is restricted to Netlify's production context. |
| `STITCH_CLIENT_ID` | Express client ID for the selected mode. Test IDs start with `test-`. |
| `STITCH_CLIENT_SECRET` | Matching Express client secret. Treat this as secret. |
| `STITCH_WEBHOOK_SECRET` | The `whsec_…` signing secret from registering the corresponding webhook. Treat this as secret. |
| `STITCH_SITE_URL` | The exact HTTPS origin only, e.g. `https://alsoo.co.za`. Set this explicitly on previews/test sites; production otherwise uses Netlify's primary `URL`. |
| `STITCH_CHECKOUT_ORIGIN` | Leave unset normally. Only if Stitch gives you a checkout link on another verified `*.stitch.money` hostname, put its HTTPS origin here, without a path. This is the provider's host, not the ALSOO return URL. |

Keep your existing Bob Go values if you use automatic fulfilment. Without a
Bob Go key, payment still confirms normally and you can fulfil manually.
Stitch **test** orders never go to Bob Go, even after live is turned on.

## 3. Test before opening live checkout

1. Deploy to a separate test site or isolated Netlify deploy context and DB.
   Select test mode and confirm the checkout shows “test mode”. On a public
   store do not expose test checkout to real customers.
2. Run a successful test using [Stitch Express’s test-payment guide](https://support.express.stitch.money/hc/en-us/articles/52813974171153-Completing-a-test-card-payment-in-an-Express-API-integration).
   Check the amount against the bag **including R120 delivery**, the browser
   return, the paid order in Netlify Database, and the delivery result for
   `payment.paid`. An unpaid/abandoned link must not show **Paid**.
3. Revisit checkout before paying: the same basket/address should open the
   same link. The customer can reuse it for 30 minutes. Edits to the basket
   or delivery details do not overwrite an order attached to an open link.
   If the original link expires, the next attempt clears it and the next
   click can start a new one. No API key or secret is sent to the browser.
4. Verify no test order appears in Bob Go. Use manual fulfilment if not
   connecting Bob Go. If you do connect it, verify a first real, authorised
   customer order appears only once, with the correct delivery details.
5. For the cutover, set the Production variables to the live credentials and
   live signing secret, confirm the approved production URL and webhook,
   deploy, then reopen checkout if it was paused.

**Old PayFast orders.** No new checkout uses PayFast. The legacy ITN remains
available at `/api/payments/payfast/notify` only for orders already assigned
to PayFast. Keep its old credentials configured until outstanding payments
have been reconciled, then remove them. Do not change the existing order
records or delete prior migrations.

**Order emails.** The checkout looks up payment status on the site. This
integration does not send a separate ALSOO order-confirmation email. It does
not change any existing notification for the three Netlify enquiry forms or
any customer receipt setting in Stitch.
