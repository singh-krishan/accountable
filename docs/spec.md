# Spec: Accountable

This spec describes Accountable as it stands today: what it does, how it's built and how it looks. It's the authority on the product. A change brings its own intent and plan in `docs/changes/<branch name>/`, and updates this spec in the same change so that it still describes the whole product once the change merges. The look follows the `brand` skill (`.claude/skills/brand/SKILL.md`), which takes priority over any general design guidance.

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

## Who uses it

- One salesperson, using Accountable on their own computer every day. The rest of the sales team may join later.
- No other systems are involved.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.

## Concerns

These are the places where the product's needs were unclear, pulled against each other, or carried a risk, with the decision taken on each. The numbers are stable, because code and tests refer to them ("spec concern 5").

1. **Six stages, five brand colors.** The brand has five accent colors, but the pipeline has six stages, and Raspberry also marks late deals and overdue follow-ups. **Decision:**
   - New is Cerulean, Qualified is Marigold, Proposal is Coral, and Negotiation is Midnight.
   - Won is Sea Green and Lost is a muted Sea Mist grey.
   - Raspberry is kept for alerts only (late, overdue and delete), so it never means a stage.
2. **Fonts and working offline.** The brand fonts come from Google Fonts, but the app has to work with no internet connection. **Decision:** the fonts are bundled with the app through the `@fontsource` npm packages, and nothing is loaded from a CDN.
3. **Sea Green and Marigold are too light for text on white.** **Decision:** add darker text versions, Sea Green Ink `#047A5C` and Marigold Ink `#8A6100`. The bright colors are used only for fills, chart marks and badges with Midnight text. Check every text and background pair against WCAG AA contrast during the build.
4. **Deleting a contact deletes their deals.** This was the decision, but deleting one person can remove large deals without warning. **Decision:** the confirmation names the deals, most valuable first and up to five, and gives their total value as well as the counts, for example: "This also deletes 2 deals worth $85,000 USD and 9 activities. The deals are Fleet tracking upgrade and Dock scheduling." Flag this again if it turns out to hurt in use.
5. **A deal's main contact and organization.** Must the main contact belong to the deal's organization? **Decision:**
   - The contact picker only offers contacts of the deal's organization.
   - Changing the organization clears the main contact.
   - The main contact is optional.
   - Moving a contact to another organization, or to none, removes them as main contact from their deals at the old one. The deals and their activities stay. The contact form says so when you change the organization.
   - This keeps the cascades consistent: deleting an organization never leaves a deal pointing at a contact somewhere else.
6. **Contacts without an organization.** An organization isn't required for a contact, so such contacts show "No organization" and still work everywhere.
7. **What "value reaches each stage" means for the funnel.** **Decision:**
   - A deal reaches a stage if it's in that stage now, or has passed it.
   - Lost deals count up to the last stage they were in before Lost, worked out from their stage-change history.
   - The funnel covers deals created in the last 12 months.
8. **Stage-change entries.** These aren't one of the three activity types, so they're system entries:
   - They show in timelines and recent activity.
   - They can't be edited or deleted on their own, and they go when their deal goes.
9. **Close dates when a deal leaves Won or Lost.** Moving a deal to Won or Lost sets its close date to today. Moving it back to an open stage leaves the date as it is, because there's nothing better to pick. It's still editable.
10. **"Today" and time zones.** Dates follow the clock on the computer the app runs on. This covers today's date, whether a follow-up is overdue, whether a deal is late, and month boundaries. Close dates and follow-up dates are plain dates with no time.
11. **Sample data has to stay current.** If the sample data used fixed dates, the deals and follow-ups would all drift into the past. **Decision:** the seed builds every date relative to the day it runs.
12. **What a non-technical person needs installed first.** `npm run dev` needs Node.js 24+, uv and Python 3.12 installed, and the first install needs the internet. **Decision:** `npm run dev` runs `uv sync` itself, and `docs/STATUS.md` lists the one-time setup in plain steps. uv can fetch Python 3.12 itself.
13. **Money always shows its currency.** **Decision:**
    - Amounts appear as `$48,000 USD`.
    - Cards and charts can shorten them to `$48k`, but only where the panel or axis title says "USD".
    - Values are whole dollars, so there are no cents.
14. **Fitting everything on the dashboard.** The dashboard has four visuals, two lists and headline figures, on a laptop screen at 1280 × 800 or wider. **Decision:** the headline figures and the two charts sit above the fold, and the funnel, follow-ups and recent activity sit below it.

## 1. Scope

Accountable is a single-user sales CRM that runs locally. It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. Behind them are four kinds of record:

- **Organization**: a company we do business with. It has many contacts and many deals.
- **Contact**: a person we deal with, with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale with an organization, an optional main contact, a stage, a value in US dollars, a probability of close and a close date.
- **Activity**: a note, call or email logged on a contact or deal, optionally with a follow-up date, plus the stage-change entries the app records by itself.

It ships with sample data, has one command to start it and one to reset it, and is light mode only, for laptops and desktops.

Not in the product today:
- sign-in, user accounts, more than one user, or a record of who did what
- access from anywhere but the computer it runs on
- dark mode or a phone layout
- AI features
- email, calendar or phone integrations
- other currencies
- reports beyond the dashboard
- tags or custom fields
- changing the stages
- import or export

## 2. Requirements

Requirement IDs are used in code, tests and `docs/STATUS.md`. Keep them stable: give a new requirement a new ID rather than reusing an old one.

### Shared behaviour of tables

- **T-1** Every list (organizations, contacts and deals) is a table with a search box. Search matches any visible text column, ignores case, and filters as you type.
- **T-2** Clicking a column heading sorts by it. A second click reverses the order, and an arrow shows the column and direction. Sorting works on text, numbers, money, dates and stage order.
- **T-3** Each table has an Add button that opens the record's form.
- **T-4** Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page.
- **T-5** Delete opens a confirmation. It names the record and lists how many linked records go with it (see R-DEL). Nothing is deleted until you confirm.
- **T-6** An empty table, or a search with no matches, says so plainly and offers the Add button.

### Forms and validation

- **F-1** The required fields are:
  - Organization: name.
  - Contact: name.
  - Deal: name, organization, stage and value.
  - Activity: type, description and date.
- **F-2** Saving with a required field empty doesn't save. The form marks each missing field and shows a summary, such as "Add a name and a value to save this deal." The backend runs the same checks and rejects a bad request with a 422 that lists the fields.
- **F-3** Email must look like an email if it's given. Website must look like a web address, and `https://` is added if it's missing. Value must be a whole number, 0 or more. Probability must be a whole number from 0 to 100.
- **F-4** After a save the form closes, the list or page updates straight away, and a short confirmation appears, such as "Deal saved".

### Organizations

- **O-1** The table shows name, industry, website, number of contacts, number of open deals, and the value of those open deals.
- **O-2** An organization's page shows its details and notes, a table of its contacts, and a table of its deals. You can add a contact or deal from there, with the organization already filled in.
- **O-3** Organizations have no timeline.

### Contacts

- **C-1** The table shows name, organization, job title, email, phone and status. Above it are status filter tabs: All, Lead, Qualified and Customer, each with its count. The filter works together with search and sorting.
- **C-2** A contact's page shows their details and organization, with a link to it, plus their deals and their timeline (see A-3). From the page you can log an activity.
- **C-3** Status is shown as a badge.

### Deals

- **D-1** The table shows name, organization, main contact, stage (as a badge), value, probability, expected revenue and close date.
- **D-2** A deal is *late* when it's in an open stage (New, Qualified, Proposal or Negotiation) and its close date is before today. Late deals show a Raspberry "Late" marker by the close date in the table and on the pipeline card.
- **D-3** When a deal's stage changes, whether from the form or the board:
  - It takes the new stage's probability: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0.
  - A stage-change entry "Moved from X to Y" is recorded.
  - If the new stage is Won or Lost, the close date is set to today.
- **D-4** A probability set by hand is kept until the stage changes again. Reordering a card within its column isn't a stage change.
- **D-5** A new deal starts with its stage's probability. That probability can be changed in the form.
- **D-6** A deal's page shows its details, organization, main contact, expected revenue and timeline, and you can log an activity from there.

### Pipeline

- **P-1** The board has one column per stage, in stage order. A card shows the deal name, organization, value, close date, main contact's initials and the late marker.
- **P-6** The Won and Lost columns show their latest 4 deals, by close date, in their board order, with a "Show all N" link that expands the column in place. Their count, total value and expected revenue always cover every deal in the column, not only the ones shown. A card dropped into Won or Lost goes to the top, so it's among the ones shown.
- **P-2** You can drag a card to any position in any column. It stays exactly where it's dropped, including after a refresh. You can use the mouse or the keyboard: focus a card, press space, use the arrow keys, then press space to drop.
- **P-3** A drop updates the board straight away and saves in the background. If the save fails, the card goes back to where it was and an error message explains why.
- **P-4** The board header shows the total value and expected revenue of all open deals. Each column header shows its deal count, total value and expected revenue. All of these change the moment a card moves.
- **P-5** Each column has an "Add deal" button. It opens the deal form with that stage set, and the new deal goes at the top of the column.

### Activities and timelines

- **A-1** You can log an activity from a contact or deal page. It has:
  - a type (Note, Call or Email)
  - a description
  - a date and time, which default to now
  - an optional follow-up date
- **A-2** You can edit or delete an activity from the timeline, and tick its follow-up done there or on the dashboard.
- **A-3** A contact's timeline shows the activities logged on them, plus those logged on deals where they're the main contact, tagged with the deal's name. A deal's timeline shows its activities and stage changes. Both are newest first.
- **A-4** Stage-change entries show in timelines and in recent activity. They can't be edited or deleted.
- **A-5** A follow-up is *overdue* when its date is before today and it isn't done. It's *upcoming* when its date is today or later and it isn't done.

### Dashboard

The dashboard is the landing page at `/`.

- **DB-1** Headline figures:
  - open pipeline value, with the number of open deals
  - expected revenue of open deals
  - revenue won in the last 12 months
  - deals won in the last 12 months
  - in the tiles' small notes: how many open deals are late, and the win rate and number lost over the last 12 months
- **DB-2** A line chart of revenue won per month, over the last 12 months including this one. A deal counts in the month of its close date.
- **DB-3** A bar chart of deals won and lost per month, over the same 12 months.
- **DB-4** A pipeline funnel (see concern 7) showing the value and deal count that reached each stage, from New to Won.
- **DB-5** Follow-ups: overdue ones first, oldest at the top, then upcoming ones for the next 14 days. Each has its date, description, a link to its contact or deal, and a tick box that marks it done.
- **DB-6** Recent activity: the latest 10 activities and stage changes, each linking to its record.
- **DB-7** Every figure is worked out from the database each time, so a change shows the next time the dashboard loads. This includes a deal marked Won, a new follow-up and a follow-up ticked done.

### Deleting

- **R-DEL-1** What each deletion takes with it:
  - Deleting an organization deletes its contacts, its deals, and the activities of both.
  - Deleting a contact deletes the deals where they're the main contact, and the activities of both.
  - Deleting a deal deletes its activities and stage changes.
- **R-DEL-2** The confirmation shows exact counts, which come from the backend. Example: "Delete Northwind Traders? This also deletes 3 contacts, 4 deals worth $210,000 USD, and 17 activities. This can't be undone."
- **R-DEL-3** A deletion happens in a single transaction, so it either completes fully or changes nothing.

### Running, data and resetting

- **RUN-1** `npm run dev` starts the backend and frontend and prints the address, `http://localhost:5173`. It works on Mac, Linux and Windows.
- **RUN-2** Data is kept in a SQLite file at `data/accountable.db`, which is ignored by git. If the file doesn't exist, it's created and filled with the sample data.
- **RUN-3** `npm run seed` empties the database and loads fresh sample data.
- **RUN-4** Every change is saved before the app confirms it, so it's still there after a refresh or a restart.
- **RUN-5** The browser console shows no errors or warnings in normal use.

## 3. Design

### 3.1 Architecture

```
browser ── React app (Vite, :5173) ── /api/* proxy ──> FastAPI (:8000) ── SQLAlchemy Core ── SQLite file
```

- In development, Vite proxies `/api` to the backend, so the browser only talks to one origin and there's no CORS setup.
- `npm run dev` uses `concurrently` to run two commands: `uv run uvicorn backend.app.main:app --port 8000` and `npm --workspace frontend run dev`.
- `npm run seed` runs `uv run python -m backend.app.seed`.
- The database path comes from the `ACCOUNTABLE_DB` setting, which defaults to `data/accountable.db`. The tests set it to a temporary file, so they never touch your data.

### 3.2 Libraries

These are popular, well-supported libraries, following the tech stack.

| Need | Library |
|---|---|
| Routing | React Router |
| Server state, caching, optimistic updates | TanStack Query |
| Tables: sorting and filtering | TanStack Table |
| Forms and validation | React Hook Form with Zod |
| Charts | Recharts |
| Drag and drop | dnd-kit (core and sortable) |
| Dialogs, menus, tabs and tooltips (accessible) | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |
| Fonts | @fontsource Instrument Sans, Instrument Serif and JetBrains Mono |
| Backend | FastAPI, Pydantic v2, SQLAlchemy Core, Uvicorn |
| Tests | Vitest with Testing Library, pytest with httpx TestClient, Playwright Test |
| Dev runner | concurrently |

Styling uses CSS Modules and CSS custom properties for the brand tokens, with no CSS framework. That keeps the look specific to the brand.

### 3.3 Data model

These are SQLite tables defined with SQLAlchemy Core. Foreign keys are turned on with `PRAGMA foreign_keys=ON` on every connection. Every table has `id` (integer primary key), `created_at` and `updated_at`.

**organizations**

| Column | Type | Rules |
|---|---|---|
| name | text | required, trimmed, not empty |
| website | text | optional |
| industry | text | optional |
| notes | text | optional |

**contacts**

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| email, phone, job_title | text | optional |
| organization_id | int | optional, FK to organizations, on delete cascade |
| status | text | `lead`, `qualified` or `customer`, default `lead` |

**deals**

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| organization_id | int | required, FK to organizations, on delete cascade |
| contact_id | int | optional, FK to contacts, on delete cascade; must belong to the same organization |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` |
| value | int | required, whole US dollars, 0 or more |
| probability | int | 0–100 |
| close_date | date | optional |
| position | int | order within its stage column, 0 at the top |

**activities**

| Column | Type | Rules |
|---|---|---|
| kind | text | `note`, `call`, `email` or `stage_change` |
| contact_id | int | FK to contacts, on delete cascade |
| deal_id | int | FK to deals, on delete cascade |
| description | text | required for note, call and email |
| occurred_at | datetime | required |
| follow_up_date | date | optional, not used for stage changes |
| done | bool | default false |
| from_stage, to_stage | text | set only for stage changes |

There's a check constraint that exactly one of `contact_id` and `deal_id` is set. Stage changes always have `deal_id`. A contact's timeline is worked out when it's read: the contact's own activities, plus the activities of deals whose `contact_id` is that contact. So if a deal's main contact changes, its activities move to the new contact's timeline.

**Rules in the service layer.** These live in the backend in plain Python, are unit tested, and are never left to the frontend.

- `STAGE_PROBABILITY = {new: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0}`.
- `change_stage(deal, new_stage, today)` sets the probability, sets the close date if the new stage is Won or Lost, and inserts the stage-change activity, all in the deal update's transaction.
- `move(deal, stage, index)` takes the card out of its old column, puts it in the new one at `index`, and rewrites `position` for both columns as 0..n-1. With dozens of deals, that's cheap and avoids drift. If the stage differs, it calls `change_stage`.
- `delete_impact(kind, id)` returns the counts and value used by the confirmation. The delete itself removes the dependants explicitly in one transaction, with the foreign-key cascades as a backstop.
- Expected revenue is `value × probability / 100`, rounded to whole dollars and shown only for open deals.

### 3.4 API

All JSON lives under `/api`. A validation failure returns `422 {"errors": {"field": "message"}}`. A missing record returns 404.

| Method and path | Purpose |
|---|---|
| `GET /api/organizations` | List, with contact count, open deal count and open value |
| `POST /api/organizations` | Create |
| `GET /api/organizations/{id}` | Detail, with its contacts and deals |
| `PATCH /api/organizations/{id}` | Update |
| `GET /api/organizations/{id}/delete-impact` | Counts for the confirmation |
| `DELETE /api/organizations/{id}` | Delete with cascade |
| `GET /api/contacts?status=` | List, with organization name |
| `POST`, `GET`, `PATCH`, `DELETE /api/contacts/{id}`, and `.../delete-impact` | As for organizations; the detail includes deals |
| `GET /api/contacts/{id}/timeline` | Timeline entries, newest first |
| `GET /api/deals` | List, with organization and contact names, expected revenue and late flag |
| `POST`, `GET`, `PATCH`, `DELETE /api/deals/{id}`, and `.../delete-impact` | As above; a PATCH that changes the stage goes through `change_stage` |
| `POST /api/deals/{id}/move` | Body `{stage, index}`; returns the updated deals in the affected columns |
| `GET /api/deals/{id}/timeline` | Timeline entries, newest first |
| `POST /api/activities` | Create a note, call or email on a contact or deal |
| `PATCH`, `DELETE /api/activities/{id}` | Edit or delete; refused for stage changes |
| `GET /api/dashboard` | Headline figures, monthly series, funnel, follow-ups and recent activity, in one call |
| `POST /api/test/reset` | Only when `ACCOUNTABLE_ENABLE_RESET=1`, which only the end-to-end tests set: puts the sample data back |

Lists are small (tens of records), so search and sort happen in the browser with TanStack Table, and the API returns whole lists. After any change, the affected queries are invalidated, so every screen shows the new data.

### 3.5 Frontend structure

```
frontend/src/
  main.tsx, App.tsx          routes and providers
  api/                       typed fetch client and query hooks per resource
  components/                AppShell, DataTable, ConfirmDelete, FormDialog,
                             StageBadge, StatusBadge, Money, DateText, Timeline,
                             ActivityForm, KpiTile, EmptyState, Toast
  features/
    dashboard/               DashboardPage, RevenueLineChart, WonLostBarChart,
                             PipelineFunnel, FollowUps, RecentActivity
    organizations/           list page, detail page, form
    contacts/                list page, detail page, form
    deals/                   list page, detail page, form
    pipeline/                PipelinePage, StageColumn, DealCard
  lib/                       format (money, dates), stages (order, colors,
                             probabilities), late/overdue helpers
  styles/                    tokens.css, global.css
```

Routes are `/`, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id` and `/pipeline`.

### 3.6 Visual design

The screens follow mockup A (`docs/mockups/a-dashboard.png` and `a-pipeline.png`), except where this spec says otherwise: for example, the board has no search box.

All of this follows the brand skill.

**Tokens** (`styles/tokens.css`)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels, cards, tables, dialogs |
| `--ink` | `#073B4C` Midnight | text, headings, the Negotiation stage |
| `--ink-muted` | Midnight at 72% | secondary text, axis labels (4.9:1 or better) |
| `--line` | Midnight at 8% | table row separators and chart gridlines only (no panel outlines) |
| `--primary` | `#06D6A0` Sea Green | primary buttons with Midnight text, Won, the revenue line |
| `--primary-ink` | `#047A5C` | Sea Green text on white: links, positive figures |
| `--secondary` | `#FFC145` Marigold | Qualified, the second chart series |
| `--secondary-ink` | `#8A6100` | Marigold text on white |
| `--tertiary` | `#F78C6B` Coral | Proposal |
| `--info` | `#118AB2` Cerulean | New, upcoming follow-ups, info messages: dots, bars and chart marks |
| `--info-ink` | `#0E7396` | Cerulean as text, and fills behind white text such as the "New" badge |
| `--alert` | `#EF476F` Raspberry | late, overdue and delete: dots and marks |
| `--alert-ink` | `#C42650` | Raspberry as text |
| `--alert-strong` | `#D63A60` | fills behind white text: Late and Overdue badges, the delete button |
| `--muted` | `#CDD8DB` Sea Mist | Lost, disabled states |
| `--sidebar` | `#073B4C` | sidebar background |
| `--sidebar-ink` | `#CDD8DB` | sidebar text |

- **Shape and depth.** Panels have a 16px radius and buttons and inputs a 10px radius. Panels have no outline. They sit apart from the background by color, with a very soft shadow: `0 1px 2px rgb(7 59 76 / 0.04), 0 8px 24px rgb(7 59 76 / 0.06)`. There are no borders on one edge and no line across the top of the page. A gradient is used in one place only, a light Sea Green fill under the revenue line.
- **Type.**
  - Instrument Sans is used for everything. Page titles are 28/600, panel titles 16/600, body and tables 14/400, and labels 12/500.
  - Instrument Serif appears once, as the italic greeting on the dashboard, such as "Good morning".
  - JetBrains Mono, with tabular figures, is used for money, percentages, counts and dates in tables, cards and headline figures. Numbers are right-aligned in tables.
- **Layout.**
  - A fixed 232px Midnight sidebar holds the Accountable wordmark, the five sections with Lucide icons, and a Sea Green marker on the current section.
  - The content area has 32px padding and a maximum width of 1440px.
  - Each page header has the title on the left and the main action on the right, such as "Add deal" as a Sea Green button.
- **Tone.** Labels are short and plain: "Add contact", "Log activity", "Mark done", "Late", "Overdue". There are no exclamation marks. Errors say what to do, such as "Add a name to save this organization." Money always shows USD (see concern 13).

**Screens**

- **Dashboard.**
  - Top: a greeting line, then four headline tiles across the page. Each tile has a label, a large mono figure, and a small note such as "18 open deals".
  - Second row: the revenue line chart (two-thirds) and the won/lost bar chart (one-third). The bars are Sea Green for won and Sea Mist for lost.
  - Third row: the pipeline funnel, a full-width set of horizontal bars that narrow from New to Won, in stage colors, each with its value in USD and deal count.
  - Bottom row: follow-ups beside recent activity. Overdue items carry a Raspberry "Overdue" badge, and upcoming ones show a Cerulean date.
  - Chart tooltips show full USD amounts.
- **Lists (organizations, contacts, deals).** One white panel holds a toolbar with search on the left and the contact status tabs, then the table. Rows are 48px tall with hover shading. Row actions are a pencil and a bin icon at the right end, each with a tooltip.
- **Record pages.** A header panel holds the name, key facts as label and value pairs, and Edit and Delete buttons. Below it is a two-column layout: linked records on the left and the timeline on the right, with the "Log activity" form at the top of the timeline. Timeline entries carry a type icon (note, call, email or stage change), the description, a relative time with the exact time on hover, and the follow-up date and tick box if there is one. A stage-change entry shows the two stage badges with an arrow between them.
- **Pipeline.**
  - The six columns share the width equally (at least 160px each, so all six fit at 1440px), and the board scrolls sideways if the window is too narrow.
  - Each column header has a stage color dot, the stage name, the count, and the total and expected revenue in mono. The board header shows the totals for all open deals.
  - Cards are white with a 12px radius and a 4px stage color dot. While dragging, a card lifts with a stronger shadow, and a placeholder shows where it will land.
  - Won and Lost columns sit after a gap, with their cards at reduced emphasis, because they're closed. They show their latest 4 deals and a "Show all N" link (P-6).
- **Dialogs.** Forms open in a centred dialog 520px wide, and delete confirmations in a smaller one with a Raspberry "Delete" button and a plain "Cancel". Escape closes a dialog, and focus is trapped and then returned. A form dialog opens with focus on its first field, such as Name. Its form is mounted only while it's open, so each opening starts from the record's current values.

**Accessibility.** Every action works from the keyboard, including dragging cards (dnd-kit's keyboard sensor). Focus rings are visible: a 2px Cerulean outline. Colors pass AA contrast. Stage and status are never shown by color alone, because the badges carry text.

### 3.7 Sample data

`backend/app/seed.py` creates the data with every date relative to today:
- **6 organizations** in different industries, such as manufacturing, software, healthcare, logistics, retail and hospitality, with fictional names.
- **15 contacts**: roughly 6 leads, 4 qualified and 5 customers, and at least 1 with no organization.
- **25 deals**: 2 in each open stage, 13 Won with close dates in most of the past 12 months (some months with two), and 4 Lost spread over the year. At least 2 open deals are late. Each deal's stage-change history leads up to its current stage, so the funnel and timelines look real.
- **About 30 activities** across contacts and deals, of all three types: 3–4 follow-ups overdue, 3–4 due in the next 14 days, and a few marked done.

The seed always produces the same records, with no randomness, so the tests can rely on them.

### 3.8 Testing

`npm test` runs all three suites, even if one fails, prints a summary, and exits non-zero if any test failed. A test marked `.only` fails the run. The backend and frontend unit tests each fail if their coverage falls below 80% (lines, statements, functions and branches on the frontend; lines and branches on the backend).

`npm run check` runs `npm test` together with the static checks, in `scripts/check.mjs`, and `npm run check:quick` runs them with the unit tests in place of the end-to-end tests:

- **Formatting:** Prettier for the frontend, end-to-end tests and scripts (single quotes, 120 columns, in `.prettierrc.json`), and `ruff format` for the backend (120 columns). `npm run format` fixes both.
- **Lint:** ESLint (`eslint.config.mjs`) with the recommended JavaScript, TypeScript, React Hooks and jsx-a11y rules, and `ruff check` with its default rules plus C901.
- **Complexity:** at most 15 per function, through ESLint's `complexity` rule and ruff's C901.
- **Types:** `tsc` for the frontend and `ty` for the backend.
- **Secrets:** gitleaks over the working folder and the git history, with its default rules (`.gitleaks.toml`). Only the git-ignored `.env` is allowed to hold secrets.

- **Backend (pytest):**
  - stage rules (probability, close date and stage-change entry)
  - a hand-set probability kept until the stage changes
  - `move` ordering within and across columns
  - delete impact counts and cascades for each kind
  - validation errors
  - each dashboard figure checked against a small fixture
  - timeline make-up and order
  - late and overdue against a fixed "today"
- **Frontend (Vitest):** money and date formatting, stage helpers, the required-field messages on forms, the table's sort and search, and the confirmation text.
- **End to end (Playwright with the installed Chrome):** it starts both servers on their own ports (API 8765, web 5799) against a temporary database, and resets the sample data before each test through `POST /api/test/reset`. Every test fails if the console shows an error. The tests cover:
  - add, search, sort, edit and delete for each list, with a reload in between
  - the status filter
  - dragging a card across columns and within one, then reloading
  - a column's totals updating
  - logging an activity and a follow-up and seeing it on the dashboard
  - marking a deal Won and seeing the dashboard change
  - a cascade delete confirmation showing the right counts
  - a check that the console has no errors on every page
- **By eye:** before a change that touches the screens is called done, someone uses the affected screens and actions in Chrome, checks each one against this spec and the brand with the console open, and records the result in `docs/STATUS.md`. Passing tests are necessary, but they aren't enough.
