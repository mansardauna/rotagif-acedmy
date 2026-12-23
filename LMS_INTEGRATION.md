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

## Sign-in

For now LMS accounts are separate from main-site accounts: people sign in at `/academy/login`. One shared sign-in
(the LMS accepting the main backend's login) is the natural next step.
