# Shop & Battle Consumables v0.11.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: tests first, keep shop transactions pure, consume items only after accepted effects, and preserve all existing controls and save data.

**Goal:** Add an offline gold shop with four consumables usable during Campaign, Arena, and Tower battles.

**Architecture:** Purchase/inventory rules in src/shop.js; save/shop/battle integration in src/main.js; item-use achievement in src/quests.js; responsive UI in styles.css.

## Task 1 — Add failing tests
- Create tests/shop.test.js.
- Cover default inventory, normalization, prices/max stacks, purchase success/failure, item consumption, immutability, and legacy save migration.
- Extend quest tests for the alchemist achievement.
- Run CI and observe RED before implementing the shop module.

## Task 2 — Implement pure shop transactions
- Add src/shop.js with item definitions, inventory normalization, purchase, and consume helpers.
- Ensure invalid item IDs, insufficient gold, and full stacks do not mutate data.
- Run tests until GREEN.

## Task 3 — Integrate save and shop screen
- Add default inventory and normalize on load.
- Add Cửa hàng navigation and item cards with costs, effects, owned counts, and disabled states.
- Add purchase action with sound, toast, and persistence.

## Task 4 — Integrate battle consumables
- Add four item buttons with counts to the shared battle UI.
- Add useBattleItem validation and apply each effect.
- Add attack/defense buff counters that decrement only on successful triggers.
- Add keyboard hotkeys 1–4; preserve every existing control.
- Consume inventory only after the effect is accepted.

## Task 5 — Add achievement integration
- Add itemsUsed statistic and item_use event.
- Add “Nhà giả kim” at 20 successful item uses, reward 700 gold and 90 gems.
- Count only successful consumptions.

## Task 6 — Style, document, and verify
- Add responsive shop cards and battle item controls.
- Update README/version to v0.11.0.
- Add node --check src/shop.js to CI.
- Run all existing Campaign, animation, summoning, quest, Tower, skill, awakening, and new shop tests.
- Review buff duration, consumption timing, disabled states, keyboard mapping, and save migration.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: src/shop.js, tests/shop.test.js
- New: docs/superpowers/specs/2026-12-27-shop-items-design.md
- New: docs/superpowers/plans/2026-12-27-shop-items-v0.11.0-plan.md
- Update: src/main.js, src/quests.js, tests/quests.test.js, styles.css, README.md, .github/workflows/test.yml
