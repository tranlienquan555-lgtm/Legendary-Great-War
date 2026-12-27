import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultCampaignProgress, migrateSaveData } from "../src/campaign.js";
import {
  createDefaultTowerProgress,
  normalizeTowerProgress,
  getTowerFloorConfig,
  getTowerFloorState,
  getNextTowerFloor,
  recordTowerAttempt,
  completeTowerFloor,
  getTowerReward
} from "../src/tower.js";

test("fresh tower progress starts before Floor 1", () => {
  assert.deepEqual(createDefaultTowerProgress(), {
    version: 1, highestFloor: 0, totalAttempts: 0
  });
  assert.equal(getNextTowerFloor(createDefaultTowerProgress()), 1);
});

test("normalization repairs malformed tower data", () => {
  assert.deepEqual(normalizeTowerProgress(null), createDefaultTowerProgress());
  assert.deepEqual(normalizeTowerProgress({
    version: 4, highestFloor: -3, totalAttempts: "bad"
  }), createDefaultTowerProgress());
  assert.deepEqual(normalizeTowerProgress({
    highestFloor: 12, totalAttempts: 30
  }), { version: 1, highestFloor: 12, totalAttempts: 30 });
});

test("legacy v0.7 saves gain default tower progress without losing player data", () => {
  const defaults = {
    level: 1, gems: 350, gold: 2500, ownedHeroes: ["ignar"], selectedHero: "ignar",
    totalWins: 0, soundEnabled: true, heroProgress: {},
    campaign: createDefaultCampaignProgress(),
    tower: createDefaultTowerProgress()
  };
  const legacy = {
    level: 7, gems: 90, gold: 1200, ownedHeroes: ["ignar", "voltar"],
    selectedHero: "voltar", totalWins: 8, soundEnabled: false,
    heroProgress: { voltar: { level: 3, xp: 12 } }
  };
  const migrated = migrateSaveData(legacy, defaults);
  assert.deepEqual(normalizeTowerProgress(migrated.tower), createDefaultTowerProgress());
  assert.equal(migrated.gems, 90);
  assert.equal(migrated.gold, 1200);
  assert.deepEqual(migrated.ownedHeroes, ["ignar", "voltar"]);
  assert.equal(migrated.selectedHero, "voltar");
  assert.equal(migrated.totalWins, 8);
  assert.equal(migrated.soundEnabled, false);
  assert.deepEqual(migrated.heroProgress, legacy.heroProgress);
});

test("only the next uncleared floor is available", () => {
  const progress = { ...createDefaultTowerProgress(), highestFloor: 5 };
  assert.equal(getTowerFloorState(progress, 4), "completed");
  assert.equal(getTowerFloorState(progress, 5), "completed");
  assert.equal(getTowerFloorState(progress, 6), "available");
  assert.equal(getTowerFloorState(progress, 7), "locked");
});

test("floor configuration is deterministic and scales upward", () => {
  const first = getTowerFloorConfig(1);
  const tenth = getTowerFloorConfig(10);
  const hundredth = getTowerFloorConfig(100);
  assert.equal(first.floor, 1);
  assert.equal(first.isBoss, false);
  assert.equal(tenth.isBoss, true);
  assert.equal(hundredth.isBoss, true);
  assert.ok(first.maxHp < tenth.maxHp && tenth.maxHp < hundredth.maxHp);
  assert.ok(first.attackPressure < tenth.attackPressure && tenth.attackPressure < hundredth.attackPressure);
  assert.deepEqual(getTowerFloorConfig(20), getTowerFloorConfig(20));
});

test("every tenth floor is a boss and other floors are normal guards", () => {
  for (const floor of [10, 20, 30, 100, 1000]) {
    const config = getTowerFloorConfig(floor);
    assert.equal(config.isBoss, true);
    assert.equal(config.icon, "🐉");
    assert.match(config.name, /Thủ Hộ Giả/);
  }
  const normal = getTowerFloorConfig(9);
  assert.equal(normal.isBoss, false);
  assert.equal(normal.icon, "🛡️");
  assert.match(normal.name, /Hộ Vệ/);
});

test("tower reports no next floor after reaching the safe integer boundary", () => {
  const progress = { ...createDefaultTowerProgress(), highestFloor: Number.MAX_SAFE_INTEGER };
  assert.equal(getNextTowerFloor(progress), null);
  assert.equal(getTowerFloorState(progress, Number.MAX_SAFE_INTEGER), "completed");
});

test("invalid floor numbers are rejected", () => {
  for (const floor of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => getTowerFloorConfig(floor), RangeError);
    assert.throws(() => getTowerReward(floor), RangeError);
  }
});

test("normal floor rewards follow the published formula", () => {
  assert.deepEqual(getTowerReward(1), { gold: 64, gems: 4, heroXp: 67 });
  assert.deepEqual(getTowerReward(9), { gold: 136, gems: 7, heroXp: 123 });
});

test("boss floor rewards follow the milestone formula", () => {
  assert.deepEqual(getTowerReward(10), { gold: 320, gems: 30, heroXp: 320 });
  assert.deepEqual(getTowerReward(20), { gold: 460, gems: 35, heroXp: 420 });
});

test("only a frontier attempt increments the attempt counter", () => {
  const fresh = createDefaultTowerProgress();
  const first = recordTowerAttempt(fresh, 1);
  assert.equal(first.recorded, true);
  assert.equal(first.progress.totalAttempts, 1);
  assert.equal(recordTowerAttempt(first.progress, 3).recorded, false);
  assert.equal(recordTowerAttempt(first.progress, 0).recorded, false);
  assert.equal(first.progress.highestFloor, 0);
});

test("a failed battle leaves the tower frontier unchanged", () => {
  const progress = { ...createDefaultTowerProgress(), highestFloor: 7, totalAttempts: 12 };
  const attempt = recordTowerAttempt(progress, 8);
  assert.equal(attempt.recorded, true);
  assert.equal(attempt.progress.highestFloor, 7);
  assert.equal(attempt.progress.totalAttempts, 13);
});

test("winning the frontier floor advances exactly one floor", () => {
  const result = completeTowerFloor(createDefaultTowerProgress(), 1);
  assert.equal(result.completed, true);
  assert.equal(result.progress.highestFloor, 1);
  assert.equal(result.nextFloor, 2);
});

test("locked floors cannot be completed by skipping ahead", () => {
  const result = completeTowerFloor(createDefaultTowerProgress(), 3);
  assert.equal(result.completed, false);
  assert.equal(result.reason, "locked");
  assert.equal(result.progress.highestFloor, 0);
});

test("already-cleared floors cannot grant duplicate rewards", () => {
  const first = completeTowerFloor(createDefaultTowerProgress(), 1);
  const replay = completeTowerFloor(first.progress, 1);
  assert.equal(replay.completed, false);
  assert.equal(replay.reason, "already-cleared");
  assert.equal(replay.progress.highestFloor, 1);
});

test("boss milestone floors advance like normal floors but are marked in the config", () => {
  const progress = { ...createDefaultTowerProgress(), highestFloor: 9 };
  const result = completeTowerFloor(progress, 10);
  assert.equal(result.completed, true);
  assert.equal(result.progress.highestFloor, 10);
  assert.equal(getTowerFloorConfig(10).isBoss, true);
});

test("tower operations do not mutate the input progress", () => {
  const progress = { ...createDefaultTowerProgress(), highestFloor: 4, totalAttempts: 6 };
  const before = structuredClone(progress);
  recordTowerAttempt(progress, 5);
  completeTowerFloor(progress, 5);
  assert.deepEqual(progress, before);
});
