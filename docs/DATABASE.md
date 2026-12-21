# Real users: the database (Supabase)

ROOMIE is connected to the Supabase project `imhhufmqhoangeazlock`. Sign-up,
the swipe deck, matches, chat and block/report now go through it, so real
people see each other. You do two things in Supabase, once:

## 1. Create the tables (2 minutes)

1. supabase.com → your project → **SQL Editor** (left side) → **New query**.
2. Open [`app/supabase/schema.sql`](../app/supabase/schema.sql) on GitHub, press the **copy** button
   (top right of the file), paste it into the editor and press **Run**.
3. It should say **Success. No rows returned**. Run it only once (a second run says the tables already exist, which is fine).

## 2. Turn on sign-in without a password

**Authentication → Sign In / Providers** → turn on **Allow anonymous sign-ins** → **Save**.

People don't make a password: the app signs them in quietly the first time they
open it and remembers them on that phone. (Logging in on a second phone comes later, with
phone or email codes.)

## That's it

Push to GitHub, and Railway/Vercel rebuilds. Open the app on two phones, sign up as
the same school and semester, like each other, and chat.

## What's live and what's still sample data

| Live (real people) | Still on the phone or sample data |
|---|---|
| Profiles, swipe deck (same school + semester, or same apartment area) | Verified badges (codes aren't really texted or emailed yet) |
| Matches, chat, "Share my number" | Groups, open groups, roommate agreements, who's-bringing-what |
| Block and report | "Where's everyone going?", invite counts, leaderboard |

## Privacy (how the rules work)

- Nobody can list every profile. You only get the people in **your** pool and **your** matches.
- Phone numbers sit in a separate table only their owner can read. They're shared only when
  someone taps **Share my number** in a chat.
- Only the two people in a match can read or send its messages. Blocking stops both.
- "Start over" on the Me tab deletes the account's profile, swipes, matches and chats.

## Seeing your numbers

SQL Editor → run `select * from school_stats;` (sign-ups by high school and college) or
`select * from top_inviters;`. **Table Editor → reports** shows anything people reported.

## Settings

The project URL and publishable key are in `app/src/lib/backend.ts`. To use a different
project, change them there, or set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` in Railway/Vercel.
To go back to demo mode, set both to an empty value. Never put the **secret** key (`sb_secret_...`) in the app.
