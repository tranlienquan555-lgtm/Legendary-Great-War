# Daily Login Rewards v0.16.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: tests first, inject date keys, reject duplicate claims, and preserve the current save backup/restore flow.

**Goal:** Add a seven-day daily login reward cycle using existing gold and gems.

**Architecture:** Pure date/reward rules in src/dailyLogin.js; save/UI integration in src/main.js; achievement in src/quests.js; responsive UI in styles.css.

## Task 1 — Add failing tests
- Create tests/dailyLogin.test.js.
- Cover reward table, first claim, same-day duplicate rejection, consecutive day advancement, missed-day reset, Day 7 wrap, invalid dates, normalization, and immutability.
- Extend quest tests for the seven-claim achievement.
- Run CI and observe RED before implementing the module.

## Task 2 — Implement pure daily login rules
- Add src/dailyLogin.js.
- Use explicit YYYY-MM-DD arguments; do not read system time in the pure module.
- Run tests until GREEN.

## Task 3 — Integrate save and achievement
- Add default dailyLogin state and normalize on load.
- Add loginClaims stat and daily_login_claim event.
- Add “Điểm danh đều đặn” for seven successful claims, reward 600 gold and 80 gems.

## Task 4 — Build daily login screen
- Add Điểm danh navigation.
- Display seven reward cards, current streak, total claims, next available day, and claim status.
- Add claim action that updates dailyLogin, gold, gems, achievement progress, and persistence exactly once.

## Task 5 — Style, document, and verify
- Add responsive reward calendar styles.
- Update README/version to v0.16.0.
- Add node --check src/dailyLogin.js to CI.
- Run all existing Campaign, animation, summon, quest, Tower, skill, awakening, evolution, shop, equipment, backup, loot, and daily login tests.
- Review local date behavior and save backup/restore compatibility.
- Merge only after CI passes; do not claim browser verification unless performed.

## Expected files
- New: src/dailyLogin.js, tests/dailyLogin.test.js
- New: docs/superpowers/specs/2026-12-27-daily-login-design.md
- New: docs/superpowers/plans/2026-12-27-daily-login-v0.16.0-plan.md
- Update: src/main.js, src/quests.js, tests/quests.test.js, styles.css, README.md, .github/workflows/test.yml
