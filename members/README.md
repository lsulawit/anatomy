# Lucky Anatomy • Members
Cloudflare Worker + D1 with a private Sites owner console. Node 24: npm run build && npm test. For a loopback preview, run node scripts/preview.mjs (DEMO_ROLE=owner enables the local owner fixture). GitHub Pages serves only the separate atlas.
## Deployment
Use Sites Worker hosting, bind DB, apply both SQL migrations in order, set STORE_OWNER_EMAIL to the verified Sites owner's email, and deploy dist/server/index.js. Trust native identity headers only behind the Sites identity gateway; do not expose an origin accepting client-supplied identity headers. Google sign-in uses Firebase Authentication. See Google-Setup.pdf. Merchant prices, payment instructions and refund terms are set by the store owner. No live payment gateway is configured.
