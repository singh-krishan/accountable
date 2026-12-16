The MVP is built (plan phases 0–9). Every test in `docs/changes/mvp/plan.md` section 4 has been written and passes. Nothing is committed yet.

## Run it

You need Node.js 24 or later and [uv](https://docs.astral.sh/uv/). uv downloads Python 3.12 by itself.

```
npm install        # once
npm run dev        # backend on :8000, web page on http://localhost:5173
npm run seed       # put the sample data back (deletes your changes)
npm test           # backend, frontend and end-to-end tests
npm run check      # every check: formatting, lint, types, secrets and all tests
```

- `npm run check` also needs [gitleaks](https://github.com/gitleaks/gitleaks) installed (on a Mac, `brew install gitleaks`). Everything else it uses comes with `npm install` and `uv sync`.

- `npm run dev` checks Node, uv and both ports first. If anything is missing or a port is busy, it says so in plain words.
- The data lives in `data/accountable.db`, which git ignores. A new database is seeded with the sample data, but an existing one is never reseeded unless you run `npm run seed`.
- The end-to-end tests use their own database in the system temp folder and their own ports (API 8765, web 5799). They never touch your data or a copy of the app you already have running.

## Tests (2026-12-09)

| Suite | Count | Command |
|---|---|---|
| Backend (pytest) | 99 passed | `npm run test:backend` |
| Frontend unit (Vitest, after `tsc`) | 47 passed | `npm run test:frontend` |
| End-to-end (Playwright in Chrome) | 33 passed | `npm run test:e2e` |

`npm test` runs all three suites even if one fails, prints a PASS or FAIL summary, and exits with 1 if any test failed (checked with a test made to fail). A test marked `.only` fails the run instead of quietly skipping the rest. The full suite passed on its last run (2026-12-11). The pipeline spec passed three runs in a row. Every end-to-end test fails if the browser console shows an error.

## What each phase delivered

- **1. Scaffold:** a root npm workspace with `frontend/`, the uv project at the root and the setup check. Playwright uses Chrome, and its fixture resets the data before each test.
- **2. Data and rules:** SQLite tables through SQLAlchemy Core. Stage rules live in `backend/app/services/` and cover probabilities, the Won or Lost close date, stage-change activities, board positions 0..n-1, cascade deletes with counts, timelines, the dashboard figures and the 25-deal sample data.
- **3. API:** FastAPI routers for organizations, contacts, deals (including `/move`), activities and the dashboard. Errors come back as 422 with a message for each field, or 404 or 409.
- **4. Frontend foundation:** the sidebar shell, brand tokens, formatting, a shared table with search and sort, form dialogs, the delete confirmation that counts what goes with a record, and the TanStack Query hooks.
- **5. Records:** list and record pages for organizations, contacts and deals, and forms that check required fields and show the server's field errors.
- **6. Activities:** log a note, call or email on a contact or deal. Edit, delete or tick a follow-up done. A deal's activities also show on its main contact's timeline.
- **7. Pipeline:** six columns with Won and Lost after a gap. Won and Lost show their latest 4 cards, with "Show all". Totals cover each column and the open pipeline, late cards are marked, and each column has "Add deal". You can drag with the mouse or move with the keyboard: left and right change the stage, up and down change the order. Moves show at once and go back if the save fails.
- **8. Dashboard:** built to mockup A. It has KPI tiles, revenue won by month, deals won and lost by month, the funnel, follow-ups with a done tick box, and recent activity.
- **9. Proof and polish:** the full test run, a walkthrough by hand, a contrast check and this file.

## Walkthrough by hand (2026-12-09, Chrome, 1440×900)

I checked every section against the spec, mockup A and the brand. I also looked at the form errors, the delete confirmation, a drag in progress, a timeline, the not-found page and a deleted record's page. Problems found and fixed:

- **The board could freeze mid-drag.** Holding a card on the line between two columns made it flip back and forth until React stopped with "Maximum update depth exceeded". The board now uses the collision approach from dnd-kit's multi-container example. A new test in `e2e/pipeline.spec.ts` sweeps a card slowly across every column. It fails on the old code and passes now.
- **Moving a card with the keyboard didn't work.** The right arrow found the nearest target, which was in the same column. The board now has its own key handling, and the test checks the screen-reader announcements.
- **The follow-up tick box lagged.** It changed only after the save, so it felt unresponsive. It now ticks at once.
- **Layout:** money and dates no longer wrap in tables. The pipeline fits all six columns at 1440 px. The contact page's deals table drops Probability and Expected so it fits. The card being dragged no longer shows the link hover style. The won/lost chart legend lists Won first.
- **Contrast (WCAG AA, 4.5:1 for small text):**

  | What | Before | After | Change |
  |---|---|---|---|
  | Muted text | 4.07 | 4.94 | opacity 0.65 → 0.72 |
  | Chart axis labels | 3.26 | 4.94 | same muted ink |
  | Sidebar footer | 3.26 | 5.09 | brighter |
  | Cerulean as text, and the white-on-Cerulean "New" badge | 3.96 | 5.37 | `#0E7396` |
  | White on Raspberry: Late and Overdue badges, the delete button | 3.62 | 4.53 | `#D63A60` |

  The bright brand colours are unchanged for dots, bars and chart lines. All other text pairs already passed, for example Midnight on Sea Green at 6.4:1.

## Where the build differs from the plan

- **Test ports:** the end-to-end tests use 8765 and 5799, not 8100 and 5174, because 5174 was in use on this machine.
- **No `e2e/global-setup.ts`:** the backend seeds a new database itself, and the fixture resets the data before each test through `POST /api/test/reset`. That endpoint only exists when `ACCOUNTABLE_ENABLE_RESET=1`, which only the test server sets.
- **"Restarting the backend keeps changes":** `persistence.spec.ts` starts a second backend on the same database file and reads the change back.

## Known limits

- **Ports:** `npm run dev` always uses ports 8000 and 5173. On this machine both were in use by other projects during the build: stock_journal's Vite server and a Python server. The setup check says which port is busy, but you have to stop the other program.
- **Opening a deleted record's link:** the page says "Deal not found." Chrome also logs the 404 in its console. That's expected and only happens for a record that no longer exists.
- **Screen sizes:** I only checked the layout at desktop width (1440 px).

## History

- 2026-12-07: `docs/intent.md` updated after an interview: cascade deletes, stage probabilities, required fields, timelines, 12-month dashboard range, sample data size, brand skill location and the close date set on Won or Lost. The brand skill moved to `.claude/skills/brand/SKILL.md`.
- 2026-12-07: `docs/spec.md` written: requirements and design for the MVP, with the open concerns and the decisions taken on them listed at the top.
- 2026-12-07: Three dashboard and pipeline mockups (A, B, C) in `docs/mockups/`, as HTML with Playwright screenshots.
- 2026-12-09: `docs/plan.md` written: files that change, ten phases of work (0–9), risks and the tests that prove it.
- 2026-12-09: Phase 0 decided: mockup A, Won and Lost columns show their latest 4 with "Show all" (spec P-6), and 25 sample deals.
- 2026-12-09: Phases 1–9 built and tested, as above.
- 2026-12-11: `npm test` now runs every suite before reporting (`scripts/test-all.mjs`). `.only` is refused. The end-to-end tests start even when another copy of the app's dev server is running (Vite `--bypass-lock`). Testing rules added to `AGENTS.md`.
- 2026-12-11: Compared the dashboard and pipeline with mockup A in Chrome (1440×900) and fixed the differences: the long date in the dashboard header, text cut off without "…" in follow-ups and recent activity, an activity-type icon on each follow-up, headroom in the won/lost chart, a solid dot for this month on the revenue chart, six equal board columns, and Won and Lost cards at reduced emphasis (spec). Left as built because the spec says otherwise: 10 recent activities (DB-6) and expected revenue on the Won and Lost headers (P-6). Not built: the mockup's search box on the board, which the spec doesn't ask for.
- 2026-12-11: Fixed the findings of the review against `docs/REVIEW.md`:
  - Moving a contact to another organization, or to none, now removes them as main contact from their deals at the old one, so those deals can still be edited and deleting the new organization no longer takes them. The contact form warns before you save (spec concern 5).
  - A failed move on the board now says why, and the card goes back (P-3). So do a failed follow-up tick and a failed activity delete. Deleting an activity also confirms with "Activity deleted".
  - Won and Lost now show their latest 4 deals by close date, in board order (P-6). A card just dropped stays in view.
  - The delete confirmation names the deals that go, most valuable first, up to five (spec concern 4).
  - The end-to-end tests now fail if they can't reset the data before a test.
  - `docs/plan.md` and `docs/spec.md` now record what changed during the build: the test ports, the reset endpoint, how `npm test` runs, and the extra figures in the dashboard's tile notes.
  - `npm test`: 102 backend, 54 frontend unit and 33 end-to-end tests pass.
- 2026-12-16: Docs reorganized for future changes. `docs/intent.md` and `docs/plan.md` moved to `docs/changes/mvp/`. `docs/spec.md` rewritten to describe the whole product as it stands, with the problem statement, users and constraints brought in from the intent, and the build-time facts (tokens, board layout, test setup) folded in. Concern numbers, requirement IDs and section numbers are unchanged because code and tests cite them; the MVP build order was dropped (it's in the MVP plan). `AGENTS.md` now says to read the spec first and only the current change's folder. `docs/REVIEW.md` flags code the spec doesn't describe. No code changed.
- 2026-12-16: `AGENTS.md` points to `docs/STANDARDS.md`, the coding standards, and `docs/REVIEW.md` has a pass that checks every change against them.
- 2026-12-16: Quality checks added. `npm run check` runs Prettier, ESLint (TypeScript, React Hooks, jsx-a11y), `ruff format` and `ruff check`, a complexity limit of 15 per function, `tsc`, `ty`, gitleaks and `npm test` with 80% unit coverage; `npm run check:quick` leaves out the end-to-end tests and `npm run format` fixes formatting. What the checks found was fixed without weakening a rule:
  - **A bug the new unit tests found:** deleting a deal or contact from a contact's or organization's page sent the delete to the wrong kind of record (for example `DELETE /api/contacts/7` for deal 7), because the confirmation dialog reset its kind as it closed while the delete was still starting. The kind now travels with the id in the delete itself.
  - Form dialogs mount their form only while open, so they no longer reset themselves in an effect (and five `eslint-disable` comments went), and focus moves to the first field without `autoFocus`. The pipeline adjusts its drag state while rendering, and reads its columns through a ref set in a layout effect.
  - Backend: inserts return their id with `RETURNING`, FastAPI bodies use `Annotated`, and ty's type errors are fixed. ruff formatted 16 files and Prettier 60.
  - Frontend unit coverage went from 49% to 94% of lines (87% of branches) with tests for every page, the dashboard charts, the activity forms, keyboard moves on the board and `App`. Backend coverage is 96%.
  - Left as it is: ESLint warns (`react-hooks/incompatible-library`) that the React Compiler would skip `DataTable` because of TanStack Table. The app doesn't use the React Compiler, and the warning doesn't fail the check.

