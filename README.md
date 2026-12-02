# Summit Provisions
An independent, self-hosted nutrition shop with a customer storefront and a separate staff console. All prices use USD. All normal operations run on the private host, including account recovery, recurring orders, checkout and manual settlement.

## Windows quick start
1. Extract the entire ZIP to a short, writable path such as C:\Summit. Open the extracted folder containing Start-Store.cmd. Keep runtime, public, node_modules and build beside the command files. A modern x64 processor with AVX is required by MongoDB 7.
2. Double-click **Start-Store.cmd**. Leave its console open. On first launch a single-node replica set initializes in data\db, seeds the catalog and creates data\setup-key.txt. Allow a minute for the first election. Open http://127.0.0.1:5180 in a browser.
3. On the host, open http://127.0.0.1:5180/staff and choose **First admin setup**. Enter the setup key from the text file, your email and a password of at least 10 characters. Save the displayed recovery key privately. Sign in. A unique database record prevents a second first-admin claim. There are no default accounts.
4. Register additional users at **Account → Register**. An administrator can change a registered user's role in **Staff → users → Edit**. Keep customer and staff sessions in separate browser profiles for a walkthrough.
5. Run **Stop-Store.cmd** and allow the launcher to exit before moving files or switching modes. To serve other devices use **Start-LAN.cmd**. From another device open http://SERVER-IP:5180, using the host's private IPv4 address from ipconfig. Allow inbound TCP 5180 on the Windows Private firewall profile if necessary. MongoDB binds only to loopback. HTTP carries credentials and recovery keys over the LAN. Use a trusted segment or configure a TLS reverse proxy before exposing it to other networks. Restrict filesystem and local OS logon access to trusted operators; local processes can access the loopback database.
6. Disconnect internet access at any point. The host and client devices still need a working local network for LAN access. There is no package-install step. Running Rebuild.cmd invokes the bundled Node/TypeScript/webpack directly.

## First order and fulfillment
Select **North Market**, browse Protein, open a product, select its variant and add it to your bag. The first vanilla whey SKU SP-1010 starts with one unit here and seven at River District. Switch stores to see other quantities. Sign in to merge the guest bag. Under Account, enroll in Summit Plus for free. For a paired discount select River District, add two of the same SKU, open Bag, enter PAIR and review the total. Confirm to create the order. Account shows a receipt and its fulfillment history. Guest receipts remain accessible within the guest session and transfer at sign-in.

In the staff console choose **orders**, expand the receipt and select **prepare**. For pickup choose **Mark ready for pickup**. For delivery enter the carrier/reference and choose **Mark shipped**. After collecting the amount manually, choose **Record payment and complete**. Customers may cancel placed orders. For a completed order the customer may request a full return. Staff may reject with a reason or accept goods after inspection, restock them, issue the actual refund outside the application, then record its reference. The payments list distinguishes a manual collection from a recorded refund.

## Retail rules
* Seven categories, 21 families, 63 distinct flavor/formula variants and three independent locations. Each SKU carries its own price, package size, photo and stock. Search matches product, category or size. Best sellers derive from completed orders. Featured deals identify the curated shelf and list available coupon codes.
* Prices are integer cents. Plus initially gives 8% off each unit, rounded down. Enrollment is free for 365 days and renewal opens in the last 30 days. Early renewals extend the existing term. Admin changes affect new quotes and future enrollments.
* Exactly one coupon per order, reusable across orders, applied after Plus pricing. FIELD10 deducts 10%; TRAIL5 deducts 500 cents capped by the merchandise balance; PAIR deducts half one member-priced unit (rounded down) per pair of identical SKUs. No cross-SKU pairing. UTC start/end dates are inclusive. Minimum spend is evaluated after membership savings. Staff may disable or edit promotions.
* One point offsets one cent. Redemption cannot exceed available points or remaining merchandise. Tax is a fixed demonstration rate of 6% of discounted merchandise after redemption, rounded to the nearest cent. Delivery is $5.95 below $60 net merchandise and free above or at $60. Pickup is free. Fees are untaxed. Tax and delivery rules live in src/pricing/quote.ts.
* Customer reviews the exact stored quote before commitment. The server recalculates and checks its digest. A changed quote requires a new review. Quantities are deducted only at order placement, from the chosen location for pickup or delivery. Checkout and fulfillment actions use MongoDB transactions, unique owner/request keys and guarded state transitions.
* Registered shoppers earn one point per whole net merchandise dollar on completion. Cancellation releases stock and restores spent points. Accepted full returns restore stock and redeemed points and reverse earned points. If previously earned points have already been spent, the balance may become negative. Refunds cover the actual full receipt total including fees and tax; discounts never increase the refund. No partial returns. Cash collection and cash refunds require confirmation by staff.
* Recurring orders use one 7–90 day interval, start one interval after enrollment, and use current prices without coupons or redemption. Every minute the worker checks due schedules. A missed run creates at most one catch-up order and starts a fresh interval. Stock failures defer one hour. A unique subscription/period key and atomic schedule advancement prevent duplicates. Skip advances by an interval; resume starts a fresh interval. Recurring orders are payable on delivery or pickup.
* Sessions last 30 days, with HttpOnly SameSite=Strict cookies. Passwords use salted scrypt. Offline self-service password recovery uses the issued high-entropy recovery key and rotates it. Recovery invalidates existing sessions. Admin bootstrap requires the host loopback address and the local setup secret.

## Architecture & layout
| Path | Responsibility |
|---|---|
| web/shop | Customer entry, collection browsing, bag/quote and account |
| web/staff | Staff entry, order workflows, records and reporting |
| web/shared | API client, money formatting and authentication forms |
| src/identity, src/catalog | Accounts, sessions, guest merge, catalog and seed |
| src/pricing, src/checkout | Server quote calculation and idempotent transactions |
| src/inventory, src/fulfillment, src/returns, src/payments | Stock movements, fulfillment transitions, reversals and manual settlement |
| src/loyalty, src/subscriptions | Point ledger, membership and renewal worker |
| src/reporting | Staff role checks, catalog operations, lookup, reports, audit |
| src/server.ts, src/core.ts | Small HTTP bootstrap and shared database/route helpers |
| runtime, node_modules | Native x64 Windows Node, npm, mongod, application-local Visual C++ DLLs and populated JS dependencies |
| public, build | Bundled browser applications, local artwork/font and compiled TypeScript |
| scripts | Offline rebuild, launch, tests and logical backup/restore |
| data | Created on first start. Database files, setup secret, MongoDB log and launcher lock |

The customer and staff apps have independent entry bundles. One Express process serves them and runs the renewal timer. A separate mongod provides transaction and snapshot support. Client cookies identify server-side sessions. All cart, stock, pricing, promotion, reward, subscription and transaction records live in MongoDB. Backups include uploaded product photos, stored as image data in the catalog.

## Backup, restore, rebuild & tests
Open **Command Prompt** in the project folder. With the store running, use a fresh output filename each time:
```bat
Backup-Store.cmd "D:\Backups\summit-001.json"
Restore-Store.cmd "D:\Backups\summit-001.json" summit_restored
```
Create the destination folder first. The backup captures application records in one snapshot, including account credentials, session secrets in hashed form, orders and indexes. Keep it private. Avoid changing the database schema while backing up. Restore refuses a nonempty target. It creates index definitions and then writes documents transactionally. To serve the restored data, stop the store, then from the same Command Prompt:
```bat
set STORE_DB=summit_restored
Start-Store.cmd
```
Backups are logical, intended for stores whose data fits host memory. The restore command never overwrites the live database. After a failed restore, use a fresh destination name. To move the whole deployment, stop it cleanly and move the entire folder including data.

**Rebuild.cmd** rebuilds the backend and both browser bundles using the included packages; no npm install. **Test-Store.cmd** launches isolated temporary databases and HTTP processes on dynamically assigned loopback ports. It registers test accounts, checks permission denial, races two orders, completes both fulfillment modes, reverses an order, exercises recurring orders, restarts the web process, and restores a snapshot into a separate mongod. It leaves the live store alone. Failed tests print their diagnostics directory. Allow enough disk space for two temporary MongoDB databases.

Configuration in Command Prompt: set PORT to change the HTTP port (default 5180), MONGO_PORT to change the launcher database port (default 27419), STORE_DB to choose an application database (default summit). Choose the database port before first start; the replica-set member address is persisted by MongoDB. Backup scripts on a custom port also need MONGO_URI set to mongodb://127.0.0.1:YOURPORT/?replicaSet=summit. Staff settings control membership terms; product prices and promo values use cents except percentage fields.
 
## Troubleshooting
* Open the localhost address with **http**, wait for initialization, and check the launcher and data\mongo.log. Extract into a writable folder outside Program Files. Keep paths short. A live server must retain its console.
* If a crash leaves data\running.lock, check Task Manager for this folder's node.exe and mongod.exe first. Remove the stale lock only after both have exited. Keep a backup. Use Stop-Store.cmd for normal shutdown.
* If Windows reports a missing Microsoft runtime, the matching runtime\mongo\bin DLLs and original offline runtime\mongo\vc_redist.x64.exe are included. The redistributable installer is a fallback. Never run install_tools.bat inside the upstream Node distribution for this project.
* A 409 during checkout usually indicates insufficient stock or a changed quote. Update the bag and review again. The chosen fulfillment location determines the available quantity.
* Support can reply to tickets, moderate reviews and look up customers. Fulfillment handles inventory, orders, returns, recorded payments and reports. Catalog staff maintain assortment, categories, locations and offers. Administrators additionally manage membership, roles and audit records. Unavailable controls are omitted or permission checked server-side.

See FEATURE-MATRIX.md and THIRD-PARTY.md for scope, test conditions and notices.
