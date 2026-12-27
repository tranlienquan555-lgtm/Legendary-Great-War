# Hero Skill Mastery v0.9.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.9.0
- Baseline: main / v0.8.0
- Scope: Per-hero upgrades for the four existing combat skills.

## 1. Goal

Give every owned hero a deeper progression path by allowing each of their four skills to be upgraded independently. Skill upgrades must use existing gold and fit into the current Equipment & Upgrade screen.

## 2. Upgrade rules

- Each hero has four independent skill levels.
- All four skills start at Level 1.
- Maximum skill level is 5.
- Upgrade cost for a skill currently at level (L): `180 + (L - 1) * 160` gold.
- Costs by next level: 180, 340, 500, 660 gold.
- No gems, new currencies, duplicate heroes, or real-money purchases are required.
- A skill can only be upgraded if the selected hero is owned, the skill index is valid, the skill is below level 5, and the player has enough gold.

## 3. Combat effects

For a skill at level (L):
- Multiplier: `baseMultiplier + (L - 1) * 0.12`.
- Cooldown: `max(1, baseCooldown * (1 - (L - 1) * 0.04))` seconds.
- Energy cost, skill kind, stun behavior, base healing formula, and base skill identity remain unchanged.
- Level 5 therefore adds +0.48 to the multiplier and reduces base cooldown by 16% (subject to the 1-second minimum).
- The same calculation applies consistently to all heroes and all four skills.

## 4. Save compatibility

Add `skillLevels: [1, 1, 1, 1]` to each hero's `heroProgress`.
- Existing hero progression and equipment levels remain unchanged.
- Existing saves without skill levels receive four Level 1 skills.
- Malformed arrays are normalized to exactly four values in the range 1–5.
- Skill upgrades are saved in the existing local save.

## 5. UI

- Add a “Kỹ năng anh hùng” section to the existing Equipment & Upgrade screen.
- Show each skill's current level, current multiplier, current cooldown, next-level stats, and upgrade cost.
- Disable upgrade for unowned heroes, insufficient gold, or max-level skills.
- Show Level 1–5 on the in-battle skill buttons.
- Keep layout responsive and compatible with reduced-motion settings.

## 6. Quest/achievement integration

- Add a permanent `skillUpgrades` statistic.
- Count only successful skill upgrades.
- Add the “Bậc thầy huấn luyện” achievement at 10 successful skill upgrades, rewarding 500 gold and 70 gems.
- Existing daily quests and other achievements remain unchanged.

## 7. Out of scope

- Changing skill energy costs, kinds, names, or base effects.
- New skills, skill trees, skill shards, or gems as upgrade costs.
- Changing base hero stats, equipment costs, or level-up rules.
- Online synchronization or paid progression.

## 8. Acceptance criteria

1. Every hero has four skill levels initialized to 1.
2. Skill levels are independent per hero and per skill.
3. Maximum level is 5.
4. Upgrade costs follow the specified formula.
5. Successful upgrades deduct exact gold and persist.
6. Insufficient gold, invalid skill index, unowned hero, and max-level upgrades do not mutate gold or levels.
7. Skill multiplier and cooldown change according to the specified formulas.
8. In-battle buttons show the skill level and combat uses upgraded stats.
9. Old saves migrate without losing hero levels, gear, currencies, or other progress.
10. Successful upgrades count toward the new achievement.
11. Campaign, Arena, Tower, Summoning, and existing skill behavior remain intact at Level 1.
12. Automated tests and syntax checks pass.
