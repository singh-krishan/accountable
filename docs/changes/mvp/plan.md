# Plan: building the Accountable MVP

This plan builds what `intent.md` (in this folder) asks for, as designed in `docs/spec.md`. Requirement IDs (T-1, D-3 and so on) and success criteria (SC 1–8) refer to those documents. No code has been written yet.

## 1. Files that change

Everything under `backend/`, `frontend/` and `e2e/` is new. The repo has no application code yet.

### Root

| File | Change |
|---|---|
| `package.json` | New. npm workspace for `frontend/`. Scripts: `dev`, `test`, `test:backend`, `test:frontend`, `test:e2e`, `seed`. Dev dependencies: `concurrently`, `@playwright/test`. |
| `package-lock.json` | New, generated. |
| `pyproject.toml`, `uv.lock` | New. Python 3.12. Dependencies: FastAPI, Uvicorn, SQLAlchemy and Pydantic. Development group: pytest and httpx. |
| `.python-version` | New, containing `3.12`, so uv picks the right Python. |
| `.gitignore` | Add `data/`. The `*.db` files are already ignored. |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `backend/__init__.py`, `backend/app/__init__.py` | Package markers. |
| `backend/app/config.py` | Reads `ACCOUNTABLE_DB`, defaulting to `data/accountable.db`, and creates the folder if it's missing. Provides `today()`, which tests can override. |
| `backend/app/db.py` | SQLAlchemy Core engine, with `PRAGMA foreign_keys=ON` on every connection. Defines the `metadata` and the four tables, and `init_db()`, which creates the tables and seeds a new database. |
| `backend/app/schemas.py` | Pydantic models for each record's create, update and read, plus the delete impact, timeline entries and the dashboard. |
| `backend/app/errors.py` | Turns validation errors into `422 {"errors": {field: message}}` (F-2). |
| `backend/app/services/stages.py` | Stage order, default probabilities, and `change_stage()` (D-3, D-4). |
| `backend/app/services/deals.py` | Create and update deals, check that the main contact belongs to the deal's organization, and `move()` to change stage and position (P-2, P-5). |
| `backend/app/services/deletes.py` | `delete_impact()`, and cascade deletes in a single transaction (R-DEL-1–3). |
| `backend/app/services/timeline.py` | Contact and deal timelines (A-3, A-4). |
| `backend/app/services/dashboard.py` | Headline figures, monthly series, funnel, follow-ups and recent activity (DB-1–7). |
| `backend/app/routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | The API routes in spec section 3.4. |
| `backend/app/main.py` | Builds the FastAPI app, mounts the routers, sets up errors, and calls `init_db()` on startup. Adds `GET /api/health`. |
| `backend/app/seed.py` | Builds the sample data relative to a given date, with no randomness. `python -m backend.app.seed` empties and refills the database (RUN-3). |
| `backend/tests/conftest.py` | A temporary database for each test, a fixed `today` of 2026-12-07, and an httpx `TestClient`. |
| `backend/tests/test_*.py` | Listed under Proof. |

### Frontend (`frontend/`)

| File | Purpose |
|---|---|
| `frontend/package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` | The Vite, React and TypeScript setup. Vite proxies `/api` to the backend at `API_PORT`, default 8000, on port `WEB_PORT`, default 5173. Vitest uses jsdom. |
| `frontend/src/main.tsx`, `App.tsx` | Providers (React Router and TanStack Query), the routes, and imports of the @fontsource fonts. |
| `frontend/src/styles/tokens.css`, `global.css` | Brand tokens from spec section 3.6, base type, and focus rings. |
| `frontend/src/api/client.ts` | Typed fetch wrapper that turns a 422 into field errors. |
| `frontend/src/api/{organizations,contacts,deals,activities,dashboard}.ts` | Query and mutation hooks, with invalidation rules and the optimistic move. |
| `frontend/src/lib/format.ts`, `stages.ts`, `dates.ts` | Money in `$48,000 USD` form, stage colors and probabilities, and the late and overdue checks. |
| `frontend/src/components/*` | AppShell, DataTable (TanStack Table), FormDialog, ConfirmDelete, StageBadge, StatusBadge, Money, DateText, Timeline, ActivityForm, KpiTile, EmptyState and Toast. |
| `frontend/src/features/organizations/*`, `contacts/*`, `deals/*` | The list page, detail page and form for each, with Zod schemas. |
| `frontend/src/features/pipeline/*` | PipelinePage, StageColumn and DealCard, using dnd-kit. |
| `frontend/src/features/dashboard/*` | DashboardPage, RevenueLineChart, WonLostBarChart, PipelineFunnel, FollowUps and RecentActivity, using Recharts. |
| `frontend/src/**/*.test.ts(x)` | Listed under Proof. |

### End-to-end tests (`e2e/`)

| File | Purpose |
|---|---|
| `playwright.config.ts` (root) | Uses the `chrome` channel. `webServer` starts the backend on port 8765 and Vite on 5799, with `ACCOUNTABLE_DB` pointing to a temporary file and `ACCOUNTABLE_ENABLE_RESET=1`, so the tests never touch your data or a dev server that's already running. |
| `e2e/fixtures.ts` | Resets the sample data through `POST /api/test/reset` before each test, failing the test if it can't, and fails a test on any console error (RUN-5). This replaced a planned `e2e/global-setup.ts`: a reset per test keeps the tests independent. |
| `e2e/*.spec.ts` | Listed under Proof. |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | How to install and run, updated at the end of each phase. |
| `docs/spec.md`, `intent.md` | Phase 0 decisions are already recorded. Change them again only if a later decision changes. |

## 2. Order of work

Each phase ends with `npm test` passing, a line in `docs/STATUS.md`, and a commit. Phases run in order, because each one builds on the last.

### Phase 0: Decisions (no code)
- Mockup direction: **decided, A** (2026-12-09), recorded in spec section 3.6.
- Won and Lost columns: **decided, show the latest 4 with "Show all N"** (2026-12-09), recorded as P-6.
- Sample data: **decided, 25 deals** (2026-12-09): 8 open, 13 won, 4 lost. Recorded in `intent.md` and spec section 3.7.

**Done when:** the spec has no open choices left.

### Phase 1: Scaffold and tooling
- Root `package.json` with the workspace and scripts, `pyproject.toml`, `uv.lock` and `.python-version`.
- A FastAPI app with only `/api/health`, and a Vite app showing an empty AppShell with the brand fonts and tokens.
- `npm run dev` runs `uv sync`, then starts both servers with `concurrently`.
- `npm test` runs pytest, then Vitest, then Playwright. It runs all three even if one fails, prints a summary, and fails if any did (changed during the build, so one run shows every failure). Each suite starts with one placeholder test, and the e2e test checks that the shell loads with no console errors.
- Check it works on macOS here. Use `cross-env`-style setup so the commands work on Windows too: no `&&` chains that depend on the shell, and no `export`.

**Done when:** `npm run dev` shows the shell at `localhost:5173`, and `npm test` passes.

### Phase 2: Data model and business rules (backend, test first)
- Tables in `db.py`, foreign keys turned on, and the stage-change check constraint.
- `services/stages.py`, `deals.py` (including `move`), `deletes.py` and `timeline.py`, each written test first.
- `seed.py` builds its data from a given date. It runs automatically when the database is new, and `npm run seed` resets it.

**Done when:** the backend unit tests for rules, cascades, ordering, timelines and seed pass.

### Phase 3: API
- Routers for every endpoint in spec section 3.4, with the 422 error format and 404s.
- `services/dashboard.py`, with the dashboard figures tested against a small fixture.

**Done when:** API tests pass for every route, and `curl /api/dashboard` against the seeded database returns sensible figures.

### Phase 4: Frontend foundation
- Tokens, fonts, AppShell (the sidebar and the five routes), and the API client and query hooks.
- Shared components, each built to spec section 3.6: DataTable, FormDialog, ConfirmDelete, badges, Money, DateText, Toast and EmptyState.

**Done when:** the shell and shared components render on a test page, and the Vitest tests pass.

### Phase 5: Organizations, contacts and deals
- List pages with search, sort, add, edit and delete. Contacts also get the status tabs.
- Forms with required fields and validation messages.
- Record pages that show linked records.
- Delete confirmations with the counts from the backend.
- On deals: the late marker, and the main contact picker limited to the chosen organization.

**Done when:** SC 2 and SC 3 can be done by hand in the browser, and the e2e tests for records pass.

### Phase 6: Activities and timelines
- An ActivityForm on contact and deal pages, and a Timeline with edit, delete and a done tick box.
- Stage-change entries shown, and not editable.
- A deal's activities appear on its main contact's timeline.

**Done when:** SC 5 works for timelines, and its e2e test passes.

### Phase 7: Pipeline
- A dnd-kit board with six columns. A card stays exactly where it's dropped, and can also be moved with the keyboard.
- The move shows straight away, saves in the background, and goes back if the save fails.
- Totals for the board and each column, "Add deal" in each column, late markers, and the Won and Lost columns showing their latest 4 with "Show all N" (P-6).

**Done when:** SC 4 passes, both by hand and in its e2e tests, including after a reload.

### Phase 8: Dashboard
- Headline tiles, the revenue line chart, the won/lost bar chart, the funnel, follow-ups with the done tick box, and recent activity.
- Data is fetched again whenever any record changes.

**Done when:** SC 6 and SC 7 pass, the dashboard figures match the backend tests, and the screen matches the chosen mockup.

### Phase 9: Proof, polish and handover
- Fill in the remaining e2e tests and run the whole suite.
- Walk through the whole app by hand in Chrome (SC 8), section by section, checking every screen against the spec and the brand, and fix what turns up.
- Check text contrast against WCAG AA and test keyboard-only use.
- Write the final `docs/STATUS.md`: setup on Mac, Linux and Windows, `npm run dev`, `npm run seed`, `npm test`, and the walkthrough results.

**Done when:** every success criterion has passed, and the walkthrough is recorded.

## 3. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| **Charts look sparse.** Even with 25 deals, a month with no won deals shows a dip to zero. | The dashboard looks less alive (SC 1, SC 7). | The seed puts won deals in most months. `test_seed.py` checks that at least 9 of the 12 months have a won deal. |
| **Built screens drift from mockup A.** | Rework in phases 4–8. | Compare each screen with `docs/mockups/a-*.png` at the end of phases 7 and 8. |
| **Saving a dropped card's exact position.** | Cards jump after a refresh, or two cards share a position. | Do the work on the server with `move(stage, index)`, which rewrites `position` 0..n-1 for the affected columns in one transaction. Update the board optimistically and roll back if the save fails. Test it at both levels. |
| **Cross-platform commands.** Shell syntax, missing uv, or ports already in use. | Fails SC 1 for a non-technical user. | Only npm scripts, `concurrently` and Node-based helpers. `npm run dev` checks that uv is installed and says how to install it if not. Ports are set by environment variables. Write down the one-time setup. |
| **Dates and time zones.** "Today", overdue, late, and month boundaries near midnight. | Flaky tests, and wrong badges. | One `today()` function on the backend, set to a fixed date in unit tests. Dates without times for close and follow-up dates. e2e tests check relative results, not fixed dates. |
| **SQLite foreign keys are off by default.** | The cascade safety net silently doesn't work. | Turn on the PRAGMA in a connection event listener, and test that it's on. Deletes are also done explicitly in the service layer. |
| **e2e tests touching real data or a running dev server.** | Breaks the rule that tests never change your data. | A separate database file and separate ports, set in `playwright.config.ts`. A test confirms that `data/accountable.db` is unchanged. |
| **Playwright needs Google Chrome installed** (the `chrome` channel). | `npm test` fails on a machine without Chrome. | List Chrome in the setup steps in STATUS.md. Fail with a clear message. |
| **The brand's stage colors fail color-blindness and contrast checks as a chart palette.** | Charts are hard to read for some people. | Every colored mark carries a text label: stage badges, direct labels on the funnel, legends. Text uses the darker ink tokens. Check in phase 9. |
| **Recharts and dnd-kit defaults don't match the brand.** | Generic-looking screens. | Style them through the tokens, and compare against the chosen mockup at the end of phases 7 and 8. |
| **Stale data after a change.** | The dashboard or a list shows old figures (SC 6). | Each change in TanStack Query invalidates a mapped set of queries. An e2e test marks a deal Won and checks the dashboard. |
| **Scope creep.** | Delay. | Build only what the spec lists. Ideas go in an "Later" note in STATUS.md. |

## 4. Proof

`npm test` runs all three suites and fails if any one fails. Success criterion 8 also needs the walk-through by hand at the end.

### Backend unit tests (pytest, `backend/tests/`)

| File | What it proves |
|---|---|
| `test_db.py` | Foreign keys are on. A new database gets the tables and is seeded. The check constraint rejects an activity with both a contact and a deal, or with neither. |
| `test_stages.py` | Each stage has its default probability. A change of stage resets the probability. Moving to Won or Lost sets the close date to today, and moving back to an open stage keeps it. Each change records a "Moved from X to Y" entry. A probability set by hand is kept when other fields change (D-3, D-4, D-5). |
| `test_deals.py` | Required fields, and value 0 or more. The main contact must be in the deal's organization. Changing the organization clears the contact. Late means an open stage with a close date before today. Expected revenue is value × probability, rounded (D-1, D-2). |
| `test_move.py` | Reordering within a column. Moving to a given index in another column. Positions come out 0..n-1 with no gaps or duplicates. A move to another column changes the stage, and one within a column doesn't. A new deal goes to the top of its column (P-2, P-5). |
| `test_deletes.py` | The impact counts and value for each kind of record. Organization, contact and deal cascades remove exactly the right rows. A failure part-way through leaves nothing changed (R-DEL-1–3). |
| `test_timeline.py` | A contact's timeline includes the activities of their main-contact deals, tagged with the deal. Both timelines are newest first. Stage changes appear and are refused for edit and delete (A-3, A-4). |
| `test_dashboard.py` | Each headline figure, the 12-month series (including empty months), the funnel (including lost deals counted at their last stage), overdue and upcoming follow-ups, and the latest 10 entries. All are checked against a small hand-built fixture (DB-1–7). |
| `test_api.py` | Every route works for a valid request. A 422 lists the missing fields. A missing record gives 404. The contacts status filter works (F-2, C-1). |
| `test_seed.py` | The seed gives 6 organizations, 15 contacts, 25 deals and about 30 activities, with won deals in at least 9 of the last 12 months, every status and stage, late deals, overdue and upcoming follow-ups, and dates relative to today. It's the same every time, and reseeding resets it (RUN-2, RUN-3). |

### Frontend unit tests (Vitest, beside the code)

| File | What it proves |
|---|---|
| `lib/format.test.ts` | `$48,000 USD`, short `$48k` and `$1.2M`, and dates. |
| `lib/stages.test.ts` | Stage order, colors and probabilities match the spec. |
| `lib/dates.test.ts` | Late and overdue checks against a fixed today. |
| `components/DataTable.test.tsx` | Search filters as you type, ignoring case. Sorting on text, numbers, dates and stage order, in both directions. The empty and no-match states (T-1, T-2, T-6). |
| `components/ConfirmDelete.test.tsx` | Builds the counts sentence, and deletes only after you confirm (T-5, R-DEL-2). |
| `features/*/Form.test.tsx` | Each form blocks a save when required fields are empty and names the missing ones. It shows field errors from a 422 (F-1–F-3). |
| `features/contacts/ContactsPage.test.tsx` | The status tabs, counts, and the filter working with search (C-1). |
| `features/pipeline/board.test.ts` | Optimistic reordering, column totals recalculated, and the board going back when the move fails (P-3, P-4). |
| `components/Timeline.test.tsx` | Newest first, stage changes read-only, and the done tick box (A-2, A-4). |

### End-to-end tests (Playwright with Chrome, `e2e/`)

Every test fails if the console shows an error.

| Spec | What it proves | SC |
|---|---|---|
| `smoke.spec.ts` | The app opens on the dashboard with sample data, and every section loads with data. | 1 |
| `organizations.spec.ts` | Add, search, sort, edit and delete an organization. A required-field error. The delete confirmation counts. Changes survive a reload. | 2, 3 |
| `contacts.spec.ts` | The same for contacts, including the status tabs. A contact's page shows their organization and deals. | 2, 3 |
| `deals.spec.ts` | The same for deals. Changing the stage in the form updates the probability. The late marker shows. | 2, 3, 4 |
| `cascade.spec.ts` | Deleting an organization removes its contacts, deals and activities everywhere, as the confirmation said. | 2 |
| `pipeline.spec.ts` | Drag to another column changes the stage and probability, and the deals list shows both. A drop higher or lower in a column stays after a reload. Board and column totals change straight away. "Add deal" in a column starts at that stage. Moving a card with the keyboard. Won shows 4 cards, its totals cover all of its deals, and "Show all" reveals the rest. | 4 |
| `activities.spec.ts` | Log a note with a follow-up on a deal. It shows on the deal's timeline and its main contact's timeline, and on the dashboard as upcoming. Mark it done and it leaves the dashboard. Edit and delete an activity. A stage change appears in the timeline. | 5 |
| `dashboard.spec.ts` | The figures match the seeded data. Marking a deal Won updates the revenue won, deals won and funnel. A new overdue follow-up appears. | 6 |
| `persistence.spec.ts` | Restarting the backend keeps changes. Running the reset restores the sample data. The test database is separate from `data/accountable.db`. | 2 |

### Checked by hand (SC 7 and 8)

In phase 9 someone walks through the whole app in Chrome: every section, every action in the success criteria, and every screen checked by eye against the spec, the chosen mockup and the brand, with the console open. The results go in `docs/STATUS.md`. Passing tests aren't enough on their own.
