import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultCampaignProgress, migrateSaveData } from "../src/campaign.js";
import {
  SHOP_ITEMS,
  createDefaultInventory,
  normalizeInventory,
  getShopItem,
  getInventoryCount,
  purchaseItem,
  consumeItem
} from "../src/shop.js";

test("shop contains four consumables with the designed prices and stack limits", () => {
  assert.equal(SHOP_ITEMS.length, 4);
  assert.deepEqual(SHOP_ITEMS.map((item) => [item.id, item.price, item.maxStack]), [
    ["health-potion", 120, 5],
    ["energy-potion", 90, 5],
    ["attack-elixir", 160, 3],
    ["defense-tonic", 160, 3]
  ]);
});

test("fresh inventory starts with zero of every item", () => {
  assert.deepEqual(createDefaultInventory(), {
    "health-potion": 0,
    "energy-potion": 0,
    "attack-elixir": 0,
    "defense-tonic": 0
  });
});

test("inventory normalization repairs invalid counts and caps stacks", () => {
  assert.deepEqual(normalizeInventory({
    "health-potion": 9,
    "energy-potion": -2,
    "attack-elixir": "many",
    "defense-tonic": 2,
    unknown: 99
  }), {
    "health-potion": 5,
    "energy-potion": 0,
    "attack-elixir": 0,
    "defense-tonic": 2
  });
});

test("purchasing an item deducts exact gold and adds one item", () => {
  const result = purchaseItem(createDefaultInventory(), "health-potion", 500);
  assert.equal(result.purchased, true);
  assert.equal(result.cost, 120);
  assert.equal(result.goldRemaining, 380);
  assert.equal(getInventoryCount(result.inventory, "health-potion"), 1);
});

test("purchases are rejected when the inventory stack is full", () => {
  const full = { ...createDefaultInventory(), "health-potion": 5 };
  const result = purchaseItem(full, "health-potion", 1000);
  assert.equal(result.purchased, false);
  assert.equal(result.reason, "max-stack");
  assert.equal(result.goldRemaining, 1000);
  assert.equal(getInventoryCount(result.inventory, "health-potion"), 5);
});

test("insufficient gold does not change inventory or balance", () => {
  const result = purchaseItem(createDefaultInventory(), "energy-potion", 89);
  assert.equal(result.purchased, false);
  assert.equal(result.reason, "insufficient-gold");
  assert.equal(result.goldRemaining, 89);
  assert.equal(getInventoryCount(result.inventory, "energy-potion"), 0);
});

test("invalid shop item IDs are rejected", () => {
  const result = purchaseItem(createDefaultInventory(), "magic-sword", 1000);
  assert.equal(result.purchased, false);
  assert.equal(result.reason, "invalid-item");
  assert.equal(result.goldRemaining, 1000);
});

test("consuming an owned item removes exactly one", () => {
  const inventory = { ...createDefaultInventory(), "attack-elixir": 2 };
  const result = consumeItem(inventory, "attack-elixir");
  assert.equal(result.consumed, true);
  assert.equal(getInventoryCount(result.inventory, "attack-elixir"), 1);
});

test("empty inventory cannot consume an item", () => {
  const result = consumeItem(createDefaultInventory(), "health-potion");
  assert.equal(result.consumed, false);
  assert.equal(result.reason, "empty");
  assert.equal(getInventoryCount(result.inventory, "health-potion"), 0);
});

test("invalid item IDs cannot be consumed", () => {
  const result = consumeItem(createDefaultInventory(), "unknown-item");
  assert.equal(result.consumed, false);
  assert.equal(result.reason, "invalid-item");
});

test("shop item lookup and inventory count handle unknown IDs safely", () => {
  assert.equal(getShopItem("health-potion").price, 120);
  assert.equal(getShopItem("unknown-item"), null);
  assert.equal(getInventoryCount({}, "unknown-item"), 0);
});

test("old saves receive empty inventory without losing player progress", () => {
  const defaults = {
    level: 1, gems: 350, gold: 2500, ownedHeroes: ["ignar"], selectedHero: "ignar",
    totalWins: 0, soundEnabled: true, heroProgress: {},
    campaign: createDefaultCampaignProgress(),
    inventory: createDefaultInventory()
  };
  const legacy = {
    level: 10, gems: 80, gold: 1234, ownedHeroes: ["ignar", "voltar"],
    selectedHero: "voltar", totalWins: 19, soundEnabled: false
  };
  const migrated = migrateSaveData(legacy, defaults);
  assert.deepEqual(normalizeInventory(migrated.inventory), createDefaultInventory());
  assert.equal(migrated.gold, 1234);
  assert.equal(migrated.gems, 80);
  assert.deepEqual(migrated.ownedHeroes, ["ignar", "voltar"]);
  assert.equal(migrated.totalWins, 19);
  assert.equal(migrated.soundEnabled, false);
});

test("shop transactions do not mutate the original inventory", () => {
  const inventory = { ...createDefaultInventory(), "health-potion": 2 };
  const before = { ...inventory };
  purchaseItem(inventory, "health-potion", 500);
  consumeItem(inventory, "health-potion");
  assert.deepEqual(inventory, before);
});
