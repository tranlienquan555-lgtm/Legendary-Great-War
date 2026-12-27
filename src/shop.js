export const SHOP_ITEMS = Object.freeze([
  Object.freeze({
    id: "health-potion",
    name: "Bình Hồi Phục",
    icon: "🧪",
    price: 120,
    maxStack: 5,
    description: "Hồi phục 35% HP tối đa trong trận chiến."
  }),
  Object.freeze({
    id: "energy-potion",
    name: "Bình Năng Lượng",
    icon: "🔷",
    price: 90,
    maxStack: 5,
    description: "Khôi phục 40 năng lượng kỹ năng."
  }),
  Object.freeze({
    id: "attack-elixir",
    name: "Thuốc Cường Công",
    icon: "🔥",
    price: 160,
    maxStack: 3,
    description: "Tăng 25% sức tấn công cho 3 đòn đánh/kỹ năng thành công."
  }),
  Object.freeze({
    id: "defense-tonic",
    name: "Thuốc Hộ Thể",
    icon: "🛡️",
    price: 160,
    maxStack: 3,
    description: "Giảm 35% sát thương nhận vào trong 3 lần trúng đòn."
  })
]);

const ITEM_BY_ID = new Map(SHOP_ITEMS.map((item) => [item.id, item]));

function safeGold(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function safeCount(value, max) {
  if (!Number.isSafeInteger(value) || value < 0) return 0;
  return Math.min(max, value);
}

export function createDefaultInventory() {
  return Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, 0]));
}

export function normalizeInventory(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(SHOP_ITEMS.map((item) => [
    item.id,
    safeCount(source[item.id], item.maxStack)
  ]));
}

export function getShopItem(itemId) {
  return ITEM_BY_ID.get(itemId) ?? null;
}

export function getInventoryCount(inventory, itemId) {
  const item = getShopItem(itemId);
  if (!item) return 0;
  const normalized = normalizeInventory(inventory);
  return normalized[itemId];
}

export function purchaseItem(value, itemId, gold) {
  const inventory = normalizeInventory(value);
  const goldBalance = safeGold(gold);
  const item = getShopItem(itemId);
  if (!item) {
    return { inventory, goldRemaining: goldBalance, purchased: false, reason: "invalid-item", cost: 0 };
  }
  if (inventory[itemId] >= item.maxStack) {
    return { inventory, goldRemaining: goldBalance, purchased: false, reason: "max-stack", cost: item.price };
  }
  if (goldBalance < item.price) {
    return { inventory, goldRemaining: goldBalance, purchased: false, reason: "insufficient-gold", cost: item.price };
  }
  return {
    inventory: { ...inventory, [itemId]: inventory[itemId] + 1 },
    goldRemaining: goldBalance - item.price,
    purchased: true,
    reason: null,
    cost: item.price
  };
}

export function consumeItem(value, itemId) {
  const inventory = normalizeInventory(value);
  if (!getShopItem(itemId)) {
    return { inventory, consumed: false, reason: "invalid-item" };
  }
  if (inventory[itemId] <= 0) {
    return { inventory, consumed: false, reason: "empty" };
  }
  return {
    inventory: { ...inventory, [itemId]: inventory[itemId] - 1 },
    consumed: true,
    reason: null
  };
}
