import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultCampaignProgress, migrateSaveData } from "../src/campaign.js";
import {
  DUPLICATE_SHARDS,
  STAR_MAX_LEVEL,
  STAR_STAT_BONUS_PER_LEVEL,
  createDefaultHeroShards,
  normalizeHeroShards,
  normalizeHeroStars,
  getDuplicateShardReward,
  addHeroShards,
  getStarUpgradeCost,
  getStarMultiplier,
  upgradeHeroStar
} from "../src/heroAwakening.js";

const HERO_IDS = ["ignar", "voltar"];

test("awakening constants define five stars and rarity-based duplicate shards", () => {
  assert.equal(STAR_MAX_LEVEL, 5);
  assert.equal(STAR_STAT_BONUS_PER_LEVEL, 0.05);
  assert.deepEqual(DUPLICATE_SHARDS, { S: 5, SS: 8, SSS: 12, UR: 20 });
});

test("new shard inventory starts at zero for every known hero", () => {
  assert.deepEqual(createDefaultHeroShards(HERO_IDS), { ignar: 0, voltar: 0 });
});

test("shard normalization keeps known heroes and repairs invalid balances", () => {
  assert.deepEqual(normalizeHeroShards({
    ignar: 12, voltar: -2, unknown: 999, bad: "many"
  }, HERO_IDS), { ignar: 12, voltar: 0 });
  assert.deepEqual(normalizeHeroShards(null, HERO_IDS), { ignar: 0, voltar: 0 });
});

test("legacy saves receive empty hero shard balances without losing player progress", () => {
  const defaults = {
    level: 1, gems: 350, gold: 2500, ownedHeroes: ["ignar"], selectedHero: "ignar",
    totalWins: 0, soundEnabled: true, heroProgress: {},
    campaign: createDefaultCampaignProgress(),
    heroShards: createDefaultHeroShards(["ignar", "voltar"])
  };
  const legacy = {
    level: 9, gems: 80, gold: 1234, ownedHeroes: ["ignar", "voltar"],
    selectedHero: "voltar", totalWins: 22, soundEnabled: false,
    heroProgress: { voltar: { level: 5, weapon: 2 } }
  };
  const migrated = migrateSaveData(legacy, defaults);
  assert.deepEqual(normalizeHeroShards(migrated.heroShards, HERO_IDS), { ignar: 0, voltar: 0 });
  assert.equal(migrated.gold, 1234);
  assert.equal(migrated.gems, 80);
  assert.deepEqual(migrated.ownedHeroes, ["ignar", "voltar"]);
  assert.equal(migrated.totalWins, 22);
  assert.equal(migrated.soundEnabled, false);
  assert.deepEqual(migrated.heroProgress, legacy.heroProgress);
});

test("star normalization clamps valid integer levels to the range 1–5", () => {
  assert.equal(normalizeHeroStars(1), 1);
  assert.equal(normalizeHeroStars(4), 4);
  assert.equal(normalizeHeroStars(9), 5);
  assert.equal(normalizeHeroStars(0), 1);
  assert.equal(normalizeHeroStars(2.5), 1);
  assert.equal(normalizeHeroStars("3"), 1);
});

test("duplicate summons grant shard amounts according to rarity", () => {
  assert.equal(getDuplicateShardReward("S"), 5);
  assert.equal(getDuplicateShardReward("SS"), 8);
  assert.equal(getDuplicateShardReward("SSS"), 12);
  assert.equal(getDuplicateShardReward("UR"), 20);
  assert.equal(getDuplicateShardReward("UNKNOWN"), 0);
});

test("duplicate shards are added only to the matching hero", () => {
  const start = createDefaultHeroShards(HERO_IDS);
  const afterIgnar = addHeroShards(start, "ignar", "SSS", HERO_IDS);
  const afterVoltar = addHeroShards(afterIgnar, "voltar", "UR", HERO_IDS);
  assert.deepEqual(afterIgnar, { ignar: 12, voltar: 0 });
  assert.deepEqual(afterVoltar, { ignar: 12, voltar: 20 });
  assert.deepEqual(start, { ignar: 0, voltar: 0 });
});

test("unknown heroes and unknown rarities do not grant shards", () => {
  const start = createDefaultHeroShards(HERO_IDS);
  assert.deepEqual(addHeroShards(start, "missing", "UR", HERO_IDS), start);
  assert.deepEqual(addHeroShards(start, "ignar", "UNKNOWN", HERO_IDS), start);
});

test("star upgrade costs follow the current star level", () => {
  assert.deepEqual(getStarUpgradeCost(1), { gold: 250, shards: 10 });
  assert.deepEqual(getStarUpgradeCost(2), { gold: 500, shards: 20 });
  assert.deepEqual(getStarUpgradeCost(3), { gold: 750, shards: 30 });
  assert.deepEqual(getStarUpgradeCost(4), { gold: 1000, shards: 40 });
  assert.equal(getStarUpgradeCost(5), null);
});

test("invalid star levels have no upgrade cost", () => {
  for (const stars of [0, -1, 1.5, NaN, Infinity]) {
    assert.equal(getStarUpgradeCost(stars), null);
  }
});

test("star multipliers increase by five percent per star", () => {
  assert.equal(getStarMultiplier(1), 1);
  assert.equal(getStarMultiplier(2), 1.05);
  assert.equal(getStarMultiplier(3), 1.1);
  assert.equal(getStarMultiplier(4), 1.15);
  assert.equal(getStarMultiplier(5), 1.2);
});

test("successful star upgrade deducts exact shards and gold", () => {
  const result = upgradeHeroStar(1, 12, 500);
  assert.equal(result.upgraded, true);
  assert.equal(result.stars, 2);
  assert.deepEqual(result.cost, { gold: 250, shards: 10 });
  assert.equal(result.shardsRemaining, 2);
  assert.equal(result.goldRemaining, 250);
});

test("insufficient hero shards do not spend gold or increase stars", () => {
  const result = upgradeHeroStar(2, 19, 5000);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "insufficient-shards");
  assert.equal(result.stars, 2);
  assert.equal(result.shardsRemaining, 19);
  assert.equal(result.goldRemaining, 5000);
});

test("insufficient gold does not spend shards or increase stars", () => {
  const result = upgradeHeroStar(3, 30, 749);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "insufficient-gold");
  assert.equal(result.stars, 3);
  assert.equal(result.shardsRemaining, 30);
  assert.equal(result.goldRemaining, 749);
});

test("five-star heroes cannot be upgraded again", () => {
  const result = upgradeHeroStar(5, 1000, 10000);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "max-stars");
  assert.equal(result.stars, 5);
  assert.equal(result.shardsRemaining, 1000);
  assert.equal(result.goldRemaining, 10000);
});

test("awakening operations do not mutate input shard maps", () => {
  const shards = { ignar: 20, voltar: 15 };
  const before = { ...shards };
  addHeroShards(shards, "ignar", "UR", HERO_IDS);
  upgradeHeroStar(2, 30, 500);
  assert.deepEqual(shards, before);
});
