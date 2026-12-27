const MAX_SAFE = Number.MAX_SAFE_INTEGER;

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function validFloor(floor) {
  return Number.isSafeInteger(floor) && floor >= 1;
}

function capSafeInteger(value) {
  if (!Number.isFinite(value) || value >= MAX_SAFE) return MAX_SAFE;
  return Math.max(1, Math.round(value));
}

export function createDefaultTowerProgress() {
  return { version: 1, highestFloor: 0, totalAttempts: 0 };
}

export function normalizeTowerProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createDefaultTowerProgress();
  }
  const highestFloor = safeCount(value.highestFloor);
  return {
    version: 1,
    highestFloor,
    totalAttempts: Math.max(highestFloor, safeCount(value.totalAttempts))
  };
}

export function getNextTowerFloor(value) {
  const progress = normalizeTowerProgress(value);
  return progress.highestFloor >= MAX_SAFE ? MAX_SAFE : progress.highestFloor + 1;
}

export function getTowerFloorState(value, floor) {
  if (!validFloor(floor)) throw new RangeError("Tower floor must be a positive safe integer.");
  const progress = normalizeTowerProgress(value);
  if (floor <= progress.highestFloor) return "completed";
  if (floor === getNextTowerFloor(progress)) return "available";
  return "locked";
}

export function getTowerFloorConfig(floor) {
  if (!validFloor(floor)) throw new RangeError("Tower floor must be a positive safe integer.");
  const isBoss = floor % 10 === 0;
  return {
    floor,
    isBoss,
    name: `${isBoss ? "Thủ Hộ Giả" : "Hộ Vệ"} Tầng ${floor}`,
    icon: isBoss ? "🐉" : "🛡️",
    regionName: "Tháp Vô Tận",
    stageName: `Tầng ${floor}`,
    maxHp: capSafeInteger(1800 + floor * 180 + 18 * Math.pow(floor, 1.35)),
    attackPressure: capSafeInteger(62 + Math.floor(floor * 1.45))
  };
}

export function recordTowerAttempt(value, floor) {
  const progress = normalizeTowerProgress(value);
  if (!validFloor(floor) || floor !== getNextTowerFloor(progress)) {
    return { progress, recorded: false };
  }
  return {
    progress: {
      ...progress,
      totalAttempts: Math.min(MAX_SAFE, progress.totalAttempts + 1)
    },
    recorded: true
  };
}

export function completeTowerFloor(value, floor) {
  const progress = normalizeTowerProgress(value);
  if (!validFloor(floor)) return { progress, completed: false, reason: "invalid" };
  if (floor <= progress.highestFloor) {
    return { progress, completed: false, reason: "already-cleared" };
  }
  if (floor !== getNextTowerFloor(progress)) {
    return { progress, completed: false, reason: "locked" };
  }
  return {
    progress: { ...progress, highestFloor: floor },
    completed: true,
    firstClear: true,
    nextFloor: floor >= MAX_SAFE ? null : floor + 1
  };
}

export function getTowerReward(floor) {
  if (!validFloor(floor)) throw new RangeError("Tower floor must be a positive safe integer.");
  const isBoss = floor % 10 === 0;
  if (isBoss) {
    return {
      gold: capSafeInteger(180 + floor * 14),
      gems: capSafeInteger(25 + Math.floor(floor / 2)),
      heroXp: capSafeInteger(220 + floor * 10)
    };
  }
  return {
    gold: capSafeInteger(55 + floor * 9),
    gems: 3 + (floor % 5),
    heroXp: capSafeInteger(60 + floor * 7)
  };
}
