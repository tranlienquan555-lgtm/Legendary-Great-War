# Campaign Mode — Design Specification

**Project:** Legendary Great War  
**Target release:** Version 0.4.0  
**Status:** Approved concept; detailed specification prepared for review  
**Date:** 2026-12-27

## 1. Goal

Add an offline Campaign mode that lets players explore a fantasy world, clear connected stages, fight region bosses, earn rewards, and unlock the next region. Reuse the existing battle engine and preserve all Version 0.3 player data.

## 2. Scope

### Included in the first implementation
- A Campaign entry in the main navigation and a clear entry point from the home screen.
- A world/region selection screen with five regions.
- Five stages per region (25 stages total).
- Stage states: locked, available, completed; show the player's current progression.
- Stage detail/confirmation before battle.
- Normal enemy encounters on stages 1–4 and a region boss on stage 5.
- Campaign battle configuration passed into the existing battle system.
- Victory rewards and progression saved locally.
- Replay of any previously unlocked/completed stage.
- Responsive layout for desktop and mobile; preserve existing PC battle keyboard controls.
- A safe save-data migration that retains current hero, equipment, currencies, and existing progress.

### Not included yet
- Online accounts/cloud saves, PvP, guilds, chat, leaderboard.
- Multiple waves in one stage, branching routes, stamina/energy systems.
- Full unique illustrated backgrounds and animated enemy sprites for all 25 stages.
- New hero skills or changes to the existing combat balance outside campaign tuning.

## 3. World and regions

The campaign contains five sequential regions:

1. **Vùng Đất Hoang Tàn** — ruined wasteland; region boss: **Quái Thú Hư Không**.
2. **Rừng Cổ Đại** — enchanted ancient forest; region boss: **Cổ Thụ Hắc Ám**.
3. **Sa Mạc Hủy Diệt** — scorched desert; region boss: **Hỏa Sa Vương**.
4. **Vương Quốc Băng Giá** — frozen kingdom; region boss: **Băng Long Cổ Đại**.
5. **Vực Thẳm Bóng Đêm** — dark abyss and demon stronghold; region boss: **Ma Đế Hắc Ám**.

Each region contains five sequential stages. Stages 1–4 are standard encounters; stage 5 is the region boss.

## 4. Unlock and replay rules

- A fresh save starts with Region 1, Stage 1 available.
- Winning a stage marks it completed and unlocks the next stage.
- Winning a region's Stage 5 unlocks Stage 1 of the next region.
- A stage cannot be started while locked.
- Any unlocked stage can be replayed, including completed stages.
- Losing a stage does not advance progression or award victory rewards.
- Progress is stored locally in the existing save object and survives reloads on the same browser profile.
- Campaign progress is not synchronized across devices in this offline release.

## 5. Battle integration

- Selecting a stage opens a compact stage detail panel with region, stage number, enemy/boss name, difficulty label, and first-clear/replay reward information.
- Starting the stage configures the existing battle screen with stage-specific encounter data.
- Reuse movement, basic attack, four skills, guard, support summon, auto battle, sound, combat effects, and keyboard bindings.
- The battle HUD displays the selected region and stage rather than the current generic arena label.
- Existing Arena mode remains available and continues to use its current Void Beast encounter.
- Campaign victory/defeat returns to a result state with a clear action to continue, replay, or return to the map.
- The campaign encounter's enemy HP and attack pressure scale by region and stage; exact values are defined in the implementation plan and covered by tests.

## 6. Rewards

- First-time stage victory grants the stage's campaign reward and marks it claimed.
- Replaying a cleared stage grants a smaller repeat reward to prevent farming from being identical to first-clear progression.
- Stage rewards use existing currencies (gold, gems) and hero EXP; no new currency is introduced in this release.
- Region boss first clears grant a larger reward than standard stages.
- Reward values must be visible before starting and summarized after victory.
- Defeat grants no campaign completion reward.

## 7. Save data and compatibility

- Add a versioned campaign object to the existing local save data.
- Store completed stage identifiers and the highest unlocked stage/region (or an equivalent normalized progression representation).
- Normalize and validate campaign data on load; malformed or missing campaign data must safely initialize to Region 1, Stage 1.
- Do not reset or overwrite existing gold, gems, ownedHeroes, selectedHero, heroProgress, sound preference, or win totals.
- Keep the existing localStorage key unless implementation inspection reveals a compelling compatibility reason not to.

## 8. User interface

- Add **Chiến dịch** to the main navigation.
- Campaign landing screen shows the five regions as a clear world map/region list with lock state and completion progress.
- Selecting an unlocked region shows its five connected stage nodes.
- Stage nodes visually distinguish locked, available, completed, and boss stages.
- Provide readable labels and accessible button text; do not rely on color alone for state.
- Use responsive CSS so the map remains usable on narrow screens. On small screens, a vertically arranged stage path is acceptable instead of a dense map.
- Keep existing visual identity and navigation patterns.

## 9. Acceptance criteria

1. A new player can enter Campaign and start Region 1, Stage 1.
2. Locked stages and regions cannot be started.
3. Winning a normal stage unlocks the next stage exactly once.
4. Winning a region boss unlocks the next region's first stage.
5. Losing a stage does not unlock content or pay victory rewards.
6. Replaying a completed stage is possible and uses replay rewards.
7. Campaign progress and reward-claim state survive a page reload.
8. Existing Version 0.3 save data loads without losing player progress or settings.
9. Arena mode still starts the original Void Beast battle and works independently of Campaign.
10. All existing PC keyboard controls and mobile buttons remain functional.
11. The campaign UI is usable on desktop and mobile layouts.
12. Automated checks cover save migration, unlock progression, reward rules, and encounter configuration; any browser-only checks are reported separately and honestly.

## 10. Technical direction

- Keep the current vanilla JavaScript/CSS architecture; do not add a framework.
- Separate campaign content/configuration and progression logic from rendering where practical.
- Reuse the existing battle engine by passing encounter configuration instead of duplicating combat logic.
- Add focused automated tests for pure progression/save/reward functions. First inspect the repository's current test tooling; introduce the smallest suitable test setup only if needed.
- Follow test-driven development: write a failing test, implement the smallest change, run the test, then refactor.
- Verify the final diff and run all available checks before reporting completion.
