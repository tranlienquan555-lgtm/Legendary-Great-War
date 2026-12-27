# Hero Awakening & Star Evolution v0.10.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.10.0
- Baseline: main / v0.9.0
- Scope: Per-hero star upgrades powered by duplicate-summon hero shards.

## 1. Goal

Make duplicate summons valuable beyond their existing gold compensation and add a meaningful long-term growth path for every hero. Each hero can awaken from 1 to 5 stars using hero-specific shards and gold.

## 2. Duplicate summon rewards

Keep all existing duplicate gold compensation unchanged. In addition, a duplicate grants shards for that exact hero:
- S: 5 shards
- SS: 8 shards
- SSS: 12 shards
- UR: 20 shards

Rules:
- Only duplicate copies grant shards; the first copy unlocks the hero.
- Shards are hero-specific and cannot be transferred between heroes.
- Shard rewards are recorded in summon result/history entries.
- The ten-pull SS+ guarantee must recalculate both gold and shard compensation if its final result is promoted to SS.

## 3. Star awakening

- Every owned hero begins at 1 star.
- Maximum is 5 stars.
- Each star upgrade consumes the selected hero's shards and gold:

| Upgrade | Shards | Gold |
|---|---:|---:|
| 1★ → 2★ | 10 | 250 |
| 2★ → 3★ | 20 | 500 |
| 3★ → 4★ | 30 | 750 |
| 4★ → 5★ | 40 | 1,000 |

- Only owned heroes can awaken.
- Insufficient shards, insufficient gold, invalid data, or maximum star level must not deduct resources.

## 4. Combat stat bonus

Each star above 1★ adds 5% to the hero's final HP, attack, defense, and power after level and equipment bonuses:
- Multiplier: `1 + (stars - 1) * 0.05`.
- 1★ keeps current v0.9.0 stats exactly unchanged.
- 5★ grants +20% to those final stats.
- Skill multipliers, cooldowns, energy costs, skill kinds, and animations are not changed by stars.

## 5. Save compatibility

- Add `stars: 1` to each hero's progression record.
- Add a top-level `heroShards` map keyed by hero ID.
- Existing saves migrate every hero to 1★ and zero hero-specific shards without losing gold, gems, equipment, levels, skills, Campaign, Arena, Tower, summons, quests, or achievements.
- Shard maps are normalized to known hero IDs and non-negative safe integers.
- Existing summon history without shard compensation remains valid and normalizes to zero for that historical field.

## 6. UI

- Show star count on hero collection cards and the selected hero detail panel.
- Add a star awakening panel to Equipment & Upgrade.
- Show current stars, stat multiplier, current hero-specific shards, next upgrade cost, and the resulting star level.
- Disable the upgrade button for unowned heroes, insufficient resources, or 5★.
- Summon result cards and history show gold and shard compensation for duplicates.
- Add a permanent “Bậc thầy thức tỉnh” achievement for 10 successful star upgrades, rewarding 600 gold and 80 gems.

## 7. Technical design

Add a pure module `src/heroAwakening.js`:
- `DUPLICATE_SHARDS`
- `STAR_MAX_LEVEL`, `STAR_STAT_BONUS_PER_LEVEL`
- `createDefaultHeroShards(heroIds)`
- `normalizeHeroShards(value, heroIds)`
- `normalizeHeroStars(value)`
- `getDuplicateShardReward(rarity)`
- `addHeroShards(shards, heroId, rarity, heroIds)`
- `getStarUpgradeCost(stars)`
- `getStarMultiplier(stars)`
- `upgradeHeroStar(stars, shardBalance, goldBalance)`

The module must be pure, deterministic, and free of DOM/storage/browser access.

## 8. Out of scope

- Universal shard currency or shard conversion.
- Star level beyond 5.
- Skill level changes from stars.
- Hero evolution forms, new artwork, or animation changes.
- Online synchronization or real-money purchases.

## 9. Acceptance criteria

1. Duplicate gold rewards remain unchanged.
2. Duplicate copies grant the correct hero-specific shard amount.
3. Ten-pull guarantee promotion correctly recalculates shard compensation.
4. Every owned hero begins at 1★ and can reach 5★.
5. Upgrade costs match the table.
6. Star multipliers apply to HP, attack, defense, and power; 1★ is unchanged.
7. Invalid/insufficient/maxed upgrades do not spend resources.
8. Shards and stars persist per hero.
9. Legacy saves migrate without losing existing progress.
10. Summon results/history show duplicate shard rewards.
11. The awakening achievement counts only successful upgrades.
12. Campaign, Arena, Tower, quests, and skill mastery remain intact.
13. All automated tests and syntax checks pass.
