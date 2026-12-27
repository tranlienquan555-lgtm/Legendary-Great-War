# Hero Awakening & Star Evolution v0.10.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: add failing tests first, preserve existing duplicate gold compensation, and verify all save migrations and reward transactions.

**Goal:** Add per-hero shards from duplicate summons and 1★–5★ awakening upgrades.

**Architecture:** Pure awakening rules in `src/heroAwakening.js`; summon duplicate records in `src/summoning.js`; hero stats/save/UI in `src/main.js`; awakening achievement in `src/quests.js`.

## Task 1 — Add failing tests
- Create `tests/heroAwakening.test.js`.
- Cover shard defaults/normalization, duplicate shard rewards, per-hero isolation, star cost, stat multipliers, insufficient resources, max stars, and immutability.
- Extend summoning tests for duplicate shard compensation and ten-pull promotion.
- Extend quest tests for the awakening achievement.
- Run CI and observe RED before implementing the new module.

## Task 2 — Implement pure awakening rules
- Add `src/heroAwakening.js` with shard normalization, duplicate reward, star cost, multiplier, and upgrade transaction helpers.
- Keep the functions deterministic and mutation-free.
- Run tests until GREEN.

## Task 3 — Extend summoning results
- Import duplicate shard values into `src/summoning.js`.
- Add `shardCompensation` to each duplicate result and saved history record.
- Ensure ten-pull guarantee promotion recalculates both gold and shards.
- Preserve existing rarity rates, pity, pull costs, and gold compensation.

## Task 4 — Integrate save and combat stats
- Add per-hero `stars: 1` and top-level `heroShards`.
- Normalize old/malformed save data.
- Apply star multiplier after level and equipment bonuses.
- Keep 1★ stats identical to v0.9.0.

## Task 5 — Build awakening and summon UI
- Show stars in hero cards/detail.
- Add awakening panel to Equipment & Upgrade with shard/gold costs and disabled states.
- Add successful star-upgrade action and achievement event.
- Display shard rewards in summon result cards and history.

## Task 6 — Style, document, and verify
- Add responsive awakening and shard presentation.
- Update README/version to v0.10.0.
- Add `node --check src/heroAwakening.js` to CI.
- Run all existing and new tests.
- Review duplicate compensation, ten-pull guarantee, shard isolation, stat scaling, save migration, and reward duplication.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: `src/heroAwakening.js`, `tests/heroAwakening.test.js`
- New: `docs/superpowers/specs/2026-12-27-hero-awakening-design.md`
- New: `docs/superpowers/plans/2026-12-27-hero-awakening-v0.10.0-plan.md`
- Update: `src/main.js`, `src/summoning.js`, `tests/summoning.test.js`, `src/quests.js`, `tests/quests.test.js`, `styles.css`, `README.md`, `.github/workflows/test.yml`
