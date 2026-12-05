# Black Elite Auctions preview

Use an isolated Pages preview and D1 database. The Pages `DB` binding and the
settlement Worker's `DB` binding must point to that same test database. Keep
`AUCTIONS_ENABLED` unset until both are configured.

## Database and preview environment

For an empty preview, apply these files in order:

1. `database/schema.sql`
2. `database/migration-vip-auth.sql`
3. `database/migration-vip-rewards.sql`
4. `migrations/black-elite-auctions-preview.sql`
5. `migrations/black-elite-auctions-completion.sql`
6. `migrations/black-elite-auctions-proxy-notifications.sql`
7. `migrations/black-elite-auctions-manual-items.sql`
8. `migrations/black-elite-auctions-photos.sql`

On a preview with existing auction tables, apply only the remaining
auction migrations in order. Older auctions that already reserve a catalog
SKU continue to use that inventory. Prototype auctions created before stock
reservations cannot take new bids. New auctions can be created from manually
entered items, each identified by a unique physical inventory tag.

Set the following on the preview deployment:

| Setting | Value |
| --- | --- |
| `DB` | Dedicated preview D1 database binding |
| `AUCTIONS_ENABLED` | `true` |
| `AUCTION_PREVIEW` | `true` |
| `AUCTION_PREVIEW_HOST` | Exact stable Pages preview hostname, without scheme or path |
| `VIP_AUTH_ENABLED` | `true` for OTP login |
| `VIP_OTP_SECRET`, `RESEND_API_KEY`, `VIP_EMAIL_FROM` | Preview OTP credentials and a verified sender |
| `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Preview-only admin credentials |

Sign in as a test customer before assigning that identity to the active
`elite` tier in preview D1. Use separate test customers to verify anonymity,
notifications, and outbid behavior. Use the existing admin sign-in before
opening `/admin/auctions.html`. Use **New auction** to enter the item, set
pricing, schedule bidding in Philippine time, and review the draft. Publish
from **Manage auctions** to reserve the tagged unit. Reuse its reference if
you relist an unsold item. Manual auction items never appear in the storefront
catalog. Add a JPG, PNG, or WebP in the Item step, or add or replace a photo
from a saved draft. Published photos are available to active Black Elite members.

## Automatic settlement

Deploy `workers/auction-settlement.js` as a separate Worker with a Cron Trigger
of `* * * * *`, the isolated `DB` binding, and `AUCTIONS_ENABLED=true`. The
Worker has no public HTTP handler. Repeated invocations are safe. Pages also
processes due auctions when an authorized member or admin loads the auction
dashboard.

Settlement awards the item if the reserve is met and opens a 24-hour payment
window. Notifications appear in the auction dashboard. The winner uses the
existing DONEDEAL support channel to arrange payment. An admin records receipt
before the deadline. Unsold and unpaid items return to available stock.

## Automated checks

From the repository root, run with Node.js 22 or newer and Python 3:

```sh
npm install --prefix ../auction-test-deps miniflare@4.20251125.0 esbuild@0.25.12
AUCTION_TEST_DEPS=../auction-test-deps node tests/black-elite-auctions.mjs
```

The tests use a disposable local Cloudflare D1 database. They cover access,
data disclosure, origin checks, migration of existing bids, proxy bidding,
stock reservation, checkout contention, round closure, and payment expiry.
