# Getting paid from ROOMIE

ROOMIE has three ways money comes in. Each one pays into **your bank account**,
through a different company:

| Money from | What they buy | Who collects it | Paid to you |
|---|---|---|---|
| Students | Roomie+ ($1.99/mo), Boosts ($0.99) | Apple App Store / Google Play | Monthly bank deposit |
| Local businesses, apartments | Sponsored deals, leads, featured listings | Stripe (card checkout on the partners page) | Bank deposit every few days |
| Amazon / Target | Commission on dorm checklist purchases | Amazon Associates / Target affiliates | Monthly |

> **Under 18?** Apple requires the account holder to be the legal age of
> majority, and Stripe, Google Play and Amazon Associates also expect an adult
> account holder. The normal setup is a parent or guardian creating these
> accounts in their name with you running the app. Money then goes to their
> account. Ask an accountant how to handle taxes on it. You can move everything
> to your own accounts when you turn 18.

---

## 1. Students paying for Roomie+ and Boosts (App Store, Google Play)

Apple and Google require in-app purchases for digital perks like Roomie+, so you
can't use Stripe or Venmo for these. The code is already written
(`app/src/lib/payments.ts`, using RevenueCat). You only need accounts and keys.

**What it costs you**
- Apple Developer Program: $99/year. Google Play Console: $25 once.
- Apple and Google keep **15%** if you join Apple's Small Business Program
  (under $1M/year; you must apply) and on Google Play subscriptions.
  So $1.99 → about **$1.69** to you.
- RevenueCat: free up to $2,500/month in revenue, then 1%.

**Steps**
1. **Apple:** enroll at developer.apple.com. In App Store Connect:
   - Agreements, Tax, and Banking → sign the Paid Apps agreement, add the bank
     account and tax form. *Nothing can be sold until this is done.*
   - Apply to the App Store Small Business Program (15% instead of 30%).
   - Create your app, then in-app purchases:
     - Auto-renewable subscription, ID **`roomie_plus_monthly`**, $1.99/month.
     - Consumable, ID **`roomie_boost_24h`**, $0.99.
2. **Google:** create a Play Console account. Set up a payments profile with the
   bank account, then create the same two products with the same IDs.
3. **RevenueCat** (revenuecat.com, free):
   - Create a project and add the iOS and Android apps (it walks you through
     connecting to App Store Connect and Google Play).
   - Products → add both product IDs.
   - Entitlements → create one named **`plus`** and attach `roomie_plus_monthly`.
   - Offerings → make a "default" offering with a monthly package for
     `roomie_plus_monthly`.
   - Copy the **public** API keys (iOS starts with `appl_`, Android with `goog_`).
4. Put the keys in `app/.env` (public keys, safe to ship in the app):
   ```
   EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_xxxxxxxx
   EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=goog_xxxxxxxx
   ```
5. Build a development build (`npx expo run:ios` / `run:android`, or EAS Build).
   In-app purchases **don't work in Expo Go or on the web**. Test with an
   Apple sandbox tester / Google license tester, so you aren't charged.

Once the keys are in, the paywall switches from "Demo mode" to real checkout
automatically, shows the real store price, and adds "Restore purchases" and
"Manage / cancel" (both required by Apple). On every launch the app re-checks
the store, so a cancelled or refunded Roomie+ turns off.

**When you get paid:** Apple pays monthly, about 33 days after the end of each
fiscal month. Google pays monthly around the 15th for the previous month.
Both have minimum payout amounts, so tiny early months may roll over.

---

## 2. Businesses paying for ads and leads (Stripe)

Businesses pay with a card on `landing/partners.html`. No code to run.

1. Create a Stripe account at stripe.com and add the bank account.
2. Products → create:
   - Local deal · Starter, $50/month (recurring)
   - Local deal · Featured, $150/month (recurring)
   - Local deal · All campuses, $300/month (recurring)
   - Apartment lead pack (10 leads), $250 (one-time)
   - Featured apartment listing, $100/month (recurring)
   Change prices to whatever you want, and match the text on the page.
3. For each product: Payment Links → Create → turn on "Collect customer's
   name/phone" and add a custom field "Business name". Copy the
   `https://buy.stripe.com/...` link.
4. Paste each link into the `PLANS` list near the bottom of
   `landing/partners.html`. Plans without a link show "Coming soon".
5. When someone pays, Stripe emails you. You then add their deal in
   `app/src/data/local.ts` (or in the `sponsors` table once Supabase is
   connected). Leads go to apartments by email for now.

**Cost:** Stripe takes about 2.9% + 30¢ per card payment. Payouts reach your
bank on a rolling schedule a few business days after each payment (new accounts
can take a week or two for the first one).

**Refunds:** the page promises a full refund if you can't run a listing. Do
that from the payment in the Stripe dashboard.

---

## 3. Affiliate commissions (Amazon, Target)

1. Join Amazon Associates (affiliate-program.amazon.com) and Target's program
   (through Impact). You need a live app or website to apply, so do this after
   launch.
2. Put your Amazon tracking ID in `app/src/lib/affiliate.ts` (`AMAZON_TAG`,
   now the placeholder `roomie-20`) and the Target link format in
   `targetLink`.
3. Amazon pays monthly, about 60 days after the month ends, once you pass the
   minimum. Amazon closes new accounts that don't make 3 qualifying sales
   within 180 days, so apply close to dorm shopping season (spring/summer).

---

## Checklist

- [ ] Parent/guardian set up as account holder (if under 18)
- [ ] Apple Developer + Paid Apps agreement + bank + Small Business Program
- [ ] Google Play Console + payments profile
- [ ] Products `roomie_plus_monthly` and `roomie_boost_24h` in both stores
- [ ] RevenueCat project, entitlement `plus`, default offering, keys in `app/.env`
- [ ] Tested a sandbox purchase on a real phone
- [ ] Stripe account + 5 Payment Links pasted into `landing/partners.html`
- [ ] Amazon Associates / Target tag in `app/src/lib/affiliate.ts`
