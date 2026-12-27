export const SKILL_COUNT = 4;
export const SKILL_MAX_LEVEL = 5;
export const SKILL_POWER_PER_LEVEL = 0.12;
export const SKILL_COOLDOWN_REDUCTION_PER_LEVEL = 0.04;

function safeGold(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function normalizeSkillLevels(value) {
  return Array.from({ length: SKILL_COUNT }, (_, index) => {
    const level = Array.isArray(value) ? value[index] : 1;
    return Number.isInteger(level)
      ? Math.max(1, Math.min(SKILL_MAX_LEVEL, level))
      : 1;
  });
}

export function getSkillUpgradeCost(currentLevel) {
  if (!Number.isInteger(currentLevel) || currentLevel < 1 || currentLevel >= SKILL_MAX_LEVEL) {
    return null;
  }
  return 180 + (currentLevel - 1) * 160;
}

export function upgradeSkillLevel(value, skillIndex, gold) {
  const skillLevels = normalizeSkillLevels(value);
  const goldBalance = safeGold(gold);
  if (!Number.isInteger(skillIndex) || skillIndex < 0 || skillIndex >= SKILL_COUNT) {
    return {
      skillLevels, goldRemaining: goldBalance, upgraded: false,
      reason: "invalid-skill", cost: 0
    };
  }

  const cost = getSkillUpgradeCost(skillLevels[skillIndex]);
  if (cost === null) {
    return {
      skillLevels, goldRemaining: goldBalance, upgraded: false,
      reason: "max-level", cost: 0
    };
  }
  if (goldBalance < cost) {
    return {
      skillLevels, goldRemaining: goldBalance, upgraded: false,
      reason: "insufficient-gold", cost
    };
  }

  const nextLevels = [...skillLevels];
  nextLevels[skillIndex] += 1;
  return {
    skillLevels: nextLevels,
    goldRemaining: goldBalance - cost,
    upgraded: true,
    reason: null,
    cost
  };
}

export function getSkillCombatStats(baseSkill, level = 1) {
  if (
    !baseSkill || typeof baseSkill !== "object" ||
    !Number.isFinite(baseSkill.multiplier) || baseSkill.multiplier <= 0 ||
    !Number.isFinite(baseSkill.cooldown) || baseSkill.cooldown <= 0
  ) {
    throw new TypeError("A skill with a positive multiplier and cooldown is required.");
  }

  const skillLevel = normalizeSkillLevels([level])[0];
  const multiplier = baseSkill.multiplier + (skillLevel - 1) * SKILL_POWER_PER_LEVEL;
  const cooldown = baseSkill.cooldown * (1 - (skillLevel - 1) * SKILL_COOLDOWN_REDUCTION_PER_LEVEL);
  return {
    ...baseSkill,
    level: skillLevel,
    multiplier: Math.round(multiplier * 100) / 100,
    cooldown: Math.max(1, Math.round(cooldown * 100) / 100)
  };
}
