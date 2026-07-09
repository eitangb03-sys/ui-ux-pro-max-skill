/**
 * Fleetline — application server
 *
 * Serves the marketing site and provides:
 *   POST /api/checkout  -> Stripe Checkout Session (Growth plan, 14-day trial)
 *   POST /api/signup    -> free-tier signups (data/signups.jsonl)
 *   POST /api/contact   -> sales leads (data/leads.jsonl)
 *   POST /api/webhook   -> Stripe webhook (subscription lifecycle)
 *   GET  /api/config    -> tells the frontend whether Stripe is live
 *
 * Runs in DEMO MODE when STRIPE_SECRET_KEY is unset: checkout skips Stripe
 * and lands on /success.html?demo=1 so the whole flow is testable locally.
 */
require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4242;

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
// Optional: a pre-created recurring Price ID (price_...). Without it, the
// session is created with inline price_data at $499/month.
const GROWTH_PRICE_ID = process.env.STRIPE_PRICE_GROWTH || '';
const stripe = STRIPE_KEY ? require('stripe')(STRIPE_KEY) : null;

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

function appendRecord(file, record) {
  const line = JSON.stringify({ ...record, at: new Date().toISOString() }) + '\n';
  fs.appendFileSync(path.join(DATA_DIR, file), line);
}

function siteOrigin(req) {
  return process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Stripe webhooks need the raw body for signature verification,
   so this route is registered before express.json(). */
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  if (stripe && WEBHOOK_SECRET) {
    try {
      event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], WEBHOOK_SECRET);
    } catch (err) {
      return res.status(400).json({ error: `Webhook signature verification failed: ${err.message}` });
    }
  } else {
    try {
      event = JSON.parse(req.body.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object;
      appendRecord('subscriptions.jsonl', {
        type: 'checkout_completed',
        session: s.id,
        customer: s.customer,
        email: s.customer_details && s.customer_details.email,
        subscription: s.subscription,
      });
      break;
    }
    case 'customer.subscription.deleted':
    case 'customer.subscription.updated':
    case 'invoice.payment_failed':
      appendRecord('subscriptions.jsonl', { type: event.type, object: event.data.object.id });
      break;
    default:
      break;
  }
  res.json({ received: true });
});

app.use(express.json());
app.use(express.static(__dirname, { extensions: ['html'] }));

app.get('/api/config', (_req, res) => {
  res.json({ stripe: Boolean(stripe), demo: !stripe });
});

app.post('/api/checkout', async (req, res) => {
  const plan = (req.body && req.body.plan) || '';
  if (plan !== 'growth') {
    return res.status(400).json({ error: 'Unknown plan' });
  }

  if (!stripe) {
    // Demo mode: exercise the full flow without a Stripe account.
    appendRecord('subscriptions.jsonl', { type: 'demo_checkout', plan });
    return res.json({ url: '/success.html?demo=1', demo: true });
  }

  try {
    const origin = siteOrigin(req);
    const lineItem = GROWTH_PRICE_ID
      ? { price: GROWTH_PRICE_ID, quantity: 1 }
      : {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Fleetline Growth',
              description: 'Up to 100 agents · guardrails as code · cost attribution · 90-day trace retention',
            },
            unit_amount: 49900,
            recurring: { interval: 'month' },
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [lineItem],
      subscription_data: { trial_period_days: 14 },
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel.html`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err.message);
    res.status(502).json({ error: 'Could not start checkout — please try again.' });
  }
});

app.post('/api/signup', (req, res) => {
  const email = ((req.body && req.body.email) || '').trim();
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }
  appendRecord('signups.jsonl', { email, plan: 'starter' });
  res.json({ ok: true });
});

app.post('/api/contact', (req, res) => {
  const { name = '', email = '', company = '', message = '' } = req.body || {};
  if (!name.trim()) return res.status(400).json({ error: 'Please enter your name' });
  if (!EMAIL_RE.test(email.trim())) return res.status(400).json({ error: 'Enter a valid email address' });
  appendRecord('leads.jsonl', {
    name: name.trim(),
    email: email.trim(),
    company: company.trim().slice(0, 200),
    message: message.trim().slice(0, 2000),
  });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Fleetline running on http://localhost:${PORT}`);
  console.log(stripe ? 'Stripe: LIVE (checkout enabled)' : 'Stripe: DEMO MODE (set STRIPE_SECRET_KEY to enable real payments)');
});
