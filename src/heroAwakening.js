export const DUPLICATE_SHARDS = Object.freeze({
  S: 5,
  SS: 8,
  SSS: 12,
  UR: 20
});

export const STAR_MAX_LEVEL = 5;
export const STAR_STAT_BONUS_PER_LEVEL = 0.05;
const MAX_SAFE = Number.MAX_SAFE_INTEGER;

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function uniqueHeroIds(heroIds) {
  return Array.isArray(heroIds)
    ? [...new Set(heroIds.filter((id) => typeof id === "string" && id.length > 0))]
    : [];
}

export function createDefaultHeroShards(heroIds = []) {
  return Object.fromEntries(uniqueHeroIds(heroIds).map((id) => [id, 0]));
}

export function normalizeHeroShards(value, heroIds = []) {
  const ids = uniqueHeroIds(heroIds);
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(ids.map((id) => [id, safeCount(source[id])]));
}

export function normalizeHeroStars(value) {
  if (!Number.isInteger(value)) return 1;
  return Math.max(1, Math.min(STAR_MAX_LEVEL, value));
}

export function getDuplicateShardReward(rarity) {
  return DUPLICATE_SHARDS[rarity] ?? 0;
}

export function addHeroShards(value, heroId, rarity, heroIds = []) {
  const shards = normalizeHeroShards(value, heroIds);
  const reward = getDuplicateShardReward(rarity);
  if (!Object.hasOwn(shards, heroId) || reward <= 0) return shards;
  return {
    ...shards,
    [heroId]: Math.min(MAX_SAFE, shards[heroId] + reward)
  };
}

export function getStarUpgradeCost(stars) {
  if (!Number.isInteger(stars) || stars < 1 || stars >= STAR_MAX_LEVEL) return null;
  return { gold: stars * 250, shards: stars * 10 };
}

export function getStarMultiplier(stars) {
  const normalizedStars = normalizeHeroStars(stars);
  return Math.round((1 + (normalizedStars - 1) * STAR_STAT_BONUS_PER_LEVEL) * 100) / 100;
}

export function upgradeHeroStar(stars, shardBalance, goldBalance) {
  const currentStars = normalizeHeroStars(stars);
  const shards = safeCount(shardBalance);
  const gold = safeCount(goldBalance);
  const cost = getStarUpgradeCost(currentStars);

  if (!cost) {
    return {
      upgraded: false, reason: "max-stars", stars: currentStars,
      shardsRemaining: shards, goldRemaining: gold, cost: null
    };
  }
  if (shards < cost.shards) {
    return {
      upgraded: false, reason: "insufficient-shards", stars: currentStars,
      shardsRemaining: shards, goldRemaining: gold, cost
    };
  }
  if (gold < cost.gold) {
    return {
      upgraded: false, reason: "insufficient-gold", stars: currentStars,
      shardsRemaining: shards, goldRemaining: gold, cost
    };
  }

  return {
    upgraded: true,
    reason: null,
    stars: currentStars + 1,
    shardsRemaining: shards - cost.shards,
    goldRemaining: gold - cost.gold,
    cost
  };
}
