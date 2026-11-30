# AirFryer.eu

Next.js 16 store for air fryers in Bulgaria, with Stripe card payments and Econt cash-on-delivery.

```bash
cp .env.example .env.local   # fill in Stripe + Econt keys
npm run dev
```

## Payments & delivery

| Flow | Files |
| --- | --- |
| Card (Stripe Checkout) | `app/api/checkout/route.ts` → `app/success/page.tsx` |
| Stripe webhook | `app/api/webhooks/stripe/route.ts` |
| Econt delivery form + COD order → "Достави с Еконт" shop panel | `app/checkout/page.tsx` → `app/api/econt/order/route.ts`, `lib/econt.ts` |

Cash-on-delivery orders show up in the shop panel at delivery.econt.com (Моите магазини → the shop), where the waybill is created.

Both API routes re-price the cart from `lib/products.ts` on the server — the browser only sends product ids and quantities.

Local webhook testing:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Changing environment variables in Vercel only takes effect after a new deployment (push to `main` or Redeploy).
