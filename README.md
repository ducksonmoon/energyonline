# انرژی — فروشگاه پوشاک

Persian-language, RTL storefront for "انرژی" (Energy), an original-Turkish-clothing shop with a
branch in Sari, Iran, plus an admin dashboard for managing products, stock, discounts, categories,
and store settings.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4**; the shop and the admin panel share one look (`.energy-root` in `globals.css`)
- **Prisma 7** + **PostgreSQL** (via the `@prisma/adapter-pg` driver adapter)
- Custom **JWT session auth** (`jose` + `bcryptjs`) for the staff accounts — no external auth service
  required
- **Zustand** (persisted to `localStorage`) for the client-side cart

## Getting started

```bash
npm install
docker compose up -d   # a PostgreSQL for development, or use your own
cp .env.example .env   # then edit SESSION_SECRET / ADMIN_USERNAME / ADMIN_PASSWORD
npx prisma generate
npx prisma db push     # creates the tables from prisma/schema.prisma
npx prisma db seed     # seeds categories, the original 8 products, store settings, admin user
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront and
[http://localhost:3000/admin](http://localhost:3000/admin) for the dashboard (login with the
`ADMIN_USERNAME` / `ADMIN_PASSWORD` from your `.env`).

**Change the default admin password before deploying anywhere reachable from the internet.**

## Project layout

- `src/app/page.tsx` — storefront (Server Component data fetch + `StorefrontApp` client island)
- `src/app/admin/login` — admin login (outside the auth guard)
- `src/app/category/[key]` — one page per category, plus `/category/offers` for discounted products
- `src/app/admin/(dashboard)` — the admin panel (route group). `src/proxy.ts` turns away requests
  without a session cookie; every page and action also calls `requireAdmin()`, which checks that the
  account still exists and that its password is still the one the session was opened with. Passwords are
  only checked by `checkPassword()` in `auth.ts`, which allows an account 5 tries in 15 minutes
  (`loginLimit.ts`); making an account or setting a password also takes one's own password
- `src/lib` — `db.ts` (Prisma singleton), `auth.ts` (sessions), `queries.ts`, `derived.ts` /
  `format.ts` (stock/price/Persian-numeral helpers), `productViewModel.ts`
- `src/components/storefront` / `src/components/admin` — UI split by app area
- `prisma/schema.prisma`, `prisma/seed.ts` — data model and seed data

## Notes

- Uploaded product images go to object storage, or to `public/uploads/products/<id>/` when none is
  set up, and are referenced by URL in the DB; products without an image fall back to an icon.
- Product photos should have a plain white background. The storefront blends white into its grey tiles
  and into the clothes rail (`.photo-blend` in `globals.css`), so no cut-outs are needed; any other
  backdrop shows up as a rectangle.
- A product that comes in several colors is one product: each color has its own photos, sizes and
  stock (`ProductColor`), the price is the same for all. One without colors has no `ProductColor` rows,
  and its sizes and photos have no `colorId`. Cards and the rail show the first color that is in stock,
  in the visitor's size if there is one (`shownColor` in `src/lib/colors.ts`); `?color=` in a product's
  address opens another.
- The rail at the top of the homepage holds four products that are in stock: the ones set to "همیشه باشه"
  in the admin first, then one from each category (`pickRail` in `src/lib/shop.ts`). One that was taken
  off ("نباشه") is not chosen automatically either.
- The cart has no checkout flow by design — matching the original store concept, orders are
  coordinated via Instagram DM: the cart copies the order as text and opens the shop's chat
  (`src/lib/order.ts`). While `salesPaused` is on, the cart shows the pause message instead.
- `npx prisma studio` (needs `DATABASE_URL` in the environment) is a quick way to browse/edit the
  data directly during development.

## Production build

```bash
npm run build
npm run start
```

## Deploying

The shop runs on [Liara](https://console.liara.ir): the app `energonline` (platform Docker), a PostgreSQL
database on the same private network, and a public object storage bucket for the product photos.

```bash
npm install -g @liara/cli
liara login     # once
liara deploy
```

`liara deploy` uploads the working folder, whether it is committed or not, and builds the `Dockerfile`
with the settings in `liara.json`. When the container starts, `scripts/start.sh` brings the database's
tables up to date with `prisma/schema.prisma` and fills a new database with the categories, the
settings and the first admin account. It stops, and the app does not start, when a change to the schema
would lose data: that one has to be made by hand, in `prisma/before-push.sql`, which runs first. The
panel's release history goes back to the release before it, but not across a change like that: the older
release finds colors it does not know and does not start. Going back then also takes the database's
backup from before.

A build may take 5 minutes on the cheapest feature plan. The first one after `package-lock.json` changes
installs every package and can run out of time; Liara keeps the finished steps, so run `liara deploy`
again.

The build cannot reach the database, since that is only on the private network. Pages rendered during
the build must therefore not need it (`isBuild` in `src/lib/db.ts`).

Set these in the panel, under the app's settings ("متغیرها"). Changing one restarts the app:

- `DATABASE_URL`: the database's address on the private network
- `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`: as in `.env.example`. The admin account is only
  made in a new database; after that its password is changed in the panel, under "کارکنان"
- `LIARA_ENDPOINT`, `LIARA_BUCKET_NAME`, `LIARA_ACCESS_KEY`, `LIARA_SECRET_KEY`: from the bucket, see below

The `NEXT_PUBLIC_*` settings are written into the app during the build, so they are in `build.args` in
`liara.json` instead, and changing one takes a new deploy. Secrets never belong in that file.

**Analytics**: optional, off by default. Add `NEXT_PUBLIC_GA_MEASUREMENT_ID=…` (from
[analytics.google.com](https://analytics.google.com), looks like `G-XXXXXXXXXX`) and/or
`NEXT_PUBLIC_CLARITY_PROJECT_ID=…` (from [clarity.microsoft.com](https://clarity.microsoft.com)) to
`build.args` in `liara.json` and deploy. Both only load on the public storefront, never in `/admin`. The Content-Security-Policy in
`next.config.ts` lets each service through only when its ID was set during the build. It covers plain
Google Analytics; linking Google Ads needs more hosts, listed in
[Google's CSP guide](https://developers.google.com/tag-platform/security/guides/csp).

**Product photo storage**: uploaded product photos go to Liara's object storage (S3-compatible), not
the app's own disk. What is written there is gone after the next restart, and Next.js only serves the
files in `public/` that existed when it started. The bucket has to be public ("عمومی"), because
visitors' browsers and the app's image resizer open the photos without a key. Its key is made in the
panel under the bucket's "کلیدها". `next.config.ts` only lets photos through from
`*.storage.c2.liara.site`, so a bucket with another endpoint needs a change there. Without the four
`LIARA_*` settings uploads fall back to the local disk, which is fine for development.

**SEO** needs no work per product. Every product and every category with products in it has its own
page with a title, description, share image, canonical link and JSON-LD built from what is entered in
the panel (`src/lib/seo.ts`), and `/sitemap.xml` lists them all with their photos and the time of
their last change, sales included. `/admin` and pages that do not exist are kept out. The panel's
"گوگل" page shows what is still missing, lists products that lack a photo or a description, and holds
the home page's title, its description and the Search Console code.

What has to be done once, outside the code:

1. Connect the domain to the app in Liara's panel ("دامنه‌ها"), set it as `NEXT_PUBLIC_SITE_URL` in
   `liara.json` and deploy. Without one there are no canonical links and the sitemap stays empty.
2. In [Search Console](https://search.google.com/search-console) add the site as a "URL prefix"
   property, choose the "HTML tag" method, and paste the tag into the panel's "گوگل" page.
3. Submit `sitemap.xml` under "Sitemaps" there. Google reads it again by itself from then on; when
   and where a page shows up is Google's decision.

## Traffic & reliability

- **Page caching** — the storefront and product pages are cached for up to 60 seconds
  (`export const revalidate = 60`), so repeated visitors hit a cached response instead of a fresh
  database query + render every time. Admin actions (sales, price/stock edits) call
  `revalidatePath` on every change, so real updates still show up immediately — the 60s is just a
  ceiling for anything that isn't explicitly invalidated. The cache is the running app's own, so a
  second instance would show an admin's change up to 60 seconds later.
- **More room** — the app's plan in Liara's panel is the first thing to raise when it gets slow.

## Backups

Liara only backs a database up by itself, every day, on the silver (نقره‌ای) feature plan and above. The
cheaper ones have no backups, not even by hand. The files are under the database's "پشتیبان‌گیری" menu,
which also makes one on demand: worth doing before a deploy that changes `prisma/schema.prisma`. The
photos in the bucket are not part of it.
