# Character Artwork v0.17.0 — Design

## Goal
Replace temporary emoji and CSS-block silhouettes with a cohesive, lightweight illustrated style for all eight playable heroes and all 25 Campaign enemies. The artwork must work offline and remain compatible with the existing static HTML/CSS/JavaScript stack.

## Visual direction
- Original, hand-authored vector fantasy RPG illustrations; not a claim of AI-generated or painted concept art.
- Dark anime-fantasy presentation with readable silhouettes, layered armor/clothing, faces, weapons, elemental accents, and restrained glow.
- Each hero receives a distinct palette, silhouette details, weapon, and elemental aura.
- Each Campaign enemy receives a distinct visual identity; bosses gain a larger crest/aura treatment.
- Ignar's existing WebP remains the preferred full-body home-screen artwork. Other heroes use new SVG illustrations until dedicated painted assets are available.

## Integration
- Add a pure src/characterArt.js module exporting createHeroArtwork(hero) and createEnemyArtwork(enemyClass, name, icon, isBoss).
- Reuse the same hero art in home feature fallback, collection cards, and battle units.
- Replace the Campaign enemy glyph in battle with its SVG sprite while retaining accessible names and the existing enemy CSS class/theme.
- Keep Tower and Arena encounters supported through safe generic enemy artwork fallbacks.
- Use inline SVG strings so no external requests, binary asset pipeline, or save migration is required.

## Constraints
- No changes to combat formulas, enemy stats, stage unlocks, rewards, inventory, or saved data.
- Preserve Ignar's existing art and combat animation hooks.
- All artwork must be accessible (role=img and meaningful aria-label), decorative layers must be hidden from assistive technology, and reduced-motion behavior remains unchanged.
- Keep mobile layout and existing keyboard/touch controls intact.

## Acceptance criteria
1. Eight heroes render distinct, labeled vector illustrations.
2. Twenty-five Campaign enemies render distinct, labeled sprites.
3. Five bosses have clearly elevated visual treatment.
4. Existing hero cards, home feature, and battle units use the artwork.
5. Tower/Arena fallback encounters still render.
6. Automated tests cover identities, accessibility labels, unique artwork, and boss treatment.
