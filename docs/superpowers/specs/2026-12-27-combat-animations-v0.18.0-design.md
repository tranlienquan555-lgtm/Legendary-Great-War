# v0.18.0 Combat Animation Expansion — Design Spec

## Goal
Extend the existing battle animation state machine from Ignar to all eight playable heroes without changing combat math, save data, rewards, controls, or battle timing.

## Current-state findings
- `src/animations.js` already models idle, attack, skill1–skill4, hurt, guard, death, and victory with queued events and terminal states.
- `src/main.js` currently creates and renders animation state only when the selected hero is Ignar; animation triggers and animationend handling also explicitly gate on Ignar.
- `styles.css` contains the complete Ignar animation set and signature fire VFX.
- `src/characterArt.js` creates inline SVGs for seven heroes; Ignar uses a WebP image. Both can be animated through the existing `.unit-art` wrapper.
- The README still lists dedicated animations for remaining heroes as planned work.

## Scope
1. Enable the shared animation state machine for every playable hero.
2. Add a universal animation layer for all states, retaining Ignar's existing signature timing and Phoenix VFX.
3. Add per-element skill VFX themes:
   - Voltar: lightning arcs and rapid dash.
   - Frostia: ice shards and frost ring.
   - Morthex: shadow crescent and soul burst.
   - Aegiron: shield pulse and defensive barrier.
   - Sylvara: leaf spiral and healing bloom.
   - Drakmor: dragon-flame wave and wing flare.
   - Lumiera: radiant halo and starburst.
4. Use each hero's accent color through CSS custom properties; do not hard-code visual colors into gameplay logic.
5. Respect `prefers-reduced-motion`; all effects remain decorative and must not block gameplay.
6. Preserve queued hurt/action events, terminal death/victory behavior, and final-blow skill VFX.

## Non-goals
- No frame-by-frame sprite sheets or replacement artwork.
- No enemy AI animation expansion in this release.
- No changes to combat damage, status effects, energy, cooldowns, progression, or saves.
- No new dependencies or build tooling.

## UX and accessibility
- Idle motion remains subtle.
- Attack and skill animations communicate action without obscuring health bars or labels.
- VFX are `aria-hidden` and pointer-events:none.
- Reduced-motion users receive static state feedback without camera shake or long transitions.
- Mobile layout must keep effects inside the battle lane.

## Testing strategy
- Extend Node tests to verify shared animation behavior is hero-agnostic at the integration boundary where practical.
- Keep all existing state-machine tests passing.
- Add source-level regression tests for all eight hero IDs being eligible for animation initialization and event handling, if the project test conventions permit.
- Run `npm test` and syntax checks through CI.
- Review CSS selectors for all states, reduced-motion rules, and hero-specific VFX.
- Browser visual verification remains a manual user test; do not claim it from CI.

## Acceptance criteria
- All eight heroes enter idle state at battle start.
- Basic attack, four skills, hurt, guard, death, and victory animate for every hero.
- Ignar retains the current Phoenix skill-4 effect and existing signature behavior.
- Each other hero receives VFX that match their element/theme.
- No gameplay/save logic changes.
- Existing tests pass and new tests cover the new behavior.
