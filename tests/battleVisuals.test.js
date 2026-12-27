import test from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_STAGES } from "../src/campaign.js";
import { getBattleVisual, REGION_BATTLE_VISUALS } from "../src/battleVisuals.js";

test("every campaign stage has a battle visual", () => {
  for (const stage of CAMPAIGN_STAGES) {
    const visual = getBattleVisual(stage.id);
    assert.ok(visual, stage.id);
    assert.equal(typeof visual.enemyIcon, "string");
    assert.ok(visual.enemyIcon.length > 0);
    assert.equal(visual.isBoss, stage.isBoss);
    assert.equal(visual.ariaLabel, stage.enemyName);
  }
});

test("all five regions have distinct battlefield themes", () => {
  assert.equal(Object.keys(REGION_BATTLE_VISUALS).length, 5);
  assert.equal(new Set(Object.values(REGION_BATTLE_VISUALS).map((item) => item.theme)).size, 5);
  assert.equal(new Set(Object.values(REGION_BATTLE_VISUALS).map((item) => item.backdropClass)).size, 5);
});

test("all twenty-five campaign enemies have their own icon and visual class", () => {
  const visuals = CAMPAIGN_STAGES.map((stage) => getBattleVisual(stage.id));
  assert.equal(new Set(visuals.map((item) => item.enemyIcon)).size, 25);
  assert.equal(new Set(visuals.map((item) => item.enemyClass)).size, 25);
});

test("boss visuals are marked as elite and have a stronger visual tier", () => {
  for (const stage of CAMPAIGN_STAGES.filter((item) => item.isBoss)) {
    const visual = getBattleVisual(stage.id);
    assert.equal(visual.isBoss, true);
    assert.equal(visual.enemyClass.startsWith("boss-"), true);
    assert.equal(visual.tier, "boss");
  }
});

test("unknown stage IDs return null instead of a misleading fallback", () => {
  assert.equal(getBattleVisual("not-a-stage"), null);
  assert.equal(getBattleVisual(null), null);
});
