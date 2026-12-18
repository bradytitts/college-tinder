# ROOMIE: find your roommate

Swipe to find a roommate for a college dorm or a shared apartment, whether you're going to college, community college, trade school or working. Launching with seniors at Mandeville, Lakeshore and Fontainebleau High Schools.

- Product research and pricing plan: [`docs/PRODUCT_PLAN.md`](docs/PRODUCT_PLAN.md)
- Screenshots: [`docs/screenshots/`](docs/screenshots)
- App code: [`app/`](app) (Expo / React Native). It runs as a **web app** people add to their Home Screen, so it doesn't need the App Store or Google Play.
- Payment functions: [`api/`](api) (Stripe, runs on Vercel)
- **Go live and get paid:** [`docs/GETTING_PAID.md`](docs/GETTING_PAID.md)

## What works now (demo build)
- **📲 Add to Home Screen popup** the first time someone opens ROOMIE in a phone browser, with an animated iPhone walkthrough ([watch it](docs/screenshots/add-to-home-screen.gif)): ••• → Share → Add to Home Screen → Open as Web App → Add. Android gets an **Install** button (Chrome) or steps. People who open the link inside Instagram, Snapchat or TikTok are told to open it in Safari or Chrome first, because those apps' built-in browsers can't add to the Home Screen. It can be reopened from the Me tab.
- **Sign-up:** name, age (17+), **guy / girl / nonbinary**, high school, **class of** (2026/2027/2028), then **your plan**:
  - 🎓 4-year college → pick the school → **dorm** (semester + ranked dorm picks) or **shared apartment**
  - **Any school in the US:** quick chips for the local schools, plus a search box over all ~5,700 US colleges, community colleges and trade schools (US Department of Education list). Nicknames and typos work ("bama", "ole miss", "UT Austin", "texas a&m", "univeristy of alabama"), and a state at the end narrows it ("columbia sc").
  - **✨ ROOMIE AI:** when the search isn't sure, one tap asks Claude what the student meant ("the u miami" → University of Miami). Turned on by adding an Anthropic API key in Vercel (see below); without it that button just doesn't show.
  - **Not listed? Add it.** Schools outside the US list (like a school abroad) become a new school. Students who add the same school land in the same pool.
  - 📘 Community college, 🔧 trade/technical school, 💼 working/gap year → **shared apartment** (area, max rent, move-in month)
- **Lifestyle quiz** (10 questions) → compatibility %
- **Verification:**
  1. Phone code (required to use the app)
  2. High school email code (the account students use on school Chromebooks)
  3. ID check: photo of student ID or acceptance letter plus a selfie, reviewed by a person

  Phone plus (school email or ID) = gold **✓ VERIFIED** badge, and verified profiles are shown first.
- **Roommate gender:** everyone picks "Guys only" / "Girls only" (the default, since most dorms are single-gender) or "Any gender" (apartments, gender-inclusive housing). Two people only see each other if both choices fit. Changeable in the Me tab; people who signed up before this get asked once.
- **Swipe:** dorm seekers see the same school and semester; apartment seekers see the same area, a budget within $300 and a move-in within 2 months
- **Matches and chat:** "Share my number" only inside a match; **⋯ menu to report or block**
- **📸 Post your match → friends join:** the loop that advertises the app
  1. Match → tap **📸 Post our match** (match popup or chat) → a story-sized "WE MATCHED" card in **your school's colors** (with a flip option, ROOMIE purple and gold, and initials-only). See [all school cards](docs/screenshots/match-cards-all-schools.png).
  2. Tap **Instagram** or **Snapchat**: your invite link (e.g. `roomie.app/i/BRADY27`) is copied, the share menu opens, and the app shows how to add the link (Instagram **Link sticker**, Snapchat **📎**)
  3. Friends tap the story → ROOMIE opens right in their browser with the code filled in → Add to Home Screen popup
  4. Their sign-up shows "A friend invited you" with the code filled in, so the inviter gets credit
- **🎓 Class tab:**
  - **Invite rewards:** every 3 friends who sign up with your code = 1 free month of Roomie+ (up to 12), with a "Top inviters" leaderboard per high school and a monthly sponsor prize for #1
  - **🗺️ Where's everyone going?** which colleges classmates picked, in school colors, for your high school or all 3. Tap a school to see who (first name + last initial). Students pick "Committed" or "Still deciding" at sign-up and can hide themselves. Sample data until the backend is connected.
- **📝 Roommate agreement:** in every chat (📝 button) and for groups. Topics: quiet hours, alarms, guests, overnight guests, trash, dishes, deep cleaning, food, borrowing, thermostat, how to handle problems, and for apartments rent, bills and late payments. "Fill in suggestions" uses everyone's quiz answers (leaning to the stricter answer). Everyone signs in the app; any change clears the signatures. **Print or save as PDF** opens a clean printable page (`/agreement.html`), and parents see it on the Parent Pass page.
- **👥 Group mode (suites and shared apartments, 3–6 people):** Matches tab → **Group**. Start a group from your matches or ask to join an open group at your school and term (or apartment area), with a "You'd fit" score. Suggestions for open spots are scored against **everyone** in the group. Group chat, group agreement, "list our group" so others can ask to join, and a **$0.99 boost** to fill spots faster. Sample open groups until the backend is connected.
- **👨‍👩‍👧 Parent Pass ($4.99 once):** "Send to my parents" on the Me tab texts a link to a parent page (`/parent`). Free: where the student is headed, the next housing date and safety info. Paid: roommate check (verified badges, match %, what they agree on and what to talk about), the group and the signed roommate agreement, every housing deadline with the portal link, and the shopping list with buy links. Phone numbers and chats are never included.
- **Growth (win the 3 high schools first):** "Your class on ROOMIE" counts, a one-tap invite for your senior group chat, and a school ambassador sign-up
- **Deadline-week boosts:** when a roommate deadline is 7 days away or less, the swipe screen offers a $0.99 boost
- **⏰ Deadline reminders:** phone notifications 7, 3 and 1 day before each housing deadline (apartment seekers get lease-hunting reminders). Works in a phone-app build only. On the web app this needs web push (a server), so for now it's off there.
- **🛒 Who's bringing what:** a shared dorm checklist for matched roommates (mini fridge, TV, Twin XL sheets...) with Amazon and Target links that earn a commission, a "often not allowed in dorms" list, and **Send my list to my parents**, which opens a parent shopping page (`app/public/list.html`)
- **Campus mode money:** sponsored local deals, featured apartments with an "I'm interested" button (a paid lead, sent only with the student's OK), a sublease board, and "Find roommates for next year" for sophomore-year apartment hunting
- **Partners page** (`app/public/partners.html`, with Stripe pay buttons) for local businesses, apartment complexes and colleges; the database has `school_stats` and `top_inviters` views for numbers like "80% of Mandeville seniors going to LSU used ROOMIE"
- **Housing tab:** dorm students get their college's portal link, how roommate requests work, deadlines and countdown. Apartment seekers get a move-in countdown, search links, a shared-lease checklist and rental scam warnings.
- **Roomie+ ($1.99/mo) and Boosts ($0.99):** real payments through **Stripe Checkout** (Apple Pay, Google Pay, Link, or card) once your Stripe keys are set; simulated until then
- **Automatic switch** to Campus mode (hangouts) two weeks before move-in
- **Look:** black background with purple and gold accents

**School colors** live in `app/src/data/schoolColors.ts`: each school's two main colors, where they came from (official brand guide or team-color sites), and a fallback to ROOMIE colors for schools with no published colors (Northshore Technical, and any school typed in). Text color on cards is picked automatically so it stays readable.

Colleges with full dorm lists and deadlines: LSU, Southeastern, UL Lafayette, Ole Miss, Alabama, Auburn, Mississippi State, Louisiana Tech. Trade/community: Northshore Technical Community College, Delgado, Baton Rouge Community College. Every other US school comes from `app/public/colleges.json` (rebuild it from a newer government file with `scripts/build-colleges.py`). Students at those schools match with each other and get the school's website and a housing search link on the Housing tab; adding full dorm info = adding an entry in `app/src/data/schools.ts`. Nicknames for the search are in `NICKNAMES` in `app/src/lib/collegeSearch.ts`.

## Run it
```bash
cd app
npm install
npx expo start --web   # open in a browser
npx expo start         # or scan the QR code with the Expo Go app
```

## Put it online
**Railway (recommended):** New Project → Deploy from GitHub repo → **college-tinder** → Generate Domain. `railway.json` and `server.js` handle the rest. Steps and keys: [docs/RAILWAY.md](docs/RAILWAY.md).

Vercel also works (`vercel.json`), see [docs/GETTING_PAID.md](docs/GETTING_PAID.md).

## Before launch

**Getting paid:** follow [docs/GETTING_PAID.md](docs/GETTING_PAID.md): Stripe for students (Roomie+ and boosts) and businesses (partners page), plus Amazon/Target affiliate payouts.
- **Affiliate links:** join Amazon Associates and Target Partners (Impact) and put the real tracking IDs in `app/src/lib/affiliate.ts` and `app/public/list.html` (`roomie-20` is a placeholder).
- **Sponsors and listings** in Campus mode are samples (`app/src/data/local.ts`). Replace them with real paying businesses, and add a real contact email in `app/public/partners.html`.
- **Domain (optional):** Vercel gives a free `something.vercel.app` address. A short domain (about $10–15/year) looks better on story cards; add it in Vercel → Domains. Invite links use whatever domain the app is on automatically.
- **One-tap story posting (optional upgrade):** posting straight into an Instagram Story needs a free Meta developer app ID; Snapchat needs Snap Kit (Creative Kit) approval, which also lets the link attach to the snap automatically. Both need a phone-app build, so they're for later.
- **Confirm the STPSB student email domain** (`HIGH_SCHOOL_EMAIL_DOMAINS` in `app/src/data/schools.ts`, currently a guess of `stpsb.org`). School districts often block outside emails and third-party sign-ins for students under 18, so school-email codes may not arrive. The ID check is the backup. Ask the district or a school counselor.
- Real accounts and database (Supabase, schema in `app/supabase/schema.sql`), real text codes (e.g. Twilio Verify), an ID review queue
- Check estimated deadlines and dorm lists against each school's site
- **Added schools are saved on the phone** until Supabase is connected; then save them to a `schools` table so everyone sees them. Sample people (Kennedy, Brody, Mia) fill the deck for out-of-state schools until real users join.
