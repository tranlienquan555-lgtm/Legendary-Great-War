# Daily Quests & Achievements v0.7.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.7.0
- Baseline: main / v0.6.0
- Scope: Offline daily quests and permanent achievements.

## 1. Goal

Give players clear short-term and long-term goals, while creating a fair way to earn additional gold and gems through existing gameplay. The system must reuse Campaign, Arena, skills, support ally, equipment upgrades, and summoning events without changing their mechanics.

## 2. Daily quests

Five fixed daily quests are available. Progress and claim status reset automatically when the local calendar date changes; permanent achievement progress never resets.

| Quest | Event | Target | Reward |
|---|---|---:|---:|
| Chiến binh thức tỉnh | Win any battle | 1 | 120 gold, 15 gems |
| Chinh phục chiến dịch | Win Campaign stages | 2 | 180 gold, 25 gems |
| Bậc thầy kỹ năng | Successfully use skills | 5 | 100 gold, 15 gems |
| Đồng minh kề vai | Call support ally | 2 | 100 gold, 15 gems |
| Thợ rèn tập sự | Upgrade equipment | 1 | 120 gold, 15 gems |

Rules:
- Progress is recorded only after the corresponding gameplay action succeeds.
- A Campaign win counts only when stage completion is accepted by Campaign progression.
- Arena victories count toward the general battle-win quest and Arena achievements.
- Skills count only when their energy/cooldown validation succeeds.
- Equipment counts only when gold is successfully spent and the upgrade completes.
- Rewards are claimed manually once per day per quest.
- Unclaimed daily rewards expire at the next local date reset.
- Daily quests do not require real-money purchases.

## 3. Permanent achievements

Achievements are one-time milestones. Their progress is based on saved gameplay statistics and the current owned-hero count.

| Achievement | Requirement | Reward |
|---|---:|---:|
| Chiến thắng đầu tiên | 1 battle win | 150 gold, 20 gems |
| Nhà thám hiểm | 10 Campaign wins | 350 gold, 50 gems |
| Kẻ săn Boss | 5 Campaign boss wins | 600 gold, 80 gems |
| Nhà vô địch đấu trường | 10 Arena wins | 500 gold, 70 gems |
| Bậc thầy kỹ năng | 100 successful skill uses | 450 gold, 60 gems |
| Nhà sưu tập | Own 4 heroes | 350 gold, 50 gems |
| Bộ sưu tập huyền thoại | Own all 8 heroes | 1,200 gold, 150 gems |
| Người triệu hồi | 20 summon pulls | 450 gold, 60 gems |
| Đại triệu hồi sư | 80 summon pulls | 1,000 gold, 120 gems |
| Bậc thầy rèn đúc | 10 equipment upgrades | 500 gold, 70 gems |

Rules:
- Achievement progress is cumulative and permanent.
- Each achievement can be claimed once.
- Claiming an achievement does not reset its statistic.
- Ownership achievements are calculated from the unique owned-hero list.
- Summon pulls count individual heroes, so a ten-pull adds ten.

## 4. Save compatibility

Add a versioned `quests` object to the existing local save:
- `dayKey`
- `dailyProgress`
- `dailyClaimedIds`
- `achievementClaimedIds`
- permanent `stats` counters

Legacy saves receive a clean quest state without losing any existing data. Where the old save contains measurable progress, seed permanent achievements from total wins, completed Campaign stages/bosses, summon pulls, and equipment levels. When the local date changes, only daily progress and daily claims reset. Permanent statistics and achievement claims remain.

## 5. Technical design

Add a pure module `src/quests.js`:
- `DAILY_QUESTS`, `ACHIEVEMENTS`
- `createDefaultQuestState(dateKey)`
- `normalizeQuestState(value, dateKey)`
- `recordQuestEvent(state, event, amount, dateKey)`
- `getDailyQuestStatus(state, dateKey)`
- `claimDailyQuest(state, questId, dateKey)`
- `getAchievementStatus(state, ownedHeroCount)`
- `claimAchievement(state, achievementId, ownedHeroCount)`

The module must not access the DOM, localStorage, timers, or browser globals. It receives a date key from the caller so its behavior is deterministic and testable.

## 6. UI

- Add a Nhiệm vụ navigation item.
- Display daily quests and permanent achievements on one responsive page.
- Each card shows description, progress, reward, and a claim button.
- Incomplete claims are disabled; completed claims become available; claimed rewards show a completed state.
- Show daily reset date in local time and a short explanation that daily progress resets at the next local date.
- No modal should block the game.
- Respect reduced-motion preferences.

## 7. Out of scope

- Online daily reset enforcement or server time.
- Real-money purchases, ads, or premium battle passes.
- Randomized quest selection.
- New currencies or inventory types.
- Changes to Campaign/Arena combat, rewards, hero stats, summoning odds, or equipment costs.
- Cross-device synchronization.

## 8. Acceptance criteria

1. Five daily quests appear with the specified targets and rewards.
2. Only successful gameplay actions increase progress.
3. Daily progress and claims reset when local date changes.
4. Permanent stats and achievement claims survive date changes.
5. All ten achievements unlock at the specified milestones.
6. Daily and achievement rewards can each be claimed once.
7. Claiming adds gold/gems and persists without duplicate claims.
8. Old saves migrate without losing any player data.
9. Campaign, Arena, summoning, equipment, and combat rules remain unchanged.
10. Automated tests and JavaScript syntax checks pass.
11. Browser layout is reported separately from automated verification.
