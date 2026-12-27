# Shop & Battle Consumables v0.11.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.11.0
- Baseline: main / v0.10.0
- Scope: Offline gold shop and four consumable battle items.

## 1. Goal

Give players a useful way to spend earned gold and add tactical item use to Campaign, Arena, and Tower battles. All purchases use in-game gold; no real-money purchases or online services.

## 2. Shop inventory

| Item | Price | Maximum stack | Battle effect |
|---|---:|---:|---|
| Bình Hồi Phục | 120 gold | 5 | Restore 35% of max HP |
| Bình Năng Lượng | 90 gold | 5 | Restore 40 energy |
| Thuốc Cường Công | 160 gold | 3 | +25% attack for the next 3 successful attacks/skills |
| Thuốc Hộ Thể | 160 gold | 3 | Reduce the next 3 incoming hits by 35% |

Rules:
- Items are stored in the player's local inventory.
- Purchases deduct exact gold and add one item.
- Purchases are rejected if the player lacks gold or the item is at maximum stack.
- Items are consumed only after their battle effect is accepted.
- A successful item use consumes the player's action; the enemy takes its normal response turn afterward.
- HP and energy potions cannot be used when already at maximum.
- Attack/defense elixirs cannot be used while the same buff is already active.
- No item can revive a defeated hero or extend a finished battle.

## 3. Battle use

- Add four item buttons to the existing battle UI.
- Show current inventory count on each button.
- Disable unavailable items and items whose effect cannot currently apply.
- PC hotkeys 1–4 use the corresponding item; existing A/D, J/Space, Q/W/E/R, K, F, and T controls remain unchanged.
- Health potion restores round(maxHeroHp * 0.35), capped at max HP.
- Energy potion restores 40, capped at 100.
- Attack elixir gives a 1.25 multiplier to the next three successful basic attacks/skills.
- Defense tonic multiplies the next three incoming damage hits by 0.65 after guarding is calculated.
- Buff counters decrease only when the corresponding successful attack/skill or incoming hit occurs.

## 4. Save compatibility

Add a top-level inventory object with four counters:
- health-potion: 0
- energy-potion: 0
- attack-elixir: 0
- defense-tonic: 0

Old saves migrate to zero item counts without losing hero shards, stars, levels, skills, equipment, currencies, Campaign, Arena, Tower, summons, or quests.

## 5. Quest/achievement integration

- Add permanent itemsUsed statistic and item_use event.
- Add “Nhà giả kim” achievement at 20 successful item uses, rewarding 700 gold and 90 gems.
- Failed/disabled item actions do not count.

## 6. Technical design

Add pure module src/shop.js:
- SHOP_ITEMS
- createDefaultInventory()
- normalizeInventory(value)
- getShopItem(itemId)
- getInventoryCount(inventory, itemId)
- purchaseItem(inventory, itemId, gold)
- consumeItem(inventory, itemId)

The module must be deterministic and free of DOM/storage/browser access.

## 7. UI

- Add a “Cửa hàng” navigation item.
- Display all four items, effects, prices, owned count, and purchase button.
- Show max-stack and insufficient-gold states.
- Add item buttons to battle HUD with counts and appropriate disabled states.
- Display active buff turns in battle status.
- Keep responsive layout and reduced-motion support.

## 8. Out of scope

- Item crafting, selling, trading, loot drops, premium currency purchases, and real-money payments.
- More than four consumable types.
- Inventory weight or equipment slots.
- Online market or server synchronization.

## 9. Acceptance criteria

1. Four shop items appear with correct prices and maximum stacks.
2. Purchases deduct gold exactly once and respect max stacks.
3. Failed purchases do not mutate inventory or gold.
4. Inventory persists locally and old saves migrate safely.
5. Battle items apply their exact effects and consume one item only on success.
6. Attack/defense buffs last three successful triggers and do not stack.
7. Items work in Campaign, Arena, and Tower.
8. Existing keyboard controls remain unchanged; 1–4 are added for items.
9. The “Nhà giả kim” achievement counts 20 successful item uses.
10. Existing combat, progression, summon, and reward rules remain unchanged.
11. All automated tests and syntax checks pass.
