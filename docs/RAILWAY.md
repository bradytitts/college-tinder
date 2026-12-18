# Run ROOMIE on Railway

The repo is one Node app: `npm run build` builds the web app into `dist/`,
and `npm start` runs `server.js`, which serves the app and the server code
in `api/` (payments, AI school matching, admin). `railway.json` already tells
Railway to do both, so there's nothing to configure.

## Deploy

1. railway.com → **New Project → Deploy from GitHub repo** → pick **college-tinder**.
2. If it asks for a branch, pick the one with the code (`main` once it's merged).
3. Wait for the build (3–5 minutes the first time).
4. Open the service → **Settings → Networking → Generate Domain**. You get a
   link like `college-tinder-production.up.railway.app`. That's the app.
   (A custom domain goes in the same place.)

That's it. The app runs in demo mode until you add keys.

## Keys (service → **Variables** tab → **New Variable**)

Same names as in [GETTING_PAID.md](GETTING_PAID.md); Railway redeploys by itself after you add them.

| Name | What it turns on |
|---|---|
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PLUS`, `STRIPE_PRICE_BOOST` | real payments (Roomie+ and boosts) |
| `STRIPE_PRICE_PARENT` | the $4.99 Parent Pass |
| `ANTHROPIC_API_KEY` | ✨ ROOMIE AI school matching |
| `ADMIN_PASSWORD` | your admin login at `/admin` (12+ characters) |

Don't set `PORT`; Railway sets it.

## Check it's working

- `https://your-link/healthz` shows `ok`.
- `https://your-link/api/config` shows `{"live":false,...}` before Stripe keys, `true` after.
- Deploy logs are under the service → **Deployments → View logs**.

## Run it on your own computer

```bash
npm install
npm run build
npm start          # http://localhost:3000
```
