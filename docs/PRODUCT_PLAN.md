# College Roommate Matcher: Product & Monetization Plan

_Research date: December 2026_

## 1. What students need (from research)

| Need | Evidence | What it means for us |
|---|---|---|
| **Better matching than school questionnaires** | Founders of roommate apps say school questionnaires are "too vague" to make good pairings. UMass Lowell found ~1% of RoomSync-matched students asked to switch rooms vs. 4% of others. | Deep lifestyle questions (sleep, cleanliness, guests, noise, study habits, substances, temperature) and a visible **compatibility score** |
| **A replacement for chaotic Instagram "Class of 20XX" pages** | One school can have ~a dozen unofficial class accounts, many run by outside companies that sell ad posts. Students say finding roommates on Instagram is a mess and people misrepresent themselves. | One trusted place per school + class year, sorted and filterable |
| **Safety / anti-scam / anti-catfish** | Roommate scams come back every year in college towns. Red flags: asking for money, refusing video chat. | Verification (school email or admission proof), no number shown until mutual match, report/block, scam warnings |
| **Hitting the school's deadlines** | Typical order: deposit → housing application → **roommate-request window** (e.g., Feb 2–Mar 2) → timed room selection. LSU's freshman housing application opened Dec 1. Students who miss it get assigned randomly. | Per-school **deadline calendar + push reminders** and a deep link to the housing portal. This is the biggest gap in other apps. |
| **Groups / suites, not just pairs** | Schools' tools often only support pairs, so there's no way to guarantee 4 people end up in one suite. | "Squad" mode to build 2–6 person suite groups |
| **Friends, not just roommates** | Students value finding friends even if they don't room together. | Friend mode → becomes the campus social mode later |

### Competitors
- **RoomSync**: sold to universities (B2B). Estimated under $5M revenue. Only works where the school has a contract.
- **Roomsurf**: free with in-app purchases, plus a B2B side.
- **Bunky** (Cal Poly students, 2023): swipe/match, also apartments/subleases. **Bunky Pro is $14.99/mo.** Strongest at Cal Poly, ASU, U of A, CSU, SDSU, UCSB.
- **Fizz** (campus social app): raised ~$41.5M, showing investors pay for campus-network apps. It also had serious moderation and privacy problems, a lesson for us.

**How we stand out:** per-school deadlines and portal links, dorm preferences, suite groups, and a season-based mode switch (housing → campus social) that keeps users after they've found a roommate.

---

## 2. Feature list, ranked by likely revenue impact

### MVP (ship before Feb 2027 housing windows)
1. **Profile:** school, start term (Fall 2027 / Spring 2028), major, dorm wish-list (ranked), photos, bio, Instagram/Snap handle.
2. **Lifestyle quiz → compatibility %** (~15 questions; deal-breakers are hard filters).
3. **Swipe + mutual match → in-app chat.**
4. **Phone number exchange, only after mutual match** (a "Share my number" button). Your idea, made safe. A number shown to every stranger invites spam, scams and harassment, mostly aimed at 17–18 year olds.
5. **School page:** housing portal link, list of dorms, and key dates (application opens, roommate-request window, room selection).
6. **Deadline push notifications** ("Your roommate request window closes in 3 days. Did you both request each other?").
7. **Verification badge:** school email, or an upload of the admission/deposit confirmation. Manual review at first.
8. **Report / block / age 17+.**

### V1.5 (spring 2027)
9. **Squads:** build a suite group of 2–6.
10. **Shared dorm checklist:** "Who's bringing the mini-fridge / TV / rug?" with affiliate links (see revenue below).
11. **"Matched!" share card** for Instagram/TikTok stories, so the app markets itself. ✅ Built, with a personal invite code on every card. Next: count sign-ups per code and reward people who invite friends.

### V2: Campus mode (live by Aug 2027 move-in)
12. **Mode switch on a schedule:** based on the start term the user picked, the app changes from **Housing mode** to **Campus mode** about 2 weeks before move-in.
13. Campus mode: events feed (school events, club fairs, game days), hangout plans ("going to the dining hall at 6, who's in"), roommate/floor group chats, local deals.
14. **Bars/parties need age gating:** 21+ venues only shown to ID-verified 21+ users. Promoting underage drinking or private parties is a legal and App Store risk. Start with school events, restaurants, game watch parties, and 18+ venues.

---

## 3. Seasonal calendar (for a Fall start)

| When | App mode | What users do |
|---|---|---|
| Oct–Nov (senior year) | Housing: early | Early admits create profiles, browse |
| **Dec–Mar** | **Housing: peak** | Deposits paid, housing applications open, **roommate-request windows**: the money window |
| Apr–May | Housing: late | Room selection slots, regular-decision admits, squads |
| Jun–Jul | Prep | Dorm checklist, shopping (affiliate revenue), group chats |
| Aug → | **Campus mode** | Move-in, hangouts, events, local deals |
| Oct–Nov (sophomore year) | Housing: returning | Upperclass housing and off-campus apartments/subleases (a second housing season every year) |

Spring-start students (picked "Spring 2028") run the same cycle about 5 months later.

**Timing note:** it's Dec 2026 right now, so the Class of 2031 (Fall 2027) is in housing season. Shipping an MVP at 1–3 schools by early February catches the roommate-request windows.

---

## 4. How this makes thousands of dollars

**Strategy: cheap and high volume.** A roommate app gets better the more people are on it, so a low price that brings in more users (and more payers) beats a high price with few buyers.

| Revenue stream | Price | Notes |
|---|---|---|
| **Roomie+ subscription** | **$1.99/month** (or $0.99/month launch promo) | See who liked you, unlimited swipes, dorm and sleep-schedule filters, read receipts. Cheap enough that students don't think twice. Cancel anytime. |
| **Boosts** | **$0.99 each** | Top of the stack for 24h. Cheap enough to buy many times, especially during deadline weeks. |
| **Dorm shopping affiliate** | 1–8% commission | Students spend about **$12.8B** a year on dorm/apartment furnishings (NRF). Free to users, so it doesn't slow growth. |
| **Local business sponsors** (Campus mode) | $50–$300/mo per business | Pizza places, gyms, apartment complexes near campus |
| **Off-campus apartment / sublease leads** | $25–$100 per lead, or listing fees | Highest value per user |
| Later: **B2B to schools/private dorms** | $2k–$20k/yr per school | Once you have traction |

**Keep the free tier generous** (swiping, matching, chat, school page, deadline reminders). Paid features are extras, never the basics, so everyone joins and the matching pool stays big.

### Things to know about $1–2 pricing
- **App store cut:** Apple and Google take 15% (Small Business Program). $1.99 → about **$1.69** to you; $0.99 → about **$0.84**.
- **Seasonal product:** most people cancel after they lock in a roommate. Plan on about 3–4 paid months per subscriber in housing season, then they may resubscribe for Campus mode in the fall.
- **Price floor:** $0.99 is the lowest tier on both stores.

### Example math (one season, 3 schools)
- 6,000 users
- 15% subscribe at $1.99/mo (a low price should convert better than a $9.99 pass) = 900 subscribers × 3.5 months × $1.69 ≈ **$5,300**
- Boosts: 20% buy about 3 at $0.99 → 1,200 users × 3 × $0.84 ≈ **$3,000**
- Affiliate: 1,500 shoppers × $150 average cart × 4% ≈ **$9,000**
- **≈ $17,000** after app store fees, and more users makes matching better, which brings in more users. Each added school adds roughly $5–6k.

These are assumptions, not data. Test conversion at the first launch school and adjust (for example, try $0.99 vs $1.99 at two different schools).

---

## 5. Housing portal research: seed data

Every school differs, so build a `schools` table (name, portal URL, dorm list, key dates, max roommate group size, whether roommate requests must be mutual). Start with these confirmed sources:

| School | Housing info |
|---|---|
| LSU | Freshman applications opened Dec 1. https://www.lsu.edu/housing/about/blog/2026/11/freshmanappsopening.php |
| Univ. of Alabama | Uses RoomSync for roommate requests. https://housing.sl.ua.edu/incoming-students/freshman-room-assignment/ |
| UT Austin | https://housing.utexas.edu/housing/residence-halls/residence-hall-application-process/future-residents/room-assignments |
| Univ. of Nevada, Reno | Roommate matching timeline. https://www.unr.edu/housing/apply/timeline/roommate-matching |
| UCF | https://www.housing.ucf.edu/org_groups/room-and-roommates |
| USF | https://www.usf.edu/housing/housing-application/incoming-student-room-selection.aspx |
| FIU | https://housing.fiu.edu/apply/first-year-room-selection/ |
| FSU | https://housing.fsu.edu/node/856 |
| Univ. of Delaware | https://www.udel.edu/students/reslife/apply-for-housing/first-year/ |
| UConn | https://campushousing.uconn.edu/?p=577 |
| UVM | https://www.uvm.edu/housingdining/first-year-process-and-room-selection |
| Cal Poly Pomona | https://cpp.edu/housing/futureresidents/datesandtimeline.shtml |

Common pattern: **admission deposit → housing application/contract → roommate request (often must be mutual, often limited to pairs) → room selection slot by application date.** Students who skip it get assigned randomly. That's the pain point we sell against.

Pick 1–3 launch schools you or your friends are connected to, and fill in all of their dorms and dates by hand. That beats thin data for 500 schools.

---

## 6. Suggested tech stack
- **Expo (React Native)**: one codebase for iOS and Android
- **Supabase**: auth (email/phone), Postgres (users, schools, dorms, swipes, matches), realtime chat, storage for photos
- **Stripe Checkout**: Roomie+ subscription and boosts on the web app (Apple Pay, Google Pay, cards); no App Store needed
- **Expo push notifications** for deadline reminders
- Moderation: photo review queue, report/block, rate limits on new accounts

## 7. Next steps
1. Pick launch schools.
2. Build the MVP (profiles → quiz → swipe → match → chat → school page with portal link and dates).
3. Seed each launch school by posting in its Class of 2031 pages, Reddit and TikTok.
4. Turn on Roomie+ ($1.99/mo), $0.99 boosts and the affiliate checklist.
5. Build Campus mode over the summer, before August move-in.


---

## 8. Build status (December 2026)

From the growth and money plan, now in the app:
1. **Growth at 3 high schools:** class counts, senior group chat invite, ambassadors, "We matched" story cards with invite links ✅
2. **Free core, paid extras:** swiping, matching, chat and deadlines free; Roomie+ $1.99/mo; $0.99 boosts promoted in deadline weeks ✅
3. **Dorm shopping checklist** with Amazon/Target affiliate links and a parent shopping page ✅
4. **Deadline reminders** as phone notifications ✅
6. **Campus mode revenue:** sponsored local deals, apartment leads, subleases, next-year apartment matching ✅
7. **Selling to schools/private dorms:** partners page + `school_stats` database view for real launch numbers ✅

Not changed on purpose: "see who liked you" (already part of Roomie+) and trust and safety (#5) were left out of this round.
