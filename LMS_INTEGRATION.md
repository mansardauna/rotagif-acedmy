# ROTAGI Academy (the LMS) inside rotagif.com

The self-paced learning app lives under **`/academy`** on this site. Its pages, styles and helpers come from
[`ROTAGIF/rotagi-programme-lms`](https://github.com/ROTAGIF/rotagi-programme-lms) (`web/`), and it keeps its own API and
database: the LMS server in that repo (`server/`). Nothing in the main backend (`ROTAGIF-Backend-codebase`) changes.

Why a separate API: the main backend has programs, modules and lessons, but no quizzes, assignments, per-learner
certificates, guardian consent, instructor and approver roles, reports or audit log. The LMS server has all of them.
Both define `users` and `lessons` collections with different shapes, so they must not share a database.

## Where things are

| Path | What |
|---|---|
| `app/academy/**` | The LMS pages: dashboard, catalogue, courses, lessons, certificates, course management, accounts, reports, child protection, sign-in and registration |
| `app/academy/layout.tsx` | Wraps every LMS page in `.lms` and the LMS shell (icon rail for signed-in people, its own small header for visitors) |
| `app/academy/lms.css` | LMS styles, imported by `app/globals.css`. Every rule is scoped to `.lms`, so nothing reaches the main site |
| `components/lms/**`, `lib/lms/**` | LMS components and helpers |
| `lib/lms/nav.ts`, `components/lms/Link.tsx` | Add and strip the `/academy` base, so LMS code keeps writing paths like `/dashboard` |
| `public/lms/` | LMS logo and photo |

The old placeholder learner dashboard (`/program/[slug]/dashboard` and `/courses`) now redirects to `/academy`, the header
has an **Academy** link, and `/our-programs/rotagi-lms` redirects to `/academy`.

## How requests reach the LMS

The browser only talks to this site. `next.config.ts` passes `/lms-api/*` through to the LMS server's `/api/*`, so the LMS
sign-in cookie (`lms_sid`) is first-party and the Content Security Policy needs no new `connect-src`. The CSP now also
allows YouTube (`script-src`, `frame-src`, `img-src`) for lesson videos.

## Settings

This site:

| Variable | Example | Meaning |
|---|---|---|
| `LMS_API_URL` | `http://127.0.0.1:4100` (default) | Where the LMS server listens. Read at build and start time by `next.config.ts` |
| `NEXT_PUBLIC_LMS_DEV_PASSWORD` | local seed password, in `.env.local` only | Local development only: shows one-click test-account buttons on `/academy/login`. Ignored outside `next dev`; never set it in production |

The LMS server (see its README):

| Variable | Example | Meaning |
|---|---|---|
| `WEB_ORIGIN` | `https://www.rotagif.com` | This site's origin. The LMS refuses changes from any other origin |
| `WEB_BASE_PATH` | `/academy` | Puts `/academy` into links in emails (password reset, guardian consent, certificate checks) |
| `SITE_API_URL` | `https://<main API host>` | The main rotagif.com API. Turns on one shared sign-in (below). Empty turns it off |
| `REMINDERS` | `on` (default) or `off` | The weekly "your next lesson is waiting" email |

## Run it locally

1. LMS server, from the LMS repo (Node 22+):
   ```bash
   WEB_ORIGIN=http://localhost:3000 WEB_BASE_PATH=/academy npm run dev:api
   ```
   Test accounts and their local password are in `server/src/seed.js`. Staff accounts ask for two-step sign-in on first
   use; for local testing only, add `MFA_EXEMPT_ROLES=admin,author,publisher,safeguarding,viewer`.
2. This site: `npm run dev`, then open http://localhost:3000/academy.

## Welcome video and tour

New visitors and learners get a first-visit spotlight tour (`components/lms/Tour.tsx`), once per person and role,
replayable from the account menu. An administrator can set a short welcome video under **Admin → Academy settings**;
it shows on the academy landing page and as the tour's first step. Like lesson videos, it must be approved in the
content register first, and it disappears if that entry is retired.

## Sign-in: one account for rotagif.com and the academy

Someone signed in on rotagif.com (its token is in `localStorage.accessToken`) does not need a second account:

- `/academy/login` and `/academy/register` show **Continue with your rotagif.com account**. Without a rotagif.com sign-in
  it goes to `/login?next=/academy/login?site=1`, and `LoginForm` comes straight back afterwards.
- The academy server asks the main API's `GET /auth/me` (in `ROTAGIF-Backend-codebase`, branch
  `feature/academy-shared-sign-in`) who the token belongs to. The academy never reads or stores the token itself.
- A first visit goes to `/academy/join` for a date of birth and the terms; under 18 asks for a parent or guardian, the
  same consent as registering directly. Name and verified email come from rotagif.com.
- After that, opening any academy page signs them in quietly. Signing out of the academy stops this for the rest of the
  browser session.
- Staff accounts never sign in this way; they keep their academy password and two-step code.

Academy-only accounts (including children with a username) still sign in with the form as before.

## Light data, badges, QR and emails

- **Data saver** (on each lesson; on by default when the phone asks to save data or is on 2G): videos wait for a tap,
  the transcript opens by itself, and **Download lesson text** saves the lesson as a `.txt`. Audio files an instructor
  lists as resources (`.mp3`, `.m4a`, …) play in the page. YouTube's embedded player cannot be forced to play sound
  only or a lower quality, so these are the light options.
- **Streak and badges** on the learner dashboard: a weekly streak and ten badges, one for each pathway stage.
- **QR code** on each certificate, opening its public check page (drawn in the page, so it prints sharp).
- **Emails** for reviewed work, extra quiz attempts, certificates and weekly reminders. Learners choose at
  `/academy/notifications` (account menu → Email settings).
