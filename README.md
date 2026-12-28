# Applied Compounds — complete standalone website

This is the full Applied Compounds project, including source code, all local images and fonts, and the catalog. It is not a patch for another website. Use a separate Applied Compounds repository or an empty branch/project folder.

## Latest design update

The storefront now uses solid cobalt, white, and warm-gray surfaces instead of glass effects. The homepage includes a new Applied Compounds collection image, compound finder, functional category browsing, documentation imagery, the $200 / $350 / $500 rewards, collection previews, and shipping/account support. Additional product and packaging images are concepts, not certificates or claims about actual fulfillment packaging. All imagery is local, optimized WebP; supporting images load lazily.

The cart retains its original narrow width, adds space before Order details, keeps total and checkout visible, and shows an open coupon field with an Apply button. The hero now says “Built for research.” The full admin workspace and optional shipping protection are retained. The earlier admin/protection ZIP is a separate checkpoint; use this complete project for the latest design.

## Preview locally

Install Node.js 20.9 or newer (Node 22 or 24 LTS is suitable), then open a terminal inside this folder:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3002. To preview the exported build instead:

```sh
npm run build
npm run preview
```

Stop the development server first if it already uses port 3002. `npm run build` creates the entire static website in `out/`. On a static hosting service, publish that directory and enable directory index pages. Include the whole directory, including `_next` and `.txt` route assets. Use `npm install` as the install command; a lockfile will be created with your installation.

## Put it into GitHub Desktop

1. Create or open your separate Applied Compounds repository in GitHub Desktop.
2. Choose **Current branch → New branch**, for example `applied-compounds-premium-preview`.
3. Extract the ZIP and copy the **contents of the inner `applied-compounds-lab` folder** into the repository folder. `package.json` should be at the repository root.
4. In GitHub Desktop, review the files, enter a summary, and choose **Commit to branch**, then **Publish branch** or **Push origin**.
5. Connect that branch to your preview host with build command `npm run build` and output directory `out`.

Do not combine this project with a production storefront's database configuration. No `.env` file is needed for this preview.

## What is included

- The full 33-compound source catalog, with its size options and starting prices, plus the Applied Compounds Tesamorelin + Ipamorelin blend shown in the supplied branding. BAC Water is an additional accessory.
- A new Applied Compounds design for the homepage, searchable and filterable catalog, product details, collections, documentation, account, and checkout.
- Clickable out-of-stock sizes with visible pricing and blocked ordering.
- Multi-vial savings: 2 vials save 4%; 3 or more save 6%. At $300 before discounts, the cart applies 10% instead of those volume discounts.
- Complimentary vials at $200, $350, and $500 before discounts, capped at 3. The image-free picker supports compound search, sizes, and quantity. Cart reductions and stock changes reconcile free selections.
- Sample complimentary shipping at $150, a BAC Water offer, and the demo email code `APPLIED10`.
- Optional shipping protection toggle in the cart, checkout and manual-sale screen. It starts off. The fee is **$6.99 + 5% of the discounted order amount including shipping, before protection**, rounded to cents. It does not earn free vials. Coverage/provider terms must be supplied before launch.
- Saved materials, sample account flows, local addresses and preferences, order history, reordering, newsletter signup, restock/COA requests, support, and partner-interest forms.
- Responsive desktop and mobile layouts; no product image zoom or animated picker loading screen.
- A compact sticky purchase bar after the main purchase button leaves view, exact dollar savings beside the selection total, and a priced one-click cart accessory.
- Local WebP images generated with Higgsfield and the supplied Applied Compounds logo. Fonts are served locally and include their open-source licenses.
- The retained admin screens with Applied Compounds's clean light workspace and navy navigation: Dashboard, New Sale, Orders, Site Users, Inventory, Catalog & Pricing, Movements, Newsletter, Affiliates, COA Manager, AI Companion and Settings. Spin Wheel, Growth Ops and Purchase Orders are omitted.

## Product names and URLs

GHK-Cu, **Retatrutide**, and **Tirzepatide** are featured first. Every compound has the subtitle **Reference Material**. Their URLs are `/products/retatrutide/` and `/products/tirzepatide/`; the earlier URLs (`/products/ac-rt/`, `/products/pg-rt/`, `/products/ac-trz/`, `/products/pg-trz/` and the original product IDs) continue to work.

In **Admin → Catalog & Pricing**, edit the product name and website URL, then choose **Save name & URL**. The URL automatically follows the name unless you edit it manually or turn off that option. Changes update the local storefront, page heading, browser title, and product links while preserving internal product IDs, stock, saved selections, prices, historical orders and COA links. Invalid or duplicate URLs, including another product’s earlier URLs, are rejected. Printed text in product photos is separate from the editable display name.

Use the **All / On storefront / Hidden** filter and each product's **Hide** or **Unhide** button to choose which materials are listed. Hidden materials keep their stock, prices and order history; their product pages show a "not currently listed" notice. The published hidden list lives under `hidden` in `config/catalog-overrides.json`.

To publish these local edits for all visitors, choose **Export catalog changes**, replace `config/catalog-overrides.json` with the downloaded file, then rebuild and deploy the branch. This export includes names, URLs, earlier aliases and prices only; it excludes customer information, orders, credentials, and other browser data. Rebuilding generates static pages for new and earlier URLs, including updated page titles and canonical URLs. Unpublished local aliases can render through the browser demo’s not-found fallback, but still have a 404 response until rebuilt. They are not published URLs yet.

## Admin preview

Open `/admin/` or choose **Admin workspace** from the site. The admin is public demo software, not a secure production control panel.

- Edit linked inventory stock and catalog prices; changes reach the storefront in the same browser and origin. New unlinked SKUs can be used for manual sales. New storefront product definitions still belong in the catalog source.
- Record a manual sale, inspect and export orders, void a sale to restore stock once, and review movements and dashboard totals. Storefront demo orders appear here too, including their shipping protection charge.
- Edit sample site users and their verification states. Manage local staff and permission records in Settings. Real authentication and permission enforcement require a backend.
- Create and activate percentage promo codes, choose a storefront announcement offer, and preview newsletter messages. Saved broadcasts do not send email.
- Review sample affiliate applications, approve/reject/suspend partners, assign referral codes, change commission record statuses and record demo payouts. No funds move. Sample commission records are included to preview these controls; automatic attribution and real commission settlement require a backend.
- Upload a PDF through COA Manager (local demo limit: 1.5 MB each). The newest certificate for a product becomes available from its product page and documentation library. No prior-brand PDFs are included. Upload only Applied Compounds records you intend to preview.
- Payment, shipping, supplier pricing and AI service controls honestly report **not connected**. They never call a former brand's services.

Admin and storefront data share the browser key `applied-compounds-demo-v1`. Clearing local demo data at `/studio/` removes both. Different domains or ports have separate demo data. Synthetic names, orders, costs and balances are clearly demo fixtures, not real business records.

## Demo boundary — before launch

The request was to remove the previous brand's database and sensitive integrations. This project therefore has **no database, production login, payment gateway, email provider, fulfillment integration, analytics, credentials, customer records, prior certificates, or prior branded assets**.

The shopping, account and admin interfaces work with **sample data saved in the current browser**. They cannot authenticate real customers or accept real orders. No payments are taken, no emails are sent, and nothing ships. Inventory changes affect only that browser. Both `/studio/` and `/admin/` are public preview areas.

Use these fixed sample credentials:

```text
Email: researcher@example.invalid
Password: Preview123!
```

The password is only a visible demo gate; it is not stored. Registration, verification, and password reset are demonstrations. Use sample information in every form. `/studio/` can clear Applied Compounds's browser data and vary inventory to test sold-out states.

Applied Compounds needs its own authentication, server-side pricing and stock validation, order storage, payment processing, email provider, affiliate attribution/settlement and fulfillment services before launch. Those connections are intentionally absent. Admin controls are backed by a local adapter in `lib/admin-demo.ts`, not API routes or a database.

Starting prices, inventory, discounts, shipping charges, and collection contents are preview data to approve. Inventory is newly seeded, not copied from a live database. The three Applied Compounds collections are new combinations. No supplier, purity percentage, batch number, delivery promise, testimonial, or certification has been invented. Product photos are packaging concepts; compounds without individual photos use clearly labeled representative packaging.

The documentation library includes local COA requests and local PDF downloads from admin uploads. No actual Applied Compounds certificate PDFs were supplied. Replace pending documents with your own verified files. The legal pages are preview placeholders and need Applied Compounds's final business policies, including shipping protection coverage and exclusions. Search indexing is disabled in `app/layout.tsx` while the site remains a demo.

## Where to make changes

| File | Purpose |
| --- | --- |
| `app/premium.css + app/editorial.css` | Solid cobalt, white, and warm-gray styling; responsive refinements |
| `app/globals.css` | Shared layouts and component styles |
| `components/Home.tsx` | Editorial homepage, priority compounds and compound finder |
| `components/Pages.tsx` | Account, documents, forms, and informational pages |
| `config/catalog-overrides.json` | Published product names, URL slugs, aliases, and price overrides |
| `components/Catalog.tsx` | Product cards, product detail, size selection, restock and COA requests |
| `components/Cart.tsx` | Cart, free-vial picker, checkout, confirmation |
| `components/Site.tsx` | Navigation, footer, route content |
| `lib/catalog-seed.json` | Starting compound catalog; **prices are integer cents** |
| `lib/catalog.ts` | Applied Compounds additions, product images, collections, and route list |
| `lib/commerce.ts` | Stock limits, reward thresholds, and discount calculations |
| `lib/store.tsx` | Browser-only demo persistence and flows |
| `app/admin/` | Retained admin screens and their light workspace styling |
| `components/admin/AdminShell.tsx` | Applied Compounds admin navigation and layout |
| `lib/admin-demo.ts` | Local admin records and operations; no network calls |
| `lib/demo-settings.ts` | Shared local catalog prices and promo settings |
| `config/brand.ts` | Brand identity and demo storage key |
| `public/images/` | All brand images used by the site |

## Validation

```sh
npm test
npm run typecheck
npm run build
```

Tests cover tier boundaries, gifts, inventory limits, discounts, shipping protection, admin price overrides, stock conservation, duplicate-sale validation, void idempotency, local staff/promo/affiliate operations, PDF handling and storage failures. A successful build exports all defined routes. The preview is designed to run independently of any previous brand's files or services.

## Design references

The supplied storefront references informed the restrained spacing and product presentation. The supplied Sugar theme was reviewed for interaction ideas: its scrolling purchase bar, savings display, and conditional cart add-ons. Applied Compounds's implementation is independent; no Liquid templates, theme scripts, tracking, or integrations were copied. These are conversion hypotheses to measure after launch, not verified revenue improvements.
