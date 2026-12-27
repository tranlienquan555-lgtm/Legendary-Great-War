# Equipment Expansion v0.13.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.13.0
- Baseline: main / v0.12.0
- Scope: Add two permanent equipment slots and centralize equipment upgrade math.

## 1. Goal

Expand hero builds from three equipment slots to five. Add a Charm and Boots slot while preserving existing weapon, armor, and rune values/costs exactly.

## 2. Equipment slots and bonuses

Bonuses are per equipment level and apply before star/evolution multipliers.

| Slot | Vietnamese name | HP | ATK | DEF | Power |
|---|---|---:|---:|---:|---:|
| weapon | Vũ khí | 0 | +14 | 0 | +26 |
| armor | Giáp | +85 | 0 | +7 | +18 |
| rune | Ngọc nguyên tố | +20 | +4 | +3 | +32 |
| charm | Bùa hộ mệnh | +55 | 0 | +4 | +22 |
| boots | Giày chiến thần | +35 | +4 | +2 | +18 |

- Every slot starts at level 0.
- Maximum equipment level remains 10.
- Existing three slot bonuses are unchanged.
- Equipment bonuses are multiplied by the hero's star and evolution multipliers in the same way as current stats.

## 3. Upgrade costs

Cost to upgrade a slot currently at level L:
- Weapon/Armor: 180 + 150 * L gold.
- Rune: 220 + 170 * L gold.
- Charm/Boots: 240 + 160 * L gold.
- At level 10, upgrade is unavailable.
- No gems or new currencies are required.

## 4. Save compatibility

- Add charm: 0 and boots: 0 to each hero progression record.
- Existing weapon, armor, and rune levels remain unchanged.
- Malformed/negative levels normalize to 0; values above 10 clamp to 10.
- Existing stars, evolution, skill levels, shards, inventory, currencies, Campaign, Arena, Tower, summon, and quest data remain unchanged.

## 5. UI

- Expand Equipment & Upgrade to show five slots.
- Show each slot's level, bonuses, next cost, and upgrade action.
- Disable max-level or unaffordable upgrades.
- Keep the layout responsive across desktop/mobile.
- The existing “Bậc thầy rèn đúc” achievement counts successful upgrades across all five slots.

## 6. Technical design

Add pure module src/equipment.js:
- GEAR_MAX_LEVEL
- GEAR_SLOTS
- normalizeGearLevels(value)
- getGearUpgradeCost(slot, currentLevel)
- getGearBonuses(levels)
- upgradeGearLevel(levels, slot, gold)

The module must be deterministic, mutation-free, and free of DOM/storage/browser access.

## 7. Out of scope

- Random equipment drops, rarity tiers, set bonuses, crafting, dismantling, and trading.
- Changing existing weapon, armor, or rune costs/bonuses.
- New equipment art or animation.
- Online equipment synchronization.

## 8. Acceptance criteria

1. Five equipment slots appear in the equipment screen.
2. Existing weapon/armor/rune costs and bonuses are unchanged.
3. Charm and Boots have the specified bonuses/costs.
4. All slots cap at level 10.
5. Successful upgrades deduct exact gold and increment only the chosen slot.
6. Invalid, max-level, or unaffordable upgrades do not mutate resources.
7. Old saves gain charm/boots at level 0 without losing existing gear levels.
8. All gear bonuses correctly combine with star/evolution multipliers.
9. Existing Campaign, Arena, Tower, summon, skill, awakening, evolution, shop, and item mechanics remain intact.
10. All automated tests and syntax checks pass.
