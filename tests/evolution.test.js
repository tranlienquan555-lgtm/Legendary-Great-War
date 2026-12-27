import test from "node:test";
import assert from "node:assert/strict";
import {
  EVOLUTION_GOLD_COST,
  EVOLUTION_SHARD_COST,
  EVOLUTION_STAT_MULTIPLIER,
  getEvolutionMultiplier,
  evolveHero
} from "../src/evolution.js";

test("evolution costs and stat bonus match the design", () => {
  assert.equal(EVOLUTION_GOLD_COST, 2000);
  assert.equal(EVOLUTION_SHARD_COST, 50);
  assert.equal(EVOLUTION_STAT_MULTIPLIER, 1.15);
});

test("unevolved heroes keep the original stat multiplier", () => {
  assert.equal(getEvolutionMultiplier(false), 1);
  assert.equal(getEvolutionMultiplier(undefined), 1);
  assert.equal(getEvolutionMultiplier(true), 1.15);
});

test("only a five-star hero can evolve", () => {
  const result = evolveHero(4, false, 100, 5000);
  assert.equal(result.evolved, false);
  assert.equal(result.reason, "requires-5-stars");
  assert.equal(result.shardsRemaining, 100);
  assert.equal(result.goldRemaining, 5000);
});

test("successful evolution consumes exact shards and gold", () => {
  const result = evolveHero(5, false, 70, 3000);
  assert.equal(result.evolved, true);
  assert.equal(result.reason, null);
  assert.equal(result.statMultiplier, 1.15);
  assert.equal(result.shardsRemaining, 20);
  assert.equal(result.goldRemaining, 1000);
});

test("insufficient hero shards do not spend gold", () => {
  const result = evolveHero(5, false, 49, 5000);
  assert.equal(result.evolved, false);
  assert.equal(result.reason, "insufficient-shards");
  assert.equal(result.shardsRemaining, 49);
  assert.equal(result.goldRemaining, 5000);
});

test("insufficient gold does not spend hero shards", () => {
  const result = evolveHero(5, false, 80, 1999);
  assert.equal(result.evolved, false);
  assert.equal(result.reason, "insufficient-gold");
  assert.equal(result.shardsRemaining, 80);
  assert.equal(result.goldRemaining, 1999);
});

test("an evolved hero cannot evolve a second time", () => {
  const result = evolveHero(5, true, 500, 10000);
  assert.equal(result.evolved, false);
  assert.equal(result.reason, "already-evolved");
  assert.equal(result.shardsRemaining, 500);
  assert.equal(result.goldRemaining, 10000);
});

test("invalid star values cannot bypass the five-star requirement", () => {
  for (const stars of [0, 1, 2.5, NaN, Infinity, "5"]) {
    const result = evolveHero(stars, false, 100, 5000);
    assert.equal(result.evolved, false);
    assert.equal(result.reason, "requires-5-stars");
  }
});

test("invalid resource balances are treated as zero", () => {
  const result = evolveHero(5, false, "many", 5000);
  assert.equal(result.evolved, false);
  assert.equal(result.reason, "insufficient-shards");
  assert.equal(result.shardsRemaining, 0);
  assert.equal(result.goldRemaining, 5000);
});

test("evolution transactions do not mutate their inputs", () => {
  const balances = { shards: 80, gold: 5000 };
  const before = { ...balances };
  evolveHero(5, false, balances.shards, balances.gold);
  assert.deepEqual(balances, before);
});
