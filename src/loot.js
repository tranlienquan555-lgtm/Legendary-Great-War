import { getShopItem, normalizeInventory } from "./shop.js";

export const LOOT_DROP_RATES = Object.freeze({
  normal: Object.freeze({
    "health-potion": 0.18,
    "energy-potion": 0.15,
    "attack-elixir": 0.06,
    "defense-tonic": 0.06
  }),
  boss: Object.freeze({
    "health-potion": 0.30,
    "energy-potion": 0.25,
    "attack-elixir": 0.18,
    "defense-tonic": 0.18
  })
});

export function rollBattleLoot(isBoss, random = Math.random) {
  if (typeof random !== "function") {
    throw new TypeError("A random number function is required.");
  }
  const rates = isBoss === true ? LOOT_DROP_RATES.boss : LOOT_DROP_RATES.normal;
  const drops = [];
  for (const [itemId, chance] of Object.entries(rates)) {
    let roll = NaN;
    try {
      roll = random();
    } catch {
      roll = NaN;
    }
    if (Number.isFinite(roll) && roll >= 0 && roll < chance) {
      drops.push({ itemId, quantity: 1 });
    }
  }
  return drops;
}

export function applyBattleLoot(value, drops) {
  const inventory = normalizeInventory(value);
  const awarded = [];
  const awardedById = new Map();

  if (!Array.isArray(drops)) return { inventory, awarded };

  for (const drop of drops) {
    if (!drop || typeof drop !== "object") continue;
    const item = getShopItem(drop.itemId);
    if (!item || !Number.isSafeInteger(drop.quantity) || drop.quantity <= 0) continue;

    const available = item.maxStack - inventory[item.id];
    const quantity = Math.min(available, drop.quantity);
    if (quantity <= 0) continue;

    inventory[item.id] += quantity;
    if (awardedById.has(item.id)) {
      awardedById.get(item.id).quantity += quantity;
    } else {
      const record = { itemId: item.id, quantity };
      awardedById.set(item.id, record);
      awarded.push(record);
    }
  }

  return { inventory, awarded };
}
