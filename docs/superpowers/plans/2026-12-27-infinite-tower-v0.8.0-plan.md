# Infinite Tower v0.8.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: tests first, integrate the existing battle engine, preserve all existing save data, and review the full diff before release.

**Goal:** Add endless floor progression with a boss every tenth floor, deterministic scaling, first-clear rewards, and retry-on-defeat behavior.

**Architecture:** Pure progression and reward rules in `src/tower.js`; save, route, and battle integration in `src/main.js`; responsive tower screen in `styles.css`.

## Task 1 — Add failing tests
- Create `tests/tower.test.js`.
- Cover defaults, normalization, floor scaling, boss milestones, frontier rules, attempt counting, sequential completion, idempotency, and reward formulas.
- Run CI and observe RED before implementing the module.

## Task 2 — Implement pure tower rules
- Add `src/tower.js` with default state, normalizer, floor config/state, attempt, completion, and reward helpers.
- Ensure no state mutation and reject skipped/invalid floors.
- Run tests until GREEN.

## Task 3 — Integrate local save
- Add default tower state and normalize during save loading.
- Preserve all existing v0.7 save fields.
- Persist attempts and floor completion.

## Task 4 — Build the tower landing screen
- Add navigation route and render function.
- Show current frontier, best floor, bosses defeated, next milestone, enemy scaling, and next-floor rewards.
- Add start-floor action.

## Task 5 — Reuse battle engine for tower mode
- Extend battle creation to support `mode: "tower"` and the current floor config.
- Keep tower battles on their own route while preserving keyboard controls and auto-battle.
- On victory, advance exactly one floor and grant first-clear rewards.
- On defeat, do not advance or reward; provide retry.
- Add tower-specific continue/leave behavior without changing Campaign/Arena result behavior.
- Count tower victories toward the generic daily battle-win quest only.

## Task 6 — Style, document, and verify
- Add responsive tower progress and milestone styles.
- Update README and version to v0.8.0.
- Add `node --check src/tower.js` to CI.
- Run all Campaign, animation, summoning, quest, and tower tests.
- Review save migration, floor lock checks, duplicate reward prevention, and mode routing.
- Merge after CI is green; do not claim browser verification unless performed.

## Expected files
- New: `src/tower.js`, `tests/tower.test.js`
- New: `docs/superpowers/specs/2026-12-27-infinite-tower-design.md`
- New: `docs/superpowers/plans/2026-12-27-infinite-tower-v0.8.0-plan.md`
- Update: `src/main.js`, `styles.css`, `README.md`, `.github/workflows/test.yml`
