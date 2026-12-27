import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultInventory } from "../src/shop.js";
import { LOOT_DROP_RATES, rollBattleLoot, applyBattleLoot } from "../src/loot.js";

test("normal and boss loot rates match the design", () => {
  assert.deepEqual(LOOT_DROP_RATES.normal, {
    "health-potion": 0.18,
    "energy-potion": 0.15,
    "attack-elixir": 0.06,
    "defense-tonic": 0.06
  });
  assert.deepEqual(LOOT_DROP_RATES.boss, {
    "health-potion": 0.30,
    "energy-potion": 0.25,
    "attack-elixir": 0.18,
    "defense-tonic": 0.18
  });
});

test("normal encounter loot uses deterministic independent rolls", () => {
  const rolls = [0.17, 0.14, 0.05, 0.05];
  let calls = 0;
  const drops = rollBattleLoot(false, () => rolls[calls++]);
  assert.deepEqual(drops, [
    { itemId: "health-potion", quantity: 1 },
    { itemId: "energy-potion", quantity: 1 },
    { itemId: "attack-elixir", quantity: 1 },
    { itemId: "defense-tonic", quantity: 1 }
  ]);
  assert.equal(calls, 4);
});

test("normal encounter probability boundaries do not drop at exact rate", () => {
  const rolls = [0.18, 0.15, 0.06, 0.06];
  assert.deepEqual(rollBattleLoot(false, () => rolls.shift()), []);
});

test("boss encounter uses the higher boss drop rates", () => {
  const rolls = [0.29, 0.24, 0.17, 0.17];
  assert.deepEqual(rollBattleLoot(true, () => rolls.shift()), [
    { itemId: "health-potion", quantity: 1 },
    { itemId: "energy-potion", quantity: 1 },
    { itemId: "attack-elixir", quantity: 1 },
    { itemId: "defense-tonic", quantity: 1 }
  ]);
});

test("boss loot boundaries do not drop at exact rate", () => {
  const rolls = [0.30, 0.25, 0.18, 0.18];
  assert.deepEqual(rollBattleLoot(true, () => rolls.shift()), []);
});

test("loot rolls are independent and consume one random value per item", () => {
  const rolls = [0.1, 0.9, 0.05, 0.9];
  let calls = 0;
  assert.deepEqual(rollBattleLoot(false, () => rolls[calls++]), [
    { itemId: "health-potion", quantity: 1 },
    { itemId: "attack-elixir", quantity: 1 }
  ]);
  assert.equal(calls, 4);
});

test("invalid random values safely produce no drop for that item", () => {
  const rolls = [NaN, -1, 2, 0.01];
  assert.deepEqual(rollBattleLoot(false, () => rolls.shift()), [
    { itemId: "defense-tonic", quantity: 1 }
  ]);
});

test("inventory loot application awards actual items and respects max stacks", () => {
  const inventory = { ...createDefaultInventory(), "health-potion": 4 };
  const result = applyBattleLoot(inventory, [
    { itemId: "health-potion", quantity: 2 },
    { itemId: "energy-potion", quantity: 1 }
  ]);
  assert.deepEqual(result.awarded, [
    { itemId: "health-potion", quantity: 1 },
    { itemId: "energy-potion", quantity: 1 }
  ]);
  assert.equal(result.inventory["health-potion"], 5);
  assert.equal(result.inventory["energy-potion"], 1);
});

test("repeated drops of one item are combined and capped", () => {
  const result = applyBattleLoot(createDefaultInventory(), [
    { itemId: "attack-elixir", quantity: 2 },
    { itemId: "attack-elixir", quantity: 2 }
  ]);
  assert.deepEqual(result.awarded, [{ itemId: "attack-elixir", quantity: 3 }]);
  assert.equal(result.inventory["attack-elixir"], 3);
});

test("invalid drop records and non-positive quantities are ignored", () => {
  const result = applyBattleLoot(createDefaultInventory(), [
    { itemId: "unknown", quantity: 2 },
    { itemId: "health-potion", quantity: 0 },
    { itemId: "energy-potion", quantity: -1 }
  ]);
  assert.deepEqual(result.awarded, []);
  assert.deepEqual(result.inventory, createDefaultInventory());
});

test("loot application does not mutate the input inventory or drop list", () => {
  const inventory = { ...createDefaultInventory(), "health-potion": 2 };
  const drops = [{ itemId: "health-potion", quantity: 1 }];
  const inventoryBefore = { ...inventory };
  const dropsBefore = drops.map((drop) => ({ ...drop }));
  applyBattleLoot(inventory, drops);
  assert.deepEqual(inventory, inventoryBefore);
  assert.deepEqual(drops, dropsBefore);
});
