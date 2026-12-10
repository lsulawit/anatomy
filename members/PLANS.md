# Lucky Anatomy membership on Vercel

Use the repository root as the Vercel root and `dist` as the static output. The Node function lives in `api/member.mjs`. Its query parameter selects a route. A bare GET to `/api/member` deliberately returns 404. The Google account modal reads `?route=plans` with the Firebase ID token in the Authorization header. An identity without a D1 record is provisioned there after token verification. A database failure returns an error to the dialog.

## Configuration and rollout

Set FIREBASE_PROJECT_ID and FIREBASE_API_KEY from the same Firebase web app. Verify Firebase Google provider and authorized domains. Set CF_ACCOUNT_ID, D1_DATABASE_ID and D1_API_TOKEN for the selected environment. STORE_OWNER_EMAIL identifies the verified Google account that can administer the shop. Never send credentials in chat or commit them.

Rotate an exposed token in the Cloudflare dashboard. Use an account-scoped D1 edit token, update the sensitive Vercel environment variable, redeploy with approval, verify a write, and revoke the superseded token. If there are signs of unauthorized use, revoke the compromised token immediately.

The six original tables and existing keys remain in place. On first use the backend initializes additive membership tables, indexes and triggers using idempotent DDL. It requires the existing schemas in members/drizzle. Membership identity uses the verified Firebase project and UID, honoring google_links for historic accounts. Trial expiry is calculated once from the recorded join date and the current trial policy. New records use the original Firebase creation time. The default is three days of Pro, followed by indefinite Free access. Paid manual passes use the existing until_ts column. Admin grants are stored separately.

## Preview acceptance

1. Configure an approved Preview environment. Authorize its exact hostname in Firebase. Do not copy production secrets into a public preview.
2. Open the account dialog, use a test Google identity and check the response to the authenticated plans request. Never paste the bearer token into a report.
3. In the D1 dashboard run the following bound lookup using the correct Firebase UID (replace the example value). Record the same joined and trial_end values after sign-out and on another device.

```sql
SELECT m.uid, datetime(m.joined,'unixepoch') AS joined_utc,
       datetime(a.trial_end,'unixepoch') AS trial_end_utc,
       (a.trial_end - m.joined) / 3600.0 AS trial_hours,
       m.until_ts AS paid_until
FROM members AS m JOIN member_access AS a USING(uid)
WHERE m.uid = 'firebase/lucky-anatomy-c12eb/TEST_UID';
```

4. Check the Vercel function logs for member_created and confirm no tokens, names or emails are printed. Verify failure returns an error when testing against unavailable D1.
5. Exercise the login dialog, account, clinical lock, study progress, admin permissions and renewal on Preview. Preserve existing purchase records when inspecting trial expiry. Confirm with the owner before promoting to Production.

## Payments

Configure approved Stripe recurring prices with STRIPE_PRICE_PRO_MONTH, STRIPE_PRICE_PRO_YEAR, STRIPE_PRICE_PREMIUM_MONTH, STRIPE_PRICE_PREMIUM_YEAR and the matching STRIPE_SECRET_KEY. Prices are read from Stripe. Missing prices keep checkout closed. Use test mode in Preview. Test customers, paid invoices, renewals, cancellations, refunds and duplicate submissions before enabling commercial billing. Subscription search is eventually consistent. Active subscriptions are checked against paid invoice periods. Configure the Stripe webhook at `/api/stripe-event` with STRIPE_WEBHOOK_SECRET for checkout.session.completed, checkout.session.expired, checkout.session.async_payment_failed and checkout.session.async_payment_succeeded. Raw-body signatures and conditional state transitions protect the checkout ledger. Refund and dispute flags are checked when deriving access from paid invoice charges. A complete refund ledger is pending.

Real Stripe checkout also requires STRIPE_LIVE_APPROVED=true. Manual order creation requires MANUAL_PAYMENTS_APPROVED=true. Keep both switches unset pending commercial approval. Existing manual order administration is available at /member-orders.html. Stripe portal management requires the merchant's portal configuration.

## Local verification

Run npm run build in the project root and npm test in members. The membership suite uses SQLite, synthetic signed claims and stubbed provider responses. It does not write to the Cloudflare account or charge a card.
