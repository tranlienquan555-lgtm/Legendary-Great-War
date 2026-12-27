export const DAILY_LOGIN_REWARDS = Object.freeze([
  Object.freeze({ gold: 100, gems: 0 }),
  Object.freeze({ gold: 0, gems: 15 }),
  Object.freeze({ gold: 200, gems: 0 }),
  Object.freeze({ gold: 0, gems: 20 }),
  Object.freeze({ gold: 300, gems: 0 }),
  Object.freeze({ gold: 0, gems: 25 }),
  Object.freeze({ gold: 500, gems: 30 })
]);

function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function previousDateKey(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function createDefaultDailyLoginState() {
  return { lastClaimDate: null, streak: 0, totalClaims: 0 };
}

export function normalizeDailyLoginState(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const lastClaimDate = isValidDateKey(source.lastClaimDate) ? source.lastClaimDate : null;
  const streak = lastClaimDate && Number.isInteger(source.streak)
    ? Math.max(1, Math.min(7, source.streak))
    : 0;
  return {
    lastClaimDate,
    streak,
    totalClaims: safeCount(source.totalClaims)
  };
}

export function getDailyLoginStatus(value, today) {
  const state = normalizeDailyLoginState(value);
  if (!isValidDateKey(today)) {
    return {
      canClaim: false, reason: "invalid-date", alreadyClaimed: false,
      day: null, nextDay: null, claimedThrough: 0, streak: state.streak, reward: null
    };
  }
  if (state.lastClaimDate === today) {
    return {
      canClaim: false, reason: "already-claimed", alreadyClaimed: true,
      day: state.streak, nextDay: null, claimedThrough: state.streak,
      streak: state.streak, reward: null
    };
  }

  const consecutive = state.lastClaimDate === previousDateKey(today);
  const continuingCycle = consecutive && state.streak < 7;
  const nextDay = continuingCycle ? state.streak + 1 : 1;
  return {
    canClaim: true,
    reason: null,
    alreadyClaimed: false,
    day: nextDay,
    nextDay,
    claimedThrough: continuingCycle ? state.streak : 0,
    streak: state.streak,
    reward: DAILY_LOGIN_REWARDS[nextDay - 1]
  };
}

export function claimDailyLoginReward(value, today) {
  const state = normalizeDailyLoginState(value);
  const status = getDailyLoginStatus(state, today);
  if (!status.canClaim) {
    return {
      claimed: false,
      reason: status.reason,
      state,
      day: status.day,
      reward: null
    };
  }

  const reward = DAILY_LOGIN_REWARDS[status.nextDay - 1];
  return {
    claimed: true,
    reason: null,
    day: status.nextDay,
    reward,
    state: {
      lastClaimDate: today,
      streak: status.nextDay,
      totalClaims: state.totalClaims + 1
    }
  };
}
