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

rotagif.com's own **`/login`** and **`/signup`** are the academy's sign-in and sign-up pages, in the academy's design
(`app/(academy-auth)`, `components/lms/auth`). `/academy/login` and `/academy/register` redirect to them. Main-site
staff still use `/admin/login`.

- **`/login`** tries the academy account first, then a rotagif.com account with the same email and password (the main
  API's `POST /auth/login`, which no longer needs a programme for learners). A rotagif.com learner is then signed in to
  the academy through the main API's `GET /auth/me` (main backend branch `feature/academy-shared-sign-in`); main-site
  staff go to `/admin/dashboard`. The academy never stores the rotagif.com token itself.
- **`/signup`** creates an academy learner account and asks for a pathway.
- If this browser is already signed in on rotagif.com, both pages show **Continue with your rotagif.com account**. A
  first visit goes to `/academy/join`, which only asks for a date of birth when rotagif.com does not have one.
- After that, opening any academy page signs them in quietly. Signing out of the academy stops this for the rest of the
  browser session. Academy staff never sign in through rotagif.com; they keep their password and two-step code.

## Age rules, everywhere

The same rules apply on every way in, and the servers always check them (the forms only say so sooner):

- At least 10 years old: sign-up, rotagif.com sign-in and `/academy/join` refuse anyone younger.
- Under 18: a parent or guardian must consent before the account opens.
- Pathways: She Ignite 10–12, She Blossom 13–15, She Blaze 16–18, She Ascend 19–40. Sign-up refuses a pathway that does
  not match the date of birth (`lib/lms/age.ts` here, `server/src/lib/age.js` in the LMS).
- Courses: joining a course outside its age range is refused, with its ages in the message.
- The main backend's own `POST /auth/register` and programme enrolment already refuse the wrong age group.

## Settings

Every role has **Settings** in the rail (and in the account menu): name, password (changing it signs out other
devices), emails, data saver, the tour, and two-step sign-in for staff. Administrators also keep **Admin → Academy
settings** for the welcome video.

## Light data, badges, QR and emails

- **Data saver** (on each lesson; on by default when the phone asks to save data or is on 2G): videos wait for a tap,
  the transcript opens by itself, and **Download lesson text** saves the lesson as a `.txt`. Audio files an instructor
  lists as resources (`.mp3`, `.m4a`, …) play in the page. YouTube's embedded player cannot be forced to play sound
  only or a lower quality, so these are the light options.
- **Streak and badges** on the learner dashboard: a weekly streak and ten badges, one for each pathway stage.
- **QR code** on each certificate, opening its public check page (drawn in the page, so it prints sharp).
- **Emails** for reviewed work, extra quiz attempts, certificates and weekly reminders. Learners choose at
  `/academy/notifications` (account menu → Email settings).

## Cohorts: the cohort portal under /cohort

The live training cohorts (ROTAGIF/rotagi-cohort-portal: applications, acceptance fees, sessions, attendance, tasks,
projects, showcase and certificates) run inside rotagif.com under `/cohort`, the same way as the academy:

- Pages are in `app/cohort`, components in `components/cohort`, helpers in `lib/cohort`. Paths are written from the
  root of the portal; `lib/cohort/paths.ts` (`to()`) and `components/cohort/Link.tsx` put them under `/cohort`.
- The pages call `/cohort-api/*`, which `next.config.ts` passes to `COHORT_API_URL` (default `http://127.0.0.1:4200`),
  so the portal's `portal_sid` cookie is first-party. It does not clash with the academy's `lms_sid`.
- The design is the academy's (`app/academy/lms.css`, scoped to `.lms`): the narrow rail with tabs above the page,
  pink table headers, and the split sign-in page at `/cohort/login`. Only the `/cohort` landing page has the website's
  header and footer.
- The portal API needs `WEB_ORIGIN` set to this site's origin and `WEB_BASE_PATH=/cohort`.
- The old shared-PIN portal (`/cohort/portal/...`) redirects to `/cohort/login`. The main dashboard's cohort tools
  (`/admin/dashboard/cohort`) are kept for now, because past cohorts' attendance and certificates live there.

| Setting | Where | Example |
| --- | --- | --- |
| `COHORT_API_URL` | this site | `http://cohort-api:4200` |
| `WEB_ORIGIN` | cohort portal API | `https://rotagif.com` |
| `WEB_BASE_PATH` | cohort portal API | `/cohort` |

The layout follows the SheBuilds Learning Edition reference named in the cohort PRD, in ROTAGI colours (`app/cohort/cohort.css`):
a sidebar with grouped links and the account card at the bottom, a slim top bar with the page name, a page search (Ctrl K)
and centred pages. Learners get Overview, My training, Sessions, Attendance, Progress and tasks, My project, Community (when
turned on), Map, Resources, Certificate and Help. Staff see only the groups their roles allow. Administrators also get
Help articles and "Earlier cohort portals": the old shared-PIN CMS (`components/admin/CohortProgramEditor.tsx`), which needs
the main rotagif.com admin sign-in because its data lives on the main API.

First visit: a spotlight tour (the academy's `components/lms/Tour.tsx`, steps in `components/cohort/tour.ts`) runs once
per person and role, starting with the narrated video `public/cohort/onboarding.mp4`; it can be replayed from the account
menu. On phones and tablets it points at the menu button and shows as a sheet. After the tour, a learner with set-up steps
left sees the "Get ready" modal (`components/cohort/GetReady.tsx`) once per browser session; the overview card reopens it.
The video was made from the real screens with Remotion and ElevenLabs (premade voice Bella), like the academy's.

The learner map draws OpenStreetMap tiles with Leaflet (allowed in the CSP's `img-src`). Only adults who chose to share
their city are counted, and a city with one person shows only in its state's count.

Local test sign-in: with `NEXT_PUBLIC_COHORT_DEV_PASSWORD` in the untracked `.env.local` (the value from the portal's
`server/src/seed.js`), `/cohort/login` shows one-click buttons for every seeded role under `next dev` only.

Run it locally: in `rotagi-cohort-portal`, `WEB_ORIGIN=http://localhost:3000 WEB_BASE_PATH=/cohort npm run dev:api`,
then `npm run dev` here and open http://localhost:3000/cohort.

