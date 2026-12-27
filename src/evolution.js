export const EVOLUTION_GOLD_COST = 2000;
export const EVOLUTION_SHARD_COST = 50;
export const EVOLUTION_STAT_MULTIPLIER = 1.15;
const STAR_MAX_LEVEL = 5;

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function normalizeStars(value) {
  if (!Number.isInteger(value)) return 1;
  return Math.max(1, Math.min(STAR_MAX_LEVEL, value));
}

export function getEvolutionMultiplier(evolved) {
  return evolved === true ? EVOLUTION_STAT_MULTIPLIER : 1;
}

export function evolveHero(stars, evolved, shardBalance, goldBalance) {
  const currentStars = normalizeStars(stars);
  const shards = safeCount(shardBalance);
  const gold = safeCount(goldBalance);
  const base = {
    evolved: false,
    stars: currentStars,
    shardsRemaining: shards,
    goldRemaining: gold,
    statMultiplier: getEvolutionMultiplier(evolved)
  };

  if (evolved === true) return { ...base, reason: "already-evolved" };
  if (currentStars < STAR_MAX_LEVEL) return { ...base, reason: "requires-5-stars" };
  if (shards < EVOLUTION_SHARD_COST) return { ...base, reason: "insufficient-shards" };
  if (gold < EVOLUTION_GOLD_COST) return { ...base, reason: "insufficient-gold" };

  return {
    evolved: true,
    stars: currentStars,
    shardsRemaining: shards - EVOLUTION_SHARD_COST,
    goldRemaining: gold - EVOLUTION_GOLD_COST,
    statMultiplier: EVOLUTION_STAT_MULTIPLIER,
    reason: null
  };
}
