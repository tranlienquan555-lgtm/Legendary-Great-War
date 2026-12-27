import test from "node:test";
import assert from "node:assert/strict";
import {
  SUMMON_COSTS,
  SUMMON_RATES,
  PITY_THRESHOLDS,
  DUPLICATE_GOLD,
  SUMMON_HISTORY_LIMIT,
  createDefaultSummoningState,
  normalizeSummoningState,
  performSummons
} from "../src/summoning.js";

const heroPool = [
  { id: "a", rarity: "S" },
  { id: "b", rarity: "SS" },
  { id: "c", rarity: "SSS" },
  { id: "d", rarity: "UR" }
];

const historyRecord = (pullNumber) => ({
  pullNumber, heroId: "a", rarity: "S", duplicate: false, goldCompensation: 0, shardCompensation: 0
});

test("summon costs, rates, pity thresholds and duplicate conversion are explicit", () => {
  assert.deepEqual(SUMMON_COSTS, { single: 100, ten: 900 });
  assert.deepEqual(SUMMON_RATES, { S: 55, SS: 28, SSS: 14, UR: 3 });
  assert.equal(Object.values(SUMMON_RATES).reduce((sum, rate) => sum + rate, 0), 100);
  assert.deepEqual(PITY_THRESHOLDS, { sss: 20, ur: 80 });
  assert.deepEqual(DUPLICATE_GOLD, { S: 300, SS: 500, SSS: 1000, UR: 2000 });
  assert.equal(SUMMON_HISTORY_LIMIT, 30);
});

test("new summon state starts with zero pity and an empty history", () => {
  assert.deepEqual(createDefaultSummoningState(), {
    version: 1, totalPulls: 0, pitySinceSss: 0, pitySinceUr: 0, history: []
  });
});

test("normalization repairs malformed counters and keeps only valid recent history", () => {
  const normalized = normalizeSummoningState({
    version: 9,
    totalPulls: -10,
    pitySinceSss: "bad",
    pitySinceUr: 999,
    history: [null, historyRecord(1), { ...historyRecord(2), rarity: "INVALID" }]
  });
  assert.equal(normalized.version, 1);
  assert.equal(normalized.totalPulls, 0);
  assert.equal(normalized.pitySinceSss, 0);
  assert.equal(normalized.pitySinceUr, 999);
  assert.deepEqual(normalized.history, [historyRecord(1)]);
  assert.deepEqual(normalizeSummoningState(null), createDefaultSummoningState());
});

test("base rarity boundaries follow the published rates", () => {
  const cases = [
    [0, "S"], [0.5499, "S"], [0.55, "SS"], [0.8299, "SS"],
    [0.83, "SSS"], [0.9699, "SSS"], [0.97, "UR"], [0.9999, "UR"]
  ];
  for (const [roll, rarity] of cases) {
    const result = performSummons(createDefaultSummoningState(), heroPool, [], 1, () => roll);
    assert.equal(result.results[0].rarity, rarity);
  }
});

test("the twentieth consecutive non-SSS+ pull guarantees SSS", () => {
  const state = { ...createDefaultSummoningState(), totalPulls: 19, pitySinceSss: 19, pitySinceUr: 19 };
  const result = performSummons(state, heroPool, [], 1, () => 0);
  assert.equal(result.results[0].rarity, "SSS");
  assert.equal(result.state.pitySinceSss, 0);
  assert.equal(result.state.pitySinceUr, 20);
});

test("the eightieth non-UR pull guarantees UR and takes priority over SSS+ pity", () => {
  const state = { ...createDefaultSummoningState(), totalPulls: 79, pitySinceSss: 19, pitySinceUr: 79 };
  const result = performSummons(state, heroPool, [], 1, () => 0);
  assert.equal(result.results[0].rarity, "UR");
  assert.equal(result.state.pitySinceSss, 0);
  assert.equal(result.state.pitySinceUr, 0);
});

test("UR resets both pity counters while SSS resets only SSS+ pity", () => {
  const before = { ...createDefaultSummoningState(), pitySinceSss: 7, pitySinceUr: 12 };
  const ur = performSummons(before, heroPool, [], 1, () => 0.99);
  assert.deepEqual([ur.state.pitySinceSss, ur.state.pitySinceUr], [0, 0]);

  const sss = performSummons(before, heroPool, [], 1, () => 0.9);
  assert.equal(sss.results[0].rarity, "SSS");
  assert.deepEqual([sss.state.pitySinceSss, sss.state.pitySinceUr], [0, 13]);
});

test("ordinary S and SS pulls increment both pity counters", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, [], 1, () => 0);
  assert.equal(result.results[0].rarity, "S");
  assert.deepEqual([result.state.pitySinceSss, result.state.pitySinceUr], [1, 1]);
});

test("a ten-pull produces ten results and guarantees at least one SS-or-higher hero", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, [], 10, () => 0);
  assert.equal(result.results.length, 10);
  assert.equal(result.results.some((item) => ["SS", "SSS", "UR"].includes(item.rarity)), true);
  assert.equal(result.results[9].rarity, "SS");
  assert.equal(result.state.totalPulls, 10);
});

test("single summon produces exactly one result", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, [], 1, () => 0);
  assert.equal(result.results.length, 1);
  assert.equal(result.state.totalPulls, 1);
});

test("new heroes are returned once and can be added to ownership", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, [], 1, () => 0);
  assert.deepEqual(result.newlyOwnedHeroIds, ["a"]);
  assert.equal(result.results[0].duplicate, false);
  assert.equal(result.results[0].shardCompensation, 0);
  assert.equal(result.duplicateGold, 0);
});

test("duplicate heroes convert to the correct gold amount", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, ["a", "b", "c", "d"], 1, () => 0);
  assert.equal(result.results[0].duplicate, true);
  assert.equal(result.results[0].goldCompensation, 300);
  assert.equal(result.results[0].shardCompensation, 5);
  assert.equal(result.duplicateGold, 300);
});

test("multiple pulls in one batch treat repeated copies after the first as duplicates", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, [], 10, () => 0);
  assert.equal(result.results[0].duplicate, false);
  assert.equal(result.results.slice(1, 9).every((item) => item.duplicate), true);
  assert.equal(result.results[9].rarity, "SS");
  assert.equal(result.results[9].duplicate, false);
  assert.equal(result.newlyOwnedHeroIds.length, 2);
});

test("history stores pull records and is capped at the latest thirty", () => {
  const history = Array.from({ length: 30 }, (_, index) => historyRecord(index + 1));
  const state = { ...createDefaultSummoningState(), totalPulls: 30, history };
  const result = performSummons(state, heroPool, ["a"], 1, () => 0);
  assert.equal(result.state.history.length, 30);
  assert.equal(result.state.history[0].pullNumber, 2);
  assert.equal(result.state.history.at(-1).pullNumber, 31);
  assert.equal(result.results[0].pullNumber, 31);
});

test("summon rules do not mutate the input state or ownership array", () => {
  const state = createDefaultSummoningState();
  const owned = ["a"];
  const stateBefore = structuredClone(state);
  const ownedBefore = [...owned];
  performSummons(state, heroPool, owned, 1, () => 0);
  assert.deepEqual(state, stateBefore);
  assert.deepEqual(owned, ownedBefore);
});

test("duplicate compensation scales with hero rarity", () => {
  const cases = [
    ["SS", 0.6, 500, 8],
    ["SSS", 0.9, 1000, 12],
    ["UR", 0.99, 2000, 20]
  ];
  for (const [rarity, roll, expectedGold, expectedShards] of cases) {
    const hero = heroPool.find((item) => item.rarity === rarity);
    const result = performSummons(createDefaultSummoningState(), heroPool, [hero.id], 1, () => roll);
    assert.equal(result.results[0].rarity, rarity);
    assert.equal(result.results[0].goldCompensation, expectedGold);
    assert.equal(result.results[0].shardCompensation, expectedShards);
    assert.equal(result.duplicateGold, expectedGold);
  }
});

test("a ten-pull applies duplicate compensation to its guaranteed SS result", () => {
  const result = performSummons(createDefaultSummoningState(), heroPool, ["a", "b"], 10, () => 0);
  assert.equal(result.results[9].rarity, "SS");
  assert.equal(result.results[9].duplicate, true);
  assert.equal(result.results[9].goldCompensation, 500);
  assert.equal(result.results[9].shardCompensation, 8);
  assert.equal(result.duplicateGold, 9 * 300 + 500);
  assert.equal(result.results.reduce((total, item) => total + item.shardCompensation, 0), 9 * 5 + 8);
});

test("hero pools missing a rarity tier are rejected instead of mislabeling results", () => {
  assert.throws(
    () => performSummons(createDefaultSummoningState(), heroPool.filter((hero) => hero.rarity !== "UR"), [], 1, () => 0),
    TypeError
  );
});

test("invalid summon counts and empty hero pools are rejected", () => {
  assert.throws(() => performSummons(createDefaultSummoningState(), heroPool, [], 5, () => 0), RangeError);
  assert.throws(() => performSummons(createDefaultSummoningState(), [], [], 1, () => 0), TypeError);
});
