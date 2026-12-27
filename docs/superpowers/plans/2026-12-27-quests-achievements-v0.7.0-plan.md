# Daily Quests & Achievements v0.7.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: test first, implement in small steps, inspect diffs, and preserve all existing save fields and game rules.

**Goal:** Add daily quests and permanent achievements that reward players for using the existing Campaign, Arena, skills, support ally, equipment, and summoning systems.

**Architecture:** Pure progress and claim logic in `src/quests.js`; save/UI/event integration in `src/main.js`; responsive cards in `styles.css`.

## Task 1 — Write failing tests
- Create `tests/quests.test.js`.
- Cover default state, normalization, date rollover, progress increments, successful/failed claim cases, one-time claims, permanent achievement persistence, and ownership milestones.
- Run CI and observe expected RED before implementing `src/quests.js`.

## Task 2 — Implement pure quest rules
- Add the five daily quest definitions and ten achievement definitions.
- Implement deterministic date-key normalization and progress recording.
- Implement claim functions that return new state and exact rewards without mutating input.
- Run tests until GREEN.

## Task 3 — Integrate local save
- Add default `quests` state and normalize during save load.
- Seed measurable historical achievement progress from total wins, completed Campaign stages/bosses, summon pulls, and gear levels.
- Preserve existing currencies, hero ownership/progression, Campaign, summoning, and sound settings.
- Add a small helper to record events using the user's local calendar date.

## Task 4 — Connect successful gameplay events
- Battle victory: general battle-win statistic.
- Campaign stage completion: campaign-win statistic; boss stages also count as boss wins.
- Arena victory: Arena statistic.
- Accepted skills: skill-use statistic.
- Accepted support call: support-use statistic.
- Successful gear upgrade: gear-upgrade statistic.
- Successful single/ten summon: total summons increases by number of heroes.
- Do not count rejected actions or failed battles.

## Task 5 — Build the quest screen
- Add a Nhiệm vụ navigation route.
- Render daily and achievement sections with progress bars, reward text, claim buttons, and claimed states.
- Add event delegation for claim actions.
- Keep mobile navigation and responsive layout usable.

## Task 6 — Verify, document, and release
- Update README/version to v0.7.0.
- Add `node --check src/quests.js` to CI.
- Run all existing Campaign, animation, summoning, and new quest tests.
- Review reward duplication, local-date rollover, save migration, and event counting.
- Open a PR; merge after CI is green and the diff is clean.
- Do not claim browser verification unless performed.

## Expected files
- New: `src/quests.js`, `tests/quests.test.js`
- New: `docs/superpowers/specs/2026-12-27-quests-achievements-design.md`
- New: `docs/superpowers/plans/2026-12-27-quests-achievements-v0.7.0-plan.md`
- Update: `src/main.js`, `styles.css`, `README.md`, `.github/workflows/test.yml`
