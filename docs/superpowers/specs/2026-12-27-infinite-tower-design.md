# Infinite Tower v0.8.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.8.0
- Baseline: main / v0.7.0
- Scope: Endless single-boss-floor progression using the existing battle engine.

## 1. Goal

Add an endless tower mode that gives players a repeatable long-term challenge after Campaign and Arena. Reuse the existing combat engine, controls, skills, support ally, auto-battle, rewards, and hero progression.

## 2. Progression rules

- The tower starts at Floor 1.
- Only the next uncleared floor is playable.
- Winning a floor permanently clears it and unlocks the next floor.
- Losing does not advance progress or grant rewards; the player can retry the same floor.
- Previously cleared floors cannot be replayed for rewards. This prevents resource farming.
- Every 10th floor is a boss floor (10, 20, 30, ...).
- There is no fixed maximum floor; enemy health and attack pressure scale with floor number.

## 3. Encounter scaling

For floor (n), where (n) is a positive integer:
- Boss flag: (n \bmod 10 = 0).
- Enemy HP: `round(1800 + 180*n + 18*n^1.35)`.
- Attack pressure: `62 + floor(1.45*n)`.
- Normal enemy: “Hộ Vệ Tháp Tầng n” with shield-themed icon.
- Boss enemy: “Thủ Hộ Giả Tầng n” with dragon-themed icon.

Scaling is deterministic and must remain safe for large floor values.

## 4. Rewards

First-clear rewards only:
- Normal floor: `55 + 9*n` gold, `3 + (n mod 5)` gems, `60 + 7*n` hero XP.
- Boss floor: `180 + 14*n` gold, `25 + floor(n/2)` gems, `220 + 10*n` hero XP.

Rewards are added to existing currencies and the selected hero's XP. No new currency is introduced.

## 5. Save compatibility

Add a versioned `tower` object to the existing local save:
- `version: 1`
- `highestFloor: 0` (no floors cleared initially)
- `totalAttempts: 0`

Old saves migrate to floor 1 without losing Campaign, Arena, summons, quests, currencies, hero ownership, equipment, or sound preferences. Starting a valid attempt increments attempts. A valid victory advances exactly one floor.

## 6. Technical design

Add a pure module `src/tower.js`:
- `createDefaultTowerProgress()`
- `normalizeTowerProgress(value)`
- `getTowerFloorConfig(floor)`
- `getTowerFloorState(progress, floor)`
- `getNextTowerFloor(progress)`
- `recordTowerAttempt(progress, floor)`
- `completeTowerFloor(progress, floor)`
- `getTowerReward(floor)`

The module must not access DOM, localStorage, timers, or browser globals. All progression operations return new state and reject locked/skipped floors.

## 7. UI and battle integration

- Add a “Tháp Vô Tận” navigation item and landing page.
- Show highest floor, next floor, boss milestones, expected enemy scaling, and next reward.
- The start button launches only the current frontier floor.
- Tower battles reuse the existing battle UI and keyboard controls.
- Victory shows reward and a “Tiếp tục tầng kế” action.
- Defeat shows no reward and a retry action.
- Leave-battle returns to the tower screen.
- Daily battle-win quest progress counts tower victories; Arena-only achievement progress does not.
- Preserve existing Campaign and Arena behavior.

## 8. Out of scope

- Multiplayer leaderboards or server validation.
- Floor replay rewards, energy limits, tickets, or paid entries.
- New combat mechanics, heroes, enemies art, or equipment types.
- Tower-specific quests/achievements (can be added later).

## 9. Acceptance criteria

1. Fresh save starts at Floor 1.
2. Only the frontier floor can be started and completed.
3. A loss leaves the frontier unchanged and grants no rewards.
4. A victory advances exactly one floor and pays the correct reward once.
5. Every tenth floor is a boss with the boss reward formula.
6. Enemy HP and attack pressure scale deterministically.
7. No fixed maximum floor is imposed.
8. Tower progress and attempts persist locally.
9. Old saves migrate without data loss.
10. Tower mode uses existing battle controls and does not change Campaign/Arena behavior.
11. All automated tests and JavaScript syntax checks pass.
12. Browser layout is reported separately from automated verification.
