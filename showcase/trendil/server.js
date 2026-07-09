/**
 * TrendIL — сервер магазина
 *
 *   POST /api/orders            создать заказ (суммы считаются на сервере)
 *   GET  /api/orders/:id        публичные данные заказа (для страницы оплаты)
 *   POST /api/orders/:id/pay    демо-оплата (когда Stripe не подключён)
 *   POST /api/webhook           Stripe webhook (checkout.session.completed)
 *   GET  /api/products          каталог
 *   GET  /api/admin/orders      заказы + прибыль (заголовок x-admin-key)
 *
 * Платежи: со STRIPE_SECRET_KEY заказ уходит в Stripe Checkout (ILS).
 * Без ключа — демо-страница pay.html, полный цикл работает локально.
 * Для израильских процессоров (PayPlus / Grow / Tranzila — карты, Bit,
 * платежи в рассрочку) точка подключения та же: createPaymentLink().
 *
 * Поставщик: после оплаты заказ уходит в CJ Dropshipping API, если задан
 * CJ_ACCESS_TOKEN и у товаров заполнены cjVid. Иначе заказ помечается
 * supplier: 'manual' — в админке есть готовые ссылки на закупку.
 */
require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PRODUCTS } = require('./catalog');

const app = express();
const PORT = process.env.PORT || 4300;
const ADMIN_KEY = process.env.ADMIN_KEY || 'trendil-admin';
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const CJ_ACCESS_TOKEN = process.env.CJ_ACCESS_TOKEN || '';
const stripe = STRIPE_KEY ? require('stripe')(STRIPE_KEY) : null;

const FREE_SHIP = 199, SHIP = 19.9;
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------- orders store ---------- */
function loadOrders() {
  try { return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')); } catch { return []; }
}
function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}
function findOrder(orders, id) {
  return orders.find((o) => o.id === id);
}

function siteOrigin(req) {
  return process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
}

/* ---------- supplier integration (CJ Dropshipping) ---------- */
async function forwardToSupplier(order) {
  const missingVid = order.items.some((it) => !it.cjVid);
  if (!CJ_ACCESS_TOKEN || missingVid) {
    order.supplier = {
      status: 'manual',
      note: !CJ_ACCESS_TOKEN
        ? 'CJ_ACCESS_TOKEN не задан — оформите закупку по ссылкам в админке'
        : 'У части товаров не заполнен cjVid в catalog.js',
      links: order.items.map((it) => ({ product: it.name, buy: it.supplierUrl })),
    };
    return;
  }
  try {
    const res = await fetch('https://developers.cjdropshipping.com/api2.0/v1/shopping/order/createOrderV2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CJ-Access-Token': CJ_ACCESS_TOKEN },
      body: JSON.stringify({
        orderNumber: order.id,
        shippingCountryCode: 'IL',
        shippingProvince: '',
        shippingCity: order.customer.city,
        shippingAddress: order.customer.street,
        shippingCustomerName: order.customer.name,
        shippingPhone: order.customer.phone,
        email: order.customer.email,
        remark: order.customer.notes || '',
        logisticName: 'CJPacket Ordinary',
        fromCountryCode: 'CN',
        products: order.items.map((it) => ({ vid: it.cjVid, quantity: it.qty })),
      }),
    });
    const data = await res.json();
    order.supplier = data && data.result
      ? { status: 'sent', cjOrderId: data.data && data.data.orderId }
      : { status: 'error', note: (data && data.message) || 'CJ API вернул ошибку' };
  } catch (err) {
    order.supplier = { status: 'error', note: err.message };
  }
}

function markPaid(order) {
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  return forwardToSupplier(order);
}

/* ---------- stripe webhook (raw body, before json parser) ---------- */
app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  if (stripe && WEBHOOK_SECRET) {
    try {
      event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], WEBHOOK_SECRET);
    } catch (err) {
      return res.status(400).json({ error: `Webhook verification failed: ${err.message}` });
    }
  } else {
    try { event = JSON.parse(req.body.toString('utf8')); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  }
  if (event.type === 'checkout.session.completed') {
    const orderId = event.data.object.client_reference_id;
    const orders = loadOrders();
    const order = findOrder(orders, orderId);
    if (order && order.status !== 'paid') {
      await markPaid(order);
      saveOrders(orders);
    }
  }
  res.json({ received: true });
});

app.use(express.json());
app.use(express.static(__dirname, { extensions: ['html'] }));

app.get('/api/products', (_req, res) => res.json(PRODUCTS));

app.get('/api/config', (_req, res) => {
  res.json({ stripe: Boolean(stripe), cj: Boolean(CJ_ACCESS_TOKEN), demo: !stripe });
});

/* ---------- create order ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{1,2}[- ]?\d{7}$/;

app.post('/api/orders', async (req, res) => {
  const { customer = {}, items = [] } = req.body || {};
  if (!customer.name || customer.name.trim().length < 2) return res.status(400).json({ error: 'נא להזין שם מלא' });
  if (!PHONE_RE.test(String(customer.phone || '').replace(/\s/g, ''))) return res.status(400).json({ error: 'מספר טלפון לא תקין' });
  if (!EMAIL_RE.test(String(customer.email || ''))) return res.status(400).json({ error: 'כתובת אימייל לא תקינה' });
  if (!customer.city || !customer.street) return res.status(400).json({ error: 'נא להזין כתובת מלאה' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'הסל ריק' });

  // Totals are computed server-side from the catalog — client prices are ignored.
  const lines = [];
  for (const it of items) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
    if (!p) return res.status(400).json({ error: `מוצר לא קיים: ${it.id}` });
    lines.push({
      id: p.id, name: p.name, qty,
      price: p.price, cost: p.cost,
      cjVid: p.supplier.cjVid, supplierUrl: p.supplier.cj,
    });
  }
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = subtotal >= FREE_SHIP ? 0 : SHIP;
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const cost = lines.reduce((s, l) => s + l.cost * l.qty, 0);

  const order = {
    id: 'TR-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    createdAt: new Date().toISOString(),
    status: 'pending',
    customer: {
      name: customer.name.trim(),
      phone: String(customer.phone).trim(),
      email: String(customer.email).trim(),
      city: String(customer.city).trim(),
      street: String(customer.street).trim(),
      notes: String(customer.notes || '').trim().slice(0, 500),
    },
    items: lines,
    subtotal, shipping, total,
    cost: Math.round(cost * 100) / 100,
    profit: Math.round((total - cost - shipping) * 100) / 100,
  };

  const orders = loadOrders();
  orders.push(order);

  if (stripe) {
    try {
      const origin = siteOrigin(req);
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        client_reference_id: order.id,
        customer_email: order.customer.email,
        line_items: lines.map((l) => ({
          price_data: {
            currency: 'ils',
            product_data: { name: l.name },
            unit_amount: Math.round(l.price * 100),
          },
          quantity: l.qty,
        })).concat(shipping > 0 ? [{
          price_data: { currency: 'ils', product_data: { name: 'משלוח' }, unit_amount: Math.round(shipping * 100) },
          quantity: 1,
        }] : []),
        success_url: `${origin}/thankyou.html?order=${order.id}`,
        cancel_url: `${origin}/?canceled=1`,
      });
      order.stripeSession = session.id;
      saveOrders(orders);
      return res.json({ orderId: order.id, payUrl: session.url });
    } catch (err) {
      console.error('Stripe error:', err.message);
      return res.status(502).json({ error: 'שגיאה ביצירת התשלום — נסו שוב' });
    }
  }

  saveOrders(orders);
  res.json({ orderId: order.id, payUrl: `/pay.html?order=${order.id}`, demo: true });
});

/* ---------- public order info (pay / thankyou pages) ---------- */
app.get('/api/orders/:id', (req, res) => {
  const order = findOrder(loadOrders(), req.params.id);
  if (!order) return res.status(404).json({ error: 'הזמנה לא נמצאה' });
  res.json({
    id: order.id, status: order.status,
    items: order.items.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
    subtotal: order.subtotal, shipping: order.shipping, total: order.total,
    name: order.customer.name, city: order.customer.city,
  });
});

/* ---------- demo payment ---------- */
app.post('/api/orders/:id/pay', async (req, res) => {
  if (stripe) return res.status(400).json({ error: 'Stripe פעיל — התשלום מתבצע דרך Stripe Checkout' });
  const orders = loadOrders();
  const order = findOrder(orders, req.params.id);
  if (!order) return res.status(404).json({ error: 'הזמנה לא נמצאה' });
  if (order.status !== 'paid') {
    await markPaid(order);
    saveOrders(orders);
  }
  res.json({ ok: true, redirect: `/thankyou.html?order=${order.id}` });
});

/* ---------- admin ---------- */
app.get('/api/admin/orders', (req, res) => {
  const key = req.headers['x-admin-key'] || req.query.key;
  if (key !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const orders = loadOrders().slice().reverse();
  const paid = orders.filter((o) => o.status === 'paid');
  res.json({
    summary: {
      orders: orders.length,
      paid: paid.length,
      revenue: Math.round(paid.reduce((s, o) => s + o.total, 0) * 100) / 100,
      cost: Math.round(paid.reduce((s, o) => s + o.cost, 0) * 100) / 100,
      profit: Math.round(paid.reduce((s, o) => s + o.profit, 0) * 100) / 100,
    },
    orders,
  });
});

app.listen(PORT, () => {
  console.log(`TrendIL running on http://localhost:${PORT}`);
  console.log(`Payments: ${stripe ? 'STRIPE LIVE (ILS)' : 'DEMO MODE — set STRIPE_SECRET_KEY for real payments'}`);
  console.log(`Supplier: ${CJ_ACCESS_TOKEN ? 'CJ Dropshipping API connected' : 'manual fulfilment (links in admin)'}`);
  console.log(`Admin: http://localhost:${PORT}/admin.html (key: ${ADMIN_KEY})`);
});
