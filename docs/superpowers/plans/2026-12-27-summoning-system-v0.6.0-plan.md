# Summoning System v0.6.0 — Implementation Plan

> **For autonomous implementation:** follow the project's Superpowers-compatible workflow. Work test-first, keep commits focused, run checks after each meaningful change, and do not bypass existing save compatibility.

**Goal:** Upgrade the existing one-button test summon into a complete offline summon system with published rates, single/ten pulls, pity, duplicate compensation, reveal UI, and saved history.

**Architecture:** Pure rules in `src/summoning.js`; local-save/UI integration in `src/main.js`; presentation in `styles.css`. Reuse `heroes.js` rarity assignments and existing `save.gems`, `save.gold`, and `save.ownedHeroes`.

## Task 1 — Add failing tests first
- Create `tests/summoning.test.js`.
- Cover defaults/normalization, rate boundaries, SSS+ pity, UR pity priority, counter resets, ten-pull guarantee, duplicate conversion, new ownership, history cap, and input immutability.
- Run `npm test` and confirm the new tests fail because the module does not yet exist.

## Task 2 — Implement pure summon rules
- Add `src/summoning.js` with constants, default state, normalizer, and deterministic summon function.
- Run tests until all summon tests pass.
- Keep all randomness injectable for repeatable tests.

## Task 3 — Integrate save migration and transactions
- Import summon helpers into `src/main.js`.
- Add default summon state and normalize it during save loading.
- Validate cost/affordability before spending gems.
- Persist new heroes, gold compensation, pity counters, and history atomically through the existing `persist()` path.
- Preserve all v0.5 save fields.

## Task 4 — Build summon screen and result reveal
- Show rates, single/ten summon costs, pity progress, result cards, duplicate gold, and recent history.
- Add concise reveal animation with reduced-motion fallback.
- Keep existing route and collection navigation intact.

## Task 5 — Update styling, version, and documentation
- Add responsive styles for summon options, rarity cards, pity indicators, result reveal, and history.
- Update version labels to v0.6.0 and README.
- Document local-only storage and the exact summon rates/pity rules.

## Task 6 — Verify and review
- Run `node --check src/main.js`, `node --check src/summoning.js`, and `npm test`.
- Inspect the full diff for currency exploits, save loss, broken event delegation, and mobile overflow.
- Confirm all Campaign/animation tests remain green.
- Open a PR with the design/plan and test summary. Merge only after CI passes and the diff review is clean.
- Do not claim browser verification unless it was actually performed; user has already tested v0.5, but v0.6 requires a fresh check.

## Expected files
- New: `src/summoning.js`
- New: `tests/summoning.test.js`
- New: `docs/superpowers/specs/2026-12-27-summoning-system-design.md`
- New: `docs/superpowers/plans/2026-12-27-summoning-system-v0.6.0-plan.md`
- Update: `src/main.js`, `styles.css`, `README.md`
