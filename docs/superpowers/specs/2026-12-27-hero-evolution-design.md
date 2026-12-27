# Hero Evolution v0.12.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.12.0
- Baseline: main / v0.11.0
- Scope: One permanent evolution for each hero after reaching 5★.

## 1. Goal

Add a final offline progression milestone after 5-star awakening. Evolution gives a meaningful use for additional hero-specific shards and visibly marks the evolved hero.

## 2. Evolution requirements

- The selected hero must be owned.
- The hero must have reached 5★.
- The hero must have at least 50 of that hero's own shards.
- The player must have at least 2,000 gold.
- Evolution is permanent and can only happen once per hero.
- A successful evolution consumes exactly 50 hero shards and 2,000 gold.
- Failed attempts do not spend resources.

## 3. Evolution benefit

- Evolution grants +15% to final HP, attack, defense, and power.
- This multiplier applies after level, equipment, and star multipliers.
- Combined with 5★, the total stat multiplier is 1.2 * 1.15 = 1.38 compared with the hero's non-levelled, unequipped base.
- Evolution does not change skills, skill levels, cooldowns, energy costs, or combat rules.

## 4. Save compatibility

- Add `evolved: false` to each hero's progression record.
- Existing saves receive `evolved: false` without losing stars, shards, levels, skills, equipment, inventory, currencies, or other progression.
- Only a strict boolean true is treated as evolved.

## 5. UI and visual feedback

- Add an evolution panel to Equipment & Upgrade.
- Show requirements, current state, and the +15% stat benefit.
- Disable the evolution action until all requirements are met.
- Show an evolved marker on hero cards and selected hero detail.
- Add a subtle evolved aura to the hero in the home feature and battle view.
- Keep the same hero artwork; new evolution artwork is outside this release.

## 6. Quest/achievement integration

- Add permanent `heroEvolutions` statistic and `hero_evolution` event.
- Add “Thần tướng tiến hóa” achievement for evolving 3 heroes, rewarding 1,200 gold and 150 gems.
- Count only successful evolution actions.

## 7. Technical design

Add pure module `src/evolution.js`:
- `EVOLUTION_GOLD_COST`
- `EVOLUTION_SHARD_COST`
- `EVOLUTION_STAT_MULTIPLIER`
- `getEvolutionMultiplier(evolved)`
- `evolveHero(stars, evolved, shardBalance, goldBalance)`

The module must be deterministic, mutation-free, and free of browser/DOM/storage access.

## 8. Out of scope

- Multiple evolution tiers, alternate forms, or new artwork.
- New currencies or shard conversion.
- Evolution of skills or equipment.
- Online or real-money purchases.

## 9. Acceptance criteria

1. Only owned 5★ heroes with 50 shards and 2,000 gold can evolve.
2. Successful evolution consumes exact resources and is permanent.
3. Evolved heroes receive +15% to final HP, attack, defense, and power.
4. Repeated evolution is rejected without spending resources.
5. Save migration defaults old heroes to not evolved.
6. Hero cards, detail, equipment, home, and battle show evolved status.
7. The achievement counts only successful evolutions.
8. Existing skill, summon, item, Campaign, Arena, and Tower behavior remains intact.
9. All automated tests and syntax checks pass.
