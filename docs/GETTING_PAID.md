# Going live and getting paid

ROOMIE doesn't need the App Store or Google Play. It's a **web app**: people
open the link, tap **Add to Home Screen** (the app walks them through it with
an animation), and it opens full screen from their Home Screen like any other
app.

Money comes in through **Stripe**. Stripe's checkout page shows **Apple Pay**
on iPhones, **Google Pay** on Android, and a normal **card form** for
everyone. Stripe then deposits the money in your bank account.

| Money from | What | How they pay | Code |
|---|---|---|---|
| Students | Roomie+ $1.99/month, Boost $0.99 | In the app → Stripe Checkout | `api/`, `app/src/lib/payments.ts` |
| Parents | Parent Pass $4.99 once | Parent page (`/parent`) → Stripe Checkout | `app/src/screens/ParentView.tsx` |
| Businesses, apartments | Deals, leads, featured listings | Partners page → Stripe Payment Links | `app/public/partners.html` |
| Amazon / Target | Commission on dorm checklist buys | Their affiliate programs | `app/src/lib/affiliate.ts` |

**Costs:** Vercel hosting is free (Hobby plan). Stripe has no monthly fee; it
takes **2.9% + 30¢** per US card payment, plus **0.7%** on subscriptions (Stripe Billing,
pay-as-you-go; no plan to buy). So Roomie+ $1.99 → about **$1.62** to
you, and a $0.99 boost → about **$0.66**.

---

## Step 1. Put the app online (Vercel, free, about 10 minutes)

1. Go to **vercel.com** and sign up with GitHub.
2. **Add New → Project**, and pick the `college-tinder` repo.
3. Leave the settings alone (the repo's `vercel.json` handles the build) and press **Deploy**.
4. You get an address like `college-tinder.vercel.app`. Open it on your phone:
   the Add to Home Screen popup should show. The app runs in **demo mode** (purchases are free) until Step 3.
5. Optional: buy a short domain (about $10–15/year) and add it under the project's
   **Settings → Domains**. Invite links on story cards switch to it automatically.

Every time code is pushed to GitHub, Vercel rebuilds the site.

## Step 2. Set up Stripe

1. Sign up at **stripe.com**. There's no version or plan to pick: a regular free account works. If sign-up asks
   what you'll use, choose **Payments** and **Billing / subscriptions** (not Connect). Fill in the business
   details (an individual / sole proprietor is fine), the bank account, and set the
   statement name to **ROOMIE** so charges are recognizable.
2. Stay in **Test mode** (toggle at the top) for now.
3. **Product catalog → Add product**:
   - **Roomie+**: $1.99, **Recurring**, monthly. Copy its price ID (`price_...`).
   - **Boost**: $0.99, **One-off**. Copy its price ID.
   - **Parent Pass**: $4.99, **One-off**. Copy its price ID.
4. **Settings → Payment methods**: make sure **Apple Pay**, **Google Pay** and **Cards** are on
   (Apple Pay is on by default; turn on Google Pay). Stripe's hosted checkout handles Apple Pay
   without any domain setup.
5. **Settings → Billing → Customer portal**: press **Save** (turn on "Cancel subscriptions" and
   "Update payment methods"). This is the page students use to cancel.
6. **Developers → API keys**: copy the **Secret key** (`sk_test_...`). Never paste it into the app's
   code or a chat. It only goes in Vercel.

## Step 3. Connect Stripe to the app

**Where to find the values in Stripe** (Test mode):
- Secret key: **Developers → API keys → Secret key → Reveal**, then copy.
- Price IDs: **Product catalog →** click the product **→** in Pricing, the price row's **⋯ → Copy price ID**.

**Where to paste them:** on Railway, the service's **Variables** tab ([docs/RAILWAY.md](RAILWAY.md)). On Vercel: → your project → **Settings** (top menu) → **Environment Variables** (left side).
Type the name in **Key**, paste in **Value**, click **Add Another** for the next one, leave all three
environments checked, and **Save**. Add these:

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_...` (later `sk_live_...`) |
| `STRIPE_PRICE_PLUS` | the Roomie+ price ID |
| `STRIPE_PRICE_BOOST` | the Boost price ID |
| `STRIPE_PRICE_PARENT` | the Parent Pass price ID (optional; without it the parent page stays in demo mode) |
| `ANTHROPIC_API_KEY` | optional: turns on **✨ ROOMIE AI** school matching at sign-up. Get a key at console.anthropic.com → **API Keys**. Each lookup costs a fraction of a cent and only runs when a student taps the button. Set a monthly spend limit in the Console under **Limits**. |

Then **Deployments → ⋯ → Redeploy**. The paywall now says "Secure checkout by
Stripe" instead of "Demo mode".

**Test it:** tap Upgrade → Get Roomie+ → pay with test card `4242 4242 4242 4242`,
any future date, any CVC. You land back in ROOMIE with "Payment received.
Roomie+ is on ⭐". The payment shows in Stripe under **Payments**.

## Step 4. Go live

1. In Stripe, finish **Activate payments** (business and bank details).
2. Switch off Test mode and create the same two products in live mode. They get **new**
   price IDs.
3. Replace the three Vercel variables with the live key and live price IDs, then Redeploy.
4. Buy Roomie+ once with your own card to check it, then cancel and refund it in Stripe.

**When the money arrives:** Stripe pays out to the bank automatically, usually
a couple of business days after each payment. The very first payout can take
7–14 days.

---

## How it works (for whoever maintains it)

- `app/src/lib/payments.ts` asks `/api/config` whether payments are live. If not (or offline), it's demo mode.
- **Buy:** `POST /api/checkout` creates a Stripe Checkout Session → the app goes to Stripe's page → after paying,
  Stripe sends the student back to `/?paid=cs_...`.
- **Confirm:** the app calls `/api/verify`, which asks Stripe whether that session was really paid, then turns on
  Roomie+ or the boost. Each payment counts once.
- **Every app open:** `/api/status` asks Stripe whether the Roomie+ subscription is still active, so cancelling turns it off.
- **Cancel / change card:** "Update card or cancel" in the paywall opens Stripe's customer portal (`/api/portal`).
- The Stripe customer ID is remembered on the device. When real accounts arrive (Supabase), store it on the
  profile and add a Stripe webhook so Roomie+ follows the account, not the phone.
- Payment method list: the code doesn't name payment methods, so Stripe shows whatever is turned on in the
  dashboard that fits the device (Apple Pay in Safari, Google Pay in Chrome, Link, cards).

---

## Businesses paying for ads and leads

The partners page (`/partners.html` on your site) lists five plans. Each needs a
**Stripe Payment Link**, which takes Apple Pay, Google Pay and cards too:

1. In Stripe: **Payment Links → New**, for each plan:
   - Local deal · Starter, $50/month (recurring)
   - Local deal · Featured, $150/month (recurring)
   - Local deal · All campuses, $300/month (recurring)
   - Apartment lead pack (10 leads), $250 (one time)
   - Featured apartment listing, $100/month (recurring)
   Turn on "collect phone number" and add a custom field "Business name".
2. Paste each `https://buy.stripe.com/...` link into the `PLANS` list at the bottom of
   `app/public/partners.html`. Plans without a link show "Coming soon".
3. When a business pays, Stripe emails you. Add their deal in `app/src/data/local.ts`.
   The page promises a full refund if you can't run a listing; refund from the payment in Stripe.

## Amazon and Target commissions

1. Join **Amazon Associates** and **Target Partners** (through Impact). You need the live site from Step 1 to apply.
2. Put your Amazon tracking ID in `app/src/lib/affiliate.ts` (`AMAZON_TAG`, now the placeholder
   `roomie-20`) and in `app/public/list.html`.
3. Amazon closes accounts with no 3 sales in the first 180 days, so apply in spring, close to dorm shopping season.

---

## Checklist

- [ ] Vercel project deployed, Home Screen popup shows on a phone
- [ ] Stripe account with your bank account added
- [ ] Roomie+ and Boost products; Apple Pay + Google Pay on; customer portal saved
- [ ] 3 environment variables in Vercel; test purchase with 4242 card works
- [ ] Payments activated, live keys and live price IDs swapped in
- [ ] 5 Payment Links pasted into `app/public/partners.html`
- [ ] Amazon / Target tags in `app/src/lib/affiliate.ts` and `app/public/list.html`
