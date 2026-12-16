# ROOMIE: find your roommate

Swipe to find a roommate for a college dorm or a shared apartment, whether you're going to college, community college, trade school or working. Launching with seniors at Mandeville, Lakeshore and Fontainebleau High Schools.

- Product research and pricing plan: [`docs/PRODUCT_PLAN.md`](docs/PRODUCT_PLAN.md)
- Screenshots: [`docs/screenshots/`](docs/screenshots)
- App code: [`app/`](app) (Expo / React Native, iOS + Android + web)

## What works now (demo build)
- **Sign-up:** name, age (17+), high school, **class of** (2026/2027/2028), then **your plan**:
  - 🎓 4-year college → pick the school → **dorm** (semester + ranked dorm picks) or **shared apartment**
  - 📘 Community college, 🔧 trade/technical school, 💼 working/gap year → **shared apartment** (area, max rent, move-in month)
  - "My school isn't listed" lets anyone type their school and still match
- **Lifestyle quiz** (10 questions) → compatibility %
- **Verification:**
  1. Phone code (required to use the app)
  2. High school email code (the account students use on school Chromebooks)
  3. ID check: photo of student ID or acceptance letter plus a selfie, reviewed by a person

  Phone plus (school email or ID) = gold **✓ VERIFIED** badge, and verified profiles are shown first.
- **Swipe:** dorm seekers see the same school and semester; apartment seekers see the same area, a budget within $300 and a move-in within 2 months
- **Matches and chat:** "Share my number" only inside a match; **⋯ menu to report or block**
- **📸 Post your match → friends join:** the loop that advertises the app
  1. Match → tap **📸 Post our match** (match popup or chat) → a story-sized "WE MATCHED" card in **your school's colors** (with a flip option, ROOMIE purple and gold, and initials-only). See [all school cards](docs/screenshots/match-cards-all-schools.png).
  2. Tap **Instagram** or **Snapchat**: your invite link (e.g. `roomie.app/i/BRADY27`) is copied, the share menu opens, and the app shows how to add the link (Instagram **Link sticker**, Snapchat **📎**)
  3. Friends tap the story → **landing page** (`landing/index.html`) → App Store / Google Play, or straight into the app if they have it (`roomie://invite/CODE`)
  4. Their sign-up shows "A friend invited you" with the code filled in, so the inviter gets credit
- **Housing tab:** dorm students get their college's portal link, how roommate requests work, deadlines and countdown. Apartment seekers get a move-in countdown, search links, a shared-lease checklist and rental scam warnings.
- **Roomie+ ($1.99/mo) and Boosts ($0.99):** purchases are simulated
- **Automatic switch** to Campus mode (hangouts) two weeks before move-in
- **Look:** black background with purple and gold accents

**School colors** live in `app/src/data/schoolColors.ts`: each school's two main colors, where they came from (official brand guide or team-color sites), and a fallback to ROOMIE colors for schools with no published colors (Northshore Technical, and any school typed in). Text color on cards is picked automatically so it stays readable.

Colleges loaded: LSU, Southeastern, UL Lafayette, Ole Miss, Alabama, Auburn, Mississippi State, Louisiana Tech. Trade/community: Northshore Technical Community College, Delgado, Baton Rouge Community College. Adding a school = adding an entry in `app/src/data/schools.ts`.

## Run it
```bash
cd app
npm install
npx expo start      # scan the QR code with the Expo Go app on your phone
npx expo start --web
```

## Before launch
- **Invite links:** buy a short domain (about $10–15/year), host the `landing/` folder on it (free on Netlify or Vercel; the rewrite files are included), set `INVITE_BASE_URL` in `app/src/lib/invite.ts`, and add the real App Store / Google Play links in `landing/index.html`. `roomie.app` is a placeholder.
- **One-tap story posting (optional upgrade):** posting straight into an Instagram Story needs a free Meta developer app ID; Snapchat needs Snap Kit (Creative Kit) approval, which also lets the link attach to the snap automatically. Both need a development build (not Expo Go).
- **Confirm the STPSB student email domain** (`HIGH_SCHOOL_EMAIL_DOMAINS` in `app/src/data/schools.ts`, currently a guess of `stpsb.org`). School districts often block outside emails and third-party sign-ins for students under 18, so school-email codes may not arrive. The ID check is the backup. Ask the district or a school counselor.
- Real accounts and database (Supabase, schema in `app/supabase/schema.sql`), real text codes (e.g. Twilio Verify), an ID review queue, and real payments (RevenueCat)
- Check estimated deadlines and dorm lists against each school's site
