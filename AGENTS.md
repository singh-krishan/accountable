# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today, and it's the authority on what the product does.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: the review policy every change is checked against

## Changes

- Each change has its own folder, `docs/changes/<branch name>/`, named after the branch it's built on. It holds that change's `intent.md` (what the change is for and how we'll know it worked) and `plan.md` (how it gets built).
- Only read the current change's folder: the one named after the branch you're on. The other folders are history, already folded into `docs/spec.md`; don't read them or treat them as requirements.
- A change updates `docs/spec.md` so that, once it merges, the spec still describes the whole product.

Update `docs/STATUS.md` when you finish a piece of work

## Checks and testing

- `npm run check` runs every check: Prettier and ESLint (TypeScript, React Hooks and accessibility rules) for the frontend, `ruff format` and `ruff check` for the backend, a cyclomatic complexity limit of 15 per function on both, `tsc` and `ty` for types, gitleaks for secrets across the repo (the git-ignored `.env` is allowed), and `npm test` with at least 80% unit test coverage. It runs them all even if one fails, prints a summary, and exits non-zero if any failed.
- Run `npm run check` before you call a piece of work done, and fix what it finds until it passes. Don't weaken a rule, add an exception or lower the coverage bar to make it pass; if a rule doesn't suit the project, ask first.
- `npm run check:quick` runs the same checks without the end-to-end tests, for quick feedback while you work.
- `npm run format` fixes the formatting of the frontend (Prettier) and the backend (`ruff format`).
- `npm test` runs every suite: backend (pytest), frontend unit (`tsc` then Vitest) and end-to-end (Playwright in Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any test fails.
- Don't skip, delete or weaken a test to make it pass.
- A single suite: `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.
- The end-to-end tests use their own database and ports (API 8765, web 5799), so they don't touch your data or a running copy of the app.
