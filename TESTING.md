# Testing the academy and the cohort portal

This site has two parts. Both run on built-in demo data in your browser: no backend, nothing to set up.

| Part | Address | Sign in at |
| --- | --- | --- |
| ROTAGI Academy (self-paced courses) | `/academy` | `/login` |
| Cohort portal (live training cohorts) | `/cohort` | `/cohort/login` |

## Demo accounts

The sign-in pages show a **Demo accounts for testing** panel. It lists every role with its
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
| Administrator | `testadmin` | Everything, plus Accounts, Audit log, Help articles |
| Programme Manager | `testmanager` | Today, Cohorts (applications, bulk decisions, copy a cohort), help desk, reports |
| Facilitator | `testfacilitator` | Sessions and registers, reviewing hand-ins with scores and rubrics |
| Content Editor | `testeditor` | Help articles and resources |
| Report Viewer | `testviewer` | Reports only |
| Child Protection | `testsafeguard` | Concerns |
| Finance | `testfinance` | Payments |

The first time each account signs in, a short spotlight tour and the onboarding video play. Replay them any time
from the account menu → **Take the tour again**.

Every demo account's password is `rotagi-demo` (they exist only in your browser).

## Your changes and starting again

Whatever you do (enrol, hand in work, review, apply, pay, report a concern) is saved in **your browser only**: other
testers don't see it, and it stays when you come back. **Reset demo data** on the home page puts everything back as
it started and signs you out. Dates move with the calendar, so "next session" is always upcoming.

## Links that would arrive by email

The demo sends no email. Open these directly instead:

| What | Address |
| --- | --- |
| An application with an offer to accept | `/cohort/application/demo-offer` |
| An application asking for a fee waiver | `/cohort/application/demo-waiver` |
| A child's application waiting for a guardian | `/cohort/application/demo-child` |
| A guardian's consent page | `/cohort/consent/demo-guardian` |
| Activating a new account | `/cohort/activate/demo-activate` |
| Checking a cohort certificate | `/cohort/verify/7F3A9C2E5B1D` |
| Academy: forgot password | the reset link is shown on the page instead of emailed |

Payments go through a simulated provider: pick paid or failed on its page.

## Using the real APIs instead

Build with `NEXT_PUBLIC_DATA=live` and set `LMS_API_URL` and `COHORT_API_URL` (see `.env.example`). Then the demo
panel shows only under `npm run dev`, or with `NEXT_PUBLIC_DEMO_LOGINS=on` on a test deployment, using the passwords
each test API gave its seeded accounts. **Never set `NEXT_PUBLIC_DEMO_LOGINS=on` on a live site.**
