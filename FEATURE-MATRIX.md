# Feature and verification matrix

| Area | Works locally | Boundaries |
|---|---|---|
| Storefront | Responsive original homepage, category shelves, search, price sort, stock filter, deals, transaction-ranked best sellers, variant detail pages, ratings, three location inventories | 63 seeded SKUs with original labeled package illustrations. Best sellers and reviews populate from real orders. |
| Accounts | Guest session, registration, sign-in/out, recovery key rotation, profile, addresses, wishlist, saved bag, sign-in merge | Recovery needs the customer's saved key. Registered records follow the account across browsers. Anonymous shopping follows its cookie. |
| Order placement | Pickup or delivery, quote review, variant quantities, Plus prices, percent/fixed/paired offers, points, tax, fees, receipts, order history | One coupon per order. One fulfillment location per order. Fixed store tax policy. |
| Inventory | Stock receiving/adjustment by variant and location, movement history, guarded order deductions, cancellation release, return restock | Opening catalog stock is seeded directly. All subsequent movements have a reason and reference. |
| Rewards | Standard points, free expiring Plus membership, renewal, member pricing and transaction ledger | Negative balances can result from a refund after points were spent. |
| Recurring orders | Configurable interval, first date and next date, skip, pause, resume, cancel, due worker, idempotent retry | App must be running to execute jobs. One catch-up order per missed interval sequence. |
| Fulfillment and care | Ready-for-pickup or shipment status, carrier reference, manual collection, customer cancellation, full return, approval/rejection, manual refund reference, verified reviews and support replies | Tracking is maintained by staff. Return approval means goods received and restockable. |
| Staff | First local administrator, roles, category/location/product/variant editing, photo upload, promotions, membership settings, stock, payments, customer search, order and return transitions, review moderation, tickets and audit | Register a user first, then grant a staff role. A variant is its own inventory-bearing catalog record. |
| Reports | Stored order count, manual net collections, unit-ranked products, low stock by location | Zero sales until a payment is recorded. No synthetic chart data. |
| Host and maintenance | Local fonts/art/assets, two precompiled React apps, TypeScript source, MongoDB and Node x64 binaries, offline rebuild, account-aware logical backup/restore, isolated acceptance tests | Native Windows launch, firewall/LAN access and Windows file/locking behavior require confirmation on the target host. |
| External providers | None required | Card acquiring, carrier APIs, real-money electronic refunds, email and SMS are not integrated. No operation represents a provider charge or provider refund. |

## Verification environment

The release audit uses Debian GNU/Linux 13 x86-64 with native Linux Node 16.20.2 and MongoDB Community 7.0.16, matching the Windows runtime versions. It rebuilds both React bundles and backend, runs HTTP acceptance checks against real isolated databases, restarts the HTTP service, restores data to another mongod, and drives shopping and staff fulfillment in Chromium. Browser contexts have independent cookies. During the final audit outbound non-loopback connect/sendto calls are blocked for dynamically linked processes, and the browser driver rejects off-host page requests. This is a process-level offline check; the host network adapter is not physically disconnected.

The included Test-Store.cmd runs the API/database suite with the shipped Windows executables. The external Linux Chromium automation is a development validation tool; no browser is bundled for the Windows host. The package was not run on a native Windows computer, so there is no Windows pass claim.
