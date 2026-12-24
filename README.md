# ROTAGI Academy and Cohorts (demo)

**ROTAGI Academy** (`/academy`, self-paced courses) and the **ROTAGI cohort portal** (`/cohort`, live training
cohorts), for African girls and young women. This copy runs **with no backend**: every page works on built-in sample
data held in the visitor's own browser, so testers can sign in as any role and try every feature.

## 🧪 For testers

Open the site, pick the academy or the cohort portal, and use **Sign in with a demo account**. Each sign-in page
lists every role with one-click sign-in. See **[TESTING.md](./TESTING.md)** for the accounts and what each role sees.

Anything you change is saved only in your browser. **Reset demo data** on the home page starts again.

## 🛠️ Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start
```

Nothing needs setting up. Deploy it anywhere that runs Next.js (for example Vercel) with no environment variables.

## How the demo data works

- `lib/demo/core.ts`: a small in-browser "server" (Express-like routes) and a store kept in `localStorage`.
- `lib/demo/lms/*`: the academy's API, mirrored from `rotagi-programme-lms/server`, with its seed data in `seed.ts`.
- `lib/demo/cohort/*`: the cohort portal's API, mirrored from `rotagi-cohort-portal/server`, with its seed data in `seed.ts`.
- `lib/lms/api.ts` and `lib/cohort/api.ts` send every request there. Files the real APIs would make (calendar,
  CSV exports, uploads) are made in the browser.

No emails are sent and payments use a simulated provider. Links that would arrive by email are listed in TESTING.md.

To use the real APIs instead, set `NEXT_PUBLIC_DATA=live` and the settings in `.env.example`
(see [LMS_INTEGRATION.md](./LMS_INTEGRATION.md)).

## 🚀 Stack

Next.js 16 (App Router), React 19, Tailwind CSS 4, Lucide icons.

## Project structure

```text
app/
  page.tsx              # Entry page: links to the academy and the cohort portal
  (academy-auth)/       # /login and /signup for the academy
  academy/              # ROTAGI Academy
  cohort/               # Cohort portal
components/lms, components/cohort   # Each part's components
lib/lms, lib/cohort                 # Each part's API client, paths and helpers
lib/demo                            # The built-in demo data and API
public/                             # Images, the onboarding videos
```
