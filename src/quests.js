export const DAILY_QUESTS = Object.freeze([
  {
    id: "daily-battle-win", title: "Chiến binh thức tỉnh",
    description: "Giành chiến thắng trong một trận chiến bất kỳ.",
    event: "battle_win", target: 1, reward: { gold: 120, gems: 15 }
  },
  {
    id: "daily-campaign-clear", title: "Chinh phục chiến dịch",
    description: "Hoàn thành hai ải trong Chiến dịch.",
    event: "campaign_win", target: 2, reward: { gold: 180, gems: 25 }
  },
  {
    id: "daily-skill-use", title: "Bậc thầy kỹ năng",
    description: "Sử dụng thành công năm kỹ năng trong chiến đấu.",
    event: "skill_used", target: 5, reward: { gold: 100, gems: 15 }
  },
  {
    id: "daily-support", title: "Đồng minh kề vai",
    description: "Triệu hồi đồng minh hỗ trợ hai lần.",
    event: "support_used", target: 2, reward: { gold: 100, gems: 15 }
  },
  {
    id: "daily-gear-upgrade", title: "Thợ rèn tập sự",
    description: "Cường hóa thành công một món trang bị.",
    event: "gear_upgrade", target: 1, reward: { gold: 120, gems: 15 }
  }
].map((quest) => Object.freeze({ ...quest, reward: Object.freeze({ ...quest.reward }) })));

export const ACHIEVEMENTS = Object.freeze([
  { id: "first-victory", title: "Chiến thắng đầu tiên", description: "Giành chiến thắng trong một trận chiến.", metric: "battleWins", target: 1, reward: { gold: 150, gems: 20 } },
  { id: "campaign-explorer", title: "Nhà thám hiểm", description: "Hoàn thành mười ải Chiến dịch.", metric: "campaignWins", target: 10, reward: { gold: 350, gems: 50 } },
  { id: "boss-hunter", title: "Kẻ săn Boss", description: "Đánh bại năm Boss trong Chiến dịch.", metric: "campaignBossWins", target: 5, reward: { gold: 600, gems: 80 } },
  { id: "arena-champion", title: "Nhà vô địch đấu trường", description: "Chiến thắng mười trận Đấu trường.", metric: "arenaWins", target: 10, reward: { gold: 500, gems: 70 } },
  { id: "skill-master", title: "Bậc thầy kỹ năng", description: "Sử dụng thành công một trăm kỹ năng.", metric: "skillsUsed", target: 100, reward: { gold: 450, gems: 60 } },
  { id: "hero-collector", title: "Nhà sưu tập", description: "Sở hữu bốn anh hùng khác nhau.", metric: "ownedHeroes", target: 4, reward: { gold: 350, gems: 50 } },
  { id: "legendary-collector", title: "Bộ sưu tập huyền thoại", description: "Sở hữu toàn bộ tám anh hùng.", metric: "ownedHeroes", target: 8, reward: { gold: 1200, gems: 150 } },
  { id: "summoner", title: "Người triệu hồi", description: "Thực hiện hai mươi lượt triệu hồi.", metric: "totalSummons", target: 20, reward: { gold: 450, gems: 60 } },
  { id: "master-summoner", title: "Đại triệu hồi sư", description: "Thực hiện tám mươi lượt triệu hồi.", metric: "totalSummons", target: 80, reward: { gold: 1000, gems: 120 } },
  { id: "blacksmith", title: "Bậc thầy rèn đúc", description: "Cường hóa trang bị thành công mười lần.", metric: "gearUpgrades", target: 10, reward: { gold: 500, gems: 70 } },
  { id: "skill-mentor", title: "Bậc thầy huấn luyện", description: "Nâng cấp kỹ năng thành công mười lần.", metric: "skillUpgrades", target: 10, reward: { gold: 500, gems: 70 } },
  { id: "awakening-master", title: "Bậc thầy thức tỉnh", description: "Thức tỉnh anh hùng thành công mười lần.", metric: "starUpgrades", target: 10, reward: { gold: 600, gems: 80 } },
  { id: "alchemist", title: "Nhà giả kim", description: "Sử dụng vật phẩm thành công hai mươi lần.", metric: "itemsUsed", target: 20, reward: { gold: 700, gems: 90 } },
  { id: "evolution-master", title: "Thần tướng tiến hóa", description: "Tiến hóa thành công ba anh hùng.", metric: "heroEvolutions", target: 3, reward: { gold: 1200, gems: 150 } },
  { id: "daily-login-regular", title: "Điểm danh đều đặn", description: "Nhận thưởng điểm danh thành công bảy lần.", metric: "loginClaims", target: 7, reward: { gold: 600, gems: 80 } }
].map((achievement) => Object.freeze({ ...achievement, reward: Object.freeze({ ...achievement.reward }) })));

const DAILY_IDS = new Set(DAILY_QUESTS.map((quest) => quest.id));
const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
const STAT_KEYS = [
  "battleWins", "campaignWins", "campaignBossWins", "arenaWins",
  "skillsUsed", "supportUses", "totalSummons", "gearUpgrades", "skillUpgrades", "starUpgrades", "itemsUsed", "heroEvolutions", "loginClaims"
];
const EVENT_STATS = Object.freeze({
  battle_win: "battleWins",
  campaign_win: "campaignWins",
  campaign_boss_win: "campaignBossWins",
  arena_win: "arenaWins",
  skill_used: "skillsUsed",
  support_used: "supportUses",
  summon_pull: "totalSummons",
  gear_upgrade: "gearUpgrades",
  skill_upgrade: "skillUpgrades",
  star_upgrade: "starUpgrades",
  item_use: "itemsUsed",
  hero_evolution: "heroEvolutions",
  daily_login_claim: "loginClaims"
});
const EMPTY_REWARD = Object.freeze({ gold: 0, gems: 0 });
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function normalizeDayKey(value, fallback = "1970-01-01") {
  return typeof value === "string" && DAY_KEY_PATTERN.test(value) ? value : fallback;
}

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function createEmptyStats() {
  return Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
}

export function createDefaultQuestState(dateKey = "1970-01-01") {
  return {
    version: 1,
    dayKey: normalizeDayKey(dateKey),
    dailyProgress: {},
    dailyClaimedIds: [],
    achievementClaimedIds: [],
    stats: createEmptyStats()
  };
}

export function normalizeQuestState(value, dateKey = value?.dayKey) {
  const targetDay = normalizeDayKey(dateKey);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createDefaultQuestState(targetDay);
  }

  const stats = createEmptyStats();
  for (const key of STAT_KEYS) stats[key] = safeCount(value.stats?.[key]);
  const sameDay = value.dayKey === targetDay;
  const dailyProgress = {};

  if (sameDay && value.dailyProgress && typeof value.dailyProgress === "object" && !Array.isArray(value.dailyProgress)) {
    for (const quest of DAILY_QUESTS) {
      const progress = value.dailyProgress[quest.id];
      if (Number.isSafeInteger(progress) && progress > 0) {
        dailyProgress[quest.id] = Math.min(quest.target, progress);
      }
    }
  }

  const dailyClaimedIds = sameDay && Array.isArray(value.dailyClaimedIds)
    ? [...new Set(value.dailyClaimedIds.filter((id) => DAILY_IDS.has(id)))]
    : [];
  const achievementClaimedIds = Array.isArray(value.achievementClaimedIds)
    ? [...new Set(value.achievementClaimedIds.filter((id) => ACHIEVEMENT_IDS.has(id)))]
    : [];

  return {
    version: 1,
    dayKey: targetDay,
    dailyProgress,
    dailyClaimedIds,
    achievementClaimedIds,
    stats
  };
}

export function seedQuestStatsFromSave(value, saveData, bossStageIds = [], dateKey = value?.dayKey) {
  const state = normalizeQuestState(value, dateKey);
  const completedStageIds = Array.isArray(saveData?.campaign?.completedStageIds)
    ? [...new Set(saveData.campaign.completedStageIds.filter((id) => typeof id === "string"))]
    : [];
  const bossIds = new Set(Array.isArray(bossStageIds) ? bossStageIds : []);
  const gearUpgrades = Object.values(saveData?.heroProgress ?? {}).reduce((total, progress) => {
    if (!progress || typeof progress !== "object") return total;
    return total + safeCount(progress.weapon) + safeCount(progress.armor) + safeCount(progress.rune);
  }, 0);

  return {
    ...state,
    stats: {
      ...state.stats,
      battleWins: Math.max(state.stats.battleWins, safeCount(saveData?.totalWins)),
      campaignWins: Math.max(state.stats.campaignWins, completedStageIds.length),
      campaignBossWins: Math.max(state.stats.campaignBossWins, completedStageIds.filter((id) => bossIds.has(id)).length),
      totalSummons: Math.max(state.stats.totalSummons, safeCount(saveData?.summoning?.totalPulls)),
      gearUpgrades: Math.max(state.stats.gearUpgrades, gearUpgrades)
    }
  };
}

export function recordQuestEvent(value, event, amount = 1, dateKey = value?.dayKey) {
  const state = normalizeQuestState(value, dateKey);
  const statKey = EVENT_STATS[event];
  if (!statKey || !Number.isSafeInteger(amount) || amount <= 0) return state;

  const stats = { ...state.stats, [statKey]: state.stats[statKey] + amount };
  const dailyProgress = { ...state.dailyProgress };
  for (const quest of DAILY_QUESTS) {
    if (quest.event === event) {
      dailyProgress[quest.id] = Math.min(quest.target, (dailyProgress[quest.id] ?? 0) + amount);
    }
  }
  return { ...state, stats, dailyProgress };
}

export function getDailyQuestStatus(value, dateKey = value?.dayKey) {
  const state = normalizeQuestState(value, dateKey);
  return DAILY_QUESTS.map((quest) => {
    const progress = Math.min(quest.target, state.dailyProgress[quest.id] ?? 0);
    return {
      ...quest,
      reward: { ...quest.reward },
      progress,
      completed: progress >= quest.target,
      claimed: state.dailyClaimedIds.includes(quest.id)
    };
  });
}

export function claimDailyQuest(value, questId, dateKey = value?.dayKey) {
  const state = normalizeQuestState(value, dateKey);
  const quest = getDailyQuestStatus(state, state.dayKey).find((item) => item.id === questId);
  if (!quest || !quest.completed || quest.claimed) {
    return { state, reward: { ...EMPTY_REWARD }, claimed: false };
  }
  return {
    state: { ...state, dailyClaimedIds: [...state.dailyClaimedIds, questId] },
    reward: { ...quest.reward },
    claimed: true
  };
}

export function getAchievementStatus(value, ownedHeroCount = 0) {
  const state = normalizeQuestState(value);
  return ACHIEVEMENTS.map((achievement) => {
    const rawProgress = achievement.metric === "ownedHeroes"
      ? safeCount(ownedHeroCount)
      : state.stats[achievement.metric] ?? 0;
    const progress = Math.min(achievement.target, rawProgress);
    return {
      ...achievement,
      reward: { ...achievement.reward },
      progress,
      completed: progress >= achievement.target,
      claimed: state.achievementClaimedIds.includes(achievement.id)
    };
  });
}

export function claimAchievement(value, achievementId, ownedHeroCount = 0) {
  const state = normalizeQuestState(value);
  const achievement = getAchievementStatus(state, ownedHeroCount).find((item) => item.id === achievementId);
  if (!achievement || !achievement.completed || achievement.claimed) {
    return { state, reward: { ...EMPTY_REWARD }, claimed: false };
  }
  return {
    state: { ...state, achievementClaimedIds: [...state.achievementClaimedIds, achievementId] },
    reward: { ...achievement.reward },
    claimed: true
  };
}
