const regionDefinitions = [
  {
    id: "r1",
    name: "Vùng Đất Hoang Tàn",
    subtitle: "Tàn tích của một vương quốc đã mất",
    theme: "wasteland",
    bossName: "Quái Thú Hư Không",
    stages: ["Sói Hoang Tàn", "Kẻ Cướp Phế Tích", "Chiến Binh Sa Ngã", "Hộ Vệ Hư Không", "Quái Thú Hư Không"]
  },
  {
    id: "r2",
    name: "Rừng Cổ Đại",
    subtitle: "Khu rừng nơi ma thuật cổ xưa thức tỉnh",
    theme: "forest",
    bossName: "Cổ Thụ Hắc Ám",
    stages: ["Nhện Rừng Cổ", "Yêu Tinh Rễ Cây", "Thợ Săn Bóng Lá", "Linh Thú Mục Rữa", "Cổ Thụ Hắc Ám"]
  },
  {
    id: "r3",
    name: "Sa Mạc Hủy Diệt",
    subtitle: "Biển cát cháy bỏng và lời nguyền cổ",
    theme: "desert",
    bossName: "Hỏa Sa Vương",
    stages: ["Bọ Cạp Đỏ", "Chiến Binh Cát", "Thằn Lằn Dung Nham", "Kỵ Sĩ Bão Cát", "Hỏa Sa Vương"]
  },
  {
    id: "r4",
    name: "Vương Quốc Băng Giá",
    subtitle: "Miền đất bị đóng băng bởi long tộc",
    theme: "ice",
    bossName: "Băng Long Cổ Đại",
    stages: ["Sói Tuyết", "Cung Thủ Băng", "Kỵ Sĩ Pha Lê", "Người Khổng Lồ Băng", "Băng Long Cổ Đại"]
  },
  {
    id: "r5",
    name: "Vực Thẳm Bóng Đêm",
    subtitle: "Thành trì cuối cùng của ma giới",
    theme: "abyss",
    bossName: "Ma Đế Hắc Ám",
    stages: ["Quỷ Bóng Đêm", "Kẻ Canh Cổng", "Tu Sĩ Hắc Ám", "Đao Phủ Vực Sâu", "Ma Đế Hắc Ám"]
  }
];

export const CAMPAIGN_REGIONS = regionDefinitions.map((region, regionIndex) => ({
  ...region,
  index: regionIndex,
  stages: region.stages.map((enemyName, stageIndex) => ({
    id: `${region.id}-s${stageIndex + 1}`,
    regionId: region.id,
    regionIndex,
    stageIndex,
    number: stageIndex + 1,
    name: `Ải ${String(stageIndex + 1).padStart(2, "0")}`,
    enemyName,
    difficulty: ["Dễ", "Dễ", "Trung bình", "Khó", "Boss"][stageIndex],
    isBoss: stageIndex === 4,
    icon: stageIndex === 4 ? "👑" : ["🐺", "⚔️", "🛡️", "👹"][stageIndex]
  }))
}));

export const CAMPAIGN_STAGES = CAMPAIGN_REGIONS.flatMap((region) => region.stages);
const stageIndexById = new Map(CAMPAIGN_STAGES.map((stage, index) => [stage.id, index]));
const knownStageIds = new Set(stageIndexById.keys());

export function createDefaultCampaignProgress() {
  return { version: 1, completedStageIds: [] };
}

export function migrateSaveData(value, defaults) {
  const loaded = value && typeof value === "object" && !Array.isArray(value)
    ? { ...defaults, ...value }
    : { ...defaults };
  loaded.campaign = normalizeCampaignProgress(loaded.campaign);
  loaded.heroProgress = loaded.heroProgress && typeof loaded.heroProgress === "object" && !Array.isArray(loaded.heroProgress)
    ? loaded.heroProgress
    : {};
  if (!Array.isArray(loaded.ownedHeroes)) loaded.ownedHeroes = [...defaults.ownedHeroes];
  return loaded;
}

export function normalizeCampaignProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createDefaultCampaignProgress();
  }
  const input = Array.isArray(value.completedStageIds) ? value.completedStageIds : [];
  const validIds = new Set(input.filter((id) => typeof id === "string" && knownStageIds.has(id)));
  const completedStageIds = [];
  for (const stage of CAMPAIGN_STAGES) {
    if (!validIds.has(stage.id)) break;
    completedStageIds.push(stage.id);
  }
  return { version: 1, completedStageIds };
}

export function getStageState(stageId, campaignProgress) {
  const stageIndex = stageIndexById.get(stageId);
  if (stageIndex === undefined) return "locked";
  const progress = normalizeCampaignProgress(campaignProgress);
  if (progress.completedStageIds.includes(stageId)) return "completed";
  if (stageIndex === 0) return "available";
  const previousStageId = CAMPAIGN_STAGES[stageIndex - 1].id;
  return progress.completedStageIds.includes(previousStageId) ? "available" : "locked";
}

export function isStageStartable(stageId, campaignProgress) {
  return getStageState(stageId, campaignProgress) !== "locked";
}

export function completeStage(campaignProgress, stageId) {
  const progress = normalizeCampaignProgress(campaignProgress);
  const stage = CAMPAIGN_STAGES[stageIndexById.get(stageId)];
  if (!stage || !isStageStartable(stageId, progress)) {
    return { progress, completed: false, firstClear: false, stage: null, nextStageId: null };
  }
  const firstClear = !progress.completedStageIds.includes(stageId);
  if (firstClear) {
    progress.completedStageIds.push(stageId);
    progress.completedStageIds.sort((a, b) => stageIndexById.get(a) - stageIndexById.get(b));
  }
  const nextStage = CAMPAIGN_STAGES.find((item) => getStageState(item.id, progress) === "available");
  return {
    progress,
    completed: true,
    firstClear,
    stage,
    nextStageId: nextStage?.id ?? null
  };
}

export function getStageReward(stageId, isReplay = false) {
  const stage = CAMPAIGN_STAGES[stageIndexById.get(stageId)];
  if (!stage) return null;
  if (stage.isBoss) {
    return isReplay
      ? { gold: 70, gems: 10, heroXp: 75 }
      : { gold: 180, gems: 40, heroXp: 180 };
  }
  return isReplay
    ? { gold: 35, gems: 5, heroXp: 45 }
    : { gold: 90, gems: 15, heroXp: 100 };
}

export function getEncounterConfig(stageId) {
  const stage = CAMPAIGN_STAGES[stageIndexById.get(stageId)];
  if (!stage) return null;
  return {
    maxHp: 2200 + stage.regionIndex * 700 + stage.stageIndex * 180,
    attackPressure: 70 + stage.regionIndex * 7 + stage.stageIndex * 3
  };
}

export function getRegionProgress(regionId, campaignProgress) {
  const region = CAMPAIGN_REGIONS.find((item) => item.id === regionId);
  if (!region) return null;
  const progress = normalizeCampaignProgress(campaignProgress);
  const completed = region.stages.filter((stage) => progress.completedStageIds.includes(stage.id)).length;
  return {
    completed,
    total: region.stages.length,
    unlocked: isStageStartable(region.stages[0].id, progress),
    cleared: completed === region.stages.length
  };
}
