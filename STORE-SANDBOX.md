# NurseOnyx checkout preview

This patch mirrors both Next.js roots in JMoney21/NurseOnyx. The public catalog stays unchanged. The existing Learning portal link leads to /learn. No database migration or purchase grant is included.

The sandbox price is tied to the NurseOnyx sandbox. Use its test key only. Stripe Tax is enabled. A separate hosted test link at https://buy.stripe.com/test_dRmfZh7YIan7fN2eIT3Ru00 previews the payment page without portal sign-in or account linking. It does not test fulfillment.

## Preview setup

1. Apply on a preview branch. Run `node --test tests/store.test.mjs` with Node 22.14+ and build the Next.js project with its usual environment. The included tests use mock responses only.
2. In a preview deployment with the existing Supabase settings, register one test learner without a school seat, administrator role or course access. Copy the account ID displayed in the portal.
3. Set these server variables in the hosting provider's preview settings only. Keep secrets out of source control and chat.

- STORE_TEST_USER_ID — that learner's UUID
- STORE_TEST_ORIGIN — exact stable HTTPS origin of the preview, without trailing slash
- STRIPE_TEST_SECRET_KEY — Stripe sandbox secret beginning with sk_test_

4. Redeploy the preview. Sign in as the test learner. Open Test checkout and cancel, then repeat with Stripe's test payment methods from https://docs.stripe.com/testing. Confirm the $49 USD one-time payment plus applicable tax in the Stripe sandbox and the confirmation at /learn. Verify a different learner sees no button. No learner receives access through this test.
5. Remove the three preview variables and redeploy to disable testing.

## Before accepting real payments

This is sandbox code only. It rejects live keys. Confirm product availability, price, access period, tax settings, refund policy and merchant account. The existing course requires 2,000 approved questions. Before publishing a production checkout implement a server-side readiness check, verified Stripe webhook, durable duplicate-safe order records, course grants and refund reconciliation. Test those flows and check actual course delivery. Never unlock from a redirect alone.

## My account

This update supersedes the previous sandbox patches. Apply the changed files at their original paths. Both Next.js roots are included. Run `node --test tests/*.mjs` from the repository root and check the production build in a preview deployment.

Open /account to register or use the existing learning portal session. The same tab shares the nox-learner session. Display name and optional exam date are stored in Supabase Auth user metadata. They grant no permissions. No SQL migration is needed. The existing nox_learn read action supplies access, reserved seats and saved progress. The course reader rechecks authorization. Only NCLEX Prep is currently integrated. Access is managed by the existing course administrator until verified fulfillment is implemented.

The sandbox account configured above can view test purchases under Purchases. Use a new checkout from /learn after this patch. The anonymous payment link and older transactions have no verified learner ID and will not appear. The Stripe search index may lag. Test payments never grant access.

Leave STORE_HISTORY_READ_KEY unset in previews. For future production order history only, use a server-only restricted Stripe key with read access to payment intents and charges. Only successful USD payments tagged by trusted server code with learner UUID and sku nurseonyx-prep-12m are shown. Up to 100 matching payments and their available Stripe-hosted receipts are displayed, including refunds. This does not enable live checkout. Do not populate these identifiers from browser inputs.

Before launch test email confirmation, reload after changing profile, a reserved seat, an approved learner with progress, preview-only access, sign-out and a second account with no matching receipts. Confirm the navigation on phones and desktop. This patch does not change Stripe or Supabase settings.
