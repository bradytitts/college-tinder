# Roomie: college roommate matching

Swipe to find a college roommate. Launching with seniors at Mandeville, Lakeshore and Fontainebleau High Schools.

- Product research and pricing plan: [`docs/PRODUCT_PLAN.md`](docs/PRODUCT_PLAN.md)
- Screenshots: [`docs/screenshots/`](docs/screenshots)
- App code: [`app/`](app) (Expo / React Native, iOS + Android + web)

## What works now (demo build)
- **Sign-up:** name, age (17+), high school, college, start semester, major, ranked dorm picks, 10-question lifestyle quiz, private phone number, Instagram, bio
- **Swipe:** classmates going to the same college and semester, sorted by compatibility %, showing shared dorm picks and "same high school"
- **Matches and chat:** mutual likes become matches; **"Share my number"** only inside a match, with a safety confirmation
- **Housing page:** for each college, a link to the housing portal, how roommate requests work there, a countdown to the next deadline, key dates, and the contact info
- **Roomie+ ($1.99/mo) and Boosts ($0.99):** see who liked you, unlimited swipes (free: 25/day), dorm filter. Purchases are simulated.
- **Automatic mode switch:** Housing mode → Campus mode (hangouts and events) two weeks before move-in, based on the chosen semester. It can be previewed from the Me tab.

Colleges loaded: LSU, Southeastern, UL Lafayette, Ole Miss, Alabama, Auburn, Mississippi State, Louisiana Tech (`app/src/data/schools.ts`). Dates marked "estimated" and dorm lists still need checking against each school's site.

## Run it
```bash
cd app
npm install
npx expo start      # scan the QR code with the Expo Go app on your phone
npx expo start --web
```

## Not built yet
- Real accounts and a shared database (schema ready in `app/supabase/schema.sql`), so right now data is saved only on your device and the other profiles are made-up samples
- Real payments (RevenueCat), push notifications for deadlines, photo upload, verification, report/block, squads, and the dorm shopping checklist
