# Summoning System v0.6.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for implementation by project owner (autonomous development authorization)
- Target version: v0.6.0
- Baseline: main / v0.5.0
- Scope: Upgrade the existing offline summon prototype; no online services.

## 1. Goal

Replace the current test-only one-button summon with a complete, understandable, fair offline hero-summoning loop. Preserve all existing heroes, progression, Campaign, Arena, controls, and saved player data.

## 2. Player-facing design

### Summon options
- Single summon: 100 gems.
- Ten summons: 900 gems (10% discount compared with ten singles).
- A ten-pull guarantees at least one hero of SS rarity or higher.
- The player sees the exact rarity rates and pity counters before spending gems.
- Both actions are disabled or rejected safely when the player cannot afford them.

### Rarity rates
The base rarity distribution for each pull is:
- S: 55%
- SS: 28%
- SSS: 14%
- UR: 3%

The probabilities sum to 100%. Once a rarity is selected, the hero is selected uniformly from the existing roster in that rarity. The existing eight heroes and their current rarity assignments remain unchanged.

### Pity rules
- SSS+ pity: after 19 consecutive pulls without SSS or UR, the next pull is guaranteed SSS. Any SSS or UR resets this counter.
- UR pity: after 79 consecutive pulls without UR, the next pull is guaranteed UR. Only UR resets this counter.
- UR pity takes priority if both guarantees are due.
- A guaranteed SS-or-higher result from the ten-pull guarantee counts as SS for pity purposes: it does not reset SSS+ pity or UR pity.
- Pity counters persist across sessions and between single/ten-pulls.

### Duplicate conversion
If a pulled hero is already owned, it is not added a second time. Instead the player receives gold:
- S duplicate: 300 gold
- SS duplicate: 500 gold
- SSS duplicate: 1,000 gold
- UR duplicate: 2,000 gold

New heroes are added to the existing owned-hero collection. No existing hero progression is reset.

### Summon history
- Keep the latest 30 results in local save data.
- Each record stores pull number, hero ID, rarity, whether it was a duplicate, and gold compensation.
- Display a recent history list on the summon screen.
- Show the result of the current summon action in a reveal panel with clear rarity treatment and a brief reveal animation.
- The summon history is local to the current browser profile; no account/cloud sync is introduced.

## 3. Save compatibility and safety

- Add a versioned `summoning` object to the existing local save.
- Existing saves without summon state migrate to default counters/history without losing gems, gold, owned heroes, selected hero, hero progression, Campaign progress, or sound preference.
- Malformed summon state is normalized safely.
- Summoning spends gems only after validating the requested count and affordability.
- The summon calculation is deterministic when supplied a test random source; production uses `Math.random`.
- Do not alter Campaign rewards, Arena rewards, combat stats, equipment, hero XP, or battle rules.

## 4. Technical design

Add a pure module `src/summoning.js` with:
- constants for costs, rates, pity thresholds, duplicate compensation, and history limit;
- `createDefaultSummoningState()`;
- `normalizeSummoningState(value)`;
- a deterministic `performSummons(state, heroPool, ownedHeroIds, count, random)` operation returning the next summon state, result records, newly owned hero IDs, and total duplicate gold.

The module must not access DOM, localStorage, timers, or browser globals. UI and save integration remain in `src/main.js`.

The ten-pull SS+ guarantee may promote the final result to SS only when the first nine/ten generated results contain no SS, SSS, or UR. This promotion must update the final result and duplicate compensation consistently; it does not reset either pity counter.

## 5. UI and accessibility

- Keep the existing sidebar route and summon screen entry point.
- Replace the experimental label with a clear rate display.
- Provide single and ten-pull buttons with their gem costs.
- Show current SSS+ and UR pity progress.
- Present current results before the history section.
- Make the reveal effect short, responsive, and compatible with `prefers-reduced-motion`.
- Do not block navigation or leave a persistent modal over the game.
- Ensure controls remain usable on desktop and mobile.

## 6. Out of scope

- Real-money purchases, payment integrations, advertisements, or monetization.
- Server accounts, cloud saves, shared inventories, or online gacha.
- New heroes or changes to existing hero rarities.
- Hero shards, star awakening, evolution, or equipment drops.
- Changes to combat balance, Campaign, Arena, or existing rewards.

## 7. Acceptance criteria

1. Single summon costs exactly 100 gems.
2. Ten summons cost exactly 900 gems and produce exactly ten results.
3. Ten-pull includes at least one SS-or-higher result.
4. Base rarity rates are 55/28/14/3 and sum to 100.
5. SSS+ pity triggers on the 20th consecutive non-SSS+ pull.
6. UR pity triggers on the 80th consecutive non-UR pull and takes priority.
7. Pity counters persist and reset according to the rules above.
8. New heroes are added once; duplicates award the correct gold.
9. The latest 30 results persist and display in history.
10. Existing save data migrates without loss.
11. Insufficient gems cannot spend currency or mutate pity/history.
12. All automated tests and syntax checks pass.
13. Existing Campaign and animation tests remain green.
14. User browser verification is reported separately from automated checks.
