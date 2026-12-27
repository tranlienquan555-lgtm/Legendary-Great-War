# Battle Loot Drops v0.14.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.14.0
- Baseline: main / v0.13.0
- Scope: Earn existing consumables as random loot after victories.

## 1. Goal

Give battles a chance to reward consumables in addition to existing gold, gems, and EXP. This creates an alternative source of shop items and encourages players to try Campaign, Arena, and Tower.

## 2. Drop tables

Each item is rolled independently once per victory. At most one of each item type can drop from a battle.

| Item | Normal encounter | Boss encounter |
|---|---:|---:|
| Health Potion | 18% | 30% |
| Energy Potion | 15% | 25% |
| Attack Elixir | 6% | 18% |
| Defense Tonic | 6% | 18% |

- Normal encounters include regular Campaign and Tower floors.
- Boss encounters include Campaign region bosses, Arena boss, and every tenth Tower floor.
- Drop rates do not vary by mode; boss status determines the table.
- Defeats grant no loot.
- Random source is injectable for deterministic tests.

## 3. Inventory handling

- Drops use the existing four-item inventory and stack limits.
- If an item stack is already full, that drop is discarded.
- Only items actually added to inventory appear in the reward summary.
- No new currency, item type, or inventory field is introduced.

## 4. Battle reward integration

- On victory, roll loot once and apply it after the mode's existing gold/gem/EXP rewards.
- Store actual awarded drops in the battle result.
- Show each item and quantity in the victory result panel.
- If no item drops, show a clear “no loot” message.
- Defeat results do not show or grant loot.
- Existing Campaign first-clear/replay rewards, Tower first-clear rewards, Arena rewards, and all progression remain unchanged.

## 5. Technical design

Add pure module src/loot.js:
- LOOT_DROP_RATES
- rollBattleLoot(isBoss, random)
- applyBattleLoot(inventory, drops)

The module must be deterministic with an injected random function, mutation-free, and free of DOM/storage/browser access.

## 6. Out of scope

- Equipment gear drops, rarity, crafting, and dismantling.
- New consumable types.
- Loot chests, pity, daily drop limits, or online trading.
- Changing existing battle rewards or drop rates by hero rarity.

## 7. Acceptance criteria

1. Normal and boss drop rates match the table.
2. Each item is rolled independently once per victory.
3. Randomness can be fully controlled in tests.
4. Inventory stack limits are respected.
5. Only successfully added items are reported as loot.
6. Victory grants loot once; defeat grants none.
7. Campaign, Arena, and Tower all use the shared loot path.
8. Existing gold/gem/EXP rewards are unchanged.
9. All automated tests and syntax checks pass.
