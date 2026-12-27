# Hero Evolution v0.12.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: add failing tests first, use hero-specific shards only, preserve all existing progression, and review stat multiplication order.

**Goal:** Let 5★ heroes evolve once, consuming 50 personal shards and 2,000 gold for a permanent +15% stat bonus.

**Architecture:** Pure evolution rules in src/evolution.js; hero progression/stat/save/UI integration in src/main.js; achievement in src/quests.js; visual aura in styles.css.

## Task 1 — Add failing tests
- Create tests/evolution.test.js.
- Cover costs, requirement validation, resource deduction, max/repeated evolution, multiplier, invalid data, and immutability.
- Extend quest tests for the evolution achievement.
- Run CI and observe RED before implementing the module.

## Task 2 — Implement pure evolution rules
- Add src/evolution.js with costs, multiplier, and evolve transaction.
- Run tests until GREEN.

## Task 3 — Integrate save and combat stats
- Add evolved:false to hero progression defaults.
- Apply evolution multiplier after star multiplier to HP, attack, defense, and power.
- Preserve all existing Level 1–5 skill and star calculations.

## Task 4 — Build evolution UI and visual feedback
- Add requirements/status/action panel to Equipment & Upgrade.
- Add evolved badges to hero cards and detail.
- Add subtle aura to home and battle hero display.
- Add successful evolution action with exact resource deduction and persistence.

## Task 5 — Add achievement integration
- Add heroEvolutions stat and hero_evolution event.
- Add “Thần tướng tiến hóa” for three evolved heroes, reward 1,200 gold and 150 gems.
- Count only successful evolutions.

## Task 6 — Style, document, and verify
- Add responsive evolution panel and reduced-motion support.
- Update README/version to v0.12.0.
- Add node --check src/evolution.js to CI.
- Run all existing Campaign, animation, summon, quest, Tower, skill, awakening, shop, and evolution tests.
- Review resource deduction, save migration, stat multiplication order, and repeat-evolution guards.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: src/evolution.js, tests/evolution.test.js
- New: docs/superpowers/specs/2026-12-27-hero-evolution-design.md
- New: docs/superpowers/plans/2026-12-27-hero-evolution-v0.12.0-plan.md
- Update: src/main.js, src/quests.js, tests/quests.test.js, styles.css, README.md, .github/workflows/test.yml
