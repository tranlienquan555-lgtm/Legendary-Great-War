# Combat Animation v0.5.0 — Design Specification

- Date: 2026-12-27
- Status: Updated for final technical planning; implementation not yet approved
- Target version: v0.5.0
- Baseline: main / Campaign v0.4.0
- Scope: Ignar only

## 1. Goal

Give Ignar readable, responsive combat animations for idle, basic attacks, all four skills, taking damage, guarding, defeat, and victory. The visual layer must make combat feel more alive without changing the battle rules or progression.

## 2. Approved creative direction

- Animation style: hybrid — CSS transforms/keyframes and layered visual effects now, with an architecture that can accept sprite-sheet animation later.
- Character scope: Ignar only. Other heroes retain their current presentation.
- Skill 4, Phượng Hoàng Nộ: Phoenix apparition / phoenix-shaped fire manifestation is the signature visual. It should read clearly as a phoenix, then accompany Ignar's decisive strike and a controlled fire impact. Do not replace this with a generic explosion-only effect.
- Camera: light shake only, brief and limited to impactful moments. No heavy zoom.
- Sprite sheet: later. No sprite-sheet asset is required or generated in v0.5.0.

## 3. Technical and gameplay constraints

1. Preserve the current static Ignar WebP art as the character image and CSS animation fallback.
2. Do not claim that CSS can articulate separate limbs. In this release, movement is whole-character transforms plus overlays, trails, glow, and impact effects.
3. Prepare a clean animation-state boundary so a future sprite-sheet renderer can replace or augment the CSS renderer without rewriting battle rules.
4. Animation must not modify HP, attack, defense, damage calculations, energy, cooldowns, rewards, XP, gold, gems, campaign progression, or arena behavior.
5. Preserve all current PC keys, mobile controls, auto-battle, Campaign, and Arena.
6. Other heroes must not accidentally receive Ignar-specific animation classes or effects.
7. Respect `prefers-reduced-motion`: shorten or suppress nonessential motion while retaining readable action feedback and state changes.
8. Avoid adding external animation libraries or network-loaded assets.

## 4. Animation states and visual behavior

| State | Trigger | Visual direction |
|---|---|---|
| idle | Ignar is present and no action animation is active | Gentle breathing/bob; subtle cape/fire glow where supported by existing art/effects |
| attack | A basic attack is actually accepted and reaches its valid attack action | Short anticipation, forward lunge, sword slash/trail, return to idle |
| skill-1 | Hỏa Long Trảm is accepted | Brief sword charge, distinct dragon-shaped flame slash, impact |
| skill-2 | Xung Kích Liệt Diễm is accepted | Low anticipation, fast forward dash, flame trail, impact, return |
| skill-3 | Bão Lửa is accepted | Raise/charge pose, fire ring or storm around the target area, burst, light camera shake |
| skill-4 | Phượng Hoàng Nộ is accepted | Charge, visible phoenix-shaped fire apparition, phoenix-led decisive strike, bright but brief impact, light camera shake |
| hurt | Ignar receives damage | Short recoil and hit flash; must not hide death |
| guard | Guard input/action is accepted | Defensive lean/brace and restrained shield/fire guard effect |
| death | Ignar HP reaches zero | Controlled fall/kneel or downward collapse; fire/glow fades; terminal state |
| victory | Enemy is defeated and battle result is victory | Ignar victory pose/raised sword with a restrained fire flourish; terminal state |

The four skill effects must be visually distinguishable. Effects should be positioned relative to the battlefield/target and clipped or layered so they do not obscure the HUD or controls.

## 5. State-transition rules

- Idle is the default state, not an event that can interrupt an active action.
- An attack or skill animation starts only after the corresponding gameplay action has passed its existing validation.
- Failed attacks, out-of-range attacks, insufficient energy, and skills on cooldown do not play the successful attack/skill animation.
- Hurt may interrupt ordinary action feedback when necessary, but must never override death or victory.
- Death and victory are mutually exclusive terminal states and take precedence over all nonterminal states.
- Guard feedback begins only when the existing guard action is accepted.
- When a nonterminal animation finishes, return to idle if Ignar remains active.
- Repeated auto-battle actions must not leave stale animation classes or cause overlapping effects to accumulate.
- Animation completion must be robust if an element is removed/re-rendered during a battle transition.

## 6. Proposed implementation boundary

Add a small pure module at `src/animations.js` to describe and transition Ignar's animation state. The module should not access the DOM, timers, browser globals, or battle data. The main battle UI remains responsible for applying/removing CSS classes and rendering visual layers.

The exact exported API will be finalized during implementation, but it must support:
- a known set of animation states;
- an initial idle state;
- accepted action events for basic attack, four skills, hurt, guard, death, and victory;
- deterministic priority/terminal-state behavior;
- returning to idle after a completed nonterminal animation;
- rejecting unknown events without corrupting the current state.

The renderer should use one stable Ignar animation root and state-specific classes/data attributes. CSS owns timing and visual presentation. Use animation completion events (with a safe fallback where needed) to return to idle; do not create unmanaged recurring timers.

## 7. Accessibility and responsive behavior

- Add reduced-motion CSS that removes large translations/shakes and shortens or disables decorative particles while preserving state cues.
- Ensure effects do not intercept pointer/touch input.
- Keep existing mobile controls usable and avoid layout shifts.
- Keep animation durations short enough that rapid combat and auto-battle remain responsive.
- No essential information may be conveyed by color or motion alone.

## 8. Out of scope

- New sprite-sheet artwork or frame-by-frame character animation.
- Animating Voltar, Frostia, Morthex, Aegiron, Sylvara, Drakmor, or Lumiera.
- Rebalancing skills, damage, enemy AI, cooldowns, energy, or rewards.
- Summoning system.
- New combat modes, online services, account systems, or server-side save data.
- Replacing the existing battle engine or rewriting Campaign/Arena.

## 9. Likely files

- `src/animations.js` — pure animation-state transition logic.
- `tests/animations.test.js` — unit tests for state transitions and priority.
- `src/main.js` — connect accepted battle actions and outcomes to animation events; render state classes/effects.
- `styles.css` — keyframes, skill-specific effects, light shake, responsive and reduced-motion rules.
- `README.md` — v0.5.0 feature notes and limitations.

No asset file is required for this release.

## 10. Acceptance criteria

- Ignar idles subtly without competing with action animations.
- A valid basic attack plays attack feedback; an invalid/out-of-range attempt does not.
- Each of the four accepted skills plays its own recognizable effect.
- Skill energy/cooldown checks remain authoritative and unchanged.
- Hurt, guard, death, and victory feedback work and obey state priority.
- Death and victory cannot run together.
- Auto-battle does not stack stale classes/effects or break action sequencing.
- Existing keyboard and mobile controls continue to work.
- Campaign stage progression/rewards and Arena behavior remain unchanged.
- Non-Ignar heroes do not receive Ignar-specific effects.
- Reduced-motion preference is respected.
- All automated tests and syntax checks pass; browser verification is performed before release and reported separately from automated tests.
