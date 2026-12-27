import test from "node:test";
import assert from "node:assert/strict";
import {
  DAILY_LOGIN_REWARDS,
  createDefaultDailyLoginState,
  normalizeDailyLoginState,
  getDailyLoginStatus,
  claimDailyLoginReward
} from "../src/dailyLogin.js";

test("daily login rewards match the seven-day cycle", () => {
  assert.deepEqual(DAILY_LOGIN_REWARDS, [
    { gold: 100, gems: 0 },
    { gold: 0, gems: 15 },
    { gold: 200, gems: 0 },
    { gold: 0, gems: 20 },
    { gold: 300, gems: 0 },
    { gold: 0, gems: 25 },
    { gold: 500, gems: 30 }
  ]);
});

test("fresh daily login state has no claim or streak", () => {
  assert.deepEqual(createDefaultDailyLoginState(), {
    lastClaimDate: null, streak: 0, totalClaims: 0
  });
});

test("daily login state normalization repairs invalid values", () => {
  assert.deepEqual(normalizeDailyLoginState({
    lastClaimDate: "not-a-date", streak: 99, totalClaims: -1
  }), { lastClaimDate: null, streak: 0, totalClaims: 0 });
  assert.deepEqual(normalizeDailyLoginState({
    lastClaimDate: "2026-12-25", streak: 3, totalClaims: 8
  }), { lastClaimDate: "2026-12-25", streak: 3, totalClaims: 8 });
});

test("first claim starts at Day 1 and grants 100 gold", () => {
  const result = claimDailyLoginReward(createDefaultDailyLoginState(), "2026-12-27");
  assert.equal(result.claimed, true);
  assert.equal(result.day, 1);
  assert.deepEqual(result.reward, { gold: 100, gems: 0 });
  assert.deepEqual(result.state, {
    lastClaimDate: "2026-12-27", streak: 1, totalClaims: 1
  });
});

test("same-day duplicate claims are rejected without changing state", () => {
  const state = { lastClaimDate: "2026-12-27", streak: 2, totalClaims: 5 };
  const result = claimDailyLoginReward(state, "2026-12-27");
  assert.equal(result.claimed, false);
  assert.equal(result.reason, "already-claimed");
  assert.deepEqual(result.state, state);
  assert.equal(result.reward, null);
});

test("consecutive claims advance the cycle and award the next day", () => {
  const state = { lastClaimDate: "2026-12-26", streak: 2, totalClaims: 2 };
  const result = claimDailyLoginReward(state, "2026-12-27");
  assert.equal(result.claimed, true);
  assert.equal(result.day, 3);
  assert.deepEqual(result.reward, { gold: 200, gems: 0 });
  assert.equal(result.state.streak, 3);
  assert.equal(result.state.totalClaims, 3);
});

test("missing a day resets the next claim to Day 1", () => {
  const state = { lastClaimDate: "2026-12-24", streak: 5, totalClaims: 5 };
  const result = claimDailyLoginReward(state, "2026-12-27");
  assert.equal(result.claimed, true);
  assert.equal(result.day, 1);
  assert.deepEqual(result.reward, { gold: 100, gems: 0 });
  assert.equal(result.state.streak, 1);
});

test("the day after a Day 7 claim begins a new Day 1 cycle", () => {
  const state = { lastClaimDate: "2026-12-26", streak: 7, totalClaims: 7 };
  const result = claimDailyLoginReward(state, "2026-12-27");
  assert.equal(result.claimed, true);
  assert.equal(result.day, 1);
  assert.equal(result.state.streak, 1);
  assert.equal(result.state.totalClaims, 8);
});

test("invalid date keys cannot claim rewards", () => {
  for (const date of ["2026-02-30", "yesterday", "", null]) {
    const result = claimDailyLoginReward(createDefaultDailyLoginState(), date);
    assert.equal(result.claimed, false);
    assert.equal(result.reason, "invalid-date");
  }
});

test("daily login status identifies the next available reward and claimed days", () => {
  const state = { lastClaimDate: "2026-12-26", streak: 3, totalClaims: 3 };
  const status = getDailyLoginStatus(state, "2026-12-27");
  assert.equal(status.canClaim, true);
  assert.equal(status.nextDay, 4);
  assert.equal(status.claimedThrough, 3);
  assert.deepEqual(status.reward, { gold: 0, gems: 20 });
});

test("daily login functions do not mutate the original state", () => {
  const state = { lastClaimDate: "2026-12-26", streak: 3, totalClaims: 3 };
  const before = { ...state };
  getDailyLoginStatus(state, "2026-12-27");
  claimDailyLoginReward(state, "2026-12-27");
  assert.deepEqual(state, before);
});
