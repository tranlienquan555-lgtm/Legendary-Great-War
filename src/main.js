import { heroes, getHero } from "./heroes.js";
import { createAnimationState, transitionAnimationState, finishAnimation, isTerminalAnimationState, shouldQueueAnimationEvent } from "./animations.js";
import { CAMPAIGN_REGIONS, CAMPAIGN_STAGES, createDefaultCampaignProgress, normalizeCampaignProgress, getStageState, isStageStartable, completeStage, getStageReward, getEncounterConfig, getRegionProgress, migrateSaveData } from "./campaign.js";
import { createDefaultSummoningState, normalizeSummoningState, performSummons, SUMMON_COSTS, SUMMON_RATES, PITY_THRESHOLDS } from "./summoning.js";
import { createDefaultQuestState, normalizeQuestState, seedQuestStatsFromSave, recordQuestEvent, getDailyQuestStatus, claimDailyQuest, getAchievementStatus, claimAchievement } from "./quests.js";
import { createDefaultTowerProgress, normalizeTowerProgress, getTowerFloorConfig, getTowerFloorState, getNextTowerFloor, recordTowerAttempt, completeTowerFloor, getTowerReward } from "./tower.js";
import { normalizeSkillLevels, getSkillUpgradeCost, upgradeSkillLevel, getSkillCombatStats } from "./skillProgression.js";
import { createDefaultHeroShards, normalizeHeroShards, normalizeHeroStars, STAR_STAT_BONUS_PER_LEVEL, getStarUpgradeCost, getStarMultiplier, addHeroShards, upgradeHeroStar } from "./heroAwakening.js";
import { SHOP_ITEMS, createDefaultInventory, normalizeInventory, getInventoryCount, purchaseItem, consumeItem } from "./shop.js";
import { EVOLUTION_GOLD_COST, EVOLUTION_SHARD_COST, EVOLUTION_STAT_MULTIPLIER, getEvolutionMultiplier, evolveHero } from "./evolution.js";
import { GEAR_SLOTS, normalizeGearLevels, getGearUpgradeCost, getGearBonuses, upgradeGearLevel } from "./equipment.js";
import { rollBattleLoot, applyBattleLoot } from "./loot.js";
import { DAILY_LOGIN_REWARDS, createDefaultDailyLoginState, normalizeDailyLoginState, getDailyLoginStatus, claimDailyLoginReward } from "./dailyLogin.js";
import { createSaveBackup, parseSaveBackupText, getBackupPreview, MAX_BACKUP_BYTES } from "./saveBackup.js";

const STORAGE_KEY = "legendary-great-war-save-v1";
const SAFETY_STORAGE_KEY = "legendary-great-war-pre-import-backup-v1";
const GAME_VERSION = "0.16.0";
let pendingBackup = null;
let pendingBackupFileName = "";
function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
const defaultSave = {
  level: 1,
  gems: 350,
  gold: 2500,
  ownedHeroes: ["ignar"],
  selectedHero: "ignar",
  totalWins: 0,
  soundEnabled: true,
  heroProgress: {},
  campaign: createDefaultCampaignProgress(),
  summoning: createDefaultSummoningState(),
  quests: createDefaultQuestState(getLocalDateKey()),
  tower: createDefaultTowerProgress(),
  heroShards: createDefaultHeroShards(heroes.map((hero) => hero.id)),
  inventory: createDefaultInventory(),
  dailyLogin: createDefaultDailyLoginState()
};

const skillSets = {
  ignar: [
    { name: "Hỏa Long Trảm", icon: "🔥", cost: 25, cooldown: 3, multiplier: 1.8, kind: "damage" },
    { name: "Xung Kích Liệt Diễm", icon: "🗡️", cost: 30, cooldown: 5, multiplier: 2.2, kind: "damage" },
    { name: "Bão Lửa", icon: "🌋", cost: 45, cooldown: 8, multiplier: 2.9, kind: "damage" },
    { name: "Phượng Hoàng Nộ", icon: "🪽", cost: 70, cooldown: 12, multiplier: 4.2, kind: "damage" }
  ],
  voltar: [
    { name: "Lôi Ảnh Kích", icon: "⚡", cost: 25, cooldown: 3, multiplier: 1.9, kind: "damage" },
    { name: "Tốc Biến Điện", icon: "💨", cost: 30, cooldown: 5, multiplier: 2.1, kind: "damage" },
    { name: "Lồng Điện Từ", icon: "🔒", cost: 45, cooldown: 8, multiplier: 2.8, kind: "stun" },
    { name: "Thiên Lôi Phán Quyết", icon: "🌩️", cost: 70, cooldown: 12, multiplier: 4.3, kind: "damage" }
  ],
  frostia: [
    { name: "Băng Tinh Vũ", icon: "❄️", cost: 25, cooldown: 3, multiplier: 1.8, kind: "damage" },
    { name: "Khiên Pha Lê", icon: "💠", cost: 30, cooldown: 5, multiplier: 0.7, kind: "shield" },
    { name: "Bão Tuyết", icon: "🌨️", cost: 45, cooldown: 8, multiplier: 2.8, kind: "damage" },
    { name: "Băng Giá Tuyệt Đối", icon: "🧊", cost: 70, cooldown: 12, multiplier: 4.1, kind: "stun" }
  ],
  morthex: [
    { name: "Hắc Ám Thôn Phệ", icon: "☠️", cost: 25, cooldown: 3, multiplier: 1.7, kind: "heal" },
    { name: "Lưỡi Liềm Bóng Tối", icon: "🌑", cost: 30, cooldown: 5, multiplier: 2.2, kind: "damage" },
    { name: "Xiềng Xích Linh Hồn", icon: "⛓️", cost: 45, cooldown: 8, multiplier: 2.7, kind: "stun" },
    { name: "Vực Sâu Nuốt Chửng", icon: "🌀", cost: 70, cooldown: 12, multiplier: 4.2, kind: "damage" }
  ],
  aegiron: [
    { name: "Thần Thuẫn", icon: "🛡️", cost: 25, cooldown: 3, multiplier: 1.1, kind: "shield" },
    { name: "Khiên Chấn Địa", icon: "🔰", cost: 30, cooldown: 5, multiplier: 2.0, kind: "damage" },
    { name: "Thành Trì Bất Diệt", icon: "🏰", cost: 45, cooldown: 8, multiplier: 1.8, kind: "shield" },
    { name: "Aegis Tối Thượng", icon: "✨", cost: 70, cooldown: 12, multiplier: 3.8, kind: "stun" }
  ],
  sylvara: [
    { name: "Mạch Sống Cổ Thụ", icon: "🌿", cost: 25, cooldown: 3, multiplier: 1.5, kind: "heal" },
    { name: "Dây Leo Trói Buộc", icon: "🍃", cost: 30, cooldown: 5, multiplier: 2.0, kind: "stun" },
    { name: "Gai Rừng Trỗi Dậy", icon: "🌱", cost: 45, cooldown: 8, multiplier: 2.8, kind: "damage" },
    { name: "Linh Hồn Cổ Mộc", icon: "🌳", cost: 70, cooldown: 12, multiplier: 3.5, kind: "heal" }
  ],
  drakmor: [
    { name: "Long Trảo", icon: "🐉", cost: 25, cooldown: 3, multiplier: 1.9, kind: "damage" },
    { name: "Vảy Rồng Hộ Thể", icon: "🛡️", cost: 30, cooldown: 5, multiplier: 1.0, kind: "shield" },
    { name: "Long Tức", icon: "🔥", cost: 45, cooldown: 8, multiplier: 2.9, kind: "damage" },
    { name: "Hủy Diệt Long Tộc", icon: "☄️", cost: 70, cooldown: 12, multiplier: 4.4, kind: "damage" }
  ],
  lumiera: [
    { name: "Thánh Quang Phán Quyết", icon: "✨", cost: 25, cooldown: 3, multiplier: 1.6, kind: "heal" },
    { name: "Khiên Bình Minh", icon: "🌟", cost: 30, cooldown: 5, multiplier: 1.0, kind: "shield" },
    { name: "Mưa Sao Thanh Tẩy", icon: "☀️", cost: 45, cooldown: 8, multiplier: 2.8, kind: "damage" },
    { name: "Thiên Sứ Giáng Lâm", icon: "🪽", cost: 70, cooldown: 12, multiplier: 3.8, kind: "heal" }
  ]
};

function skillsFor(hero) {
  const baseSkills = skillSets[hero.id] ?? skillSets.ignar;
  const levels = ensureHeroProgress(hero.id).skillLevels;
  return baseSkills.map((skill, index) => getSkillCombatStats(skill, levels[index]));
}

function loadSave() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const migrated = migrateSaveData(stored ? JSON.parse(stored) : null, defaultSave);
    migrated.summoning = normalizeSummoningState(migrated.summoning);
    migrated.quests = seedQuestStatsFromSave(migrated.quests, migrated, CAMPAIGN_STAGES.filter((stage) => stage.isBoss).map((stage) => stage.id), getLocalDateKey());
    migrated.tower = normalizeTowerProgress(migrated.tower);
    migrated.heroShards = normalizeHeroShards(migrated.heroShards, heroes.map((hero) => hero.id));
    migrated.inventory = normalizeInventory(migrated.inventory);
    migrated.dailyLogin = normalizeDailyLoginState(migrated.dailyLogin);
    return migrated;
  } catch {
    const migrated = migrateSaveData(null, defaultSave);
    migrated.summoning = normalizeSummoningState(migrated.summoning);
    migrated.quests = seedQuestStatsFromSave(migrated.quests, migrated, CAMPAIGN_STAGES.filter((stage) => stage.isBoss).map((stage) => stage.id), getLocalDateKey());
    migrated.tower = normalizeTowerProgress(migrated.tower);
    migrated.heroShards = normalizeHeroShards(migrated.heroShards, heroes.map((hero) => hero.id));
    migrated.inventory = normalizeInventory(migrated.inventory);
    migrated.dailyLogin = normalizeDailyLoginState(migrated.dailyLogin);
    return migrated;
  }
}
const save = loadSave();
save.heroProgress ??= {};
if (typeof save.soundEnabled !== "boolean") save.soundEnabled = true;
let activeView = "home";
let selectedRegionId = "r1";
let selectedStageId = "r1-s1";
let selectedHeroId = save.selectedHero;
let inspectHeroId = selectedHeroId;
let battle = null;
let battleTimer = null;
let toastTimer;
let lastSummonResults = [];
let lastSummonGold = 0;

const app = document.querySelector("#app");
const ownedHeroes = () => heroes.filter((hero) => save.ownedHeroes.includes(hero.id));
const selectedHero = () => getHero(selectedHeroId);

let audioContext = null;

function ensureHeroProgress(heroId) {
  const progress = {
    level: 1, xp: 0, weapon: 0, armor: 0, rune: 0, charm: 0, boots: 0, stars: 1, evolved: false, skillLevels: [1, 1, 1, 1],
    ...(save.heroProgress[heroId] ?? {})
  };
  Object.assign(progress, normalizeGearLevels(progress));
  progress.stars = normalizeHeroStars(progress.stars);
  progress.evolved = progress.evolved === true;
  progress.skillLevels = normalizeSkillLevels(progress.skillLevels);
  save.heroProgress[heroId] = progress;
  return progress;
}

function getHeroStats(hero) {
  const progress = ensureHeroProgress(hero.id);
  const levels = Math.max(0, progress.level - 1);
  const gear = getGearBonuses(progress);
  const starMultiplier = getStarMultiplier(progress.stars);
  const evolutionMultiplier = getEvolutionMultiplier(progress.evolved);
  const totalMultiplier = starMultiplier * evolutionMultiplier;
  return {
    ...hero,
    level: progress.level,
    xp: progress.xp,
    stars: progress.stars,
    evolved: progress.evolved,
    starMultiplier,
    evolutionMultiplier,
    totalMultiplier,
    hp: Math.round((hero.hp + levels * 45 + gear.hp) * totalMultiplier),
    attack: Math.round((hero.attack + levels * 7 + gear.attack) * totalMultiplier),
    defense: Math.round((hero.defense + levels * 3 + gear.defense) * totalMultiplier),
    power: Math.round((hero.power + levels * 55 + gear.power) * totalMultiplier)
  };
}

function xpNeededForLevel(level) {
  return 100 + Math.max(0, level - 1) * 70;
}

function playSfx(type = "attack") {
  if (!save.soundEnabled) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    audioContext ??= new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const now = audioContext.currentTime;
    const presets = {
      attack: [210, 95, 0.12, "sawtooth"], hit: [125, 58, 0.18, "square"],
      skill: [360, 780, 0.28, "triangle"], guard: [170, 310, 0.16, "triangle"],
      heal: [420, 680, 0.3, "sine"], upgrade: [440, 880, 0.32, "triangle"],
      win: [520, 1040, 0.42, "sine"], summon: [300, 920, 0.38, "sine"],
      confirm: [520, 620, 0.1, "sine"]
    };
    const [startHz, endHz, duration, wave] = presets[type] ?? presets.attack;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(startHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  } catch {
    // Audio is optional; gameplay must continue if it is unavailable.
  }
}

function addBattleEffect(target, value, kind = "damage") {
  if (!battle) return;
  battle.effects ??= [];
  const x = target === "enemy" ? battle.enemyX : battle.playerX;
  battle.effects = battle.effects.filter((effect) => Date.now() - effect.createdAt < 1500);
  battle.effects.push({
    id: Date.now() + Math.random(),
    target,
    x,
    value: String(value),
    kind,
    createdAt: Date.now()
  });
  battle.effects = battle.effects.slice(-6);
}


function persist() {
  save.selectedHero = selectedHeroId;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch { /* Storage may be unavailable. */ }
}

function normalizeImportedSave(value) {
  const migrated = migrateSaveData(value, defaultSave);
  migrated.summoning = normalizeSummoningState(migrated.summoning);
  migrated.quests = seedQuestStatsFromSave(
    migrated.quests,
    migrated,
    CAMPAIGN_STAGES.filter((stage) => stage.isBoss).map((stage) => stage.id),
    getLocalDateKey()
  );
  migrated.tower = normalizeTowerProgress(migrated.tower);
  migrated.heroShards = normalizeHeroShards(migrated.heroShards, heroes.map((hero) => hero.id));
  migrated.inventory = normalizeInventory(migrated.inventory);
  if (!heroes.some((hero) => hero.id === migrated.selectedHero && migrated.ownedHeroes.includes(hero.id))) {
    migrated.selectedHero = migrated.ownedHeroes.find((id) => heroes.some((hero) => hero.id === id)) ?? "ignar";
  }
  return migrated;
}

function exportSaveBackup() {
  try {
    const backup = createSaveBackup(save, { gameVersion: GAME_VERSION, exportedAt: new Date().toISOString() });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `legendary-great-war-backup-${getLocalDateKey()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Đã tạo tệp sao lưu. Hãy lưu tệp ở nơi an toàn.");
  } catch {
    showToast("Không thể tạo bản sao lưu. Hãy kiểm tra dung lượng lưu trữ.");
  }
}

function handleBackupFile(file) {
  pendingBackup = null;
  pendingBackupFileName = "";
  if (!file) { render(); return; }
  if (file.size > MAX_BACKUP_BYTES) {
    showToast("Tệp quá lớn. Giới hạn là 2 MiB.");
    render();
    return;
  }
  file.text().then((text) => {
    const result = parseSaveBackupText(text);
    if (!result.valid) {
      showToast(result.error);
      render();
      return;
    }
    pendingBackup = result.backup;
    pendingBackupFileName = file.name;
    showToast("Đã kiểm tra tệp sao lưu. Hãy xem trước khi nhập.");
    render();
  }).catch(() => {
    showToast("Không thể đọc tệp đã chọn.");
    render();
  });
}

function writeImportedSave(backup, actionLabel) {
  const validation = parseSaveBackupText(JSON.stringify(backup));
  if (!validation.valid) {
    showToast(validation.error);
    return;
  }
  let currentRaw;
  try {
    currentRaw = localStorage.getItem(STORAGE_KEY) ?? JSON.stringify(save);
    const nextSave = normalizeImportedSave(validation.backup.saveData);
    const nextRaw = JSON.stringify(nextSave);
    localStorage.setItem(SAFETY_STORAGE_KEY, currentRaw);
    localStorage.setItem(STORAGE_KEY, nextRaw);
    showToast(actionLabel);
    window.location.reload();
  } catch {
    if (typeof currentRaw === "string") {
      try { localStorage.setItem(STORAGE_KEY, currentRaw); } catch { /* Preserve the original save whenever storage permits. */ }
    }
    showToast("Không thể ghi dữ liệu. Tiến trình hiện tại chưa được thay thế.");
  }
}

function confirmBackupImport() {
  if (!pendingBackup) return;
  const preview = getBackupPreview(pendingBackup);
  const accepted = window.confirm(
    `Nhập bản sao lưu từ ${pendingBackupFileName}?\n\n` +
    `Cấp ${preview.level} · ${preview.gold} vàng · ${preview.gems} kim cương · ${preview.ownedHeroCount} anh hùng\n\n` +
    "Thao tác này sẽ thay thế tiến trình hiện tại. Game sẽ tự lưu bản hiện tại để có thể khôi phục một bước."
  );
  if (accepted) writeImportedSave(pendingBackup, "Đang khôi phục bản sao lưu...");
}

function restoreSafetyBackup() {
  let raw;
  try { raw = localStorage.getItem(SAFETY_STORAGE_KEY); } catch {
    showToast("Không thể truy cập bộ nhớ trình duyệt.");
    return;
  }
  if (!raw) {
    showToast("Chưa có bản sao lưu an toàn trước lần nhập gần nhất.");
    return;
  }
  let value;
  try { value = JSON.parse(raw); } catch {
    showToast("Bản sao lưu an toàn bị lỗi và không thể khôi phục.");
    return;
  }
  let backup;
  try {
    backup = createSaveBackup(value, { gameVersion: GAME_VERSION, exportedAt: new Date().toISOString() });
  } catch {
    showToast("Bản sao lưu an toàn không hợp lệ.");
    return;
  }
  const validation = parseSaveBackupText(JSON.stringify(backup));
  if (!validation.valid) {
    showToast(`Không thể khôi phục: ${validation.error}`);
    return;
  }
  const preview = getBackupPreview(backup);
  if (!window.confirm(
    `Khôi phục bản trước khi nhập?\n\nCấp ${preview.level} · ${preview.gold} vàng · ${preview.gems} kim cương\n\nTiến trình hiện tại sẽ được giữ làm bản an toàn kế tiếp.`
  )) return;
  writeImportedSave(backup, "Đang khôi phục tiến trình trước đó...");
}

function trackQuestEvent(event, amount = 1) {
  save.quests = recordQuestEvent(save.quests, event, amount, getLocalDateKey());
  persist();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showToast(message) {
  let node = document.querySelector(".toast");
  if (!node) {
    node = document.createElement("div");
    node.className = "toast";
    document.body.append(node);
  }
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 2400);
}

function navButton(view, icon, label) {
  return `<button class="nav-button ${activeView === view ? "active" : ""}" data-view="${view}">
    <span class="nav-icon">${icon}</span><span>${label}</span>
  </button>`;
}

function shell(content) {
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark"><span>✦</span></div><div class="brand-name">LEGENDARY<small>GREAT WAR</small></div></div>
        <div class="nav-label">THẾ GIỚI HUYỀN THOẠI</div>
        <nav class="nav-list">
          ${navButton("home", "⌂", "Trang chủ")}
          ${navButton("heroes", "♙", "Anh hùng")}
          ${navButton("quests", "✦", "Nhiệm vụ")}
          ${navButton("tower", "♜", "Tháp")}
          ${navButton("shop", "🛒", "Cửa hàng")}
          ${navButton("daily-login", "📅", "Điểm danh")}
          ${navButton("storage", "💾", "Lưu trữ")}
          ${navButton("summon", "✧", "Triệu hồi")}
          ${navButton("equipment", "⚒", "Trang bị")}
          ${navButton("campaign", "🗺", "Chiến dịch")}
          ${navButton("arena", "⚔", "Đấu trường")}
        </nav>
        <div class="sidebar-bottom">
          <div class="account-card">
            <div class="account-row"><span>NGƯỜI PHIÊU LƯU</span><strong>Lv. ${save.level}</strong></div>
            <div class="xp-track"><div class="xp-fill"></div></div>
            <div class="account-row" style="margin-top:8px"><span>420 / 1.000 XP</span><span>42%</span></div>
          </div>
          <div class="sidebar-note">BẢN THỬ NGHIỆM<br>V 0.16.0 · OFFLINE RPG</div>
        </div>
      </aside>
      <main class="main-area">
        <header class="topbar">
          <div>
            <div class="mobile-brand">✦ LEGENDARY GREAT WAR</div>
            <div class="top-meta">THE AGE OF LEGENDS · SEASON I</div>
          </div>
          <div class="top-actions">
            <button class="sound-toggle" data-action="toggle-sound" title="Bật hoặc tắt âm thanh" aria-label="Bật hoặc tắt âm thanh">${save.soundEnabled ? "🔊" : "🔇"} <span>ÂM THANH</span></button>
            <div class="currency" title="Vàng"><span>◈</span> ${save.gold.toLocaleString("vi-VN")}</div>
            <div class="currency" title="Kim cương"><span>💎</span> ${save.gems}</div>
            <div class="profile-chip"><div class="avatar">♟</div><div><strong>Nhà thám hiểm</strong><small>Cấp độ ${save.level}</small></div></div>
          </div>
        </header>
        ${content}
      </main>
    </div>`;
}

function heroFigure(hero) {
  if (hero.asset) {
    return `<div class="hero-art-image" style="--hero-color:${hero.color}"><img src="${hero.asset}" alt="${escapeHtml(hero.name)}"></div>`;
  }
  return `<div class="hero-figure" style="--hero-color:${hero.color}">
    <div class="aura"></div><div class="cape"></div><div class="head"></div><div class="hair"></div><div class="armor"></div><div class="weapon"></div>
  </div>`;
}

function heroCardArt(hero) {
  return hero.asset
    ? `<img class="hero-card-image" src="${hero.asset}" alt="">`
    : `<span class="hero-symbol">${hero.symbol}</span>`;
}

function heroUnitArt(hero) {
  return hero.asset ? `<img src="${hero.asset}" alt="">` : hero.symbol;
}

function renderHome() {
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Chào mừng trở lại, chiến binh</div><h1>Hành trình huyền thoại</h1><p class="subheading">Số phận của vương quốc đang nằm trong tay những anh hùng.</p></div>
      <span class="tag">✦ BẢN THỬ NGHIỆM 0.16.0</span>
    </section>
    <section class="panel hero-feature">
      <div class="feature-copy">
        <div class="eyebrow">Anh hùng được chọn · ${hero.element}</div>
        <h2>${hero.name}</h2>
        <div class="tag">${hero.rarity} RARITY · ${hero.role.toUpperCase()}</div>${stats.evolved ? '<span class="hero-evolved-badge feature-evolved-badge">✦ TIẾN HÓA</span>' : ""}
        <p>${hero.description}</p>
        <div class="feature-stats">
          <div class="feature-stat"><strong>${stats.power.toLocaleString("vi-VN")}</strong><small>Lực chiến</small></div>
          <div class="feature-stat"><strong>${stats.stars} ★</strong><small>Sao</small></div>
          <div class="feature-stat"><strong>Lv. ${stats.level}</strong><small>Cấp độ</small></div>
        </div>
        <div class="btn-row"><button class="primary-btn" data-action="start-battle">⚔ VÀO CHIẾN</button><button class="secondary-btn" data-view="heroes">XEM ANH HÙNG</button></div>
      </div>
      <div class="feature-art ${stats.evolved ? "is-evolved" : ""}">${heroFigure(hero)}</div>
    </section>
    <div class="section-row"><h2>Khám phá thế giới</h2><button class="text-link" data-view="arena">ĐẾN ĐẤU TRƯỜNG ↗</button></div>
    <section class="quick-grid">
      <article class="panel quick-card campaign-quick-card" data-view="campaign" role="button" tabindex="0"><div class="quick-icon">🗺️</div><h3>Chiến dịch</h3><p>Khám phá 5 vùng đất, chinh phục 25 ải và đối đầu các Boss.</p><span class="quick-card-link">TIẾP TỤC HÀNH TRÌNH ↗</span></article>
      <article class="panel quick-card"><div class="quick-icon">🔮</div><h3>Triệu hồi</h3><p>Gọi những anh hùng huyền thoại về đội hình.</p></article>
      <article class="panel quick-card"><div class="quick-icon">🏆</div><h3>Đấu trường</h3><p>Thử sức trong trận chiến mô phỏng.</p></article>
    </section>
    <div class="section-row"><h2>Nhiệm vụ hằng ngày</h2><span class="tag">ĐANG DIỄN RA</span></div>
    <section class="content-grid">
      <div class="panel panel-pad">
        <div class="quest-list">
          <div class="quest"><div class="quest-icon">⚔️</div><div class="quest-copy"><strong>Tham gia một trận chiến</strong><small>Hoàn thành 1 trận bất kỳ</small></div><div class="quest-reward">+50 vàng</div></div>
          <div class="quest"><div class="quest-icon">♙</div><div class="quest-copy"><strong>Thăm đội hình anh hùng</strong><small>Kiểm tra thông tin một anh hùng</small></div><div class="quest-reward">+20 vàng</div></div>
          <div class="quest"><div class="quest-icon">✧</div><div class="quest-copy"><strong>Triệu hồi sức mạnh mới</strong><small>Thực hiện một lần triệu hồi</small></div><div class="quest-reward">+10 kim cương</div></div>
        </div>
      </div>
      <div class="panel panel-pad"><div class="eyebrow">Tiến trình của bạn</div><h2 style="margin-top:8px">Những chiến thắng</h2><div class="feature-stat" style="margin-top:18px"><strong>${save.totalWins}</strong><small>Trận đã thắng</small></div><p class="subheading" style="margin-top:14px">Mỗi trận chiến là một bước tiến trên con đường trở thành huyền thoại.</p></div>
    </section>`);
}

function heroCard(hero) {
  const isOwned = save.ownedHeroes.includes(hero.id);
  const stars = isOwned ? normalizeHeroStars(save.heroProgress[hero.id]?.stars ?? 1) : 0;
  const evolved = isOwned && save.heroProgress[hero.id]?.evolved === true;
  const shards = save.heroShards?.[hero.id] ?? 0;
  const starLabel = isOwned ? "★".repeat(stars) + "☆".repeat(5 - stars) : "☆☆☆☆☆";
  return `<button class="hero-card ${selectedHeroId === hero.id ? "selected" : ""} ${evolved ? "is-evolved" : ""}" data-hero="${hero.id}" style="--hero-color:${hero.color}">
    <div class="hero-card-art" style="--hero-color:${hero.color}">${heroCardArt(hero)}</div>
    <div class="hero-card-info"><strong>${hero.name}</strong><small>${hero.element} · ${hero.role}</small><span class="hero-card-stars">${starLabel}</span><span class="rarity">${hero.rarity} · ${isOwned ? "ĐÃ SỞ HỮU" : "CHƯA SỞ HỮU"}</span>${evolved ? '<span class="hero-evolved-badge">✦ ĐÃ TIẾN HÓA</span>' : ""}${isOwned ? `<small class="hero-card-shards">${shards} mảnh</small>` : ""}</div>
  </button>`;
}

function renderHeroes() {
  const hero = getHero(inspectHeroId);
  const stats = getHeroStats(hero);
  const isOwned = save.ownedHeroes.includes(hero.id);
  shell(`
    <section class="page-heading"><div><div class="eyebrow">Bộ sưu tập chiến binh</div><h1>Những anh hùng</h1><p class="subheading">Mỗi anh hùng sở hữu nguyên tố, vai trò và kỹ năng riêng.</p></div><span class="tag">${ownedHeroes().length} / 8 ĐÃ SỞ HỮU</span></section>
    <section class="content-grid">
      <div class="roster-grid">${heroes.map(heroCard).join("")}</div>
      <aside class="panel detail-panel" style="--hero-color:${hero.color}">
        <div class="detail-top"><div class="detail-emblem">${hero.symbol}</div><div><h2>${hero.name}</h2><small>${hero.title} · Lv. ${stats.level}</small><div class="hero-detail-stars">${isOwned ? "★".repeat(stats.stars) + "☆".repeat(5 - stats.stars) : "☆☆☆☆☆"}</div>${stats.evolved ? '<span class="hero-evolved-badge">✦ ĐÃ TIẾN HÓA</span>' : ""}<div class="rarity">${hero.rarity} · ${hero.element.toUpperCase()}</div></div></div>
        <p class="subheading">${hero.description}</p>
        <div class="stat-line"><strong>Sức mạnh</strong><span>${stats.power}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, stats.power / 12)}%"></div></div>
        <div class="stat-line"><strong>Sinh lực</strong><span>${stats.hp}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, stats.hp / 16)}%"></div></div>
        <div class="stat-line"><strong>Tấn công</strong><span>${stats.attack}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, stats.attack / 2.2)}%"></div></div>
        <div class="stat-line"><strong>Phòng thủ</strong><span>${stats.defense}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, stats.defense / 1.6)}%"></div></div>
        <div class="stat-line"><strong>Mảnh anh hùng</strong><span>${save.heroShards[hero.id] ?? 0}</span></div>
        <div class="skill-list"><div class="eyebrow">Kỹ năng đặc biệt</div><div class="skill-item"><strong>${hero.skill}</strong><span>✦</span></div><small class="muted">${hero.skillDescription}</small></div>
        <button class="primary-btn" style="width:100%" data-action="choose-hero" ${!isOwned ? "disabled" : ""}>${isOwned ? "CHỌN ANH HÙNG" : "CHƯA SỞ HỮU"}</button>
      </aside>
    </section>`);
}

function renderShop() {
  const cards = SHOP_ITEMS.map((item) => {
    const count = getInventoryCount(save.inventory, item.id);
    const full = count >= item.maxStack;
    const enoughGold = save.gold >= item.price;
    const disabled = full || !enoughGold;
    const buttonLabel = full ? "ĐÃ ĐẦY" : !enoughGold ? "KHÔNG ĐỦ VÀNG" : "MUA VẬT PHẨM";
    return `<article class="panel shop-item-card">
      <div class="shop-item-top"><div class="shop-item-icon">${item.icon}</div><div class="shop-item-copy"><h3>${item.name}</h3><p>${item.description}</p></div></div>
      <div class="shop-item-meta"><span>◈ ${item.price.toLocaleString("vi-VN")} vàng</span><strong>Đang có: ${count} / ${item.maxStack}</strong></div>
      <button class="primary-btn shop-buy-button" data-action="buy-item" data-item-id="${item.id}" ${disabled ? "disabled" : ""}>${buttonLabel}</button>
    </article>`;
  }).join("");

  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Thương hội huyền thoại</div><h1>Cửa hàng</h1>
      <p class="subheading">Dùng vàng kiếm được trong chiến đấu để mua vật phẩm hỗ trợ. Vật phẩm chỉ bị trừ khi hiệu ứng được sử dụng thành công.</p></div>
      <span class="tag">KHO VẬT PHẨM</span>
    </section>
    <section class="shop-wallet-row">
      <div class="panel shop-wallet"><span>◈ VÀNG</span><strong>${save.gold.toLocaleString("vi-VN")}</strong></div>
      <div class="panel shop-wallet"><span>💎 KIM CƯƠNG</span><strong>${save.gems.toLocaleString("vi-VN")}</strong></div>
    </section>
    <section class="shop-item-grid">${cards}</section>
    <section class="panel shop-tip"><strong>Hướng dẫn sử dụng</strong><p>Trong trận chiến, dùng các phím 1–4 hoặc nút vật phẩm bên dưới khu vực kỹ năng. Bình hồi phục không dùng được khi HP đầy; bình năng lượng không dùng được khi năng lượng đã đầy; thuốc tăng sức mạnh không cộng dồn.</p></section>`);
}

function buyShopItem(itemId) {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  const result = purchaseItem(save.inventory, itemId, save.gold);
  if (!result.purchased) {
    showToast(result.reason === "max-stack" ? "Bạn đã có tối đa vật phẩm này." : result.reason === "insufficient-gold" ? "Không đủ vàng để mua vật phẩm." : "Vật phẩm không hợp lệ.");
    return;
  }
  save.inventory = result.inventory;
  save.gold = result.goldRemaining;
  persist();
  playSfx("confirm");
  showToast(`Đã mua ${item.name}!`);
  render();
}

function renderSummon() {
  const state = normalizeSummoningState(save.summoning);
  const rates = [
    ["UR", SUMMON_RATES.UR, "Huyền thoại tối thượng"],
    ["SSS", SUMMON_RATES.SSS, "Huyền thoại"],
    ["SS", SUMMON_RATES.SS, "Tinh anh"],
    ["S", SUMMON_RATES.S, "Hiếm"]
  ];
  const resultCards = lastSummonResults.map((result) => {
    const hero = getHero(result.heroId);
    return `
      <article class="summon-result-card rarity-${result.rarity.toLowerCase()}">
        <div class="summon-result-art" style="--hero-color:${hero.color}">${heroCardArt(hero)}</div>
        <div class="summon-result-info">
          <span class="rarity">${result.rarity}</span>
          <strong>${escapeHtml(hero.name)}</strong>
          <small>${result.duplicate ? "BẢN TRÙNG" : "ANH HÙNG MỚI"}</small>
          ${result.goldCompensation ? `<span class="summon-compensation">+ ${result.goldCompensation.toLocaleString("vi-VN")} vàng</span>` : ""}
          ${result.shardCompensation ? `<span class="summon-shard-compensation">+ ${result.shardCompensation} mảnh anh hùng</span>` : ""}
        </div>
      </article>`;
  }).join("");
  const lastSummonShards = lastSummonResults.reduce((total, result) => total + (result.shardCompensation ?? 0), 0);
  const history = state.history.slice(-30).reverse();
  const historyRows = history.map((record) => {
    const hero = getHero(record.heroId);
    return `
      <div class="summon-history-row">
        <span class="summon-history-number">#${record.pullNumber}</span>
        <span class="summon-history-hero">${escapeHtml(hero.name)}</span>
        <span class="rarity rarity-${record.rarity.toLowerCase()}">${record.rarity}</span>
        <span class="summon-history-note">${record.duplicate ? `Trùng · +${record.goldCompensation} vàng${record.shardCompensation ? ` · +${record.shardCompensation} mảnh` : ""}` : "Mới sở hữu"}</span>
      </div>`;
  }).join("");
  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Cánh cổng định mệnh</div><h1>Triệu hồi anh hùng</h1>
      <p class="subheading">Gọi những chiến binh huyền thoại đến bên bạn. Tỷ lệ và mốc bảo hiểm luôn được công khai.</p></div>
      <span class="tag">HỆ THỐNG TRIỆU HỒI v1</span>
    </section>
    <section class="panel summon-banner summon-banner-v2">
      <div>
        <div class="eyebrow">Lời gọi từ các vì sao</div>
        <h2>Đánh thức sức mạnh huyền thoại</h2>
        <p class="subheading">Triệu hồi để mở khóa anh hùng mới. Bản trùng vẫn bù vàng và tặng mảnh riêng để thức tỉnh chính anh hùng đó.</p>
        <div class="summon-cost-actions">
          <button class="primary-btn" data-action="summon" ${save.gems < SUMMON_COSTS.single ? "disabled" : ""}>✧ 1 LẦN · ${SUMMON_COSTS.single} 💎</button>
          <button class="secondary-btn" data-action="summon-ten" ${save.gems < SUMMON_COSTS.ten ? "disabled" : ""}>✦ 10 LẦN · ${SUMMON_COSTS.ten} 💎</button>
        </div>
        <small class="summon-discount">Triệu hồi 10 lần tiết kiệm 100 kim cương và bảo đảm ít nhất một anh hùng SS trở lên.</small>
      </div>
      <div class="summon-orb" aria-hidden="true">✦</div>
    </section>
    <section class="summon-info-grid">
      <article class="panel summon-rates-panel">
        <div class="section-row"><h2>Tỷ lệ xuất hiện</h2><span class="tag">TỔNG 100%</span></div>
        <div class="summon-rate-list">
          ${rates.map(([rarity, rate, label]) => `
            <div class="summon-rate-row rarity-${rarity.toLowerCase()}">
              <strong>${rarity}</strong><span>${label}</span><b>${rate}%</b>
            </div>`).join("")}
        </div>
        <p class="summon-footnote">Tỷ lệ được tính cho từng lượt. Anh hùng trong cùng bậc hiếm có cơ hội xuất hiện như nhau.</p>
      </article>
      <article class="panel summon-pity-panel">
        <div class="section-row"><h2>Bảo hiểm triệu hồi</h2><span class="tag">TÍCH LŨY</span></div>
        <div class="pity-item">
          <div><strong>SSS trở lên</strong><span>${Math.min(state.pitySinceSss, PITY_THRESHOLDS.sss - 1)} / ${PITY_THRESHOLDS.sss - 1}</span></div>
          <div class="pity-track"><i style="width:${Math.min(100, state.pitySinceSss / (PITY_THRESHOLDS.sss - 1) * 100)}%"></i></div>
          <small>Lượt kế tiếp chắc chắn SSS nếu đã trượt 19 lần liên tiếp.</small>
        </div>
        <div class="pity-item">
          <div><strong>UR bảo đảm</strong><span>${Math.min(state.pitySinceUr, PITY_THRESHOLDS.ur - 1)} / ${PITY_THRESHOLDS.ur - 1}</span></div>
          <div class="pity-track pity-ur"><i style="width:${Math.min(100, state.pitySinceUr / (PITY_THRESHOLDS.ur - 1) * 100)}%"></i></div>
          <small>Lượt kế tiếp chắc chắn UR nếu đã trượt 79 lần liên tiếp.</small>
        </div>
        <div class="summon-total-pulls">Tổng lượt đã triệu hồi: <strong>${state.totalPulls.toLocaleString("vi-VN")}</strong></div>
      </article>
    </section>
    ${lastSummonResults.length ? `
      <section class="panel summon-results-panel">
        <div class="section-row"><div><div class="eyebrow">Cánh cổng vừa mở</div><h2>Kết quả triệu hồi</h2></div><span class="tag">${lastSummonResults.length} ANH HÙNG</span></div>
        <div class="summon-result-grid">${resultCards}</div>
        ${lastSummonGold ? `<p class="summon-gold-total">Tổng vàng bù từ bản trùng: <strong>+${lastSummonGold.toLocaleString("vi-VN")} vàng</strong></p>` : ""}
        ${lastSummonShards ? `<p class="summon-shard-total">Tổng mảnh nhận được: <strong>+${lastSummonShards.toLocaleString("vi-VN")} mảnh anh hùng</strong></p>` : ""}
      </section>` : ""}
    <section class="panel summon-history-panel">
      <div class="section-row"><div><div class="eyebrow">Dấu ấn định mệnh</div><h2>Lịch sử triệu hồi</h2></div><span class="tag">LƯU 30 LƯỢT GẦN NHẤT</span></div>
      ${historyRows || '<div class="empty-state">Bạn chưa triệu hồi anh hùng nào. Hãy mở cánh cổng đầu tiên!</div>'}
    </section>
    <div class="section-row"><h2>Bộ sưu tập hiện tại</h2><span class="tag">${ownedHeroes().length} / ${heroes.length} ANH HÙNG</span></div>
    <section class="roster-grid">${ownedHeroes().map(heroCard).join("")}</section>`);
}

function renderQuests() {
  const dateKey = getLocalDateKey();
  const previousQuestDay = save.quests?.dayKey;
  save.quests = normalizeQuestState(save.quests, dateKey);
  if (previousQuestDay !== dateKey) persist();
  const daily = getDailyQuestStatus(save.quests, dateKey);
  const ownedHeroCount = new Set(save.ownedHeroes).size;
  const achievements = getAchievementStatus(save.quests, ownedHeroCount);
  const dailyCompleted = daily.filter((quest) => quest.completed).length;
  const achievementsReady = achievements.filter((item) => item.completed && !item.claimed).length;

  const dailyCards = daily.map((quest) => {
    const percent = Math.min(100, quest.progress / quest.target * 100);
    const status = quest.claimed ? "ĐÃ NHẬN" : quest.completed ? "NHẬN THƯỞNG" : "ĐANG TIẾN HÀNH";
    return `
      <article class="quest-card ${quest.completed ? "is-complete" : ""} ${quest.claimed ? "is-claimed" : ""}">
        <div class="quest-card-heading">
          <div class="quest-icon">${quest.claimed ? "✓" : quest.completed ? "✦" : "◇"}</div>
          <div class="quest-card-copy"><h3>${quest.title}</h3><p>${quest.description}</p></div>
        </div>
        <div class="quest-progress-meta"><span>TIẾN ĐỘ</span><strong>${quest.progress} / ${quest.target}</strong></div>
        <div class="quest-progress-track"><i style="width:${percent}%"></i></div>
        <div class="quest-card-footer">
          <span class="quest-reward">◈ ${quest.reward.gold} vàng · 💎 ${quest.reward.gems}</span>
          <button class="primary-btn quest-claim-btn" data-action="claim-daily-quest" data-quest-id="${quest.id}" ${!quest.completed || quest.claimed ? "disabled" : ""}>${status}</button>
        </div>
      </article>`;
  }).join("");

  const achievementCards = achievements.map((item) => {
    const percent = Math.min(100, item.progress / item.target * 100);
    const status = item.claimed ? "ĐÃ NHẬN" : item.completed ? "NHẬN THƯỞNG" : "CHƯA ĐẠT";
    return `
      <article class="quest-card achievement-card ${item.completed ? "is-complete" : ""} ${item.claimed ? "is-claimed" : ""}">
        <div class="quest-card-heading">
          <div class="quest-icon achievement-icon">${item.claimed ? "✓" : item.completed ? "🏆" : "♛"}</div>
          <div class="quest-card-copy"><h3>${item.title}</h3><p>${item.description}</p></div>
        </div>
        <div class="quest-progress-meta"><span>TIẾN ĐỘ VĨNH VIỄN</span><strong>${item.progress.toLocaleString("vi-VN")} / ${item.target.toLocaleString("vi-VN")}</strong></div>
        <div class="quest-progress-track achievement-progress"><i style="width:${percent}%"></i></div>
        <div class="quest-card-footer">
          <span class="quest-reward">◈ ${item.reward.gold.toLocaleString("vi-VN")} vàng · 💎 ${item.reward.gems}</span>
          <button class="primary-btn quest-claim-btn" data-action="claim-achievement" data-achievement-id="${item.id}" ${!item.completed || item.claimed ? "disabled" : ""}>${status}</button>
        </div>
      </article>`;
  }).join("");

  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Thử thách mỗi ngày · Thành tựu trọn đời</div><h1>Nhiệm vụ & thành tựu</h1>
      <p class="subheading">Hoàn thành mục tiêu trong hành trình, nhận vàng và kim cương để phát triển đội hình.</p></div>
      <span class="tag">${dailyCompleted} / ${daily.length} NHIỆM VỤ ĐẠT</span>
    </section>
    <section class="quest-daily-heading">
      <div><div class="eyebrow">Mục tiêu ngắn hạn</div><h2>Nhiệm vụ hằng ngày</h2><p>Ngày ${dateKey} · Tiến độ sẽ làm mới vào ngày địa phương tiếp theo.</p></div>
      <span class="tag">${daily.filter((quest) => quest.claimed).length} / ${daily.length} ĐÃ NHẬN</span>
    </section>
    <section class="quest-grid">${dailyCards}</section>
    <section class="quest-daily-heading achievement-section-heading">
      <div><div class="eyebrow">Dấu mốc không phai</div><h2>Thành tựu</h2><p>Tiến trình được lưu vĩnh viễn và không bị đặt lại mỗi ngày.</p></div>
      <span class="tag">${achievements.filter((item) => item.claimed).length} / ${achievements.length} ĐÃ NHẬN</span>
    </section>
    ${achievementsReady ? `<p class="quest-ready-note">Bạn có ${achievementsReady} thành tựu đang chờ nhận thưởng.</p>` : ""}
    <section class="quest-grid achievement-grid">${achievementCards}</section>`);
}

function claimDailyQuestReward(questId) {
  const result = claimDailyQuest(save.quests, questId, getLocalDateKey());
  save.quests = result.state;
  if (!result.claimed) {
    persist();
    showToast("Nhiệm vụ chưa hoàn thành hoặc phần thưởng đã được nhận.");
    render();
    return;
  }
  save.gold += result.reward.gold;
  save.gems += result.reward.gems;
  persist();
  playSfx("win");
  showToast(`Nhận ${result.reward.gold} vàng và ${result.reward.gems} kim cương!`);
  render();
}

function claimAchievementReward(achievementId) {
  const ownedHeroCount = new Set(save.ownedHeroes).size;
  const result = claimAchievement(save.quests, achievementId, ownedHeroCount);
  save.quests = result.state;
  if (!result.claimed) {
    persist();
    showToast("Thành tựu chưa đạt hoặc phần thưởng đã được nhận.");
    render();
    return;
  }
  save.gold += result.reward.gold;
  save.gems += result.reward.gems;
  persist();
  playSfx("win");
  showToast(`Thành tựu hoàn thành! +${result.reward.gold} vàng · +${result.reward.gems} kim cương.`);
  render();
}

function renderEquipment() {
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  const progress = ensureHeroProgress(hero.id);
  const isOwned = save.ownedHeroes.includes(hero.id);
  const xpNeeded = xpNeededForLevel(progress.level);
  const levelGoldCost = 150 + progress.level * 100;
  const gearSlots = GEAR_SLOTS.map((slot) => {
    const bonus = getGearBonuses({ [slot.id]: progress[slot.id] });
    const bonusLabel = [
      bonus.hp ? `+${bonus.hp} HP` : "",
      bonus.attack ? `+${bonus.attack} ATK` : "",
      bonus.defense ? `+${bonus.defense} DEF` : "",
      bonus.power ? `+${bonus.power} POWER` : ""
    ].filter(Boolean).join(" · ");
    return { ...slot, bonus: bonusLabel };
  });
  const baseSkills = skillSets[hero.id] ?? skillSets.ignar;
  const skillCards = baseSkills.map((baseSkill, index) => {
    const current = getSkillCombatStats(baseSkill, progress.skillLevels[index]);
    const nextLevel = current.level < 5 ? getSkillCombatStats(baseSkill, current.level + 1) : null;
    const cost = getSkillUpgradeCost(current.level);
    const kindLabel = current.kind === "heal" ? "Hồi phục" : current.kind === "shield" ? "Phòng thủ" : current.kind === "stun" ? "Khống chế" : "Tấn công";
    const disabled = !isOwned || !nextLevel || save.gold < cost;
    const buttonLabel = !isOwned ? "CẦN SỞ HỮU ANH HÙNG" : !nextLevel ? "ĐÃ TỐI ĐA" : save.gold < cost ? `CẦN ${cost} VÀNG` : `NÂNG CẤP · ${cost} VÀNG`;
    return `<article class="panel skill-mastery-card">
      <div class="skill-mastery-head"><span class="skill-mastery-icon">${baseSkill.icon}</span><div><strong>${baseSkill.name}</strong><small>${kindLabel} · CẤP ${current.level} / 5</small></div></div>
      <div class="skill-mastery-stats">
        <div><small>HỆ SỐ</small><strong>${current.multiplier.toFixed(2)}x</strong></div>
        <div><small>HỒI CHIÊU</small><strong>${current.cooldown.toFixed(2)}s</strong></div>
        <div><small>NĂNG LƯỢNG</small><strong>${current.cost}</strong></div>
      </div>
      <div class="skill-next-level">${nextLevel ? `Cấp tiếp theo: ${nextLevel.multiplier.toFixed(2)}x · ${nextLevel.cooldown.toFixed(2)}s hồi chiêu` : "Kỹ năng đã đạt cấp tối đa."}</div>
      <button class="secondary-btn skill-upgrade-button" data-action="upgrade-skill" data-skill-index="${index}" ${disabled ? "disabled" : ""}>${buttonLabel}</button>
    </article>`;
  }).join("");
  const starCost = getStarUpgradeCost(progress.stars);
  const shardBalance = save.heroShards[hero.id] ?? 0;
  const starMultiplier = getStarMultiplier(progress.stars);
  const nextStarMultiplier = starCost ? getStarMultiplier(progress.stars + 1) : null;
  const starUpgradeDisabled = !isOwned || !starCost || shardBalance < starCost.shards || save.gold < starCost.gold;
  const starUpgradeLabel = !isOwned ? "CẦN SỞ HỮU ANH HÙNG" : !starCost ? "ĐÃ ĐẠT 5★" : shardBalance < starCost.shards ? `CẦN ${starCost.shards} MẢNH` : save.gold < starCost.gold ? `CẦN ${starCost.gold} VÀNG` : `THỨC TỈNH → ${progress.stars + 1}★`;
  const evolutionMultiplier = getEvolutionMultiplier(progress.evolved);
  const evolutionDisabled = !isOwned || progress.evolved || progress.stars < 5 || shardBalance < EVOLUTION_SHARD_COST || save.gold < EVOLUTION_GOLD_COST;
  const evolutionLabel = !isOwned ? "CẦN SỞ HỮU ANH HÙNG" : progress.evolved ? "ĐÃ TIẾN HÓA" : progress.stars < 5 ? "CẦN ĐẠT 5★" : shardBalance < EVOLUTION_SHARD_COST ? `CẦN ${EVOLUTION_SHARD_COST} MẢNH` : save.gold < EVOLUTION_GOLD_COST ? `CẦN ${EVOLUTION_GOLD_COST.toLocaleString("vi-VN")} VÀNG` : "TIẾN HÓA ANH HÙNG";
  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Rèn luyện sức mạnh</div><h1>Trang bị & nâng cấp</h1>
      <p class="subheading">Cường hóa từng anh hùng để tăng chỉ số trong mọi trận chiến.</p></div>
      <span class="tag">VÀNG: ${save.gold.toLocaleString("vi-VN")}</span>
    </section>
    <section class="panel equipment-hero">
      <div class="equipment-portrait" style="--hero-color:${hero.color}">${heroFigure(hero)}</div>
      <div class="equipment-summary">
        <div class="eyebrow">${hero.element} · ${hero.rarity}</div>
        <h2>${hero.name}</h2>
        <p class="subheading">${hero.title}</p>
        <div class="equipment-stats">
          <div><strong>${stats.power.toLocaleString("vi-VN")}</strong><small>LỰC CHIẾN</small></div>
          <div><strong>${stats.hp}</strong><small>SINH LỰC</small></div>
          <div><strong>${stats.attack}</strong><small>TẤN CÔNG</small></div>
          <div><strong>${stats.defense}</strong><small>PHÒNG THỦ</small></div>
        </div>
        <div class="xp-label"><span>CẤP ĐỘ ${progress.level} · ${progress.xp} / ${xpNeeded} EXP</span><span>${Math.min(100, progress.xp / xpNeeded * 100).toFixed(0)}%</span></div>
        <div class="xp-track"><div class="xp-fill" style="width:${Math.min(100, progress.xp / xpNeeded * 100)}%"></div></div>
        <div class="btn-row">
          <button class="primary-btn" data-action="level-up-hero" ${!isOwned || progress.level >= 50 || progress.xp < xpNeeded || save.gold < levelGoldCost ? "disabled" : ""}>⬆ THĂNG CẤP · ${levelGoldCost} VÀNG</button>
          <button class="secondary-btn" data-view="heroes">CHỌN ANH HÙNG</button>
        </div>
        ${!isOwned ? '<p class="subheading">Bạn cần sở hữu anh hùng này trước khi nâng cấp.</p>' : progress.level >= 50 ? '<p class="subheading">Anh hùng đã đạt cấp tối đa trong bản thử nghiệm.</p>' : `<p class="upgrade-hint">Cần ${xpNeeded} EXP và ${levelGoldCost} vàng để lên cấp tiếp theo.</p>`}
      </div>
    </section>
    <section class="panel awakening-panel">
      <div class="awakening-heading">
        <div><div class="eyebrow">Sức mạnh thức tỉnh</div><h2>Thức tỉnh anh hùng</h2><p class="subheading">Mỗi sao tăng 5% sinh lực, tấn công, phòng thủ và lực chiến.</p></div>
        <div class="awakening-stars">${"★".repeat(progress.stars)}${"☆".repeat(5 - progress.stars)}</div>
      </div>
      <div class="awakening-multiplier"><span>Hệ số chỉ số hiện tại</span><strong>${starMultiplier.toFixed(2)}x</strong></div>
      <div class="awakening-resources">
        <div><small>MẢNH ${hero.name.toUpperCase()}</small><strong>${shardBalance.toLocaleString("vi-VN")} / ${starCost?.shards ?? "—"}</strong></div>
        <div><small>VÀNG CẦN THIẾT</small><strong>${starCost ? starCost.gold.toLocaleString("vi-VN") : "ĐÃ TỐI ĐA"}</strong></div>
        <div><small>SAU THỨC TỈNH</small><strong>${nextStarMultiplier ? nextStarMultiplier.toFixed(2) + "x" : "5★"}</strong></div>
      </div>
      <button class="primary-btn awakening-upgrade-button" data-action="upgrade-star" ${starUpgradeDisabled ? "disabled" : ""}>${starUpgradeLabel}</button>
      ${!isOwned ? '<p class="upgrade-hint">Bạn cần sở hữu anh hùng trước khi thức tỉnh.</p>' : !starCost ? '<p class="upgrade-hint">Anh hùng đã đạt mức thức tỉnh tối đa.</p>' : '<p class="upgrade-hint">Mảnh anh hùng nhận được khi triệu hồi trùng bản sao.</p>'}
    </section>
    <section class="panel evolution-panel ${progress.evolved ? "is-evolved" : ""}">
      <div class="evolution-panel-heading">
        <div><div class="eyebrow">Bước tiến cuối cùng</div><h2>Tiến hóa anh hùng</h2><p class="subheading">Sau khi đạt 5★, anh hùng có thể tiến hóa một lần để tăng thêm 15% chỉ số (hệ số hiện tại ${evolutionMultiplier.toFixed(2)}x → ${EVOLUTION_STAT_MULTIPLIER.toFixed(2)}x).</p></div>
        <span class="tag">${progress.evolved ? "ĐÃ TIẾN HÓA" : "CHƯA TIẾN HÓA"}</span>
      </div>
      <div class="evolution-requirements">
        <div><small>YÊU CẦU SAO</small><strong>5★ ${progress.stars >= 5 ? "✓" : "—"}</strong></div>
        <div><small>MẢNH ANH HÙNG</small><strong>${shardBalance} / ${EVOLUTION_SHARD_COST}</strong></div>
        <div><small>VÀNG</small><strong>${EVOLUTION_GOLD_COST.toLocaleString("vi-VN")}</strong></div>
        <div><small>SAU TIẾN HÓA</small><strong>${EVOLUTION_STAT_MULTIPLIER.toFixed(2)}x</strong></div>
      </div>
      <button class="primary-btn evolution-upgrade-button" data-action="evolve-hero" ${evolutionDisabled ? "disabled" : ""}>${evolutionLabel}</button>
      <p class="upgrade-hint">${progress.evolved ? "Sức mạnh tiến hóa đã được áp dụng vĩnh viễn." : "Tiến hóa tiêu hao 50 mảnh riêng của anh hùng và 2.000 vàng. Không thể hoàn tác."}</p>
    </section>
    <div class="section-row"><h2>Trang bị của ${hero.name}</h2><span class="tag">MỖI MÓN TỐI ĐA +10</span></div>
    <section class="gear-grid">
      ${gearSlots.map((slot) => {
        const level = progress[slot.id];
        const cost = getGearUpgradeCost(slot.id, level);
        const maxed = cost === null;
        return `<article class="panel gear-card">
          <div class="gear-icon">${slot.icon}</div>
          <div class="gear-copy"><strong>${slot.name}</strong><small>${slot.description}</small><span class="gear-bonus">${slot.bonus}</span></div>
          <div class="gear-level">CẤP ${level} / 10</div>
          <div class="gear-track"><div style="width:${level * 10}%"></div></div>
          <button class="secondary-btn" data-action="upgrade-gear" data-slot="${slot.id}" ${!isOwned || maxed || save.gold < cost ? "disabled" : ""}>${maxed ? "ĐÃ TỐI ĐA" : `CƯỜNG HÓA · ${cost} VÀNG`}</button>
        </article>`;
      }).join("")}
    </section>
    <div class="section-row"><h2>Kỹ năng của ${hero.name}</h2><span class="tag">4 KỸ NĂNG · CẤP 1–5</span></div>
    <section class="skill-mastery-grid">${skillCards}</section>
    <div class="section-row"><h2>Tài nguyên</h2><span class="tag">KHO ĐỒ</span></div>
    <section class="inventory-grid">
      <article class="panel item-card"><div class="item-icon">💎</div><strong>Kim cương</strong><small>${save.gems} · Tài nguyên quý</small></article>
      <article class="panel item-card"><div class="item-icon">◈</div><strong>Vàng</strong><small>${save.gold.toLocaleString("vi-VN")} · Tiền tệ</small></article>
      <article class="panel item-card"><div class="item-icon">✨</div><strong>Kinh nghiệm anh hùng</strong><small>${progress.xp} EXP · ${hero.name}</small></article>
      <article class="panel item-card"><div class="item-icon">🧩</div><strong>Mảnh ${hero.name}</strong><small>${shardBalance} mảnh · Dùng để thức tỉnh</small></article>
    </section>`);
}

function awakenSelectedHero() {
  const hero = selectedHero();
  if (!save.ownedHeroes.includes(hero.id)) {
    showToast("Bạn cần sở hữu anh hùng này trước khi thức tỉnh.");
    return;
  }
  const progress = ensureHeroProgress(hero.id);
  const shards = save.heroShards[hero.id] ?? 0;
  const result = upgradeHeroStar(progress.stars, shards, save.gold);
  if (!result.upgraded) {
    if (result.reason === "insufficient-shards") showToast("Chưa đủ mảnh của anh hùng này.");
    else if (result.reason === "insufficient-gold") showToast("Không đủ vàng để thức tỉnh anh hùng.");
    else showToast("Anh hùng đã đạt 5 sao tối đa.");
    return;
  }
  progress.stars = result.stars;
  save.heroShards[hero.id] = result.shardsRemaining;
  save.gold = result.goldRemaining;
  trackQuestEvent("star_upgrade");
  playSfx("upgrade");
  showToast(`${hero.name} đã thức tỉnh lên ${result.stars} sao! Chỉ số tăng ${Math.round(STAR_STAT_BONUS_PER_LEVEL * 100)}%.`);
  render();
}

function evolveSelectedHero() {
  const hero = selectedHero();
  if (!save.ownedHeroes.includes(hero.id)) {
    showToast("Bạn cần sở hữu anh hùng này trước khi tiến hóa.");
    return;
  }
  const progress = ensureHeroProgress(hero.id);
  const shards = save.heroShards[hero.id] ?? 0;
  const result = evolveHero(progress.stars, progress.evolved, shards, save.gold);
  if (!result.evolved) {
    if (result.reason === "already-evolved") showToast("Anh hùng này đã tiến hóa rồi.");
    else if (result.reason === "requires-5-stars") showToast("Anh hùng cần đạt 5 sao trước khi tiến hóa.");
    else if (result.reason === "insufficient-shards") showToast("Chưa đủ 50 mảnh của anh hùng này.");
    else if (result.reason === "insufficient-gold") showToast("Cần 2.000 vàng để tiến hóa.");
    return;
  }
  progress.evolved = true;
  save.heroShards[hero.id] = result.shardsRemaining;
  save.gold = result.goldRemaining;
  trackQuestEvent("hero_evolution");
  playSfx("upgrade");
  showToast(`${hero.name} đã tiến hóa! Chỉ số tăng thêm 15%.`);
  render();
}

function upgradeGear(slot) {
  const hero = selectedHero();
  if (!save.ownedHeroes.includes(hero.id)) {
    showToast("Bạn chưa sở hữu anh hùng này.");
    return;
  }
  const progress = ensureHeroProgress(hero.id);
  const result = upgradeGearLevel(progress, slot, save.gold);
  if (!result.upgraded) {
    if (result.reason === "insufficient-gold") showToast("Không đủ vàng để cường hóa trang bị.");
    else if (result.reason === "max-level") showToast("Trang bị đã đạt cấp tối đa.");
    else showToast("Ô trang bị không hợp lệ.");
    return;
  }
  Object.assign(progress, result.levels);
  save.gold = result.goldRemaining;
  trackQuestEvent("gear_upgrade");
  playSfx("upgrade");
  showToast("Cường hóa thành công! Chỉ số anh hùng đã tăng.");
  render();
}

function upgradeHeroSkill(skillIndex) {
  const hero = selectedHero();
  if (!save.ownedHeroes.includes(hero.id)) {
    showToast("Bạn cần sở hữu anh hùng này trước khi nâng cấp kỹ năng.");
    return;
  }
  const progress = ensureHeroProgress(hero.id);
  const result = upgradeSkillLevel(progress.skillLevels, skillIndex, save.gold);
  if (!result.upgraded) {
    if (result.reason === "insufficient-gold") showToast("Không đủ vàng để nâng cấp kỹ năng.");
    else if (result.reason === "max-level") showToast("Kỹ năng đã đạt cấp tối đa.");
    else showToast("Kỹ năng không hợp lệ.");
    return;
  }
  progress.skillLevels = result.skillLevels;
  save.gold = result.goldRemaining;
  trackQuestEvent("skill_upgrade");
  playSfx("upgrade");
  const upgradedSkill = skillsFor(hero)[skillIndex];
  showToast(`${upgradedSkill.name} đã đạt cấp ${upgradedSkill.level}!`);
  render();
}

function levelUpHero() {
  const hero = selectedHero();
  if (!save.ownedHeroes.includes(hero.id)) {
    showToast("Bạn chưa sở hữu anh hùng này.");
    return;
  }
  const progress = ensureHeroProgress(hero.id);
  const xpNeeded = xpNeededForLevel(progress.level);
  const goldCost = 150 + progress.level * 100;
  if (progress.level >= 50) return;
  if (progress.xp < xpNeeded) {
    showToast("Chưa đủ kinh nghiệm để thăng cấp.");
    return;
  }
  if (save.gold < goldCost) {
    showToast("Không đủ vàng để thăng cấp.");
    return;
  }
  progress.xp -= xpNeeded;
  progress.level += 1;
  save.gold -= goldCost;
  persist();
  playSfx("upgrade");
  showToast(`${hero.name} đã đạt cấp ${progress.level}!`);
  render();
}


function createBattle(mode = "arena", stageId = null) {
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  const campaignMode = mode === "campaign";
  const towerMode = mode === "tower";
  const stage = campaignMode ? CAMPAIGN_STAGES.find((item) => item.id === stageId) : null;
  const towerFloor = towerMode ? getNextTowerFloor(save.tower) : null;
  const towerConfig = towerMode && towerFloor !== null ? getTowerFloorConfig(towerFloor) : null;

  if (campaignMode && (!stage || !isStageStartable(stageId, save.campaign))) {
    showToast("Ải này vẫn đang bị khóa.");
    activeView = "campaign";
    render();
    return;
  }
  if (towerMode && towerFloor === null) {
    showToast("Bạn đã chạm đến giới hạn tầng của phiên bản này.");
    activeView = "tower";
    render();
    return;
  }

  const config = campaignMode
    ? getEncounterConfig(stageId)
    : towerMode
      ? { maxHp: towerConfig.maxHp, attackPressure: towerConfig.attackPressure }
      : { maxHp: 2600, attackPressure: null };
  const region = campaignMode ? CAMPAIGN_REGIONS.find((item) => item.id === stage.regionId) : null;

  if (towerMode) {
    const attempt = recordTowerAttempt(save.tower, towerFloor);
    if (!attempt.recorded) {
      showToast("Tầng này chưa thể bắt đầu.");
      activeView = "tower";
      render();
      return;
    }
    save.tower = attempt.progress;
    persist();
  }

  clearInterval(battleTimer);
  const battleView = campaignMode ? "campaign-battle" : towerMode ? "tower-battle" : "arena";
  const enemyName = campaignMode ? stage.enemyName : towerMode ? towerConfig.name : "Quái Thú Hư Không";
  battle = {
    mode: campaignMode ? "campaign" : towerMode ? "tower" : "arena",
    campaignStageId: campaignMode ? stageId : null,
    towerFloor: towerMode ? towerFloor : null,
    encounter: {
      name: enemyName,
      icon: campaignMode ? stage.icon : towerMode ? towerConfig.icon : "👹",
      regionName: campaignMode ? region.name : towerMode ? towerConfig.regionName : "Đấu trường",
      stageName: campaignMode ? stage.name : towerMode ? towerConfig.stageName : "Thử thách tự do",
      isBoss: campaignMode ? stage.isBoss : towerMode ? towerConfig.isBoss : true,
      attackPressure: config.attackPressure
    },
    heroHp: stats.hp, maxHeroHp: stats.hp,
    enemyHp: config.maxHp, maxEnemyHp: config.maxHp,
    energy: 0, finished: false, guarding: false,
    attackBuffTurns: 0, defenseBuffTurns: 0,
    playerX: 22, enemyX: 78,
    auto: false, supportTurns: 0, supportReadyAt: 0,
    enemyStunned: 0, skillReadyAt: [0, 0, 0, 0], effects: [],
    animationState: hero.id === "ignar" ? createAnimationState() : null,
    pendingAnimationEvent: null,
    finisherAnimation: null,
    result: null,
    message: enemyName + " xuất hiện! Tiến lại gần và bắt đầu chiến đấu."
  };
  activeView = battleView;
  battleTimer = setInterval(() => {
    if (activeView === battleView && battle && battle.auto && !battle.finished) autoBattleStep();
  }, 1000);
  render();
}

function renderBattle() {
  if (!battle) {
    shell(`
      <section class="page-heading"><div><div class="eyebrow">Thử thách chiến binh</div><h1>Đấu trường</h1><p class="subheading">Chiến đấu ngang màn hình, điều khiển vị trí và tung kỹ năng đúng thời điểm.</p></div></section>
      <section class="panel panel-pad"><div class="eyebrow">Sẵn sàng chiến đấu?</div><h2 style="margin-top:9px">Cổng đấu trường đã mở</h2><p class="subheading">Chọn anh hùng của bạn, sau đó bước vào trận chiến với Quái Thú Hư Không.</p><div class="btn-row"><button class="primary-btn" data-action="start-battle">⚔ BẮT ĐẦU TRẬN ĐẤU</button><button class="secondary-btn" data-view="heroes">CHỌN ANH HÙNG</button></div></section>`);
    return;
  }
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  const heroPercent = Math.max(0, battle.heroHp / battle.maxHeroHp * 100);
  const enemyPercent = Math.max(0, battle.enemyHp / battle.maxEnemyHp * 100);
  const distance = Math.abs(battle.enemyX - battle.playerX);
  const status = battle.finished ? (battle.enemyHp <= 0 ? "CHIẾN THẮNG" : "THẤT BẠI") : battle.mode === "tower" ? (battle.encounter?.isBoss ? "TOWER BOSS" : "TOWER FLOOR") : battle.mode === "campaign" ? (battle.encounter?.isBoss ? "BOSS BATTLE" : "CAMPAIGN BATTLE") : "BOSS BATTLE";
  const lootMarkup = battle.finished && battle.enemyHp <= 0
    ? `<section class="panel loot-result"><div class="eyebrow">Chiến lợi phẩm</div><h3>Vật phẩm nhận được</h3>${battle.result?.loot?.length ? `<div class="loot-result-grid">${battle.result.loot.map((drop) => {
      const item = SHOP_ITEMS.find((entry) => entry.id === drop.itemId);
      return item ? `<div class="loot-result-item"><span>${item.icon}</span><strong>${item.name}</strong><b>×${drop.quantity}</b></div>` : "";
    }).join("")}</div>` : '<p class="subheading">Không có vật phẩm rơi trong trận này. Hãy thử sức ở trận tiếp theo!</p>'}</section>`
    : "";
  const skills = skillsFor(hero);
  const skillButtons = skills.map((skill, index) => {
    const remaining = Math.max(0, Math.ceil((battle.skillReadyAt[index] - Date.now()) / 1000));
    const disabled = battle.finished || battle.energy < skill.cost || remaining > 0;
    const timing = remaining > 0 ? `HỒI ${remaining}s` : `${skill.cost} NĂNG LƯỢNG`;
    return `<button class="battle-skill" data-action="skill" data-skill-index="${index}" ${disabled ? "disabled" : ""}>
      <span class="skill-icon">${skill.icon}</span><span class="skill-name">${escapeHtml(skill.name)} <small class="skill-level-tag">Lv.${skill.level}</small></span><small>${timing}</small>
    </button>`;
  }).join("");
  const itemButtons = SHOP_ITEMS.map((item, index) => {
    const count = getInventoryCount(save.inventory, item.id);
    const effectBlocked = item.id === "health-potion" ? battle.heroHp >= battle.maxHeroHp
      : item.id === "energy-potion" ? battle.energy >= 100
      : item.id === "attack-elixir" ? battle.attackBuffTurns > 0
      : item.id === "defense-tonic" ? battle.defenseBuffTurns > 0
      : true;
    const disabled = battle.finished || count <= 0 || effectBlocked;
    return `<button class="battle-item-button" data-action="use-item" data-item-id="${item.id}" ${disabled ? "disabled" : ""}>
      <span class="battle-item-icon">${item.icon}</span><strong>${item.name}</strong><small>x${count} · phím ${index + 1}</small>
    </button>`;
  }).join("");
  const activeBuffs = [
    battle.attackBuffTurns > 0 ? `🔥 Cường Công: ${battle.attackBuffTurns} đòn` : "",
    battle.defenseBuffTurns > 0 ? `🛡️ Hộ Thể: ${battle.defenseBuffTurns} lần` : ""
  ].filter(Boolean).join(" · ");
  const supportRemaining = Math.max(0, Math.ceil((battle.supportReadyAt - Date.now()) / 1000));
  shell(`
    <section class="page-heading"><div><div class="eyebrow">${escapeHtml(battle.encounter.regionName)} · ${escapeHtml(battle.encounter.stageName)}</div><h1>${battle.mode === "campaign" ? escapeHtml(battle.encounter.name) : battle.mode === "tower" ? "Tháp Vô Tận · " + escapeHtml(battle.encounter.stageName) : "Đấu trường sinh tử"}</h1><p class="subheading">Di chuyển, áp sát mục tiêu và kết hợp 4 kỹ năng để giành chiến thắng.</p></div><span class="tag">${status}</span></section>
    <section class="panel battle-panel">
      <div class="battle-stage battle-lane" ${hero.id === "ignar" && (["skill3", "skill4"].includes(battle.animationState) || (battle.finished && ["skill3", "skill4"].includes(battle.finisherAnimation))) ? 'data-camera-shake="true"' : ""}>
        <div class="battle-sky-label">${escapeHtml(battle.encounter.regionName)} · ${escapeHtml(battle.encounter.stageName)}</div>
        <div class="battle-unit player-unit ${stats.evolved ? "is-evolved" : ""}" ${hero.id === "ignar" ? `data-animation-state="${battle.animationState ?? "idle"}"${battle.finisherAnimation ? ` data-finisher-animation="${battle.finisherAnimation}"` : ""}` : ""} style="--unit-color:${hero.color};left:${battle.playerX}%">
          <div class="unit-name">${stats.evolved ? "✦ " : ""}${hero.name} · Lv. ${stats.level}${stats.evolved ? " · EVOLVED" : ""}</div><div class="health-track"><div class="health-fill" style="width:${heroPercent}%"></div></div>
          <div class="unit-art">${heroUnitArt(hero)}</div>${hero.id === "ignar" ? '<div class="ignar-combat-vfx" aria-hidden="true"></div>' : ""}<div class="unit-shadow"></div>
        </div>
        ${battle.supportTurns > 0 ? `<div class="support-companion" style="left:${Math.min(70, battle.playerX + 10)}%">🗡️<small>HỖ TRỢ ×${battle.supportTurns}</small></div>` : ""}
        <div class="battle-unit enemy" style="--unit-color:#b34b65;left:${battle.enemyX}%">
          <div class="unit-name">${escapeHtml(battle.encounter.name)}</div><div class="health-track"><div class="health-fill" style="width:${enemyPercent}%"></div></div>
          <div class="unit-art">${battle.encounter.icon}</div><div class="unit-shadow"></div>
        </div>
        ${(battle.effects ?? []).filter((effect) => Date.now() - effect.createdAt < 1300).map((effect) => `<div class="battle-float ${effect.kind}" style="left:${effect.x}%;top:${effect.target === "enemy" ? "105px" : "165px"}">${escapeHtml(effect.value)}</div>`).join("")}
        <div class="battle-distance">${distance <= 36 ? "ĐÃ VÀO TẦM ĐÁNH" : "KHOẢNG CÁCH: " + Math.round(distance) + "m"}</div>
      </div>
      <div class="battle-hud">
        <div class="hud-stat"><strong>HP: ${Math.max(0, battle.heroHp)} / ${battle.maxHeroHp}</strong><div class="health-track"><div class="health-fill" style="width:${heroPercent}%"></div></div><div style="margin-top:8px">NĂNG LƯỢNG: ${battle.energy} / 100</div><div class="health-track" style="margin-top:5px"><div class="energy-fill" style="width:${battle.energy}%"></div></div></div>
        <div class="battle-center">✦ ${status} ✦<small>${battle.auto ? "TỰ CHIẾN ĐANG BẬT" : "ĐIỀU KHIỂN THỦ CÔNG"}</small></div>
        <div class="hud-stat" style="text-align:right"><strong>ENEMY HP: ${Math.max(0, battle.enemyHp)} / ${battle.maxEnemyHp}</strong><div class="health-track"><div class="health-fill" style="width:${enemyPercent}%"></div></div><div style="margin-top:8px">MỤC TIÊU: ${battle.encounter.isBoss ? "HẠ GỤC BOSS" : "ĐÁNH BẠI KẺ ĐỊCH"}</div></div>
      </div>
      <div class="battle-movement">
        <button class="secondary-btn" data-action="move-left" ${battle.finished ? "disabled" : ""}>◀ LÙI LẠI</button>
        <button class="secondary-btn" data-action="move-right" ${battle.finished ? "disabled" : ""}>TIẾN LÊN ▶</button>
        <button class="primary-btn" data-action="attack" ${battle.finished ? "disabled" : ""}>⚔ ĐÁNH THƯỜNG</button>
        <button class="secondary-btn" data-action="guard" ${battle.finished ? "disabled" : ""}>🛡 PHÒNG THỦ</button>
        <button class="${battle.auto ? "auto-btn is-on" : "auto-btn"}" data-action="toggle-auto" ${battle.finished ? "disabled" : ""}>${battle.auto ? "⏸ TẮT TỰ CHIẾN" : "▶ BẬT TỰ CHIẾN"}</button>
        <button class="secondary-btn" data-action="summon-support" ${battle.finished || supportRemaining > 0 || battle.supportTurns > 0 ? "disabled" : ""}>⚔ GỌI HỖ TRỢ ${supportRemaining ? "(" + supportRemaining + "s)" : ""}</button>
      </div>
      <div class="battle-skill-grid">${skillButtons}</div>
      <section class="battle-item-section"><div class="battle-item-heading"><strong>VẬT PHẨM HỖ TRỢ</strong><span>${activeBuffs || "Sử dụng vật phẩm để xoay chuyển trận đấu"}</span></div><div class="battle-item-grid">${itemButtons}</div></section>
      <div class="pc-controls-hint" aria-label="Điều khiển bằng bàn phím máy tính">
        <strong>ĐIỀU KHIỂN PC</strong>
        <span><kbd>A</kbd> / <kbd>D</kbd> hoặc <kbd>←</kbd> <kbd>→</kbd> Di chuyển</span>
        <span><kbd>J</kbd> / <kbd>Space</kbd> Đánh</span>
        <span><kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> Kỹ năng</span>
        <span><kbd>K</kbd> Phòng thủ</span>
        <span><kbd>F</kbd> Hỗ trợ</span>
        <span><kbd>1</kbd>–<kbd>4</kbd> Vật phẩm</span>
        <span><kbd>T</kbd> Tự chiến</span>
      </div>
      <div class="battle-message" aria-live="polite">${escapeHtml(battle.message)}</div>
    </section>
    <div class="btn-row">
      <button class="secondary-btn" data-action="leave-battle">${battle.mode === "campaign" ? "VỀ BẢN ĐỒ CHIẾN DỊCH" : battle.mode === "tower" ? "VỀ THÁP VÔ TẬN" : "RỜI ĐẤU TRƯỜNG"}</button>
      ${battle.finished && battle.mode === "arena" ? '<button class="primary-btn" data-action="start-battle">ĐÁNH LẠI</button>' : ""}
      ${battle.finished && battle.mode === "campaign" ? (battle.enemyHp <= 0 && battle.result?.nextStageId ? '<button class="primary-btn" data-action="continue-campaign">TIẾP TỤC ẢI KẾ TIẾP</button>' : "") + '<button class="secondary-btn" data-action="replay-campaign">CHƠI LẠI ẢI NÀY</button>' : ""}
      ${battle.finished && battle.mode === "tower" && battle.enemyHp <= 0 && battle.result?.nextFloor ? '<button class="primary-btn" data-action="continue-tower">TIẾP TỤC TẦNG ' + battle.result.nextFloor + '</button>' : ""}
      ${battle.finished && battle.mode === "tower" && battle.enemyHp > 0 ? '<button class="primary-btn" data-action="retry-tower">THỬ LẠI TẦNG NÀY</button>' : ""}
    </div>
    ${battle.finished && battle.mode === "campaign" ? '<section class="panel campaign-result"><div class="eyebrow">' + (battle.enemyHp <= 0 ? "ẢI ĐÃ HOÀN THÀNH" : "NHIỆM VỤ CHƯA HOÀN THÀNH") + '</div><h2>' + (battle.enemyHp <= 0 ? "Chiến thắng vang dội!" : "Anh hùng đã gục ngã") + '</h2><p class="subheading">' + (battle.enemyHp <= 0 ? (battle.result?.firstClear ? "Bạn đã chinh phục ải này lần đầu tiên." : "Bạn đã hoàn thành lượt chơi lại.") : "Bạn chưa nhận được phần thưởng. Hãy thử lại khi đã sẵn sàng.") + '</p>' + (battle.enemyHp <= 0 ? '<div class="campaign-reward-row"><span>◈ +' + battle.result.reward.gold + ' vàng</span><span>💎 +' + battle.result.reward.gems + ' kim cương</span><span>✨ +' + battle.result.reward.heroXp + ' EXP anh hùng</span></div>' : "") + '</section>' : ""}
    ${battle.finished && battle.mode === "tower" ? '<section class="panel campaign-result tower-result"><div class="eyebrow">' + (battle.enemyHp <= 0 ? "TẦNG ĐÃ VƯỢT QUA" : "THỬ THÁCH CHƯA HOÀN THÀNH") + '</div><h2>' + (battle.enemyHp <= 0 ? "Bạn đã leo cao hơn!" : "Anh hùng đã gục ngã") + '</h2><p class="subheading">' + (battle.enemyHp <= 0 ? "Đã chinh phục tầng " + battle.towerFloor + ". Tầng tiếp theo đã mở khóa." : "Tiến trình tháp không thay đổi. Bạn có thể thử lại tầng " + battle.towerFloor + ".") + '</p>' + (battle.enemyHp <= 0 ? '<div class="campaign-reward-row"><span>◈ +' + battle.result.reward.gold + ' vàng</span><span>💎 +' + battle.result.reward.gems + ' kim cương</span><span>✨ +' + battle.result.reward.heroXp + ' EXP anh hùng</span></div>' : "") + '</section>' : ""}
    ${lootMarkup}
  `);
}

function renderCampaign() {
  const progress = normalizeCampaignProgress(save.campaign);
  save.campaign = progress;
  const selectedRegion = CAMPAIGN_REGIONS.find((region) => region.id === selectedRegionId) || CAMPAIGN_REGIONS[0];
  const regionProgress = getRegionProgress(selectedRegion.id, progress);
  const selectedStage = selectedRegion.stages.find((stage) => stage.id === selectedStageId) || selectedRegion.stages.find((stage) => isStageStartable(stage.id, progress)) || selectedRegion.stages[0];
  selectedStageId = selectedStage.id;
  const state = getStageState(selectedStage.id, progress);
  const reward = getStageReward(selectedStage.id, state === "completed");
  const regionCards = CAMPAIGN_REGIONS.map((region) => {
    const stats = getRegionProgress(region.id, progress);
    const active = region.id === selectedRegion.id;
    return '<button class="campaign-region ' + (active ? "is-selected" : "") + (stats.unlocked ? "" : " is-locked") + '" data-action="select-region" data-region="' + region.id + '"' + (stats.unlocked ? "" : " disabled") + '>' +
      '<span class="region-art region-' + region.theme + '">' + (stats.cleared ? "✦" : stats.unlocked ? "🗺️" : "🔒") + '</span>' +
      '<span class="region-copy"><strong>' + escapeHtml(region.name) + '</strong><small>Boss: ' + escapeHtml(region.bossName) + '</small><small>' + stats.completed + '/5 ẢI HOÀN THÀNH</small></span>' +
      '<span class="region-status">' + (stats.cleared ? "ĐÃ CHINH PHỤC" : stats.unlocked ? "ĐÃ MỞ" : "BỊ KHÓA") + '</span></button>';
  }).join("");
  const stageNodes = selectedRegion.stages.map((stage) => {
    const stageState = getStageState(stage.id, progress);
    const active = stage.id === selectedStage.id;
    const label = stageState === "completed" ? "ĐÃ XONG" : stageState === "available" ? "SẴN SÀNG" : "BỊ KHÓA";
    return '<button class="campaign-stage-node state-' + stageState + (stage.isBoss ? " is-boss" : "") + (active ? " is-selected" : "") + '" data-action="select-stage" data-stage="' + stage.id + '"' + (stageState === "locked" ? " disabled" : "") + ' aria-label="' + stage.name + ': ' + escapeHtml(stage.enemyName) + ', ' + label + '">' +
      '<span class="stage-node-icon">' + (stageState === "completed" ? "✓" : stageState === "locked" ? "🔒" : stage.icon) + '</span><strong>' + stage.name + '</strong><small>' + label + '</small></button>';
  }).join("");
  shell(
    '<section class="page-heading"><div><div class="eyebrow">Hành trình chinh phục thế giới</div><h1>Chiến dịch</h1><p class="subheading">Vượt qua 5 vùng đất, chinh phục 25 ải và đánh bại những Boss cổ đại.</p></div><span class="tag">' + progress.completedStageIds.length + ' / 25 ẢI HOÀN THÀNH</span></section>' +
    '<section class="campaign-layout"><aside class="panel campaign-regions-panel"><div class="campaign-panel-heading"><div class="eyebrow">Bản đồ thế giới</div><h2>5 vùng đất huyền thoại</h2></div><div class="campaign-region-list">' + regionCards + '</div></aside>' +
    '<div class="campaign-main-column"><section class="panel campaign-map-panel">' +
    '<div class="campaign-world-banner region-' + selectedRegion.theme + '"><div class="eyebrow">KHU VỰC ' + (selectedRegion.index + 1) + '</div><h2>' + escapeHtml(selectedRegion.name) + '</h2><p>' + escapeHtml(selectedRegion.subtitle) + '</p><span class="campaign-boss-label">👑 BOSS CUỐI: ' + escapeHtml(selectedRegion.bossName) + '</span></div>' +
    '<div class="campaign-panel-heading"><div><div class="eyebrow">Con đường thử thách</div><h2>Hành trình 5 ải</h2></div><span class="tag">' + regionProgress.completed + '/5</span></div><div class="campaign-stage-path">' + stageNodes + '</div></section>' +
    '<section class="panel campaign-stage-detail"><div class="stage-detail-art ' + (selectedStage.isBoss ? "boss-art" : "") + '">' + selectedStage.icon + '</div><div class="stage-detail-copy"><div class="eyebrow">' + selectedRegion.name + ' · ' + selectedStage.name + '</div><h2>' + escapeHtml(selectedStage.enemyName) + '</h2><p class="subheading">' + (selectedStage.isBoss ? "Trận chiến Boss quyết định số phận của cả vùng đất." : "Một cuộc chạm trán trên con đường tiến sâu vào vùng đất.") + ' Độ khó: ' + selectedStage.difficulty + '.</p>' +
    '<div class="campaign-reward-row"><span>◈ ' + reward.gold + ' vàng</span><span>💎 ' + reward.gems + ' kim cương</span><span>✨ ' + reward.heroXp + ' EXP</span></div><small class="campaign-reward-note">' + (state === "completed" ? "Phần thưởng khi chơi lại" : "Phần thưởng hoàn thành lần đầu") + '</small><button class="primary-btn campaign-start-button" data-action="start-campaign"' + (state === "locked" ? " disabled" : "") + '>' + (state === "completed" ? "⚔ CHƠI LẠI ẢI" : "⚔ BẮT ĐẦU CHIẾN ĐẤU") + '</button></div></section></div></section>'
  );
}

function renderTower() {
  const progress = normalizeTowerProgress(save.tower);
  save.tower = progress;
  const floor = getNextTowerFloor(progress);
  if (floor === null) {
    shell(`<section class="page-heading"><div><div class="eyebrow">Thử thách vô tận</div><h1>Tháp Vô Tận</h1><p class="subheading">Bạn đã chạm đến giới hạn số tầng an toàn của phiên bản này.</p></div></section>`);
    return;
  }

  const config = getTowerFloorConfig(floor);
  const reward = getTowerReward(floor);
  const nextBossFloor = (Math.floor(progress.highestFloor / 10) + 1) * 10;
  const bossProgress = (progress.highestFloor % 10) * 10;
  const previewStart = Math.max(1, floor - 4);
  const floorPreview = Array.from({ length: 5 }, (_, index) => previewStart + index).map((number) => {
    const state = getTowerFloorState(progress, number);
    const item = getTowerFloorConfig(number);
    return `
      <div class="tower-floor-chip state-${state} ${item.isBoss ? "is-boss" : ""}">
        <span>${item.isBoss ? "🐉" : state === "completed" ? "✓" : "♜"}</span>
        <strong>Tầng ${number}</strong>
        <small>${state === "completed" ? "ĐÃ VƯỢT" : state === "available" ? "HIỆN TẠI" : "SẮP MỞ"}</small>
      </div>`;
  }).join("");

  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Thử thách không có hồi kết</div><h1>Tháp Vô Tận</h1>
      <p class="subheading">Mỗi tầng là một trận chiến khó hơn. Cứ mười tầng, một Thủ Hộ Giả khổng lồ sẽ xuất hiện.</p></div>
      <span class="tag">TẦNG CAO NHẤT: ${progress.highestFloor}</span>
    </section>
    <section class="panel tower-hero-banner">
      <div class="tower-emblem" aria-hidden="true">♜</div>
      <div class="tower-banner-copy">
        <div class="eyebrow">Cổng tháp cổ đại</div>
        <h2>${config.isBoss ? "Thủ Hộ Giả đang chờ đợi" : "Thử thách tiếp theo đang chờ"}</h2>
        <p>${config.isBoss ? "Đây là tầng Boss. Hãy chuẩn bị đội hình và kỹ năng thật kỹ." : "Đánh bại Hộ Vệ để tiếp tục leo lên những tầng cao hơn."}</p>
        <div class="tower-banner-stats">
          <span>♜ ${progress.highestFloor} tầng đã vượt</span>
          <span>🐉 ${Math.floor(progress.highestFloor / 10)} Boss đã hạ</span>
          <span>⚔ ${progress.totalAttempts} lượt thử</span>
        </div>
      </div>
    </section>
    <section class="tower-main-grid">
      <article class="panel tower-current-panel">
        <div class="section-row"><h2>Tầng tiếp theo</h2><span class="tag">${config.isBoss ? "BOSS TẦNG" : "TẦNG THƯỜNG"}</span></div>
        <div class="tower-floor-number">${floor}</div>
        <h3>${config.name}</h3>
        <p class="subheading">Sinh lực kẻ địch: <strong>${config.maxHp.toLocaleString("vi-VN")} HP</strong></p>
        <p class="subheading">Áp lực tấn công: <strong>${config.attackPressure}</strong></p>
        <div class="tower-reward-preview">
          <span>Phần thưởng lần đầu</span>
          <strong>◈ ${reward.gold.toLocaleString("vi-VN")} vàng</strong>
          <strong>💎 ${reward.gems.toLocaleString("vi-VN")} kim cương</strong>
          <strong>✨ ${reward.heroXp.toLocaleString("vi-VN")} EXP anh hùng</strong>
        </div>
        <button class="primary-btn tower-start-button" data-action="start-tower">⚔ BẮT ĐẦU TẦNG ${floor}</button>
      </article>
      <article class="panel tower-milestone-panel">
        <div class="section-row"><h2>Tiến trình Boss</h2><span class="tag">MỖI 10 TẦNG</span></div>
        <div class="tower-milestone-number">${progress.highestFloor % 10} <small>/ 10</small></div>
        <div class="tower-progress-track"><i style="width:${bossProgress}%"></i></div>
        <p class="subheading">Boss kế tiếp: <strong>Tầng ${nextBossFloor}</strong></p>
        <p class="tower-milestone-note">Tầng 10, 20, 30... luôn có Boss và phần thưởng lớn hơn.</p>
        <div class="tower-floor-preview">${floorPreview}</div>
      </article>
    </section>
    <p class="tower-footnote">Tháp không giới hạn số tầng. Chỉ tầng chưa vượt cao nhất mới có thể bắt đầu; mỗi tầng chỉ nhận thưởng một lần. Nếu thất bại, bạn có thể thử lại tầng hiện tại.</p>`);
}

function renderDailyLogin() {
  const today = getLocalDateKey();
  save.dailyLogin = normalizeDailyLoginState(save.dailyLogin);
  const state = save.dailyLogin;
  const status = getDailyLoginStatus(state, today);
  const currentStreak = status.alreadyClaimed ? state.streak : status.claimedThrough;
  const rewardLabel = (reward) => [
    reward.gold ? `+${reward.gold.toLocaleString("vi-VN")} vàng` : "",
    reward.gems ? `+${reward.gems} kim cương` : ""
  ].filter(Boolean).join(" · ");
  const cards = DAILY_LOGIN_REWARDS.map((reward, index) => {
    const day = index + 1;
    const claimed = day <= status.claimedThrough;
    const next = status.canClaim && day === status.nextDay;
    const stateLabel = claimed ? "ĐÃ NHẬN" : next ? "HÔM NAY" : "CHỜ";
    return `<article class="panel login-reward-card ${claimed ? "claimed" : ""} ${next ? "next" : ""}">
      <div class="login-day-label">NGÀY ${day}</div>
      <div class="login-reward-icon">${day === 7 ? "👑" : reward.gold ? "◈" : "💎"}</div>
      <strong>${rewardLabel(reward)}</strong>
      <span class="login-reward-state">${stateLabel}</span>
    </article>`;
  }).join("");
  const message = status.alreadyClaimed
    ? "Bạn đã nhận phần thưởng hôm nay. Hãy quay lại vào ngày mai để tiếp tục chuỗi."
    : status.canClaim && status.claimedThrough > 0
      ? `Chuỗi ${status.claimedThrough} ngày vẫn được duy trì. Hôm nay là Ngày ${status.nextDay}.`
      : "Hôm nay là Ngày 1 của chu kỳ mới. Hãy điểm danh mỗi ngày để nhận đủ bảy phần thưởng.";
  const claimLabel = status.alreadyClaimed ? "ĐÃ NHẬN HÔM NAY" : status.canClaim ? `NHẬN THƯỞNG NGÀY ${status.nextDay}` : "KHÔNG THỂ ĐIỂM DANH";

  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Phần thưởng đăng nhập</div><h1>Điểm danh hằng ngày</h1>
      <p class="subheading">Nhận vàng và kim cương mỗi ngày. Bỏ lỡ một ngày sẽ bắt đầu lại từ Ngày 1.</p></div>
      <span class="tag">CHU KỲ 7 NGÀY</span>
    </section>
    <section class="login-summary-grid">
      <div class="panel login-summary"><small>CHUỖI HIỆN TẠI</small><strong>${currentStreak} / 7 ngày</strong></div>
      <div class="panel login-summary"><small>TỔNG LẦN ĐIỂM DANH</small><strong>${state.totalClaims}</strong></div>
      <div class="panel login-summary"><small>NGÀY HÔM NAY</small><strong>${status.alreadyClaimed ? "ĐÃ NHẬN" : status.canClaim ? `NGÀY ${status.nextDay}` : "KHÔNG HỢP LỆ"}</strong></div>
    </section>
    <section class="login-reward-grid">${cards}</section>
    <section class="panel login-claim-panel">
      <div><div class="eyebrow">Phần thưởng hôm nay</div><h2>${status.canClaim ? rewardLabel(status.reward) : "Đã hoàn tất điểm danh"}</h2><p class="subheading">${message}</p></div>
      <button class="primary-btn login-claim-button" data-action="claim-daily-login" ${status.canClaim ? "" : "disabled"}>${claimLabel}</button>
    </section>`);
}

function claimDailyLogin() {
  const result = claimDailyLoginReward(save.dailyLogin, getLocalDateKey());
  if (!result.claimed) {
    showToast(result.reason === "already-claimed" ? "Bạn đã điểm danh hôm nay rồi." : "Không thể xác định ngày điểm danh.");
    return;
  }
  save.dailyLogin = result.state;
  save.gold += result.reward.gold;
  save.gems += result.reward.gems;
  trackQuestEvent("daily_login_claim");
  playSfx("win");
  showToast(`Điểm danh Ngày ${result.day}! ${result.reward.gold ? "+" + result.reward.gold + " vàng " : ""}${result.reward.gems ? "+" + result.reward.gems + " kim cương" : ""}`);
  render();
}

function renderStorage() {
  let safetyAvailable = false;
  try { safetyAvailable = Boolean(localStorage.getItem(SAFETY_STORAGE_KEY)); } catch { /* Storage may be disabled. */ }
  const preview = pendingBackup ? getBackupPreview(pendingBackup) : null;
  const sectionNames = {
    campaign: "Chiến dịch", summoning: "Triệu hồi", quests: "Nhiệm vụ",
    tower: "Tháp Vô Tận", heroShards: "Mảnh anh hùng", inventory: "Túi vật phẩm"
  };
  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Bảo vệ hành trình của bạn</div><h1>Lưu trữ tiến trình</h1>
      <p class="subheading">Xuất bản sao lưu để giữ an toàn dữ liệu và chuyển tiến trình sang trình duyệt khác.</p></div>
      <span class="tag">LOCAL SAVE · v${GAME_VERSION}</span>
    </section>
    <section class="storage-warning panel">
      <strong>⚠ Lưu ý quan trọng</strong>
      <p>Bản lưu hiện tại chỉ nằm trong trình duyệt và thiết bị này. Hãy xuất tệp JSON định kỳ, đặc biệt trước khi xóa dữ liệu trình duyệt hoặc đổi thiết bị. Không chia sẻ tệp sao lưu vì tệp chứa toàn bộ tiến trình của bạn.</p>
    </section>
    <section class="storage-actions-grid">
      <article class="panel storage-action-card">
        <div class="storage-card-icon">⬇</div><h2>Xuất bản sao lưu</h2>
        <p>Tải xuống toàn bộ dữ liệu: tiền tệ, anh hùng, cấp độ, trang bị, kỹ năng, thức tỉnh, tiến hóa, vật phẩm, triệu hồi, nhiệm vụ, thành tựu, chiến dịch và Tháp.</p>
        <button class="primary-btn" data-action="export-backup">TẢI BẢN SAO LƯU JSON</button>
      </article>
      <article class="panel storage-action-card">
        <div class="storage-card-icon">⬆</div><h2>Nhập bản sao lưu</h2>
        <p>Chọn tệp JSON đã xuất từ Legendary Great War. Game sẽ kiểm tra dữ liệu và hiển thị bản xem trước trước khi thay thế tiến trình.</p>
        <label class="storage-file-label" for="backup-file">CHỌN TỆP JSON</label>
        <input class="storage-file-input" id="backup-file" type="file" accept=".json,application/json">
        <small>Giới hạn kích thước: 2 MiB.</small>
      </article>
    </section>
    ${preview ? `
      <section class="panel storage-preview">
        <div class="section-row"><div><div class="eyebrow">Tệp đã kiểm tra</div><h2>Xem trước bản sao lưu</h2></div><span class="tag">HỢP LỆ</span></div>
        <p><strong>${escapeHtml(pendingBackupFileName)}</strong> · Game v${escapeHtml(preview.gameVersion)}</p>
        <div class="storage-preview-grid">
          <div><strong>Lv. ${preview.level}</strong><small>Cấp người chơi</small></div>
          <div><strong>${preview.gold.toLocaleString("vi-VN")}</strong><small>Vàng</small></div>
          <div><strong>${preview.gems.toLocaleString("vi-VN")}</strong><small>Kim cương</small></div>
          <div><strong>${preview.ownedHeroCount}</strong><small>Anh hùng sở hữu</small></div>
          <div><strong>${preview.totalWins}</strong><small>Trận thắng</small></div>
        </div>
        <p class="storage-date">Ngày tạo: ${new Date(preview.exportedAt).toLocaleString("vi-VN")}</p>
        <div class="storage-sections">${Object.entries(sectionNames).map(([key, label]) => `<span class="${preview.sections[key] ? "present" : "missing"}">${preview.sections[key] ? "✓" : "—"} ${label}</span>`).join("")}</div>
        <div class="btn-row"><button class="primary-btn" data-action="confirm-import">NHẬP VÀ THAY THẾ TIẾN TRÌNH</button><button class="secondary-btn" data-action="clear-pending-backup">HỦY</button></div>
      </section>` : ""}
    <section class="panel storage-safety-card">
      <div><div class="eyebrow">Lớp bảo vệ bổ sung</div><h2>Bản an toàn trước lần nhập gần nhất</h2>
      <p>${safetyAvailable ? "Đã có bản lưu tự động ngay trước lần nhập gần nhất. Bạn có thể khôi phục và hoán đổi bản lưu hiện tại." : "Chưa có bản an toàn. Game sẽ tự tạo bản này trước lần nhập đầu tiên."}</p></div>
      <button class="secondary-btn" data-action="restore-safety-backup" ${safetyAvailable ? "" : "disabled"}>KHÔI PHỤC BẢN TRƯỚC ĐÓ</button>
    </section>
    <p class="storage-footnote">Bản sao lưu không được tải lên máy chủ. Hãy giữ ít nhất một bản JSON bên ngoài trình duyệt. Nhập tệp chỉ chấp nhận định dạng sao lưu của game và không chạy mã bên trong tệp.</p>
  `);
}

function renderArenaLanding() { renderBattle(); }

function render() {
  if (activeView === "home") renderHome();
  else if (activeView === "campaign") renderCampaign();
  else if (activeView === "heroes") renderHeroes();
  else if (activeView === "quests") renderQuests();
  else if (activeView === "tower") renderTower();
  else if (activeView === "shop") renderShop();
  else if (activeView === "daily-login") renderDailyLogin();
  else if (activeView === "storage") renderStorage();
  else if (activeView === "summon") renderSummon();
  else if (activeView === "equipment") renderEquipment();
  else if (activeView === "arena" || activeView === "campaign-battle" || activeView === "tower-battle") renderArenaLanding();
  else renderHome();
}

function triggerHeroAnimation(event) {
  if (!battle || selectedHeroId !== "ignar" || !battle.animationState) return;
  const current = battle.animationState;

  if (shouldQueueAnimationEvent(current, event)) {
    battle.pendingAnimationEvent = event;
    return;
  }

  const next = transitionAnimationState(current, event);
  if (next !== current) {
    battle.animationState = next;
    if (isTerminalAnimationState(next)) battle.pendingAnimationEvent = null;
  }
}

function finishHeroAnimation() {
  if (!battle || selectedHeroId !== "ignar" || !battle.animationState) return;
  const next = finishAnimation(battle.animationState, battle.pendingAnimationEvent);
  battle.pendingAnimationEvent = null;
  if (next !== battle.animationState) {
    battle.animationState = next;
    render();
  }
}

function finishBattle() {
  if (!battle || battle.finished) return;
  if (battle.enemyHp <= 0 && ["skill1", "skill2", "skill3", "skill4"].includes(battle.animationState)) {
    battle.finisherAnimation = battle.animationState;
  }
  battle.finished = true;
  triggerHeroAnimation(battle.enemyHp <= 0 ? "victory" : "death");
  battle.auto = false;
  if (battle.enemyHp <= 0) {
    const progress = ensureHeroProgress(selectedHeroId);
    save.totalWins += 1;
    trackQuestEvent("battle_win");
    if (battle.mode === "campaign") {
      const completion = completeStage(save.campaign, battle.campaignStageId);
      if (completion.completed) {
        trackQuestEvent("campaign_win");
        if (CAMPAIGN_STAGES.find((stage) => stage.id === battle.campaignStageId)?.isBoss) trackQuestEvent("campaign_boss_win");
        save.campaign = completion.progress;
        const reward = getStageReward(battle.campaignStageId, !completion.firstClear);
        save.gold += reward.gold;
        save.gems += reward.gems;
        progress.xp += reward.heroXp;
        battle.result = { reward, firstClear: completion.firstClear, nextStageId: completion.nextStageId };
        battle.message += " " + (completion.firstClear ? "Hoàn thành lần đầu!" : "Hoàn thành lượt chơi lại!") + " Nhận " + reward.gold + " vàng, " + reward.gems + " kim cương và " + reward.heroXp + " EXP anh hùng.";
      } else {
        battle.result = { reward: { gold: 0, gems: 0, heroXp: 0 }, firstClear: false, nextStageId: null };
        battle.message += " Không thể ghi nhận tiến trình của ải này.";
      }
    } else if (battle.mode === "tower") {
      const completion = completeTowerFloor(save.tower, battle.towerFloor);
      if (completion.completed) {
        save.tower = completion.progress;
        const reward = getTowerReward(battle.towerFloor);
        save.gold += reward.gold;
        save.gems += reward.gems;
        progress.xp += reward.heroXp;
        battle.result = { reward, nextFloor: completion.nextFloor, firstClear: true };
        battle.message += " Vượt tầng thành công! Nhận " + reward.gold + " vàng, " + reward.gems + " kim cương và " + reward.heroXp + " EXP anh hùng.";
      } else {
        battle.result = { reward: { gold: 0, gems: 0, heroXp: 0 }, nextFloor: null, firstClear: false };
        battle.message += " Không thể ghi nhận tiến trình tầng này.";
      }
    } else {
      trackQuestEvent("arena_win");
      progress.xp += 120;
      save.gold += 75;
      save.gems += 20;
      battle.message += " Boss đã bị đánh bại! Bạn nhận 75 vàng, 20 kim cương và 120 EXP anh hùng.";
    }
    const lootResult = applyBattleLoot(save.inventory, rollBattleLoot(battle.encounter.isBoss));
    save.inventory = lootResult.inventory;
    battle.result = { ...(battle.result ?? {}), loot: lootResult.awarded };
    if (lootResult.awarded.length) {
      const lootNames = lootResult.awarded.map((drop) => `${SHOP_ITEMS.find((item) => item.id === drop.itemId)?.name ?? drop.itemId} ×${drop.quantity}`).join(", ");
      battle.message += ` Vật phẩm rơi: ${lootNames}.`;
    } else {
      battle.message += " Không có vật phẩm rơi trong trận này.";
    }
    addBattleEffect("enemy", "BOSS DEFEATED!", "critical");
    playSfx("win");
    persist();
  } else {
    battle.result = { loot: [] };
    battle.message += " Anh hùng đã gục ngã. Hãy thử lại!";
    playSfx("hit");
  }
}

function enemyTurn() {
  if (!battle || battle.finished) return;
  if (battle.enemyStunned > 0) {
    battle.enemyStunned -= 1;
    battle.message += " Boss bị choáng và bỏ lỡ lượt phản công!";
    return;
  }
  const distance = Math.abs(battle.enemyX - battle.playerX);
  if (distance > 38) {
    battle.enemyX = Math.max(battle.playerX + 18, battle.enemyX - 5);
    battle.message += " Boss đang áp sát!";
    return;
  }
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  const incoming = Math.max(22, (battle.encounter.attackPressure ?? 82) - Math.floor(stats.defense * 0.22));
  const guardedDamage = battle.guarding ? Math.floor(incoming * 0.3) : incoming;
  const damage = battle.defenseBuffTurns > 0 ? Math.floor(guardedDamage * 0.65) : guardedDamage;
  if (battle.defenseBuffTurns > 0) battle.defenseBuffTurns -= 1;
  const previousHeroHp = battle.heroHp;
  battle.heroHp = Math.max(0, battle.heroHp - damage);
  if (battle.heroHp < previousHeroHp) triggerHeroAnimation("hurt");
  battle.guarding = false;
  addBattleEffect("player", `-${damage}`, "hurt");
  playSfx("hit");
  battle.message += ` Boss phản công, gây ${damage} sát thương!`;
  if (battle.heroHp <= 0) finishBattle();
}

function applySupportDamage() {
  if (!battle || battle.supportTurns <= 0) return 0;
  battle.supportTurns -= 1;
  return 55;
}

function basicAttack() {
  const hero = selectedHero();
  const stats = getHeroStats(hero);
  const critical = Math.random() < 0.12;
  const buffedAttack = battle.attackBuffTurns > 0 ? Math.round(stats.attack * 1.25) : stats.attack;
  if (battle.attackBuffTurns > 0) battle.attackBuffTurns -= 1;
  const baseDamage = buffedAttack + Math.floor(Math.random() * 35) + 35 + applySupportDamage();
  const damage = critical ? Math.round(baseDamage * 1.65) : baseDamage;
  battle.enemyHp = Math.max(0, battle.enemyHp - damage);
  battle.energy = Math.min(100, battle.energy + 25);
  addBattleEffect("enemy", critical ? `CRIT -${damage}` : `-${damage}`, critical ? "critical" : "damage");
  playSfx("attack");
  battle.message = `${hero.name} đánh thường, gây ${damage} sát thương${critical ? " chí mạng" : ""}. +25 năng lượng.`;
}

function useSkill(index) {
  const hero = selectedHero();
  const skill = skillsFor(hero)[index];
  if (!skill) return false;
  const remaining = battle.skillReadyAt[index] - Date.now();
  if (battle.energy < skill.cost || remaining > 0) {
    battle.message = "Chưa đủ năng lượng hoặc kỹ năng đang hồi chiêu.";
    return false;
  }
  battle.energy -= skill.cost;
  battle.skillReadyAt[index] = Date.now() + skill.cooldown * 1000;
  trackQuestEvent("skill_used");
  const stats = getHeroStats(hero);
  const buffedAttack = battle.attackBuffTurns > 0 ? Math.round(stats.attack * 1.25) : stats.attack;
  if (battle.attackBuffTurns > 0) battle.attackBuffTurns -= 1;
  const power = Math.round(buffedAttack * skill.multiplier + 65);
  playSfx(skill.kind === "heal" ? "heal" : "skill");
  if (skill.kind === "heal") {
    const healing = Math.min(battle.maxHeroHp - battle.heroHp, Math.round(stats.hp * 0.22 + power * 0.25));
    const damage = Math.round(power * 0.55);
    battle.heroHp += healing;
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    addBattleEffect("enemy", `-${damage}`, "damage");
    addBattleEffect("player", `+${healing}`, "heal");
    battle.message = `${skill.name}! Gây ${damage} sát thương và hồi ${healing} HP.`;
  } else if (skill.kind === "shield") {
    battle.guarding = true;
    const damage = Math.round(power * 0.55);
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    addBattleEffect("enemy", `-${damage}`, "damage");
    addBattleEffect("player", "KHIÊN!", "shield");
    playSfx("guard");
    battle.message = `${skill.name}! Tạo khiên giảm sát thương đòn Boss kế tiếp.`;
  } else {
    battle.enemyHp = Math.max(0, battle.enemyHp - power);
    addBattleEffect("enemy", `-${power}`, skill.kind === "stun" ? "critical" : "damage");
    battle.message = `${skill.name}! Gây ${power} sát thương!`;
    if (skill.kind === "stun") {
      battle.enemyStunned = 1;
      battle.message += " Boss bị choáng!";
    }
  }
  return true;
}

function playerAction(type, skillIndex = -1) {
  if (!battle || battle.finished) return;
  const distance = Math.abs(battle.enemyX - battle.playerX);
  if (type === "move-left") {
    battle.playerX = Math.max(12, battle.playerX - 8);
    battle.message = "Bạn đã lùi lại để tạo khoảng cách.";
  } else if (type === "move-right") {
    battle.playerX = Math.min(battle.enemyX - 18, battle.playerX + 8);
    battle.message = "Anh hùng tiến lên phía trước!";
  } else if (type === "guard") {
    battle.guarding = true;
    triggerHeroAnimation("guard");
    addBattleEffect("player", "PHÒNG THỦ", "shield");
    playSfx("guard");
    battle.message = "Anh hùng dựng thế phòng thủ.";
  } else if (type === "summon-support") {
    if (battle.supportReadyAt > Date.now() || battle.supportTurns > 0) return;
    battle.supportTurns = 4;
    battle.supportReadyAt = Date.now() + 15000;
    trackQuestEvent("support_used");
    addBattleEffect("player", "HỖ TRỢ!", "heal");
    playSfx("confirm");
    battle.message = "Đồng minh xuất hiện! 4 đòn đánh tiếp theo được tăng sát thương.";
  } else if (type === "attack") {
    if (distance > 38) {
      battle.message = "Boss còn quá xa. Hãy tiến lại gần trước khi tấn công!";
      battle.playerX = Math.min(battle.enemyX - 18, battle.playerX + 5);
    } else {
      basicAttack();
      triggerHeroAnimation("basicAttack");
    }
  } else if (type === "skill") {
    if (distance > 45) {
      battle.message = "Mục tiêu còn quá xa. Hãy tiến lại gần để tung kỹ năng!";
      battle.playerX = Math.min(battle.enemyX - 18, battle.playerX + 5);
    } else if (useSkill(skillIndex)) {
      triggerHeroAnimation(`skill${skillIndex + 1}`);
    }
  }
  if (battle.enemyHp <= 0) {
    finishBattle();
  } else {
    enemyTurn();
  }
  render();
}

function useBattleItem(itemId) {
  if (!battle || battle.finished || !["arena", "campaign-battle", "tower-battle"].includes(activeView)) return false;
  if (getInventoryCount(save.inventory, itemId) <= 0) {
    showToast("Bạn không còn vật phẩm này.");
    return false;
  }

  let applyEffect = null;
  let sound = "confirm";
  let message = "";
  if (itemId === "health-potion") {
    const missingHp = battle.maxHeroHp - battle.heroHp;
    if (missingHp <= 0) {
      showToast("HP của anh hùng đang đầy.");
      return false;
    }
    const healing = Math.min(missingHp, Math.max(1, Math.round(battle.maxHeroHp * 0.35)));
    applyEffect = () => {
      battle.heroHp += healing;
      addBattleEffect("player", `+${healing} HP`, "heal");
    };
    sound = "heal";
    message = `Dùng Bình Hồi Phục, hồi ${healing} HP.`;
  } else if (itemId === "energy-potion") {
    if (battle.energy >= 100) {
      showToast("Năng lượng đã đầy.");
      return false;
    }
    const restored = Math.min(40, 100 - battle.energy);
    applyEffect = () => {
      battle.energy += restored;
      addBattleEffect("player", `+${restored} EN`, "heal");
    };
    sound = "skill";
    message = `Dùng Bình Năng Lượng, hồi ${restored} năng lượng.`;
  } else if (itemId === "attack-elixir") {
    if (battle.attackBuffTurns > 0) {
      showToast("Hiệu ứng Cường Công vẫn còn.");
      return false;
    }
    applyEffect = () => {
      battle.attackBuffTurns = 3;
      addBattleEffect("player", "CƯỜNG CÔNG!", "critical");
    };
    sound = "upgrade";
    message = "Dùng Thuốc Cường Công! 3 đòn đánh/kỹ năng tiếp theo tăng 25% sức mạnh.";
  } else if (itemId === "defense-tonic") {
    if (battle.defenseBuffTurns > 0) {
      showToast("Hiệu ứng Hộ Thể vẫn còn.");
      return false;
    }
    applyEffect = () => {
      battle.defenseBuffTurns = 3;
      addBattleEffect("player", "HỘ THỂ!", "shield");
    };
    sound = "guard";
    message = "Dùng Thuốc Hộ Thể! 3 lần trúng đòn tiếp theo giảm 35% sát thương.";
  } else {
    showToast("Vật phẩm không hợp lệ.");
    return false;
  }

  const result = consumeItem(save.inventory, itemId);
  if (!result.consumed) {
    showToast("Không thể sử dụng vật phẩm này.");
    return false;
  }
  save.inventory = result.inventory;
  applyEffect();
  battle.message = message;
  trackQuestEvent("item_use");
  playSfx(sound);
  enemyTurn();
  render();
  return true;
}

function autoBattleStep() {
  if (!battle || battle.finished || !battle.auto) return;
  const hero = selectedHero();
  const distance = Math.abs(battle.enemyX - battle.playerX);
  if (distance > 38) {
    battle.playerX = Math.min(battle.enemyX - 18, battle.playerX + 5);
    battle.message = `${hero.name} tự động tiến đến mục tiêu.`;
  } else {
    const skills = skillsFor(hero);
    let chosenSkill = -1;
    for (let index = skills.length - 1; index >= 0; index -= 1) {
      if (battle.energy >= skills[index].cost && battle.skillReadyAt[index] <= Date.now()) {
        chosenSkill = index;
        break;
      }
    }
    if (chosenSkill >= 0) {
      if (useSkill(chosenSkill)) triggerHeroAnimation(`skill${chosenSkill + 1}`);
    } else {
      basicAttack();
      triggerHeroAnimation("basicAttack");
    }
  }
  if (battle.enemyHp <= 0) finishBattle();
  else enemyTurn();
  render();
}

function summonHeroes(count = 1) {
  const cost = count === 10 ? SUMMON_COSTS.ten : SUMMON_COSTS.single;
  if (save.gems < cost) {
    showToast("Bạn không đủ kim cương cho lượt triệu hồi này.");
    return;
  }

  const outcome = performSummons(save.summoning, heroes, save.ownedHeroes, count);
  save.gems -= cost;
  save.ownedHeroes.push(...outcome.newlyOwnedHeroIds);
  save.gold += outcome.duplicateGold;
  const heroIds = heroes.map((hero) => hero.id);
  for (const result of outcome.results) {
    if (result.duplicate) save.heroShards = addHeroShards(save.heroShards, result.heroId, result.rarity, heroIds);
  }
  save.summoning = outcome.state;
  lastSummonResults = outcome.results;
  lastSummonGold = outcome.duplicateGold;
  trackQuestEvent("summon_pull", count);

  playSfx("summon");
  render();
  const newCount = outcome.newlyOwnedHeroIds.length;
  const duplicateCount = outcome.results.length - newCount;
  showToast(`Đã triệu hồi ${count} anh hùng · ${newCount} mới · ${duplicateCount} bản trùng.`);
}

function toggleSound() {
  save.soundEnabled = !save.soundEnabled;
  persist();
  render();
  if (save.soundEnabled) playSfx("confirm");
}

function toggleAutoBattle() {
  if (!battle || battle.finished) return;
  battle.auto = !battle.auto;
  battle.message = battle.auto ? "Đã bật chế độ tự chiến." : "Đã tắt chế độ tự chiến.";
  render();
}

function handleBattleKeyboard(event) {
  if (!["arena", "campaign-battle", "tower-battle"].includes(activeView) || !battle || battle.finished) return;
  const target = event.target;
  if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;

  const key = event.key.toLowerCase();
  const movementKeys = ["a", "d", "arrowleft", "arrowright"];
  if (event.repeat && !movementKeys.includes(key)) return;

  const itemKeys = { "1": "health-potion", "2": "energy-potion", "3": "attack-elixir", "4": "defense-tonic" };
  if (Object.prototype.hasOwnProperty.call(itemKeys, key)) {
    event.preventDefault();
    useBattleItem(itemKeys[key]);
    return;
  }

  const skillKeys = { q: 0, w: 1, e: 2, r: 3 };
  if (Object.prototype.hasOwnProperty.call(skillKeys, key)) {
    event.preventDefault();
    playerAction("skill", skillKeys[key]);
    return;
  }

  const actions = {
    a: "move-left",
    arrowleft: "move-left",
    d: "move-right",
    arrowright: "move-right",
    j: "attack",
    " ": "attack",
    spacebar: "attack",
    k: "guard",
    f: "summon-support"
  };
  if (key === "t") {
    event.preventDefault();
    toggleAutoBattle();
    return;
  }
  const action = actions[key];
  if (!action) return;
  if (key === " " || key === "spacebar" || key.startsWith("arrow")) event.preventDefault();
  playerAction(action);
}

document.addEventListener("keydown", handleBattleKeyboard);

app.addEventListener("animationend", (event) => {
  if (!event.target.matches(".player-unit[data-animation-state] .unit-art")) return;
  finishHeroAnimation();
});

app.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches(".campaign-quick-card")) {
    event.preventDefault();
    activeView = "campaign";
    render();
  }
});

app.addEventListener("click", (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    activeView = viewButton.dataset.view;
    if (!["arena", "campaign-battle", "tower-battle"].includes(activeView)) { battle = null; clearInterval(battleTimer); }
    render();
    return;
  }
  const heroButton = event.target.closest("[data-hero]");
  if (heroButton) {
    inspectHeroId = heroButton.dataset.hero;
    render();
    return;
  }
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === "start-battle") createBattle("arena");
  else if (action === "select-region") { selectedRegionId = actionButton.dataset.region; const region = CAMPAIGN_REGIONS.find((item) => item.id === selectedRegionId); selectedStageId = region?.stages.find((stage) => getStageState(stage.id, save.campaign) === "available")?.id ?? region?.stages.find((stage) => getStageState(stage.id, save.campaign) === "completed")?.id ?? null; render(); }
  else if (action === "select-stage") { selectedStageId = actionButton.dataset.stage; render(); }
  else if (action === "start-campaign") createBattle("campaign", selectedStageId);
  else if (action === "start-tower" || action === "continue-tower" || action === "retry-tower") createBattle("tower");
  else if (action === "continue-campaign") { selectedStageId = battle?.result?.nextStageId ?? selectedStageId; selectedRegionId = CAMPAIGN_STAGES.find((stage) => stage.id === selectedStageId)?.regionId ?? selectedRegionId; createBattle("campaign", selectedStageId); }
  else if (action === "replay-campaign") createBattle("campaign", battle?.campaignStageId ?? selectedStageId);
  else if (action === "attack" || action === "guard" || action === "move-left" || action === "move-right" || action === "summon-support") playerAction(action);
  else if (action === "skill") playerAction("skill", Number(actionButton.dataset.skillIndex));
  else if (action === "toggle-auto") toggleAutoBattle();
  else if (action === "summon") summonHeroes(1);
  else if (action === "summon-ten") summonHeroes(10);
  else if (action === "claim-daily-quest") claimDailyQuestReward(actionButton.dataset.questId);
  else if (action === "claim-achievement") claimAchievementReward(actionButton.dataset.achievementId);
  else if (action === "toggle-sound") toggleSound();
  else if (action === "export-backup") exportSaveBackup();
  else if (action === "confirm-import") confirmBackupImport();
  else if (action === "restore-safety-backup") restoreSafetyBackup();
  else if (action === "clear-pending-backup") { pendingBackup = null; pendingBackupFileName = ""; render(); }
  else if (action === "upgrade-gear") upgradeGear(actionButton.dataset.slot);
  else if (action === "upgrade-skill") upgradeHeroSkill(Number(actionButton.dataset.skillIndex));
  else if (action === "upgrade-star") awakenSelectedHero();
  else if (action === "evolve-hero") evolveSelectedHero();
  else if (action === "level-up-hero") levelUpHero();
  else if (action === "buy-item") buyShopItem(actionButton.dataset.itemId);
  else if (action === "use-item") useBattleItem(actionButton.dataset.itemId);
  else if (action === "claim-daily-login") claimDailyLogin();
  else if (action === "choose-hero") {
    if (save.ownedHeroes.includes(inspectHeroId)) {
      selectedHeroId = inspectHeroId;
      persist();
      showToast(`${selectedHero().name} đã được chọn!`);
      render();
    }
  } else if (action === "leave-battle") {
    const leavingCampaign = battle?.mode === "campaign";
    const leavingTower = battle?.mode === "tower";
    if (leavingCampaign) {
      selectedStageId = battle.campaignStageId;
      selectedRegionId = CAMPAIGN_STAGES.find((stage) => stage.id === selectedStageId)?.regionId ?? selectedRegionId;
    }
    clearInterval(battleTimer);
    battle = null;
    activeView = leavingCampaign ? "campaign" : leavingTower ? "tower" : "home";
    render();
  }
});

app.addEventListener("change", (event) => {
  if (event.target?.id === "backup-file") {
    handleBackupFile(event.target.files?.[0] ?? null);
    event.target.value = "";
  }
});

render();
