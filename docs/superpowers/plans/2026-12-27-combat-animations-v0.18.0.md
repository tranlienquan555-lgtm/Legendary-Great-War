# v0.18.0 Combat Animation Expansion — Implementation Plan

Branch: `feature/combat-animations-v0.18.0`
Design: `docs/superpowers/specs/2026-12-27-combat-animations-v0.18.0-design.md`

## TDD task sequence
1. **Animation eligibility tests:** add tests for the eight supported hero IDs and safe fallback behavior; keep the pure state machine independent from DOM and hero stats.
2. **Generalize battle state:** initialize animation state for all heroes; remove Ignar-only guards from trigger and finish handlers; preserve queue semantics.
3. **Generalize battle markup:** add stable hero ID/data attribute and accent custom property; render the universal VFX layer for every hero; retain Ignar's Phoenix layer and camera shake.
4. **Universal CSS animation layer:** implement idle, attack, skill1–4, hurt, guard, death, victory using shared keyframes and hero accent color.
5. **Element-specific VFX:** add dedicated CSS variants for Voltar, Frostia, Morthex, Aegiron, Sylvara, Drakmor, and Lumiera; keep effects decorative and responsive.
6. **Accessibility and compatibility:** verify reduced-motion overrides; leave battle items, keyboard shortcuts, auto-battle, and mobile controls untouched.
7. **Documentation and review:** update README to v0.18.0; review diff for accidental gameplay/save changes; run full tests and GitHub Actions before PR review/merge.

## Verification
- Run the full Node test suite.
- Confirm workflow syntax checks.
- Inspect final diff for changes limited to animation, CSS, tests, and documentation.
- Report browser visual testing separately from CI results.
