# Combat Animation v0.5.0 — Final Implementation Plan (TDD)

- Date: 2026-12-27
- Status: User-approved; implementation underway on feature branch
- Design spec: `docs/superpowers/specs/2026-12-27-combat-animation-design.md`
- Implementation branch: `feature/combat-animation-v0.5.0`
- Target base: `main` (Campaign v0.4.0)

## 1. Delivery strategy

Implement in small, reviewable steps using test-driven development:

1. Write a failing test for one behavior.
2. Run the focused test and confirm it fails for the expected reason.
3. Implement the smallest production change that makes it pass.
4. Run the focused test again.
5. Run the full test suite and syntax checks.
6. Review the diff for gameplay regressions, accessibility, and cleanup.
7. Only then move to the next behavior.

The user approved this plan on 2026-12-27. Implementation is in progress on the feature branch; the main branch remains unchanged.

## 2. Baseline and safety checks

Before coding:
- Fetch the latest `main` head and confirm it still contains Campaign v0.4.0.
- Confirm current `package.json` test command and existing GitHub Actions workflow.
- Re-read the current battle markup and handlers in `src/main.js`; identify the actual accepted-action points for basic attack, each skill, guard, incoming damage, death, and victory.
- Confirm how `renderBattle()` replaces or updates DOM nodes so animation cleanup can be attached safely.
- Record current baseline test and syntax-check results.
- Do not change Campaign progression, Arena setup, save migration, rewards, or hero statistics.

If the live code differs from the inspected baseline, update this plan before implementation rather than forcing the integration points.

## 3. Planned architecture

### 3.1 Pure state module — `src/animations.js`

Create a DOM-independent module. It must not import `main.js`, inspect browser globals, use timers, or mutate battle state.

The module will expose a documented state/event contract. Suggested state names:
- `idle`
- `attack`
- `skill1`, `skill2`, `skill3`, `skill4`
- `hurt`
- `guard`
- `death`
- `victory`

Suggested pure operations:
- create the initial animation state;
- map a valid animation event to the next state;
- finish a nonterminal animation and return to idle;
- determine whether the current state is terminal.

Exact function names and object shape may be refined while writing the first tests, but must remain small and deterministic.

Priority policy:
1. `death` and `victory` are terminal and mutually exclusive.
2. A terminal state cannot be replaced by any later nonterminal event.
3. Hurt can take precedence over ordinary action states.
4. New accepted action states may replace an ordinary action state when the battle engine legitimately accepts the next action.
5. Guard is nonterminal and only entered on accepted guard.
6. Finish events return nonterminal states to idle; they cannot clear terminal states.
7. Unknown events leave state unchanged (or return a documented invalid result) and never throw unexpectedly.

The terminal winner is determined by the battle result, not by animation timing. The integration must call exactly one terminal event.

### 3.2 Main UI integration — `src/main.js`

- Locate the existing Ignar battle character root and apply state classes/data attributes there.
- Keep the existing character image source and fallback intact.
- Use one animation update helper to avoid scattering CSS class manipulation across unrelated gameplay functions.
- Trigger basic attack animation only after current range/target checks pass and the existing attack is actually performed.
- Trigger skill-specific animation only after existing energy and cooldown validation succeeds and the skill is committed.
- Do not animate failed skill attempts or invalid basic attacks as successful actions.
- Trigger hurt only when Ignar's HP actually decreases.
- Trigger guard only when the existing guard behavior is accepted.
- Trigger death only when Ignar HP reaches zero.
- Trigger victory only when the enemy/boss defeat outcome is committed.
- If a battle ends, terminal state must supersede any active attack/skill/hurt/guard state.
- Clear or replace visual state safely when the battle screen is re-rendered, a new battle starts, or the player exits the battle.
- Preserve all existing input handlers and gameplay calculations.

### 3.3 CSS renderer — `styles.css`

Use CSS classes or data attributes from the state controller. Keep effects in a dedicated, clearly named section.

- Idle: low-amplitude bob/breathing and restrained glow.
- Attack: short anticipation, forward movement, slash trail, return.
- Skill 1: dragon flame slash.
- Skill 2: quick dash and flame trail.
- Skill 3: circular fire storm/ring and burst.
- Skill 4: phoenix silhouette/apparition, followed by the strike and impact.
- Hurt: brief recoil and hit flash.
- Guard: compact brace and protective glow.
- Death: controlled collapse/kneel and fading flame.
- Victory: raised-sword flourish and brief fire accent.
- Light camera shake: short, low-amplitude, applied only to the battle stage during designated impacts; never to the entire page or controls.
- Effects must use `pointer-events: none`, appropriate stacking order, and bounded dimensions.
- Avoid adding dependencies or remote assets.
- Add `@media (prefers-reduced-motion: reduce)` rules to remove large movement/shake and reduce decorative animation while preserving clear state feedback.
- Ensure animations do not change layout dimensions or cover health/energy bars, stage controls, or mobile buttons.

The static WebP is a single image. The CSS implementation animates the whole character and overlays; it does not independently move arms, legs, or facial features. Sprite-sheet support remains future work.

## 4. TDD implementation sequence

### Step 0 — Baseline tests and integration map
- No production changes.
- Run existing test suite and syntax checks.
- Identify exact battle action and result handlers.
- Deliverable: verified integration map and baseline result.

### Step 1 — State-machine tests first
Create `tests/animations.test.js` before `src/animations.js`.

Write tests for:
1. initial state is idle;
2. each accepted event maps to the correct state;
3. all four skills map to distinct states;
4. finishing attack/skill/hurt/guard returns to idle;
5. hurt supersedes a nonterminal action when the priority contract requires it;
6. death supersedes all nonterminal states;
7. victory supersedes all nonterminal states;
8. death cannot transition to victory and victory cannot transition to death;
9. terminal state cannot be cleared by idle/finish/unknown events;
10. unknown events do not corrupt the current state;
11. repeated action events produce deterministic state;
12. reset/new-battle behavior returns to idle only through an explicit reset operation.

Run the focused test and confirm expected failure because the module/API does not yet exist.

### Step 2 — Minimal pure state module
- Implement only enough of `src/animations.js` to pass Step 1.
- Keep functions pure and export them for Node's existing test runner.
- Run focused tests, then all existing tests.
- Refactor only after green tests.

### Step 3 — CSS state renderer
- Add a minimal stable set of selectors and keyframes for idle, attack, skills 1–4, hurt, guard, death, and victory.
- Add reduced-motion behavior and pointer-event/stacking safeguards.
- Where practical, use CSS-only structural checks only if the repository already has a suitable test convention; do not add brittle tests that parse arbitrary CSS text.
- Review duration and visual layering manually in browser during the later verification stage.

### Step 4 — Connect successful actions to animation events
- Add a small UI helper in `src/main.js` to set the state on the Ignar animation root.
- Wire basic attack only at the successful attack point.
- Wire skill 1–4 only after each skill passes its current checks.
- Add tests for the pure event mapping before each integration step.
- Confirm insufficient energy, cooldown, and out-of-range paths do not emit success animation events.
- Keep existing skill effects/damage code unchanged.

### Step 5 — Connect incoming damage and terminal outcomes
- Wire hurt to actual HP loss.
- Wire guard to accepted guard action.
- Wire death and victory to the single authoritative battle-result path.
- Add/extend tests for priority and mutual exclusion.
- Verify that a late animation-end event cannot clear death or victory.

### Step 6 — Lifecycle, auto-battle, and responsive cleanup
- Handle new battle/reset, render replacement, and leaving the battle screen.
- Prevent duplicate event listeners and stale classes.
- Ensure rapid auto-battle events replace/finish animations deterministically.
- Verify effects never intercept pointer/touch controls.
- Add reduced-motion coverage where the test environment permits; retain a manual browser check.

### Step 7 — Documentation and release checks
- Update README from v0.4.0 to v0.5.0 only after implementation passes.
- Document that v0.5.0 uses CSS/overlay animation on static art and that sprite-sheet animation is deferred.
- Run:
  - `node --check src/main.js`
  - `node --check src/animations.js`
  - `npm test`
- Ensure GitHub Actions runs the same checks.
- Review the full diff and confirm no unrelated files or gameplay values changed.

## 5. Test matrix

| Area | Automated verification | Manual browser verification |
|---|---|---|
| State controller | initial, action, finish, priority, terminal, reset, unknown events | not required |
| Basic attack | state event mapping and successful/failed branch wiring where testable | in-range attack animates; out-of-range does not |
| Skills 1–4 | distinct state mapping; existing validation remains in place | each skill has its unique visual; rejected skill does not play |
| Hurt / guard | state priority and transition tests | hit recoil and guard pose appear |
| Death / victory | terminal exclusivity tests | each outcome shows only its own terminal animation |
| Auto-battle | deterministic repeated transitions | no stuck class, flicker, or stacked effects |
| Campaign | existing campaign tests remain green | clear a campaign encounter and confirm progression/rewards unchanged |
| Arena | existing tests remain green | start Arena and confirm battle still works |
| Controls | syntax/regression checks | keyboard and mobile controls remain responsive |
| Accessibility | state logic independent of motion | reduced-motion setting suppresses large movement/shake |
| Layout | none beyond existing checks | HUD and mobile controls remain visible |

Automated tests do not replace browser testing. Do not report manual checks as completed unless actually performed.

## 6. Risk controls

- **Wrong trigger location:** inspect live handlers first and attach only after the action is accepted.
- **Animation blocks combat:** animations are cosmetic; do not await animation completion before applying damage or advancing gameplay.
- **Terminal state overwritten:** enforce terminal priority in the pure module and ignore late finish events.
- **Auto-battle overlaps effects:** one character root/state at a time; deterministic replacement and cleanup.
- **DOM re-render loses state:** initialize state on battle-root creation and remove listeners/classes during lifecycle changes.
- **Mobile performance/layout:** prefer transform/opacity; limit large blur/filter layers and particles.
- **Reduced-motion preference:** retain concise visual state cues without large movement.
- **Scope creep:** no sprite sheet, new hero animations, summoning, combat rebalance, or unrelated UI redesign in v0.5.0.

## 7. Proposed commit sequence

1. `test: add combat animation state transition tests`
2. `feat: add pure combat animation state controller`
3. `feat: add Ignar CSS combat animation states`
4. `feat: trigger Ignar animations from accepted battle actions`
5. `fix: protect terminal animations and reset combat animation lifecycle`
6. `docs: document combat animation v0.5.0`

Use a feature branch based on the latest `main`; do not commit implementation to `main` directly. Open a pull request for review after all checks pass. Merge only after the user approves the completed result.

## 8. Definition of done

- All state-machine tests pass.
- Existing Campaign v0.4.0 and Arena tests remain green.
- JavaScript syntax checks pass.
- CI passes on the feature branch.
- Manual browser checks cover basic attack, all four skills, hurt, guard, death, victory, auto-battle, Campaign, Arena, keyboard, mobile, and reduced motion.
- No gameplay balance, save data, rewards, or progression changes.
- README accurately describes the limitations and deferred sprite-sheet work.
- User reviews the deployed result before merge/release.

## 9. Approval gate

This document is a proposal, not authorization to code. Wait for explicit user approval of the final plan before starting Step 0/implementation work. Until then, do not edit application source, styles, tests, or release metadata.
