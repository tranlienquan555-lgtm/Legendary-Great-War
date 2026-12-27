import test from "node:test";
import assert from "node:assert/strict";
import {
  CAMPAIGN_REGIONS,
  CAMPAIGN_STAGES,
  createDefaultCampaignProgress,
  normalizeCampaignProgress,
  getStageState,
  isStageStartable,
  completeStage,
  getStageReward,
  getEncounterConfig,
  getRegionProgress,
  migrateSaveData
} from "../src/campaign.js";

test("campaign contains five regions and twenty-five unique stages", () => {
  assert.equal(CAMPAIGN_REGIONS.length, 5);
  assert.equal(CAMPAIGN_STAGES.length, 25);
  assert.equal(new Set(CAMPAIGN_STAGES.map((stage) => stage.id)).size, 25);
  for (const region of CAMPAIGN_REGIONS) {
    assert.equal(region.stages.length, 5);
    assert.equal(region.stages[4].isBoss, true);
    assert.equal(region.stages.slice(0, 4).every((stage) => !stage.isBoss), true);
  }
});

test("fresh campaign progress starts with no completed stages", () => {
  assert.deepEqual(createDefaultCampaignProgress(), {
    version: 1,
    completedStageIds: []
  });
});

test("normalization safely handles missing, malformed and unknown progress", () => {
  assert.deepEqual(normalizeCampaignProgress(), createDefaultCampaignProgress());
  assert.deepEqual(normalizeCampaignProgress(null), createDefaultCampaignProgress());
  assert.deepEqual(normalizeCampaignProgress({ version: 1, completedStageIds: "bad" }), createDefaultCampaignProgress());
  assert.deepEqual(
    normalizeCampaignProgress({ version: 9, completedStageIds: ["r1-s1", "unknown", "r1-s1", 4] }),
    { version: 1, completedStageIds: ["r1-s1"] }
  );
  assert.deepEqual(normalizeCampaignProgress({ completedStageIds: ["r1-s1", "r1-s3"] }), { version: 1, completedStageIds: ["r1-s1"] });
});

test("only the first stage is available on a fresh save", () => {
  assert.equal(getStageState("r1-s1", createDefaultCampaignProgress()), "available");
  assert.equal(getStageState("r1-s2", createDefaultCampaignProgress()), "locked");
  assert.equal(getStageState("r2-s1", createDefaultCampaignProgress()), "locked");
});

test("winning a normal stage unlocks only the next stage", () => {
  const first = completeStage(createDefaultCampaignProgress(), "r1-s1");
  assert.equal(first.firstClear, true);
  assert.equal(getStageState("r1-s1", first.progress), "completed");
  assert.equal(getStageState("r1-s2", first.progress), "available");
  assert.equal(getStageState("r1-s3", first.progress), "locked");
});

test("winning a region boss unlocks the next region", () => {
  let progress = createDefaultCampaignProgress();
  for (let stage = 1; stage <= 5; stage += 1) {
    progress = completeStage(progress, `r1-s${stage}`).progress;
  }
  assert.equal(getStageState("r2-s1", progress), "available");
  assert.equal(getStageState("r2-s2", progress), "locked");
});

test("completed stages remain replayable and locked stages cannot start", () => {
  const progress = completeStage(createDefaultCampaignProgress(), "r1-s1").progress;
  assert.equal(isStageStartable("r1-s1", progress), true);
  assert.equal(isStageStartable("r1-s2", progress), true);
  assert.equal(isStageStartable("r1-s3", progress), false);
});

test("completion is idempotent and does not duplicate stage IDs", () => {
  const once = completeStage(createDefaultCampaignProgress(), "r1-s1").progress;
  const twice = completeStage(once, "r1-s1").progress;
  assert.deepEqual(twice.completedStageIds, ["r1-s1"]);
  assert.equal(completeStage(once, "r1-s1").firstClear, false);
  const afterMoreProgress = completeStage(once, "r1-s2").progress;
  const replayResult = completeStage(afterMoreProgress, "r1-s1");
  assert.equal(replayResult.nextStageId, "r1-s3");
});

test("locked stages cannot be completed through progression helpers", () => {
  assert.equal(completeStage(createDefaultCampaignProgress(), "r1-s4").completed, false);
});

test("standard first-clear and replay rewards are correct", () => {
  assert.deepEqual(getStageReward("r1-s1", false), { gold: 90, gems: 15, heroXp: 100 });
  assert.deepEqual(getStageReward("r1-s1", true), { gold: 35, gems: 5, heroXp: 45 });
});

test("boss first-clear and replay rewards are correct", () => {
  assert.deepEqual(getStageReward("r1-s5", false), { gold: 180, gems: 40, heroXp: 180 });
  assert.deepEqual(getStageReward("r1-s5", true), { gold: 70, gems: 10, heroXp: 75 });
});

test("encounter scaling is deterministic and stage-specific", () => {
  assert.deepEqual(getEncounterConfig("r1-s1"), {
    maxHp: 2200,
    attackPressure: 70
  });
  assert.deepEqual(getEncounterConfig("r1-s5"), {
    maxHp: 2920,
    attackPressure: 82
  });
  assert.deepEqual(getEncounterConfig("r2-s1"), {
    maxHp: 2900,
    attackPressure: 77
  });
  assert.equal(getEncounterConfig("missing"), null);
});

test("region progress counts cleared stages and unlock state", () => {
  const progress = completeStage(createDefaultCampaignProgress(), "r1-s1").progress;
  assert.deepEqual(getRegionProgress("r1", progress), {
    completed: 1,
    total: 5,
    unlocked: true,
    cleared: false
  });
  assert.equal(getRegionProgress("r2", progress).unlocked, false);
});

test("Version 0.3 player save migrates without losing existing fields", () => {
  const defaults = { level: 1, gold: 2500, gems: 350, ownedHeroes: ["ignar"], selectedHero: "ignar", totalWins: 0, soundEnabled: true, heroProgress: {}, campaign: createDefaultCampaignProgress() };
  const oldSave = { level: 7, gold: 1234, gems: 99, ownedHeroes: ["ignar", "voltar"], selectedHero: "voltar", totalWins: 12, soundEnabled: false, heroProgress: { ignar: { level: 9, xp: 22, weapon: 2 } } };
  const migrated = migrateSaveData(oldSave, defaults);
  assert.equal(migrated.level, 7);
  assert.equal(migrated.gold, 1234);
  assert.equal(migrated.gems, 99);
  assert.deepEqual(migrated.ownedHeroes, ["ignar", "voltar"]);
  assert.equal(migrated.selectedHero, "voltar");
  assert.equal(migrated.totalWins, 12);
  assert.equal(migrated.soundEnabled, false);
  assert.deepEqual(migrated.heroProgress, oldSave.heroProgress);
  assert.deepEqual(migrated.campaign, createDefaultCampaignProgress());
});

test("invalid campaign data is repaired without discarding player currencies", () => {
  const defaults = { gold: 2500, gems: 350, ownedHeroes: ["ignar"], heroProgress: {}, campaign: createDefaultCampaignProgress() };
  const migrated = migrateSaveData({ gold: 888, gems: 42, campaign: { completedStageIds: ["unknown"] } }, defaults);
  assert.equal(migrated.gold, 888);
  assert.equal(migrated.gems, 42);
  assert.deepEqual(migrated.campaign, createDefaultCampaignProgress());
});
