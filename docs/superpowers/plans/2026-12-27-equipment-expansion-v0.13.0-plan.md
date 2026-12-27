# Equipment Expansion v0.13.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: add failing tests first, preserve legacy slot math, and centralize all gear cost/stat calculations in a pure module.

**Goal:** Add Charm and Boots to every hero, bringing equipment to five slots.

**Architecture:** Pure gear rules in src/equipment.js; save/stat/UI integration in src/main.js; existing gear-upgrade quest event remains shared.

## Task 1 — Add failing tests
- Create tests/equipment.test.js.
- Cover slot definitions, old/new bonuses, cost formulas, max level, normalization, purchase success/failure, immutability, and legacy slot defaults.
- Run CI and observe RED before implementing the module.

## Task 2 — Implement pure equipment rules
- Add src/equipment.js.
- Export gear constants, normalization, cost, bonus, and upgrade transaction helpers.
- Run tests until GREEN.

## Task 3 — Integrate save and hero stats
- Add charm:0 and boots:0 to hero progression defaults.
- Normalize all five levels.
- Replace inline gear stat math with getGearBonuses.
- Preserve star/evolution multiplier order.

## Task 4 — Expand equipment UI and upgrade action
- Add Charm and Boots cards to Equipment & Upgrade.
- Use pure cost/upgrade helpers for all five slots.
- Preserve the existing gear upgrade sound, quest event, save, and toast behavior.

## Task 5 — Style, document, and verify
- Add responsive five-slot layout.
- Update README/version to v0.13.0.
- Add node --check src/equipment.js to CI.
- Run all existing Campaign, animation, summoning, quest, Tower, skill, awakening, shop, evolution, and equipment tests.
- Review old save migration and ensure existing three slots are unchanged.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: src/equipment.js, tests/equipment.test.js
- New: docs/superpowers/specs/2026-12-27-equipment-expansion-design.md
- New: docs/superpowers/plans/2026-12-27-equipment-expansion-v0.13.0-plan.md
- Update: src/main.js, styles.css, README.md, .github/workflows/test.yml
