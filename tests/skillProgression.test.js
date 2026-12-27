import test from "node:test";
import assert from "node:assert/strict";
import {
  SKILL_COUNT,
  SKILL_MAX_LEVEL,
  SKILL_POWER_PER_LEVEL,
  SKILL_COOLDOWN_REDUCTION_PER_LEVEL,
  normalizeSkillLevels,
  getSkillUpgradeCost,
  upgradeSkillLevel,
  getSkillCombatStats
} from "../src/skillProgression.js";

const baseSkill = {
  name: "Flame Slash",
  multiplier: 1.5,
  cooldown: 10,
  cost: 25,
  kind: "damage"
};

test("skill mastery constants define four skills and a five-level cap", () => {
  assert.equal(SKILL_COUNT, 4);
  assert.equal(SKILL_MAX_LEVEL, 5);
  assert.equal(SKILL_POWER_PER_LEVEL, 0.12);
  assert.equal(SKILL_COOLDOWN_REDUCTION_PER_LEVEL, 0.04);
});

test("missing or malformed skill levels normalize to four Level 1 skills", () => {
  assert.deepEqual(normalizeSkillLevels(), [1, 1, 1, 1]);
  assert.deepEqual(normalizeSkillLevels(null), [1, 1, 1, 1]);
  assert.deepEqual(normalizeSkillLevels([2, "bad", 9, 0, 4]), [2, 1, 5, 1]);
});

test("valid skill levels are preserved and padded to four entries", () => {
  assert.deepEqual(normalizeSkillLevels([2, 3]), [2, 3, 1, 1]);
  assert.deepEqual(normalizeSkillLevels([1, 2, 3, 4]), [1, 2, 3, 4]);
});

test("upgrade cost follows the current skill level", () => {
  assert.equal(getSkillUpgradeCost(1), 180);
  assert.equal(getSkillUpgradeCost(2), 340);
  assert.equal(getSkillUpgradeCost(3), 500);
  assert.equal(getSkillUpgradeCost(4), 660);
  assert.equal(getSkillUpgradeCost(5), null);
});

test("invalid skill levels have no upgrade cost", () => {
  for (const level of [0, -1, 1.5, NaN, Infinity]) {
    assert.equal(getSkillUpgradeCost(level), null);
  }
});

test("a successful upgrade spends the exact gold and increments only one skill", () => {
  const result = upgradeSkillLevel([1, 1, 1, 1], 2, 500);
  assert.equal(result.upgraded, true);
  assert.equal(result.cost, 180);
  assert.equal(result.goldRemaining, 320);
  assert.deepEqual(result.skillLevels, [1, 1, 2, 1]);
});

test("each skill has independent progression", () => {
  let levels = [1, 1, 1, 1];
  levels = upgradeSkillLevel(levels, 0, 1000).skillLevels;
  levels = upgradeSkillLevel(levels, 1, 1000).skillLevels;
  assert.deepEqual(levels, [2, 2, 1, 1]);
});

test("insufficient gold does not change skill levels or currency", () => {
  const result = upgradeSkillLevel([1, 1, 1, 1], 0, 179);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "insufficient-gold");
  assert.equal(result.goldRemaining, 179);
  assert.deepEqual(result.skillLevels, [1, 1, 1, 1]);
});

test("invalid skill indexes are rejected without spending gold", () => {
  for (const index of [-1, 4, 1.5, NaN]) {
    const result = upgradeSkillLevel([1, 1, 1, 1], index, 1000);
    assert.equal(result.upgraded, false);
    assert.equal(result.reason, "invalid-skill");
    assert.equal(result.goldRemaining, 1000);
  }
});

test("a skill at maximum level cannot be upgraded again", () => {
  const result = upgradeSkillLevel([5, 1, 1, 1], 0, 10000);
  assert.equal(result.upgraded, false);
  assert.equal(result.reason, "max-level");
  assert.equal(result.goldRemaining, 10000);
  assert.deepEqual(result.skillLevels, [5, 1, 1, 1]);
});

test("Level 1 combat stats exactly match the existing base skill", () => {
  assert.deepEqual(getSkillCombatStats(baseSkill, 1), {
    ...baseSkill, level: 1
  });
});

test("skill levels increase multiplier and reduce cooldown by the specified formulas", () => {
  const result = getSkillCombatStats(baseSkill, 5);
  assert.equal(result.level, 5);
  assert.equal(result.multiplier, 1.98);
  assert.equal(result.cooldown, 8.4);
  assert.equal(result.cost, baseSkill.cost);
  assert.equal(result.kind, baseSkill.kind);
});

test("cooldown reduction never goes below one second", () => {
  const result = getSkillCombatStats({ ...baseSkill, cooldown: 1.1 }, 5);
  assert.equal(result.cooldown, 1);
});

test("combat stats reject malformed base skill definitions", () => {
  assert.throws(() => getSkillCombatStats(null, 1), TypeError);
  assert.throws(() => getSkillCombatStats({ multiplier: 1 }, 1), TypeError);
});

test("skill progression operations do not mutate their input arrays or skill objects", () => {
  const levels = [1, 2, 3, 4];
  const beforeLevels = [...levels];
  const skill = { ...baseSkill };
  const beforeSkill = { ...skill };
  upgradeSkillLevel(levels, 1, 1000);
  getSkillCombatStats(skill, 4);
  assert.deepEqual(levels, beforeLevels);
  assert.deepEqual(skill, beforeSkill);
});
