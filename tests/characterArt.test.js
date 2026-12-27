import test from "node:test";
import assert from "node:assert/strict";
import { heroes } from "../src/heroes.js";
import { CAMPAIGN_STAGES } from "../src/campaign.js";
import { getBattleVisual } from "../src/battleVisuals.js";
import { createHeroArtwork, createEnemyArtwork } from "../src/characterArt.js";

test("every playable hero has accessible, unique vector character artwork", () => {
  const artwork = heroes.map((hero) => createHeroArtwork(hero));
  assert.equal(artwork.length, 8);
  for (let index = 0; index < heroes.length; index += 1) {
    assert.match(artwork[index], /^<svg /);
    assert.match(artwork[index], /role="img"/);
    assert.ok(artwork[index].includes(`aria-label="${heroes[index].name}"`));
    assert.ok(artwork[index].includes(`data-art-id="${heroes[index].id}"`));
  }
  assert.equal(new Set(artwork).size, heroes.length);
});

test("hero artwork keeps a recognizable character silhouette and element effects", () => {
  for (const hero of heroes) {
    const artwork = createHeroArtwork(hero);
    assert.match(artwork, /data-layer="silhouette"/);
    assert.match(artwork, /data-layer="weapon"/);
    assert.match(artwork, /data-layer="element-aura"/);
    assert.ok(artwork.includes(hero.color));
  }
});

test("all twenty-five campaign enemies have accessible, distinct illustrated sprites", () => {
  const artwork = CAMPAIGN_STAGES.map((stage) => {
    const visual = getBattleVisual(stage.id);
    return createEnemyArtwork(visual.enemyClass, visual.ariaLabel, visual.enemyIcon, visual.isBoss);
  });
  assert.equal(artwork.length, 25);
  assert.equal(new Set(artwork).size, 25);
  for (let index = 0; index < artwork.length; index += 1) {
    assert.match(artwork[index], /^<svg /);
    assert.match(artwork[index], /role="img"/);
    assert.match(artwork[index], /data-layer="enemy-silhouette"/);
    assert.ok(artwork[index].includes(CAMPAIGN_STAGES[index].enemyName));
  }
});

test("boss enemy artwork has an elite crest and larger visual treatment", () => {
  for (const stage of CAMPAIGN_STAGES.filter((item) => item.isBoss)) {
    const visual = getBattleVisual(stage.id);
    const artwork = createEnemyArtwork(visual.enemyClass, visual.ariaLabel, visual.enemyIcon, true);
    assert.match(artwork, /data-tier="boss"/);
    assert.match(artwork, /data-layer="boss-crest"/);
  }
});

test("unknown heroes and enemy identities use safe, labeled fallbacks", () => {
  assert.match(createHeroArtwork({ id: "unknown", name: "Unknown", color: "#888888", symbol: "?" }), /role="img"/);
  assert.match(createEnemyArtwork("unknown-enemy", "Unknown Enemy", "👾"), /aria-label="Unknown Enemy"/);
});
