# Testing the academy and the cohort portal

This site contains three parts that testers usually check:

| Part | Address | Sign in at |
| --- | --- | --- |
| ROTAGI Academy (self-paced courses) | `/academy` | `/login` |
| Cohort portal (live training cohorts) | `/cohort` | `/cohort/login` |
| Admin dashboard (main website CMS) | `/admin` | `/admin` |

## Demo accounts

On a test deployment, the sign-in pages show a **Demo accounts for testing** panel. It lists every role with its
username, the shared password and a copy button, and **Sign in →** signs you in as that role in one click.

**Academy** (`/login`)

| Role | Username |
| --- | --- |
| Learner | `testlearner` |
| Instructor | `testinstructor` |
| Course Approver | `testapprover` |
| Administrator | `testadmin` |
| Child Protection | `testsafeguard` |
| Report Viewer | `testviewer` |

**Cohort portal** (`/cohort/login`)

| Role | Username | What to look at |
| --- | --- | --- |
| Participant | `testlearner` | Overview, Get ready, sessions, attendance, tasks, My project, community, map, help, certificate |
| Administrator | `testadmin` | Everything, plus Accounts, Audit log, Help articles and "Earlier cohort portals" |
| Programme Manager | `testmanager` | Today, Cohorts (applications, bulk decisions, copy a cohort), help desk, reports |
| Facilitator | `testfacilitator` | Sessions and registers, reviewing hand-ins with scores and rubrics |
| Content Editor | `testeditor` | Help articles and resources |
| Report Viewer | `testviewer` | Reports only |
| Child Protection | `testsafeguard` | Concerns |
| Finance | `testfinance` | Payments |

The first time each account signs in, a short spotlight tour and the onboarding video play. Replay them any time
from the account menu → **Take the tour again**.

## Turning the demo accounts on

The panel shows in two cases only:

- **Locally**, under `npm run dev`, when `.env.local` has `NEXT_PUBLIC_LMS_DEV_PASSWORD` and
  `NEXT_PUBLIC_COHORT_DEV_PASSWORD`.
- **On a test deployment** built with `NEXT_PUBLIC_DEMO_LOGINS=on` and those two passwords set in the hosting settings.

The passwords are the ones each test API gave its seeded accounts (`server/src/seed.js` in
`rotagi-programme-lms` and `rotagi-cohort-portal`). They are never stored in this repository. See `.env.example`.

> **Never set `NEXT_PUBLIC_DEMO_LOGINS=on` on the live site.** Anyone opening the sign-in page would see the demo
> password, and the accounts only exist in test databases anyway.

### What the APIs need

- The academy API and the cohort portal API must be running with their test data (`npm run dev:api` in each repo
  seeds the accounts). Point `LMS_API_URL` and `COHORT_API_URL` at them.
- Cohort staff accounts normally need an authenticator app. For a test API, start it with
  `MFA_EXEMPT_ROLES=admin,manager,facilitator,editor,viewer,safeguarding,finance` so testers can sign straight in.
- The cohort API must allow the site's address: `WEB_ORIGIN=https://<test site>` and `WEB_BASE_PATH=/cohort`.
- "Earlier cohort portals" uses the main rotagif.com API. It needs a test admin there
  (`testadmin@example.test`, or the address in `NEXT_PUBLIC_DEMO_SITE_ADMIN`) with the same demo password.

## Running everything locally

```bash
cp .env.example .env.local   # then fill in the two demo passwords
npm install
npm run dev                  # http://localhost:3000
```

Start the two APIs from their own repositories with `npm run dev:api`. Then open `/login` or `/cohort/login` and pick
a role.
