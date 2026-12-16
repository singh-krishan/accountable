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

## Testing

- `npm test` runs every suite: backend (pytest), frontend unit (`tsc` then Vitest) and end-to-end (Playwright in Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any test fails.
- Run `npm test` before you call a piece of work done, and fix failures until it passes. Don't skip, delete or weaken a test to make it pass.
- A single suite: `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.
- The end-to-end tests use their own database and ports (API 8765, web 5799), so they don't touch your data or a running copy of the app.
