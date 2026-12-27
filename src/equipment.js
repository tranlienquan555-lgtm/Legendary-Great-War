export const GEAR_MAX_LEVEL = 10;

export const GEAR_SLOTS = Object.freeze([
  Object.freeze({
    id: "weapon", name: "Vũ khí", icon: "⚔️", description: "Tăng sức tấn công",
    costBase: 180, costStep: 150,
    bonuses: Object.freeze({ hp: 0, attack: 14, defense: 0, power: 26 })
  }),
  Object.freeze({
    id: "armor", name: "Giáp", icon: "🛡️", description: "Tăng sinh lực và phòng thủ",
    costBase: 180, costStep: 150,
    bonuses: Object.freeze({ hp: 85, attack: 0, defense: 7, power: 18 })
  }),
  Object.freeze({
    id: "rune", name: "Ngọc nguyên tố", icon: "💠", description: "Tăng đều các chỉ số",
    costBase: 220, costStep: 170,
    bonuses: Object.freeze({ hp: 20, attack: 4, defense: 3, power: 32 })
  }),
  Object.freeze({
    id: "charm", name: "Bùa hộ mệnh", icon: "🔮", description: "Tăng sinh lực và kháng lực",
    costBase: 240, costStep: 160,
    bonuses: Object.freeze({ hp: 55, attack: 0, defense: 4, power: 22 })
  }),
  Object.freeze({
    id: "boots", name: "Giày chiến thần", icon: "🥾", description: "Tăng tốc độ và sức bền",
    costBase: 240, costStep: 160,
    bonuses: Object.freeze({ hp: 35, attack: 4, defense: 2, power: 18 })
  })
]);

const SLOT_BY_ID = new Map(GEAR_SLOTS.map((slot) => [slot.id, slot]));

function safeGold(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function normalizeLevel(value) {
  return Number.isInteger(value) ? Math.max(0, Math.min(GEAR_MAX_LEVEL, value)) : 0;
}

export function createDefaultGearLevels() {
  return Object.fromEntries(GEAR_SLOTS.map((slot) => [slot.id, 0]));
}

export function normalizeGearLevels(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(GEAR_SLOTS.map((slot) => [slot.id, normalizeLevel(source[slot.id])]));
}

export function getGearUpgradeCost(slotId, currentLevel) {
  const slot = SLOT_BY_ID.get(slotId);
  if (!slot || !Number.isInteger(currentLevel) || currentLevel < 0 || currentLevel >= GEAR_MAX_LEVEL) {
    return null;
  }
  return slot.costBase + currentLevel * slot.costStep;
}

export function getGearBonuses(value) {
  const levels = normalizeGearLevels(value);
  return GEAR_SLOTS.reduce((total, slot) => {
    const level = levels[slot.id];
    total.hp += slot.bonuses.hp * level;
    total.attack += slot.bonuses.attack * level;
    total.defense += slot.bonuses.defense * level;
    total.power += slot.bonuses.power * level;
    return total;
  }, { hp: 0, attack: 0, defense: 0, power: 0 });
}

export function upgradeGearLevel(value, slotId, gold) {
  const levels = normalizeGearLevels(value);
  const goldBalance = safeGold(gold);
  const cost = getGearUpgradeCost(slotId, levels[slotId]);
  if (cost === null) {
    return {
      levels, goldRemaining: goldBalance, upgraded: false,
      reason: SLOT_BY_ID.has(slotId) ? "max-level" : "invalid-slot", cost: 0
    };
  }
  if (goldBalance < cost) {
    return { levels, goldRemaining: goldBalance, upgraded: false, reason: "insufficient-gold", cost };
  }
  return {
    levels: { ...levels, [slotId]: levels[slotId] + 1 },
    goldRemaining: goldBalance - cost,
    upgraded: true,
    reason: null,
    cost
  };
}
