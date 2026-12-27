export const BACKUP_FORMAT = "legendary-great-war-save";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

const OPTIONAL_OBJECT_SECTIONS = [
  "campaign", "summoning", "quests", "tower", "heroShards", "inventory"
];

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function byteLength(value) {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(value).byteLength;
  }
  return value.length * 2;
}

function fail(error) {
  return { valid: false, error, backup: null };
}

function isNonNegativeSafeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validateOptionalSection(section, value) {
  if (!isPlainObject(value)) return false;
  if (section === "campaign") {
    return Array.isArray(value.completedStageIds) &&
      value.completedStageIds.every((id) => typeof id === "string");
  }
  if (section === "summoning") {
    return ["totalPulls", "pitySinceSss", "pitySinceUr"].every((key) => isNonNegativeSafeInteger(value[key])) &&
      Array.isArray(value.history) &&
      value.history.every((record) => isPlainObject(record));
  }
  if (section === "quests") {
    return isPlainObject(value.stats) &&
      (value.dailyProgress === undefined || isPlainObject(value.dailyProgress)) &&
      (value.dailyClaimedIds === undefined || Array.isArray(value.dailyClaimedIds)) &&
      (value.achievementClaimedIds === undefined || Array.isArray(value.achievementClaimedIds));
  }
  if (section === "tower") {
    return isNonNegativeSafeInteger(value.highestFloor) &&
      isNonNegativeSafeInteger(value.totalAttempts);
  }
  if (section === "heroShards" || section === "inventory") {
    return Object.values(value).every(isNonNegativeSafeInteger);
  }
  return true;
}

function validateSaveData(saveData) {
  if (!isPlainObject(saveData)) return "Dữ liệu người chơi trong bản sao lưu không hợp lệ.";

  const nonNegativeIntegers = ["gold", "gems", "totalWins"];
  if (!Number.isSafeInteger(saveData.level) || saveData.level < 1) {
    return "Cấp độ người chơi không hợp lệ.";
  }
  for (const field of nonNegativeIntegers) {
    if (!Number.isSafeInteger(saveData[field]) || saveData[field] < 0) {
      return `Trường ${field} trong bản sao lưu không hợp lệ.`;
    }
  }
  if (
    !Array.isArray(saveData.ownedHeroes) ||
    !saveData.ownedHeroes.every((id) => typeof id === "string" && id.length > 0)
  ) {
    return "Danh sách anh hùng sở hữu không hợp lệ.";
  }
  if (typeof saveData.selectedHero !== "string" || saveData.selectedHero.length === 0) {
    return "Anh hùng đang chọn không hợp lệ.";
  }
  if (!isPlainObject(saveData.heroProgress)) {
    return "Dữ liệu tiến trình anh hùng không hợp lệ.";
  }
  if (typeof saveData.soundEnabled !== "boolean") {
    return "Cài đặt âm thanh không hợp lệ.";
  }
  for (const section of OPTIONAL_OBJECT_SECTIONS) {
    if (Object.hasOwn(saveData, section) && !validateOptionalSection(section, saveData[section])) {
      return `Dữ liệu mục ${section} không hợp lệ hoặc bị thiếu trường bắt buộc.`;
    }
  }
  return null;
}

export function createSaveBackup(saveData, metadata = {}) {
  if (!isPlainObject(saveData)) {
    throw new TypeError("Dữ liệu người chơi cần là một đối tượng hợp lệ.");
  }
  const gameVersion = metadata.gameVersion ?? "0.14.0";
  const exportedAt = metadata.exportedAt ?? new Date().toISOString();
  return {
    format: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    gameVersion,
    exportedAt,
    saveData: JSON.parse(JSON.stringify(saveData))
  };
}

export function validateSaveBackup(value, options = {}) {
  if (!isPlainObject(value)) return fail("Tệp sao lưu không đúng định dạng đối tượng JSON.");
  if (value.format !== BACKUP_FORMAT) return fail("Đây không phải tệp sao lưu Legendary Great War đúng định dạng.");
  if (value.backupVersion !== BACKUP_VERSION) {
    return fail("Phiên bản tệp sao lưu không được hỗ trợ. Hãy dùng bản game tương thích mới hơn.");
  }
  if (typeof value.gameVersion !== "string" || value.gameVersion.length === 0) {
    return fail("Thiếu thông tin phiên bản game trong tệp sao lưu.");
  }
  if (
    typeof value.exportedAt !== "string" ||
    Number.isNaN(Date.parse(value.exportedAt))
  ) {
    return fail("Thời gian tạo bản sao lưu không hợp lệ.");
  }
  if (!Object.hasOwn(value, "saveData")) return fail("Tệp sao lưu không có dữ liệu người chơi.");

  const saveError = validateSaveData(value.saveData);
  if (saveError) return fail(saveError);

  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return fail("Không thể đọc cấu trúc tệp sao lưu.");
  }
  const maxBytes = options.maxBytes ?? MAX_BACKUP_BYTES;
  if (byteLength(serialized) > maxBytes) {
    return fail("Tệp sao lưu vượt quá giới hạn 2 MiB.");
  }

  return {
    valid: true,
    error: null,
    backup: {
      format: value.format,
      backupVersion: value.backupVersion,
      gameVersion: value.gameVersion,
      exportedAt: value.exportedAt,
      saveData: JSON.parse(JSON.stringify(value.saveData))
    }
  };
}

export function parseSaveBackupText(text, options = {}) {
  if (typeof text !== "string") return fail("Nội dung tệp sao lưu phải là văn bản JSON.");
  const maxBytes = options.maxBytes ?? MAX_BACKUP_BYTES;
  if (byteLength(text) > maxBytes) {
    return fail("Tệp sao lưu vượt quá giới hạn 2 MiB.");
  }

  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return fail("Không thể đọc tệp sao lưu: cú pháp JSON bị lỗi.");
  }
  return validateSaveBackup(value, options);
}

export function getBackupPreview(value) {
  const result = validateSaveBackup(value);
  if (!result.valid) throw new TypeError(`Sao lưu không hợp lệ: ${result.error}`);
  const { saveData, exportedAt, gameVersion } = result.backup;
  return {
    exportedAt,
    gameVersion,
    level: saveData.level,
    gold: saveData.gold,
    gems: saveData.gems,
    totalWins: saveData.totalWins,
    ownedHeroCount: new Set(saveData.ownedHeroes).size,
    sections: Object.fromEntries(
      OPTIONAL_OBJECT_SECTIONS.map((section) => [section, Object.hasOwn(saveData, section)])
    )
  };
}
