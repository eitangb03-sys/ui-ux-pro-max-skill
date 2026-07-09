# Fleetline — SaaS site with working Stripe checkout

Marketing site + minimal application server. Works out of the box in **demo
mode** (full checkout flow without real payments); connect Stripe with two
environment variables to take real money.

## Run locally

```bash
npm install
npm start          # http://localhost:4242
```

Without Stripe keys the server runs in demo mode: the Growth "Start 14-day
trial" button goes through `/api/checkout` and lands on the success page with
a demo banner. Signups and sales leads are stored in `data/*.jsonl`.

## Connect Stripe (real payments)

1. Create a Stripe account and grab your secret key: <https://dashboard.stripe.com/apikeys>
2. `cp .env.example .env` and set `STRIPE_SECRET_KEY=sk_test_...`
3. Restart. Checkout now creates a real Stripe Checkout Session:
   subscription of **$499/month with a 14-day trial**, promotion codes enabled.
4. (Optional) Create a Product/Price in the dashboard and set
   `STRIPE_PRICE_GROWTH=price_...` to control pricing from Stripe instead of code.

### Payment methods (cards, Apple Pay, Google Pay, Link)

Stripe Checkout automatically offers every payment method enabled for your
account — configure them once at
<https://dashboard.stripe.com/settings/payment_methods>. Apple Pay / Google Pay
appear automatically on eligible devices over HTTPS; no code changes needed.

### Webhooks (subscription lifecycle)

```bash
stripe listen --forward-to localhost:4242/api/webhook
```

Set the printed signing secret as `STRIPE_WEBHOOK_SECRET`. Handled events
(`checkout.session.completed`, `customer.subscription.*`,
`invoice.payment_failed`) are appended to `data/subscriptions.jsonl`.

## Endpoints

| Route | Purpose |
|---|---|
| `POST /api/checkout` | Create Stripe Checkout Session (demo URL when no key) |
| `POST /api/signup` | Free-tier signup → `data/signups.jsonl` |
| `POST /api/contact` | Sales lead → `data/leads.jsonl` |
| `POST /api/webhook` | Stripe webhook receiver |
| `GET /api/config` | `{ stripe: bool, demo: bool }` |

Go-live checklist: swap `sk_test_` for `sk_live_`, set `APP_URL=https://yourdomain.com`,
add a production webhook endpoint in the dashboard, serve over HTTPS.
