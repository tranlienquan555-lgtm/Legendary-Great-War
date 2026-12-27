# Campaign Battlefield Visuals — Design Specification

**Target release:** v0.16.0  
**Scope:** visual-only improvements to Campaign encounters.

## Goals
- Give each of the five campaign regions a distinct battlefield atmosphere.
- Give all 25 campaign encounters a unique enemy icon and visual identity.
- Make the five region bosses visibly more imposing than regular enemies.
- Preserve existing combat controls, combat calculations, rewards, progression, and save format.

## Design
- Add a pure `battleVisuals.js` lookup keyed by the existing stage IDs.
- Each visual record contains the region theme, enemy icon, unique enemy CSS class, boss/normal tier, and accessible enemy label.
- Add region-specific layered CSS scenery to the existing battle lane; no external image dependency.
- Add elite glow, silhouette scale, and aura treatments for boss encounters.
- Non-Campaign modes retain their existing fallback enemy presentation.

## Compatibility and accessibility
- No save migration or localStorage changes.
- Existing keyboard and touch controls remain unchanged.
- Respect `prefers-reduced-motion` for new decorative animation.
- Enemy name remains visible as text; icon is decorative and receives an accessible label through the surrounding enemy element.

## Out of scope
- New combat mechanics, enemy AI, balance, loot, or rewards.
- Generated artwork and sprite-sheet animation.
- Online features.
