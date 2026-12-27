import { getDuplicateShardReward } from "./heroAwakening.js";
export const SUMMON_COSTS = Object.freeze({ single: 100, ten: 900 });
export const SUMMON_RATES = Object.freeze({ S: 55, SS: 28, SSS: 14, UR: 3 });
export const PITY_THRESHOLDS = Object.freeze({ sss: 20, ur: 80 });
export const DUPLICATE_GOLD = Object.freeze({ S: 300, SS: 500, SSS: 1000, UR: 2000 });
export const SUMMON_HISTORY_LIMIT = 30;

const RARITIES = new Set(Object.keys(SUMMON_RATES));

export function createDefaultSummoningState() {
  return {
    version: 1,
    totalPulls: 0,
    pitySinceSss: 0,
    pitySinceUr: 0,
    history: []
  };
}

function safeCounter(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function normalizeHistoryRecord(record) {
  if (!record || typeof record !== "object") return null;
  if (!Number.isSafeInteger(record.pullNumber) || record.pullNumber < 1) return null;
  if (typeof record.heroId !== "string" || !record.heroId) return null;
  if (!RARITIES.has(record.rarity) || typeof record.duplicate !== "boolean") return null;
  return {
    pullNumber: record.pullNumber,
    heroId: record.heroId,
    rarity: record.rarity,
    duplicate: record.duplicate,
    goldCompensation: safeCounter(record.goldCompensation),
    shardCompensation: safeCounter(record.shardCompensation)
  };
}

export function normalizeSummoningState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createDefaultSummoningState();
  }

  const history = Array.isArray(value.history)
    ? value.history.map(normalizeHistoryRecord).filter(Boolean).slice(-SUMMON_HISTORY_LIMIT)
    : [];

  return {
    version: 1,
    totalPulls: safeCounter(value.totalPulls),
    pitySinceSss: safeCounter(value.pitySinceSss),
    pitySinceUr: safeCounter(value.pitySinceUr),
    history
  };
}

function rollRarity(state, random) {
  if (state.pitySinceUr >= PITY_THRESHOLDS.ur - 1) return "UR";
  if (state.pitySinceSss >= PITY_THRESHOLDS.sss - 1) return "SSS";

  const roll = Math.max(0, Math.min(0.999999999, Number(random()) || 0)) * 100;
  if (roll < SUMMON_RATES.S) return "S";
  if (roll < SUMMON_RATES.S + SUMMON_RATES.SS) return "SS";
  if (roll < SUMMON_RATES.S + SUMMON_RATES.SS + SUMMON_RATES.SSS) return "SSS";
  return "UR";
}

function chooseHero(validHeroPool, rarity, random) {
  const candidates = validHeroPool.filter((hero) => hero.rarity === rarity);
  const index = Math.min(candidates.length - 1, Math.floor(Math.max(0, Math.min(0.999999999, Number(random()) || 0)) * candidates.length));
  return candidates[index];
}

function updatePity(state, rarity) {
  if (rarity === "UR") {
    state.pitySinceSss = 0;
    state.pitySinceUr = 0;
  } else if (rarity === "SSS") {
    state.pitySinceSss = 0;
    state.pitySinceUr += 1;
  } else {
    state.pitySinceSss += 1;
    state.pitySinceUr += 1;
  }
}

function createResult(hero, rarity, pullNumber, ownedIds) {
  const duplicate = ownedIds.has(hero.id);
  const goldCompensation = duplicate ? DUPLICATE_GOLD[rarity] : 0;
  const shardCompensation = duplicate ? getDuplicateShardReward(rarity) : 0;
  return { pullNumber, heroId: hero.id, rarity, duplicate, goldCompensation, shardCompensation };
}

export function performSummons(value, heroPool, ownedHeroIds, count, random = Math.random) {
  if (count !== 1 && count !== 10) {
    throw new RangeError("Summon count must be 1 or 10.");
  }
  if (!Array.isArray(heroPool)) {
    throw new TypeError("A hero pool is required.");
  }
  const validHeroPool = heroPool.filter((hero) => hero && typeof hero.id === "string" && RARITIES.has(hero.rarity));
  if ([...RARITIES].some((rarity) => !validHeroPool.some((hero) => hero.rarity === rarity))) {
    throw new TypeError("The hero pool must include at least one hero from every rarity.");
  }
  if (typeof random !== "function") {
    throw new TypeError("A random function is required.");
  }

  const state = normalizeSummoningState(value);
  const ownedIds = new Set(Array.isArray(ownedHeroIds) ? ownedHeroIds : []);
  const newlyOwnedHeroIds = [];
  const results = [];
  let duplicateGold = 0;

  for (let index = 0; index < count; index += 1) {
    const rarity = rollRarity(state, random);
    const hero = chooseHero(validHeroPool, rarity, random);
    const result = createResult(hero, rarity, state.totalPulls + 1, ownedIds);
    state.totalPulls += 1;
    updatePity(state, rarity);

    if (result.duplicate) {
      duplicateGold += result.goldCompensation;
    } else {
      ownedIds.add(hero.id);
      newlyOwnedHeroIds.push(hero.id);
    }
    results.push(result);
  }

  // A ten-pull has a guaranteed SS-or-higher slot if every natural result is S.
  // SS is below both pity tiers, so the pity counters remain unchanged by this promotion.
  if (count === 10 && !results.some((result) => result.rarity !== "S")) {
    const lastIndex = results.length - 1;
    const last = results[lastIndex];
    const promotedHero = chooseHero(validHeroPool, "SS", random);
    if (last.duplicate) duplicateGold -= last.goldCompensation;
    else {
      ownedIds.delete(last.heroId);
      const ownedIndex = newlyOwnedHeroIds.lastIndexOf(last.heroId);
      if (ownedIndex >= 0) newlyOwnedHeroIds.splice(ownedIndex, 1);
    }
    const promoted = createResult(promotedHero, "SS", last.pullNumber, ownedIds);
    if (promoted.duplicate) duplicateGold += promoted.goldCompensation;
    else {
      ownedIds.add(promotedHero.id);
      newlyOwnedHeroIds.push(promotedHero.id);
    }
    results[lastIndex] = promoted;
  }

  state.history = [...state.history, ...results].slice(-SUMMON_HISTORY_LIMIT);
  return {
    state,
    results,
    newlyOwnedHeroIds,
    duplicateGold
  };
}
