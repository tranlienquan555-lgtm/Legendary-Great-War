import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_BACKUP_BYTES,
  createSaveBackup,
  validateSaveBackup,
  parseSaveBackupText,
  getBackupPreview
} from "../src/saveBackup.js";

const sampleSave = () => ({
  level: 12,
  gold: 3456,
  gems: 789,
  ownedHeroes: ["ignar", "voltar"],
  selectedHero: "voltar",
  totalWins: 42,
  soundEnabled: false,
  heroProgress: {
    ignar: { level: 20, xp: 30, weapon: 2, armor: 1, rune: 3, stars: 4, skillLevels: [2, 3, 4, 5] }
  },
  campaign: { version: 1, completedStageIds: ["r1-s1"] },
  summoning: { version: 1, totalPulls: 20, pitySinceSss: 2, pitySinceUr: 5, history: [] },
  quests: { version: 1, stats: {} },
  tower: { version: 1, highestFloor: 10, totalAttempts: 12 },
  heroShards: { ignar: 20 },
  inventory: { potion: 3 },
  futureFeature: { unlocked: true }
});

const metadata = {
  gameVersion: "0.13.0",
  exportedAt: "2026-12-27T12:00:00.000Z"
};

test("backup envelope has a stable format and preserves the complete save", () => {
  const save = sampleSave();
  const backup = createSaveBackup(save, metadata);
  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.backupVersion, BACKUP_VERSION);
  assert.equal(backup.gameVersion, metadata.gameVersion);
  assert.equal(backup.exportedAt, metadata.exportedAt);
  assert.deepEqual(backup.saveData, save);
  assert.notEqual(backup.saveData, save);
});

test("backup creation does not mutate the player save", () => {
  const save = sampleSave();
  const before = structuredClone(save);
  createSaveBackup(save, metadata);
  assert.deepEqual(save, before);
});

test("valid backup parses and round-trips the full save payload", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const parsed = parseSaveBackupText(JSON.stringify(backup));
  assert.equal(parsed.valid, true);
  assert.deepEqual(parsed.backup.saveData, backup.saveData);
});

test("validation preserves unknown future save fields", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const result = validateSaveBackup(backup);
  assert.equal(result.valid, true);
  assert.deepEqual(result.backup.saveData.futureFeature, { unlocked: true });
});

test("legacy backup without newer optional sections remains valid for migration", () => {
  const legacy = {
    level: 3, gold: 400, gems: 50, ownedHeroes: ["ignar"],
    selectedHero: "ignar", totalWins: 2, soundEnabled: true, heroProgress: {}
  };
  const backup = createSaveBackup(legacy, metadata);
  assert.equal(validateSaveBackup(backup).valid, true);
});

test("malformed JSON is rejected with a useful error", () => {
  const result = parseSaveBackupText("{broken");
  assert.equal(result.valid, false);
  assert.match(result.error, /JSON/i);
});

test("null, arrays, and non-object roots are rejected", () => {
  for (const value of [null, [], "backup", 42]) {
    assert.equal(validateSaveBackup(value).valid, false);
  }
});

test("wrong backup format and unsupported versions are rejected", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  assert.match(validateSaveBackup({ ...backup, format: "other" }).error, /định dạng/i);
  assert.match(validateSaveBackup({ ...backup, backupVersion: BACKUP_VERSION + 1 }).error, /phiên bản/i);
  assert.match(validateSaveBackup({ ...backup, backupVersion: 0 }).error, /phiên bản/i);
});

test("invalid export timestamp or missing save payload is rejected", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  assert.match(validateSaveBackup({ ...backup, exportedAt: "not-a-date" }).error, /thời gian/i);
  assert.match(validateSaveBackup({ ...backup, saveData: undefined }).error, /dữ liệu/i);
});

test("invalid core save fields are rejected rather than silently reset", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const invalidCases = [
    { level: 0 }, { gold: -1 }, { gems: 1.5 }, { totalWins: "42" },
    { ownedHeroes: "ignar" }, { selectedHero: "" }, { heroProgress: [] },
    { soundEnabled: "false" }
  ];
  for (const patch of invalidCases) {
    const result = validateSaveBackup({ ...backup, saveData: { ...backup.saveData, ...patch } });
    assert.equal(result.valid, false, JSON.stringify(patch));
  }
});

test("malformed known optional sections are rejected", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  for (const key of ["campaign", "summoning", "quests", "tower", "heroShards", "inventory"]) {
    const result = validateSaveBackup({ ...backup, saveData: { ...backup.saveData, [key]: [] } });
    assert.equal(result.valid, false, key);
  }
});

test("malformed nested progression sections are rejected before migration", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const invalidCases = [
    { campaign: { completedStageIds: "r1-s1" } },
    { summoning: { totalPulls: "20", pitySinceSss: 0, pitySinceUr: 0, history: [] } },
    { quests: { stats: [] } },
    { tower: { highestFloor: -1, totalAttempts: 2 } },
    { heroShards: { ignar: -3 } },
    { inventory: { potion: "three" } }
  ];
  for (const patch of invalidCases) {
    const result = validateSaveBackup({ ...backup, saveData: { ...backup.saveData, ...patch } });
    assert.equal(result.valid, false, JSON.stringify(patch));
    assert.match(result.error, /không hợp lệ/i);
  }
});

test("missing optional sections are allowed for older backups", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const saveData = { ...backup.saveData };
  delete saveData.campaign;
  delete saveData.summoning;
  delete saveData.quests;
  delete saveData.tower;
  delete saveData.heroShards;
  delete saveData.inventory;
  assert.equal(validateSaveBackup({ ...backup, saveData }).valid, true);
});

test("backup parser rejects files larger than the configured size limit", () => {
  const oversized = " ".repeat(MAX_BACKUP_BYTES + 1);
  const result = parseSaveBackupText(oversized);
  assert.equal(result.valid, false);
  assert.match(result.error, /2 MiB/i);
});

test("preview exposes useful summary without modifying backup contents", () => {
  const backup = createSaveBackup(sampleSave(), metadata);
  const before = structuredClone(backup);
  assert.deepEqual(getBackupPreview(backup), {
    exportedAt: metadata.exportedAt,
    gameVersion: "0.13.0",
    level: 12,
    gold: 3456,
    gems: 789,
    totalWins: 42,
    ownedHeroCount: 2,
    sections: {
      campaign: true, summoning: true, quests: true, tower: true, heroShards: true, inventory: true
    }
  });
  assert.deepEqual(backup, before);
});

test("preview rejects invalid backups", () => {
  assert.throws(() => getBackupPreview({}), /Sao lưu không hợp lệ/);
});
