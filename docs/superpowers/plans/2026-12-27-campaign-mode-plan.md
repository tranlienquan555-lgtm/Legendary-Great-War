# Campaign Mode — Implementation Plan

**Project:** Legendary Great War  
**Target release:** Version 0.4.0  
**Design:** [Campaign Mode Design Specification](../specs/2026-12-27-campaign-mode-design.md)  
**Date:** 2026-12-27

## 1. Implementation approach

Implement Campaign as a new mode that reuses the existing battle engine. Keep the current vanilla JavaScript/CSS architecture and preserve the existing Arena encounter and its reward behavior.

Work test-first for campaign progression, save normalization, rewards, and encounter configuration. Keep browser rendering and DOM event wiring in `src/main.js`; move pure campaign data/rules into a small module so they can be tested without a browser.

The repository currently has no `package.json`, test directory, or visible automated test setup. Use Node's built-in test runner (no third-party dependencies) and add the smallest package configuration needed for ES modules and `npm test`.

## 2. Files to add or update

### Add
- `src/campaign.js` — region/stage definitions, IDs, progression normalization, unlock rules, reward calculation, encounter scaling.
- `tests/campaign.test.js` — automated tests for the pure campaign module.
- `package.json` — mark the project as ES modules and expose `npm test` using `node --test`.

### Update
- `src/main.js` — campaign save migration, campaign/map UI, stage selection, battle mode routing, reward handling, and navigation.
- `styles.css` — region cards, stage path/nodes, selected-stage panel, campaign result state, responsive behavior.
- `README.md` — document Campaign v0.4.0 and test command.

Do not change `index.html` unless implementation reveals a necessary accessibility or metadata adjustment.

## 3. Data model and pure rules

### Region and stage data
Define five regions and five stages per region (25 stable stage IDs). Each region has a display name, short description, visual theme, and boss name. Each stage has a stable ID, number, enemy name, difficulty label, boss flag, and encounter/reward metadata.

Region content:
1. Vùng Đất Hoang Tàn — boss Quái Thú Hư Không.
2. Rừng Cổ Đại — boss Cổ Thụ Hắc Ám.
3. Sa Mạc Hủy Diệt — boss Hỏa Sa Vương.
4. Vương Quốc Băng Giá — boss Băng Long Cổ Đại.
5. Vực Thẳm Bóng Đêm — boss Ma Đế Hắc Ám.

Stages 1–4 in each region are standard encounters; stage 5 is that region's boss. Use the following provisional encounter roster so every stage has a distinct identity:

| Region | Stage 1 | Stage 2 | Stage 3 | Stage 4 | Stage 5 boss |
|---|---|---|---|---|---|
| Vùng Đất Hoang Tàn | Sói Hoang Tàn | Kẻ Cướp Phế Tích | Chiến Binh Sa Ngã | Hộ Vệ Hư Không | Quái Thú Hư Không |
| Rừng Cổ Đại | Nhện Rừng Cổ | Yêu Tinh Rễ Cây | Thợ Săn Bóng Lá | Linh Thú Mục Rữa | Cổ Thụ Hắc Ám |
| Sa Mạc Hủy Diệt | Bọ Cạp Đỏ | Chiến Binh Cát | Thằn Lằn Dung Nham | Kỵ Sĩ Bão Cát | Hỏa Sa Vương |
| Vương Quốc Băng Giá | Sói Tuyết | Cung Thủ Băng | Kỵ Sĩ Pha Lê | Người Khổng Lồ Băng | Băng Long Cổ Đại |
| Vực Thẳm Bóng Đêm | Quỷ Bóng Đêm | Kẻ Canh Cổng | Tu Sĩ Hắc Ám | Đao Phủ Vực Sâu | Ma Đế Hắc Ám |

Use temporary emoji/CSS enemy presentation where dedicated enemy art does not exist; do not imply all 25 enemies have custom illustrations.

### Save shape
Add a versioned `campaign` object to the existing save object, retaining the existing localStorage key `legendary-great-war-save-v1`.

Recommended normalized shape:
- `version: 1`
- `completedStageIds: string[]`
- `claimedFirstClearStageIds: string[]`

Derive the next available stage from completed IDs rather than storing multiple competing progress counters. A fresh or invalid campaign save normalizes to no completed stages, which makes Region 1 Stage 1 the only available stage. Normalization must reject unknown IDs, remove duplicates, and avoid throwing on malformed data.

The migration must preserve every existing Version 0.3 field, including gold, gems, ownedHeroes, selectedHero, totalWins, soundEnabled, and heroProgress. Keep the existing save key.

### Unlock rules
- Stage 1 of Region 1 is available on a fresh save.
- A stage is startable only if every preceding stage in the global campaign order is completed, or the stage itself has already been unlocked by that progression.
- Completing a stage unlocks the next stage.
- Completing stage 5 unlocks stage 1 of the next region.
- Completed stages remain replayable.
- Locked stages cannot be started even if a UI button is manipulated or a stale selection is present.
- Repeated victory must not duplicate first-clear rewards or completion IDs.

## 4. Reward and encounter balance

Keep Arena rewards unchanged: 75 gold, 20 gems, and 120 hero EXP per Arena victory.

Campaign rewards are separate from Arena rewards and are granted only after a campaign victory:
- Standard stage first clear: 90 gold, 15 gems, 100 hero EXP.
- Standard stage replay: 35 gold, 5 gems, 45 hero EXP.
- Region boss first clear: 180 gold, 40 gems, 180 hero EXP.
- Region boss replay: 70 gold, 10 gems, 75 hero EXP.
- Defeat: no campaign reward and no progression update.

Show the exact reward preview in the stage detail panel. Show the actual reward and whether it was a first clear or replay in the victory/result state.

Use deterministic encounter scaling so it can be unit-tested:
- Enemy max HP = 2,200 + (regionIndex × 700) + (stageIndex × 180), where both indexes are zero-based.
- Enemy attack pressure = 70 + (regionIndex × 7) + (stageIndex × 3).
- Keep the existing Arena encounter at 2,600 HP and its current enemy attack calculation.
- Pass encounter values into battle state; do not let campaign scaling leak into Arena.

These are initial prototype values and can be tuned after the player tests the campaign.

## 5. Battle integration

Refactor the current `createBattle()` into a mode-aware entry point while preserving its existing default Arena behavior.

Battle state should identify:
- `mode: "arena" | "campaign"`
- `encounter` metadata (enemy name, max HP, attack pressure, region/stage IDs where relevant)
- campaign stage ID only for campaign battles.

For Campaign, use a distinct view state such as `campaign-battle`; update keyboard handling so the existing A/D, arrows, J/Space, Q/W/E/R, K, F, and T controls work in both Arena and Campaign battles. Keep the current Arena view and entry flow unchanged.

Update battle rendering to read the enemy name, encounter label, and HP from battle state instead of hardcoding the Void Beast. Keep hero skills, effects, sound, support, auto battle, and all existing controls.

On victory:
- Arena: preserve the current 75 gold / 20 gems / 120 EXP behavior.
- Campaign: grant the first-clear or replay reward, update campaign completion once, persist, and display a campaign result state with actions to continue to the next available stage, replay the current stage, or return to the campaign map.

On defeat, do not modify campaign progression or award campaign completion rewards.

Leaving a battle must clear the auto-battle timer. Returning to Campaign must preserve the selected region/stage context; returning to Arena must remain independent.

## 6. UI implementation

### Navigation and home
- Add a Campaign navigation item without removing existing navigation.
- Make the home Campaign quick card an actual entry point.
- Update the prototype/version labels to 0.4.0 when the feature is complete.

### Campaign map
- Show all five regions with name, boss, completion count, and locked/unlocked/completed state.
- Region 1 is available on a fresh save. Later regions unlock only after the previous region boss is defeated.
- Selecting an unlocked region reveals its five stages.
- Stage nodes visibly distinguish locked, available, completed, and boss states using text/icons as well as color.
- Selecting a startable stage opens a detail panel with enemy, difficulty, first-clear/replay status, and reward preview.
- Do not make locked nodes actionable.

### Responsive behavior
- Desktop: region cards and a connected horizontal/compact stage path where space permits.
- Mobile: stack regions and stages vertically; ensure buttons are large enough to tap and text does not overflow.
- Preserve existing mobile bottom navigation and battle control layout.

## 7. Test-first task sequence

For each task: add a focused failing test first, run it to confirm failure, implement the smallest change, rerun the test, then refactor.

### Task 1 — Test tooling
1. Add `package.json` with `"type": "module"` and `"test": "node --test"`.
2. Add an initial test proving the test runner can import a module.
3. Run `npm test`.

### Task 2 — Campaign data and normalization
1. Add tests for exactly five regions, five stages per region, stable unique IDs, and boss stage placement.
2. Add tests for fresh-save normalization, missing campaign data, malformed data, duplicate IDs, and unknown IDs.
3. Implement `src/campaign.js` content and normalization.
4. Run `npm test`.

### Task 3 — Unlock and replay rules
1. Test that only Region 1 Stage 1 is initially available.
2. Test that completing a normal stage unlocks only the next stage.
3. Test that completing a region boss unlocks the next region's first stage.
4. Test that completed stages can be replayed and locked stages cannot start.
5. Test idempotent completion (no duplicate IDs).
6. Implement pure progression helpers and rerun tests.

### Task 4 — Rewards and encounter scaling
1. Test standard first-clear, standard replay, boss first-clear, boss replay, and defeat reward cases.
2. Test encounter HP/attack values at the beginning, end, and across region boundaries.
3. Implement deterministic reward and encounter helpers.
4. Run `npm test`.

### Task 5 — Save migration
1. Add a regression test fixture matching the existing Version 0.3 save shape.
2. Test that loading/migrating preserves all existing fields while adding a normalized campaign object.
3. Test malformed JSON fallback behavior and campaign-only corruption behavior where practical.
4. Integrate migration into `loadSave()` without changing the localStorage key.
5. Run `npm test`.

### Task 6 — Campaign map and navigation
1. Add Campaign navigation and home entry point.
2. Render region and stage states from the pure campaign helpers.
3. Add selected-region and selected-stage UI state.
4. Enforce locked-stage validation again in the action handler, not only in the UI.
5. Add campaign CSS and responsive layout.
6. Run `npm test` and inspect the changed diff.

### Task 7 — Battle integration
1. Add tests for campaign encounter configuration and mode-specific reward routing where pure helpers can cover them.
2. Add mode/encounter metadata to battle state.
3. Make battle rendering use encounter metadata.
4. Keep Arena default values and rewards unchanged.
5. Extend keyboard handling to campaign battles while preserving all existing key mappings.
6. Ensure timers are stopped when leaving either battle mode.
7. Run `npm test`.

### Task 8 — Campaign result and persistence
1. Test completion/reward idempotency through the pure campaign functions.
2. On campaign victory, persist completion and pay the correct reward once.
3. On replay victory, pay replay reward without duplicating first-clear completion.
4. On defeat, award nothing and leave progression unchanged.
5. Add continue/replay/map actions.
6. Run `npm test`.

### Task 9 — Documentation and final verification
1. Update README with Campaign v0.4.0, offline/local save behavior, and `npm test`.
2. Run all automated tests.
3. Review the complete diff for accidental Arena/save/control regressions.
4. Check that the repository has no accidental dependencies or generated artifacts.
5. Report automated test results separately from browser-only checks.
6. Ask the user to open the deployed GitHub Pages site and test the Campaign flow on desktop and mobile. Do not claim browser verification unless actually performed.

## 8. Acceptance checklist

- [ ] Fresh save enters Region 1 Stage 1.
- [ ] Five regions and 25 stages render.
- [ ] Locked regions/stages cannot be started.
- [ ] Winning a standard stage unlocks the next stage.
- [ ] Winning a region boss unlocks the next region.
- [ ] First-clear rewards are granted exactly once.
- [ ] Replay rewards are smaller and do not duplicate progression.
- [ ] Defeat gives no campaign reward and does not advance.
- [ ] Campaign progress survives reload.
- [ ] Existing Version 0.3 player data and settings survive migration.
- [ ] Arena still uses the Void Beast, 2,600 HP, and existing Arena rewards.
- [ ] Existing PC keyboard controls and mobile buttons work in both battle modes.
- [ ] Campaign layout is usable on desktop and mobile.
- [ ] Automated tests pass; browser checks are reported honestly.

## 9. Implementation guardrails

- Do not rewrite the battle engine or introduce a frontend framework.
- Do not change the existing save key.
- Do not reset player data.
- Do not alter Arena rewards or Void Beast balance.
- Do not claim custom enemy artwork exists when placeholder presentation is used.
- Keep campaign progression/reward rules pure and testable.
- If code inspection reveals a conflict with this plan, stop and revise the plan before making a broad implementation change.
