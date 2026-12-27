# Daily Login Rewards v0.16.0 — Design Specification

- Date: 2026-12-27
- Status: Approved for autonomous implementation
- Target version: v0.16.0
- Baseline: main / v0.15.0
- Scope: Seven-day local daily login reward cycle.

## 1. Goal

Give players a predictable daily reward loop using existing in-game gold and gems. The system is offline/local and uses the player's local calendar date.

## 2. Seven-day reward cycle

| Day | Reward |
|---|---|
| 1 | 100 gold |
| 2 | 15 gems |
| 3 | 200 gold |
| 4 | 20 gems |
| 5 | 300 gold |
| 6 | 25 gems |
| 7 | 500 gold + 30 gems |

Rules:
- One claim per local calendar day.
- Claiming on the next consecutive day advances the cycle.
- Missing one or more days resets the next claim to Day 1.
- After claiming Day 7, the next consecutive day begins a new Day 1 cycle.
- Repeated claims on the same day are rejected without reward.
- Rewards use existing gold and gem balances only.

## 3. Save compatibility

Add a top-level dailyLogin object:
- lastClaimDate: null
- streak: 0
- totalClaims: 0

Old saves receive a fresh daily login state without losing existing progress. The state is included automatically in existing local save backup/restore because it is part of the main save object.

## 4. Quest/achievement integration

- Add permanent loginClaims statistic and daily_login_claim event.
- Add “Điểm danh đều đặn” achievement after 7 successful daily claims, rewarding 600 gold and 80 gems.
- Only successful claims count.

## 5. UI

- Add “Điểm danh” navigation item.
- Show seven reward cards, current streak, total claims, and today's claim status.
- Highlight the next available day.
- Provide one claim button; disable it after today's reward is claimed.
- Clearly show whether the cycle continues or restarts after a missed day.
- Responsive desktop/mobile layout.

## 6. Technical design

Add pure module src/dailyLogin.js:
- DAILY_LOGIN_REWARDS
- createDefaultDailyLoginState()
- normalizeDailyLoginState(value)
- getDailyLoginStatus(state, today)
- claimDailyLoginReward(state, today)

Date keys use YYYY-MM-DD and are passed into pure functions; the module does not read the system clock or browser APIs.

## 7. Out of scope

- Server-synchronized dates or cross-device streaks.
- Push notifications, reminders, ads, or real-money rewards.
- Summon tickets or new currencies.
- Multiple claims per day.

## 8. Acceptance criteria

1. Reward amounts match the seven-day table.
2. Only one claim per local date is possible.
3. Consecutive days advance the cycle.
4. Missing a day resets the next claim to Day 1.
5. Day 7 wraps to Day 1 on the next consecutive day.
6. Invalid dates and malformed save state are handled safely.
7. Old saves receive default daily login state without losing progress.
8. The seven-claim achievement counts successful claims only.
9. Save backup/restore continues to preserve the new state.
10. All automated tests and syntax checks pass.
