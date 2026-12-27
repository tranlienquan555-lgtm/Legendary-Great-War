import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultCampaignProgress, migrateSaveData } from "../src/campaign.js";
import {
  GEAR_MAX_LEVEL,
  GEAR_SLOTS,
  createDefaultGearLevels,
  normalizeGearLevels,
  getGearUpgradeCost,
  getGearBonuses,
  upgradeGearLevel
} from "../src/equipment.js";

test("equipment has five slots and a level cap of ten", () => {
  assert.equal(GEAR_MAX_LEVEL, 10);
  assert.deepEqual(GEAR_SLOTS.map((slot) => slot.id), ["weapon", "armor", "rune", "charm", "boots"]);
});

test("new gear progression starts at level zero for all five slots", () => {
  assert.deepEqual(createDefaultGearLevels(), {
    weapon: 0, armor: 0, rune: 0, charm: 0, boots: 0
  });
});

test("gear normalization preserves legacy levels and repairs new/malformed slots", () => {
  assert.deepEqual(normalizeGearLevels({ weapon: 4, armor: 2, rune: 1 }), {
    weapon: 4, armor: 2, rune: 1, charm: 0, boots: 0
  });
  assert.deepEqual(normalizeGearLevels({
    weapon: -2, armor: 99, rune: "bad", charm: 3.5, boots: 7
  }), {
    weapon: 0, armor: 10, rune: 0, charm: 0, boots: 7
  });
});

test("legacy saves gain charm and boots at level zero without losing old gear", () => {
  const defaults = {
    level: 1, gems: 350, gold: 2500, ownedHeroes: ["ignar"], selectedHero: "ignar",
    totalWins: 0, soundEnabled: true, heroProgress: {},
    campaign: createDefaultCampaignProgress()
  };
  const legacy = {
    gold: 800, gems: 60, ownedHeroes: ["ignar"], selectedHero: "ignar",
    heroProgress: { ignar: { level: 8, weapon: 5, armor: 3, rune: 2 } }
  };
  const migrated = migrateSaveData(legacy, defaults);
  assert.deepEqual(normalizeGearLevels(migrated.heroProgress.ignar), {
    weapon: 5, armor: 3, rune: 2, charm: 0, boots: 0
  });
  assert.equal(migrated.gold, 800);
  assert.equal(migrated.gems, 60);
  assert.equal(migrated.heroProgress.ignar.level, 8);
});

test("existing weapon, armor, and rune upgrade costs remain unchanged", () => {
  assert.equal(getGearUpgradeCost("weapon", 0), 180);
  assert.equal(getGearUpgradeCost("weapon", 3), 630);
  assert.equal(getGearUpgradeCost("armor", 3), 630);
  assert.equal(getGearUpgradeCost("rune", 0), 220);
  assert.equal(getGearUpgradeCost("rune", 3), 730);
});

test("charm and boots have their designed upgrade costs", () => {
  assert.equal(getGearUpgradeCost("charm", 0), 240);
  assert.equal(getGearUpgradeCost("charm", 3), 720);
  assert.equal(getGearUpgradeCost("boots", 0), 240);
  assert.equal(getGearUpgradeCost("boots", 3), 720);
});

test("invalid slots and max-level equipment have no upgrade cost", () => {
  assert.equal(getGearUpgradeCost("unknown", 0), null);
  assert.equal(getGearUpgradeCost("weapon", 10), null);
  assert.equal(getGearUpgradeCost("weapon", -1), null);
  assert.equal(getGearUpgradeCost("weapon", 1.5), null);
});

test("gear bonuses match the existing three slots and new Charm/Boots slots", () => {
  assert.deepEqual(getGearBonuses({
    weapon: 1, armor: 1, rune: 1, charm: 1, boots: 1
  }), {
    hp: 195, attack: 22, defense: 16, power: 116
  });
});

test("gear bonus calculation supports each new slot independently", () => {
  assert.deepEqual(getGearBonuses({ charm: 2 }), {
    hp: 110, attack: 0, defense: 8, power: 44
  });
  assert.deepEqual(getGearBonuses({ boots: 3 }), {
    hp: 105, attack: 12, defense: 6, power: 54
  });
});

test("successful gear upgrade spends exact gold and increments only selected slot", () => {
  const result = upgradeGearLevel(createDefaultGearLevels(), "charm", 500);
  assert.equal(result.upgraded, true);
  assert.equal(result.cost, 240);
  assert.equal(result.goldRemaining, 260);
  assert.deepEqual(result.levels, {
    weapon: 0, armor: 0, rune: 0, charm: 1, boots: 0
  });
});

test("insufficient gold does not change equipment levels or currency", () => {
  const result = upgradeGearLevel(createDefaultGearLevels(), "boots", 239);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "insufficient-gold");
  assert.equal(result.goldRemaining, 239);
  assert.equal(result.levels.boots, 0);
});

test("max-level equipment cannot be upgraded again", () => {
  const result = upgradeGearLevel({ weapon: 10 }, "weapon", 10000);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "max-level");
  assert.equal(result.goldRemaining, 10000);
  assert.equal(result.levels.weapon, 10);
});

test("invalid gear slots are rejected without spending gold", () => {
  const result = upgradeGearLevel(createDefaultGearLevels(), "ring", 1000);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "invalid-slot");
  assert.equal(result.goldRemaining, 1000);
});

test("equipment calculations and transactions do not mutate inputs", () => {
  const levels = { weapon: 2, armor: 1, rune: 0, charm: 1, boots: 0 };
  const before = { ...levels };
  getGearBonuses(levels);
  upgradeGearLevel(levels, "boots", 1000);
  assert.deepEqual(levels, before);
});
