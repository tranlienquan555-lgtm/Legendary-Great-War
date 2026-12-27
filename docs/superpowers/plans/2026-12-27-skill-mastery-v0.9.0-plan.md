# Hero Skill Mastery v0.9.0 — Implementation Plan

> Follow the Superpowers-compatible workflow: add failing tests first, keep skill math pure, preserve save compatibility, and review the battle/UI integration.

**Goal:** Add independent Level 1–5 upgrades for every hero's four skills, using gold and existing progression UI.

**Architecture:** Pure formulas and upgrade transactions in `src/skillProgression.js`; per-hero save and battle integration in `src/main.js`; UI styling in `styles.css`; skill-upgrade achievement in `src/quests.js`.

## Task 1 — Write failing tests
- Create `tests/skillProgression.test.js`.
- Cover normalization, upgrade cost formula, level cap, gold validation, independent skills, multiplier/cooldown formulas, immutability, and legacy save defaults.
- Run CI and observe RED before implementing the module.

## Task 2 — Implement pure skill progression
- Add `src/skillProgression.js`.
- Export constants, `normalizeSkillLevels`, `getSkillUpgradeCost`, `upgradeSkillLevel`, and `getSkillCombatStats`.
- Keep all functions deterministic and DOM/storage-free.
- Run tests until GREEN.

## Task 3 — Integrate save and skill calculations
- Add four Level 1 skill levels to each hero's progression defaults.
- Normalize existing/malformed skill arrays.
- Update `skillsFor(hero)` to apply skill level multiplier and cooldown adjustments.
- Preserve skill energy costs and all skill kinds/effects.

## Task 4 — Build the upgrade UI
- Add a four-card skill mastery section to Equipment & Upgrade.
- Show current and next stats, level, cost, and disabled states.
- Add the upgrade action with validation, gold deduction, persistence, sound, and toast.
- Display skill level on in-battle buttons.

## Task 5 — Add achievement integration
- Add `skillUpgrades` stat/event to `src/quests.js`.
- Add the “Bậc thầy huấn luyện” achievement at 10 upgrades.
- Count only successful upgrades.

## Task 6 — Style, document, and verify
- Add responsive skill cards and reduced-motion support.
- Update README/version to v0.9.0.
- Add `node --check src/skillProgression.js` to CI.
- Run all existing Campaign, animation, summoning, quest, tower, and new skill progression tests.
- Review Level 1 parity, gold deduction, save migration, and max-level guards.
- Merge after CI passes; do not claim browser verification unless performed.

## Expected files
- New: `src/skillProgression.js`, `tests/skillProgression.test.js`
- New: `docs/superpowers/specs/2026-12-27-skill-mastery-design.md`
- New: `docs/superpowers/plans/2026-12-27-skill-mastery-v0.9.0-plan.md`
- Update: `src/main.js`, `src/quests.js`, `tests/quests.test.js`, `styles.css`, `README.md`, `.github/workflows/test.yml`
