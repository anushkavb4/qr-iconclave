# Iconclave QR Registration

Tiny Next.js app for on-site external participant registration. Scan QR → fill name + phone → stored on the backend.

## Pages

- `/` — shows the QR code pointing at `/register`. Project this on a screen or print it.
- `/register` — form with name + phone.
- `/admin` — password-protected list of registrations with CSV export. Auto-refreshes every 5s.

## Local run

```bash
npm install
npm run dev
```

Open http://localhost:3000

The admin password is read from `.env.local` (`ADMIN_PASSWORD`). Default is `iconclave-admin` — **change this before using live.**

## How the QR works

The home page generates a QR for `${NEXT_PUBLIC_BASE_URL}/register`. If that env var is empty (local dev) it auto-detects from the request host.

For an in-venue setup where attendees are on the same Wi-Fi, start the dev server and set `NEXT_PUBLIC_BASE_URL` to your laptop's LAN IP (e.g. `http://192.168.1.23:3000`). Restart the server after changing env vars.

## Storage

Two backends, picked automatically by [lib/storage.ts](lib/storage.ts):

- **Local (no env vars)** — JSON file at `data/registrations.json`. Created on first submission, gitignored.
- **Production (`POSTGRES_URL` set)** — Vercel Postgres. The `registrations` table is auto-created on first access via `CREATE TABLE IF NOT EXISTS`, no migration step needed.

## Deploy to Vercel (free)

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   gh repo create qr-iconclave --private --source . --push
   ```
2. **Import on Vercel** — vercel.com → Add New → Project → pick the repo → Deploy. First deploy will succeed; the DB isn't connected yet, so `/register` submissions will error — that's fine, fix it next.
3. **Create the database** — in the Vercel project dashboard: **Storage** → **Create Database** → **Postgres** → pick a region near your event → Connect to this project. Vercel auto-injects `POSTGRES_URL` (and friends) as env vars.
4. **Set the other env vars** — Project Settings → Environment Variables:
   - `ADMIN_PASSWORD` — strong password for `/admin`.
   - `NEXT_PUBLIC_BASE_URL` — your deployed URL, e.g. `https://qr-iconclave.vercel.app`. You'll know it after step 2.
5. **Redeploy** — Deployments tab → latest deployment → **⋯** → Redeploy. Env var and DB changes need a new build to take effect.
6. **Verify**
   - Open `https://<your-app>.vercel.app/` — the QR should encode `https://<your-app>.vercel.app/register`.
   - Submit a test entry at `/register`.
   - Log into `/admin` with your password — the entry should appear.

### Local dev against the real DB (optional)

If you want to test Postgres locally before event day:

```bash
npm i -g vercel
vercel link                 # pick the project
vercel env pull .env.local  # downloads POSTGRES_URL into .env.local
npm run dev
```

Remove `POSTGRES_URL` from `.env.local` to go back to the JSON-file backend.

## Phone validation

Client and server both strip non-digits and require at least 10 digits. Duplicates (same phone) are rejected with 409.
