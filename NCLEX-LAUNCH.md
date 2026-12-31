# NCLEX Prep checkout

The only supported SKU is nurseonyx-prep-12m. No physical product or school license is eligible. The customer must sign in at www.nurseonyx.com/account. Purchase records do not depend on a browser redirect. A full refund reverses only the matching paid entitlement. A partial refund preserves access. Never manually change a review status for payment testing.

## Production checklist

1. The owner confirmed review of the 2,000-item bank on December 31, 2026. After learning.sql, nclex_sales.sql and owner_orders.sql, apply supabase/prep_release.sql for this exact bank only. It records one release in the private audit log. Individual review counts stay separate. Any Revise flag suspends new sales and non-owner access. A new course bundle needs a fresh release after review. Verify the source with scripts/check-nclex.mjs and confirm a licensed learner can open the course.
2. Confirm live Stripe activation, payouts, tax setup and registration. Create a live product with metadata sku=nurseonyx-prep-12m and the confirmed self-study tax code txcd_20060058. Create a one-time USD 4900-cent tax-exclusive price. Do not use the sandbox link.
3. Configure a live Stripe snapshot webhook at https://www.nurseonyx.com/api/store/webhook for checkout.session.completed, checkout.session.async_payment_succeeded and charge.refunded. Configure the signing secret in Vercel.
4. Set the following production-only server variables in the NurseOnyx Vercel project. Do not use the NEXT_PUBLIC prefix or put values in GitHub or chat.
   - NCLEX_STRIPE_KEY — restricted live key for Checkout Session creation and reading, prices, products, Payment Intents, search and charges
   - NCLEX_PRICE_ID — matching live price
   - NCLEX_WEBHOOK_SECRET — endpoint signing secret
   - SUPABASE_SERVICE_ROLE_KEY — existing Supabase server secret (optional dedicated override SUPABASE_STORE_SECRET), kept exclusively on the server to call nox_record_prep
5. Verify webhook delivery and the fulfillment flow in an isolated environment before enabling NCLEX_SALES=enabled in production and redeploying. Run node --test tests/*.mjs. Automated Stripe tests use simulated responses only. Confirm the store enrollment link appears only for NCLEX. Verify enrollment, tax, receipt, course delivery and refund using an authorized purchase. Monitor failed Stripe deliveries.
6. To pause sales, unset NCLEX_SALES and redeploy. Keep webhook credentials and price ID to fulfill existing sessions. Do not rotate prices without reconciling open sessions and older refunds.
