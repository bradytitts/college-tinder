# The Rolex plan: what it costs and how ROOMIE pays for it

## What a used Rolex costs (late 2026)

| Watch | Used price | Source |
|---|---|---|
| Oyster Perpetual Date 34 (ref. 15000, older) | about $3,950 | Luxury Bazaar listing |
| Oyster Perpetual 41 (124300) | $6,500–8,500 asking | Majestix Collection |
| Datejust 36 (16233) | about $8,400 average sale | Bob's Watches, Q3 2026 |
| Submariner no-date (124060) | $12,000–14,000 asking | Majestix Collection |

**Goal used below: $6,000** (a nice used Oyster Perpetual). Buy from a dealer that
guarantees authenticity (or have a watchmaker check it). Fakes are everywhere on marketplaces.

## Nothing is guaranteed

No website makes money with zero work. Pages that promise "guaranteed AI income" are
selling you a course. What works is a product people want, and people finding it.
ROOMIE is already that product. The new dorm pages help people find it.

## Where the $6,000 can come from

| Money from | You keep per sale | Sales for $6,000 |
|---|---|---|
| Parent Pass ($4.99 once) | about $4.54 | about 1,320 |
| Roomie+ ($1.99/month) | about $1.62 a month | 310 subscribers for a year |
| Amazon dorm links (3–4% of a ~$40 order) | about $1.40 | about 4,300 orders |

A realistic mix: 400 Parent Passes ($1,800) + 150 Roomie+ for 10 months ($2,400) +
1,300 Amazon orders ($1,800) = **$6,000**. Amazon alone takes a lot of traffic, so
it's the bonus, not the plan.

## What's built: dorm packing pages (runs by itself once live)

`scripts/build-dorm-guides.mjs` makes a free **"<school> dorm packing list"** page for all
2,511 four-year US colleges (`/dorm/lsu…html`, `/dorm/` to search), plus `sitemap.xml`.
It runs automatically on every build. Each page has:

- a checklist with Amazon and Target links (your commission)
- a "Find your roommate on ROOMIE" button (sign-ups → Parent Pass / Roomie+)
- the "don't pack these" list and FAQs that Google can show in search results

Screenshot: [`screenshots/dorm-packing-page.png`](screenshots/dorm-packing-page.png)

## Your to-do list (all free)

1. **Put the site online** (Vercel or Railway): [GETTING_PAID.md](GETTING_PAID.md), Step 1.
2. **Stripe** for Parent Pass and Roomie+: GETTING_PAID.md, Steps 2–3.
3. **Amazon Associates** (affiliate-program.amazon.com). You need to be 18, or have a
   parent sign up. Put your tracking ID in Vercel/Railway as the variable `AMAZON_TAG`
   and in `app/src/lib/affiliate.ts`. Amazon closes accounts with no sales in the first
   180 days, so sign up once the site is getting visitors.
4. Set the variable **`SITE_URL`** to your real address (e.g. `https://college-tinder.vercel.app`)
   so the sitemap links are right, then redeploy.
5. **Google Search Console** (free): add your site and submit `/sitemap.xml`. Google takes
   weeks to months to rank new pages.
6. **The part only you can do:** get the Mandeville, Lakeshore and Fontainebleau seniors on
   it (post your match card, senior group chats, ambassadors). Most of the money comes from here.

Every time a page goes live with your tag, it keeps working while you sleep. But
whether it's $60 or $6,000 depends on how many people show up.
