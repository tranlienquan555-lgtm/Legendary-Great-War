import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultCampaignProgress, migrateSaveData } from "../src/campaign.js";
import {
  DAILY_QUESTS,
  ACHIEVEMENTS,
  createDefaultQuestState,
  normalizeQuestState,
  seedQuestStatsFromSave,
  recordQuestEvent,
  getDailyQuestStatus,
  claimDailyQuest,
  getAchievementStatus,
  claimAchievement
} from "../src/quests.js";

const DAY = "2026-12-27";
const NEXT_DAY = "2026-12-28";

test("five daily quests and fifteen permanent achievements are defined", () => {
  assert.equal(DAILY_QUESTS.length, 5);
  assert.equal(ACHIEVEMENTS.length, 15);
  assert.equal(new Set(DAILY_QUESTS.map((quest) => quest.id)).size, 5);
  assert.equal(new Set(ACHIEVEMENTS.map((achievement) => achievement.id)).size, 15);
});

test("fresh quest state starts empty and records the supplied local date", () => {
  assert.deepEqual(createDefaultQuestState(DAY), {
    version: 1,
    dayKey: DAY,
    dailyProgress: {},
    dailyClaimedIds: [],
    achievementClaimedIds: [],
    stats: {
      battleWins: 0, campaignWins: 0, campaignBossWins: 0, arenaWins: 0,
      skillsUsed: 0, supportUses: 0, totalSummons: 0, gearUpgrades: 0, skillUpgrades: 0, starUpgrades: 0, itemsUsed: 0, heroEvolutions: 0, loginClaims: 0
    }
  });
});

test("normalization repairs malformed data and removes unknown quest IDs", () => {
  const normalized = normalizeQuestState({
    version: 8,
    dayKey: DAY,
    dailyProgress: { "daily-battle-win": 2, unknown: 99, "daily-skill-use": -3 },
    dailyClaimedIds: ["daily-battle-win", "unknown"],
    achievementClaimedIds: ["first-victory", "unknown"],
    stats: { battleWins: 4, campaignWins: "bad", totalSummons: -1 }
  }, DAY);
  assert.equal(normalized.version, 1);
  assert.equal(normalized.dailyProgress["daily-battle-win"], 1);
  assert.equal(normalized.dailyProgress.unknown, undefined);
  assert.equal(normalized.dailyProgress["daily-skill-use"], undefined);
  assert.deepEqual(normalized.dailyClaimedIds, ["daily-battle-win"]);
  assert.deepEqual(normalized.achievementClaimedIds, ["first-victory"]);
  assert.equal(normalized.stats.battleWins, 4);
  assert.equal(normalized.stats.campaignWins, 0);
  assert.equal(normalized.stats.totalSummons, 0);
});

test("a new local date resets daily progress and claims but preserves permanent stats", () => {
  const oldState = {
    ...createDefaultQuestState(DAY),
    dailyProgress: { "daily-battle-win": 1 },
    dailyClaimedIds: ["daily-battle-win"],
    achievementClaimedIds: ["first-victory"],
    stats: { ...createDefaultQuestState(DAY).stats, battleWins: 12 }
  };
  const next = normalizeQuestState(oldState, NEXT_DAY);
  assert.equal(next.dayKey, NEXT_DAY);
  assert.deepEqual(next.dailyProgress, {});
  assert.deepEqual(next.dailyClaimedIds, []);
  assert.deepEqual(next.achievementClaimedIds, ["first-victory"]);
  assert.equal(next.stats.battleWins, 12);
});

test("legacy campaign, summon, battle and gear progress seeds permanent achievements", () => {
  const legacySave = {
    totalWins: 12,
    campaign: { completedStageIds: ["r1-s1", "r1-s5", "r2-s5"] },
    summoning: { totalPulls: 25 },
    heroProgress: {
      ignar: { weapon: 2, armor: 1, rune: 3 },
      voltar: { weapon: 1, armor: 0, rune: 0 }
    }
  };
  const seeded = seedQuestStatsFromSave(createDefaultQuestState(DAY), legacySave, ["r1-s5", "r2-s5"], DAY);
  assert.deepEqual(seeded.stats, {
    battleWins: 12, campaignWins: 3, campaignBossWins: 2, arenaWins: 0,
    skillsUsed: 0, supportUses: 0, totalSummons: 25, gearUpgrades: 7, skillUpgrades: 0, starUpgrades: 0, itemsUsed: 0, heroEvolutions: 0
  });
});

test("legacy seeding never reduces newer quest statistics", () => {
  const current = {
    ...createDefaultQuestState(DAY),
    stats: { ...createDefaultQuestState(DAY).stats, campaignWins: 20, totalSummons: 40 }
  };
  const seeded = seedQuestStatsFromSave(current, {
    campaign: { completedStageIds: ["r1-s1"] },
    summoning: { totalPulls: 10 }
  }, [], DAY);
  assert.equal(seeded.stats.campaignWins, 20);
  assert.equal(seeded.stats.totalSummons, 40);
});

test("recording a successful battle win advances the matching daily quest and statistic", () => {
  const next = recordQuestEvent(createDefaultQuestState(DAY), "battle_win", 1, DAY);
  assert.equal(next.stats.battleWins, 1);
  const quest = getDailyQuestStatus(next, DAY).find((item) => item.id === "daily-battle-win");
  assert.equal(quest.progress, 1);
  assert.equal(quest.completed, true);
});

test("quest progress is capped at its target and can increment by multiple events", () => {
  let state = createDefaultQuestState(DAY);
  state = recordQuestEvent(state, "campaign_win", 1, DAY);
  state = recordQuestEvent(state, "campaign_win", 5, DAY);
  const quest = getDailyQuestStatus(state, DAY).find((item) => item.id === "daily-campaign-clear");
  assert.equal(quest.progress, 2);
  assert.equal(state.stats.campaignWins, 6);
});

test("different event types update only their matching statistics and quests", () => {
  let state = createDefaultQuestState(DAY);
  state = recordQuestEvent(state, "skill_used", 3, DAY);
  state = recordQuestEvent(state, "support_used", 2, DAY);
  state = recordQuestEvent(state, "gear_upgrade", 1, DAY);
  assert.equal(state.stats.skillsUsed, 3);
  assert.equal(state.stats.supportUses, 2);
  assert.equal(state.stats.gearUpgrades, 1);
  assert.equal(getDailyQuestStatus(state, DAY).find((item) => item.id === "daily-skill-use").progress, 3);
  assert.equal(getDailyQuestStatus(state, DAY).find((item) => item.id === "daily-support").completed, true);
  assert.equal(getDailyQuestStatus(state, DAY).find((item) => item.id === "daily-gear-upgrade").completed, true);
});

test("unknown events and invalid amounts do not change progress", () => {
  const initial = createDefaultQuestState(DAY);
  assert.deepEqual(recordQuestEvent(initial, "unknown", 5, DAY), initial);
  assert.deepEqual(recordQuestEvent(initial, "battle_win", -1, DAY), initial);
  assert.deepEqual(recordQuestEvent(initial, "battle_win", 0, DAY), initial);
});

test("daily quest cannot be claimed before it is complete", () => {
  const result = claimDailyQuest(createDefaultQuestState(DAY), "daily-battle-win", DAY);
  assert.equal(result.claimed, false);
  assert.deepEqual(result.reward, { gold: 0, gems: 0 });
  assert.deepEqual(result.state.dailyClaimedIds, []);
});

test("completed daily quest pays its exact reward once", () => {
  const completed = recordQuestEvent(createDefaultQuestState(DAY), "battle_win", 1, DAY);
  const first = claimDailyQuest(completed, "daily-battle-win", DAY);
  assert.equal(first.claimed, true);
  assert.deepEqual(first.reward, { gold: 120, gems: 15 });
  assert.deepEqual(first.state.dailyClaimedIds, ["daily-battle-win"]);
  const second = claimDailyQuest(first.state, "daily-battle-win", DAY);
  assert.equal(second.claimed, false);
  assert.deepEqual(second.reward, { gold: 0, gems: 0 });
});

test("daily claims become available again after the next local date reset", () => {
  const completed = recordQuestEvent(createDefaultQuestState(DAY), "battle_win", 1, DAY);
  const claimed = claimDailyQuest(completed, "daily-battle-win", DAY);
  const nextDay = claimDailyQuest(claimed.state, "daily-battle-win", NEXT_DAY);
  assert.equal(nextDay.claimed, false);
  assert.deepEqual(nextDay.state.dailyClaimedIds, []);
  assert.deepEqual(nextDay.state.dailyProgress, {});
});

test("achievement progress reads permanent stats and unique owned-hero count", () => {
  let state = createDefaultQuestState(DAY);
  state = recordQuestEvent(state, "campaign_boss_win", 5, DAY);
  state = recordQuestEvent(state, "summon_pull", 20, DAY);
  const boss = getAchievementStatus(state, 4).find((item) => item.id === "boss-hunter");
  const collector = getAchievementStatus(state, 4).find((item) => item.id === "hero-collector");
  const summoner = getAchievementStatus(state, 4).find((item) => item.id === "summoner");
  assert.equal(boss.completed, true);
  assert.equal(collector.completed, true);
  assert.equal(summoner.completed, true);
});

test("successful skill upgrades advance permanent achievement progress", () => {
  const state = recordQuestEvent(createDefaultQuestState(DAY), "skill_upgrade", 10, DAY);
  assert.equal(state.stats.skillUpgrades, 10);
  const achievement = getAchievementStatus(state, 1).find((item) => item.id === "skill-mentor");
  assert.equal(achievement.completed, true);
  assert.deepEqual(achievement.reward, { gold: 500, gems: 70 });
});

test("successful hero awakenings advance the permanent awakening achievement", () => {
  const state = recordQuestEvent(createDefaultQuestState(DAY), "star_upgrade", 10, DAY);
  assert.equal(state.stats.starUpgrades, 10);
  const achievement = getAchievementStatus(state, 1).find((item) => item.id === "awakening-master");
  assert.equal(achievement.completed, true);
  assert.deepEqual(achievement.reward, { gold: 600, gems: 80 });
});

test("successful consumable use advances the alchemist achievement", () => {
  const state = recordQuestEvent(createDefaultQuestState(DAY), "item_use", 20, DAY);
  assert.equal(state.stats.itemsUsed, 20);
  const achievement = getAchievementStatus(state, 1).find((item) => item.id === "alchemist");
  assert.equal(achievement.completed, true);
  assert.deepEqual(achievement.reward, { gold: 700, gems: 90 });
});

test("successful hero evolutions advance the permanent evolution achievement", () => {
  const state = recordQuestEvent(createDefaultQuestState(DAY), "hero_evolution", 3, DAY);
  assert.equal(state.stats.heroEvolutions, 3);
  const achievement = getAchievementStatus(state, 1).find((item) => item.id === "evolution-master");
  assert.equal(achievement.completed, true);
  assert.deepEqual(achievement.reward, { gold: 1200, gems: 150 });
});

test("successful daily login claims advance the permanent login achievement", () => {
  const state = recordQuestEvent(createDefaultQuestState(DAY), "daily_login_claim", 7, DAY);
  assert.equal(state.stats.loginClaims, 7);
  const achievement = getAchievementStatus(state, 1).find((item) => item.id === "daily-login-regular");
  assert.equal(achievement.completed, true);
  assert.deepEqual(achievement.reward, { gold: 600, gems: 80 });
});

test("achievement rewards can be claimed once and persist after daily reset", () => {
  let state = recordQuestEvent(createDefaultQuestState(DAY), "battle_win", 1, DAY);
  const first = claimAchievement(state, "first-victory", 1);
  assert.equal(first.claimed, true);
  assert.deepEqual(first.reward, { gold: 150, gems: 20 });
  const duplicate = claimAchievement(first.state, "first-victory", 1);
  assert.equal(duplicate.claimed, false);
  const nextDay = normalizeQuestState(first.state, NEXT_DAY);
  assert.deepEqual(nextDay.achievementClaimedIds, ["first-victory"]);
  assert.equal(claimAchievement(nextDay, "first-victory", 1).claimed, false);
});

test("achievement claims are rejected until their milestone is reached", () => {
  const result = claimAchievement(createDefaultQuestState(DAY), "boss-hunter", 1);
  assert.equal(result.claimed, false);
  assert.deepEqual(result.reward, { gold: 0, gems: 0 });
});

test("invalid claim IDs do not grant rewards", () => {
  const state = createDefaultQuestState(DAY);
  assert.equal(claimDailyQuest(state, "missing", DAY).claimed, false);
  assert.equal(claimAchievement(state, "missing", 8).claimed, false);
});

test("legacy player saves gain an empty quest state without losing existing progress", () => {
  const defaults = {
    level: 1, gems: 350, gold: 2500, ownedHeroes: ["ignar"], selectedHero: "ignar",
    totalWins: 0, soundEnabled: true, heroProgress: {},
    campaign: createDefaultCampaignProgress(),
    summoning: { version: 1, totalPulls: 0, pitySinceSss: 0, pitySinceUr: 0, history: [] },
    quests: createDefaultQuestState(DAY)
  };
  const legacy = {
    level: 8, gems: 75, gold: 999, ownedHeroes: ["ignar", "voltar"],
    selectedHero: "voltar", totalWins: 14, soundEnabled: false,
    heroProgress: { voltar: { level: 4, xp: 22 } },
    campaign: { completedStageIds: ["r1-s1"] }
  };
  const migrated = migrateSaveData(legacy, defaults);
  assert.equal(migrated.level, 8);
  assert.equal(migrated.gems, 75);
  assert.equal(migrated.gold, 999);
  assert.deepEqual(migrated.ownedHeroes, ["ignar", "voltar"]);
  assert.equal(migrated.selectedHero, "voltar");
  assert.equal(migrated.totalWins, 14);
  assert.equal(migrated.soundEnabled, false);
  assert.deepEqual(migrated.heroProgress, legacy.heroProgress);
  assert.deepEqual(normalizeQuestState(migrated.quests, DAY), createDefaultQuestState(DAY));
});

test("quest operations do not mutate the original state", () => {
  const state = createDefaultQuestState(DAY);
  const before = structuredClone(state);
  recordQuestEvent(state, "battle_win", 1, DAY);
  claimDailyQuest(state, "daily-battle-win", DAY);
  claimAchievement(state, "first-victory", 0);
  assert.deepEqual(state, before);
});
