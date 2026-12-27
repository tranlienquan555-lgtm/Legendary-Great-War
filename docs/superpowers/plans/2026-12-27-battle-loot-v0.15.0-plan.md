# Battle Loot Drops v0.15.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: tests first, inject randomness, apply drops through the existing inventory, and ensure victory-only rewards.

**Goal:** Add consumable loot drops to victories in Campaign, Arena, and Tower.

**Architecture:** Pure drop/award rules in src/loot.js; shared victory reward integration and result UI in src/main.js; styling in styles.css.

## Task 1 — Add failing tests
- Create tests/loot.test.js.
- Cover normal/boss drop rates, deterministic random boundaries, independent rolls, invalid random values, inventory cap, duplicate item drops, and immutable inputs.
- Run CI and observe RED before implementing the loot module.

## Task 2 — Implement pure loot rules
- Add src/loot.js.
- Export drop rates, rollBattleLoot, and applyBattleLoot.
- Ensure only actually added items appear in the award list.
- Run tests until GREEN.

## Task 3 — Integrate shared victory rewards
- On a successful battle victory, roll loot once regardless of Campaign/Arena/Tower mode.
- Apply loot to save.inventory and store actual drops on battle.result.
- Do not touch existing gold/gem/EXP rewards.
- Defeats receive an empty loot list.

## Task 4 — Build result UI
- Display item icon, name, and quantity in victory panel.
- Show a clear no-loot state.
- Keep mobile layout compact and responsive.

## Task 5 — Style, document, and verify
- Add loot result styles.
- Update README/version to v0.15.0.
- Add node --check src/loot.js to CI.
- Run all existing Campaign, animation, summon, quest, Tower, skill, awakening, shop, evolution, equipment, and loot tests.
- Review victory-only behavior and inventory caps.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: src/loot.js, tests/loot.test.js
- New: docs/superpowers/specs/2026-12-27-battle-loot-design.md
- New: docs/superpowers/plans/2026-12-27-battle-loot-v0.15.0-plan.md
- Update: src/main.js, styles.css, README.md, .github/workflows/test.yml
